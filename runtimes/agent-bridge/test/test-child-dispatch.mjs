import "./fixtures/offline-effort.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, symlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { BridgeDatabase } from "../src/core/bridge-db.mjs";
import { registerBridgeTools } from "../src/core/bridge-tools.mjs";
import { resolveDispatchEffort } from "../src/core/dispatch-effort.mjs";
import { McpStdioServer } from "../src/core/mcp-server.mjs";
import { buildCodexExecCliArgs } from "../src/core/preflight.mjs";
import { loadCollaboratorPolicy, saveCollaboratorPolicy } from "../src/core/collaborator-registry.mjs";
import { submitWorkRunReceipt } from "../src/domain/work-run.mjs";
import { codexLauncher } from "../src/core/router-client.mjs";
import { isCollaborationCommand, parseCollaborationIntent } from "../src/domain/collaboration-playbook.mjs";

const model = "gpt-6.2-sol";

test("only retired standalone Codex package paths follow the official current launcher", t=>{
  const home=mkdtempSync(path.join(os.tmpdir(),"standalone-"));
  t.after(()=>rmSync(home,{recursive:true,force:true}));
  const root=path.join(home,".codex","packages","standalone");
  const old=path.join(root,"releases","0.172.0-aarch64-apple-darwin","bin","codex");
  const current=path.join(root,"current","bin","codex");
  assert.equal(codexLauncher(old,home),old);
  mkdirSync(path.dirname(current),{recursive:true});
  symlinkSync(process.execPath,current);
  assert.equal(codexLauncher(old,home),current);
  assert.equal(codexLauncher(path.join(home,"custom","codex"),home),path.join(home,"custom","codex"));
  mkdirSync(path.dirname(old),{recursive:true});
  assert.equal(codexLauncher(old,home),old);
  symlinkSync(process.execPath,old);
  assert.equal(codexLauncher(old,home),old);
});

