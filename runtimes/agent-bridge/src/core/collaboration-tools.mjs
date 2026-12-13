import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  approvalProblems, approveCollaborationDraft, collaborationFingerprint as hash, collaborationRequirements,
  prepareCollaborationDraft, recordedApproval, resolveCollaborationDraft,
} from "../domain/collaboration-approval.mjs";
import { collaborationNextAction } from "../domain/collaboration-next.mjs";
import { collaborationSessionAttested, isCollaborationCommand, parseCollaborationIntent, prepareCollaboration } from "../domain/collaboration-playbook.mjs";
import { changeWorkRun, rebalanceWorkRun, isWorkRunLead, recordWorkBoardEntry, startWorkRun, submitWorkRunReceipt, validateCollaborationMemberScope, workRunOverview } from "../domain/work-run.mjs";
import { collaborationWakeupDisabled, coordinator, coordinatorBinding, notifyWorkBoardPost, workRunStepWakeup } from "../domain/member-transport.mjs";
import { ALLOWED_WAKEUP_DRIVERS_BY_AGENT } from "../domain/model.mjs";
import { resolveCodexIpcSocketPath } from "./codex-host-driver.mjs";

const terminal = new Set(["completed", "cancelled", "failed"]);
const actionNames = ["open", "claim_lead", "plan", "approve", "start", "bind", "resume", "status", "brief"];
const mutationKinds = new Set(["plan", "approve", "start"]);
const coordinatorMember = "lead";

