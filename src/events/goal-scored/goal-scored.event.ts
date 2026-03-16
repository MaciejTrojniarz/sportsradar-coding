export class GoalScoredEvent {
  constructor(
    public readonly simulationId: string,
    public readonly scoringTeam: 'home' | 'away',
    public readonly matchId: string,
    public readonly second: number,
  ) {}
}
