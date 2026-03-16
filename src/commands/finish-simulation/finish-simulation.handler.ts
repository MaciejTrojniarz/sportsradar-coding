import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ConflictException } from '@nestjs/common';
import {FinishSimulationCommand} from "./finish-simulation.command";
import {SimulationRepository} from "../../repository/simulation-repository";
import {SimulationStatus} from "../../model/simulation-status";
import {SimulationFinishedEvent} from "../../events/simulation-finished/simulation-finished.event";
import {SchedulerRegistry} from "@nestjs/schedule";

@CommandHandler(FinishSimulationCommand)
export class FinishSimulationHandler implements ICommandHandler<FinishSimulationCommand> {
  constructor(
    private readonly repository: SimulationRepository,
    private readonly eventBus: EventBus,
    private readonly schedulerRegistry: SchedulerRegistry,
  ) {}

  async execute(command: FinishSimulationCommand): Promise<void> {
    const simulation = this.repository.findById(command.simulationId);

    if (simulation.status !== SimulationStatus.RUNNING) {
      throw new ConflictException('No simulation is currently running');
    }

    this.schedulerRegistry.deleteInterval(`goal-interval-${command.simulationId}`);
    this.schedulerRegistry.deleteTimeout(`finish-timeout-${command.simulationId}`);

    this.repository.update(command.simulationId, {
      status: SimulationStatus.FINISHED,
    });

    this.eventBus.publish(new SimulationFinishedEvent(command.simulationId));
  }
}
