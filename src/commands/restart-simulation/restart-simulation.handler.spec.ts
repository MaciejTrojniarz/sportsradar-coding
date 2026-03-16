import {EventBus} from '@nestjs/cqrs';
import {BadRequestException, NotFoundException} from '@nestjs/common';
import {v4 as uuid} from "uuid";

import {RestartSimulationHandler} from './restart-simulation.handler';
import {SimulationStartedEvent} from '../../events/simulation-started/simulation-started.event';
import {SimulationRepository} from "src/repository/simulation-repository";
import {SimulationStatus} from "../../model/simulation-status";
import {RestartSimulationCommand} from "./restart-simulation.command";

describe('RestartSimulationHandler', () => {
    let handler: RestartSimulationHandler;
    let repository: jest.Mocked<SimulationRepository>;
    let eventBus: jest.Mocked<EventBus>;

    beforeEach(() => {
        repository = {
            findById: jest.fn(),
            update: jest.fn(),
        } as any;
        eventBus = {publish: jest.fn()} as any;
        handler = new RestartSimulationHandler(repository, eventBus);
    });

    it('resets scores on the same simulation and publishes SimulationStartedEvent with existing id', async () => {
        // given
        const matchId = uuid();
        const matches = [
            {id: matchId, home: {name: 'Germany', score: 3}, away: {name: 'Poland', score: 1}},
        ];
        const simulationId = uuid();
        repository.findById.mockReturnValue({
            id: simulationId,
            name: 'Katar 2023',
            status: SimulationStatus.FINISHED,
            matches,
        } as any);

        // when
        await handler.execute(new RestartSimulationCommand(simulationId));

        // then
        expect(repository.update).toHaveBeenCalledWith(simulationId, {
            status: SimulationStatus.RUNNING,
            startedAt: expect.any(Number),
            matches: [
                {id: matchId, home: {name: 'Germany', score: 0}, away: {name: 'Poland', score: 0}},
            ],
        });
        expect(eventBus.publish).toHaveBeenCalledWith(new SimulationStartedEvent(simulationId));
    });

    it('does not create a new simulation — same id is reused', async () => {
        // given
        const simulationId = uuid();
        const matchId = uuid();

        repository.findById.mockReturnValue({
            id: simulationId,
            name: 'Katar 2023',
            status: SimulationStatus.FINISHED,
            matches: [{id: matchId, home: {name: 'Germany', score: 1}, away: {name: 'Poland', score: 0}}],
        } as any);

        // when
        await handler.execute(new RestartSimulationCommand(simulationId));

        // then
        const published = eventBus.publish.mock.calls[0][0] as SimulationStartedEvent;
        expect(published.simulationId).toBe(simulationId);
    });

    it('throws NotFoundException when simulation does not exist', async () => {
        // given
        repository.findById.mockImplementation(() => {
            throw new NotFoundException('not found');
        });

        // when/then
        await expect(
            handler.execute(new RestartSimulationCommand('unknown')),
        ).rejects.toThrow(NotFoundException);
    });

    it('throws ConflictException when simulation is not FINISHED', async () => {
        // given
        const simulationId = uuid();
        repository.findById.mockReturnValue({
            id: simulationId,
            status: SimulationStatus.RUNNING,
        } as any);

        // when/then
        await expect(
            handler.execute(new RestartSimulationCommand(simulationId)),
        ).rejects.toThrow(BadRequestException);
    });
});
