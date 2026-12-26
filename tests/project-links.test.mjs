import test from "node:test";
import assert from "node:assert/strict";
import {
  parseProjects,
  projectDocument,
  directoryLink,
  validAssignments,
  studio,
} from "../app/admin/projects/model.ts";

const project = {
  id: studio,
  name: "Studio",
  visible: false,
  stack: "",
  cover: "",
  url: "https://example.com",
  details: "",
  description: "Sample",
};
const link = {
  id: crypto.randomUUID(),
  projectId: studio,
  name: "Studio",
  label: "Demo",
  url: "https://demo.example.com",
};

test("legacy catalog opens with an empty private directory", () => {
  assert.deepEqual(parseProjects([project]), { items: [project], links: [] });
});
test("renames propagate and removing a project retains its directory", () => {
  const saved = parseProjects({
    items: [{ ...project, name: "New" }],
    links: [link],
  });
  assert.equal(saved.items[0].url, project.url);
  assert.equal(saved.items[0].visible, false);
  const detached = parseProjects({ ...saved, items: [] });
  assert.deepEqual(detached.links, [{ ...link, name: "New", projectId: null }]);
});
test("reject incomplete, unsafe and duplicate URLs within one project", () => {
  for (const url of [
    "https://",
    "http://",
    "javascript:alert(1)",
    "https://user:pass@example.com",
    "file:///demo",
  ]) {
    assert.equal(directoryLink.shape.url.safeParse(url).success, false);
    assert.equal(
      projectDocument.safeParse({ items: [], links: [{ ...link, url }] })
        .success,
      false,
    );
  }
  const second = { ...link, id: crypto.randomUUID(), url: link.url + "/" };
  assert.equal(
    projectDocument.safeParse({ items: [project], links: [link, second] })
      .success,
    false,
  );
  assert.equal(
    parseProjects({
      items: [],
      links: [link, { ...second, name: "Other", projectId: null }],
    }).links.length,
    2,
  );
});

test("provider references require matching active accounts and preserve existing links", () => {
  const accounts = [
    { id: "g", provider: "GitHub" },
    { id: "v", provider: "Vercel" },
  ];
  const entry = { id: "link", githubId: "g", vercelId: "v" };
  assert.ok(validAssignments([entry], [], accounts));
  assert.ok(!validAssignments([{ ...entry, githubId: "v" }], [], accounts));
  accounts[0].archived = true;
  assert.ok(!validAssignments([entry], [], accounts));
  assert.ok(validAssignments([entry], [entry], []));
  assert.ok(validAssignments([{ id: "link" }], [entry], []));
});
