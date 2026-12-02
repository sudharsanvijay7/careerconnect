import type { ApplicationStatus, EmploymentType, ExperienceLevel, JobCategory } from '../types';

export const DEMO_PASSWORD = 'Password123!';

export const companiesData = [
  {
    key: 'nimbus',
    name: 'Nimbus Cloud Systems',
    industry: 'Cloud Infrastructure',
    location: 'Bengaluru, India',
    size: '201-500 employees',
    website: 'https://nimbus-cloud.example.com',
    description:
      'Nimbus Cloud Systems helps enterprises migrate and operate mission-critical workloads on the cloud. Our platform engineers work on multi-region Kubernetes, observability and developer tooling used by hundreds of teams.',
  },
  {
    key: 'pixelforge',
    name: 'PixelForge Studio',
    industry: 'Design & Product',
    location: 'Remote (Worldwide)',
    size: '51-200 employees',
    website: 'https://pixelforge.example.com',
    description:
      'PixelForge is a distributed product design studio building thoughtful web and mobile experiences for startups and scale-ups across fintech, health and education.',
  },
  {
    key: 'datawave',
    name: 'DataWave Analytics',
    industry: 'Data & AI',
    location: 'Hyderabad, India',
    size: '201-500 employees',
    website: 'https://datawave.example.com',
    description:
      'DataWave builds machine learning products that turn operational data into decisions for retailers and logistics providers. We value rigorous experimentation and pragmatic engineering.',
  },
  {
    key: 'securenet',
    name: 'SecureNet Labs',
    industry: 'Cybersecurity',
    location: 'Pune, India',
    size: '51-200 employees',
    website: 'https://securenet.example.com',
    description:
      'SecureNet Labs protects financial institutions with threat detection, penetration testing and managed security operations delivered by a team of practitioners.',
  },
  {
    key: 'finstack',
    name: 'FinStack Technologies',
    industry: 'Financial Technology',
    location: 'Chennai, India',
    size: '501-1000 employees',
    website: 'https://finstack.example.com',
    description:
      'FinStack powers payments, lending and wealth APIs for banks and neobanks. Our engineering teams ship reliable, well-tested services that process millions of transactions every day.',
  },
  {
    key: 'greenleaf',
    name: 'GreenLeaf Software',
    industry: 'Software & SaaS',
    location: 'Mumbai, India',
    size: '11-50 employees',
    website: 'https://greenleaf.example.com',
    description:
      'GreenLeaf is a small, product-focused SaaS company building sustainability reporting tools for manufacturers. We believe in small teams, clear ownership and calm workdays.',
  },
];

export const recruitersData = [
  { name: 'Ananya Rao', email: 'recruiter@careerconnect.dev', company: 'nimbus' },
  { name: 'Marcus Lee', email: 'marcus@pixelforge.example.com', company: 'pixelforge' },
  { name: 'Priya Nair', email: 'priya@datawave.example.com', company: 'datawave' },
  { name: 'Rohan Mehta', email: 'rohan@securenet.example.com', company: 'securenet' },
  { name: 'Sara Thomas', email: 'sara@finstack.example.com', company: 'finstack' },
  { name: 'Vikram Shah', email: 'vikram@greenleaf.example.com', company: 'greenleaf' },
];

