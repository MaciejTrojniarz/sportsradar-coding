import { Injectable } from '@nestjs/common';
import {SimulationState} from "../model/simulation-state";
import {Match} from "../model/match";

@Injectable()
export class RandomMatchService {
    private getRandomMatch(state: SimulationState): Match {
        const randomIndex = Math.floor(Math.random() * state.matches.length);
        return state.matches[randomIndex];
    }

    getRandomSideWithMatch(state: SimulationState): { match: Match, side: 'home' | 'away' } {
        return ({
            match: this.getRandomMatch(state),
            side: Math.random() < 0.5 ? 'home' : 'away'
        })
    }
}
