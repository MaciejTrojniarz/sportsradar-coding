import { SimulationFinishedHandler } from './events/simulation-finished/simulation-finished.handler';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SimulationResponseDto } from './dto/simulation-response.dto';
import { SimulationRepository } from './repository/simulation-repository';
import { GoalScoredHandler } from './events/goal-scored/goal-scored.handler';

@WebSocketGateway({ namespace: '/simulation', cors: true })
export class SimulationGateway implements OnGatewayInit {
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly repository: SimulationRepository,
    private readonly goalScoredHandler: GoalScoredHandler,
    private readonly simulationFinishedHandler: SimulationFinishedHandler,
  ) {}

  afterInit(server: Server): void {
    this.goalScoredHandler.setServer(server);
    this.simulationFinishedHandler.setServer(server);
  }


  @SubscribeMessage('subscribe')
  handleSubscribe(
    @MessageBody() data: { simulationId: string },
    @ConnectedSocket() client: Socket,
  ): void {
    const simulation = this.repository.findById(data.simulationId);
    client.join(data.simulationId);
    client.emit('simulation:state', SimulationResponseDto.from(simulation));
  }
}
