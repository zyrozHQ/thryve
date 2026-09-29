/**
 * Connection string for a spec's own database on the shared in-memory
 * server started in `global-setup.ts`. Each spec passes a unique `dbName`
 * so specs running in parallel never see each other's data.
 */
export function e2eMongoUri(dbName: string): string {
  const base = process.env.E2E_MONGO_BASE_URI;
  if (!base) {
    throw new Error('E2E_MONGO_BASE_URI is not set — run e2e specs through jest-e2e.config.cts (its globalSetup starts MongoDB).');
  }
  return `${base.replace(/\/?$/, '/')}${dbName}`;
}
