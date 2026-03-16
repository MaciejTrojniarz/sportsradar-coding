# ADR-005: Use SchedulerRegistry for simulation timers

**Status:** Accepted

## Context

The simulation engine needs to fire a goal event every second for 9 seconds, then automatically finish the simulation.

## Decision

Using **`@nestjs/schedule`'s `SchedulerRegistry`** using named tasks keyed by simulation ID.

### Naming convention

| Task | Key |
|------|-----|
| Goal interval | `goal-interval-{simulationId}` |
| Auto-finish timeout | `finish-timeout-{simulationId}` |

### `SimulationRestartedHandler` — registers tasks

```typescript
schedulerRegistry.addInterval(`goal-interval-${id}`, interval);
schedulerRegistry.addTimeout(`finish-timeout-${id}`, timeout);
```

### `FinishSimulationHandler` — sole cleanup point

```typescript
schedulerRegistry.deleteInterval(`goal-interval-${id}`);
schedulerRegistry.deleteTimeout(`finish-timeout-${id}`);
```

`FinishSimulationHandler` is the **single owner of timer cleanup** for both flows:
- Manual finish (POST `/simulation/:id/finish`)
- Auto-finish (timeout fires → dispatches `FinishSimulationCommand` → same handler runs)

This avoids double-deletion: the auto-finish timeout callback does **not** delete the interval itself.

### `SimulationState` entity — timer fields removed

```typescript
interface SimulationState {
  id: string;
  name: string;
  status: SimulationStatus;
  matches: Match[];
  startedAt: number | null;
}
```

## Consequences

- **Persistence-ready.** `SimulationState` contains only plain serialisable data. A future persistence layer (TypeORM, Prisma, etc.) can store and restore simulations without any special handling for timer fields. On server restart, the application layer is responsible for re-registering timers for any `RUNNING` simulations loaded from the database.
- **Clear ownership.** Timer lifecycle is managed exclusively through `SchedulerRegistry`. Domain entities carry no runtime references.
- **NestJS lifecycle integration.** `ScheduleModule.forRoot()` hooks into NestJS's graceful shutdown, ensuring timers are cleared when the application stops.
- **Testability.** `SchedulerRegistry` is a standard injectable that can be fully mocked in unit tests. Named tasks make assertions explicit (`expect(schedulerRegistry.addInterval).toHaveBeenCalledWith('goal-interval-sim-1', ...)`).
- **Trade-off.** `SchedulerRegistry.deleteInterval/deleteTimeout` throw if the named task does not exist. The system relies on the invariant that `FinishSimulationHandler` is the sole cleanup path; calling finish on an already-finished simulation is guarded by the `RUNNING` status check before any deletion attempt.
