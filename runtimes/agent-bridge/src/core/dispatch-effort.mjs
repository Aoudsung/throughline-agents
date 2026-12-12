import crypto from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { areModelsEquivalent, BridgeUserError, isGeminiModelOrProvider, REASONS, sha256Hex } from "../domain/model.mjs";
import { buildDispatchPlan, getExplicitPiRoute, isCodexModelAssigned, normalizeWorkloadAlias,
  selectDispatchCandidate } from "../domain/dispatch-planner.mjs";
import { getCodexDefault, judgeTaskEffort, withCodexDiscovery } from "./effort-judge.mjs";
import { specifiedDecision } from "./router-client.mjs";
import { loadCollaboratorPolicy } from "./collaborator-registry.mjs";

const inFlight = new Map();

function assertExecutionChannel(target, model, provider, sessionMode, policy) {
  if (target === "pi" && (sessionMode === "pinned" || isGeminiModelOrProvider(model, provider, policy?.modelAliases))) {
    throw new BridgeUserError(REASONS.MODEL_CHANNEL_MISMATCH, "PI Gemini channel is disabled. Use Antigravity for Gemini.");
  }
}

/** Both MCP profiles submit this same request. Only their public field names differ. */
export async function planAssignment({ bridgeDb, callerAgent, args, cwd, task = null, policy,
  action = "plan_only", catalogProvider = null, judgeRunner = null }) {
  bridgeDb.admitExecution();
  cwd = path.resolve(cwd || task?.cwd || bridgeDb.resolveProjectRoot() || process.cwd());
  policy ??= bridgeDb.getCollaboratorPolicy(cwd);
  const target = args.target === "auto" ? null : args.target;
  const model = args.model || args.requiredModel || task?.required_model || null;
  if (target === "claude-code") throw new Error("claude-code requires an explicit execution assignment.");
  assertExecutionChannel(target, model, args.provider, args.sessionMode, policy);
  const activeTasks = bridgeDb.listTasks({ limit: 200 });
  const busySessionIds = [];
  for (const entry of Object.values(policy?.pinnedSessions?.pi || {})) {
    if (!entry?.sessionId) continue;
    const { isPinnedSessionInUse } = await import("./pi-executor.mjs");
    const busy = isPinnedSessionInUse({ projectRoot: cwd, sessionId: entry.sessionId,
      sessionPath: entry.sessionPath || null, requiredModel: entry.model || null, policy, activeTasks });
    if (busy.busy) busySessionIds.push(entry.sessionId);
  }
  const request = {
    objective: childPrompt(args.prompt || task?.prompt || ""),
    workload: normalizeWorkloadAlias(args.workload || (args.blind ? "blind_review" : "coupled_core_impl")),
    explicitChannel: target === "pi" ? "pi_task_explicit" : target || null,
    explicitModel: model, explicitRole: args.role,
    isolationProfile: args.blind ? "blind_review" : args.isolationProfile,
    candidateSubagents: args.candidateSubagents, contextScale: args.contextScale,
    couplingRisk: args.couplingRisk, readRoots: args.readRoots || task?.permissions?.readRoots || ["."],
    writeRoots: args.writeRoots || task?.permissions?.writeRoots || [], cwd, busySessionIds,
  };
  const context = await withCodexDiscovery(request, {policy,activeTasks});
  const selection = selectDispatchCandidate(request, context);
  const executor = selection.executor === "pi" ? "pi" : selection.selectedChannel;
  if (executor === "web_pro" && action !== "plan_only") planTarget(selection);
  const assignment = args.taskKey || args.taskId || crypto.randomUUID();
  const contextSummary = JSON.stringify({ workload:request.workload, role:selection.selectedRole,
    summary:args.contextSummary || "", isolation:selection.isolationProfile,
    readRoots:request.readRoots, writeRoots:request.writeRoots, contextFiles:args.contextFiles || [],
    step:args.stepId || null });
  const effortRouting = await resolveDispatchEffort({
    bridgeDb, cwd, policy, action, task, target: executor, model: selection.selectedModel,
    args: { ...args, provider: args.provider || selection.provider, workload: request.workload },
    prompt: request.objective || request.workload,
    contextSummary, taskKey: assignment,
    fixedEffort: selection.fixedEffort, liveCodexModel: context.liveCodexModel, catalogProvider, judgeRunner,
  });
  const plan = buildDispatchPlan(request, context, effortRouting, selection);
  // Stable identity across both protocol shapes. Do not hash the cache hit
  // flag or overwrite the worker binding on a later plan lookup.
  const fingerprint = sha256Hex(JSON.stringify([callerAgent,cwd,assignment,request.objective,
    contextSummary,selection,request.candidateSubagents || [],args.stepVersion || null,
    requestedEffort(args),plan.selectedEffort,plan.protocolEpoch,plan.collaborationPolicyVersion]));
  const planId = `plan-${fingerprint.slice(0,24)}`;
  const key = `dispatch_plans:${planId}`;
  bridgeDb.engine.repos.atomic(() => {
    if (bridgeDb.getContext(key)) return;
    bridgeDb.setContext({key, value:{planId, ...plan, createdAt:new Date().toISOString()},
      contentType:"application/json", description:`Dispatch plan: ${plan.selectedModel} (${plan.selectedEffort})`,
      updatedBy:callerAgent});
  });
  return { planId, plan, effortRouting };
}