export const seekersData = [
  {
    name: 'Arjun Kumar',
    email: 'seeker@careerconnect.dev',
    phone: '+91 98765 43210',
    location: 'Chennai, India',
    headline: 'Full-stack developer · React & Node.js',
    summary:
      'Full-stack developer with 3 years of experience building React and Node.js applications. Comfortable across the stack, from MongoDB schema design to polished responsive interfaces.',
    skills: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'Tailwind CSS'],
    education: [
      {
        institution: 'Anna University',
        degree: 'B.E.',
        field: 'Computer Science',
        startYear: 2018,
        endYear: 2022,
      },
    ],
    experience: [
      {
        company: 'BrightApps',
        title: 'Software Engineer',
        location: 'Chennai',
        startDate: '2022-07',
        endDate: '',
        current: true,
        description: 'Built customer-facing dashboards and REST APIs for logistics clients.',
      },
    ],
  },
  {
    name: 'Meera Iyer',
    email: 'meera@example.com',
    phone: '+91 91234 56780',
    location: 'Bengaluru, India',
    headline: 'Data scientist · NLP and forecasting',
    summary:
      'Data scientist focused on NLP and demand forecasting with a track record of shipping models to production.',
    skills: ['Python', 'PyTorch', 'SQL', 'Machine Learning', 'NLP'],
    education: [
      {
        institution: 'IIT Madras',
        degree: 'M.Tech',
        field: 'Data Science',
        startYear: 2019,
        endYear: 2021,
      },
    ],
    experience: [
      {
        company: 'RetailIQ',
        title: 'Data Scientist',
        location: 'Bengaluru',
        startDate: '2021-08',
        endDate: '',
        current: true,
        description: 'Built demand forecasting models that cut stock-outs by 18%.',
      },
    ],
  },
  {
    name: 'Daniel Okafor',
    email: 'daniel@example.com',
    phone: '+1 415 555 0134',
    location: 'Remote',
    headline: 'UI/UX designer · design systems',
    summary:
      'Product designer with 5 years of experience creating design systems and accessible interfaces.',
    skills: ['Figma', 'Design Systems', 'User Research', 'Prototyping', 'Accessibility'],
    education: [
      {
        institution: 'University of Lagos',
        degree: 'B.Sc.',
        field: 'Industrial Design',
        startYear: 2013,
        endYear: 2017,
      },
    ],
    experience: [],
  },
  {
    name: 'Kavya Reddy',
    email: 'kavya@example.com',
    phone: '',
    location: 'Hyderabad, India',
    headline: 'Cloud engineer · AWS & Kubernetes',
    summary:
      'Cloud engineer with hands-on experience running production Kubernetes clusters and CI/CD pipelines.',
    skills: ['AWS', 'Kubernetes', 'Terraform', 'Docker', 'Linux'],
    education: [],
    experience: [],
  },
  {
    name: 'Tom Becker',
    email: 'tom@example.com',
    phone: '',
    location: 'Pune, India',
    headline: '',
    summary: '',
    skills: ['Python', 'Networking'],
    education: [],
    experience: [],
  },
];

export const ADMIN = { name: 'CareerConnect Admin', email: 'admin@careerconnect.dev' };

interface JobSeed {
  title: string;
  company: string;
  category: JobCategory;
  location: string;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  salaryMin: number;
  salaryMax: number;
  skills: string[];
  summary: string;
  daysAgo: number;
}

const commonBenefits = [
  'Health insurance for you and your family',
  'Flexible working hours',
  'Learning and conference budget',
  '24 paid leave days per year',
];

