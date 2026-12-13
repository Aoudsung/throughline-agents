import assert from "node:assert/strict";
import test from "node:test";
import { prepareCollaboration, parseCollaborationIntent } from "../src/domain/collaboration-playbook.mjs";
import { workerCapacity, waveCapacity } from "../src/domain/worker-capacity.mjs";
import { MemoryRepositories } from "../src/domain/memory-repos.mjs";
import { EffectsQueue, Later } from "../src/store/effects-queue.mjs";
import { SlotScheduler } from "../src/runtime/slot-scheduler.mjs";
import { BridgeDatabase } from "../src/core/bridge-db.mjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const plan = (objective, specification = {}) =>
  prepareCollaboration({objective, domain:"research", specification});
const topic = n => ({id:"case-"+n, title:"Condition "+n, objective:"Test mechanism in regime "+n,
  deliverable:"Prediction under condition "+n, acceptance:"Compare to the matched null."});

test("Throughline varies research work by independent evidence, not a requested headcount", () => {
  const narrow = plan("/discover 只核对这个反例的推导。");
  const regular = plan("/discover Compare proposed explanations of the observed error.");
  const broad = plan("$throughline-teamwork 请使用超大规模多智能体协作分析研究方案。核对因果、数据泄漏、消融、理论推导、统计功效、鲁棒性和计算成本。");
  assert.equal(broad.plan.collaboration.requestedStrategy.teamSize,"large");
  assert.equal(broad.plan.collaboration.requestedStrategy.maxParallel,"auto");
  assert.ok(narrow.scheduling.demand < regular.scheduling.demand);
  assert.ok(regular.scheduling.demand < broad.scheduling.demand);
  assert.equal(broad.scheduling.demand,new Set(broad.plan.steps.filter(s=>!s.dependsOn.length).map(s=>s.memberId)).size);
  assert.equal(broad.plan.steps.at(-1).stepId,"lead-check");
  assert.ok(broad.plan.steps.every(s=>!s.writeRoots.length));
  assert.equal(plan("/discover Use a large team. Only check this implication.").scheduling.demand,narrow.scheduling.demand);
  const explicit = plan("/throughline-teamwork Use a very large team to assess the evidence.",{milestones:[topic(1)]});
  assert.equal(explicit.scheduling.demand,1);
  const bullets = plan("/throughline-teamwork 独立核对\n- 首个对照成立吗？\n- 存在选择偏差吗？\n- 存在选择偏差吗？");
  assert.equal(bullets.scheduling.demand,2);
  assert.equal(parseCollaborationIntent("$throughline-teamwork 不要使用超大规模多智能体协作。").requestedStrategy.teamSize,"default");
  assert.equal(parseCollaborationIntent("/throughline-teamwork Use a massive multi-agent team for this investigation.").requestedStrategy.teamSize,"large");
});

test("arbitrary independent research tracks, nested challenges, explicit bounds and old syntax",()=>{
  const tracks=Array.from({length:48},(_,i)=>topic(i));
  const result=plan("$throughline-teamwork 组建超大规模多智能体团队。每项委派都用 /throughline-boost。", {tracks,maxParallel:7});
  assert.equal(result.scheduling.demand,tracks.length);
  assert.equal(result.scheduling.ceiling,7);
  assert.ok(result.scheduling.available<=7);
  assert.ok(result.plan.collaboration.boostPairs.length>=tracks.length);
  const cap=plan("/teamwork Same request",{tracks,maxParallel:"auto"});
  assert.equal(cap.scheduling.demand,48);
  assert.equal(cap.plan.collaboration.requestedStrategy.maxParallel,"auto");
  const tight=plan("/teamwork Same request",{tracks,hostSlots:1});
  assert.equal(tight.scheduling.available,1);
  assert.deepEqual(tight.plan,cap.plan);
  assert.throws(()=>plan("/teamwork Same request",{tracks,hostSlots:-1}),/hostSlots/);
  for(const invalid of [0,-1,1.2,"3"])assert.throws(()=>plan("/teamwork Same request",{tracks,maxParallel:invalid}),/maxParallel/);
  assert.throws(()=>plan("/discover A question",{tracks:[topic(0),{...topic(1),objective:topic(0).objective}]}),/distinct/);
  assert.throws(()=>plan("/discover A question",{tracks:[{...topic(2),writeRoots:["src"]}]}),/read-only/);
  assert.throws(()=>plan("/discover A question",{tracks:[topic(0),{...topic(1),dependsOn:["case-0"]}]}),/dependencies/);
  const specialized=plan("/discover A question",{tracks});
  assert.ok(specialized.scheduling.demand>=48);
  assert.equal(specialized.plan.steps.filter(s=>s.stepId.startsWith("case-")).length,48);
  const chained=plan("$teamwork 核对两个相继的实验", {milestones:[topic(1),{...topic(2),dependsOn:["case-1"]}]});
  assert.equal(chained.scheduling.demand,1);
});

