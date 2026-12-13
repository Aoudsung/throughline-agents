import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { BridgeDatabase } from "../src/core/bridge-db.mjs";
import { registerBridgeTools } from "../src/core/bridge-tools.mjs";
import { validateCollaborationMemberScope } from "../src/domain/work-run.mjs";
import { deriveRootRecommendedCommands } from "../src/domain/model.mjs";
import { McpStdioServer } from "../src/core/mcp-server.mjs";
import { ProjectReader } from "../src/workbench/reader.mjs";

function setup(t) {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "bridge-recipes-"));
  const dbPath = path.join(project, "bridge.sqlite");
  const databases = [];
  const env = {
    MCP_CALLER_AGENT: undefined, MCP_TARGET_AGENT: undefined, MCP_ONE_SHOT_WORKER: "1",
    BRIDGE_DISABLE_WAKEUP_DAEMON: "1", BRIDGE_DISABLE_CLI_WAKEUP: "1",
    RESEARCH_MEMORY_PROJECT: undefined,
  };
  for (const [key, value] of Object.entries(env)) {
    const original = process.env[key];
    t.after(() => {
      if (original === undefined) delete process.env[key];
      else process.env[key] = original;
    });
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  t.after(() => {
    for (const db of databases) {
      db.stopCrossProcessWatcher();
      db.db.close();
    }
    fs.rmSync(project, { recursive: true, force: true });
  });
  function connect(callerSessionId, toolProfile = "lead") {
    const db = new BridgeDatabase(dbPath);
    databases.push(db);
    const server = new McpStdioServer({ name: callerSessionId });
    registerBridgeTools(server, db, { defaultCaller: "codex", callerSessionId, toolProfile });
    let sequence = 0;
    let response;
    server._send = value => { if (value.id !== undefined) response = value; };
    return async (tool, args, errorPattern) => {
      const id = ++sequence;
      await server._dispatch({ jsonrpc: "2.0", id, method: "tools/call", params: { name: "bridge_" + tool, arguments: args } });
      assert.equal(response?.id, id);
      assert.equal(response.error, undefined);
      const result = JSON.parse(response.result.content[0].text);
      if (errorPattern) {
        assert.equal(response.result.isError, true, JSON.stringify(result));
        assert.match(result.error, errorPattern);
      } else {
        assert.equal(response.result.isError, false, JSON.stringify(result));
        assert.notEqual(result.ok, false);
      }
      return result;
    };
  }
  const lead = connect("lead");
  async function provision(taskId, role, { attest = true, sessionId = "worker-" + role.memberId, writeRoots = role.writeRoots ?? [] } = {}) {
    const memberTaskId = taskId + "-" + role.memberId;
    await lead("create_task", {
      taskId: memberTaskId, prompt: "Scoped worker bootstrap for " + role.memberId,
      cwd: project, assignedTo: "codex", autoWakeup: false, writeRoots,
      ...(!attest && { requiredConversationId: sessionId }),
    });
    const worker = connect(sessionId, "worker");
    if (attest) await worker("claim_task", { taskId: memberTaskId, collaborationTaskId: taskId });
    return { worker, memberTaskId };
  }
  function bind(taskId, run, role, memberTaskId, errorPattern) {
    return lead("collaborate", { action: "bind", taskId, memberId: role.memberId, memberTaskId,
      eventId: "bind-" + role.memberId, runVersion: run.version }, errorPattern);
  }
  return { project, connect, lead, provision, bind };
}

function track(id, objective, overrides = {}) {
  return { id, title: objective, objective, deliverable: objective + " artifact", acceptance: "Replay the scoped check for " + id, ...overrides };
}

function deliver(call, taskId, stepId, stepVersion, receiptId, extra = {}, errorPattern) {
  return call("submit_task_receipt", {
    operation: "work_step", taskId, runId: taskId, stepId, stepVersion, receiptId,
    outcome: "delivered", summary: "Observed check passed", evidenceRefs: ["artifact:" + receiptId], ...extra,
  }, errorPattern);
}

test("ordinary Boost intake, observed member identities, counterexample, versioned retest and lead evidence", async t => {
  const f = setup(t);
  const opened = await f.lead("create_task", {
    prompt: "/boost Investigate intermittent missing rows after refresh",
    cwd: f.project, autoWakeup: false,
  });
  const taskId = opened.task.id;
  const plan = opened.collaboration;
  assert.equal(plan.mode, "boost");
  assert.equal(plan.route, "investigation");
  assert.deepEqual(plan.plan.collaboration.boostPairs, [{ authorStepId: "candidate", reviewStepId: "candidate-challenge" }]);
  const [first, challenger] = plan.roleBriefs;
  const candidate = await f.provision(taskId, first);
  const challenge = await f.provision(taskId, challenger, { attest: false });
  const start = { action: "start", taskId, eventId: "start", bindings: { candidate: { taskId: candidate.memberTaskId } } };
  await f.lead("collaborate", { ...start, bindings: { ...start.bindings, [challenger.memberId]: { taskId: challenge.memberTaskId } } }, /bootstrap/);
  const active = await f.lead("collaborate", start);
  assert.deepEqual(active.run.readySteps, ["candidate"]);
  assert.equal((await f.lead("collaborate", start)).result.duplicate, true);
  await f.lead("collaborate", { ...start, bindings: {} }, /TASK_EVENT_CONFLICT/);
  await challenge.worker("claim_task", { taskId: challenge.memberTaskId, collaborationTaskId: taskId });
  const firstDelivery = await deliver(candidate.worker, taskId, "candidate", 1, "hypothesis");
  const attached = await f.bind(taskId, firstDelivery.result, challenger, challenge.memberTaskId);
  const brief = await challenge.worker("collaborate", { action: "brief", taskId, stepId: challenger.stepId });
  assert.match(brief.step.brief, /original request/i);
  assert.equal(brief.step.inputs[0].receipt.evidenceRefs[0], "artifact:hypothesis");
  await candidate.worker("collaborate", { action: "brief", taskId, stepId: challenger.stepId }, /unavailable/);
  const counterexample = await deliver(challenge.worker, taskId, challenger.stepId, 1, "falsify", {
    outcome: "counterexample", counterexample: { stepId: "candidate", description: "Primary trace contradicts candidate", evidenceRefs: ["trace:counterexample"] },
  });
  assert.ok(counterexample.result.version > attached.run.version);
  const stale = await deliver(candidate.worker, taskId, "candidate", 1, "stale-candidate");
  assert.equal(stale.result.staleForTransition, true);
  await deliver(candidate.worker, taskId, "candidate", 2, "repaired");
  const retest = await deliver(challenge.worker, taskId, challenger.stepId, 2, "verified");
  assert.deepEqual(retest.result.readySteps, ["lead-check"]);
  const resumed = await f.connect("lead")("collaborate", { action: "resume", taskId });
  assert.equal(resumed.nextAction.action, "lead_check");
  assert.equal(resumed.nextAction.step.inputs[0].receipt.receiptId, "verified");
  const check = { test:"Replay refresh during a write", observed:"The repaired snapshot retained every row",
    finding:{basis:"observation",implication:"A mixed snapshot explains the missing rows in this case."} };
  await deliver(f.lead, taskId, "lead-check", 2, "old-evidence",
    {check, evidenceRefs:["artifact:hypothesis"]}, /current upstream/);
  await deliver(f.lead, taskId, "lead-check", 2, "lead-checked",
    {check, evidenceRefs:["artifact:repaired","artifact:lead-checked"]});
  const awaiting = await f.lead("collaborate", { action: "status", taskId });
  assert.equal(awaiting.state, "awaiting_acceptance");
  const result = await f.lead("accept_task_delivery", {
    taskId, runId: taskId, runVersion: awaiting.run.version, eventId: "accept",
    requirementEvidence: awaiting.run.requirements.map(requirement => ({
      requirementId: requirement.requirementId, stepId: "lead-check", stepVersion: 2, receiptId: "lead-checked",
      evidenceRefs: ["artifact:repaired"],
    })),
  });
  assert.equal(result.result.status, "completed");
});

