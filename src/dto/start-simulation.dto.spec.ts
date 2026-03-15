import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { StartSimulationDto } from './start-simulation.dto';

async function validateDto(plain: object) {
  return validate(plainToInstance(StartSimulationDto, plain));
}

describe('StartSimulationDto', () => {
  describe('name', () => {
    it('passes with a valid alphanumeric name', async () => {
      const errors = await validateDto({ name: 'Katar 2023' });
      expect(errors).toHaveLength(0);
    });

    it('fails when name is too short (< 8 chars)', async () => {
      const errors = await validateDto({ name: 'Short' });
      expect(errors.length).toBeGreaterThan(0);
    });

    it('fails when name is too long (> 30 chars)', async () => {
      const errors = await validateDto({ name: 'A'.repeat(31) });
      expect(errors.length).toBeGreaterThan(0);
    });

    it('fails when name contains special characters', async () => {
      const errors = await validateDto({ name: 'Invalid!@#Name' });
      expect(errors.length).toBeGreaterThan(0);
    });

    it('fails when name is missing', async () => {
      const errors = await validateDto({});
      expect(errors.length).toBeGreaterThan(0);
    });
  });
});