function required(value, name) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${name} must be nonempty text`);
  return value.trim();
}

function stringList(value, name, min = 0) {
  if (!Array.isArray(value) || value.length < min) throw new Error(`${name} requires at least ${min} entries`);
  return [...new Set(value.map(item => required(item, name)))];
}

function session(task) {
  return task.bound_conversation_id || task.metadata?.workflow?.owner?.conversationId || task.session_id || null;
}

function collaborationEventId(taskId, kind, logicalKey) {
  return JSON.stringify(["collaboration", taskId, kind, logicalKey]);
}

function record(engine, task, kind, logicalKey, payload, result) {
  engine.repos.putTaskEvent({
    eventId: collaborationEventId(task.id, kind, logicalKey), taskId: task.id, logicalKey, kind,
    payloadHash: hash(payload), payload, result, seq: engine.repos.nextSeq(), createdAt: engine._nowIso(),
    contractVersion: task.metadata.workflow.contract.version,
  });
}

function latestEvent(engine, task, kind) {
  return engine.repos.listTaskEvents({ taskId: task.id, kind, orderDesc: true, limit: 1 })[0] ?? null;
}

function latest(engine, task, kind) {
  return latestEvent(engine, task, kind)?.result ?? null;
}

export function collaborationWakeupRoute(engine, task, { actorAgent, actorSessionId }) {
  if (collaborationWakeupDisabled(engine, task.id, actorAgent, actorSessionId)) return null;
  const route = engine.repos.getRoute(task.id, actorAgent);
  return route?.target_session_id === actorSessionId ? route : null;
}

export function configureCollaborationWakeup(engine, task, target, { autoWakeup, wakeupDriver } = {}) {
  const { actorAgent: agent, actorSessionId: sessionId } = target;
  if (wakeupDriver && autoWakeup !== true) throw new Error("wakeupDriver requires autoWakeup:true");
  if (autoWakeup === undefined) return collaborationWakeupRoute(engine, task, target);
  const allowed = ALLOWED_WAKEUP_DRIVERS_BY_AGENT[agent];
  if (!sessionId || !allowed || (wakeupDriver && !allowed.includes(wakeupDriver))) {
    throw new Error("Wakeup requires an eligible transport for the exact trusted host session");
  }
  return engine.repos.atomic(() => {
    const prior = engine.repos.getRoute(task.id, agent);
    const disabled = collaborationWakeupDisabled(engine, task.id, agent, sessionId);
    if (autoWakeup === false) {
      if (disabled) return null;
      const eventId = JSON.stringify(["collaboration", task.id, "wakeup_disabled", agent, sessionId]);
      engine.repos.putTaskEvent({ eventId, taskId: task.id, kind: "collaboration_wakeup_disabled", payloadHash: hash(eventId),
        payload: { agent, sessionId }, seq: engine.repos.nextSeq(), createdAt: engine._nowIso() });
      for (const message of engine.repos.queryMessages({ taskId: task.id, actorAgent: agent, actorSessionId: sessionId,
        unreadOnly: true, limit: Number.MAX_SAFE_INTEGER })) {
        if (message.metadata?.memberEnvelope && message.task_id === task.id &&
            ["pending", "dispatched", "failed"].includes(message.wakeup_status)) {
          engine.repos.putMessage({ ...message, wakeup_status: "skipped_wakeup_disabled" });
        }
      }
      return null;
    }
    if (disabled) return null;
    if (prior) return prior.target_session_id === sessionId ? prior : null;
    const hostDriver = allowed.includes(process.env.BRIDGE_WAKEUP_DRIVER) ? process.env.BRIDGE_WAKEUP_DRIVER : null;
    const driver = wakeupDriver || hostDriver || (agent === "codex"
      ? (process.env.BRIDGE_CODEX_APP_SERVER_URL ? "app_server_ws" : fs.existsSync(resolveCodexIpcSocketPath()) ? "codex_ipc" : null)
      : agent === "antigravity" ? "agy_cli" : "claude_cli");
    if (!driver) return null;
    return engine.configureWakeupRoute({ taskId: task.id, toAgent: agent, targetSessionId: sessionId,
      driver, cwd: task.cwd, enabled: true,
      ...(agent === "codex" && process.env.BRIDGE_CODEX_APP_SERVER_URL &&
        { appServerUrl: process.env.BRIDGE_CODEX_APP_SERVER_URL }) });
  });
}

function requireOriginLead(task, actor, intake) {
  const intendedSession = intake?.leadSessionId || task.metadata.leadThreadId ||
    (task.from_agent === task.assigned_to ? session(task) : null);
  if (!actor.actorSessionId || actor.actorAgent !== task.from_agent || intendedSession && intendedSession !== actor.actorSessionId) {
    throw new Error("This collaboration action requires the bound lead session");
  }
}

export function captureCollaborationIntake(engine, task, actor, { mode = "auto", permissions = task.permissions, opening = null, unassigned = false, claimKey = null } = {}) {
  if (!task.metadata?.workflow) throw new Error("Collaboration requires workflow protocol 2");
  const previous = latest(engine, task, "collaboration_intake");
  const parsed = previous || parseCollaborationIntent(task.prompt, mode);
  // A discovery plan only inspects sources. Do not pass a caller's default
  // write scope through to future child assignments or replay checks.
  if (parsed.route === "discovery") {
    permissions = { ...permissions, writeRoots: [] };
  }
  if (unassigned) {
    if (!claimKey || actor || !task.metadata.coordinationOnly || task.from_agent !== task.assigned_to || session(task) || previous) {
      throw new Error("An unassigned collaboration intake must be a fresh coordination-only task");
    }
  } else {
    requireOriginLead(task, actor, previous);
  }
  if (opening) {
    const key = required(opening.eventId, "eventId");
    const eventId = collaborationEventId(task.id, "collaboration_open", key);
    const prior = engine.repos.getTaskEvent(eventId);
    if (prior && prior.payloadHash !== hash(opening)) throw new Error("TASK_EVENT_CONFLICT: same open event has different content");
    if (!prior) record(engine, task, "collaboration_open", key, opening, { taskId: task.id });
  }
  if (previous) {
    parseCollaborationIntent(previous.originalPrompt, mode === "auto" ? previous.mode : mode);
    if (mode !== "auto" && previous.mode !== "auto" && previous.mode !== mode) throw new Error("Collaboration mode was frozen at intake");
    if (hash(permissions ?? {}) !== hash(previous.permissions)) throw new Error("The collaboration intake scope changed. Use a new task for newly authorized scope.");
    return previous;
  }
  const intake = {
    ...parsed, leadSessionId: actor?.actorSessionId ?? null, permissions: structuredClone(permissions ?? {}),
    sourceRef: `task:${task.id}:original-request`, contractVersion: task.metadata.workflow.contract.version,
  };
  record(engine, task, "collaboration_intake", "original", intake, intake);
  if (unassigned) record(engine, task, "collaboration_adoption_capability", "original", { claimKey }, null);
  return intake;
}

// Check the bound Lead before reading the root's non-public authorization.
export function collaborationParent(engine, taskId, cwd, actor) {
  const root = engine.repos.getTask(required(taskId, "collaborationTaskId"));
  const intake = root && latest(engine, root, "collaboration_intake");
  if (!intake || !actor.actorSessionId || !within(path.resolve(root.cwd), path.resolve(cwd))) {
    throw new Error("A collaboration child requires its active parent in the same project");
  }
  if (root.metadata.workRun) {
    if (!isWorkRunLead(root, root.metadata.workRun, actor)) throw new Error("A bound Lead is required");
  } else {
    const leadSessionId = latest(engine, root, "collaboration_lead_claim")?.leadSessionId || intake.leadSessionId;
    if (!leadSessionId) throw new Error("Claim the collaboration before creating a child");
    requireOriginLead(root, actor, { leadSessionId });
  }
  requireRunnable(engine, root);
  return { root, permissions: intake.permissions ?? root.permissions };
}

export function claimCollaborationSession(engine, args, actor) {
  return engine.repos.atomic(() => {
    const task = engine.repos.getTask(required(args.taskId, "member taskId"));
    const root = engine.repos.getTask(required(args.collaborationTaskId, "collaborationTaskId"));
    const intake = root?.metadata?.workflow && latest(engine, root, "collaboration_intake");
    const leadAgent = root?.metadata?.workRun?.leadAgent ?? root?.from_agent;
    if (!intake ||
        !task?.metadata?.workflow || task.id === root.id || ![root.from_agent, leadAgent].includes(task.from_agent) ||
        !actor.actorSessionId || task.assigned_to !== actor.actorAgent || args.agent && args.agent !== actor.actorAgent ||
        args.conversationId && args.conversationId !== actor.actorSessionId ||
        session(task) && session(task) !== actor.actorSessionId ||
        task.metadata?.collaborationParentId && task.metadata.collaborationParentId !== root.id ||
        task.metadata?.workRunBinding && task.metadata.workRunBinding.taskId !== root.id) {
      throw new Error("Collaboration session bootstrap requires the intended host session and an available scoped child task");
    }
    const old = engine.repos.getTaskEvent(collaborationEventId(task.id, "collaboration_session", root.id));
    if (old) {
      if (!terminal.has(root.status) && !terminal.has(task.status)) configureCollaborationWakeup(engine, task, actor, args);
      return task;
    }
    requireRunnable(engine, root);
    requireRunnable(engine, task);
    if (task.metadata?.workRunBinding || !within(path.resolve(root.cwd || "."), path.resolve(task.cwd || "."))) {
      throw new Error("Collaboration session bootstrap requires a task within the Lead's project");
    }
    validateCollaborationMemberScope(root, task, null, intake.permissions ?? root.permissions);
    const claimed = engine.claimTask({
      taskId: task.id, agent: actor.actorAgent, conversationId: actor.actorSessionId, attestOnly: true,
      model: args.model || null, effort: args.effort || null,
    });
    record(engine, claimed, "collaboration_session", root.id, actor, actor);
    configureCollaborationWakeup(engine, claimed, actor, args);
    return engine.repos.getTask(task.id);
  });
}

function claimLead(engine, task, actor, input) {
  const original = latest(engine, task, "collaboration_intake");
  if (!original || original.leadSessionId || task.metadata.workRunBinding || task.metadata.workRun) {
    throw new Error("This task is unavailable for Lead adoption");
  }
  const attached = latest(engine, task, "collaboration_lead_claim");
  requireOriginLead(task, actor, attached);
  const capability = engine.repos.getTaskEvent(collaborationEventId(task.id, "collaboration_adoption_capability", "original"));
  const proposedHash = hash({ claimKey: input.claimKey });
  if (!capability || !crypto.timingSafeEqual(Buffer.from(capability.payloadHash), Buffer.from(proposedHash))) {
    throw new Error("The project Workbench adoption key is required to claim this intake");
  }
  if (attached) return { ...original, ...attached };
  if (terminal.has(task.status)) throw new Error("The collaboration task is closed");
  const eventId = required(input.eventId, "eventId");
  const binding = { leadSessionId: actor.actorSessionId };
  const workflow = task.metadata.workflow;
  engine.repos.putTask({
    ...task, bound_conversation_id: actor.actorSessionId, required_conversation_id: actor.actorSessionId, session_id: actor.actorSessionId,
    metadata: { ...task.metadata, leadThreadId: actor.actorSessionId,
      workflow: { ...workflow, owner: { ...workflow.owner, conversationId: actor.actorSessionId } } }, updated_at: engine._nowIso(),
  });
  record(engine, task, "collaboration_lead_claim", eventId, { ...actor, eventId }, binding);
  return { ...original, ...binding };
}

export function postWorkbenchCollaborationInstruction(engine, task, { eventId, content }) {
  return engine.repos.atomic(() => {
    task = engine.repos.getTask(task.id);
    const intake = latest(engine, task, "collaboration_intake");
    const run = task.metadata.workRun;
    const leadBound = run?.leadSessionId || latest(engine, task, "collaboration_lead_claim")?.leadSessionId || intake?.leadSessionId;
    if (!intake || !leadBound || terminal.has(task.status)) throw new Error("A current bound Lead is required to receive an instruction");
    const key = required(eventId, "eventId");
    const text = required(content, "content");
    const payload = { content: text };
    const kind = "collaboration_user_instruction";
    const prior = engine.repos.getTaskEvent(collaborationEventId(task.id, kind, key));
    if (prior && prior.payloadHash !== hash(payload)) throw new Error("TASK_EVENT_CONFLICT: same ID has different instruction text");
    if (prior) return { ...prior.result, duplicate: true };
    let boardEntry = null;
    if (run?.evidenceUnlocked) {
      const recipient = coordinatorBinding(engine, task, run);
      if (recipient?.conversationId === leadBound) {
        boardEntry = recordWorkBoardEntry(engine, task, JSON.stringify(["workbench-instruction", key]), {
          type: "user_instruction", channel: "main", fromMemberId: "@user", toMemberIds: ["@coordinator"],
          text: "A user instruction is recorded for the current Lead. Read it through bridge_collaborate resume.",
        });
        notifyWorkBoardPost(engine, { task, run, sender: { ...recipient, memberId: "@user" }, recipient, seq: boardEntry.seq });
      }
    }
    const result = { taskId: task.id, content: text, eventId: key, boardSeq: boardEntry?.seq ?? null, target: "current_lead", recordedAt: engine._nowIso() };
    record(engine, task, kind, key, payload, result);
    return result;
  });
}

function userInstructions(engine, task) {
  return engine.repos.listTaskEvents({ taskId: task.id, kind: "collaboration_user_instruction", limit: 20 })
    .map(event => ({ ...event.result, seq: event.seq }));
}

function approvedBrief(task, intake, value) {
  if (!value || !["confirmed", "existing_authorization"].includes(value.type)) {
    throw new Error("Teamwork approval requires confirmed user approval or a source for existing authorization");
  }
  const contract = task.metadata.workflow.contract;
  const sourceRefs = stringList(value.sourceRefs, "approval sourceRefs", 1);
  const authorizedRefs = new Set([intake.sourceRef, ...contract.sourceRefs.filter(ref => typeof ref === "string")]);
  if (value.type === "existing_authorization" && !sourceRefs.some(ref => authorizedRefs.has(ref))) {
    throw new Error("Existing authorization must cite the original user request or an approved contract source");
  }
  return {
    type: value.type, originalPrompt: intake.originalPrompt, scope: { ...contract.scope, permissions: intake.permissions },
    sourceRefs, attachmentRefs: stringList(value.attachmentRefs ?? [], "attachmentRefs"),
    successCriteria: [...new Set([
      ...stringList(value.successCriteria, "successCriteria", 1),
      ...contract.successCriteria.map(item => typeof item === "string" ? item : (item?.description ?? JSON.stringify(item))),
    ])],
    constraints: [...new Set([...intake.constraints, ...stringList(value.constraints ?? [], "constraints")])],
    contractVersion: contract.version,
  };
}

function draftEvents(engine, task) {
  return [latestEvent(engine, task, "collaboration_plan"), latestEvent(engine, task, "collaboration_approve")];
}

function prepareSavedCollaboration(engine, task, intake) {
  const saved = resolveCollaborationDraft(intake, ...draftEvents(engine, task));
  return prepareCollaborationDraft(task, saved.intake, saved.specification, saved.approval);
}

function within(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function writeRoots(task, values) {
  return (values ?? []).map(root => path.resolve(task.cwd || ".", root));
}

function validatePlannedScopes(task, intake, plan) {
  const approvedRoots = writeRoots(task, intake.permissions.writeRoots);
  for (const step of plan.steps) {
    for (const root of writeRoots(task, step.writeRoots)) {
      if (!approvedRoots.some(approved => within(approved, root))) {
        throw new Error(`Step ${step.stepId} exceeds the Lead's authorized write scope: ${root}`);
      }
    }
  }
}

