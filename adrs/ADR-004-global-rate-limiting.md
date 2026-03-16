# ADR-004: Global rate limiting for simulation starts

**Status:** Accepted

## Context

The task requires that a simulation cannot be started more frequently than once per 5 seconds. With multiple concurrent simulations (ADR-004), two scoping options exist:

1. **Per-user/IP** — each client has its own 5-second cooldown
2. **Global** — the entire server allows at most one new simulation every 5 seconds

## Decision

Implement a **global** 5-second cooldown tracked by a single `lastStartedAt` timestamp in `SimulationRepository`.

## Consequences

- Simple to implement and test — one field, one `canStart()` check
- Matches the original single-simulation requirement literally
- A limitation: in a high-traffic multi-user scenario, one user's start would block all others for 5 seconds; this is acceptable at current scope
- If per-user limiting is needed in the future, `lastStartedAt` can be moved to a `Map<clientId, number>` with the same `canStart(clientId)` interface — the handler change is minimal
