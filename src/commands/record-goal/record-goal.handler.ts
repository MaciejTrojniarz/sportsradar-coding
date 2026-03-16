import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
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

    const randomMatch = simulation.matches[this.getRandomMatch(simulation)];
    const randomSide = this.getRandomSide();

    randomMatch[randomSide].score++;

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
