import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import {GetSimulationStateQuery} from "./get-simulation-state.query";
import {SimulationRepository} from "../repository/simulation-repository";
import {SimulationState} from "../model/simulation-state";

@QueryHandler(GetSimulationStateQuery)
export class GetSimulationStateHandler implements IQueryHandler<GetSimulationStateQuery> {
  constructor(private readonly repository: SimulationRepository) {}

  async execute(query: GetSimulationStateQuery): Promise<SimulationState> {
    return this.repository.findById(query.simulationId);
  }
}
