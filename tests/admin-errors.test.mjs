// node --experimental-strip-types --test tests/admin-errors.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {adminJson, changeEvent, classify, describe, diagnostics, issueEvent, messages} from "../app/admin/errors/issues.ts";

test("admin reads bypass cache and only confirmed writes announce the affected area", async t => {
  globalThis.window = new EventTarget();
  t.after(() => { delete globalThis.window; });
  const changes = [];
  window.addEventListener(changeEvent, event => changes.push(event.detail));
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({saved:true}));
  const ctx = {area:"Assistant", operation:"Save task", write:true, valid:v=>v.saved === true};
  await adminJson("/admin/sync", {cache:"force-cache"}, {area:"Admin",operation:"Sync"});
  assert.equal(mock.mock.calls[0].arguments[1].cache,"no-store");
  assert.deepEqual(changes,[]);
  await adminJson("/admin/assistant", {method:"POST",body:"private"}, ctx);
  assert.deepEqual(changes,["To-do"]);
  mock.mock.mockImplementation(async () => Response.json({saved:false}));
  await assert.rejects(adminJson("/admin/assistant", {method:"POST"}, ctx));
  mock.mock.mockImplementation(async () => Response.json({}, {status:409}));
  await assert.rejects(adminJson("/admin/assistant", {method:"POST"}, ctx));
  assert.deepEqual(changes,["To-do"]);
});

test("UC22 maps HTTP errors and recognizes only registered codes", () => {
  assert.equal(Object.keys(messages).length, 16);
  for (const [status,code] of [
    [400,"ADM-DATA-003"],[401,"ADM-AUTH-001"],[403,"ADM-AUTH-002"],
    [404,"ADM-DATA-002"],[408,"ADM-NET-002"],[409,"ADM-DATA-001"],
    [412,"ADM-DATA-001"],[413,"ADM-FILE-001"],[415,"ADM-FILE-002"],
    [422,"ADM-DATA-003"],[429,"ADM-RATE-001"],[503,"ADM-SVC-001"],
    [504,"ADM-NET-002"],[200,"ADM-API-001"],
  ]) assert.equal(classify(status,"unknown"),code);
  assert.equal(classify(400,"ADM-FILE-002"),"ADM-FILE-002");
});

test("UC22 handles failed requests without exposing payloads or retrying writes",async t=>{
  globalThis.window=new EventTarget();
  t.after(()=>{delete globalThis.window});
  const shown=[];
  window.addEventListener(issueEvent,e=>shown.push(e.detail));
  const ctx={area:"Projects",operation:"Save",write:true};
  const url="/admin/projects?secret=private-value";
  const send=(extra={})=>adminJson(url,{method:"POST",body:"private-value"},{...ctx,...extra});
  const mock=t.mock.method(globalThis,"fetch",async()=>new Response(null,{status:401}));
  assert.equal(await send({anonymous:true}),null);
  assert.equal(shown.length,0);
  await assert.rejects(send(),{code:"ADM-AUTH-001"});
  mock.mock.mockImplementation(async()=>Response.json({error:"private-value"},{status:409}));
  await assert.rejects(send(),{code:"ADM-DATA-001"});
  const conflict=shown.at(-1);
  assert.match(diagnostics(conflict),/Projects · Save · HTTP 409/);
  assert.doesNotMatch(diagnostics(conflict),/private-value/);
  mock.mock.mockImplementation(async()=>new Response("<html>private-value</html>"));
  await assert.rejects(send(),{code:"ADM-API-001"});
  assert.equal(shown.at(-1).status,200);
  mock.mock.mockImplementation(async()=>{throw new TypeError("private-value")});
  const count=mock.mock.callCount();
  await assert.rejects(send(),{code:"ADM-NET-003"});
  assert.match(describe(shown.at(-1))[0],/confirm the change/);
  assert.equal(mock.mock.callCount(),count+1);
  const previous=shown.length;
  await assert.rejects(send({current:()=>false}));
  mock.mock.mockImplementation(async()=>{throw new DOMException("Cancelled","AbortError")});
  await assert.rejects(send());
  assert.equal(shown.length,previous);
  mock.mock.mockImplementation(async()=>new Response(null,{status:429,headers:{"Retry-After":"60"}}));
  const before=mock.mock.callCount();
  await assert.rejects(send(),{code:"ADM-RATE-001"});
  await assert.rejects(send(),{code:"ADM-RATE-001"});
  assert.equal(mock.mock.callCount(),before+1);
});
