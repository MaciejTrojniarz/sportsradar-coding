import {SimulationRepository} from "./simulation-repository";
import {SimulationStatus} from "../model/simulation-status";

describe('SimulationRepository', () => {
  let repo: SimulationRepository;

  beforeEach(() => {
    repo = new SimulationRepository();
  });

  describe('create', () => {
    it('stores a new simulation and returns it', () => {
      const sim = repo.create('sim-1', 'Katar 2023', []);
      expect(sim.id).toBe('sim-1');
      expect(sim.name).toBe('Katar 2023');
      expect(sim.status).toBe(SimulationStatus.RUNNING);
      expect(sim.matches).toEqual([]);
      expect(sim.startedAt).toBeCloseTo(Date.now(), -2);
    });
  });

  describe('findById', () => {
    it('returns the simulation when it exists', () => {
      repo.create('sim-1', 'Katar 2023', []);
      const sim = repo.findById('sim-1');
      expect(sim.id).toBe('sim-1');
    });

    it('throws NotFoundException when id does not exist', () => {
      expect(() => repo.findById('unknown')).toThrow('Simulation unknown not found');
    });
  });

  describe('update', () => {
    it('merges partial fields into the existing simulation', () => {
      repo.create('sim-1', 'Katar 2023', []);
      repo.update('sim-1', { status: SimulationStatus.FINISHED });
      expect(repo.findById('sim-1').status).toBe(SimulationStatus.FINISHED);
    });
  });

  describe('rate limiting', () => {
    it('canStart returns true when no simulation has been started', () => {
      expect(repo.canStart()).toBe(true);
    });

    it('canStart returns false within 5 seconds of the last start', () => {
      repo.recordStart();
      expect(repo.canStart()).toBe(false);
    });

    it('canStart returns true after 5 seconds have elapsed', () => {
      jest.useFakeTimers();
      repo.recordStart();
      jest.advanceTimersByTime(5001);
      expect(repo.canStart()).toBe(true);
      jest.useRealTimers();
    });
  });
});