function resolvedMember(engine, task, memberId, taskId, steps, permissions) {
  const child = engine.repos.getTask(required(taskId, "member taskId"));
  if (!child?.metadata?.workflow || ![task.from_agent, task.metadata?.workRun?.leadAgent].includes(child.from_agent) || !session(child)) {
    throw new Error(`Member ${memberId} requires a protocol 2 task with a verified host or provider session`);
  }
  if (memberId !== coordinatorMember && (child.id === task.id || !collaborationSessionAttested(engine, child, task))) {
    throw new Error(`Member ${memberId} must bootstrap its real session with bridge_claim_task(collaborationTaskId) before binding`);
  }
  validateCollaborationMemberScope(task, child, steps, permissions);
  return { memberId, taskId: child.id, agent: child.assigned_to, conversationId: session(child) };
}

function requireRunnable(engine, task) {
  if (engine.getControlState().paused) throw new Error("The bridge is paused. Collaboration execution can resume after it is unpaused.");
  if (terminal.has(task.status)) throw new Error("The collaboration task is closed");
}

function bindWorkPlan(engine, task, actor, intake, plan, bindings = {}) {
  if (!bindings || Array.isArray(bindings) || typeof bindings !== "object") throw new Error("bindings must be keyed by prepared member IDs");
  const roleIds = new Set(plan.steps.map(step => step.memberId));
  for (const memberId of Object.keys(bindings)) {
    if (!roleIds.has(memberId)) throw new Error(`Unknown collaboration member: ${memberId}`);
  }
  validatePlannedScopes(task, intake, plan);
  const members = [...roleIds].map(memberId => {
    const bound = Object.hasOwn(bindings, memberId) ? bindings[memberId] : null;
    if (bound !== null && (!bound || typeof bound !== "object" || Object.keys(bound).some(key => key !== "taskId"))) {
      throw new Error("Member bindings accept only a stored taskId");
    }
    const isLead = memberId === coordinatorMember;
    const taskId = bound?.taskId ?? (isLead ? task.id : null);
    if (!taskId) {
      if (bound) throw new Error(`Binding for ${memberId} requires taskId`);
      return { memberId, pendingBinding: true };
    }
    const member = resolvedMember(engine, task, memberId, taskId, plan.steps.filter(step => step.memberId === memberId), intake.permissions);
    const matchesLead = member.agent === actor.actorAgent && member.conversationId === actor.actorSessionId;
    if (isLead !== matchesLead) throw new Error(isLead ? "Bind the final check to the current lead session" : "Workers must use sessions distinct from the lead");
    return member;
  });
  const { collaboration } = plan;
  const steps = plan.steps.map(step => ({ ...step, writeRoots: writeRoots(task, step.writeRoots) }));
  const requirements = collaborationRequirements(task, plan);
  return { members, steps, collaboration, requirements };
}