export const jobsData: JobSeed[] = [
  {
    title: 'Senior Frontend Engineer',
    company: 'pixelforge',
    category: 'Frontend Development',
    location: 'Remote',
    employmentType: 'Full-time',
    experienceLevel: 'Senior',
    salaryMin: 90000,
    salaryMax: 130000,
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'Testing Library'],
    summary:
      'Own the front end of our client product work, from architecture decisions to pixel-perfect delivery.',
    daysAgo: 1,
  },
  {
    title: 'React Developer',
    company: 'finstack',
    category: 'Frontend Development',
    location: 'Chennai, India',
    employmentType: 'Full-time',
    experienceLevel: 'Mid',
    salaryMin: 25000,
    salaryMax: 40000,
    skills: ['React', 'TypeScript', 'Redux', 'REST APIs'],
    summary: 'Build the customer dashboards used by thousands of bank customers every day.',
    daysAgo: 2,
  },
  {
    title: 'Backend Engineer (Node.js)',
    company: 'finstack',
    category: 'Backend Development',
    location: 'Chennai, India',
    employmentType: 'Full-time',
    experienceLevel: 'Mid',
    salaryMin: 30000,
    salaryMax: 48000,
    skills: ['Node.js', 'Express', 'MongoDB', 'TypeScript', 'Docker'],
    summary:
      'Design and ship reliable payment APIs with strong testing and observability practices.',
    daysAgo: 3,
  },
  {
    title: 'Platform Engineer',
    company: 'nimbus',
    category: 'Cloud Engineering',
    location: 'Bengaluru, India',
    employmentType: 'Full-time',
    experienceLevel: 'Senior',
    salaryMin: 45000,
    salaryMax: 70000,
    skills: ['Kubernetes', 'Terraform', 'AWS', 'Go'],
    summary:
      'Build the internal platform that lets hundreds of engineers deploy safely many times a day.',
    daysAgo: 1,
  },
  {
    title: 'Cloud DevOps Engineer',
    company: 'nimbus',
    category: 'Cloud Engineering',
    location: 'Bengaluru, India',
    employmentType: 'Full-time',
    experienceLevel: 'Mid',
    salaryMin: 28000,
    salaryMax: 45000,
    skills: ['AWS', 'Docker', 'CI/CD', 'Linux', 'Terraform'],
    summary:
      'Automate infrastructure, improve pipeline reliability and own on-call health for customer workloads.',
    daysAgo: 5,
  },
  {
    title: 'Site Reliability Engineer (Intern)',
    company: 'nimbus',
    category: 'Cloud Engineering',
    location: 'Bengaluru, India',
    employmentType: 'Internship',
    experienceLevel: 'Entry',
    salaryMin: 5000,
    salaryMax: 8000,
    skills: ['Linux', 'Python', 'Monitoring'],
    summary: 'Six-month internship learning production operations alongside the SRE team.',
    daysAgo: 6,
  },
  {
    title: 'Machine Learning Engineer',
    company: 'datawave',
    category: 'AI/ML',
    location: 'Hyderabad, India',
    employmentType: 'Full-time',
    experienceLevel: 'Senior',
    salaryMin: 50000,
    salaryMax: 85000,
    skills: ['Python', 'PyTorch', 'MLOps', 'SQL'],
    summary: 'Take models from notebook to production serving millions of predictions per day.',
    daysAgo: 2,
  },
  {
    title: 'Data Scientist',
    company: 'datawave',
    category: 'Data Science',
    location: 'Hyderabad, India',
    employmentType: 'Full-time',
    experienceLevel: 'Mid',
    salaryMin: 30000,
    salaryMax: 50000,
    skills: ['Python', 'SQL', 'Machine Learning', 'Statistics'],
    summary:
      'Design experiments and build forecasting models that guide retail inventory decisions.',
    daysAgo: 4,
  },
  {
    title: 'NLP Research Engineer',
    company: 'datawave',
    category: 'AI/ML',
    location: 'Remote',
    employmentType: 'Contract',
    experienceLevel: 'Senior',
    salaryMin: 60000,
    salaryMax: 90000,
    skills: ['NLP', 'PyTorch', 'Transformers', 'Python'],
    summary:
      'Nine-month contract to prototype document understanding models for logistics paperwork.',
    daysAgo: 7,
  },
  {
    title: 'Junior Data Analyst',
    company: 'greenleaf',
    category: 'Data Science',
    location: 'Mumbai, India',
    employmentType: 'Full-time',
    experienceLevel: 'Junior',
    salaryMin: 12000,
    salaryMax: 20000,
    skills: ['SQL', 'Excel', 'Python', 'Power BI'],
    summary:
      'Turn manufacturing emissions data into clear dashboards for our sustainability customers.',
    daysAgo: 8,
  },
  {
    title: 'Product Designer (UI/UX)',
    company: 'pixelforge',
    category: 'UI/UX Design',
    location: 'Remote',
    employmentType: 'Full-time',
    experienceLevel: 'Mid',
    salaryMin: 55000,
    salaryMax: 85000,
    skills: ['Figma', 'Design Systems', 'User Research', 'Prototyping'],
    summary:
      'Lead end-to-end design for fintech and health products, from discovery to polished UI.',
    daysAgo: 3,
  },
  {
    title: 'UX Researcher',
    company: 'pixelforge',
    category: 'UI/UX Design',
    location: 'Remote',
    employmentType: 'Part-time',
    experienceLevel: 'Junior',
    salaryMin: 20000,
    salaryMax: 32000,
    skills: ['User Research', 'Interviewing', 'Figma', 'Analytics'],
    summary: 'Run moderated studies and synthesise insights that shape product direction.',
    daysAgo: 9,
  },
  {
    title: 'Security Analyst (SOC)',
    company: 'securenet',
    category: 'Cybersecurity',
    location: 'Pune, India',
    employmentType: 'Full-time',
    experienceLevel: 'Junior',
    salaryMin: 14000,
    salaryMax: 24000,
    skills: ['SIEM', 'Incident Response', 'Networking', 'Linux'],
    summary: 'Monitor, triage and respond to security alerts for financial-sector clients.',
    daysAgo: 4,
  },
  {
    title: 'Penetration Tester',
    company: 'securenet',
    category: 'Cybersecurity',
    location: 'Pune, India',
    employmentType: 'Full-time',
    experienceLevel: 'Senior',
    salaryMin: 40000,
    salaryMax: 65000,
    skills: ['Penetration Testing', 'Burp Suite', 'Python', 'OWASP'],
    summary: 'Lead application and infrastructure penetration tests and mentor junior testers.',
    daysAgo: 6,
  },
  {
    title: 'Full-Stack Developer',
    company: 'greenleaf',
    category: 'Software Development',
    location: 'Mumbai, India',
    employmentType: 'Full-time',
    experienceLevel: 'Mid',
    salaryMin: 22000,
    salaryMax: 36000,
    skills: ['React', 'Node.js', 'PostgreSQL', 'TypeScript'],
    summary: 'Work across our small product team on reporting features that customers love.',
    daysAgo: 2,
  },
  {
    title: 'Software Engineer II (Java)',
    company: 'finstack',
    category: 'Software Development',
    location: 'Chennai, India',
    employmentType: 'Full-time',
    experienceLevel: 'Mid',
    salaryMin: 28000,
    salaryMax: 46000,
    skills: ['Java', 'Spring Boot', 'Kafka', 'SQL'],
    summary: 'Build and run event-driven lending services with strong reliability expectations.',
    daysAgo: 10,
  },
  {
    title: 'Engineering Manager, Platform',
    company: 'nimbus',
    category: 'Software Development',
    location: 'Bengaluru, India',
    employmentType: 'Full-time',
    experienceLevel: 'Lead',
    salaryMin: 80000,
    salaryMax: 120000,
    skills: ['Leadership', 'Kubernetes', 'System Design', 'Hiring'],
    summary:
      'Lead a team of eight platform engineers and shape our multi-year infrastructure roadmap.',
    daysAgo: 5,
  },
  {
    title: 'Backend Engineer (Python)',
    company: 'datawave',
    category: 'Backend Development',
    location: 'Hyderabad, India',
    employmentType: 'Full-time',
    experienceLevel: 'Junior',
    salaryMin: 15000,
    salaryMax: 26000,
    skills: ['Python', 'FastAPI', 'PostgreSQL', 'Docker'],
    summary: 'Build the APIs that serve our machine learning products to customers.',
    daysAgo: 11,
  },
];

