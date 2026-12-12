import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Employee from '../models/Employee.js';

dotenv.config({ path: new URL('../../.env', import.meta.url) });

const ROLES_CATALOG = [
  {
    designation: 'Senior Frontend Engineer',
    department: 'Engineering',
    skills: ['React.js', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Web Accessibility', 'GraphQL'],
    bio: 'Builds accessible design systems and high-throughput web dashboards.',
    projects: ['Migrated legacy portal to React 18 with 40% faster first-contentful paint.'],
    certifications: ['Meta Front-End Developer'],
  },
  {
    designation: 'Backend Systems Architect',
    department: 'Engineering',
    skills: ['Node.js', 'Go', 'PostgreSQL', 'Redis', 'Microservices', 'gRPC'],
    bio: 'Designs fault-tolerant distributed APIs and event-driven pipelines.',
    projects: ['Scaled order-processing service to 50k requests/min with zero downtime.'],
    certifications: ['AWS Solutions Architect'],
  },
  {
    designation: 'Machine Learning Engineer',
    department: 'Data & AI',
    skills: ['Python', 'PyTorch', 'Transformers', 'MLOps', 'Docker', 'Feature Engineering'],
    bio: 'Trains and deploys NLP and recommendation models in production.',
    projects: ['Built semantic talent-matching embeddings pipeline with vector search.'],
    certifications: ['DeepLearning.AI TensorFlow Developer'],
  },
  {
    designation: 'Data Analyst',
    department: 'Analytics',
    skills: ['SQL', 'Power BI', 'Python', 'Pandas', 'A/B Testing', 'Looker Studio'],
    bio: 'Turns product and workforce telemetry into actionable executive metrics.',
    projects: ['Automated weekly cohort retention and funnel diagnostics reporting.'],
    certifications: ['Microsoft Power BI Data Analyst'],
  },
  {
    designation: 'DevOps & Cloud Engineer',
    department: 'Platform',
    skills: ['Kubernetes', 'Terraform', 'AWS', 'CI/CD', 'Prometheus', 'Linux'],
    bio: 'Automates multi-region cloud infrastructure and observability stacks.',
    projects: ['Cut deployment lead time by 65% with GitOps pipelines and canary rollouts.'],
    certifications: ['Certified Kubernetes Administrator'],
  },
  {
    designation: 'Product Manager',
    department: 'Product',
    skills: ['Product Strategy', 'Roadmapping', 'User Research', 'SQL', 'Agile Delivery', 'Stakeholder Management'],
    bio: 'Aligns customer discovery, engineering execution, and measurable outcomes.',
    projects: ['Launched self-serve enterprise onboarding increasing activation by 28%.'],
    certifications: ['Pragmatic Institute Certified'],
  },
  {
    designation: 'UI/UX Designer',
    department: 'Design',
    skills: ['Figma', 'Design Systems', 'Prototyping', 'Usability Testing', 'Information Architecture', 'WCAG'],
    bio: 'Crafts intuitive B2B SaaS workflows backed by qualitative user testing.',
    projects: ['Redesigned multi-step candidate evaluation workflow cutting task time in half.'],
    certifications: ['Google UX Design Certificate'],
  },
  {
    designation: 'Cybersecurity Analyst',
    department: 'Security',
    skills: ['SIEM', 'Penetration Testing', 'IAM', 'OWASP', 'Threat Modelling', 'SOC 2'],
    bio: 'Secures cloud workloads, identity boundaries, and compliance posture.',
    projects: ['Led zero-trust SSO rollout and automated vulnerability triage.'],
    certifications: ['CompTIA Security+'],
  },
  {
    designation: 'Growth Marketing Lead',
    department: 'Marketing',
    skills: ['SEO', 'Performance Marketing', 'Copywriting', 'HubSpot', 'Attribution Modelling', 'Content Strategy'],
    bio: 'Drives full-funnel demand generation and lifecycle conversion.',
    projects: ['Scaled organic enterprise pipeline 2.4x through technical content hubs.'],
    certifications: ['Google Analytics Individual Qualification'],
  },
  {
    designation: 'People Operations Partner',
    department: 'HR',
    skills: ['Talent Acquisition', 'Compensation Design', 'Employee Engagement', 'HRIS', 'Conflict Resolution', 'Onboarding'],
    bio: 'Builds inclusive hiring loops, career ladders, and retention programs.',
    projects: ['Designed structured competency rubrics across 6 engineering levels.'],
    certifications: ['SHRM-CP'],
  },
  {
    designation: 'Financial Planning Analyst',
    department: 'Finance',
    skills: ['Financial Modelling', 'Forecasting', 'Excel', 'Unit Economics', 'Budgeting', 'SAP'],
    bio: 'Partners with department heads on SaaS ARR forecasting and capital allocation.',
    projects: ['Built automated multi-scenario cashflow model for annual board planning.'],
    certifications: ['CFA Level II Candidate'],
  },
  {
    designation: 'Enterprise Solutions Engineer',
    department: 'Sales',
    skills: ['Solution Architecture', 'Technical Demos', 'REST APIs', 'RFP Strategy', 'CRM', 'Negotiation'],
    bio: 'Bridges enterprise customer security/integration needs with product engineering.',
    projects: ['Closed 14 enterprise pilots by building custom SSO & webhook PoCs.'],
    certifications: ['Salesforce Certified Administrator'],
  },
  {
    designation: 'QA Automation Lead',
    department: 'Engineering',
    skills: ['Playwright', 'Cypress', 'Jest', 'API Testing', 'Performance Testing', 'Java'],
    bio: 'Maintains high-confidence E2E and contract test suites across releases.',
    projects: ['Reduced regression cycle from 3 days to 22 minutes in CI.'],
    certifications: ['ISTQB Advanced Test Automation'],
  },
  {
    designation: 'Supply Chain Operations Manager',
    department: 'Operations',
    skills: ['Inventory Optimisation', 'Vendor Negotiation', 'Lean Six Sigma', 'Demand Planning', 'ERP', 'Process Mapping'],
    bio: 'Streamlines fulfillment workflows and vendor SLAs across regional hubs.',
    projects: ['Lowered warehouse stockout rate by 31% using predictive reorder points.'],
    certifications: ['Lean Six Sigma Green Belt'],
  },
  {
    designation: 'Data Engineer',
    department: 'Data & AI',
    skills: ['Apache Spark', 'Airflow', 'Snowflake', 'dbt', 'Kafka', 'Python'],
    bio: 'Builds reliable streaming ingestion and analytics warehouse models.',
    projects: ['Consolidated 12 operational databases into a single governed Snowflake lakehouse.'],
    certifications: ['SnowPro Core Certified'],
  },
];

const EXTRA_SKILLS_POOL = [
  'Rust', 'GraphQL', 'MongoDB', 'Vue.js', 'Flutter', 'Swift', 'Kotlin', 'Elasticsearch',
  'FastAPI', 'Spring Boot', 'Terraform', 'Azure', 'GCP', 'Tableau', 'Airbyte', 'ClickHouse',
  'Public Speaking', 'Mentoring', 'Technical Writing', 'Cross-functional Alignment',
  'Risk Management', 'OKR Planning', 'Customer Empathy', 'Change Management',
  'Prompt Engineering', 'LLM Evaluation', 'Scrum Mastery', 'Design Thinking',
  'Data Governance', 'Incident Response', 'Zero Trust', 'Cost Optimisation',
];

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Krishna', 'Ishaan', 'Shaurya',
  'Ananya', 'Diya', 'Saanvi', 'Aadhya', 'Kiara', 'Myra', 'Meera', 'Riya', 'Kavya', 'Niharika',
  'Rohan', 'Kabir', 'Nikhil', 'Siddharth', 'Dev', 'Pranav', 'Harsh', 'Karan', 'Manav', 'Varun',
  'Sneha', 'Pooja', 'Tanvi', 'Shruti', 'Neha', 'Isha', 'Aditi', 'Nandini', 'Simran', 'Pallavi',
  'Yash', 'Tushar', 'Gaurav', 'Abhishek', 'Rahul', 'Deepak', 'Vikram', 'Suresh', 'Mahesh', 'Tarun',
  'Ritika', 'Priya', 'Komal', 'Swati', 'Bhavna',
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Patel', 'Mehta', 'Kulkarni', 'Nair', 'Iyer', 'Reddy', 'Gupta', 'Joshi',
  'Deshmukh', 'Bansal', 'Kapoor', 'Malhotra', 'Chauhan', 'Rao', 'Menon', 'Saxena', 'Bhatt', 'Mishra',
  'Tiwari', 'Agarwal', 'Sinha', 'Das', 'Ghosh', 'Bose', 'Pillai', 'Chopra', 'Khanna', 'Jain',
  'Pandey', 'Srivastava', 'Dubey', 'Choudhary', 'Rathore', 'Thakur', 'Kaur', 'Garg', 'Arora', 'Sethi',
  'Nambiar', 'Kamat', 'Bhardwaj', 'Vyas', 'Trivedi', 'Gokhale', 'Phadke', 'Chawla', 'Bajaj', 'Sood',
  'Rajan', 'Shetty', 'Pai', 'Hegde', 'Dixit',
];