test("workers sharing SQLite cannot overbook capacity or overlap a second turn in a busy session", t=>{
  const prev=process.env.BRIDGE_MAX_WORKERS;
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"throughline-scheduling-"));
  const file=path.join(dir,"bridge.sqlite");
  const a=new BridgeDatabase(file), b=new BridgeDatabase(file);
  t.after(()=>{
    if (prev===undefined) delete process.env.BRIDGE_MAX_WORKERS;
    else process.env.BRIDGE_MAX_WORKERS=prev;
    for(const db of [a,b]){ db.stopCrossProcessWatcher(); db.db.close(); }
    fs.rmSync(dir,{recursive:true,force:true});
  });
  a._scheduleWakeupForMessage=()=>{};
  a.engine.isWakeupGuarded=()=>false;
  for(const taskId of ["a","b","same","human"]){
    a.createTask({taskId,cwd:dir,fromAgent:"codex",assignedTo:"antigravity",prompt:"Read a fixture"});
    a.configureWakeupRoute({taskId,toAgent:"codex",targetSessionId:taskId==="same"?"a":taskId,driver:"manual"});
    a.sendMessage({taskId,fromAgent:"antigravity",toAgent:"codex",content:"Check evidence",
      metadata:{userInitiated:taskId==="human"}});
  }
  const claim=(db,id)=>db.engine.claimPendingWakeup(id,{workerPid:process.pid,toAgent:"codex"});
  process.env.BRIDGE_MAX_WORKERS="1";
  const first=claim(a,"a");
  assert.ok(first.claimed);
  assert.equal(claim(b,"b").reason,"worker_slots_full");
  assert.equal(claim(b,"same").reason,"target_session_busy");
  assert.ok(claim(b,"human").claimed);
  assert.equal(b.store.listRoutes({inFlightOnly:true}).length,2);
  assert.equal(b.getWakeupRoute("b").consecutive_failures,0);
  for (const id of ["a","human"]) a.store.putRoute({...a.getWakeupRoute(id),in_flight:0,worker_pid:null});
  assert.ok(claim(b,"b").claimed);
});

test("capacity follows CPU and memory pressure, reserved human slot and recovery",async()=>{
  const resources={cores:16,load:0,memory:20000,bytesPerWorker:1000,hostLimit:Infinity};
  const sample=()=>workerCapacity(resources);
  const slots=new SlotScheduler({capacityProvider:sample});
  assert.equal(sample().maxWorkers,16);
  assert.equal(waveCapacity({maxParallel:"auto"},2,0,sample()).available,2);
  const active=Array.from({length:8},(_,i)=>slots.acquire("job-"+i));
  resources.memory=2000;
  assert.equal(slots.status().maxWorkers,2);
  assert.equal(slots.status().normalInUse,8);
  assert.throws(()=>slots.acquire("wait"),Later);
  const human=slots.acquire("human",{userInitiated:true});
  assert.equal(human.pool,"human_priority");
  human.release();
  for(const lease of active)lease.release();
  resources.memory=20000;
  resources.load=22;
  assert.ok(slots.maxWorkers<8);
  resources.load=0;
  resources.hostLimit=5;
  assert.equal(slots.maxWorkers,5);
  await assert.rejects(slots.runWithSlot("failure",{},async()=>{throw Error("trial")}),/trial/);
  assert.equal(slots.status().totalInUse,0);
});

test("independent deliveries refill immediately, preserve coalescing and avoid parallel turns for one task",async()=>{
  const queue=new EffectsQueue({repos:new MemoryRepositories()});
  const gates=new Map(), entered=[];
  const handler=effect=>{
    const key=effect.effect_key;
    entered.push(key);
    if (!key.startsWith("fast")) {
      const gate=Promise.withResolvers();
      gates.set(key,gate);
      return gate.promise;
    }
  };
  queue.registerHandler("wakeup",handler);
  queue.registerHandler("channel_check",handler);
  for(const key of ["slow","fast1","fast2"])queue.enqueue({kind:"wakeup",effectKey:key});
  const first=queue.launchDue({capacity:2});
  assert.equal(first.length,2);
  await first[1];
  assert.deepEqual(entered,["slow","fast1"]);
  queue.enqueue({kind:"channel_check",effectKey:"slow"});
  queue.enqueue({kind:"wakeup",effectKey:"slow",payload:{revision:2}});
  const next=queue.launchDue({capacity:2});
  assert.equal(next.length,1);
  await next[0];
  assert.deepEqual(entered,["slow","fast1","fast2"]);
  queue.enqueue({kind:"wakeup",effectKey:"human",priority:"human_priority"});
  const urgent=queue.launchDue({capacity:1,reserved:1});
  assert.equal(urgent.length,1);
  await Promise.resolve();
  gates.get("human").resolve();
  gates.get("slow").resolve();
  assert.equal((await first[0]).status,"coalesced_newer_generation");
  await queue.idle();
  assert.equal(queue.inFlight.size,0);
  assert.equal(queue.listPending().length,2);
});
