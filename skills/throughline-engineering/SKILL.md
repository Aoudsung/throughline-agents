---
name: throughline-engineering
description: Use Throughline Engineering for coordinating software fixes, feature changes, migrations and integration work that require tracing a user-visible behavior through code and verifying the result.
license: MIT
metadata:
  version: "1.8.0"
---

# Throughline Engineering

Trace the user-facing entry point through its callers, configuration and affected interfaces. Read nearby tests and repository instructions. Preserve unrelated changes. For a defect, capture the failing input, environment, expected behavior and actual output. For a feature, choose a representative invocation and a compatibility case.

Resolve shared contracts before splitting work. A change to an export format, for example, needs agreement on field names, missing values and how existing readers behave. With a [collaboration mode](../throughline/SKILL.md#coordinate-the-work), assign one owner to each shared interface and give its consumers the exact version to exercise.

Implement the smallest complete change through the affected layers. Keep a recovery path for shared configuration or persistent data changes. Respect the project's deployment and resource boundaries.

Replay the original scenario through the real entry point, check the compatibility case and run the relevant project checks on the integrated revision. If a check fails, report the failing input and observation to the owner and repeat it after repair. Deliver the change with verification commands, observed outcomes and any environment that remains unverified.
