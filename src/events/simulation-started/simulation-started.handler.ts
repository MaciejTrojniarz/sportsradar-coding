import { EventsHandler, IEventHandler, CommandBus } from '@nestjs/cqrs';
import { SchedulerRegistry } from '@nestjs/schedule';
import {SimulationStartedEvent} from "./simulation-started.event";
import {FinishSimulationCommand} from "../../commands/finish-simulation/finish-simulation.command";
import {RecordGoalCommand} from "../../commands/record-goal/record-goal.command";

const SIMULATION_DURATION_MS = 9000;
const GOAL_INTERVAL_MS = 1000;

@EventsHandler(SimulationStartedEvent)
export class SimulationStartedHandler implements IEventHandler<SimulationStartedEvent> {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly schedulerRegistry: SchedulerRegistry,
  ) {}

  handle(event: SimulationStartedEvent): void {
    let second = 0;

    const interval = setInterval(() => {
      second += 1;
      this.commandBus.execute(new RecordGoalCommand(event.simulationId, second));
    }, GOAL_INTERVAL_MS);

    const timeout = setTimeout(() => {
      this.commandBus.execute(new FinishSimulationCommand(event.simulationId));
    }, SIMULATION_DURATION_MS);

    this.schedulerRegistry.addInterval(`goal-interval-${event.simulationId}`, interval);
    this.schedulerRegistry.addTimeout(`finish-timeout-${event.simulationId}`, timeout);
  }
}
