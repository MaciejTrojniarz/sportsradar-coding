## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test


# test coverage
$ npm run test:cov
```


## Tech Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Framework | NestJS + TypeScript | Mandatory + bonus |
| CQRS | `@nestjs/cqrs` | Event-driven command/query separation |
| Real-time | `@nestjs/websockets` + Socket.io | Bonus requirement |
| Validation | `class-validator` + `class-transformer` + global `ValidationPipe` | NestJS standard |
| Testing | Jest (unit) + Supertest (E2E) | NestJS default |
| Storage | In-memory (`SimulationRepository`) | Per guidelines |


## Domain Model

### `SimulationStatus` (enum)
```
RUNNING  — simulation in progress
FINISHED — simulation ended (auto or manual)
```


## CQRS Architecture

### Separation of concerns

| Layer | Responsibility |
|-------|---------------|
| **Controller** | Translate HTTP → Command/Query, return response |
| **CommandBus** | Route commands to their handlers (write side) |
| **QueryBus** | Route queries to their handlers (read side) |
| **EventBus** | Publish domain events after state mutations |
| **Repository** | Single in-memory state store; no business logic |
| **Gateway** | Emit WebSocket events when triggered by event handlers |

### Full event flow

```
HTTP POST /simulation/start
  └─► StartSimulationCommand(name)
        └─► StartSimulationHandler
              • checks global rate limit (lastStartedAt < 5s → 429)
              • generates id = UUID v4
              • repository: create new SimulationState(id), set RUNNING, record timestamps
              • returns id to controller → response: { id, ...state }
              └─► publishes SimulationStartedEvent(id)
                    └─► SimulationStartedHandler
                          • schedules setInterval(1000ms) → dispatches RecordGoalCommand(id) each tick
                          • schedules setTimeout(9000ms) → dispatches FinishSimulationCommand(id)

RecordGoalCommand(id) (dispatched by timer, seconds 1–9)
  └─► RecordGoalHandler
        • loads simulation(id) from repository
        • picks random Team, increments team.score
        └─► publishes GoalScoredEvent(id, scoringTeam, matchId, second)
              └─► GoalScoredHandler
                    • server.to(id).emit('goal:scored', { scoringTeam, matchId, second })

FinishSimulationCommand(id) (manual HTTP or auto from timeout)
  └─► FinishSimulationHandler
        • loads simulation(id) → 404 if not found
        • validates: status is RUNNING → 409 if not
        • repository: set FINISHED, clears scheduled interval and timeout via SchedulerRegistry
        └─► publishes SimulationFinishedEvent(id)
              └─► SimulationFinishedHandler
                    • reads final matches from repository(id)
                    • server.to(id).emit('simulation:finished', { matches })

HTTP POST /simulation/:id/restart
  └─► RestartSimulationCommand(id)
        └─► RestartSimulationHandler
              • loads simulation(id) → 404 if not found
              • validates: status is FINISHED → 400 if not
              • repository: reset scores, status → RUNNING, new startedAt timestamp
              └─► publishes SimulationStartedEvent(id) — global rate limit applies

HTTP GET /simulation/:id
  └─► GetSimulationStateQuery(id)
        └─► GetSimulationStateHandler
              • loads simulation(id) from repository → 404 if not found
              • returns SimulationState
```

---

## REST API

| Method | Path                      | Description |
|--------|---------------------------|-------------|
| `POST` | `/`                       | Create and start a new simulation; returns `{ id }` |
| `GET` | `/:id`                    | Query state of a specific simulation |
| `POST` | `/:id/finish`  | Manually finish a running simulation |
| `POST` | `/:id/restart` | Restart a finished simulation |

### `POST /` — Request Body

**Default (no custom matches):**
```json
{ "name": "Katar 2023" }
```



## WebSocket Events

Namespace: `/simulation`

Hybrid approach: snapshot on room join, delta events during simulation, full state on terminal event. Each simulation has its own Socket.io room keyed by `id` — clients only receive events for simulations they explicitly subscribe to.

### Client → Server

| Event | Payload | Effect |
|-------|---------|--------|
| `subscribe` | `{ simulationId }` | `socket.join(simulationId)` + server emits `simulation:state` for that simulation back to this client |

### Server → Client

| Event | Payload | Emitted by |
|-------|---------|------------|
| `simulation:state` | full `SimulationState` | `handleSubscribe()` on room join |
| `goal:scored` | `{ scoringTeam, matchId, second }` | `GoalScoredHandler` → `server.to(id)` |
| `simulation:finished` | `{ matches }` | `SimulationFinishedHandler` → `server.to(id)` |

**Rationale:**
- Room-per-simulation ensures users only receive events for their own simulation
- `simulation:state` on `subscribe` handles late joiners and reconnects without polling
- `goal:scored` is a pure delta — client applies it incrementally
- `simulation:finished` carries the final `matches` snapshot as a convenience summary

---

## Validation — DTOs


### `StartSimulationDto`
```typescript
import { IsString, IsOptional, IsArray, ValidateNested, Matches } from 'class-validator';
import { Type } from 'class-transformer';

export class StartSimulationDto {
  @IsString()
  @Matches(/^[a-zA-Z0-9\s]{8,30}$/, {
    message: 'name must be 8–30 characters: letters, digits, or spaces only',
  })
  name: string;
}
```

---

## Error Handling

| Scenario | HTTP | Thrown in |
|----------|------|-----------|
| Name invalid (length / chars) | 400  | `ValidationPipe` (DTO) |
| Custom match has empty team name | 400  | `ValidationPipe` (DTO) |
| Start within 5s global cooldown | 429  | `StartSimulationHandler` |
| Simulation not found | 404  | `FinishSimulationHandler`, `RestartSimulationHandler`, `GetSimulationStateHandler` |
| Finish when not running | 409  | `FinishSimulationHandler` |
| Restart when not finished | 400  | `RestartSimulationHandler` |

---

## Architecture Decision Records

| ADR | Title | Status |
|-----|-------|--------|
| [ADR-001](adrs/ADR-001-cqrs-event-driven.md) | CQRS with event-driven architecture | Accepted |
| [ADR-002](adrs/ADR-002-uuid-per-simulation.md) | UUID per simulation for concurrent multi-user support | Accepted |
| [ADR-003](adrs/ADR-003-hybrid-websocket-strategy.md) | Hybrid WebSocket strategy | Accepted |
| [ADR-004](adrs/ADR-004-global-rate-limiting.md) | Global rate limiting for simulation starts | Accepted |
| [ADR-005](adrs/ADR-005-scheduler-registry-for-simulation-timers.md) | Use SchedulerRegistry for simulation timers | Accepted |

---