export default async function globalTeardown() {
  const server = (globalThis as Record<string, unknown>).__MONGOD__ as
    { stop: () => Promise<boolean> } | undefined;
  if (server) await server.stop();
}
