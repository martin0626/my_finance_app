import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { TIMEZONE_HEADER } from './common/today.js';
import type { Env } from './config/env.schema.js';

/** Everything that isn't a provider. Called by main.ts and by the e2e tests. */
export function configureApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: config.get('FRONTEND_URL', { infer: true }),
    credentials: true,
  });
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });

  if (config.get('NODE_ENV', { infer: true }) !== 'production') {
    const document = new DocumentBuilder()
      .setTitle('Finance App API')
      .setVersion('1')
      .addGlobalParameters({
        name: TIMEZONE_HEADER,
        in: 'header',
        required: false,
        description: "The user's IANA time zone, which decides what today is",
        schema: { type: 'string', example: 'Europe/Sofia' },
      })
      .build();
    SwaggerModule.setup('api/docs', app, () =>
      SwaggerModule.createDocument(app, document),
    );
  }
}
