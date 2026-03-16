import {Module} from '@nestjs/common';
import {SimulationController} from './simulation.controller';
import {CqrsModule} from "@nestjs/cqrs";
import {StartSimulationHandler} from "./commands/start-simulation/start-simulation.handler";
import {FinishSimulationHandler} from "./commands/finish-simulation/finish-simulation.handler";
import {RestartSimulationHandler} from "./commands/restart-simulation/restart-simulation.handler";
import {RecordGoalHandler} from "./commands/record-goal/record-goal.handler";
import {GetSimulationStateHandler} from "./query/get-simulation-state.handler";
import {SimulationStartedHandler} from "./events/simulation-started/simulation-started.handler";
import {SimulationRepository} from "./repository/simulation-repository";
import {SchedulerRegistry} from "@nestjs/schedule";
import {GoalScoredHandler} from "./events/goal-scored/goal-scored.handler";
import {SimulationGateway} from "./simulation.gateway";
import {SimulationFinishedHandler} from "./events/simulation-finished/simulation-finished.handler";
import {RandomMatchService} from "./service/random-match-service";


const CommandHandlers = [
    StartSimulationHandler,
    FinishSimulationHandler,
    RestartSimulationHandler,
    RecordGoalHandler,
];

const QueryHandlers = [GetSimulationStateHandler];

const EventHandlers = [
    SimulationStartedHandler,
    GoalScoredHandler,
    SimulationFinishedHandler
];


@Module({
    imports: [CqrsModule],
    controllers: [SimulationController],
    providers: [
        SimulationRepository,
        SchedulerRegistry,
        SimulationGateway,
        RandomMatchService,
        ...CommandHandlers,
        ...QueryHandlers,
        ...EventHandlers,
    ],
})
export class SimulationModule {
}
