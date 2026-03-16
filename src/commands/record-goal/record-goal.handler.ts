import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { produce } from 'immer';
import {RecordGoalCommand} from "./record-goal.command";
import {SimulationRepository} from "../../repository/simulation-repository";
import {GoalScoredEvent} from "../../events/goal-scored/goal-scored.event";
import {SimulationState} from "../../model/simulation-state";

@CommandHandler(RecordGoalCommand)
export class RecordGoalHandler implements ICommandHandler<RecordGoalCommand> {
  constructor(
    private readonly repository: SimulationRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: RecordGoalCommand): Promise<void> {
    const simulation = this.repository.findById(command.simulationId);

    const randomIndex = this.getRandomMatch(simulation);
    const randomMatch = simulation.matches[randomIndex];
    const randomSide = this.getRandomSide();

    const updatedMatches = simulation.matches.map((match, i) =>
      i === randomIndex ? produce(match, draft => { draft[randomSide].score++; }) : match
    );
    this.repository.update(command.simulationId, { matches: updatedMatches });

    this.eventBus.publish(
      new GoalScoredEvent(command.simulationId, randomSide, randomMatch.id, command.second),
    );
  }

  private getRandomSide() {
    return Math.random() < 0.5 ? 'home' : 'away';
  }

  private getRandomMatch(simulation: SimulationState) {
    return Math.floor(Math.random() * simulation.matches.length);
  }
}
