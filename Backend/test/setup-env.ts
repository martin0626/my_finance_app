import { inject } from 'vitest';

// Runs before each test file is imported, so before the app reads its config.
process.env.DATABASE_URL = inject('databaseUrl');
