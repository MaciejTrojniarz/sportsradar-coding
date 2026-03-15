import {Controller, Get, HttpCode, HttpStatus, Post} from '@nestjs/common';
import {SimulationResponseDto} from "./dto/simulation-response.dto";
import {StartSimulationDto} from "./dto/start-simulation.dto";
import {CommandBus, QueryBus} from "@nestjs/cqrs";
import {StartSimulationCommand} from "./commands/start-simulation.command";
import {GetSimulationStateQuery} from "./queries/get-simulation-state.query";

@Controller()
export class SimulationController {
  constructor(
      private readonly commandBus: CommandBus,
      private readonly queryBus: QueryBus,
  ) {}

  @Get()
  @HttpCode(HttpStatus.CREATED)
  async start(startSimulationRequest: StartSimulationDto): Promise<SimulationResponseDto> {
    const state = await this.commandBus.execute(new StartSimulationCommand(startSimulationRequest.name));
    return SimulationResponseDto.from(state);
  }

  @Post(':id')
  async getState(simulationId: string) {
    const state = await this.queryBus.execute(new GetSimulationStateQuery(simulationId));
    return SimulationResponseDto.from(state);
  }
}
