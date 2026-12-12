# Research methods and verification

Choose the next action by the scientific uncertainty it can resolve. An excellent reproduction may settle a disputed observation without proposing a new method. An early theoretical result may justify a new experiment without any measured gain. Check the part that could change the conclusion.

For a proposed contribution, ask in order what important question it settles, what is gained over the nearest known result, whether the critical inference follows under its assumptions and which observation could separate it from a simpler explanation. Return the strongest supported conclusion with its limits, source locations and a reproducible check. An attractive presentation adds no evidence.

## 1. Object Fidelity & Claim Structure

Anchor key claims in the form:
> Under conditions `A`, for research object `O`, mechanism `M` yields `Y` via evidence `E`; observation or counterexample `F` refutes or narrows it.

Ensure prose claims, mathematical objective, and code compute the **exact same object `O`**—do not silently swap in a convenient proxy.

## 2. Develop contributions from prior work

- Read the closest primary papers, proofs or implementations, including foundational results that still govern the question. Cite the exact result and its conditions. If a result relies on an assumption the target setting violates, find a case where relaxing it would matter.
- Describe the proposed operation and objective in established terms, then search adjacent fields for equivalents. Credit established results. Use overlap to locate a consequential difference, such as a new boundary, a different prediction or better performance under matched conditions. A search with no match leaves priority unresolved.
- Test the claimed difference against the strongest available rival under matched information, compute and measurement. A generalization, an assumption relaxation or a cheaper operator can be valuable if the difference changes a scientific conclusion or practical decision.

## 3. Cross-Domain Five-Tuple Isomorphism

Reject surface metaphors. Any cross-domain mechanism transfer must verify all five components:
1. Target bottleneck & exact state correspondence `S_src <-> S_tgt`;
2. Proof the driving feedback signal is observable at runtime in target `O`;
3. Explicit transferred mathematical/algorithmic operator;
4. Which source assumption fails in target `O` and the adaptation fixing it;
5. One falsifiable behavioral prediction separating it from native baselines.

## 4. Repair or replace a mechanism

- **First-principles endogenous priority (`intake.mjs` enforced):** Repair inside the core mathematical formulation and representation directly. Forbid fallback wrappers, heuristic gates, staged releases, or calibration/certification layers bolted around a weak operator.
- If a claim depends on a component, derive what removing it would change and check that prediction under the claim's conditions. A small or absent change can narrow the claim or simplify the proposal.
- When a check undermines the explanation, retain the question and use the failure conditions to derive a simpler repair or a replacement with a different prediction. Run a feasible, authorized check. Seek a fresh specialist reading if the unresolved premise warrants it.

## 5. Real-Benchmark Discipline & Unified Verification

- **Real benchmarks only (`SYNTHETIC_FIXTURE_FORBIDDEN`):** Never run synthetic/toy environments or mock checkpoints/samplers when real benchmarks and pretrained weights exist. Inspect real trajectories directly.
- **Core + Baseline together before formal runs:** Finish implementing both the core method and baselines completely before launching unified formal experiment suites; cut unnecessary local unit-test scaffolding and redundant pre-checks.
- **Claim-bound runs & self-only ablations (`CLAIM_BINDING_REQUIRED`):** Bind every experiment and ablation to explicit paper claims (`C1`/`C2`...); ablations isolate only our own proposed components without modifying external baselines.

## 6. Carry evidence into the next proposal

- Record the tested scope, assumptions, result and evidence IDs. Preserve what a valid null result bounds, what an inconclusive check leaves open and what a protocol failure makes uninterpretable. Reconsider a refuted mechanism when a changed premise or new observation bears on it.
- If the original question remains open, derive a credible replacement and specify an observation where it differs from the prevailing account. If several hypotheses remain viable, compare their predictions with a discriminating check.
