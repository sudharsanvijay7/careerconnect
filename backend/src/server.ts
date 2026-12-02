import app from './app';
import { connectDB, disconnectDB } from './config/db';
import { env } from './config/env';

async function start() {
  try {
    await connectDB();
    console.log('MongoDB connected');
  } catch (err) {
    console.error(
      'Failed to connect to MongoDB:',
      (err as Error).message,
      '\nCheck MONGODB_URI (user/password, URL-encoded special characters, database name) and that ' +
        'Atlas Network Access allows this server (0.0.0.0/0 for Render free tier).',
    );
    process.exit(1);
  }

  if (!env.cloudinaryConfigured) {
    console.warn('Cloudinary is not configured: uploads use local disk (development only).');
  }
  process.on('unhandledRejection', (reason) => console.error('Unhandled rejection:', reason));

  const server = app.listen(env.PORT, () => {
    console.log(`CareerConnect API listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = () =>
    server.close(() => {
      void disconnectDB().finally(() => process.exit(0));
    });
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

void start();
