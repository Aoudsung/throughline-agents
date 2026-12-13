import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { BridgeDatabase } from "../src/core/bridge-db.mjs";
import { registerBridgeTools } from "../src/core/bridge-tools.mjs";
import { McpStdioServer } from "../src/core/mcp-server.mjs";
import { createWorkbench } from "../src/workbench/server.mjs";

const prompt = "[/teamwork]\\(slashCommand;teamwork) 比较小型和大型预测器在三组模拟传感器数据上的效果。Use a very large team of agents. 每项任务都使用 /boost。只允许公平实验对比。";

function environment(t) {
  const keys = ["MCP_CALLER_AGENT", "MCP_TARGET_AGENT", "BRIDGE_WORKBENCH_LEAD_AGENT", "BRIDGE_CALLER_SESSION_ID", "CODEX_THREAD_ID",
    "BRIDGE_DISABLE_CLI_WAKEUP", "BRIDGE_DISABLE_WAKEUP_DAEMON", "MCP_ONE_SHOT_WORKER", "BRIDGE_TOOL_PROFILE"];
  const saved = keys.map(key => [key, process.env[key]]);
  for (const key of keys) delete process.env[key];
  process.env.BRIDGE_DISABLE_CLI_WAKEUP = "1";
  process.env.BRIDGE_DISABLE_WAKEUP_DAEMON = "1";
  process.env.MCP_ONE_SHOT_WORKER = "1";
  t.after(() => {
    for (const [key, value] of saved) if (value === undefined) delete process.env[key]; else process.env[key] = value;
  });
}

