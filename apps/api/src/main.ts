import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const corsOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
    : ['http://localhost:3000'];

  app.enableCors({
    origin: corsOrigins,
    credentials: false,
  });
  app.enableShutdownHooks();

  if (process.env.NODE_ENV === 'test') {
    await app.listen(3002, '127.0.0.1');
  } else {
    await app.listen(process.env.PORT ?? 3001);
  }
}
void bootstrap();
