import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { StorageService } from './infrastructure/storage/storage.service';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);
  const storageService = app.get(StorageService);

  const apiPrefix = configService.get<string>('API_PREFIX') || 'api/v1';
  const corsOrigins = configService.get<string>('CORS_ORIGIN');
  const uploadPrefix = configService.get<string>('STORAGE_PUBLIC_PREFIX') || '/uploads';

  app.useStaticAssets(storageService.getUploadBaseDir(), {
    prefix: uploadPrefix.replace(/\/+$/, ''),
    index: false,
  });

  app.setGlobalPrefix(apiPrefix);
  app.enableCors({
    origin: corsOrigins ? corsOrigins.split(',').map((origin) => origin.trim()) : false,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();

  const port = Number(configService.get<string>('PORT') || 3000);
  await app.listen(port);
}

void bootstrap();