function currentStep(step, run) {
  const byId = new Map(run.steps.map(item => [item.stepId, item]));
  // A review is a gate, not a replacement for the work it reviewed. Follow
  // only this step's released inputs, stopping at the actual deliverables.
  const input = item => ({
    stepId: item.stepId, stepVersion: item.version, status: item.status, receipt: item.receipt,
  });
  const direct = step.dependsOn.map(id => byId.get(id));
  const visited = new Set(step.dependsOn);
  const sourceInputs = [];
  const retest = run.evidenceUnlocked ? run.steps
    .filter(item => item.receipt && item.rejection?.stepId === step.stepId && item.kind !== "independent")
    .map(item => ({ target: item.stepId, version: item.version, ...item.rejection })) : [];
  const pending = [...direct];
  while (run.evidenceUnlocked && pending.length) {
    const item = pending.shift();
    if (!item.receipt || item.kind === "independent") continue;
    if (item.revision && ["challenge", "review", "synthesis"].includes(step.kind)) {
      retest.push({ target: item.stepId, version: item.version, ...item.revision });
    }
    if (!["review", "challenge", "synthesis"].includes(item.kind)) continue;
    for (const id of item.dependsOn) {
      const upstream = byId.get(id);
      if (visited.has(id) || !upstream.receipt || upstream.kind === "independent") continue;
      visited.add(id);
      sourceInputs.push(input(upstream));
      pending.push(upstream);
    }
  }
  return {
    ...step,
    receiptTarget: { taskId: run.taskId, runId: run.runId, stepId: step.stepId, stepVersion: step.version },
    role: run.collaboration.roles.find(role => role.stepId === step.stepId) ?? null,
    inputs: direct.map(input),
    ...(sourceInputs.length && { sourceInputs }),
    ...(retest.length && { retest }),
  };
}

