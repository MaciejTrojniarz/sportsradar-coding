# ADR-001: CQRS with event-driven architecture

**Status:** Accepted

## Context

The simulation involves distinct write operations (start, finish, restart, record goal) and read operations (get state), as well as side effects (timer scheduling, WebSocket broadcasting) that should not be coupled to the commands themselves.

## Decision

Use `@nestjs/cqrs` to separate write and read responsibilities:

- **Commands** mutate state via `CommandBus` → `CommandHandler`
- **Queries** read state via `QueryBus` → `QueryHandler`
- **Domain events** are published by command handlers via `EventBus` and consumed by event handlers for side effects

## Consequences

- Command handlers stay pure: they validate, mutate the repository, and publish an event — nothing else
- Side effects (timer scheduling, WebSocket emissions) live exclusively in event handlers, making them independently testable and replaceable
- Adding new simulation event types in the future requires only a new event class + handler with zero changes to existing commands or the gateway
- Slightly more files and indirection compared to a single service, but each class has a single clear responsibility
