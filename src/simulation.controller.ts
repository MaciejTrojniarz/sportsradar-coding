import { Controller, Get } from '@nestjs/common';
import {SimulationResponseDto} from "./dto/simulation-response.dto";
import {StartSimulationDto} from "./dto/start-simulation.dto";
import {CommandBus, QueryBus} from "@nestjs/cqrs";
import {StartSimulationCommand} from "./commands/start-simulation.command";

@Controller()
export class SimulationController {
  constructor(
      private readonly commandBus: CommandBus,
      private readonly queryBus: QueryBus,
  ) {}

  @Get()
  async start(startSimulationRequest: StartSimulationDto): Promise<SimulationResponseDto> {
    const state = await this.commandBus.execute(new StartSimulationCommand(startSimulationRequest.name));
    return SimulationResponseDto.from(state);
  }
}