async function request(app, route, body) {
  const response = await fetch(app.origin + route, {
    method: body ? "POST" : "GET", headers: {
      Authorization: "Bearer " + app.token,
      ...(body && { Origin: app.origin, "Content-Type": "application/json" }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  return { status: response.status, ...(response.headers.get("content-type").startsWith("application/json")
    ? { body: await response.json() } : { text: await response.text() }) };
}

function session(t, dbPath, sessionId) {
  const db = new BridgeDatabase(dbPath);
  t.after(() => { db.stopCrossProcessWatcher(); db.db.close(); });
  const server = new McpStdioServer({ name: sessionId });
  registerBridgeTools(server, db, { callerSessionId: sessionId, defaultCaller: "codex", toolProfile: "lead" });
  let response, requestId = 0;
  server._send = message => { if (message.id !== undefined) response = message; };
  return async (name, args, message) => {
    await server._dispatch({ jsonrpc: "2.0", id: ++requestId, method: "tools/call", params: { name: "bridge_" + name, arguments: args } });
    const result = JSON.parse(response.result.content[0].text);
    if (message) {
      assert.equal(response.result.isError, true, JSON.stringify(result));
      assert.match(result.error, message);
    } else assert.equal(response.result.isError, false, JSON.stringify(result));
    return result;
  };
}

test("Workbench creates a durable exact Teamwork intake, capability-binds a host and scopes board and instruction access", async t => {
  environment(t);
  const project = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "workbench-collaboration-")));
  t.after(() => fs.rmSync(project, { recursive: true, force: true }));
  const dbPath = path.join(project, ".agent-bridge/bridge.sqlite");
  const app = await createWorkbench({ project });
  t.after(() => app.close());
  assert.equal((await request(app, "/api/capabilities")).body.collaborationAvailable, true);
  assert.equal(fs.existsSync(dbPath), false);
  const opened = await request(app, "/api/tasks", { title: "公平研究方案", prompt, readRoots: ["."] });
  assert.equal(opened.status, 201, JSON.stringify(opened));
  assert.equal(opened.body.collaboration.mode, "teamwork");
  assert.equal(opened.body.collaboration.phase, "awaiting_lead");
  assert.equal(opened.body.collaboration.strategy.teamSize, "large");
  assert.equal(opened.body.collaboration.strategy.boostScope, "substantive_tracks");
  const { id } = opened.body.task;
  const route = "/api/tasks/" + id;
  const staged = (await request(app, route)).body;
  assert.equal(staged.collaboration.claimKey.length, 43);
  assert.equal(staged.task.boundConversationId, null);
  assert.equal((await request(app, "/api/source?kind=task&field=prompt&id=" + id)).body.text, prompt);
  assert.equal((await request(app, route + "/collaboration-instructions", { content: "no lead yet", eventId: "premature" })).status, 409);
  assert.equal((await request(app, route + "/dispatch", {})).status, 409);
  assert.equal((await request(app, "/api/tasks", { title: "Forged sender", prompt, fromAgent: "antigravity" })).status, 400);

  const lead = session(t, dbPath, "live-lead-session");
  const claim = { action: "claim_lead", taskId: id, eventId: "claim" };
  await lead("collaborate", claim, /adoption key/);
  assert.equal((await lead("collaborate", { ...claim, claimKey: staged.collaboration.claimKey })).state, "needs_plan");
  const stranger = session(t, dbPath, "unbound-session");
  await stranger("collaborate", { ...claim, claimKey: staged.collaboration.claimKey }, /bound lead/);
  const attached = (await request(app, route)).body;
  assert.equal(attached.collaboration.leadBound, true);
  assert.equal(attached.collaboration.claimKey, undefined);
  assert.equal(attached.task.boundConversationId, "live-lead-session");

  const scopeInstruction = { content: "Preserve the held-out split", eventId: "scope" };
  assert.equal((await request(app, route + "/collaboration-instructions", { ...scopeInstruction, actorSessionId: "fake" })).status, 400);
  assert.equal((await request(app, route + "/collaboration-instructions", scopeInstruction)).status, 201);
  assert.equal((await request(app, route + "/collaboration-instructions", scopeInstruction)).body.duplicate, true);
  assert.equal((await lead("collaborate", { action: "resume", taskId: id })).instructions[0].content, scopeInstruction.content);
  assert.equal((await request(app, route + "/board")).status, 403);
  assert.equal((await request(app, "/api/messages", { taskId: id, fromAgent: "antigravity", toAgent: "codex", content: "forged" })).status, 409);

  process.env.BRIDGE_CALLER_SESSION_ID = "live-lead-session";
  const boundApp = await createWorkbench({ project });
  t.after(() => boundApp.close());
  const boost = await request(boundApp, "/api/tasks", { title: "Boost", prompt: "Investigate missing rows", collaborationMode: "boost" });
  assert.equal(boost.status, 201, JSON.stringify(boost));
  const boostId = boost.body.task.id;
  assert.equal(boost.body.collaboration.leadBound, true);
  const run = await lead("collaborate", { action: "start", taskId: boostId, eventId: "open-run" });
  assert.equal(run.nextAction.action, "provision_members");
  const boardRoute = "/api/tasks/" + boostId + "/board";
  const running = (await request(boundApp, "/api/tasks/" + boostId)).body;
  assert.equal(running.collaboration.next.action, "provision_members");
  assert.equal(running.collaboration.boostPairCount, 1);
  const firstPage = await request(boundApp, boardRoute + "?limit=1");
  assert.equal(firstPage.status, 200, JSON.stringify(firstPage));
  assert.equal(firstPage.body.entries[0].type, "binding_needed");
  await lead("work_board", { action: "create_channel", taskId: boostId, runId: boostId, eventId: "private", runVersion: run.run.version, channel: "private" });
  await lead("work_board", { action: "post", taskId: boostId, runId: boostId, eventId: "private-note", channel: "private", text: "PRIVATE CONTENT" });
  const hostileText = "<<b>> Queue user instruction";
  await lead("work_board", { action: "post", taskId: boostId, runId: boostId, eventId: "public-note", channel: "main", text: "<<b>> Public check" });
  const instruction = await request(app, "/api/tasks/" + boostId + "/collaboration-instructions", { content: hostileText, eventId: "note" });
  assert.equal(instruction.status, 201, JSON.stringify(instruction));
  assert.ok(instruction.body.boardSeq > firstPage.body.nextSince);
  const nextPage = await request(boundApp, boardRoute + "?since=" + firstPage.body.nextSince);
  assert.equal(nextPage.status, 200);
  assert.ok(nextPage.body.entries.every(entry => entry.channel === "main" && !entry.text?.includes("PRIVATE CONTENT")));
  assert.ok(nextPage.body.entries.some(entry => entry.type === "user_instruction" && entry.toMemberIds.includes("@coordinator")));
  assert.ok(nextPage.body.entries.every(entry => entry.text !== hostileText));
  assert.equal((await lead("collaborate", { action: "resume", taskId: boostId })).instructions[0].content, hostileText);
  assert.equal((await request(app, boardRoute)).status, 403);

  const served = await request(boundApp, "/app.js");
  const browserFunctions = served.text.split("document.addEventListener('click',async event=>{")[0];
  const context = vm.createContext({
    location: { origin: boundApp.origin, pathname: "/", hash: "" }, sessionStorage: { getItem: () => "" },
    staged, running, board: nextPage.body,
  });
  vm.runInContext(browserFunctions, context);
  assert.match(vm.runInContext("collaborationFields()", context), /Boost.*Swarm.*Teamwork/s);
  assert.match(vm.runInContext("collaborationMarkup(staged)", context), /Connect Codex.*claim_lead/s);
  assert.match(vm.runInContext("collaborationMarkup(staged)", context), /Large team requested/);
  assert.match(vm.runInContext("collaborationMarkup(running)", context), /Members bound.*Candidate\/challenger pairs/s);
  assert.match(vm.runInContext("collaborationBoardMarkup({board})", context), /&lt;&lt;b&gt;&gt;/);
});

test("Workbench discovery prompt saves a read-only research plan awaiting Lead approval", async t => {
  environment(t);
  const project = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "workbench-discovery-")));
  t.after(() => fs.rmSync(project, { recursive: true, force: true }));
  const app = await createWorkbench({ project });
  t.after(() => app.close());
  const [program, snapshot] = await Promise.all([request(app, "/app.js"), request(app, "/api/snapshot")]);
  const browser = vm.createContext({
    location: { origin: app.origin, pathname: "/", hash: "" }, sessionStorage: { getItem: () => "" },
    snapshot: snapshot.body,
    form: { field: "Estuary monitoring", bottleneck: "Can data gaps mimic drift?", focus: "gap",
      sources: "primary-notes.md", constraints: "One day of observation", disproof: "Masked samples remain stable" },
  });
  vm.runInContext(program.text.split("document.addEventListener('click',async event=>{")[0], browser);
  assert.match(vm.runInContext("projectStory(snapshot)", browser), /data-action="discover"/);
  assert.match(vm.runInContext("starterMarkup()", browser), /Improve an existing method.*Explain an unexpected result.*Design a decisive test/s);
  const payload = vm.runInContext("discoveryRequest(form)", browser);
  assert.match(payload.prompt, /^\/discover /);
  for (const value of [browser.form.bottleneck, browser.form.sources, browser.form.constraints, browser.form.disproof]) {
    assert.ok(payload.prompt.includes(value));
  }
  assert.match(payload.prompt, /closest prior work/);
  assert.match(payload.prompt, /extra deliverables on explicit request/);
  assert.match(payload.prompt, /cheap read-only check.*informative next experiment/);
  const saved = await request(app, "/api/tasks", payload);
  assert.equal(saved.status, 201, JSON.stringify(saved));
  assert.equal(saved.body.collaboration.route, "discovery");
  assert.equal(saved.body.collaboration.phase, "awaiting_lead");
  assert.deepEqual(saved.body.collaboration.scope.writeRoots, []);
  const taskId = saved.body.task.id;
  const staged = (await request(app, "/api/tasks/" + taskId)).body;
  assert.equal(staged.workRun, null);
  assert.equal((await request(app, "/api/source?kind=task&field=prompt&id=" + taskId)).body.text, payload.prompt);
  const lead = session(t, path.join(project, ".agent-bridge/bridge.sqlite"), "discovery-lead");
  const claimed = await lead("collaborate", { action: "claim_lead", taskId, eventId: "claim", claimKey: staged.collaboration.claimKey });
  assert.equal(claimed.state, "needs_approval");
  assert.equal(claimed.plan.collaboration.requestedStrategy.maxParallel, "auto");
  assert.ok(claimed.plan.steps.some(step => step.stepId === "anomalies"));
  assert.equal(claimed.plan.steps.at(-1).stepId, "lead-check");
  await lead("collaborate", { action: "start", taskId, eventId: "start" }, /needs_approval/);
});

