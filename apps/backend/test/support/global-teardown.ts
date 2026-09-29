import { MongoMemoryServer } from 'mongodb-memory-server';

export default async function globalTeardown(): Promise<void> {
  await (globalThis as { __E2E_MONGOD__?: MongoMemoryServer }).__E2E_MONGOD__?.stop();
}
