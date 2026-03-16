import {Test, TestingModule} from '@nestjs/testing';
import {SimulationController} from './simulation.controller';
import {CommandBus, QueryBus} from "@nestjs/cqrs";
import {SimulationResponseDto} from "./dto/simulation-response.dto";
import {SimulationStatus} from "./model/simulation-status";
import {StartSimulationCommand} from "./commands/start-simulation/start-simulation.command";
import {Match} from "./model/match";
import {GetSimulationStateQuery} from "./queries/get-simulation-state.query";
import {FinishSimulationCommand} from "./commands/finish-simulation/finish-simulation.command";
import {RestartSimulationCommand} from "./commands/restart-simulation/restart-simulation.command";

describe('Simulation controller', () => {
    let simulationController: SimulationController;
    let commandBus: jest.Mocked<CommandBus>;
    let queryBus: jest.Mocked<QueryBus>;

    beforeEach(async () => {
        const app: TestingModule = await Test.createTestingModule({
            controllers: [SimulationController],
            providers: [
                {provide: CommandBus, useValue: {execute: jest.fn()}},
                {provide: QueryBus, useValue: {execute: jest.fn()}},
            ],
        }).compile();

        simulationController = app.get<SimulationController>(SimulationController);
        commandBus = app.get(CommandBus);
        queryBus = app.get(QueryBus);
    });

    describe('POST /start', () => {
        it('should dispatch StartSimulationCommand and returns a SimulationResponse with default matches"', async () => {
            // given
            const name = 'Katar 2023';
            const matches = getMatches();
            const sim = {
                id: 'sim-1',
                name,
                status: SimulationStatus.RUNNING,
                matches
            };
            commandBus.execute.mockResolvedValue(sim);

            // when
            const result = await simulationController.start({name});

            // then
            expect(commandBus.execute).toHaveBeenCalledWith(new StartSimulationCommand(name));
            expect(result).toBeInstanceOf(SimulationResponseDto);
            expect(result.id).toBe('sim-1');
            expect(result.name).toBe(name);
            expect(result.matches).toBe(matches)
        });
    });


    describe('GET /:id', () => {
        it('dispatches GetSimulationStateQuery and returns a SimulationResponseDto', async () => {
            let name = 'Katar 2023';
            let id = 'sim-1';
            let matches = getMatches();
            let status = SimulationStatus.RUNNING;
            const sim = { id, name, status, matches};
            queryBus.execute.mockResolvedValue(sim);

            const result = await simulationController.getState(id);

            expect(queryBus.execute).toHaveBeenCalledWith(expect.any(GetSimulationStateQuery));
            expect(result).toBeInstanceOf(SimulationResponseDto);
            expect(result.id).toBe(id);
            expect(result.name).toBe(name);
            expect(result.status).toBe(status);
            expect(result.matches).toBe(matches)
        });
    });

    describe('POST /:id/finish', () => {
        it('dispatches FinishSimulationCommand', async () => {
            // given
            const id = 'sim-1';
            commandBus.execute.mockResolvedValue(undefined);

            // when
            await simulationController.finish(id);

            // then
            expect(commandBus.execute).toHaveBeenCalledWith(new FinishSimulationCommand(id));
        });
    });

    describe('POST /:id/restart', () => {
        it('dispatches RestartSimulationCommand', async () => {
            // given
            const id = 'sim-1';
            commandBus.execute.mockResolvedValue(undefined);

            // when
            await simulationController.restart(id);

            // then
            expect(commandBus.execute).toHaveBeenCalledWith(new RestartSimulationCommand(id));
        });
    });

    const getMatches: () => Match[] = () => [
        {
            id: '1',
            home: {
                name :'Germany',
                score: 0
            },
            away: {
                name: 'Poland',
                score: 0,
            }
        },
        {
            id: '2',
            home: {
                name :'Brazil',
                score: 0
            },
            away: {
                name: 'Mexico',
                score: 0,
            }
        },
        {
            id: '3',
            home: {
                name :'Argentina',
                score: 0
            },
            away: {
                name: 'Uruguay',
                score: 0,
            }
        }
    ];
});