function nextRunAction(engine, run) {
  if (run.status === "completed") return { ...collaborationNextAction(null, run), acceptance: run.acceptance };
  const paused = engine.getControlState().paused;
  if (run.status === "awaiting_acceptance") {
    const { action } = collaborationNextAction(null, run, { paused });
    return action === "wait_for_unpause" ? { action, readySteps: [] }
      : { action, runId: run.runId, runVersion: run.version, requirements: run.requirements };
  }
  const ready = run.steps.filter(step => step.status === "ready");
  const root = engine.repos.getTask(run.taskId);
  const steps = ready.map(step => ({ ...currentStep(step, run), handoff: workRunStepWakeup(engine, root, run, step) }));
  const resumeTargets = steps.map(step => step.handoff).filter(handoff => handoff?.state === "needs_host_resume");
  const { action, stepIds, blockers } = collaborationNextAction(root, run, { paused, resumeStepIds: resumeTargets.map(target => target.stepId) });
  if (action === "wait_for_unpause") return { action, readySteps: steps };
  if (action === "lead_check") {
    return { action, step: currentStep(ready.find(step => step.stepId === stepIds[0]), run) };
  }
  const candidates = run.steps.filter(step => step.status === "pending_binding").map(step => currentStep(step, run));
  return {
    action,
    readySteps: steps, bindingNeeded: candidates,
    ...(blockers && { blockers }),
    ...(resumeTargets.length && { resumeTargets }),
    queuedMembers: run.members.filter(member => member.pendingBinding).map(member => member.memberId),
  };
}

