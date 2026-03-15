import {SimulationStatus} from "./simulation-status";
import {Match} from "./match";

export interface SimulationState {
    id: string;
    name: string;
    status: SimulationStatus;
    matches: Match[];
    startedAt: number;
}