test("Swarm reserves separate track scopes and applies a verifier counterexample before integration", async t => {
  const f = setup(t);
  for (const dir of ["parser", "cache"]) fs.mkdirSync(path.join(f.project, dir));
  const opened = await f.lead("collaborate", {
    action: "open", objective: "$swarm Update the parser and cache independently", eventId: "intent", cwd: f.project, writeRoots: ["parser", "cache"],
  });
  assert.equal(opened.state, "needs_plan");
  const { taskId } = opened;
  assert.equal((await f.lead("collaborate", {
    action: "open", objective: "$swarm Update the parser and cache independently", eventId: "intent", cwd: f.project, writeRoots: ["parser", "cache"],
  })).taskId, taskId);
  const parser = track("parser", "Adjust parser behavior", { writeRoots: ["parser"] });
  const cache = track("cache", "Fix cache invalidation", { writeRoots: ["cache"] });
  await f.lead("collaborate", { action: "plan", taskId, specification: { tracks: [parser, { ...cache, deliverable: parser.deliverable }] } }, /distinct/);
  const prepared = await f.lead("collaborate", {
    action: "plan", taskId, eventId: "plan", specification: { tracks: [parser, cache], maxParallel: 2 },
  });
  const workers = new Map();
  for (const role of prepared.roleBriefs.filter(role => role.memberId !== "lead")) {
    workers.set(role.memberId, await f.provision(taskId, role));
  }
  const started = await f.lead("collaborate", { action: "start", taskId, eventId: "run", bindings: Object.fromEntries(
    [...workers].map(([role, member]) => [role, { taskId: member.memberTaskId }]),
  ) });
  assert.deepEqual(started.run.readySteps, ["track-parser", "track-cache"]);
  await deliver(workers.get("track-parser").worker, taskId, "track-parser", 1, "parse");
  const merged = await deliver(workers.get("track-cache").worker, taskId, "track-cache", 1, "cache");
  assert.deepEqual(merged.result.readySteps, ["swarm-verify:1"]);
  await deliver(workers.get("swarm-verify:1").worker, taskId, "swarm-verify:1", 1, "cache-rejection", {
    outcome: "counterexample", counterexample: { stepId: "track-cache", description: "Stale key retained", evidenceRefs: ["trace:stale"] },
  });
  await deliver(workers.get("track-cache").worker, taskId, "track-cache", 2, "cache-repair");
  const checked = await deliver(workers.get("swarm-verify:1").worker, taskId, "swarm-verify:1", 2, "parser-cache-check");
  assert.deepEqual(checked.result.readySteps, ["swarm-integrate"]);
});

test("deferred writers bind within the declared scope and only a versioned receipt advances the run", async t => {
  const f = setup(t);
  const target = "parser's cache.txt";
  fs.writeFileSync(path.join(f.project, target), "");
  const { taskId } = await f.lead("collaborate", { action: "open", mode: "swarm", objective: "Inspect parser and cache changes",
    eventId: "intent", cwd: f.project, writeRoots: [f.project] });
  const plan = await f.lead("collaborate", { action: "plan", taskId, eventId: "plan",
    specification: { tracks: [track("parser", "Edit parser", { writeRoots: [target] }), track("cache", "Review cache")] } });
  const role = plan.roleBriefs.find(r => r.memberId === "track-parser");
  const { run } = await f.lead("collaborate", { action: "start", taskId, eventId: "start" });
  const { memberTaskId, worker } = await f.provision(taskId, role);
  const received = await worker("complete_task", { taskId: memberTaskId, result: "Candidate available for review" });
  assert.equal(received.task.metadata.workflow.status, "delivered");
  const bound = await f.bind(taskId, run, role, memberTaskId);
  const step = bound.run.steps.find(s => s.stepId === role.stepId);
  assert.deepEqual(step.writeRoots, [path.join(f.project, target)]);
  assert.equal(step.status, "ready");
  assert.ok(!step.receipt);
  await deliver(worker, taskId, step.stepId, step.version, "versioned-delivery");
  const resumed = await f.lead("collaborate", { action: "resume", taskId });
  assert.equal(resumed.run.steps.find(s => s.stepId === role.stepId).receipt.receiptId, "versioned-delivery");
});

test("scoped preflight commands inherit only the same operation on covered roots", () => {
  const root = { cwd: "/repo" };
  const step = { taskId: null, writeRoots: [], declaredWriteRoots: ["src/b"] };
  const permissions = { writeRoots: ["src"], allowedCommands: deriveRootRecommendedCommands([], ["src"]) };
  const child = { cwd: "/repo/src", permissions: { writeRoots: ["b"], allowedCommands: deriveRootRecommendedCommands([], ["b"]) } };
  const bind = (steps, grants = permissions) => validateCollaborationMemberScope(root, child, steps, grants);
  bind([step]);
  assert.throws(() => bind([{ ...step, declaredWriteRoots: ["src/b-other"] }]), /assigned step scope/);
  assert.throws(() => bind([{ ...step, declaredWriteRoots: [] }]), /assigned step scope/);
  assert.throws(() => bind([step], { ...permissions, allowedCommands: ["find src -type f"] }), /allowedCommands/);
  child.permissions.allowedCommands.push("run-unlisted-tests");
  assert.throws(() => bind([step]), /allowedCommands/);
  assert.deepEqual(deriveRootRecommendedCommands(["a b"], []), ["find 'a b' -type f"]);
});

test("Teamwork stalls dependent work on separate current milestone checks", async t => {
  const f = setup(t);
  const routes = [
    ["/teamwork Review the research paper about Lean 4 proofs", "document_review"],
    ["/teamwork Prove the stated inequality", "informal_math"],
    ["/teamwork Prove the stated inequality. Use a very large team", "team_math"],
    ["/teamwork Formalize the stated inequality in Lean 4", "lean4"],
    ["/teamwork Implement a targeted patch to the parser diagnostic", "light_engineering"],
  ];
  for (const [objective, route] of routes) assert.equal((await f.lead("collaborate", { action: "plan", objective })).route, route);
  const opened = await f.lead("collaborate", {
    action: "open", objective: "/teamwork Produce an engineering assessment and rollout plan",
    eventId: "intent", cwd: f.project,
  });
  const { taskId } = opened;
  const specification = { route: "general", milestones: [
    track("assessment", "Check current integration"),
    track("rollout", "Draft the rollout handoff", { dependsOn: ["assessment"] }),
  ] };
  const plan = await f.lead("collaborate", { action: "plan", taskId, eventId: "plan", specification });
  assert.equal(plan.state, "needs_approval");
  await f.lead("collaborate", { action: "start", taskId, eventId: "start" }, /needs_approval/);
  const approval = { type: "existing_authorization", sourceRefs: [opened.intake.sourceRef], successCriteria: ["Assessment and rollout are both verifiable"] };
  await f.lead("collaborate", { action: "approve", taskId, eventId: "approval", approval });
  const active = await f.lead("collaborate", { action: "start", taskId, eventId: "start" });
  assert.equal(active.run.collaboration.mode, "teamwork");
  const run = active.run;
  assert.deepEqual(run.bindingNeededSteps, ["orchestrator"]);
  const { stepIds, exitStepIds } = run.collaboration.milestones[0];
  assert.equal(stepIds.length, 4);
  assert.equal(exitStepIds.length, 3);
  assert.deepEqual(run.steps.find(step => step.stepId === "milestone-rollout").dependsOn, exitStepIds);
  for (const stepId of exitStepIds) {
    const check = run.steps.find(step => step.stepId === stepId);
    assert.notEqual(check.memberId, "milestone-assessment");
    assert.deepEqual(check.dependsOn, ["milestone-assessment"]);
  }
});

