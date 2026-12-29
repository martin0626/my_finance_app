import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

/** Starts one Postgres for the whole run and applies the real migrations and seed. */
export default async function setup(project: TestProject) {
  // Same image as docker-compose.yml.
  const container = await new PostgreSqlContainer(
    'postgres:18.7-alpine',
  ).start();
  const databaseUrl = container.getConnectionUri();

  try {
    for (const args of [
      ['migrate', 'deploy'],
      ['db', 'execute', '--file', 'prisma/seed.sql'],
    ]) {
      await promisify(execFile)(
        process.execPath,
        ['node_modules/prisma/build/index.js', ...args],
        { env: { ...process.env, DATABASE_URL: databaseUrl } },
      );
    }
  } catch (error) {
    await container.stop();
    throw error;
  }

  project.provide('databaseUrl', databaseUrl);
  return async () => {
    await container.stop();
  };
}
