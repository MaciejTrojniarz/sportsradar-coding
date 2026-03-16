export class RecordGoalCommand {
  constructor(
    public readonly simulationId: string,
    public readonly second: number,
  ) {}
}
