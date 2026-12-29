import type { INestApplication, Type } from '@nestjs/common';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { Logger } from 'nestjs-pino';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';

export type TestApp = INestApplication<App>;

interface TestAppOptions {
  /** Extra controllers that exist only in the test. */
  controllers?: Type[];
  override?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
}

/** The real app, configured the same way as in main.ts. */
export async function createTestApp({
  controllers = [],
  override = (builder) => builder,
}: TestAppOptions = {}): Promise<TestApp> {
  const moduleRef = await override(
    Test.createTestingModule({ imports: [AppModule], controllers }),
  ).compile();
  const app = moduleRef.createNestApplication<TestApp>();
  app.useLogger(app.get(Logger));
  configureApp(app);
  await app.init();
  return app;
}
