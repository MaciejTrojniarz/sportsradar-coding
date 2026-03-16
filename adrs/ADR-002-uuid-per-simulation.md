# ADR-002: UUID per simulation for concurrent multi-user support

**Status:** Accepted

## Context

The original task described a single shared simulation. However, a multi-user product where each user runs their own independent simulation in parallel is a natural and expected growth direction.

## Decision

Each simulation is assigned a UUID v4 on creation by `StartSimulationHandler`. All subsequent operations (`finish`, `restart`, `get state`) are scoped to a `simulationId` path parameter.

REST routes:
```
POST /simulation/start          → returns { id, ...state }
GET  /simulation/:id
POST /simulation/:id/finish
POST /simulation/:id/restart
```

## Consequences

- Multiple simulations can run concurrently without shared state conflicts
- Each WebSocket client subscribes to a specific simulation room (`socket.emit('subscribe', { simulationId })`) and receives only its own events
- The `SimulationRepository` becomes a `Map<id, SimulationState>` instead of a singleton value — a minimal change that enables the multi-user model
- The global 5-second rate limit (see ADR-007) is the only shared resource across simulations