test("native Teamwork chip preserves a large research plan with nested Boost, comparative design and two-slot waves", async t => {
  const f = setup(t);
  const suffix = " 比较小型和大型预测器在三组模拟传感器数据上的效果。Use a very large team of agents. 每项任务都使用 /boost。只允许公平实验对比。";
  const nativePrompt = String.raw`[/teamwork]\(slashCommand;teamwork)` + suffix;
  const opened = await f.lead("collaborate", { action: "open", objective: nativePrompt, eventId: "native", cwd: f.project });
  const { taskId } = opened;
  assert.equal(opened.mode, "teamwork");
  assert.equal(opened.route, "research");
  assert.equal(opened.intake.requestedStrategy.teamSize, "large");
  assert.equal(opened.intake.requestedStrategy.boostScope, "substantive_tracks");
  assert.equal((await f.lead("collaborate", { action: "plan", objective: "[/teamwork](slashCommand;teamwork)" + suffix })).mode, "teamwork");

  const specification = { route: "general", maxParallel: 2, milestones: [
    { ...track("environments", "Establish environment-specific check definitions"), mode: "swarm", tracks: [
      track("harbor", "Check Harbor task and split definitions"),
      track("forest", "Check Forest task and split definitions"),
      track("valley", "Check Valley task and split definitions"),
      track("baseline", "Check evidence of matched baseline availability"),
    ] },
    track("design", "Specify a feasible design across model sizes", { dependsOn: ["environments"] }),
  ] };
  const missingProtocol = await f.lead("collaborate", { action: "plan", taskId, specification });
  assert.equal(missingProtocol.nextAction.action, "author_comparison_protocol");
  specification.comparisonProtocol = {
    purpose: "design", dimensions: { modelSize: ["small", "large"], environment: ["Harbor", "Forest", "Valley"] },
    matchFields: ["split", "interactionBudget", "selectionRule"], openDimensions: ["modelSize"],
  };
  const prepared = await f.lead("collaborate", { action: "plan", taskId, specification, eventId: "blueprint" });
  assert.equal(prepared.state, "needs_approval", JSON.stringify(prepared));
  assert.equal(prepared.plan.collaboration.originalPrompt, nativePrompt);
  const approved = await f.lead("collaborate", { action: "approve", taskId, eventId: "approval", approval: {
    type: "existing_authorization", sourceRefs: [opened.intake.sourceRef], successCriteria: ["Provide a reproducible matched comparison design"],
  } });
  assert.equal(approved.state, "ready");
  assert.match(approved.approval.constraints.join("\n"), /只允许公平实验对比/);
  const initial = await f.lead("collaborate", { action: "start", taskId, eventId: "run" });
  let run = initial.run;
  assert.equal(run.members.filter(member => !member.pendingBinding).length, 1);
  assert.ok(run.members.length > 16);
  assert.equal(run.collaboration.requestedStrategy.maxParallel, 2);
  const substantive = prepared.roleBriefs.filter(role => !role.primitive);
  assert.deepEqual(new Set(run.collaboration.boostPairs.map(pair => pair.authorStepId)), new Set(substantive.map(role => role.stepId)));
  assert.deepEqual(run.bindingNeededSteps, ["orchestrator"]);

  async function provisionAndDeliver(stepId) {
    const role = prepared.roleBriefs.find(item => item.stepId === stepId);
    const member = await f.provision(taskId, role);
    const attached = await f.bind(taskId, run, role, member.memberTaskId);
    assert.ok(attached.run.readySteps.includes(stepId));
    await deliver(member.worker, taskId, stepId, 1, "receipt-" + stepId);
    run = (await f.connect("lead")("collaborate", { action: "resume", taskId })).run;
  }
  await provisionAndDeliver("orchestrator");
  await provisionAndDeliver("boost-check:orchestrator");
  assert.equal(run.bindingNeededSteps.length, 2);
  assert.equal(run.queuedSteps.length, 2);
  const [first, second] = run.bindingNeededSteps;
  await provisionAndDeliver(first);
  assert.ok(run.bindingNeededSteps.includes(second));
  assert.equal(run.bindingNeededSteps.length + run.readySteps.length, 2);
  assert.ok(run.steps.some(step => step.stepId.startsWith("boost-check:") && step.status !== "delivered"));
  await f.lead("accept_task_delivery", { taskId, runId: taskId, runVersion: run.version,
    eventId: "premature", requirementEvidence: [] }, /must deliver/);
});

test("cold collaboration intake reads explicit strategy in its own instruction scope", async t => {
  const f = setup(t);
  const examples = [
    ["Use Teamwork, with Boost for every substantive assignment. Compare archive encodings at cold and warm temperatures.", "default", "substantive_tracks"],
    ["Use Teamwork to assess indoor navigation. Use a very large team of agents. Apply [/boost](slashCommand;boost) to guide each delegated contribution.", "large", "substantive_tracks"],
    ["/teamwork Measure sensor latency by adapter. Do not use a very large team and do not use /boost for every worker.", "default", "none"],
    ["/teamwork Explain the paper's discussion of a very large team and /boost. All workers should retain source references.", "default", "none"],
    ["/teamwork Use /boost for the replication track only. All workers must retain versioned inputs.", "default", "none"],
    ["/teamwork Use a large team but do not use a large team. Use Boost for every worker but never use Boost for every worker.", "default", "none"],
    ["使用 Teamwork：评估低温储存与室温储存。组建一支超大团队。每条轨道都使用 Boost。", "large", "substantive_tracks"],
    [String.raw`/teamwork 比较排班方案。需要使用大型团队；要采用[/boost]\(slashCommand;boost)辅助每项子任务。`, "large", "substantive_tracks"],
    ["/teamwork 调查日志时序。不要使用一支大型团队；禁止使用/boost来驱动每个子任务。", "default", "none"],
    ["/teamwork 文档介绍了 Boost。所有成员都应保存输入条件。", "default", "none"],
    ["/teamwork Document puzzle constraints. For every substantive assignment, apply Boost.", "default", "substantive_tracks"],
    ["/teamwork 对照不同冷却工艺，不需要使用大型团队，也不要给所有子代理使用 Boost。", "default", "none"],
    ["/teamwork Compare test stations. Keep the team small, and apply Boost to each delegated track.", "default", "substantive_tracks"],
  ];
  for (const [index, [objective, teamSize, boostScope]] of examples.entries()) {
    const opened = await f.lead("collaborate", { action: "open", cwd: f.project, eventId: "scope-" + index, objective });
    assert.equal(opened.state, "needs_plan", objective);
    assert.equal(opened.mode, "teamwork", objective);
    assert.equal(opened.plan, undefined);
    assert.equal(opened.intake.originalPrompt, objective);
    assert.equal(opened.planningBrief.originalPrompt, objective);
    assert.deepEqual(opened.intake.requestedStrategy, { teamSize, boostScope }, objective);
    assert.deepEqual(opened.planningBrief.requestedStrategy, { teamSize, boostScope }, objective);
    if (index === 2) {
      for (const [strategy, error] of [[{ teamSize: "large" }, /excludes a large team/], [{ boostScope: "substantive_tracks" }, /excludes Boost/]]) {
        await f.lead("collaborate", { action: "plan", taskId: opened.taskId, specification: { strategy } }, error);
      }
    }
    if (index === 3) {
      const planned = await f.lead("collaborate", { action: "plan", taskId: opened.taskId, specification: {
        strategy: { teamSize: "large", boostScope: "substantive_tracks" },
        milestones: [track("sources", "Inventory archive formats"), track("ownership", "Determine who maintains each reference")],
      } });
      assert.equal(planned.state, "needs_approval");
      assert.equal(planned.plan.collaboration.requestedStrategy.teamSize, "large");
      assert.equal(planned.plan.collaboration.requestedStrategy.boostScope, "substantive_tracks");
    }
  }
});

