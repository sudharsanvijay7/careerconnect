import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { User } from '../src/models/User';

export async function connectTestDb(): Promise<void> {
  await mongoose.connect(process.env.TEST_MONGODB_URI as string, {
    dbName: `careerconnect_test_${process.pid}`,
  });
  await mongoose.connection.dropDatabase();
  await mongoose.syncIndexes();
}

export async function disconnectTestDb() {
  if (mongoose.connection.readyState) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}

export const PASSWORD = 'Passw0rdTest';

export async function createAdmin(email = 'admin@test.dev') {
  return User.create({
    name: 'Test Admin',
    email,
    password: await bcrypt.hash(PASSWORD, 4),
    role: 'admin',
  });
}

export const pdfBuffer = () =>
  Buffer.concat([
    Buffer.from('%PDF-1.4\n'),
    Buffer.from('1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'),
  ]);

export async function registerAndLogin(
  app: Parameters<typeof request>[0],
  body: Record<string, unknown>,
): Promise<{ token: string; id: string; cookie: string[] }> {
  const res = await request(app).post('/api/auth/register').send(body);
  if (res.status !== 201)
    throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return {
    token: res.body.token,
    id: res.body.user.id,
    cookie: res.headers['set-cookie'] as unknown as string[],
  };
}

export const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });

export const validJob = (over: Record<string, unknown> = {}) => ({
  title: 'Senior React Developer',
  description: 'Build and maintain a large React application with a talented team.',
  responsibilities: ['Build UI', 'Review code'],
  requirements: ['3+ years React'],
  skills: ['React', 'TypeScript'],
  benefits: ['Remote'],
  category: 'Frontend Development',
  location: 'Chennai, India',
  employmentType: 'Full-time',
  experienceLevel: 'Senior',
  salaryMin: 50000,
  salaryMax: 80000,
  currency: 'USD',
  deadline: new Date(Date.now() + 30 * 86400000).toISOString(),
  ...over,
});
