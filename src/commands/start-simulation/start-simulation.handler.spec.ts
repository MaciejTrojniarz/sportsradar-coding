import { EventBus } from '@nestjs/cqrs';
import { HttpStatus } from '@nestjs/common';

import { StartSimulationHandler } from './start-simulation.handler';
import { SimulationStartedEvent } from '../../events/simulation-started/simulation-started.event';
import {SimulationRepository} from "../../repository/simulation-repository";
import {SimulationStatus} from "../../model/simulation-status";
import {StartSimulationCommand} from "./start-simulation.command";

const matches = [
  { id: expect.any(String), home: { name: 'Germany', score: 0 }, away: { name: 'Poland', score: 0 } },
  { id: expect.any(String), home: { name: 'Brazil', score: 0 }, away: { name: 'Mexico', score: 0 } },
  { id: expect.any(String), home: { name: 'Argentina', score: 0 }, away: { name: 'Uruguay', score: 0 } },
];

describe('StartSimulationHandler', () => {
  let handler: StartSimulationHandler;
  let repository: jest.Mocked<SimulationRepository>;
  let eventBus: jest.Mocked<EventBus>;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      canStart: jest.fn().mockReturnValue(true),
      recordStart: jest.fn(),
    } as any;

    eventBus = { publish: jest.fn() } as any;
    handler = new StartSimulationHandler(repository, eventBus);
  });

  it('creates a simulation with default matches', async () => {
    // given
    let name = 'Katar 2023';
    let startedAt = jest.now();
    repository.create.mockImplementation( (id, name, matches) => ({ id, name, status: SimulationStatus.RUNNING, matches, startedAt }));


    // when
    await handler.execute(new StartSimulationCommand(name));

    // then
    expect(repository.create).toHaveBeenCalledWith(
      expect.any(String),
      name,
      matches,
    );
  });

  it('records the start timestamp and publishes SimulationStartedEvent', async () => {
    // given
    let name = 'Katar 2023';
    let startedAt = jest.now();
    repository.create.mockImplementation( (id, name, matches) => ({ id, name, status: SimulationStatus.RUNNING, matches, startedAt }));


    // when
    await handler.execute(new StartSimulationCommand(name));

    // then
    expect(repository.recordStart).toHaveBeenCalled();
    expect(eventBus.publish).toHaveBeenCalledWith(new SimulationStartedEvent(expect.any(String)));
  });

  it('returns the created simulation state', async () => {
    //given
    const sim = { id: 'uuid-1', status: SimulationStatus.RUNNING } as any;
    repository.create.mockReturnValue(sim);

    // when
    const result = await handler.execute(new StartSimulationCommand('Katar 2023'));

    // then
    expect(result).toBe(sim);
  });

  it('throws 429 HttpException when global rate limit is active', async () => {
    //given
    repository.canStart.mockReturnValue(false);

    // when/then
    await expect(
      handler.execute(new StartSimulationCommand('Katar 2023')),
    ).rejects.toMatchObject({ status: HttpStatus.TOO_MANY_REQUESTS });
  });
});
