import { NotFoundException } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import { GetSimulationStateHandler } from './get-simulation-state.handler';
import {SimulationRepository} from "../repository/simulation-repository";
import {SimulationStatus} from "../model/simulation-status";
import {GetSimulationStateQuery} from "./get-simulation-state.query";

describe('GetSimulationStateHandler', () => {
  let handler: GetSimulationStateHandler;
  let repository: jest.Mocked<SimulationRepository>;

  beforeEach(() => {
    repository = { findById: jest.fn() } as any;
    handler = new GetSimulationStateHandler(repository);
  });

  it('returns the simulation state for a known id', async () => {
    // given
    const id = uuid();
    const sim = { id: id, status: SimulationStatus.RUNNING } as any;
    repository.findById.mockReturnValue(sim);

    // when
    const result = await handler.execute(new GetSimulationStateQuery(id));

    // then
    expect(result).toBe(sim);
  });

  it('throws NotFoundException for an unknown id', async () => {
    // given
    repository.findById.mockImplementation(() => {
      throw new NotFoundException('not found');
    });

    // when/then
    await expect(
      handler.execute(new GetSimulationStateQuery(uuid())),
    ).rejects.toThrow(NotFoundException);
  });
});
