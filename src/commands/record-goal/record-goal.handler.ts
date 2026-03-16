import {CommandHandler, EventBus, ICommandHandler} from '@nestjs/cqrs';
import {produce} from 'immer';
import {RecordGoalCommand} from "./record-goal.command";
import {SimulationRepository} from "../../repository/simulation-repository";
import {GoalScoredEvent} from "../../events/goal-scored/goal-scored.event";
import {SimulationState} from "../../model/simulation-state";
import {RandomMatchService} from "../../service/random-match-service";
import {Match} from "../../model/match";

@CommandHandler(RecordGoalCommand)
export class RecordGoalHandler implements ICommandHandler<RecordGoalCommand> {
    constructor(
        private readonly repository: SimulationRepository,
        private readonly eventBus: EventBus,
        private readonly randomMatchService: RandomMatchService
    ) {
    }

    async execute(command: RecordGoalCommand): Promise<void> {
        const simulation = this.repository.findById(command.simulationId);

        let {match, side} = this.randomMatchService.getRandomSideWithMatch(simulation);

        let updatedMatch = produce(match, draft => {
            draft[side].score += 1;
        });

        const updatedMatches = simulation.matches.map(m => m.id === match.id ? updatedMatch : m);

        this.repository.update(command.simulationId, {matches: updatedMatches});

        this.eventBus.publish(
            new GoalScoredEvent(command.simulationId, side, match.id, command.second),
        );
    }
}
