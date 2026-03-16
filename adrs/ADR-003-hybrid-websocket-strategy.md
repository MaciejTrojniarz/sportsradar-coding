# ADR-003: Hybrid WebSocket strategy

**Status:** Accepted

## Context

Two pure approaches were considered for delivering simulation updates over WebSocket:

1. **State snapshots only** — emit the full `SimulationState` on every change. Simple for the client but wasteful; large payloads on every goal tick.
2. **Delta events only** — emit only what changed. Efficient but fragile: a missed event (network blip, reconnect) leaves the client in a silently corrupted state.

## Decision

Use a hybrid of three patterns:

| Moment | Event | Payload |
|--------|-------|---------|
| Client subscribes | `simulation:state` | Full `SimulationState` snapshot |
| Goal scored (seconds 1–9) | `goal:scored` | Delta: `{ scoringTeam, scoringMatch, second }` |
| Simulation ends | `simulation:finished` | Final `{ matches }` snapshot |

## Consequences

- **Snapshot on subscribe** ensures any client — including late joiners and reconnecting clients — always has a consistent starting state without polling `GET /simulation/:id`
- **Delta events** keep mid-simulation payloads lean and semantically meaningful; the client knows exactly who scored and in which match without diffing arrays
- **Terminal snapshot** on `simulation:finished` is a convenience: it is the natural "summary" moment, no further events will follow, and clients typically render a final scoreboard
- The gateway's `handleSubscribe` emits the snapshot only to the subscribing socket (`client.emit`), never to the room, preventing broadcast storms on reconnects
