import {CommandBus} from '@nestjs/cqrs';
import {SchedulerRegistry} from '@nestjs/schedule';
import {v4 as uuid} from 'uuid';

import {SimulationStartedHandler} from './simulation-started.handler';
import {SimulationStartedEvent} from "./simulation-started.event";
import {RecordGoalCommand} from "../../commands/record-goal/record-goal.command";
import {FinishSimulationCommand} from "../../commands/finish-simulation/finish-simulation.command";

describe('SimulationStartedHandler', () => {
    let handler: SimulationStartedHandler;
    let commandBus: jest.Mocked<CommandBus>;
    let schedulerRegistry: jest.Mocked<SchedulerRegistry>;

    beforeEach(() => {
        jest.useFakeTimers();
        commandBus = {execute: jest.fn()} as any;
        schedulerRegistry = {
            addInterval: jest.fn(),
            addTimeout: jest.fn(),
            deleteInterval: jest.fn(),
        } as any;
        handler = new SimulationStartedHandler(commandBus, schedulerRegistry);
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('dispatches RecordGoalCommand every second for 9 seconds', () => {
        // given/when
        const simulationId = uuid();
        handler.handle(new SimulationStartedEvent(simulationId));
        jest.advanceTimersByTime(9000);

        //then
        const recordGoalCalls = commandBus.execute.mock.calls.filter(
            ([cmd]) => cmd instanceof RecordGoalCommand,
        );
        expect(recordGoalCalls).toHaveLength(9);
    });

    it('passes correct simulationId and incrementing second to RecordGoalCommand', () => {
        // given/when
        const simulationId = uuid();
        handler.handle(new SimulationStartedEvent(simulationId));
        jest.advanceTimersByTime(3000);

        // then
        const calls = commandBus.execute.mock.calls.filter(
            ([cmd]) => cmd instanceof RecordGoalCommand,
        );
        expect(calls[0][0]).toMatchObject({simulationId: simulationId, second: 1});
        expect(calls[1][0]).toMatchObject({simulationId: simulationId, second: 2});
        expect(calls[2][0]).toMatchObject({simulationId: simulationId, second: 3});
    });

    it('dispatches FinishSimulationCommand after 9 seconds', () => {
        // given/when
        const simulationId = uuid();
        handler.handle(new SimulationStartedEvent(simulationId));
        jest.advanceTimersByTime(9000);

        // then
        const finishCalls = commandBus.execute.mock.calls.filter(
            ([cmd]) => cmd instanceof FinishSimulationCommand,
        );
        expect(finishCalls).toHaveLength(1);
        expect(finishCalls[0][0]).toMatchObject({simulationId: simulationId});
    });

    it('registers named interval and timeout in SchedulerRegistry', () => {
        // given/when
        const simulationId = uuid();
        handler.handle(new SimulationStartedEvent(simulationId));

        // then
        expect(schedulerRegistry.addInterval).toHaveBeenCalledWith(
            `goal-interval-${simulationId}`,
            expect.any(Object),
        );
        expect(schedulerRegistry.addTimeout).toHaveBeenCalledWith(
            `finish-timeout-${simulationId}`,
            expect.any(Object),
        );
    });
});
