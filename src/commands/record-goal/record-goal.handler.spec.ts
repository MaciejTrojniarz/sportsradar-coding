import {EventBus} from '@nestjs/cqrs';
import {v4 as uuid} from 'uuid';

import {RecordGoalHandler} from './record-goal.handler';
import {SimulationRepository} from "../../repository/simulation-repository";
import {SimulationStatus} from "../../model/simulation-status";
import {RecordGoalCommand} from "./record-goal.command";
import {GoalScoredEvent} from "../../events/goal-scored/goal-scored.event";
import {Match} from "../../model/match";
import {RandomMatchService} from "../../service/random-match-service";
import {castDraft, produce} from "immer";
import {SimulationState} from "../../model/simulation-state";

describe('RecordGoalHandler', () => {
    let handler: RecordGoalHandler;
    let repository: jest.Mocked<SimulationRepository>;
    let randomMatchService: jest.Mocked<RandomMatchService>;
    let eventBus: jest.Mocked<EventBus>;

    beforeEach(() => {
        repository = {findById: jest.fn(), update: jest.fn()} as any;
        eventBus = {publish: jest.fn()} as any;
        randomMatchService = {getRandomSideWithMatch: jest.fn()} as any
        handler = new RecordGoalHandler(repository, eventBus, randomMatchService);
    });

    describe.each([
        {matchIndex: 0, side: 'home'},
        {matchIndex: 0, side: 'away'},
        {matchIndex: 2, side: 'away'},
        {matchIndex: 1, side: 'home'}])
    ('for match $matchIndex and $side side', ({matchIndex, side}: { matchIndex: number, side: 'home' | 'away' }) => {
        it(`increments score of match ${matchIndex} for ${side} side`, async () => {
            // given
            const sim = makeSimulation();
            repository.findById.mockReturnValue(sim as any);
            const randomMatch = sim.matches[matchIndex];
            randomMatchService.getRandomSideWithMatch.mockReturnValue({match: randomMatch, side})

            // when
            await handler.execute(new RecordGoalCommand(sim.id, 1));

            // then
            const updatedMatch = {...randomMatch, [side]: {...randomMatch[side], score: randomMatch[side].score + 1}};
            expect(getUpdatedSimulation().matches).toContainEqual(updatedMatch);
        });

        it(`publishes correct GoalScoredEvent for match ${matchIndex} for ${side} side`, async () => {
            // given
            const sim = makeSimulation();
            repository.findById.mockReturnValue(sim as any);
            const randomMatch = sim.matches[matchIndex];
            randomMatchService.getRandomSideWithMatch.mockReturnValue({match: randomMatch, side})

            // when
            await handler.execute(new RecordGoalCommand(sim.id, 3));

            // then
            expect(eventBus.publish).toHaveBeenCalledWith(
                expect.objectContaining({
                    simulationId: sim.id,
                    scoringTeam: side,
                    matchId: randomMatch.id,
                    second: 3,
                }),
            );
            expect(eventBus.publish).toHaveBeenCalledWith(expect.any(GoalScoredEvent));
        });
    });

    describe('update whole simulation when multiple goals occurs', () => {
        it('updates whole simulation', async () => {
            // given
            const sim = makeSimulation();
            let updatedSim: SimulationState;

            repository.update.mockImplementation((id, update) => {
                updatedSim = <SimulationState>produce(sim, draft => {
                    draft.matches = update.matches as Match[]
                });
                return updatedSim;
            })

            repository.findById
                .mockReturnValueOnce(sim as any)

            const randomMatch1 = sim.matches[0];
            const randomMatch2 = sim.matches[1];

            randomMatchService.getRandomSideWithMatch
                .mockReturnValueOnce({match: randomMatch1, side: 'home'})
                .mockReturnValueOnce({match: randomMatch2, side: 'away'})

            // when
            await handler.execute(new RecordGoalCommand(sim.id, 1));


            // given after first goal
            // @ts-ignore
            repository.findById.mockReturnValueOnce(updatedSim as any)

            await handler.execute(new RecordGoalCommand(sim.id, 2));

            // then
            const updatedMatches = getUpdatedSimulation().matches;
            expect(updatedMatches).toContainEqual({...randomMatch1, home: {...randomMatch1.home, score: randomMatch1.home.score + 1}});
            expect(updatedMatches).toContainEqual({...randomMatch2, away: {...randomMatch2.away, score: randomMatch2.away.score + 1}});
        });
    });


    const makeSimulation = () => ({
        id: uuid(),
        status: SimulationStatus.RUNNING,
        matches: [
            {id: uuid(), home: {name: 'Germany', score: 0}, away: {name: 'Poland', score: 0}},
            {id: uuid(), home: {name: 'Brazil', score: 0}, away: {name: 'Mexico', score: 0}},
            {id: uuid(), home: {name: 'Argentina', score: 0}, away: {name: 'Uruguay', score: 0}},
        ],
    });

    const getUpdatedSimulation = (): {
        matches: Match[]
    } => repository.update.mock.calls[repository.update.mock.calls.length - 1][1] as { matches: Match[] };
});
