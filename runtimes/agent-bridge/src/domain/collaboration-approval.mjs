import { createHash } from "node:crypto";
import { prepareCollaboration } from "./collaboration-playbook.mjs";

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}

export function collaborationFingerprint(value) {
  return createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");
}

export function resolveCollaborationDraft(intake, planEvent, approvalEvent, { mode, specification } = {}) {
  const approval = approvalEvent?.result;
  // Legacy approvals may carry the only copy of the draft in their request.
  const approvedDraft = approval?.draft ?? (approvalEvent?.payload?.specification != null
    ? { mode: "teamwork", specification: approvalEvent.payload.specification } : null);
  const draft = approvedDraft && (!planEvent || approvalEvent.seq > planEvent.seq) ? approvedDraft : planEvent?.result;
  const requestedMode = mode && mode !== "auto" ? mode : specification == null ? draft?.mode : null;
  if (mode && mode !== "auto" && intake.mode !== "auto" && mode !== intake.mode) {
    throw new Error("Collaboration mode was frozen at intake");
  }
  return {
    intake: { ...intake, mode: intake.mode === "auto" ? requestedMode ?? "auto" : intake.mode },
    specification: specification ?? draft?.specification,
    approval,
  };
}

export function recordedApproval(value) {
  if (!value) return null;
  const { draft, ...approval } = value;
  return approval;
}

function approvalTerms(value) {
  const { planFingerprint, comparisonProtocolFingerprint, ...terms } = recordedApproval(value);
  return terms;
}

function build(task, intake, specification, approval) {
  return prepareCollaboration({
    objective: intake.originalPrompt, mode: intake.mode, domain: task.metadata?.domain, specification, approval,
    authorizedWriteRoots: intake.permissions?.writeRoots,
  });
}

export function collaborationRequirements(task, plan) {
  const { finalStepId, objective } = plan.collaboration;
  const requirements = plan.requirements.map(item => ({ ...item }));
  for (const [index, criterion] of task.metadata.workflow.contract.deliveryCriteria.entries()) {
    const description = typeof criterion === "string" ? criterion : criterion?.description ?? JSON.stringify(criterion);
    const requirementId = criterion?.requirementId || criterion?.id || `delivery-${index + 1}`;
    const existing = requirements.find(item => item.requirementId === requirementId || item.description === description);
    if (existing && existing.description !== description) throw new Error(`Requirement ${requirementId} conflicts with the task contract`);
    if (!existing) requirements.push({ requirementId, description, stepIds: [finalStepId] });
  }
  if (!requirements.length) requirements.push({ requirementId: "delivery", description: objective, stepIds: [finalStepId] });
  return requirements;
}

function planFingerprint(task, plan) {
  // The working directory controls how the bound run resolves relative write roots.
  return collaborationFingerprint({
    ...plan, cwd: task.cwd, requirements: collaborationRequirements(task, plan),
  });
}

export const approvalProblems = {
  contract_changed: "The task contract changed after approval. Approve the revised Teamwork brief before starting.",
  plan_unbound: "The existing Teamwork approval has no plan fingerprint. Record approval for the current blueprint with a new eventId.",
  comparison_changed: "The comparison protocol changed after approval. Approve the revised brief before starting.",
  plan_changed: "The Teamwork blueprint changed after approval. Approve the revised brief before starting.",
  mode_changed: "The approved Teamwork blueprint requires a Teamwork plan.",
};

function attachFingerprints(planned, approval) {
  const { planFingerprint, comparisonProtocolFingerprint } = approval;
  Object.assign(planned.plan.collaboration.brief, { planFingerprint, comparisonProtocolFingerprint });
  return planned;
}

export function approveCollaborationDraft(task, intake, specification, terms) {
  const planned = build(task, intake, specification, terms);
  const approval = {
    ...terms,
    planFingerprint: planFingerprint(task, planned.plan),
    comparisonProtocolFingerprint: collaborationFingerprint(planned.plan.collaboration.comparisonProtocol ?? null),
  };
  return { approval, planned: attachFingerprints(planned, approval) };
}

export function prepareCollaborationDraft(task, intake, specification, approval) {
  const planned = build(task, intake, specification);
  if (!approval) return planned;
  const needApproval = reason => ({ ...planned, nextAction: { ...planned.nextAction, reason } });
  if (planned.mode !== "teamwork") {
    return { state: "needs_plan", mode: "teamwork", nextAction: { action: "author_plan", reason: "mode_changed" } };
  }
  if (planned.state !== "needs_approval") return planned;
  if (approval.contractVersion !== task.metadata.workflow.contract.version) return needApproval("contract_changed");
  if (!approval.planFingerprint) return needApproval("plan_unbound");
  if (approval.comparisonProtocolFingerprint !== collaborationFingerprint(planned.plan.collaboration.comparisonProtocol ?? null)) {
    return needApproval("comparison_changed");
  }
  const candidate = build(task, intake, specification, approvalTerms(approval));
  if (planFingerprint(task, candidate.plan) !== approval.planFingerprint) return needApproval("plan_changed");
  return attachFingerprints(candidate, approval);
}
