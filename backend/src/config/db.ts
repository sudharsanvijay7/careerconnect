import mongoose from 'mongoose';
import { env } from './env';

let listenersAttached = false;

export async function connectDB(uri: string = env.MONGODB_URI): Promise<void> {
  if (!uri) throw new Error('MONGODB_URI is not set');
  mongoose.set('strictQuery', true);

  if (!listenersAttached && !env.isTest) {
    listenersAttached = true;
    mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
    mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected'));
    mongoose.connection.on('error', (e) => console.error('MongoDB error:', e.message));
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000, // fail fast with a clear error (bad URI / IP not allow-listed)
    socketTimeoutMS: 45_000,
    maxPoolSize: 10,
  });
  // Make sure unique/text indexes exist (important for duplicate-application protection)
  await mongoose.syncIndexes();
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}
