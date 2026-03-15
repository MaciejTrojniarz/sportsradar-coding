import { Module } from '@nestjs/common';
import { SimulationController } from './simulation.controller';
import {CqrsModule} from "@nestjs/cqrs";

@Module({
  imports: [CqrsModule],
  controllers: [SimulationController],
  providers: [],
})
export class SimulationModule {}