const LOCATIONS = ['Bengaluru', 'Pune', 'Hyderabad', 'Mumbai', 'Delhi NCR', 'Chennai', 'Bhopal', 'Indore', 'Jaipur', 'Remote'];
const AVAILABILITIES = [100, 80, 75, 60, 50, 40, 30, 20, 10, 0, 90, 70];

function buildCompetencyScores(seed) {
  const categories = [
    'Communication',
    'Leadership',
    'Problem Solving',
    'Teamwork',
    'Decision Making',
    'Adaptability',
    'Analytical Thinking',
    'Accountability',
  ];
  const scores = {};
  let sum = 0;
  categories.forEach((cat, idx) => {
    // Deterministic realistic spread between 64 and 98
    const val = 64 + ((seed * 17 + idx * 11 + (seed % 7) * 5) % 35);
    scores[cat] = val;
    sum += val;
  });
  const avg = Math.round(sum / categories.length);
  const correct = Math.max(12, Math.min(20, Math.round((avg / 100) * 20)));
  return {
    assessmentScores: scores,
    assessmentSummary: {
      score: correct,
      total: 20,
      percentage: avg,
      completedAt: new Date(Date.now() - ((seed % 25) + 1) * 86400000),
    },
  };
}

async function seedEmployees() {
  await connectDB();

  const passwordHash = await bcrypt.hash('Employee@123', 10);
  const totalToSeed = 55;
  let createdCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < totalToSeed; i++) {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[i % LAST_NAMES.length];
    const fullName = `${first} ${last}`;
    const num = String(i + 1).padStart(3, '0');
    const email = `${first.toLowerCase()}.${last.toLowerCase()}.${num}@skillora-demo.com`;
    const employeeId = `SKL-${1001 + i}`;

    const existingUser = await User.findOne({ email }).lean();
    if (existingUser) {
      skippedCount += 1;
      continue;
    }

    const template = ROLES_CATALOG[i % ROLES_CATALOG.length];
    const extra1 = EXTRA_SKILLS_POOL[(i * 3) % EXTRA_SKILLS_POOL.length];
    const extra2 = EXTRA_SKILLS_POOL[(i * 5 + 7) % EXTRA_SKILLS_POOL.length];
    const uniqueSkills = [...new Set([...template.skills, extra1, extra2])];

    const experience = 1 + ((i * 2 + 1) % 12);
    const availability = AVAILABILITIES[i % AVAILABILITIES.length];
    const location = LOCATIONS[i % LOCATIONS.length];
    const { assessmentScores, assessmentSummary } = buildCompetencyScores(i + 3);

    const user = await User.create({
      name: fullName,
      email,
      passwordHash,
      role: 'employee',
    });

    await Employee.create({
      userId: user._id,
      employeeId,
      fullName,
      designation: template.designation,
      department: template.department,
      location,
      experience,
      skills: uniqueSkills,
      availability,
      bio: template.bio,
      projects: template.projects,
      certifications: template.certifications,
      assessmentScores,
      assessmentSummary,
    });

    createdCount += 1;
  }

  const totalEmployees = await Employee.countDocuments({});
  console.log(
    `Seed complete: created ${createdCount} employees, skipped ${skippedCount} existing. Total employees in DB: ${totalEmployees}`
  );
  await mongoose.disconnect();
}

seedEmployees().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