test("initial collaboration binding preserves early delivery without releasing its dependents", async t => {
  const f = setup(t);
  const { taskId, roleBriefs } = await f.lead("collaborate", {
    action: "open", mode: "boost", objective: "Implement cache invalidation",
    eventId: "open", cwd: f.project, writeRoots: [f.project],
  });
  const { worker, memberTaskId } = await f.provision(taskId, roleBriefs[0]);
  const initial = await worker("complete_task", { taskId: memberTaskId, result: "candidate v1" });
  assert.equal(initial.task.metadata.workflow.status, "delivered");
  const args = { action: "start", taskId, eventId: "start", bindings: { candidate: { taskId: memberTaskId } } };
  const { run } = await f.lead("collaborate", args);
  assert.deepEqual(run.readySteps, ["candidate"]);
  assert.equal(run.steps[0].receipt, null);
  assert.equal((await f.lead("collaborate", args)).result.duplicate, true);
  const later = await deliver(worker, taskId, "candidate", 1, "versioned");
  assert.deepEqual(later.result.bindingNeededSteps, ["candidate-challenge"]);
});

test("claim rejects missing parent restrictions before any worker starts", async t => {
  const f = setup(t);
  const { taskId } = await f.lead("collaborate", {
    action: "open", mode: "boost", objective: "Investigate the cache", cwd: f.project,
    eventId: "open", forbiddenOperations: ["No external publication"],
  });
  const create = async (id, forbiddenOperations) => f.lead("create_task", {
    taskId: id, assignedTo: "codex", prompt: "Read cache logs", cwd: f.project, forbiddenOperations, autoWakeup: false,
  });
  await create("missing", []);
  const worker = f.connect("worker", "worker");
  await worker("claim_task", { taskId: "missing", collaborationTaskId: taskId }, /forbiddenOperations.*No external publication/);
  const replacement = await create("restricted", ["No external publication"]);
  await worker("claim_task", { taskId: replacement.task.id, collaborationTaskId: taskId });
  const start = await f.lead("collaborate", { action: "start", taskId, eventId: "start", bindings: { candidate: { taskId: "restricted" } } });
  assert.deepEqual(start.run.readySteps, ["candidate"]);
});

test("research route checks the decisive observation once and reopens only its dependents", async t => {
  const f = setup(t);
  const opened = await f.lead("collaborate", { action: "open", mode: "teamwork",
    objective: "Audit temporal validity and decide whether to scale", eventId: "open", cwd: f.project });
  const { taskId } = opened;
  const specification = { route: "research", milestones: [
    track("audit", "Audit timestamps"), track("scale", "Decide on training", { dependsOn: ["audit"] }),
  ] };
  const plan = await f.lead("collaborate", { action: "plan", taskId, eventId: "plan", specification });
  assert.equal(plan.plan.steps.length, 6);
  const challenge = await f.lead("collaborate", { action: "plan", mode: "teamwork", objective: "Study timestamp leakage",
    specification: { ...specification, strategy: { boostScope: "substantive_tracks" } } });
  assert.equal(challenge.plan.collaboration.boostPairs.length, 3);
  assert.equal(challenge.plan.steps.length, 7);
  assert.deepEqual(challenge.plan.steps.find(s => s.stepId === "milestone-scale").dependsOn, ["boost-check:milestone-audit"]);
  await f.lead("collaborate", { action: "start", taskId, eventId: "start" }, /needs_approval/);
  await f.lead("collaborate", { action: "approve", taskId, eventId: "approve", approval: {
    type: "existing_authorization", sourceRefs: [opened.intake.sourceRef], successCriteria: ["use the correct cutoff"],
  } });
  const sessions = new Map();
  for (const role of plan.roleBriefs.filter(r => r.memberId !== "lead")) {
    sessions.set(role.memberId, await f.provision(taskId, role));
  }
  const { run } = await f.lead("collaborate", { action: "start", taskId, eventId: "start",
    bindings: Object.fromEntries([...sessions].map(([key, child]) => [key, {taskId:child.memberTaskId}])) });
  const [author, check, downstream] = run.steps;
  assert.deepEqual(run.readySteps, [author.stepId]);
  const byStep = s => sessions.get(s.memberId).worker;
  await deliver(byStep(author),taskId,author.stepId,1,"audit1");
  const failed = await deliver(byStep(check),taskId,check.stepId,1,"late-column",{
    outcome:"counterexample", counterexample:{stepId:author.stepId, description:"Future values included",evidenceRefs:["log:late"]},
  });
  assert.deepEqual(failed.result.readySteps,[author.stepId]);
  assert.equal((await deliver(byStep(author),taskId,author.stepId,1,"stale")).result.staleForTransition,true);
  await deliver(byStep(author), taskId, author.stepId, 2,"audit2");
  const verified = await deliver(byStep(check),taskId,check.stepId,2,"rechecked");
  assert.deepEqual(verified.result.readySteps,[downstream.stepId]);
});

test("a presentation-only review cannot close a research question, even after an explicit PDF request", async t => {
  const f = setup(t);
  const objective = "/discover Does extra training explain the gain? Also send the requested PDF.";
  const opened = await f.lead("collaborate", {action:"open",objective,eventId:"open",cwd:f.project});
  const {taskId} = opened;
  const plan = await f.lead("collaborate", {action:"approve",taskId,eventId:"approve",approval:{
    type:"existing_authorization",sourceRefs:[opened.intake.sourceRef],
    successCriteria:["Distinguish an exposure effect from a change in the algorithm."],
  }});
  const peers = new Map();
  for (const role of plan.roleBriefs.filter(row => row.memberId !== "lead")) {
    peers.set(role.stepId, await f.provision(taskId,role));
  }
  const {run} = await f.lead("collaborate", {action:"start",taskId,eventId:"start",
    bindings:Object.fromEntries([...peers].map(([id,p])=>[id,{taskId:p.memberTaskId}]))});
  assert.equal(run.collaboration.originalPrompt, objective);
  assert.equal(run.collaboration.brief.requireFinding, true);
  assert.equal(run.steps.length, 9);
  const layout = {summary:"All pages render.", evidenceRefs:["document:state.md"],
    check:{test:"Open the PDF", observed:"The table of contents renders."}};
  for (const step of run.steps.slice(0,-1)) {
    await deliver(peers.get(step.stepId).worker,taskId,step.stepId,1,step.stepId,layout);
  }
  await deliver(f.lead,taskId,"lead-check",1,"layout",layout,/check.finding/);
  await deliver(f.lead,taskId,"lead-check",1,"format",
    {...layout,check:{...layout.check,finding:{basis:"presentation",implication:"It opens."}}},/check.finding/);
  const resumed = await f.lead("collaborate",{action:"resume",taskId});
  assert.equal(resumed.nextAction.action,"lead_check");
  assert.equal(resumed.nextAction.step.receipt,null);
  await f.lead("accept_task_delivery",{taskId,runId:taskId,runVersion:resumed.run.version,
    eventId:"premature",requirementEvidence:[]},/must deliver/);
  const repair = await deliver(f.lead,taskId,"lead-check",1,"return-to-source",{
    outcome:"counterexample",counterexample:{stepId:"matched-alternatives",
      description:"Training exposures were never compared.",evidenceRefs:["table:budget"]}});
  assert.deepEqual(repair.result.readySteps,["matched-alternatives"]);
});

