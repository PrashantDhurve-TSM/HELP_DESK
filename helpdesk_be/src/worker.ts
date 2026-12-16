import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module.js';

async function runWorker(): Promise<void> {
  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks();
}

void runWorker();