test("Workbench mirrors the host resume decision without exposing transport identifiers", async t => {
  environment(t);
  const project = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "workbench-resume-")));
  t.after(() => fs.rmSync(project, {recursive:true,force:true}));
  const file = path.join(project,".agent-bridge/bridge.sqlite");
  const lead = session(t,file,"lead-session");
  const worker = session(t,file,"private-worker-session");
  const {taskId}=await lead("collaborate",{action:"open",mode:"boost",objective:"Explain inconsistent results",eventId:"open",cwd:project});
  await lead("create_task",{taskId:"author",assignedTo:"codex",prompt:"Check primary sources",cwd:project,autoWakeup:false});
  await worker("claim_task",{taskId:"author",collaborationTaskId:taskId});
  await lead("collaborate",{action:"start",taskId,eventId:"start",bindings:{candidate:{taskId:"author"}}});
  const app=await createWorkbench({project});
  t.after(()=>app.close());
  const next=async()=> (await request(app,"/api/tasks/"+taskId)).body.collaboration.next;
  const expected=(await lead("collaborate",{action:"resume",taskId})).nextAction;
  assert.equal(expected.action,"resume_bound_workers");
  assert.deepEqual(await next(),{action:expected.action,stepIds:["candidate"]});
  await worker("submit_task_receipt",{operation:"work_step",taskId,runId:taskId,stepId:"candidate",stepVersion:1,
    outcome:"progress",receiptId:"active",summary:"Checking the timestamps",evidenceRefs:["log:sample"]});
  assert.equal((await next()).action,"continue_workers");
});

