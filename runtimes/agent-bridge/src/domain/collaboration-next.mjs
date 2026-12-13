import { isWorkRunLead } from "./work-run.mjs";

export function collaborationNextAction(task, run, { paused = false, resumeStepIds = [] } = {}) {
  if (run.status === "completed") return { action: "report" };
  if (paused) return { action: "wait_for_unpause" };
  if (run.status === "awaiting_acceptance") return { action: "accept_or_revise" };
  const ready = run.steps.filter(step => step.status === "ready");
  const final = ready.find(step => step.stepId === run.collaboration.finalStepId);
  if (final) {
    const member = run.members.find(item => item.memberId === final.memberId);
    if (isWorkRunLead(task, run, { actorAgent: member?.agent, actorSessionId: member?.conversationId })) {
      return { action: "lead_check", stepIds: [final.stepId] };
    }
  }
  const binding = run.steps.filter(step => step.status === "pending_binding").map(step => step.stepId);
  const blockers = run.steps.filter(step => step.status === "blocked").map(step => ({
    stepId: step.stepId, memberId: step.memberId, version: step.version, summary: step.blocker.summary,
  }));
  const extra = {
    ...(binding.length && ready.length && { bindStepIds: binding }),
    ...(blockers.length && { blockers }),
  };
  if (resumeStepIds.length) return { action: "resume_bound_workers", stepIds: resumeStepIds, ...extra };
  if (ready.length) return { action: "continue_workers", stepIds: ready.map(step => step.stepId), ...extra };
  if (binding.length) return { action: "provision_members", stepIds: binding, ...extra };
  if (run.scheduling?.limit === 0 && run.queuedSteps?.length) return { action: "wait_for_capacity", ...extra };
  if (blockers.length) return { action: "resolve_blocker", stepIds: blockers.map(b => b.stepId), blockers };
  return { action: "inspect_dependencies" };
}
