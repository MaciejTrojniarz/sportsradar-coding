import {SimulationStatus} from "../model/simulation-status";
import {SimulationState} from "../model/simulation-state";
import {Match} from "../model/match";
import {Injectable, NotFoundException} from "@nestjs/common";

@Injectable()
export class SimulationRepository {
  private readonly simulations = new Map<string, SimulationState>();
  private lastStartedAt: number | null = null;

  create(id: string, name: string, matches: Match[]): SimulationState {
    const simulation: SimulationState = {
      id,
      name,
      status: SimulationStatus.RUNNING,
      matches,
      startedAt: Date.now(),
    };
    this.simulations.set(id, simulation);
    return simulation;
  }

  findById(id: string): SimulationState {
    const simulation = this.simulations.get(id);
    if (!simulation) {
      throw new NotFoundException(`Simulation ${id} not found`);
    }
    return simulation;
  }

  update(id: string, partial: Partial<SimulationState>): SimulationState {
    const simulation = this.findById(id);
    Object.assign(simulation, partial);
    return simulation;
  }

  canStart(): boolean {
    if (this.lastStartedAt === null) return true;
    return Date.now() - this.lastStartedAt >= 5000;
  }

  recordStart(): void {
    this.lastStartedAt = Date.now();
  }
}