test("discovery releases two waves, revises challenged evidence and accepts the current proposal", async t => {
  const f = setup(t);
  const recordedObservation = "Only the first sampling window contains a complete sequence of readings.";
  fs.writeFileSync(path.join(f.project, "state.md"), recordedObservation);
  const objective = "Can missing timestamps make a stable sensor look as if it is drifting?";
  for (const command of ["$throughline", String.raw`[/discover]\(slashCommand;discover)`]) {
    const preview = await f.lead("collaborate", { action: "plan", objective: command + " " + objective });
    assert.equal(preview.route, "discovery");
    assert.equal(preview.state, "needs_approval");
  }
  const prompt = "/discover " + objective + " Inspect the prior work's mock checkpoint as a possible source of the discrepancy.";
  const opened = await f.lead("create_task", { prompt, cwd: f.project, readRoots: ["."], writeRoots: ["."], autoWakeup: false });
  const taskId = opened.task.id;
  const plan = opened.collaboration;
  assert.equal(plan.intake.originalPrompt, prompt);
  assert.equal(plan.route, "discovery");
  assert.deepEqual(plan.intake.permissions.writeRoots, []);
  assert.equal(plan.mode, "teamwork");
  assert.equal(plan.state, "needs_approval");
  const scouts = ["prior-art", "anomalies", "mechanisms"];
  const challengers = ["value-originality", "matched-alternatives", "cheap-disproof"];
  assert.deepEqual(plan.plan.steps.map(step => step.stepId), [
    ...scouts, "shortlist", ...challengers, "recommendation", "lead-check",
  ]);
  assert.ok(plan.plan.steps.every(step => step.writeRoots.length === 0));
  assert.equal(plan.plan.collaboration.requestedStrategy.maxParallel, "auto");
  await f.lead("collaborate", { action: "plan", taskId, specification: { requireChecks: false } }, /requires observed checks/);
  await f.lead("collaborate", { action: "start", taskId, eventId: "start" }, /needs_approval/);
  const approved = await f.lead("collaborate", { action: "approve", taskId, eventId: "approve", approval: {
    type: "existing_authorization", sourceRefs: [plan.intake.sourceRef],
    successCriteria: ["Distinguish instrument drift from a change in when readings go missing"],
  } });
  assert.equal(approved.state, "ready");
  const workers = new Map();
  for (const role of approved.roleBriefs.filter(role => role.memberId !== "lead")) {
    workers.set(role.stepId, await f.provision(taskId, role));
  }
  const { run } = await f.lead("collaborate", { action: "start", taskId, eventId: "start",
    bindings: Object.fromEntries([...workers].map(([stepId, member]) => [stepId, { taskId: member.memberTaskId }])) });
  assert.equal(new Set(run.members.map(member => member.conversationId)).size, 9);
  assert.deepEqual(run.readySteps, scouts);
  const worker = stepId => workers.get(stepId).worker;
  const brief = async stepId => (await worker(stepId)("collaborate", { action: "brief", taskId, stepId })).step;
  const submit = (stepId, version, extra, error) => deliver(
    stepId === "lead-check" ? f.lead : worker(stepId), taskId, stepId, version, stepId + "-" + version, extra, error,
  );
  const check = { test: "Compare the observation windows in the source table", observed: "Only one window has complete readings" };

  for (const stepId of scouts) {
    assert.deepEqual((await brief(stepId)).inputs, []);
    await submit(stepId, 1);
  }
  const shortlist = await brief("shortlist");
  assert.deepEqual(shortlist.inputs.map(input => input.receipt.receiptId), scouts.map(stepId => stepId + "-1"));
  await submit("shortlist", 1, {}, /check.test/);
  assert.deepEqual((await submit("shortlist", 1, { check })).result.readySteps, challengers);
  for (const stepId of challengers) {
    assert.deepEqual((await brief(stepId)).inputs.map(input => input.receipt.receiptId), ["shortlist-1"]);
    await submit(stepId, 1, { check });
  }

  const firstRecommendation = await submit("recommendation", 1, {
    summary: "Measure drift in the full window before adding a missingness model.", check,
  });
  assert.deepEqual(firstRecommendation.result.readySteps, ["lead-check"]);
  const review = await f.lead("collaborate", { action: "resume", taskId });
  assert.equal(review.nextAction.step.inputs[0].receipt.receiptId, "recommendation-1");
  assert.ok(review.nextAction.step.sourceInputs.some(input => input.receipt.receiptId === "matched-alternatives-1"));
  const correction = await deliver(f.lead, taskId, "lead-check", 1, "reject-window", {
    outcome: "counterexample", counterexample: {
      stepId: "matched-alternatives", description: "The proposed comparison used different observation windows.",
      evidenceRefs: ["table:windows"],
    },
  });
  assert.deepEqual(correction.result.readySteps, ["matched-alternatives"]);
  const reopened = (await f.lead("collaborate", { action: "resume", taskId })).run;
  for (const step of reopened.steps.filter(item => item.version === 2)) assert.equal(step.receipt, null);
  assert.deepEqual(reopened.steps.filter(step => step.version === 2).map(step => step.stepId), [
    "matched-alternatives", "recommendation", "lead-check",
  ]);
  assert.equal((await deliver(worker("recommendation"), taskId, "recommendation", 1, "late-recommendation", { check })).result.staleForTransition, true);
  await submit("matched-alternatives", 2, {
    check: { test: "Compare methods over the same observation window", observed: "The corrected windows match" },
  });
  const proposal = {
    decision: "probe", question: objective, reason: "Both mechanisms predict apparent drift on the recorded values.",
    nextStep: "Apply the observed missingness pattern to complete readings from the same window.",
    closestWork: "Source table and matched-window correction", difference: "Match the sampling window before masking.",
    mechanism: "A change in sampling leaves unusually high readings.", rival: "The instrument baseline shifted.",
    prediction: "Matched masking alone reproduces the apparent shift.", rivalPrediction: "Matched masking leaves a smaller shift.",
    stopIf: "The observed missingness generates no apparent drift.", negativeValue: "Bound the size of the sampling artifact.",
    alternatives: [{ idea: "Recalibrate the sensor", reason: "The cause of the measured shift is still uncertain." }],
  };
  const updated = await brief("recommendation");
  assert.ok(updated.inputs.some(input => input.receipt.receiptId === "matched-alternatives-2"));
  assert.ok(updated.inputs.some(input => input.receipt.receiptId === "cheap-disproof-1"));
  assert.ok(updated.inputs.every(input => input.receipt.receiptId !== "matched-alternatives-1"));
  await submit("recommendation", 2, { check: { ...check, proposal }, evidenceRefs: ["document:state.md"] });
  const resumed = await f.connect("lead")("collaborate", { action: "resume", taskId });
  assert.equal(resumed.nextAction.action, "lead_check");
  const recommendation = resumed.nextAction.step.inputs[0].receipt;
  assert.equal(recommendation.receiptId, "recommendation-2");
  assert.deepEqual(recommendation.check.proposal, proposal);
  assert.ok(recommendation.check.inputs.some(input =>
    input.stepId === "matched-alternatives" && input.stepVersion === 2 && input.receiptId === "matched-alternatives-2"));
  const finding = {basis:"design",implication:"Masking the same window can isolate sampling bias. Drift remains unmeasured."};
  await submit("lead-check", 2, {check:{...check,finding},evidenceRefs:["document:state.md","layout:page-1"]});
  const awaiting = await f.lead("collaborate", { action: "status", taskId });
  assert.equal(awaiting.state, "awaiting_acceptance");
  assert.deepEqual(awaiting.run.steps.at(-1).receipt.check.finding, {
    ...finding, evidenceRef:"document:state.md", stepId:"recommendation", stepVersion:2,
  });
  await f.lead("accept_task_delivery", {
    taskId, runId: taskId, runVersion: awaiting.run.version, eventId: "layout-alone",
    requirementEvidence: awaiting.run.requirements.map(requirement => ({
      requirementId: requirement.requirementId, stepId: "lead-check", stepVersion: 2, receiptId: "lead-check-2",
      evidenceRefs: ["layout:page-1"],
    })),
  }, /finding's evidence/);
  const accepted = await f.lead("accept_task_delivery", {
    taskId, runId: taskId, runVersion: awaiting.run.version, eventId: "accept",
    requirementEvidence: awaiting.run.requirements.map(requirement => ({
      requirementId: requirement.requirementId, stepId: "lead-check", stepVersion: 2, receiptId: "lead-check-2",
      evidenceRefs: ["document:state.md"],
    })),
  });
  assert.equal(accepted.result.status, "completed");

  const bench = new ProjectReader(f.project, { bridgeDb: path.join(f.project, "bridge.sqlite") });
  const storedRun = bench.task(taskId).workRun;
  const program = fs.readFileSync(new URL("../src/workbench/public/app.js", import.meta.url), "utf8");
  const browser = vm.createContext({
    location: { origin: "http://127.0.0.1", pathname: "/", hash: "" },
    sessionStorage: { getItem: () => "" }, storedRun, snapshot: bench.snapshot(),
  });
  vm.runInContext(program.split("document.addEventListener('click',async event=>{")[0], browser);
  const rendered = vm.runInContext("state.snapshot = snapshot; proposalMarkup(storedRun)", browser);
  assert.match(rendered, /Run a small test/);
  assert.ok(rendered.includes(proposal.nextStep));
  assert.ok(rendered.includes(finding.implication));
  assert.match(rendered, /data-kind="document" data-id="state\.md"/);
  assert.equal(bench.source(new URLSearchParams({ kind: "document", id: "state.md" })).text, recordedObservation);
  assert.match(rendered, /Lead review recorded/);
});

test("parent-aware creation inherits restrictions before a child can reserve a path", async t => {
  const f = setup(t);
  const {taskId}=await f.lead("collaborate",{
    action:"open", eventId:"open", cwd:f.project, mode:"boost", objective:"Implement cache reset",
    readRoots:[f.project], writeRoots:["cache"], forbiddenOperations:["No external publication"],
  });
  const args={taskId:"scoped",cwd:f.project,collaborationTaskId:taskId,assignedTo:"codex",prompt:"Implement reset",
    writeRoots:["cache"],forbiddenOperations:["No new dependencies"],autoWakeup:false};
  await f.connect("unrelated")("create_task",args,/bound lead/i);
  await f.lead("create_task",{...args,writeRoots:["outside"]},/approved writeRoots/);
  const child = await f.lead("create_task",args);
  assert.deepEqual(new Set(child.task.permissions.forbiddenOperations),new Set(["No external publication","No new dependencies"]));
  const other = await f.lead("collaborate",{
    action:"open",eventId:"second",cwd:f.project,mode:"boost",objective:"Implement independent reset",writeRoots:["cache"],
  });
  const worker=f.connect("writer","worker");
  await worker("claim_task",{taskId:"scoped",collaborationTaskId:other.taskId},/intended host session/);
  await worker("claim_task",{taskId:"scoped",collaborationTaskId:taskId});
  const started=await f.lead("collaborate",{action:"start",taskId,eventId:"run",bindings:{candidate:{taskId:"scoped"}}});
  assert.deepEqual(started.run.readySteps,["candidate"]);
});

test("Boost separates an improvement from a fix or read-only diagnosis, with a traceable retest", async t => {
  const f = setup(t);
  const open = (eventId, objective) => f.lead("collaborate", {
    action: "open", eventId, objective, cwd: f.project, writeRoots: ["src"],
  });
  for (const [key, prompt, route] of [
    ["en", "Fix the stale cache bug", "coding"], ["zh", "修复缓存失效", "coding"],
    ["readonly", "只读检查，不要修复代码", "investigation"], ["review", "Improve the proposed evaluation", "improvement"],
  ]) {
    const candidate = await open(key, "/boost " + prompt);
    assert.equal(candidate.route, route);
    assert.equal(candidate.roleBriefs[0].writeRoots.length, route === "investigation" ? 0 : 1);
    assert.deepEqual(candidate.roleBriefs[1].writeRoots, []);
    assert.doesNotMatch(candidate.roleBriefs[1].brief, /Exclusive write scope/);
  }
  const { taskId, roleBriefs } = await open("improve", "/boost 改进这个公平比较方案");
  const author = await f.provision(taskId, roleBriefs[0]);
  const check = await f.provision(taskId, roleBriefs[1]);
  const reviewer = roleBriefs[1].stepId;
  await f.lead("collaborate", { action:"start", taskId, eventId:"start", bindings:{
    candidate:{taskId:author.memberTaskId}, [reviewer]:{taskId:check.memberTaskId},
  }});
  await deliver(author.worker, taskId, "candidate", 1, "baseline-v1");
  await deliver(check.worker, taskId, reviewer, 1, "missing", {summary:"looks good"}, /check.test/);
  await deliver(check.worker, taskId, reviewer, 1, "reject", {
    outcome:"counterexample", counterexample:{stepId:"candidate", description:"Seed 42 absent", evidenceRefs:["csv:42"]},
  });
  await deliver(author.worker, taskId, "candidate", 2, "matched-v2");
  const brief = (await check.worker("collaborate",{action:"brief",taskId,stepId:reviewer})).step;
  assert.deepEqual(brief.retest[0].evidenceRefs,["csv:42"]);
  assert.equal(brief.inputs[0].receipt.receiptId,"matched-v2");
  const observation = {test:"Count matched seeds",observed:"All three match",alternative:"Also report the worst seed"};
  await deliver(check.worker,taskId,reviewer,2,"rechecked",{check:observation});
  const current = (await f.connect("lead")("collaborate",{action:"resume",taskId})).nextAction.step;
  assert.equal(current.sourceInputs[0].receipt.receiptId,"matched-v2");
  assert.equal(current.inputs[0].receipt.check.alternative, observation.alternative);
  assert.deepEqual(current.inputs[0].receipt.check.inputs,[{stepId:"candidate",stepVersion:2,receiptId:"matched-v2"}]);
  assert.equal(JSON.stringify(current).includes("baseline-v1"),false);
});

test("Swarm can challenge a fast track during slow work and integrate both source versions", async t => {
  const f = setup(t);
  const {taskId}=await f.lead("collaborate",{action:"open",objective:"/swarm Check input and metric",eventId:"open",cwd:f.project});
  const specification={tracks:[track("input","Audit input",{mode:"boost"}), track("metric","Audit metric")],maxParallel:2,requireChecks:true};
  const plan=await f.lead("collaborate",{action:"plan",taskId,eventId:"plan",specification});
  const peers=new Map();
  for(const role of plan.roleBriefs.filter(r=>r.memberId!=="lead")) peers.set(role.stepId,await f.provision(taskId,role));
  const {run}=await f.lead("collaborate",{action:"start",taskId,eventId:"start",
    bindings:Object.fromEntries([...peers].map(([key,value])=>[key,{taskId:value.memberTaskId}]))});
  const complete=(stepId,extra={})=>deliver(peers.get(stepId).worker,taskId,stepId,1,stepId+"-ok",extra);
  assert.deepEqual(run.readySteps,["track-input","track-metric"]);
  const first=await complete("track-input");
  assert.deepEqual(new Set(first.result.readySteps),new Set(["track-metric","boost-check:track-input"]));
  const review={check:{test:"Recompute the paired delta",observed:"Three matched rows"}};
  await complete("boost-check:track-input",review);
  await complete("track-metric");
  await complete("swarm-verify:1",review);
  const integration=peers.get("swarm-integrate").worker;
  const {step}=await integration("collaborate",{action:"brief",taskId,stepId:"swarm-integrate"});
  assert.deepEqual(step.sourceInputs.map(i=>i.receipt.receiptId).sort(),["track-input-ok","track-metric-ok"]);
  assert.equal(step.inputs.length,2);
  await complete("swarm-integrate",{outcome:"counterexample",counterexample:{
    stepId:"track-metric",description:"Wrong denominator",evidenceRefs:["metric:17"]}});
  const reopened=await f.lead("collaborate",{action:"resume",taskId});
  assert.deepEqual(reopened.run.readySteps,["track-metric"]);
  assert.equal(reopened.run.steps.find(s=>s.stepId==="track-input").version,1);
  assert.equal(reopened.run.steps.find(s=>s.stepId==="swarm-integrate").version,2);
  const source = "results:paired-v2";
  await deliver(peers.get("track-metric").worker,taskId,"track-metric",2,"metric-fix",{evidenceRefs:[source]});
  await deliver(peers.get("swarm-verify:1").worker,taskId,"swarm-verify:1",2,"metric-retest",review);
  await deliver(integration,taskId,"swarm-integrate",2,"reconciled",review);
  const lead = f.connect("lead","compact");
  const current = (await lead("collaborate",{action:"resume",taskId})).nextAction.step;
  const receipt = {action:"receipt",...current.receiptTarget,receiptId:"matched-null",evidence:[source],
    outcome:"delivered",summary:"No observed difference",check:{
      test:"Recompute both rates with the corrected denominator",observed:"Both arms scored 2/3",
      finding:{basis:"observation",implication:"These three pairs do not establish a gain. Check the uncertainty on a larger set."},
    }};
  const checked = await lead("deliver",receipt);
  const accepted = await lead("deliver",{action:"accept",taskId,runId:taskId,eventId:"accept-null",
    runVersion:checked.result.version,requirementEvidence:reopened.run.requirements.map(r=>({
      requirementId:r.requirementId,stepId:current.stepId,stepVersion:current.version,
      receiptId:receipt.receiptId,evidenceRefs:[source],
    }))});
  assert.equal(accepted.result.status,"completed");
});

test("A blocked Swarm worker releases capacity, keeps its work, and can request resumption", async t=>{
  const f=setup(t);
  const {taskId}=await f.lead("collaborate",{action:"open",objective:"/swarm Separate tasks",eventId:"open",cwd:f.project});
  const specification={tracks:[track("a","A"),track("b","B")],maxParallel:1};
  const {roleBriefs}=await f.lead("collaborate",{action:"plan",taskId,specification,eventId:"plan"});
  const first=await f.provision(taskId,roleBriefs[0]), second=await f.provision(taskId,roleBriefs[1]);
  await f.lead("collaborate",{action:"start",taskId,eventId:"start",bindings:{
    "track-a":{taskId:first.memberTaskId},"track-b":{taskId:second.memberTaskId},
  }});
  const blocked=await deliver(first.worker,taskId,"track-a",1,"no-log",{outcome:"blocked",summary:"Restore missing logs"});
  assert.deepEqual(blocked.result.readySteps,["track-b"]);
  let state=await f.connect("lead")("collaborate",{action:"resume",taskId});
  assert.equal(state.nextAction.blockers[0].summary,"Restore missing logs");
  assert.equal(state.run.steps[0].receipt,null);
  await deliver(second.worker,taskId,"track-b",1,"b");
  state=await f.lead("collaborate",{action:"status",taskId});
  assert.equal(state.nextAction.action,"resolve_blocker");
  await deliver(first.worker,taskId,"track-a",1,"skip",{},/blocked/);
  await deliver(first.worker,taskId,"track-a",1,"resolved",{outcome:"progress",summary:"Logs restored"});
  const completed=await deliver(first.worker,taskId,"track-a",1,"a");
  assert.deepEqual(completed.result.bindingNeededSteps,["swarm-verify:1"]);
  assert.equal((await f.lead("collaborate",{action:"resume",taskId})).nextAction.blockers,undefined);
});

test("Swarm detects overlapping declared writes before either worker is bound",async t=>{
  const f=setup(t);
  const {taskId}=await f.lead("collaborate",{action:"open",objective:"/swarm Update separate components",
    eventId:"open",cwd:f.project,writeRoots:[f.project]});
  const tracks=[track("a","Owner A",{writeRoots:["src"]}),track("b","Owner B",{writeRoots:["src/sub"]})];
  await f.lead("collaborate",{action:"start",taskId,eventId:"run",specification:{tracks}},/WRITE_ROOT_CONFLICT/);
});

test("Teamwork approval survives restart but cannot authorize a different deliverable",async t=>{
  const f=setup(t);
  const opened=await f.lead("collaborate",{action:"open",objective:"/teamwork Audit and summarize",eventId:"open",cwd:f.project});
  const {taskId}=opened;
  const original={milestones:[track("audit","Audit numbers"),track("summary","Report",{dependsOn:["audit"]})]};
  const approve={action:"approve",taskId,eventId:"agree",specification:original,approval:{
    type:"existing_authorization",sourceRefs:[opened.intake.sourceRef],successCriteria:["Deliver both stages"],
  }};
  const approved=await f.lead("collaborate",approve);
  const lead=f.connect("lead");
  assert.equal((await lead("collaborate",approve)).duplicate,true);
  const restored=await lead("collaborate",{action:"resume",taskId});
  assert.equal(restored.state,"ready");
  assert.deepEqual(restored.plan,approved.plan);
  const start={action:"start",taskId,eventId:"run"};
  for(const specification of [
    {milestones:original.milestones.slice(0,1)},
    {milestones:original.milestones.map(m=>({...m,acceptance:"Different criterion"}))},
    {...original,requirements:[{id:"new",description:"Extra work"}]},
    {...original,maxParallel:1}, {...original,requireChecks:true},
  ]) await lead("collaborate",{...start,specification},/needs_approval/);
  const equivalent={milestones:original.milestones.map(m=>({mode:"work",dependsOn:[],...m}))};
  const running=await lead("collaborate",{...start,specification:equivalent});
  assert.equal(running.state,"active");
  assert.equal((await lead("collaborate",{...start,specification:equivalent})).result.duplicate,true);
});

test("a partial Teamwork result can cite only the mapped milestone's verified exit", async t=>{
  const f=setup(t);
  const opened=await f.lead("collaborate",{action:"open",objective:"/teamwork Audit the data before training",cwd:f.project,eventId:"open"});
  const {taskId}=opened;
  const specification={route:"research",requireChecks:true,
    milestones:[track("audit","Data checks"),track("train","Train",{dependsOn:["audit"]})],
    requirements:[{id:"data",milestoneId:"audit",description:"Check the data"},{id:"model",milestoneId:"train",description:"Deliver model"}]};
  const plan=await f.lead("collaborate",{action:"approve",taskId,eventId:"approved",specification,approval:{
    type:"existing_authorization",sourceRefs:[opened.intake.sourceRef],successCriteria:["Requested stages verified"]}});
  const [author,reviewer]=plan.roleBriefs;
  const first=await f.provision(taskId,author);
  const second=await f.provision(taskId,reviewer);
  await f.lead("collaborate",{action:"start",taskId,eventId:"start",bindings:{
    [author.memberId]:{taskId:first.memberTaskId},[reviewer.memberId]:{taskId:second.memberTaskId},
  }});
  await deliver(first.worker,taskId,author.stepId,1,"data");
  await deliver(second.worker,taskId,reviewer.stepId,1,"checked",{check:{test:"Check partitions",observed:"No overlap"}});
  const {run}=await f.lead("collaborate",{action:"resume",taskId});
  const partial=(stepId,receiptId,stepVersion=1)=>({taskId,runId:taskId,eventId:"close",runVersion:run.version,
    disposition:"partial",summary:"Data checked, no training budget",openQuestions:["Model result unmeasured"],
    requirementEvidence:run.requirements.map(({requirementId})=>requirementId==="data"
      ?{requirementId,stepId,stepVersion,receiptId,evidenceRefs:["artifact:"+receiptId]}
      :{requirementId,assessment:"insufficient",explanation:"No training budget"})});
  await f.lead("accept_task_delivery", partial(author.stepId,"data"), /Invalid evidence source/);
  await f.lead("accept_task_delivery", partial(reviewer.stepId,"checked",2), /current step receipt/);
  const answer=await f.lead("accept_task_delivery",partial(reviewer.stepId,"checked"));
  assert.equal(answer.result.disposition,"partial");
  const status=await f.lead("get_task_overview",{taskId});
  assert.equal(status.disposition,"partial");
  assert.deepEqual(status.openQuestions,["Model result unmeasured"]);
});

test("compact workers receive valid receipt targets while the Lead sees other available slots",async t=>{
  const f=setup(t);
  const compact=f.connect("compact-lead","compact");
  const {taskId}=await compact("collaborate",{action:"open",mode:"swarm",objective:"Check two inputs",eventId:"one",cwd:f.project});
  const tracks=[track("a","Input A"),track("b","Input B")];
  const plan=await compact("collaborate",{action:"plan",taskId,eventId:"plan",specification:{tracks,requireChecks:true}});
  const child=await compact("dispatch",{action:"create_task",target:"codex",cwd:f.project,prompt:"Inspect A",collaborationTaskId:taskId});
  const agent=f.connect("compact-agent","compact");
  const claim=await agent("deliver",{action:"claim",taskId:child.task.id,collaborationTaskId:taskId});
  assert.equal(claim.collaborationTaskId,taskId);
  await compact("collaborate",{action:"start",taskId,eventId:"start",bindings:{"track-a":{taskId:child.task.id}}});
  const overview=await compact("status",{action:"task",taskId});
  assert.deepEqual(overview.nextAction.bindingNeeded.map(b=>b.stepId),["track-b"]);
  assert.deepEqual(overview.nextAction.resumeStepIds,["track-a"]);
  const {step,mode}=await agent("collaborate",{action:"brief",taskId,stepId:plan.roleBriefs[0].stepId});
  assert.equal(mode,"swarm");
  const done=await agent("deliver",{action:"receipt",...step.receiptTarget,outcome:"delivered",receiptId:"a1",
    summary:"Column A is present",evidence:["input.csv:1"]});
  assert.equal(done.result.mode,"swarm");
  assert.deepEqual(done.result.bindingNeededSteps,["track-b"]);
});

test("Teamwork rebalances a live, approved run without reapproval or eviction",async t=>{
  const previous = process.env.BRIDGE_MAX_WORKERS;
  t.after(()=>{if(previous===undefined)delete process.env.BRIDGE_MAX_WORKERS;else process.env.BRIDGE_MAX_WORKERS=previous;});
  const f=setup(t);
  const objective="$throughline-teamwork 请使用超大规模多智能体协作，分析研究方案，核对消融、置信区间、数据泄漏和鲁棒性。";
  const opened=await f.lead("collaborate",{action:"open",objective,eventId:"open",cwd:f.project});
  const {taskId}=opened;
  assert.equal(opened.route,"discovery");
  assert.ok(opened.scheduling.demand>3);
  const approved=await f.lead("collaborate",{action:"approve",taskId,eventId:"approve",approval:{
    type:"existing_authorization",sourceRefs:[opened.intake.sourceRef],successCriteria:["Resolve the offset under matched controls"],
  }});
  process.env.BRIDGE_MAX_WORKERS="1";
  const {run}=await f.lead("collaborate",{action:"start",taskId,eventId:"start"});
  assert.equal(run.bindingNeededSteps.length,1);
  const lead=()=>f.lead("collaborate",{action:"resume",taskId});
  const resize=hostSlots=>f.lead("collaborate",{action:"resume",taskId,specification:{hostSlots}});
  const saturated=await resize(0);
  assert.equal(saturated.nextAction.action,"wait_for_capacity");
  assert.equal(saturated.run.bindingNeededSteps.length,0);
  assert.equal((await lead()).run.version,saturated.run.version);
  process.env.BRIDGE_MAX_WORKERS="8";
  const limited=await resize(2);
  assert.ok(limited.run.bindingNeededSteps.length<=2);
  const expanded=await resize(null);
  assert.equal(expanded.run.collaboration.brief.planFingerprint,approved.approval.planFingerprint);
  assert.equal(expanded.run.bindingNeededSteps.length,Math.min(expanded.run.scheduling.limit,expanded.run.scheduling.demand));
  const owners=new Map();
  let current=expanded.run;
  for(const stepId of expanded.run.bindingNeededSteps){
    const role=approved.roleBriefs.find(r=>r.stepId===stepId);
    const owner=await f.provision(taskId,role);
    current=(await f.bind(taskId,current,role,owner.memberTaskId)).run;
    owners.set(stepId,owner);
  }
  process.env.BRIDGE_MAX_WORKERS="1";
  const shrunk=(await lead()).run;
  assert.deepEqual(shrunk.readySteps,current.readySteps);
  assert.equal(shrunk.bindingNeededSteps.length,0);
  for(const [stepId,owner] of owners)await deliver(owner.worker,taskId,stepId,1,stepId+"-evidence");
  const next=await lead();
  assert.equal(next.run.bindingNeededSteps.length,1);
  assert.equal(next.run.scheduling.limit,1);
  assert.ok(next.run.queuedSteps.length+next.run.bindingNeededSteps.length===opened.scheduling.demand-owners.size);
});

test("wide authored Teamwork starts with only the available slots, even when the plan exceeds 64 KiB",async t=>{
  const f=setup(t);
  const objective="$throughline-teamwork Use a large team. Use /throughline-boost for each assignment.";
  const opened=await f.lead("collaborate",{action:"open",objective,eventId:"open",cwd:f.project});
  const {taskId}=opened;
  const tracks=Array.from({length:120},(_,i)=>track("effect-"+i,"Separate exposure in cohort "+i));
  const plan=await f.lead("collaborate",{action:"approve",taskId,eventId:"approve",
    specification:{route:"research",tracks,maxParallel:5},
    approval:{type:"existing_authorization",sourceRefs:[opened.intake.sourceRef],successCriteria:["Estimate cohort differences"]}});
  assert.ok(Buffer.byteLength(JSON.stringify(plan.plan.collaboration)) > 65536);
  const {run}=await f.lead("collaborate",{action:"start",taskId,eventId:"start"});
  assert.equal(run.scheduling.demand,tracks.length);
  assert.equal(run.bindingNeededSteps.length,Math.min(5,run.scheduling.maxWorkers));
  assert.equal(run.queuedSteps.length+run.bindingNeededSteps.length,tracks.length);
  assert.equal(run.members.filter(m=>!m.pendingBinding).length,1);
});
