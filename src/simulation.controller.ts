import {Body, Controller, Get, HttpCode, HttpStatus, Param, Post} from '@nestjs/common';
import {SimulationResponseDto} from "./dto/simulation-response.dto";
import {StartSimulationDto} from "./dto/start-simulation.dto";
import {CommandBus, QueryBus} from "@nestjs/cqrs";
import {StartSimulationCommand} from "./commands/start-simulation/start-simulation.command";
import {GetSimulationStateQuery} from "./query/get-simulation-state.query";
import {FinishSimulationCommand} from "./commands/finish-simulation/finish-simulation.command";
import {RestartSimulationCommand} from "./commands/restart-simulation/restart-simulation.command";

@Controller()
export class SimulationController {
  constructor(
      private readonly commandBus: CommandBus,
      private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async start(@Body() startSimulationRequest: StartSimulationDto): Promise<SimulationResponseDto> {
    const state = await this.commandBus.execute(new StartSimulationCommand(startSimulationRequest.name));
    return SimulationResponseDto.from(state);
  }

  @Get(':simulationId')
  async getState(@Param('simulationId') simulationId: string): Promise<SimulationResponseDto> {
    const state = await this.queryBus.execute(new GetSimulationStateQuery(simulationId));
    return SimulationResponseDto.from(state);
  }

  @Post(':simulationId/finish')
  @HttpCode(HttpStatus.NO_CONTENT)
  finish(@Param('simulationId') simulationId: string): Promise<void> {
    return this.commandBus.execute(new FinishSimulationCommand(simulationId));
  }

  @Post(':simulationId/restart')
  @HttpCode(HttpStatus.NO_CONTENT)
  restart(@Param('simulationId') simulationId: string): Promise<void> {
    return this.commandBus.execute(new RestartSimulationCommand(simulationId));
  }
}