function conflict(message) {
  throw new BridgeUserError(REASONS.DISPATCH_PLAN_MISMATCH, message);
}

export function readDispatchPlan(bridgeDb, planId) {
  if (!planId) return null;
  const stored = bridgeDb.getContext(`dispatch_plans:${planId}`)?.value;
  const plan = typeof stored === "string" ? JSON.parse(stored) : stored;
  if (!plan?.selectedModel || plan.planId !== planId || !plan.selectedChannel) {
    conflict("Unknown dispatch plan. Plan the child task again.");
  }
  return plan;
}

export function planTarget(plan) {
  if (plan.selectedChannel === "web_pro") conflict("This Web Pro plan requires its bound web session.");
  return plan.executor === "pi" || plan.selectedChannel === "pi_task_explicit" ? "pi" : plan.selectedAgent;
}

// When a task predates its plan, bind the two under the same database lock
// used by createTask. A plan already consumed by a sibling is never portable.
export function bindExistingPlan(bridgeDb, task, plan, target, policy, args = {}) {
  if (!task || !plan) return task;
  if (plan.boundTaskId && plan.boundTaskId !== task.id) conflict("Plan already bound to another task.");
  if (task.metadata?.planId && task.metadata.planId !== plan.planId) conflict("Task already bound to another plan.");
  if (task.metadata?.planId === plan.planId && plan.boundTaskId) return task;
  const manual = requestedEffort(args);
  if (manual && manual !== "auto" && plan.selectedEffort && manual !== plan.selectedEffort) {
    conflict("Replan with the requested effort before binding this task.");
  }
  if ([args.model, args.requiredModel, configValue(args.configOverrides, "model")].some(model =>
    model && !areModelsEquivalent(model, plan.selectedModel, policy?.modelAliases))) {
    conflict("The selected model conflicts with this task's plan.");
  }
  if ((target === "codex" && !isCodexModelAssigned(plan.selectedModel, policy)) ||
      policy?.forbiddenExecutorModels?.some(id=>areModelsEquivalent(id, plan.selectedModel,policy.modelAliases))) {
    conflict("The planned model is no longer permitted.");
  }
  const db = bridgeDb.engine.repos;
  return db.atomic(() => {
    const stored = readDispatchPlan(bridgeDb, plan.planId);
    const member = db.getTask(task.id);
    const meta = member?.metadata || {};
    if (!member || (stored.boundTaskId && stored.boundTaskId !== task.id) ||
        (meta.planId && meta.planId !== plan.planId)) conflict("Concurrent change to the assignment binding.");
    if (planTarget(stored) !== target || (meta.executor || member.assigned_to) !== target ||
        (member.required_model && !areModelsEquivalent(member.required_model, stored.selectedModel, policy?.modelAliases)) ||
        (stored.protocolEpoch && policy?.protocolEpoch && stored.protocolEpoch !== policy.protocolEpoch) ||
        (stored.sessionMode === "pinned" && stored.targetSessionId !== member.bound_conversation_id) ||
        (stored.isolationProfile && (meta.isolationProfile || "shared") !== stored.isolationProfile)) {
      conflict("Existing task is not compatible with this plan.");
    }
    const entry = bridgeDb.getContext(`dispatch_plans:${plan.planId}`);
    const now = new Date().toISOString();
    const bound = { ...stored, boundTaskId: member.id };
    db.putContext({ ...entry, value: JSON.stringify(bound), updated_at: now });
    // Preserve the task's original permissions, model requirement and session.
    const { planId, selectedAgent, selectedChannel, selectedModel, selectedEffort, fixedEffort,
      effortSource, effortReason, executor, protocolEpoch, provider } = bound;
    db.putTask({ ...member, updated_at: now, metadata: { ...meta, planId,
      dispatchSelection: { planId, selectedAgent, selectedChannel, selectedModel, selectedEffort,
        fixedEffort, effortSource, effortReason, executor, protocolEpoch, provider } } });
    return db.getTask(member.id);
  });
}

