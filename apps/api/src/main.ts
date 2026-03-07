/**
 * ChainLaunch API — Application Bootstrap
 */
import './env';

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseTransformInterceptor } from './common/interceptors/response-transform.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  app.enableShutdownHooks();

  const configService = app.get(ConfigService);

  const apiPrefix = configService.get<string>('app.apiPrefix', 'api');
  const apiVersion = configService.get<string>('app.apiVersion', 'v1');
  const apiPrefixFull = `${apiPrefix}/${apiVersion}`;

  app.setGlobalPrefix(apiPrefixFull);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(
    new ResponseTransformInterceptor(app.get(Reflector)),
    new LoggingInterceptor(),
  );

  app.enableCors({
    origin: configService.get<string>('cors.origin', 'http://localhost:3000'),
    credentials: true,
  });

  if (configService.get<boolean>('swagger.enabled', true)) {
    const config = new DocumentBuilder()
      .setTitle('ChainLaunch API')
      .setDescription('Production-style Web3 launchpad API')
      .setVersion(apiVersion)
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup(`${apiPrefix}/docs`, app, document);
  }

  const port = configService.get<number>('port', 3001);
  await app.listen(port);

  return app;
}

bootstrap()
  .then((app) => {
    const configService = app.get(ConfigService);
    const port = configService.get<number>('port', 3001);
    const apiPrefix = configService.get<string>('app.apiPrefix', 'api');
    const apiVersion = configService.get<string>('app.apiVersion', 'v1');
    console.log(
      `ChainLaunch API running on http://localhost:${port}/${apiPrefix}/${apiVersion}`,
    );
    if (configService.get<boolean>('swagger.enabled', true)) {
      console.log(`Swagger docs: http://localhost:${port}/${apiPrefix}/docs`);
    }
  })
  .catch((err) => {
    console.error('Failed to start:', err);
    process.exit(1);
  });
