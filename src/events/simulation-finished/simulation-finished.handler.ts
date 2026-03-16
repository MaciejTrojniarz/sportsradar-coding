import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Server } from 'socket.io';
import {SimulationFinishedEvent} from "./simulation-finished.event";
import {SimulationRepository} from "../../repository/simulation-repository";

@EventsHandler(SimulationFinishedEvent)
export class SimulationFinishedHandler implements IEventHandler<SimulationFinishedEvent> {
  private server: Server;

  constructor(private readonly repository: SimulationRepository) {}

  setServer(server: Server): void {
    this.server = server;
  }

  handle(event: SimulationFinishedEvent): void {
    const { matches } = this.repository.findById(event.simulationId);
    this.server.to(event.simulationId).emit('simulation:finished', { matches });
  }
}