export function forkAssignment(parent, args) {
  if (parent.assigned_to !== "codex" || parent.metadata?.executor && parent.metadata.executor !== "codex" ||
      args.target && !["auto","codex"].includes(args.target)) {
    conflict("Fork a bound task using its Codex session.");
  }
  if (parent.metadata?.writeExecution || parent.metadata?.workRunBinding || parent.metadata?.workRun ||
      args.blind || String(parent.metadata?.isolationProfile || "").startsWith("blind")) {
    conflict("Create a separate scoped member for supervised or isolated work.");
  }
  const source = parent.bound_conversation_id || parent.session_id || parent.required_conversation_id;
  if (!source || (args.sessionId && args.sessionId !== source)) conflict("Fork requires the parent's bound session.");
  if (args.cwd && path.resolve(args.cwd) !== path.resolve(parent.cwd)) conflict("Fork cannot change the task workspace.");
  const access = parent.permissions || {};
  const mode = parent.metadata?.deliveryMode || "direct";
  if (mode !== "direct" && args.deliveryMode && args.deliveryMode !== mode) conflict("Fork cannot widen the delivery mode.");
  for (const key of ["readRoots", "writeRoots"]) {
    if (args[key]?.some(item => !(access[key] || []).includes(item))) conflict("Fork cannot widen the task's roots.");
  }
  return { ...args, taskId: undefined, sessionId: source, target: "codex", cwd: parent.cwd,
    planId: args.planId === parent.metadata?.planId ? undefined : args.planId,
    model: args.model || args.requiredModel || parent.required_model || parent.actual_model,
    deliveryMode: args.deliveryMode || mode, readRoots: args.readRoots || access.readRoots || [],
    writeRoots: args.writeRoots || access.writeRoots || [],
    forbiddenOperations: [...new Set([...(access.forbiddenOperations || []),...(args.forbiddenOperations || [])])] };
}

