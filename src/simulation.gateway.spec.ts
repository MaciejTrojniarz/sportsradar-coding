import { v4 as uuid } from "uuid";
import { SimulationGateway } from './simulation.gateway';
import {SimulationRepository} from "./repository/simulation-repository";
import {SimulationStatus} from "./model/simulation-status";
import {GoalScoredHandler} from "./events/goal-scored/goal-scored.handler";
import {SimulationFinishedHandler} from "./events/simulation-finished/simulation-finished.handler";

describe('SimulationGateway', () => {
  let gateway: SimulationGateway;
  let repository: jest.Mocked<SimulationRepository>;
  let goalScoredHandler: jest.Mocked<GoalScoredHandler>;
  let simulationFinishedHandler: jest.Mocked<SimulationFinishedHandler>;
  let mockServer: { to: jest.Mock };

  const simulationId = uuid()

  const simulation = {
    id: simulationId,
    name: 'Katar 2023',
    status: SimulationStatus.RUNNING,
    matches: [{ id: uuid(), home: { name: 'Germany', score: 0 }, away: { name: 'Poland', score: 0 } }],
    startedAt: Date.now()
  };

  beforeEach(() => {
    repository = { findById: jest.fn().mockReturnValue(simulation) } as any;
    goalScoredHandler = { setServer: jest.fn() } as any;
    simulationFinishedHandler = { setServer: jest.fn() } as any;

    gateway = new SimulationGateway(repository, goalScoredHandler, simulationFinishedHandler);

    mockServer = { to: jest.fn().mockReturnValue({ emit: jest.fn() }) };
    gateway.server = mockServer as any;
    gateway.afterInit(mockServer as any);
  });

  it('passes server reference to GoalScoredHandler on init', () => {
    expect(goalScoredHandler.setServer).toHaveBeenCalledWith(mockServer);
  });

  it('passes server reference to SimulationFinishedHandler on init', () => {
    expect(simulationFinishedHandler.setServer).toHaveBeenCalledWith(mockServer);
  });

  it('joins client to simulation room and emits simulation:state on subscribe', () => {
    // given
    const mockSocket = { join: jest.fn(), emit: jest.fn() } as any;

    // when
    gateway.handleSubscribe({ simulationId: simulationId }, mockSocket);

    // then
    expect(mockSocket.join).toHaveBeenCalledWith(simulationId);
    expect(mockSocket.emit).toHaveBeenCalledWith('simulation:state', {
      id: simulationId,
      name: 'Katar 2023',
      status: SimulationStatus.RUNNING,
      matches: simulation.matches,
    });
  });

  it('emits simulation:state only to the subscribing client, not the room', () => {
    // given
    const mockSocket = { join: jest.fn(), emit: jest.fn() } as any;

    // when
    gateway.handleSubscribe({ simulationId: simulationId }, mockSocket);

    // then
    expect(mockServer.to).not.toHaveBeenCalled();
    expect(mockSocket.emit).toHaveBeenCalledTimes(1);
  });
});
