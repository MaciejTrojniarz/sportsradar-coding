import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ConflictException } from '@nestjs/common';
import {FinishSimulationCommand} from "./finish-simulation.command";
import {SimulationRepository} from "../../repository/simulation-repository";
import {SimulationStatus} from "../../model/simulation-status";
import {SimulationFinishedEvent} from "../../events/simulation-finished.event";

@CommandHandler(FinishSimulationCommand)
export class FinishSimulationHandler implements ICommandHandler<FinishSimulationCommand> {
  constructor(
    private readonly repository: SimulationRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: FinishSimulationCommand): Promise<void> {
    const simulation = this.repository.findById(command.simulationId);

    if (simulation.status !== SimulationStatus.RUNNING) {
      throw new ConflictException('No simulation is currently running');
    }

    this.repository.update(command.simulationId, {
      status: SimulationStatus.FINISHED,
    });

    this.eventBus.publish(new SimulationFinishedEvent(command.simulationId));
  }
}
