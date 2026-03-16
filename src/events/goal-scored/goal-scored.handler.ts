import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Server } from 'socket.io';
import {GoalScoredEvent} from "./goal-scored.event";
import {Logger} from "@nestjs/common";

@EventsHandler(GoalScoredEvent)
export class GoalScoredHandler implements IEventHandler<GoalScoredEvent> {
  logger = new Logger()
  private server: Server;

  setServer(server: Server): void {
    this.server = server;
  }

  handle(event: GoalScoredEvent): void {
    this.logger.log(event);
    this.server.to(event.simulationId).emit('goal:scored', {
      scoringTeam: event.scoringTeam,
      matchId: event.matchId,
      second: event.second,
    });
  }
}
