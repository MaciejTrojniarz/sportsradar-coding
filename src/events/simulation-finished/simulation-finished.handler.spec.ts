import { v4 as uuid } from 'uuid';
import { SimulationFinishedHandler } from './simulation-finished.handler';
import {SimulationRepository} from "../../repository/simulation-repository";
import {SimulationStatus} from "../../model/simulation-status";
import {SimulationFinishedEvent} from "./simulation-finished.event";

describe('SimulationFinishedHandler', () => {
  let handler: SimulationFinishedHandler;
  let repository: jest.Mocked<SimulationRepository>;
  let mockServer: { to: jest.Mock };

  const id = uuid();

  beforeEach(() => {
    const matches = [
      { home: { name: 'Germany', score: 2 }, away: { name: 'Poland', score: 1 } },
    ];
    repository = {
      findById: jest.fn().mockReturnValue({
        id: id,
        status: SimulationStatus.FINISHED,
        matches,
      }),
    } as any;
    mockServer = { to: jest.fn().mockReturnValue({ emit: jest.fn() }) };
    handler = new SimulationFinishedHandler(repository);
    handler.setServer(mockServer as any);
  });

  it('emits simulation:finished to the correct room with final matches', () => {
    handler.handle(new SimulationFinishedEvent(id));

    expect(mockServer.to).toHaveBeenCalledWith(id);
    expect(mockServer.to(id).emit).toHaveBeenCalledWith('simulation:finished', {
      matches: [
        { home: { name: 'Germany', score: 2 }, away: { name: 'Poland', score: 1 } },
      ],
    });
  });
});
