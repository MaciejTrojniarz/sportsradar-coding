import {v4 as uuid} from 'uuid';

import {GoalScoredHandler} from './goal-scored.handler';
import {GoalScoredEvent} from "./goal-scored.event";

describe('GoalScoredHandler', () => {
    let handler: GoalScoredHandler;
    let mockServer: { to: jest.Mock };

    beforeEach(() => {
        mockServer = {to: jest.fn().mockReturnValue({emit: jest.fn()})};
        handler = new GoalScoredHandler();
        handler.setServer(mockServer as any);
    });

    it('emits goal:scored to the correct simulation room', () => {
        // given
        const scoringTeam = 'home'
        const matchId = uuid();
        const simulationId = uuid();

        // when
        handler.handle(new GoalScoredEvent(simulationId, scoringTeam, matchId, 3));

        // then
        expect(mockServer.to).toHaveBeenCalledWith(simulationId);
        expect(mockServer.to(simulationId).emit).toHaveBeenCalledWith('goal:scored', {
            scoringTeam,
            matchId,
            second: 3,
        });
    });
});
