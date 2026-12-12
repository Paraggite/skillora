import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import Post from '../models/Post.js';

dotenv.config({ path: new URL('../../.env', import.meta.url) });

const POST_TEMPLATES = [
  {
    department: 'Engineering',
    projectTitle: 'React 18 Design System Migration',
    content:
      'Wrapped up migrating our core analytics tables and form primitives to React 18 with strict TypeScript types. First-contentful paint dropped by 38% and keyboard navigation now passes WCAG AA across every screen.',
    skills: ['React.js', 'TypeScript', 'Tailwind CSS', 'Web Accessibility'],
  },
  {
    department: 'Engineering',
    projectTitle: 'Distributed Event Ingestion Pipeline',
    content:
      'Re-architected our webhook ingestion workers using Redis streams and idempotent PostgreSQL upserts. Peak load tests held steady at 45k events/min with zero dropped payloads.',
    skills: ['Node.js', 'PostgreSQL', 'Redis', 'Microservices'],
  },
  {
    department: 'Data & AI',
    projectTitle: 'Semantic Skill Matching Engine',
    content:
      'Shipped v1 of our embedding-based talent matcher to connect project skill briefs with internal contributors. Precision on unseen role descriptions improved 24% over keyword search alone.',
    skills: ['Python', 'PyTorch', 'Transformers', 'MLOps'],
  },
  {
    department: 'Analytics',
    projectTitle: 'Executive Retention & Cohort Dashboard',
    content:
      'Published an automated weekly cohort report combining product activation funnels with support resolution times. Product leads can now spot drop-offs within 24 hours of a release.',
    skills: ['SQL', 'Power BI', 'Python', 'A/B Testing'],
  },
  {
    department: 'Platform',
    projectTitle: 'Zero-Downtime GitOps Rollout',
    content:
      'Replaced manual release scripts with ArgoCD canary deployments and Prometheus SLO alerts. Deployment lead time is down 65% and rollback recovery now takes under 90 seconds.',
    skills: ['Kubernetes', 'Terraform', 'AWS', 'CI/CD'],
  },
  {
    department: 'Product',
    projectTitle: 'Self-Serve Enterprise Onboarding',
    content:
      'Partnered with Design and Engineering to streamline our 7-step workspace setup into a guided 2-minute flow. Day-1 activation jumped 28% across pilot customers this month.',
    skills: ['Product Strategy', 'User Research', 'Roadmapping', 'Stakeholder Management'],
  },
  {
    department: 'Design',
    projectTitle: 'Candidate Scorecard Visual Redesign',
    content:
      'Ran 12 usability interviews with hiring managers and redesigned the side-by-side candidate scorecard. Evaluators now compare competency breakdowns twice as fast with fewer misclicks.',
    skills: ['Figma', 'Design Systems', 'Usability Testing', 'Prototyping'],
  },
  {
    department: 'Security',
    projectTitle: 'Zero-Trust SSO & Audit Hardening',
    content:
      'Completed our quarterly IAM review and automated anomaly alerts for privileged API tokens. All staging and production services now enforce short-lived scoped credentials.',
    skills: ['IAM', 'SIEM', 'OWASP', 'Threat Modelling'],
  },
  {
    department: 'Marketing',
    projectTitle: 'Technical Case Study Hub Launch',
    content:
      'Collaborated with Solutions Engineering to publish 6 deep-dive architecture stories. Organic demo requests from engineering leaders grew 2.1x over the past four weeks.',
    skills: ['SEO', 'Content Strategy', 'Copywriting', 'Performance Marketing'],
  },
  {
    department: 'HR',
    projectTitle: 'Structured Competency Rubric Rollout',
    content:
      'Finalised transparent growth rubrics across Engineering, Product, and Data tracks so internal mobility conversations focus on demonstrated capabilities rather than job titles.',
    skills: ['Talent Acquisition', 'Employee Engagement', 'Onboarding', 'Conflict Resolution'],
  },
  {
    department: 'Finance',
    projectTitle: 'Automated SaaS Unit Economics Model',
    content:
      'Built a dynamic cloud-cost and gross-margin tracker by product line, giving engineering and finance teams shared visibility before annual budget planning.',
    skills: ['Financial Modelling', 'Forecasting', 'Excel', 'Unit Economics'],
  },
  {
    department: 'Sales',
    projectTitle: 'Custom Webhook & SAML Sandbox PoC',
    content:
      'Built a live sandbox integration for a 2,000-seat enterprise prospect in 48 hours, helping validate their security requirements and move the deal to final sign-off.',
    skills: ['Solution Architecture', 'REST APIs', 'Technical Demos', 'Negotiation'],
  },
  {
    department: 'Operations',
    projectTitle: 'Predictive Inventory Reorder Pilot',
    content:
      'Rolled out automated safety-stock alerts across 8 regional hubs. Stockout incidents dropped 31% during peak cycle while reducing excess buffer inventory.',
    skills: ['Inventory Optimisation', 'Demand Planning', 'Lean Six Sigma', 'Vendor Negotiation'],
  },
  {
    department: 'Engineering',
    projectTitle: 'Playwright End-to-End CI Suite',
    content:
      'Parallelised our browser regression tests across 8 shards and added automatic trace uploads on failure. Full release verification now runs in 18 minutes instead of 3 hours.',
    skills: ['Playwright', 'TypeScript', 'API Testing', 'CI/CD'],
  },
  {
    department: 'Data & AI',
    projectTitle: 'Snowflake Lakehouse Consolidation',
    content:
      'Migrated 10 fragmented operational tables into tested dbt models with automated data freshness checks. Downstream BI dashboards now refresh every 15 minutes.',
    skills: ['Airflow', 'Snowflake', 'dbt', 'Python'],
  },
  {
    department: 'Product',
    projectTitle: 'Cross-Team Hackathon Retrospective',
    content:
      'Hosted our internal cross-functional hackathon with 9 mixed teams across Design, Backend, and Support. Three prototypes are already moving into next sprint discovery!',
    skills: ['Agile Delivery', 'Leadership', 'Communication', 'Cross-functional Alignment'],
  },
  {
    department: 'Security',
    projectTitle: 'Automated Dependency & Container Scanning',
    content:
      'Integrated SBOM generation and severity-gated container checks directly into PR workflows so critical CVEs are caught before code ever leaves staging.',
    skills: ['SOC 2', 'Docker', 'OWASP', 'Incident Response'],
  },
  {
    department: 'Design',
    projectTitle: 'Accessible Contrast & Token Audit',
    content:
      'Audited all dark-header and card surface tokens across our web app to guarantee consistent contrast ratios and smoother responsive breakpoints on smaller laptops.',
    skills: ['WCAG', 'Design Systems', 'Figma', 'Information Architecture'],
  },
  {
    department: 'Marketing',
    projectTitle: 'Lifecycle Onboarding Email Experiments',
    content:
      'Tested role-specific onboarding checklists across 4 audience segments. Tailored workflow tips lifted week-2 feature adoption by 19%.',
    skills: ['Attribution Modelling', 'HubSpot', 'A/B Testing', 'Copywriting'],
  },
  {
    department: 'Engineering',
    projectTitle: 'Query Indexing & Latency Sprint',
    content:
      'Profiled our slowest MongoDB aggregation pipelines and added compound indexes on companyId, skills, and timestamps. Median p95 API latency fell from 420ms to 48ms.',
    skills: ['MongoDB', 'Node.js', 'Performance Testing', 'Analytical Thinking'],
  },
];

