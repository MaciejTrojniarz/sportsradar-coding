import {SimulationStatus} from "../model/simulation-status";
import {SimulationState} from "../model/simulation-state";
import {Match} from "../model/match";

export class SimulationResponseDto {
  id: string;
  name: string;
  status: SimulationStatus;
  matches: Match[];

  static from(state: SimulationState) {
    const dto = new SimulationResponseDto();
    dto.id = state.id;
    dto.name = state.name;
    dto.status = state.status;
    dto.matches = state.matches;
    return dto;
  }
}