// Config flags may be supplied as TOML, including quoted top-level keys.
function configValue(overrides, key) {
  let result;
  for (const text of overrides || []) {
    const match = /^\s*(["']?)([a-z_]+)\1\s*=\s*(.*?)\s*$/.exec(text);
    if (!match || match[2] !== key) continue;
    const value = /^(?:"([^"]+)"|'([^']+)'|([^\s"'#]+))\s*(?:#.*)?$/.exec(match[3]);
    if (!value) conflict(`Invalid ${key} override.`);
    const next = value[1] || value[2] || value[3];
    if (result && result !== next) conflict(`Conflicting ${key} overrides.`);
    result = next;
  }
  return result;
}

export function requestedEffort(args) {
  const config = configValue(args.configOverrides, "model_reasoning_effort");
  if (args.effort && config && config !== args.effort) conflict("Conflicting explicit effort and configuration.");
  return args.effort || config || null;
}

export function isEffortOverride(text) {
  return /^\s*(["']?)model_reasoning_effort\1\s*=/.test(text);
}

// Drop a redundant parent-only command from a delegated prompt once a choice
// has been made. The child transport must not request a second judgment.
export function childPrompt(text) {
  if (typeof text !== "string") return text;
  return text.replace(/^\s*@auto(?:[\s:：,，]+)(?=\S)/i, "");
}

function sameTaskDecision(task, target, model, stepId, prefix, action, sessionId) {
  if (action === "fork" || action === "plan_only") return null;
  const meta = task?.metadata || {};
  // A prefix obtained from the warm pool can belong to a different task.
  const owned = meta.sessionPrefixContract?.[target];
  if (sessionId && owned?.sessionId && sessionId !== owned.sessionId) return null;
  const bound = owned?.effortRouting || meta.effortRouting;
  if (bound && bound.model && model && bound.model !== model) return null;
  if (stepId && bound?.stepId && bound.stepId !== stepId) return null;
  if (owned?.effort && (!owned.model || !model || owned.model === model)) {
    return { effort: owned.effort, source: "task_binding", reason: "Continuing the same task." };
  }
  if (bound?.effort || meta.effort) {
    return { effort: bound?.effort || meta.effort, source: "task_binding", reason: "Using the task's bound effort." };
  }
  if (!task && action === "resume" && prefix?.effort && (!model || !prefix.model || prefix.model === model)) {
    return { effort: prefix.effort, source: "session_binding", reason: "Resuming a bound session." };
  }
  return null;
}

export async function resolveDispatchEffort({
  bridgeDb, target, model, cwd, args = {}, task = null, action = "exec", prompt,
  prefix = null, policy, plan = null, fixedEffort = null, liveCodexModel = null, taskKey = null,
  catalogProvider = null, judgeRunner = null, contextSummary = null,
}) {
  cwd = path.resolve(cwd || task?.cwd || process.cwd());
  policy ??= bridgeDb?.getCollaboratorPolicy?.(cwd) || loadCollaboratorPolicy(cwd);
  const meta = task?.metadata || {};
  if (!plan && action !== "plan_only") plan = meta.dispatchSelection || null;
  const channel = target === "pi" ? "pi_task_explicit" : target;
  const peer = target === "pi" ? "antigravity" : target;
  const peers = bridgeDb?.engine?.getCurrentPolicy?.()?.allowedPeers;
  if (peers?.length && target !== "web_pro" && !peers.includes(peer)) {
    throw new BridgeUserError(REASONS.PEER_DISALLOWED, `Participant '${peer}' is disabled by the current project policy.`);
  }
  bridgeDb?.admitExecution?.();
  const provider = args.provider || plan?.provider || meta.provider || null;
  const selected = model || args.model || args.requiredModel || plan?.selectedModel || task?.required_model;
  const override = target === "codex" ? configValue(args.configOverrides, "model") : null;
  if (selected && override && !areModelsEquivalent(selected, override, policy?.modelAliases)) {
    conflict("The configured model conflicts with the assigned model.");
  }
  model = selected || override || (action === "resume" ? prefix?.model : null) || null;
  assertExecutionChannel(target, model, provider, args.sessionMode, policy);
  if (plan) {
    if (planTarget(plan) !== target) conflict("The planned execution channel differs from the requested one.");
    if (plan.selectedModel && !areModelsEquivalent(plan.selectedModel, model, policy?.modelAliases)) {
      conflict("The planned model differs from the requested model.");
    }
    if (plan.protocolEpoch && policy?.protocolEpoch && plan.protocolEpoch !== policy.protocolEpoch) {
      conflict("This plan belongs to a previous project policy. Plan this task again.");
    }
  }
  if (args.requiredModel && model && !areModelsEquivalent(args.requiredModel, model, policy?.modelAliases)) {
    conflict("Requested model conflicts with requiredModel.");
  }
  if (model && task?.required_model && !areModelsEquivalent(task.required_model, model, policy?.modelAliases)) {
    conflict("Requested model conflicts with the task binding.");
  }
  const explicit = requestedEffort(args);
  const requested = explicit === "auto" ? null : explicit;
  const stepId = args.stepId || null;
  const bound = sameTaskDecision(task, target, model, stepId, prefix, action, args.sessionId || args.conversationId);
  const prior = meta.sessionPrefixContract?.[target]?.effortRouting || meta.effortRouting;
  const newAssignment = (action === "fork" && task) || (stepId && prior?.stepId && prior.stepId !== stepId);
  // A plan ID explicitly supplied for a new launch is a contract. An implicit
  // plan on a running task must not undo a later manual override or bind a fork.
  if (task && plan?.boundTaskId && plan.boundTaskId !== task.id) conflict("Plan already bound to another task.");
  const usePlannedLevel = plan && !newAssignment && !prior && explicit !== "auto";
  if (requested && usePlannedLevel && args.planId && plan?.selectedEffort && plan.selectedEffort !== requested) {
    conflict("An explicit effort conflicts with the selected plan. Replan with the requested effort.");
  }
  let testDefault;
  if (process.env.AGENT_BRIDGE_ALLOW_TEST_RUNNER === "1" && process.env.BRIDGE_TEST_JUDGE_MODULE) {
    const fixture = await import(pathToFileURL(process.env.BRIDGE_TEST_JUDGE_MODULE).href);
    catalogProvider ||= fixture.catalogProvider;
    judgeRunner ||= fixture.judgeRunner;
    testDefault = fixture.defaultModel;
  }
  if (!model && target === "codex" && !bound) {
    model = testDefault || await getCodexDefault(cwd, action);
  }
  const fixed = (target === "pi" && model ? getExplicitPiRoute(policy, model)?.fixedEffort : null)
    || fixedEffort || plan?.fixedEffort;
  let immediate;
  try {
    immediate = specifiedDecision({ model, channel, effort:requested, fixed,
      allowedEfforts: liveCodexModel?.supportedEfforts });
  } catch (error) { conflict(error.message); }
  if (immediate && immediate.source !== "explicit_user" &&
      [plan?.selectedEffort, plan?.fixedEffort, fixedEffort, bound?.effort].some(v => v && v !== immediate.effort)) {
    conflict(`This assignment has fixed effort '${immediate.effort}'.`);
  }
  if (model && target === "codex" && !isCodexModelAssigned(model, policy)) {
    conflict("Selected Codex model is outside the project catalog or role list.");
  }
  if (model && policy?.forbiddenExecutorModels?.some(id => areModelsEquivalent(id, model, policy.modelAliases))) {
    conflict("This executor is disabled by the project.");
  }
  const record = (effort, source, reason) => ({
    model, effort, source, reason, ...(stepId && { stepId }),
    ...(args.runId && {runId: args.runId}),
    ...(args.stepVersion != null && {stepVersion: args.stepVersion}),
    ...(plan?.planId && { planId: plan.planId }),
  });
  if (immediate) return record(immediate.effort, immediate.source, immediate.reason);
  if (usePlannedLevel && plan?.selectedEffort) {
    return record(plan.selectedEffort, "plan", plan.effortReason || "Reusing the planned decision.");
  }
  if (bound && explicit !== "auto") return record(bound.effort, bound.source, bound.reason);

  const objective = childPrompt(prompt ?? args.prompt ?? task?.prompt);
  if (!objective?.trim()) throw new BridgeUserError(REASONS.EFFORT_JUDGE_UNAVAILABLE, "A child assignment is required to select effort.");
  const routingContext = contextSummary ?? JSON.stringify({
    workload: args.workload || meta.taskKind || null, role: meta.role || null,
    blind: !!args.blind || meta.isolationProfile === "blind_review",
    step: stepId, contextFiles: args.contextFiles || [],
    readRoots: args.readRoots || task?.permissions?.readRoots || [],
    writeRoots: args.writeRoots || task?.permissions?.writeRoots || [],
  });
  // Each new assignment has its own identity even when its prompt matches a sibling.
  const scope = action === "fork" ? crypto.randomUUID() : taskKey || task?.id || args.taskId || crypto.randomUUID();
  const scopedId = JSON.stringify([scope, action === "fork" ? "fork" : "task", stepId, args.stepVersion ?? null]);
  const key = sha256Hex(JSON.stringify([bridgeDb?.dbPath, cwd, scopedId, model, channel, provider,
    objective, routingContext, policy?.protocolEpoch, liveCodexModel?.supportedEfforts]));
  if (inFlight.has(key)) return inFlight.get(key);
  const selection = judgeTaskEffort({
    bridgeDb, cwd, targetModel: model || channel + "-default", selectedChannel: channel,
    objective, contextSummary: routingContext, taskKey: scopedId, provider, policy,
    liveCodexModel, judgeRunner, catalogProvider,
  }).then(decision => {
    bridgeDb?.admitExecution?.();
    return { ...record(decision.effort, decision.source, decision.reason), cached: decision.cached };
  });
  inFlight.set(key, selection);
  try {
    return await selection;
  } finally {
    inFlight.delete(key);
  }
}
