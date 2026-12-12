export const WORKLOAD_TYPES = Object.freeze([
  "macro_breakthrough",
  "panoramic_design",
  "math_or_efficiency_audit",
  "blind_review",
  "coupled_core_impl",
  "bounded_module_or_data",
  "log_evidence_extract",
  "runtime_status_monitor",
]);

const WORKLOAD_ALIASES = Object.freeze({
  math_audit: "math_or_efficiency_audit",
  efficiency_audit: "math_or_efficiency_audit",
  audit: "math_or_efficiency_audit",
  review: "blind_review",
  blind_audit: "blind_review",
  blind_analysis: "blind_review",
  impl: "coupled_core_impl",
  coding: "coupled_core_impl",
  code: "coupled_core_impl",
  module: "bounded_module_or_data",
  design: "panoramic_design",
  architecture: "panoramic_design",
  macro: "macro_breakthrough",
  extract: "log_evidence_extract",
  monitor: "runtime_status_monitor",
  status: "runtime_status_monitor",
});

export function normalizeWorkloadAlias(workload, fallback = "coupled_core_impl") {
  if (!workload || typeof workload !== "string") return fallback;
  const trimmed = workload.trim();
  if (!trimmed) return fallback;
  if (WORKLOAD_TYPES.includes(trimmed)) return trimmed;
  const lowered = trimmed.toLowerCase();
  return WORKLOAD_ALIASES[lowered] || trimmed;
}
