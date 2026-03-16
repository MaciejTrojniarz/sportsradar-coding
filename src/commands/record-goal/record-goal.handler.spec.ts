import { EventBus } from '@nestjs/cqrs';
import { v4 as uuid } from 'uuid';

import { RecordGoalHandler } from './record-goal.handler';
import {SimulationRepository} from "../../repository/simulation-repository";
import {SimulationStatus} from "../../model/simulation-status";
import {RecordGoalCommand} from "./record-goal.command";
import {GoalScoredEvent} from "../../events/goal-scored/goal-scored.event";
import {Match} from "../../model/match";

describe('RecordGoalHandler', () => {
  let handler: RecordGoalHandler;
  let repository: jest.Mocked<SimulationRepository>;
  let eventBus: jest.Mocked<EventBus>;

  const makeSimulation = () => ({
    id: uuid(),
    status: SimulationStatus.RUNNING,
    matches: [
      { id: uuid(), home: { name: 'Germany', score: 0 }, away: { name: 'Poland', score: 0 } },
      { id: uuid(), home: { name: 'Brazil', score: 0 }, away: { name: 'Mexico', score: 0 } },
      { id: uuid(), home: { name: 'Argentina', score: 0 }, away: { name: 'Uruguay', score: 0 } },
    ],
  });

  beforeEach(() => {
    repository = { findById: jest.fn(), update: jest.fn() } as any;
    eventBus = { publish: jest.fn() } as any;
    handler = new RecordGoalHandler(repository, eventBus);
  });

  it('increments score of exactly one team', async () => {
    // given
    const sim = makeSimulation();
    repository.findById.mockReturnValue(sim as any);

    // when
    await handler.execute(new RecordGoalCommand(sim.id, 1));

    // then
    const totalGoals = sim.matches
        .flatMap(match => match.home.score + match.away.score)
        .reduce((sum, score) => sum + score, 0);
    expect(totalGoals).toBe(1);
  });

  it('publishes GoalScoredEvent with correct simulationId and second', async () => {
    // given
    const sim = makeSimulation();
    repository.findById.mockReturnValue(sim as any);

    // when
    await handler.execute(new RecordGoalCommand(sim.id, 3));

    // then
    expect(eventBus.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        simulationId: sim.id,
        second: 3,
      }),
    );
    expect(eventBus.publish).toHaveBeenCalledWith(expect.any(GoalScoredEvent));
  });

  it('publishes GoalScoredEvent with the scoring team and its match', async () => {
    // given
    const sim = makeSimulation();
    repository.findById.mockReturnValue(sim as any);

    // when`
    await handler.execute(new RecordGoalCommand(sim.id, 5));

    // then
    const published = eventBus.publish.mock.calls[0][0] as GoalScoredEvent;
    const affectedMatch = sim.matches.find(match => match.id === published.matchId) as Match;
    expect(affectedMatch).toBeDefined();
    expect(affectedMatch[published.scoringTeam].score).toBe(1)
  });

  it.each([2, 3, 6])('increments when multiple [%s] goals recorded they all have effect', async (numberOfEvents) => {
    // given
    const sim = makeSimulation();
    repository.findById.mockReturnValue(sim as any);

    // when
    for(let i = 1; i <= numberOfEvents; i++) {
      await handler.execute(new RecordGoalCommand(sim.id, i));
    }
    // then
    const totalGoals = sim.matches
        .flatMap(match => match.home.score + match.away.score)
        .reduce((sum, score) => sum + score, 0);
    expect(totalGoals).toBe(numberOfEvents);
  });
});