// Use the same transition decision as resume, without returning role briefs or the full run graph.
function collaborationProgress(engine, task, run) {
  if (!run?.collaboration) {
    if (!task.metadata?.coordinationOnly) return null;
    const intake = latest(engine, task, "collaboration_intake");
    if (!intake) return null;
    const pending = prepareSavedCollaboration(engine, task, intake);
    return { state: pending.state, nextAction: { ...pending.nextAction, owner: task.from_agent } };
  }
  const root = engine.repos.getTask(run.taskId);
  const lead = coordinator(root, run);
  const next = nextRunAction(engine, run);
  const steps = next.action === "provision_members" ? next.bindingNeeded : next.readySteps;
  const nextAction = { action: next.action, owner: next.action === "continue_workers" ? "members" : next.action === "accept_or_revise" ? run.acceptor || lead.agent : lead.agent };
  if (steps?.length) nextAction.steps = steps.map(({ stepId, memberId, version }) => ({ stepId, memberId, version }));
  if (next.readySteps?.length && next.bindingNeeded?.length) {
    nextAction.bindingNeeded = next.bindingNeeded.map(({ stepId, memberId, version }) => ({ stepId, memberId, version }));
  }
  if (next.resumeTargets?.length) nextAction.resumeStepIds = next.resumeTargets.map(target => target.stepId);
  if (next.blockers) nextAction.blockers = next.blockers;
  if (next.step) nextAction.stepId = next.step.stepId;
  const lastEvent = engine.repos.listTaskEvents({ taskId: run.taskId, kind: "work_run_receipt", limit: 1 })[0];
  const lastActivity = lastEvent && { outcome: lastEvent.payload.outcome, stepId: lastEvent.payload.stepId,
    receiptId: lastEvent.logicalKey, at: lastEvent.createdAt };
  const delivered = run.steps.filter(step => step.receipt).length;
  return { state: run.status, runId: run.runId, runVersion: run.version, nextAction, lastActivity: lastActivity || null,
    progress: { delivered, total: run.steps.length, queued: run.queuedSteps?.length ?? 0 },
    ...(run.scheduling && { scheduling: run.scheduling }),
    ...(run.acceptance && { disposition: run.acceptance.disposition, openQuestions: run.acceptance.openQuestions }) };
}

const phaseActions = { ready: "dispatch", pending_preflight: "check_preflight", cli_turn_ended: "inspect_delivery",
  patch_delivered: "validate", awaiting_validation: "validate", awaiting_revision: "revise",
  awaiting_review: "review", completed: "report", failed: "inspect_failure", cancelled: "report",
  waiting_user: "answer_decision", waiting_external: "wait", in_progress: "wait" };

export function taskProgress(engine, task, run) {
  const owner = task.metadata?.workflow?.owner?.agent || task.assigned_to;
  const block = task.status === "blocked" && task.metadata?.dispatchBlock;
  if (block) return { owner, status: task.status, phase: task.phase, blockedBy: block, error: task.error,
    nextAction: { ...block.nextAction, owner: task.from_agent } };
  const collaboration = collaborationProgress(engine, task, run);
  if (collaboration) return { ...collaboration, status: collaboration.state, phase: collaboration.state,
    phaseLabel: collaboration.state, owner: collaboration.nextAction.owner, taskStatus: task.status, taskPhase: task.phase };
  const action = phaseActions[task.phase] || "inspect_task";
  return { owner, status: task.status, phase: task.phase, ...(task.error && { error: task.error }),
    nextAction: { action, owner: ["wait", "revise"].includes(action) ? owner : task.from_agent } };
}

function resolvedRun(engine, task, actor) {
  const root = task.metadata?.workRunBinding ? engine.repos.getTask(task.metadata.workRunBinding.taskId) : task;
  const run = workRunOverview(engine, root, actor);
  if (!run?.collaboration) return { root, run: null, member: null, lead: false };
  const lead = Boolean(actor.actorSessionId) && isWorkRunLead(root, run, actor);
  const member = run.members.find(item => !item.retiredAt && !item.pendingBinding && actor.actorSessionId &&
    item.agent === actor.actorAgent && item.conversationId === actor.actorSessionId);
  if (!lead && !member) throw new Error("Collaboration work run is unavailable to this session");
  return { root, run, member, lead };
}

function checkMutationPayload(task, action, eventId, args, engine) {
  const key = required(eventId, "eventId");
  const kind = `collaboration_${action}`;
  const previous = engine.repos.getTaskEvent(collaborationEventId(task.id, kind, key));
  if (previous && previous.payloadHash !== hash(args)) throw new Error("TASK_EVENT_CONFLICT: same ID has different content");
  return { key, kind, previous };
}