const SAMPLE_COMMENTS = [
  'Great impact! Would love to walk through the architecture notes.',
  'Awesome milestone—this is already saving our team hours every week.',
  'Really clear breakdown of the metrics and tradeoffs.',
  'Excited to see how we can reuse this pattern across other teams!',
  'Congrats on shipping this smoothly!',
];

async function seedPosts() {
  await connectDB();

  const employees = await Employee.find({}).lean();
  const empUsers = await User.find({ role: 'employee' }).select('_id name').lean();

  if (!employees.length || !empUsers.length) {
    console.log('No employee users found in database. Run seed:employees first.');
    await mongoose.disconnect();
    return;
  }

  const userById = new Map(empUsers.map((u) => [u._id.toString(), u]));
  const employeesByDept = new Map();
  for (const emp of employees) {
    if (!emp.userId || !userById.has(emp.userId.toString())) continue;
    const dept = emp.department || 'General';
    if (!employeesByDept.has(dept)) employeesByDept.set(dept, []);
    employeesByDept.get(dept).push(emp);
  }

  let created = 0;
  let skipped = 0;

  for (let i = 0; i < POST_TEMPLATES.length; i++) {
    const tpl = POST_TEMPLATES[i];
    const deptPool = employeesByDept.get(tpl.department);
    const authorEmp =
      deptPool && deptPool.length
        ? deptPool[i % deptPool.length]
        : employees[i % employees.length];

    const authorId = authorEmp.userId;
    const exists = await Post.findOne({
      author: authorId,
      projectTitle: tpl.projectTitle,
    }).lean();
    if (exists) {
      skipped += 1;
      continue;
    }

    // Pick 3 to 9 other employee users for likes and 1-2 comments
    const otherUsers = empUsers.filter((u) => u._id.toString() !== authorId.toString());
    const likeCount = Math.min(otherUsers.length, 3 + (i % 7));
    const likes = [];
    for (let k = 0; k < likeCount; k++) {
      likes.push(otherUsers[(i * 3 + k) % otherUsers.length]._id);
    }

    const comments = [];
    if (otherUsers.length > 0) {
      const commenter = otherUsers[(i * 2 + 1) % otherUsers.length];
      comments.push({
        author: commenter._id,
        content: SAMPLE_COMMENTS[i % SAMPLE_COMMENTS.length],
        createdAt: new Date(Date.now() - (i * 5 + 1) * 3600000),
      });
    }

    const createdAt = new Date(Date.now() - (i * 8 + 2) * 3600000);

    await Post.create({
      author: authorId,
      content: tpl.content,
      projectTitle: tpl.projectTitle,
      skills: tpl.skills,
      likes,
      comments,
      visibility: 'organisation',
      createdAt,
      updatedAt: createdAt,
    });

    created += 1;
  }

  const totalPosts = await Post.countDocuments({});
  console.log(
    `Post seed complete: created ${created} posts, skipped ${skipped} existing. Total posts in DB: ${totalPosts}`
  );
  await mongoose.disconnect();
}

seedPosts().catch(async (err) => {
  console.error('Post seed failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
