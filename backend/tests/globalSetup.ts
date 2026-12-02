/**
 * Decides whether DB-backed tests can run.
 *  1. TEST_MONGODB_URI (any MongoDB-compatible server), else
 *  2. mongodb-memory-server (downloads a mongod binary on first use).
 * Sets DB_AVAILABLE=1/0 for the test workers. Suites are SKIPPED (never faked as passed) if 0.
 */
export default async function globalSetup() {
  if (process.env.TEST_MONGODB_URI) {
    process.env.DB_AVAILABLE = '1';
    return;
  }
  try {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const server = await MongoMemoryServer.create();
    process.env.TEST_MONGODB_URI = server.getUri();
    process.env.DB_AVAILABLE = '1';
    (globalThis as Record<string, unknown>).__MONGOD__ = server;
  } catch (err) {
    process.env.DB_AVAILABLE = '0';
    console.warn(
      `\n[tests] No test database available: ${(err as Error).message.split('\n')[0]}\n` +
        '[tests] DB-backed integration tests will be SKIPPED. Set TEST_MONGODB_URI to run them.\n',
    );
  }
}