export function createCollaborationHandler(bridgeDb, actor, { worker = false, open = null, clientWorkspace } = {}) {
  const engine = bridgeDb.engine;
  return args => {
    const { action, taskId, eventId, specification, mode, approval, bindings, stepId } = args;
    if (!actionNames.includes(action)) throw new Error("Unknown collaboration action");
    if (worker && action !== "brief") throw new Error("This action requires the lead tool profile");
    if (action === "open") {
      if (!open || !actor.actorSessionId) throw new Error("Open this request from a host-bound Lead session.");
      if (taskId !== undefined) throw new Error("open creates a task. To continue a taskId, use resume.");
      const key = required(eventId, "eventId");
      const { cwd, title, priority, readRoots, writeRoots, allowedCommands, requestedTools, forbiddenOperations, contract } = args;
      const intakeTaskId = `collaboration-${hash([actor.actorAgent, actor.actorSessionId, key]).slice(0, 32)}`;
      required(args.objective, "objective");
      return open({
        taskId: intakeTaskId, prompt: args.objective, cwd, title, priority, readRoots,
        writeRoots, allowedCommands, requestedTools, forbiddenOperations, contract,
        collaborationMode: mode ?? "auto", autoWakeup: args.autoWakeup, wakeupDriver: args.wakeupDriver,
      }, args).then(result => result.ok === false ? result : ({ ...result.collaboration, taskId: result.task.id, task: result.task, preflight: result.preflight,
        ...(result.wakeupRoute && { wakeupRoute: result.wakeupRoute }) }));
    }
    if (action === "plan" && !taskId) {
      const domain = engine.projectDomainProvider(clientWorkspace);
      return { ok: true, ...prepareCollaboration({ objective: args.objective, mode, specification, domain }) };
    }
    return engine.repos.atomic(() => {
      const task = engine.repos.getTask(required(taskId, "taskId"));
      if (!task?.metadata?.workflow) throw new Error("Collaboration requires an existing workflow protocol 2 task");
      if (args.objective !== undefined && args.objective !== task.prompt) throw new Error("The original objective is frozen on the task");
      const { root, run, member, lead } = resolvedRun(engine, task, actor);
      if (action === "brief") {
        if (!run) throw new Error("Start the collaboration before reading a work-step brief");
        const step = run.steps.find(item => item.stepId === required(stepId, "stepId"));
        if (!step || (!lead && step.memberId !== member?.memberId)) throw new Error("Collaboration brief is unavailable to this session");
        return { ok: true, runId: run.runId, runVersion: run.version,
          mode: run.collaboration.mode, route: run.collaboration.route, step: currentStep(step, run) };
      }
      const initialIntake = latest(engine, root, "collaboration_intake");
      if (action === "claim_lead") {
        const intake = claimLead(engine, root, actor, args);
        return { ok: true, taskId: root.id, intake, instructions: userInstructions(engine, root), ...prepareCollaborationDraft(root, intake) };
      }
      const attachment = latest(engine, root, "collaboration_lead_claim");
      const savedIntake = initialIntake ? { ...initialIntake, ...attachment } : null;
      if (savedIntake && !savedIntake.leadSessionId && !run) throw new Error("Open the intended native Lead session and call bridge_collaborate with action claim_lead");
      if (run && !lead) throw new Error("This action requires the current bound collaboration lead");
      if (!run) requireOriginLead(root, actor, savedIntake);
      if (action === "resume" || action === "status") {
        const instructions = userInstructions(engine, root);
        if (run) {
          const current = action === "resume" ? rebalanceWorkRun(engine, root, actor, specification?.hostSlots) ?? run : run;
          return { ok: true, state: current.status, run: current, instructions, nextAction: nextRunAction(engine, current) };
        }
        const intake = savedIntake ?? { ...parseCollaborationIntent(root.prompt), permissions: root.permissions };
        return { ok: true, intake, instructions, ...prepareSavedCollaboration(engine, root, intake) };
      }
      if (action === "bind") {
        if (!run || !lead) throw new Error("Binding requires the current work run lead");
        const target = run.members.find(item => item.memberId === required(args.memberId, "memberId"));
        if (!target) throw new Error("Unknown collaboration member");
        const member = resolvedMember(engine, root, target.memberId, args.memberTaskId, run.steps.filter(step => step.memberId === target.memberId), savedIntake?.permissions);
        if (member.agent === actor.actorAgent && member.conversationId === actor.actorSessionId) throw new Error("Workers must use sessions distinct from the lead");
        requireRunnable(engine, root);
        configureCollaborationWakeup(engine, engine.repos.getTask(member.taskId),
          { actorAgent: member.agent, actorSessionId: member.conversationId }, args);
        const result = changeWorkRun(engine, { ...actor, action: "bind_member", taskId: root.id, runId: run.runId, eventId,
          runVersion: args.runVersion, memberId: target.memberId, member,
          ...(args.autoWakeup !== undefined && { autoWakeup: args.autoWakeup }),
          ...(args.wakeupDriver !== undefined && { wakeupDriver: args.wakeupDriver }) });
        const next = workRunOverview(engine, engine.repos.getTask(root.id), actor);
        return { ok: true, result, state: next.status, run: next, nextAction: nextRunAction(engine, next) };
      }
      if (!mutationKinds.has(action)) throw new Error("Unknown collaboration action");
      const persisted = action !== "plan" || eventId != null;
      const payload = { ...args, ...actor };
      const event = persisted ? checkMutationPayload(root, action, eventId, payload, engine) : null;
      if (event?.previous) {
        if (action === "start" && run) return { ok: true, result: { ...event.previous.result, duplicate: true }, state: run.status, run, nextAction: nextRunAction(engine, run) };
        return action === "approve" ? { ok: true, approval: recordedApproval(event.previous.result), duplicate: true } :
          { ok: true, ...event.previous.result, duplicate: true };
      }
      if (run) throw new Error("The approved blueprint is attached to an active work run. Use resume or manage changes on the board.");
      const intake = savedIntake ?? (persisted ? captureCollaborationIntake(engine, root, actor, { mode }) :
        { ...parseCollaborationIntent(root.prompt, mode), permissions: root.permissions });
      const { intake: chosen, specification: effective, approval: savedApproval } =
        resolveCollaborationDraft(intake, ...draftEvents(engine, root), { mode, specification });
      if (action === "plan") {
        const planned = prepareCollaborationDraft(root, chosen, effective, savedApproval);
        if (planned.plan) validatePlannedScopes(root, chosen, planned.plan);
        if (planned.nextAction?.reason === "mode_changed") throw new Error(approvalProblems.mode_changed);
        if (event) record(engine, root, event.kind, event.key, payload, { ...planned, specification: effective ?? null });
        return { ok: true, ...planned };
      }
      if (action === "approve") {
        const prior = prepareCollaborationDraft(root, chosen, effective);
        if (prior.mode !== "teamwork") throw new Error("Brief approval is for Teamwork");
        if (prior.state === "needs_plan") throw new Error("Prepare a complete Teamwork blueprint before approving its brief");
        validatePlannedScopes(root, chosen, prior.plan);
        const { approval: approved, planned } = approveCollaborationDraft(root, chosen, effective, approvedBrief(root, chosen, approval));
        record(engine, root, event.kind, event.key, payload, { ...approved, draft: { mode: planned.mode, specification: effective } });
        return { ok: true, approval: approved, ...planned };
      }
      requireRunnable(engine, root);
      const planned = prepareCollaborationDraft(root, chosen, effective, savedApproval);
      if (planned.state !== "ready") {
        const reason = approvalProblems[planned.nextAction?.reason] ?? "Complete the next action returned by plan before starting.";
        throw new Error(`Collaboration is ${planned.state}. ${reason}`);
      }
      const workPlan = bindWorkPlan(engine, root, actor, chosen, planned.plan, bindings);
      const result = startWorkRun(engine, { ...actor, taskId: root.id, eventId, workPlan,
        hostSlots: planned.scheduling?.hostSlots, workMode: planned.plan.workMode, allowPendingBindings: true });
      record(engine, root, event.kind, event.key, payload, result);
      const active = workRunOverview(engine, engine.repos.getTask(root.id), actor);
      return { ok: true, result, state: active.status, run: active, nextAction: nextRunAction(engine, active) };
    });
  };
}

