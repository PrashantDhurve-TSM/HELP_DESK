import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import compression from 'compression';
import helmet from 'helmet';
import hpp from 'hpp';
import cookieParser from 'cookie-parser';
import express from 'express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { sanitizeMongoInput } from './common/middleware/sanitizeMongoInput.js';
import { apiRequestLogger } from './common/middleware/apiRequestLogger.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const config = app.get(ConfigService);
  app.setGlobalPrefix('api/v1');
  app.use(helmet());
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(hpp());
  app.use(sanitizeMongoInput);
  app.use(cookieParser());
  app.use(apiRequestLogger);
  app.enableCors({
    origin: config.getOrThrow<string>('CORS_ORIGIN').split(',').map((origin) => origin.trim()),
    credentials: true,
  });

  if (config.get('NODE_ENV') !== 'production') {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('StackMentalist Helpdesk API').setVersion('1').build(),
    );
    SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: 'docs-json' });
  }

  app.enableShutdownHooks();
  await app.listen(config.getOrThrow<number>('PORT'));
}

void bootstrap();
