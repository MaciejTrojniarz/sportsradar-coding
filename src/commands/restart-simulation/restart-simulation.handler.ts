import {CommandHandler, EventBus, ICommandHandler} from '@nestjs/cqrs';
import {BadRequestException} from '@nestjs/common';
import { produce } from 'immer';

import {SimulationStartedEvent} from '../../events/simulation-started/simulation-started.event';
import {RestartSimulationCommand} from "./restart-simulation.command";
import {SimulationRepository} from "../../repository/simulation-repository";
import {SimulationStatus} from "../../model/simulation-status";
import {Match} from "../../model/match";

@CommandHandler(RestartSimulationCommand)
export class RestartSimulationHandler implements ICommandHandler<RestartSimulationCommand> {
    constructor(
        private readonly repository: SimulationRepository,
        private readonly eventBus: EventBus,
    ) {
    }

    async execute(command: RestartSimulationCommand): Promise<void> {
        const simulation = this.repository.findById(command.simulationId);

        if (simulation.status !== SimulationStatus.FINISHED) {
            throw new BadRequestException('Simulation must be finished before it can be restarted');
        }

        const resetMatches: Match[] = simulation.matches.map((match) =>
            produce(match, draft => {
                draft.home.score = 0;
                draft.away.score = 0
            })
        );

        this.repository.update(command.simulationId, {
            status: SimulationStatus.RUNNING,
            startedAt: Date.now(),
            matches: resetMatches,
        });

        this.eventBus.publish(new SimulationStartedEvent(command.simulationId));
    }
}
