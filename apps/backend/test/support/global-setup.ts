import { MongoMemoryServer } from 'mongodb-memory-server';

/**
 * One in-memory MongoDB for the whole e2e run. Starting a separate server
 * in every spec's `beforeAll` meant 8 `mongod` processes booting at once
 * across Jest's parallel workers; on a cold start that regularly blew the
 * 5 s hook timeout and failed whole suites. Specs stay isolated by each
 * using its own database on this server (see `e2eMongoUri`).
 *
 * Env vars set here are inherited by the test workers Jest spawns after it.
 */
export default async function globalSetup(): Promise<void> {
  const mongod = await MongoMemoryServer.create();
  (globalThis as { __E2E_MONGOD__?: MongoMemoryServer }).__E2E_MONGOD__ = mongod;
  process.env.E2E_MONGO_BASE_URI = mongod.getUri();
  // Nx loads apps/backend/.env into this process before the task starts, so
  // a developer's local API_KEY would switch on ApiKeyGuard for every spec.
  // Specs run unauthenticated by default; api-key.e2e-spec.ts sets its own.
  delete process.env.API_KEY;
}
