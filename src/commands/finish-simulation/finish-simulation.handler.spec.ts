import { EventBus } from '@nestjs/cqrs';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import {SimulationRepository} from "../../repository/simulation-repository";
import {FinishSimulationHandler} from "./finish-simulation.handler";
import {SimulationStatus} from "../../model/simulation-status";
import {FinishSimulationCommand} from "./finish-simulation.command";
import {SimulationFinishedEvent} from "../../events/simulation-finished.event";

describe('FinishSimulationHandler', () => {
  let handler: FinishSimulationHandler;
  let repository: jest.Mocked<SimulationRepository>;
  let eventBus: jest.Mocked<EventBus>;

  beforeEach(() => {
    repository = {
      findById: jest.fn(),
      update: jest.fn(),
    } as any;
    eventBus = { publish: jest.fn() } as any;
    handler = new FinishSimulationHandler(repository, eventBus);
  });

  let id = uuid();
  it('sets status to FINISHED and publishes SimulationFinishedEvent', async () => {
    // given
    repository.findById.mockReturnValue({
      id: id,
      status: SimulationStatus.RUNNING,
    } as any);

    // when
    await handler.execute(new FinishSimulationCommand(id));

    // then
    expect(repository.update).toHaveBeenCalledWith(id, {
      status: SimulationStatus.FINISHED,
    });
    expect(eventBus.publish).toHaveBeenCalledWith(new SimulationFinishedEvent(id));
  });

  it('throws NotFoundException when simulation does not exist', async () => {
    // given
    repository.findById.mockImplementation(() => {
      throw new NotFoundException('Simulation unknown not found');
    });

    // when/then
    await expect(
      handler.execute(new FinishSimulationCommand('unknown')),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws ConflictException when simulation is not RUNNING', async () => {
    // given
    repository.findById.mockReturnValue({
      id: id,
      status: SimulationStatus.FINISHED,
    } as any);

    // when/then
    await expect(
      handler.execute(new FinishSimulationCommand(id)),
    ).rejects.toThrow(ConflictException);
  });
});
