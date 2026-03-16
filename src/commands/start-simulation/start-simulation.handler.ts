import {CommandHandler, EventBus, ICommandHandler} from '@nestjs/cqrs';
import {HttpException, HttpStatus} from '@nestjs/common';
import {v4 as uuid} from 'uuid';
import {StartSimulationCommand} from "./start-simulation.command";
import {SimulationState} from "../../model/simulation-state";
import {SimulationStartedEvent} from "../../events/simulation-started/simulation-started.event";
import {SimulationRepository} from "../../repository/simulation-repository";
const DEFAULT_PAIRS = [
    {home: 'Germany', away: 'Poland'},
    {home: 'Brazil', away: 'Mexico'},
    {home: 'Argentina', away: 'Uruguay'},
];

@CommandHandler(StartSimulationCommand)
export class StartSimulationHandler implements ICommandHandler<StartSimulationCommand> {
    constructor(
        private readonly repository: SimulationRepository,
        private readonly eventBus: EventBus,
    ) {
    }

    async execute(command: StartSimulationCommand): Promise<SimulationState> {
        if (!this.repository.canStart()) {
            throw new HttpException(
                'Simulation can be started at most once per 5 seconds',
                HttpStatus.TOO_MANY_REQUESTS,
            );
        }

        const matches = DEFAULT_PAIRS.map(pair => ({
            id: uuid(),
            home: {name: pair.home, score: 0},
            away: {name: pair.away, score: 0}
        }));

        const id = uuid();
        const simulation = this.repository.create(id, command.name, matches);
        this.repository.recordStart();

        this.eventBus.publish(new SimulationStartedEvent(id));

        return simulation;
    }
}
