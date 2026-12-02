import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db';
import { env } from '../config/env';
import { User } from '../models/User';
import { Company } from '../models/Company';
import { Job } from '../models/Job';
import { Application } from '../models/Application';
import { SavedJob } from '../models/SavedJob';
import { ContactMessage } from '../models/ContactMessage';
import {
  ADMIN,
  DEMO_PASSWORD,
  applicationsData,
  buildJobDetails,
  companiesData,
  jobsData,
  recruitersData,
  savedJobsData,
  seekersData,
} from './seedData';

const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

export async function seed() {
  console.log('Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Company.deleteMany({}),
    Job.deleteMany({}),
    Application.deleteMany({}),
    SavedJob.deleteMany({}),
    ContactMessage.deleteMany({}),
  ]);

  const password = await bcrypt.hash(DEMO_PASSWORD, 12);

  await User.create({ ...ADMIN, password, role: 'admin' });

  // Recruiters + companies
  const companyByKey = new Map<string, mongoose.Types.ObjectId>();
  const recruiterByCompany = new Map<string, mongoose.Types.ObjectId>();
  const companyNames = new Map<string, string>();
  for (const r of recruitersData) {
    const c = companiesData.find((x) => x.key === r.company)!;
    const user = new User({ name: r.name, email: r.email, password, role: 'recruiter' });
    const companyFields: Record<string, unknown> = { ...c };
    delete companyFields.key;
    const company = await Company.create({ ...companyFields, owner: user._id });
    user.company = company._id;
    await user.save();
    companyByKey.set(c.key, company._id);
    recruiterByCompany.set(c.key, user._id);
    companyNames.set(c.key, c.name);
  }

  // Job seekers
  const seekerByEmail = new Map<string, mongoose.Types.ObjectId>();
  for (const s of seekersData) {
    const u = await User.create({ ...s, password, role: 'jobseeker' });
    seekerByEmail.set(s.email, u._id);
  }

  // Jobs
  const jobByTitle = new Map<
    string,
    { id: mongoose.Types.ObjectId; recruiter: mongoose.Types.ObjectId }
  >();
  for (const j of jobsData) {
    const { company, daysAgo: d, ...jobFields } = j;
    const fields: Record<string, unknown> = { ...jobFields };
    delete fields.summary;
    const created = await Job.create({
      ...fields,
      ...buildJobDetails(j, companyNames.get(company)!),
      company: companyByKey.get(company),
      postedBy: recruiterByCompany.get(company),
      currency: 'USD',
      approvalStatus: 'approved',
      isActive: true,
      deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
      createdAt: daysAgo(d),
      updatedAt: daysAgo(d),
    });
    jobByTitle.set(j.title, {
      id: created._id,
      recruiter: created.postedBy as mongoose.Types.ObjectId,
    });
  }

  // One pending listing so the admin review queue is never empty in demos
  await Job.create({
    title: 'Growth Hacker (Needs Review)',
    company: companyByKey.get('greenleaf'),
    postedBy: recruiterByCompany.get('greenleaf'),
    description:
      'Fast-paced growth role. This listing was submitted recently and is waiting for an administrator to review it before it appears publicly.',
    requirements: ['Experience running growth experiments'],
    responsibilities: ['Plan and run acquisition experiments'],
    skills: ['Marketing', 'Analytics'],
    benefits: [],
    category: 'Software Development',
    location: 'Mumbai, India',
    employmentType: 'Contract',
    experienceLevel: 'Mid',
    salaryMin: 10000,
    salaryMax: 18000,
    approvalStatus: 'pending',
    isActive: true,
  });

  // Applications
  for (const a of applicationsData) {
    const job = jobByTitle.get(a.jobTitle)!;
    await Application.create({
      job: job.id,
      applicant: seekerByEmail.get(a.seeker),
      recruiter: job.recruiter,
      coverLetter: a.cover,
      status: a.status,
      statusHistory: [
        { status: 'Applied', changedAt: daysAgo(a.daysAgo) },
        ...(a.status !== 'Applied'
          ? [{ status: a.status, changedAt: daysAgo(Math.max(a.daysAgo - 1, 0)) }]
          : []),
      ],
      createdAt: daysAgo(a.daysAgo),
    });
  }

  for (const s of savedJobsData) {
    await SavedJob.create({
      user: seekerByEmail.get(s.seeker),
      job: jobByTitle.get(s.jobTitle)!.id,
    });
  }

  await ContactMessage.create({
    name: 'Jordan Blake',
    email: 'jordan@example.com',
    subject: 'Partnership enquiry',
    message:
      'Hi team, we run a coding bootcamp and would love to discuss a graduate hiring partnership.',
  });

  console.log(
    `Seeded: 1 admin, ${recruitersData.length} recruiters, ${seekersData.length} job seekers, ${companiesData.length} companies, ${jobsData.length + 1} jobs, ${applicationsData.length} applications.`,
  );
}

/**
 * Safety checks before the destructive seed. The seed WIPES the users, companies, jobs,
 * applications, saved jobs and contact messages collections of the target database.
 *  1. The operator must type the target database name (--confirm=<db> or SEED_CONFIRM=<db>).
 *  2. In production, ALLOW_PRODUCTION_SEED=true is also required.
 *  3. If the database already holds users that are not demo accounts, the seed refuses
 *     unless --force is passed, so real data is never wiped by accident.
 */
export async function assertSafeToSeed() {
  const dbName = mongoose.connection.name;
  const host = mongoose.connection.host;
  console.log(`Seed target -> host: ${host}, database: ${dbName}`);

  const arg = process.argv.find((a) => a.startsWith('--confirm='))?.split('=')[1];
  const confirm = arg ?? process.env.SEED_CONFIRM;
  if (confirm !== dbName) {
    throw new Error(
      `Refusing to seed. This WIPES database "${dbName}". Re-run with --confirm=${dbName} ` +
        `(or set SEED_CONFIRM=${dbName}) to proceed.`,
    );
  }
  if (env.isProd && process.env.ALLOW_PRODUCTION_SEED !== 'true') {
    throw new Error(
      'Refusing to seed with NODE_ENV=production. Set ALLOW_PRODUCTION_SEED=true to override.',
    );
  }
  if (!process.argv.includes('--force')) {
    const demoEmails = new Set([
      ADMIN.email,
      ...recruitersData.map((r) => r.email),
      ...seekersData.map((s) => s.email),
    ]);
    const foreign = await User.countDocuments({ email: { $nin: [...demoEmails] } });
    if (foreign > 0) {
      throw new Error(
        `Refusing to seed: "${dbName}" contains ${foreign} non-demo user(s) (real data?). ` +
          'Use a separate database, or pass --force if you are certain.',
      );
    }
  }
}

async function main() {
  await connectDB();
  try {
    await assertSafeToSeed();
    await seed();
  } finally {
    await disconnectDB();
  }
  console.log(`\nDemo logins (password for all: ${DEMO_PASSWORD})`);
  console.log(`  Admin:      ${ADMIN.email}`);
  console.log('  Recruiter:  recruiter@careerconnect.dev');
  console.log('  Job seeker: seeker@careerconnect.dev');
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