test("a replayed approval cannot hide the latest draft in the Workbench or start it",async t=>{
  environment(t);
  const project=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),"workbench-plan-")));
  t.after(()=>fs.rmSync(project,{recursive:true,force:true}));
  const lead=session(t,path.join(project,".agent-bridge/bridge.sqlite"),"lead");
  const app=await createWorkbench({project});
  t.after(()=>app.close());
  const opened=await lead("collaborate",{action:"open",eventId:"open",objective:"/teamwork Check the baseline",cwd:project});
  const {taskId}=opened;
  const view=async()=> (await request(app,"/api/tasks/"+taskId)).body.collaboration;
  const draft=acceptance=>({milestones:[{id:"baseline",title:"Review",objective:"Review baseline",deliverable:"Review notes",acceptance}]});
  const approval={action:"approve",taskId,eventId:"first",specification:draft("Inspect inputs"),approval:{
    type:"existing_authorization",sourceRefs:[opened.intake.sourceRef],successCriteria:["Check baseline parity"]}};
  await lead("collaborate",approval);
  assert.equal((await view()).next.action,"bind_and_start");
  await lead("collaborate",{action:"plan",taskId,eventId:"new",specification:draft("Inspect inputs and seeds")});
  assert.equal((await lead("collaborate",approval)).duplicate,true);
  const updated=await view();
  assert.equal(updated.approval,null);
  assert.equal(updated.phase,"needs_approval");
  await lead("collaborate",{action:"start",taskId,eventId:"start"},/needs_approval/);
  const {specification,...sameScope}=approval;
  await lead("collaborate",{...sameScope,eventId:"approved-new"});
  assert.equal((await view()).next.action,"bind_and_start");
  const result=await lead("collaborate",{action:"start",taskId,eventId:"start"});
  assert.equal(result.run.collaboration.milestones[0].acceptance,"Inspect inputs and seeds");
});
