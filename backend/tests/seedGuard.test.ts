/** Seed safety guard: the destructive seed must never wipe a database by accident. Needs a DB. */
import mongoose from 'mongoose';
import { assertSafeToSeed } from '../src/scripts/seed';
import { env } from '../src/config/env';

const DB = process.env.DB_AVAILABLE === '1';
const maybe = DB ? describe : describe.skip;
const BASE_ENV = { ...process.env };

maybe('seed safety guard', () => {
  const name = () => mongoose.connection.name;
  beforeAll(async () => {
    await mongoose.connect(process.env.TEST_MONGODB_URI as string, {
      dbName: `careerconnect_test_seedguard_${process.pid}`,
    });
    await mongoose.connection.dropDatabase();
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  afterEach(() => {
    delete process.env.SEED_CONFIRM;
    process.env.NODE_ENV = BASE_ENV.NODE_ENV;
  });

  it('refuses without typing the database name', async () => {
    await expect(assertSafeToSeed()).rejects.toThrow(/Refusing to seed.*--confirm=/s);
  });
  it('refuses with the wrong database name', async () => {
    process.env.SEED_CONFIRM = 'something_else';
    await expect(assertSafeToSeed()).rejects.toThrow(/Refusing to seed/);
  });
  it('allows an empty database with the right confirmation', async () => {
    process.env.SEED_CONFIRM = name();
    await expect(assertSafeToSeed()).resolves.toBeUndefined();
  });
  it('allows a database that only holds demo accounts', async () => {
    process.env.SEED_CONFIRM = name();
    await mongoose.connection.collection('users').insertOne({ email: 'admin@careerconnect.dev' });
    await expect(assertSafeToSeed()).resolves.toBeUndefined();
  });
  it('refuses when real (non-demo) users exist, even with confirmation', async () => {
    process.env.SEED_CONFIRM = name();
    await mongoose.connection.collection('users').insertOne({ email: 'real.person@gmail.com' });
    await expect(assertSafeToSeed()).rejects.toThrow(/non-demo user/);
    await mongoose.connection.collection('users').deleteMany({});
  });
  it('refuses with NODE_ENV=production unless ALLOW_PRODUCTION_SEED=true', async () => {
    process.env.SEED_CONFIRM = name();
    const original = env.isProd;
    env.isProd = true; // env.ts validates the real NODE_ENV at import; flip the derived flag only
    try {
      await expect(assertSafeToSeed()).rejects.toThrow(/ALLOW_PRODUCTION_SEED/);
    } finally {
      env.isProd = original;
    }
  });
});
