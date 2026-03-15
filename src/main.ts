import { NestFactory } from '@nestjs/core';
import { SimulationModule } from './simulation-module';

async function bootstrap() {
  const app = await NestFactory.create(SimulationModule);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