export function buildJobDetails(j: JobSeed, companyName: string) {
  return {
    description: `${companyName} is hiring a ${j.title}. ${j.summary} You will work with a collaborative, remote-friendly team that values ownership, clear communication and continuous learning.`,
    responsibilities: [
      `Deliver high-quality work as a ${j.title} and take ownership of features from design to production`,
      'Collaborate with product managers, designers and engineers to scope and prioritise work',
      'Write clear documentation and contribute to code or design reviews',
      'Continuously improve quality, performance and developer experience',
    ],
    requirements: [
      `${j.experienceLevel === 'Entry' ? 'Strong foundation and eagerness to learn' : 'Proven experience in a similar role'} in ${j.category.toLowerCase()}`,
      `Hands-on experience with ${j.skills.slice(0, 2).join(' and ')}`,
      'Good written and verbal communication skills',
      'Comfortable working in an agile team',
    ],
    benefits: commonBenefits,
  };
}

export interface ApplicationSeed {
  seeker: string; // email
  jobTitle: string;
  status: ApplicationStatus;
  daysAgo: number;
  cover: string;
}

export const applicationsData: ApplicationSeed[] = [
  {
    seeker: 'seeker@careerconnect.dev',
    jobTitle: 'React Developer',
    status: 'Shortlisted',
    daysAgo: 4,
    cover:
      'I have three years of React and TypeScript experience and would love to help build your customer dashboards.',
  },
  {
    seeker: 'seeker@careerconnect.dev',
    jobTitle: 'Full-Stack Developer',
    status: 'Under Review',
    daysAgo: 3,
    cover: 'The mix of React and Node.js on a small product team is exactly what I am looking for.',
  },
  {
    seeker: 'seeker@careerconnect.dev',
    jobTitle: 'Backend Engineer (Node.js)',
    status: 'Applied',
    daysAgo: 1,
    cover:
      'I have shipped several Express and MongoDB services and enjoy reliability-focused work.',
  },
  {
    seeker: 'meera@example.com',
    jobTitle: 'Data Scientist',
    status: 'Interview',
    daysAgo: 5,
    cover: 'My forecasting work at RetailIQ maps directly onto your retail inventory problems.',
  },
  {
    seeker: 'meera@example.com',
    jobTitle: 'Machine Learning Engineer',
    status: 'Under Review',
    daysAgo: 2,
    cover: 'I enjoy taking models to production and would love to grow into this role.',
  },
  {
    seeker: 'daniel@example.com',
    jobTitle: 'Product Designer (UI/UX)',
    status: 'Hired',
    daysAgo: 12,
    cover:
      'Design systems and accessibility are my specialties and I would love to join PixelForge.',
  },
  {
    seeker: 'kavya@example.com',
    jobTitle: 'Cloud DevOps Engineer',
    status: 'Shortlisted',
    daysAgo: 3,
    cover: 'I run production Kubernetes clusters daily and enjoy improving delivery pipelines.',
  },
  {
    seeker: 'kavya@example.com',
    jobTitle: 'Platform Engineer',
    status: 'Rejected',
    daysAgo: 8,
    cover: 'I am keen to move into platform engineering and have strong Terraform experience.',
  },
  {
    seeker: 'tom@example.com',
    jobTitle: 'Security Analyst (SOC)',
    status: 'Applied',
    daysAgo: 1,
    cover: 'I am eager to start my career in security operations and have a networking background.',
  },
];

export const savedJobsData = [
  { seeker: 'seeker@careerconnect.dev', jobTitle: 'Senior Frontend Engineer' },
  { seeker: 'seeker@careerconnect.dev', jobTitle: 'Platform Engineer' },
  { seeker: 'meera@example.com', jobTitle: 'NLP Research Engineer' },
];