export function acceptDelivery(bridgeDb, actor, args) {
  if (!args.runId) return { ok: true, result: bridgeDb.acceptTaskDelivery({ ...args, actorAgent: actor.actorAgent }) };
  if (!actor.actorSessionId) throw new Error("Work run acceptance requires the bound host session.");
  if (!Number.isInteger(args.runVersion) || !Array.isArray(args.requirementEvidence)) {
    throw new Error("Run acceptance requires runVersion and requirementEvidence. Read the current run with collaborate status.");
  }
  return { ok: true, result: submitWorkRunReceipt(bridgeDb.engine, {
    ...args, ...actor, receiptId: args.eventId, outcome: "accept",
  }) };
}

export function registerCollaborationTools(registerBridgeTool, bridgeDb, actor, options = {}) {
  if (options.worker) {
    registerBridgeTool({
      name: "bridge_collaborate",
      description: "Read the current brief and dependency receipts for your bound collaboration step.",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["action", "taskId", "stepId"],
        properties: { action: { type: "string", enum: ["brief"] }, taskId: { type: "string" }, stepId: { type: "string" } },
      },
    }, createCollaborationHandler(bridgeDb, actor, options));
    return;
  }
  registerBridgeTool({
    name: "bridge_collaborate",
    description: "Prepare, approve, start, bind, or resume Boost, Swarm, and Teamwork over active work runs.",
    inputSchema: {
      type: "object", additionalProperties: false, required: ["action"],
      properties: {
        action: { type: "string", enum: actionNames }, taskId: { type: "string" }, eventId: { type: "string" },
        objective: { type: "string" }, mode: { type: "string", enum: ["auto", "boost", "swarm", "teamwork"] },
        specification: { type: "object" }, approval: { type: "object" }, bindings: { type: "object" },
        claimKey: { type: "string" }, stepId: { type: "string" }, memberId: { type: "string" }, memberTaskId: { type: "string" },
        cwd: { type: "string" }, title: { type: "string" },
        priority: { type: "string", enum: ["low", "normal", "high", "urgent"] }, contract: { type: "object" },
        readRoots: { type: "array" }, writeRoots: { type: "array" }, allowedCommands: { type: "array" },
        requestedTools: { type: "array" }, forbiddenOperations: { type: "array" },
        runVersion: { type: "integer", minimum: 1 },
        autoWakeup: { type: "boolean" }, wakeupDriver: { type: "string" },
      },
    },
  }, createCollaborationHandler(bridgeDb, actor, options));
}

export { isCollaborationCommand };
