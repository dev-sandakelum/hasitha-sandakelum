import test from "node:test";
import assert from "node:assert/strict";
import {
  batch,
  initial,
  inventory,
  paths,
} from "../app/admin/accounts/model.ts";

test("bulk import skips duplicates without changing case", () => {
  assert.deepEqual(batch(" work\nwork\nWork\nhome", ["home"]), {
    rows: ["work", "Work"],
    duplicates: ["work", "home"],
  });
  assert.deepEqual(initial(), initial());
});
test("impact paths separate recovery and sign-in, choose shortest and terminate cycles", () => {
  const login = (from, to) => ({ from, to, kind: "login" });
  const links = [
    login("vercel", "github"),
    login("github", "google"),
    { from: "google", to: "backup", kind: "recovery" },
  ];
  assert.deepEqual(paths(links, "google").get("vercel"), [
    "vercel",
    "github",
    "google",
  ]);
  assert.equal(paths(links, "backup").size, 0);
  assert.equal(paths(links, "backup", "recovery").size, 1);
  links.push(login("vercel", "google"), login("google", "github"));
  assert.deepEqual(paths(links, "google").get("google"), [
    "google",
    "github",
    "google",
  ]);
  assert.deepEqual(paths(links, "google").get("vercel"), ["vercel", "google"]);
});
test("reject orphaned links, self links and reversed duplicates", () => {
  const data = initial();
  data.accounts = data.groups.map((g) => ({
    id: crypto.randomUUID(),
    group: g.id,
    label: "",
    handle: "test",
    archived: false,
    checked: null,
    direct: "Unknown",
  }));
  const [from, to] = data.accounts.map((a) => a.id);
  const edge = { from, to, kind: "related" };
  const valid = (links) => inventory.safeParse({ ...data, links }).success;
  assert.ok(valid([edge]));
  assert.ok(!valid([edge, { from: to, to: from, kind: "related" }]));
  assert.ok(!valid([{ ...edge, to: from }]));
  data.accounts.shift();
  assert.ok(!valid([edge]));
});