function makeHarness(t) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "effort-matrix-"));
  const db = new BridgeDatabase(path.join(dir, ".agent-bridge", "bridge.sqlite"));
  const server = new McpStdioServer({ name: "agent_bridge", version: "fixtures" });
  const launched = [];
  const pool = {
    async executeWithFallback(spec) {
      launched.push(spec);
      return {
        ok: true, sessionId: spec.sessionId || "child-" + launched.length,
        transport: "fixture", actualModel: spec.model, modelVerifiedBy: "runtime_init_metadata",
        response: "OK",
      };
    },
  };
  const saved = { CODEX_BIN: process.env.CODEX_BIN, AGY_BIN: process.env.AGY_BIN };
  process.env.CODEX_BIN = process.execPath;
  process.env.AGY_BIN = process.execPath;
  registerBridgeTools(server, db, { defaultCaller:"codex", toolProfile:"compact",
    warmPool:pool, clientWorkspace:dir });
  t.after(() => {
    for (const [k,v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    db.stopCrossProcessWatcher?.();
    db.db.close();
    rmSync(dir,{recursive:true,force:true});
  });
  return { db, dir, launched, run:args => server.tools.get("bridge_dispatch").handler({cwd:dir,...args}) };
}

test("direct exec, fork, review, automatic target and re-use select before starting the intended model", async t => {
  const { run, db, launched } = makeHarness(t);
  const simple = await run({ target:"codex", model, prompt:"Count" });
  assert.equal(simple.effortRouting.source, "luna_judge");
  assert.equal(simple.effort,"low");
  assert.equal(db.getTaskById(simple.taskId).metadata.executionObserved?.actualEffort, null);
  const other = await run({ target:"codex", model, prompt:"COMPLEX_FIXTURE", reuseWarmSession:true });
  assert.equal(other.effort,"high");
  assert.notEqual(simple.taskId,other.taskId);
  const same = await run({ target:"codex", model, prompt:"Continue", taskId:other.taskId, action:"resume" });
  assert.equal(same.effort,"high");
  assert.equal(same.effortRouting.source,"task_binding");
  const override = await run({ target:"codex", model, prompt:"Continue", taskId:other.taskId, action:"resume", effort:"medium" });
  assert.equal(override.effort,"medium");
  for (const action of ["review","fork"]) {
    const res=await run({ target:"codex",action,model,prompt:"COMPLEX_FIXTURE"});
    assert.equal(res.effort,"high");
  }
  const auto=await run({target:"auto",model,prompt:"COMPLEX_FIXTURE"});
  assert.equal(auto.effort,"high");
  assert.equal(db.getTaskById(auto.taskId).metadata.planId,auto.planId);
  assert.deepEqual(launched.map(item=>item.effort),["low","high","high","medium","high","high","high"]);
  assert.ok(launched.every(item=>item.effort===item.prefixContract.effort && item.model===model));
});

test("all collaboration spellings map to the same mode and preserve the original request",()=>{
  for (const mode of ["boost","swarm","teamwork"]) {
    const reference=parseCollaborationIntent("/"+mode+" Check the results.");
    for(const alias of ["/"+mode,"$"+mode,"$throughline-"+mode,"/throughline-"+mode,"[/throughline-"+mode+"](slashCommand;throughline-"+mode+")","$codex_"+mode,"/codex_"+mode,"[/codex_"+mode+"](slashCommand;codex_"+mode+")"]) {
      const text=alias+" Check the results.";
      assert.equal(isCollaborationCommand(text),true);
      const intent=parseCollaborationIntent(text);
      assert.deepEqual(intent,{...reference,originalPrompt:text});
    }
  }
  assert.equal(isCollaborationCommand("quote /codex_swarm as text"),false);
  assert.equal(isCollaborationCommand("/codex_boosted sample"),false);
});

test("compact and legacy calls use the same planner, judgment cache, permissions and spawn arguments", async t=>{
  const {db,dir,run}=makeHarness(t);
  const legacy=new McpStdioServer({name:"legacy_compat",version:"fixture"});
  registerBridgeTools(legacy,db,{defaultCaller:"codex",toolProfile:"lead",clientWorkspace:dir});
  const prompt="COMPLEX_FIXTURE inspect the contract";
  const compact=await run({target:"codex",action:"plan_only",taskId:"one-child",prompt,
    model,workload:"log_evidence_extract",readRoots:["."],writeRoots:[]});
  const previous=await legacy.tools.get("bridge_plan_dispatch").handler({cwd:dir,objective:prompt,
    taskKey:"one-child",explicitModel:model,explicitChannel:"codex",workload:"log_evidence_extract"});
  for(const key of ["selectedAgent","selectedModel","selectedChannel","selectedEffort","selectedRole",
                    "spawnArgs","handoffBootstrap","isolationProfile","effortReason","reuseDecision"]) {
    assert.deepEqual(previous[key],compact.plan[key],key);
  }
  assert.equal(compact.plan.effortSource,"luna_judge");
  assert.equal(previous.effortSource,"task_cache");
  assert.equal(previous.effortCached,true);
  assert.equal(previous.planId,compact.planId);
  assert.equal(JSON.parse(db.getContext("dispatch_plans:"+previous.planId).value).selectedEffort,"high");
  const task=await run({action:"create_task",planId:previous.planId,prompt,readRoots:["."]});
  const again=await run({action:"plan_only",taskId:"one-child",target:"codex",model,prompt,workload:"log_evidence_extract"});
  assert.equal(again.planId,previous.planId);
  assert.equal(JSON.parse(db.getContext("dispatch_plans:"+again.planId).value).boundTaskId,task.task.id);
  const other=await run({action:"plan_only",taskId:"sibling",target:"codex",model,prompt,workload:"log_evidence_extract"});
  assert.notEqual(other.planId,again.planId);
});

test("a planned assignment keeps one decision through task creation, execution and re-entry", async t => {
  const {run,db,launched}=makeHarness(t);
  const p=await run({action:"plan_only",target:"codex",model,prompt:"COMPLEX_FIXTURE"});
  assert.deepEqual(p.plan.spawnArgs,{model,reasoning_effort:"high",fork_turns:"none"});
  const planned=await run({planId:p.planId,prompt:"Complete this part."});
  assert.equal(planned.effortRouting.source,"plan");
  assert.equal(planned.effort,"high");
  await assert.rejects(run({planId:p.planId,prompt:"A sibling wants to reuse the first plan."}),/already bound/);
  const next=await run({action:"plan_only",target:"codex",model,prompt:"COMPLEX_FIXTURE"});
  const queued=await run({action:"create_task",planId:next.planId,prompt:"Complete compatible assignment",readRoots:["."]});
  const attached=await run({action:"exec",target:"codex",taskId:queued.task.id});
  assert.equal(attached.effort,"high");
  assert.equal(db.getTaskById(queued.task.id).metadata.effortRouting.effort,"high");
  await assert.rejects(run({planId:p.planId,effort:"low",prompt:"Run"}),/conflict/i);
  await assert.rejects(run({planId:p.planId,target:"antigravity",prompt:"Run"}),/conflict/i);
  const manual=await run({action:"resume",taskId:planned.taskId,effort:"medium",prompt:"Use the new level"});
  assert.equal(manual.effort,"medium");
  const follow=await run({action:"resume",taskId:planned.taskId,prompt:"Keep going"});
  assert.equal(follow.effort,"medium");
  assert.equal(launched.length,4);
});

test("direct launches, subfolders, sync and step changes respect the selected scope", async t => {
  const {db, dir, run, launched} = makeHarness(t);
  const sub = path.join(dir, "package");
  mkdirSync(sub);
  const rules={core:{models:[model],thinkingEffort:["medium","high"]}};
  const blocked=["gpt-42.1-test"];
  saveCollaboratorPolicy(dir, {effortRoutingPolicy:rules,forbiddenExecutorModels:blocked,
    supportedEffortsByModel:{[model]:["low","medium","high"]}});
  saveCollaboratorPolicy(dir, {authority:"keep routing constraints"});
  const policy=loadCollaboratorPolicy(sub);
  assert.deepEqual(policy.effortRoutingPolicy,rules);
  assert.deepEqual(policy.forbiddenExecutorModels,blocked);
  assert.deepEqual(policy.supportedEffortsByModel[model],["low","medium","high"]);
  await assert.rejects(run({target:"codex",model:"gpt-6.3-astra",prompt:"Count",cwd:sub}),/role list/);
  assert.equal(launched.length,0);
  const task={id:"member",required_model:model,metadata:{
    dispatchSelection:{selectedAgent:"codex",selectedChannel:"codex",selectedModel:model,selectedEffort:"high"},
    effortRouting:{effort:"high",model,stepId:"old"}, effort:"high"}};
  const params={bridgeDb:db, target:"codex", model, task, cwd:sub, prompt:"Count"};
  const next=await resolveDispatchEffort({...params,args:{stepId:"new"}});
  assert.deepEqual([next.source,next.effort],["luna_judge","medium"]);
  const fork=await resolveDispatchEffort({...params,action:"fork"});
  assert.equal(fork.effort,"medium");
  const replayed=await resolveDispatchEffort({...params,args:{planId:"old",stepId:"new",stepVersion:1}});
  assert.equal(replayed.effort,"medium");
  const replayedFork=await resolveDispatchEffort({...params,action:"fork",args:{planId:"old"}});
  assert.equal(replayedFork.source,"luna_judge");
  assert.equal(replayedFork.effort,"medium");
  writeFileSync(path.join(sub,".git"),"gitdir: separate");
  assert.equal(loadCollaboratorPolicy(sub,{fallbackToLegacy:false}),null);
});

test("a plan can bind one pre-created task and cannot be replayed onto a sibling",async t=>{
  const {db,run,launched}=makeHarness(t);
  const a=await run({action:"create_task",target:"codex",model,prompt:"Member A",readRoots:["."]});
  const b=await run({action:"create_task",target:"codex",model,prompt:"Member B",readRoots:["."]});
  const p=await run({action:"plan_only",target:"codex",model,prompt:"COMPLEX_FIXTURE"});
  const attached=await run({taskId:a.task.id,planId:p.planId});
  assert.equal(attached.effort,"high");
  assert.equal(db.getTaskById(a.task.id).metadata.planId,p.planId);
  assert.equal(JSON.parse(db.getContext("dispatch_plans:"+p.planId).value).boundTaskId,a.task.id);
  await assert.rejects(run({taskId:b.task.id,planId:p.planId}),/already bound/);
  assert.equal(db.getTaskById(b.task.id).metadata.planId,undefined);
  const own=await run({taskId:b.task.id});
  assert.equal(own.effort,"low");
  assert.equal(launched.length,2);
});

test("implicit ready steps in a real work run select their own level",async t=>{
  const {db,dir,run}=makeHarness(t);
  const base={fromAgent:"codex",assignedTo:"codex",cwd:dir,prompt:"Fixture",protocolVersion:2,
    contract:{}, permissions:{readRoots:["."],writeRoots:[]}};
  const conversationId="member-session";
  db.createTask({...base,taskId:"member",requiredModel:model,
    requiredConversationId:conversationId,boundConversationId:conversationId});
  db.createTask({...base,taskId:"root",actorAgent:"codex",actorSessionId:"leader",
    requiredConversationId:"leader",workMode:"milestone",workPlan:{
      members:[{memberId:"owner",agent:"codex",taskId:"member",conversationId}],
      steps:[{stepId:"count",memberId:"owner"},{stepId:"audit",memberId:"owner",dependsOn:["count"]}],
      requirements:[{requirementId:"proof",description:"Cross-check",stepIds:["audit"]}]}});
  const first=await run({taskId:"member",prompt:"Count"});
  assert.deepEqual([first.effortRouting.stepId,first.effort],["count","low"]);
  submitWorkRunReceipt(db.engine,{taskId:"root",runId:"root",stepId:"count",stepVersion:1,
    receiptId:"count-receipt",actorAgent:"codex",actorSessionId:conversationId,
    summary:"Counted.",evidenceRefs:["artifact:count"],outcome:"delivered"});
  const second=await run({taskId:"member",prompt:"COMPLEX_FIXTURE"});
  assert.deepEqual([second.effortRouting.stepId,second.effort],["audit","high"]);
  assert.equal(second.effortRouting.stepVersion,1);
  const follow=await run({taskId:"member",prompt:"Continue"});
  assert.equal(follow.effortRouting.source,"task_binding");
  assert.equal(follow.effort,"high");
});

test("forking a bound task takes a fresh decision and preserves the parent session",async t=>{
  const {db,run,launched}=makeHarness(t);
  const parent=await run({target:"auto",model,prompt:"Count",deliveryMode:"read_only"});
  assert.equal(parent.effort,"low");
  const request={taskId:parent.taskId,planId:parent.planId,action:"fork",prompt:"COMPLEX_FIXTURE"};
  await assert.rejects(run({...request,deliveryMode:"direct"}),/widen/);
  const child=await run(request);
  assert.notEqual(child.taskId,parent.taskId);
  assert.equal(child.effort,"high");
  assert.equal(child.effortRouting.source,"luna_judge");
  assert.equal(launched.at(-1).preferOneShot,true);
  assert.equal(db.getTaskById(parent.taskId).metadata.effort,"low");
  assert.equal(db.getTaskById(parent.taskId).bound_conversation_id,parent.sessionId);
});

test("fixed roles, configuration overrides, pause and judge errors cannot silently change tiers", async t => {
  const {run,db,launched}=makeHarness(t);
  const r=await run({target:"codex",model,prompt:"Count",configOverrides:['"model_reasoning_effort"="xhigh"']});
  assert.equal(r.effort,"xhigh");
  assert.equal(r.effortRouting.source,"explicit_user");
  assert.ok(!launched[0].prefixContract.configOverrides.some(v=>v.includes("model_reasoning_effort")));
  const fixed=await run({target:"codex",action:"plan_only",model:"gpt-6-luna",workload:"runtime_status_monitor",prompt:"Read a status"});
  assert.equal(fixed.plan.selectedEffort,"low");
  await assert.rejects(run({target:"codex",action:"plan_only",model:"gpt-6-luna",workload:"runtime_status_monitor",effort:"high",prompt:"Read a status"}),/fixed effort/);
  await assert.rejects(run({target:"codex",model,prompt:"ROUTE_FAILURE_FIXTURE"}),/judge failure/);
  await assert.rejects(run({target:"codex",model,effort:"low",prompt:"Count",configOverrides:["model_reasoning_effort=high"]}),/conflict/i);
  db.setControlState({paused:true,reason:"test"});
  await assert.rejects(run({target:"codex",model,prompt:"next task"}),/paused/i);
  assert.equal(launched.length,1);
});

test("assignments isolate sibling cache entries and coalesce only the same task and step", async t => {
  const {db,dir}=makeHarness(t);
  let calls=0;
  const params={bridgeDb:db,target:"codex",model,cwd:dir,prompt:"same text",action:"exec",
    judgeRunner:async()=>{calls++; return {effort:"medium",reason:"spec"};},
    catalogProvider:async()=>["low","medium","high"]};
  await Promise.all([resolveDispatchEffort(params),resolveDispatchEffort(params)]);
  assert.equal(calls,2);
  const task={id:"fixed-task",metadata:{}};
  await Promise.all(Array.from({length:5},()=>resolveDispatchEffort({...params,task,args:{stepId:"first"}})));
  assert.equal(calls,3);
  const other=await resolveDispatchEffort({...params,task,args:{stepId:"second"}});
  assert.equal(calls,4);
  assert.equal(other.source,"luna_judge");
  const repeated=await resolveDispatchEffort({...params,task,args:{stepId:"second"}});
  assert.equal(calls,4);
  assert.equal(repeated.source,"task_cache");
  assert.ok(buildCodexExecCliArgs({model,effort:repeated.effort}).includes('model_reasoning_effort="medium"'));
});
