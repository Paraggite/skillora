import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Employee from '../models/Employee.js';
import Project from '../models/Project.js';
import User from '../models/User.js';

function normalizeSkillList(input) {
  if (Array.isArray(input)) {
    return [...new Set(input.map((s) => String(s).trim()).filter(Boolean))];
  }
  if (typeof input === 'string') {
    return [...new Set(input.split(',').map((s) => s.trim()).filter(Boolean))];
  }
  return [];
}

async function syncLegacyEmployees() {
  const [empUsers, existingEmpDocs] = await Promise.all([
    User.collection.find({ role: 'employee' }).toArray(),
    Employee.find({}).select('userId').lean(),
  ]);
  const existingSet = new Set(existingEmpDocs.map((e) => e.userId?.toString()).filter(Boolean));
  const missing = empUsers.filter((u) => !existingSet.has(u._id.toString()));
  if (!missing.length) return;

  await Promise.all(
    missing.map((u) =>
      Employee.create({
        userId: u._id,
        fullName: u.name || 'Employee',
        employeeId: u.employeeId || undefined,
        department: u.department || '',
        designation: u.designation || '',
        location: u.location || '',
        experience: 0,
        skills: [],
        availability: 100,
      }).catch(() => {})
    )
  );
}

async function aggregateSkillDistribution(limit = 15) {
  const rows = await Employee.aggregate([
    { $unwind: '$skills' },
    {
      $project: {
        skill: { $trim: { input: '$skills' } },
        lowerSkill: { $toLower: { $trim: { input: '$skills' } } },
      },
    },
    { $match: { lowerSkill: { $ne: '' } } },
    {
      $group: {
        _id: '$lowerSkill',
        name: { $first: '$skill' },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1, name: 1 } },
    { $limit: limit },
    { $project: { _id: 0, name: 1, count: 1 } },
  ]);
  return rows;
}

function computeSkillGaps(projects, employees) {
  if (!projects.length || !employees.length) {
    return [];
  }

  const availableMap = new Map();
  for (const emp of employees) {
    const seen = new Set();
    for (const rawSkill of emp.skills || []) {
      const clean = String(rawSkill).trim();
      const key = clean.toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      availableMap.set(key, (availableMap.get(key) || 0) + 1);
    }
  }

  const requiredMap = new Map();
  for (const project of projects) {
    const projectSkills = new Set();
    for (const s of project.requiredSkills || []) {
      const clean = String(s).trim();
      if (clean) projectSkills.add(clean);
    }
    for (const role of project.roles || []) {
      for (const s of role.skills || []) {
        const clean = String(s).trim();
        if (clean) projectSkills.add(clean);
      }
    }

    const seenKeys = new Set();
    for (const skillName of projectSkills) {
      const key = skillName.toLowerCase();
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const entry = requiredMap.get(key) || {
        skill: skillName,
        requiredByProjects: 0,
        projectNames: [],
      };
      entry.requiredByProjects += 1;
      entry.projectNames.push(project.name);
      requiredMap.set(key, entry);
    }
  }

  return [...requiredMap.entries()]
    .map(([key, info]) => {
      const availableCount = availableMap.get(key) || 0;
      let status = 'covered';
      if (availableCount === 0) status = 'missing';
      else if (availableCount < info.requiredByProjects) status = 'underrepresented';

      return {
        skill: info.skill,
        requiredByProjects: info.requiredByProjects,
        projectNames: info.projectNames,
        availableCount,
        status,
      };
    })
    .sort((a, b) => {
      const rank = { missing: 0, underrepresented: 1, covered: 2 };
      return (
        rank[a.status] - rank[b.status] ||
        b.requiredByProjects - a.requiredByProjects ||
        a.availableCount - b.availableCount
      );
    });
}

function formatEmployee(emp) {
  return {
    _id: emp._id,
    userId: emp.userId,
    companyId: emp.companyId,
    employeeId: emp.employeeId,
    fullName: emp.fullName,
    designation: emp.designation,
    department: emp.department,
    location: emp.location,
    experience: emp.experience ?? 0,
    skills: emp.skills || [],
    availability: emp.availability ?? 0,
    bio: emp.bio || '',
    profileImage: emp.profileImage || '',
    projects: emp.projects || [],
    certifications: emp.certifications || [],
    assessmentScores: emp.assessmentScores || {},
    assessmentSummary: emp.assessmentSummary || null,
    createdAt: emp.createdAt,
    updatedAt: emp.updatedAt,
  };
}

export async function getDashboardOverview(req, res, next) {
  try {
    const companyId = req.company._id;
    await syncLegacyEmployees();

    const [employees, projects, skillDistribution, activeProjectCount] = await Promise.all([
      Employee.find({}).sort({ createdAt: -1 }).lean(),
      Project.find({ companyId }).sort({ createdAt: -1 }).lean(),
      aggregateSkillDistribution(10),
      Project.countDocuments({ companyId, status: 'active' }),
    ]);

    const distinctSkills = new Set();
    let availableTalent = 0;
    for (const emp of employees) {
      if ((emp.availability || 0) > 0) availableTalent += 1;
      for (const s of emp.skills || []) {
        const key = String(s).trim().toLowerCase();
        if (key) distinctSkills.add(key);
      }
    }

    const topTalent = [...employees]
      .sort((a, b) => {
        const scoreA = (a.skills?.length || 0) * 3 + (a.experience || 0) + (a.availability || 0) / 25;
        const scoreB = (b.skills?.length || 0) * 3 + (b.experience || 0) + (b.availability || 0) / 25;
        return scoreB - scoreA;
      })
      .slice(0, 6)
      .map(formatEmployee);

    const recentTalent = employees.slice(0, 6).map(formatEmployee);
    const skillGaps = computeSkillGaps(projects, employees);

    res.json({
      company: {
        _id: req.company._id,
        companyName: req.company.companyName,
        industry: req.company.industry,
        companySize: req.company.companySize,
        website: req.company.website,
        location: req.company.location,
        description: req.company.description,
        logo: req.company.logo,
        contactName: req.user.name,
        contactEmail: req.user.email,
      },
      stats: {
        totalEmployees: employees.length,
        availableTalent,
        skillsIdentified: distinctSkills.size,
        activeProjects: activeProjectCount,
      },
      skillDistribution,
      topTalent,
      recentTalent,
      skillGaps,
      projects,
      employees: employees.map(formatEmployee),
    });
  } catch (e) {
    next(e);
  }
}

export async function getSkillsDistribution(req, res, next) {
  try {
    await syncLegacyEmployees();
    const skills = await aggregateSkillDistribution(25);
    const totalEmployees = await Employee.countDocuments({});
    res.json({ skills, totalEmployees });
  } catch (e) {
    next(e);
  }
}

export async function getTopTalent(req, res, next) {
  try {
    await syncLegacyEmployees();
    const employees = await Employee.find({}).lean();
    const topTalent = [...employees]
      .sort((a, b) => {
        const scoreA = (a.skills?.length || 0) * 3 + (a.experience || 0) + (a.availability || 0) / 25;
        const scoreB = (b.skills?.length || 0) * 3 + (b.experience || 0) + (b.availability || 0) / 25;
        return scoreB - scoreA;
      })
      .slice(0, 12)
      .map(formatEmployee);
    res.json({ talent: topTalent });
  } catch (e) {
    next(e);
  }
}

export async function getRecentTalent(req, res, next) {
  try {
    await syncLegacyEmployees();
    const employees = await Employee.find({})
      .sort({ createdAt: -1 })
      .limit(12)
      .lean();
    res.json({ talent: employees.map(formatEmployee) });
  } catch (e) {
    next(e);
  }
}

export async function getSkillGaps(req, res, next) {
  try {
    await syncLegacyEmployees();
    const companyId = req.company._id;
    const [projects, employees] = await Promise.all([
      Project.find({ companyId }).lean(),
      Employee.find({}).lean(),
    ]);
    const skillGaps = computeSkillGaps(projects, employees);
    res.json({
      skillGaps,
      hasProjects: projects.length > 0,
      hasEmployees: employees.length > 0,
    });
  } catch (e) {
    next(e);
  }
}

export async function listEmployees(req, res, next) {
  try {
    await syncLegacyEmployees();
    const employees = await Employee.find({})
      .sort({ createdAt: -1 })
      .lean();
    res.json({ employees: employees.map(formatEmployee) });
  } catch (e) {
    next(e);
  }
}

export async function createEmployee(req, res, next) {
  let createdUser = null;
  try {
    const {
      fullName,
      email,
      password,
      employeeId,
      designation,
      department,
      location,
      experience,
      skills,
      availability,
      bio,
      profileImage,
      projects,
      certifications,
    } = req.body;

    if (!fullName?.trim() || !email?.trim() || !password || !designation?.trim() || !department?.trim()) {
      return res.status(400).json({
        message: 'Full name, email, password, designation and department are required',
      });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const cleanEmpId =
      employeeId?.trim() || `EMP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const existingEmpId = await Employee.findOne({ employeeId: cleanEmpId });
    if (existingEmpId) {
      return res.status(409).json({ message: 'Employee ID is already registered' });
    }

    const passwordHash = await bcrypt.hash(String(password), 12);
    createdUser = await User.create({
      name: fullName.trim(),
      email: cleanEmail,
      passwordHash,
      role: 'employee',
    });

    const parsedExp = Number(experience);
    const parsedAvail =
      availability === undefined || availability === '' ? 100 : Number(availability);

    const employee = await Employee.create({
      userId: createdUser._id,
      companyId: req.company._id,
      employeeId: cleanEmpId,
      fullName: fullName.trim(),
      designation: designation.trim(),
      department: department.trim(),
      location: location?.trim() || '',
      experience: Number.isFinite(parsedExp) && parsedExp >= 0 ? parsedExp : 0,
      skills: normalizeSkillList(skills),
      availability:
        Number.isFinite(parsedAvail) && parsedAvail >= 0 && parsedAvail <= 100
          ? parsedAvail
          : 100,
      bio: bio?.trim() || '',
      profileImage: profileImage?.trim() || '',
      projects: normalizeSkillList(projects),
      certifications: normalizeSkillList(certifications),
    });

    res.status(201).json({ employee: formatEmployee(employee) });
  } catch (e) {
    if (createdUser?._id) {
      await User.findByIdAndDelete(createdUser._id).catch(() => {});
    }
    next(e);
  }
}

export async function updateEmployee(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid employee ID' });
    }

    const employee = await Employee.findById(id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const {
      fullName,
      designation,
      department,
      location,
      experience,
      skills,
      availability,
      bio,
      profileImage,
      projects,
      certifications,
    } = req.body;

    if (fullName !== undefined && String(fullName).trim()) {
      employee.fullName = String(fullName).trim();
      await User.findByIdAndUpdate(employee.userId, { name: employee.fullName }).catch(() => {});
    }
    if (designation !== undefined) employee.designation = String(designation).trim();
    if (department !== undefined) employee.department = String(department).trim();
    if (location !== undefined) employee.location = String(location).trim();
    if (experience !== undefined) {
      const parsed = Number(experience);
      if (Number.isFinite(parsed) && parsed >= 0) employee.experience = parsed;
    }
    if (skills !== undefined) employee.skills = normalizeSkillList(skills);
    if (availability !== undefined) {
      const parsed = Number(availability);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100) {
        employee.availability = parsed;
      }
    }
    if (bio !== undefined) employee.bio = String(bio).trim();
    if (profileImage !== undefined) employee.profileImage = String(profileImage).trim();
    if (projects !== undefined) employee.projects = normalizeSkillList(projects);
    if (certifications !== undefined) employee.certifications = normalizeSkillList(certifications);

    await employee.save();
    res.json({ employee: formatEmployee(employee) });
  } catch (e) {
    next(e);
  }
}

export async function searchTalent(req, res, next) {
  try {
    await syncLegacyEmployees();
    const {
      q = '',
      department = '',
      location = '',
      skill = '',
      minExperience = '',
      availability = 'all',
    } = req.query;

    const filter = {};
    if (department && department !== 'All departments') {
      filter.department = department;
    }
    if (location && location !== 'All locations') {
      filter.location = location;
    }
    if (skill?.trim()) {
      filter.skills = { $regex: skill.trim(), $options: 'i' };
    }
    if (minExperience !== '' && Number.isFinite(Number(minExperience))) {
      filter.experience = { $gte: Number(minExperience) };
    }
    if (availability === 'available') {
      filter.availability = { $gt: 0 };
    } else if (availability === 'unavailable') {
      filter.availability = 0;
    } else if (availability !== 'all' && Number.isFinite(Number(availability))) {
      filter.availability = { $gte: Number(availability) };
    }

    const allEmployees = await Employee.find({})
      .select('department location skills')
      .lean();

    const departments = [
      ...new Set(allEmployees.map((e) => e.department).filter(Boolean)),
    ].sort();
    const locations = [
      ...new Set(allEmployees.map((e) => e.location).filter(Boolean)),
    ].sort();

    const employees = await Employee.find(filter).sort({ availability: -1, experience: -1 }).lean();
    const terms = String(q)
      .toLowerCase()
      .split(/[^a-z0-9+#.]+/)
      .filter(Boolean);

    const results = employees
      .map((emp) => {
        const searchable = [
          emp.fullName,
          emp.designation,
          emp.department,
          emp.location,
          emp.bio,
          String(emp.experience ?? ''),
          String(emp.availability ?? ''),
          ...(emp.skills || []),
          ...(emp.projects || []),
        ]
          .join(' ')
          .toLowerCase();

        const hits = terms.filter((t) => searchable.includes(t));
        const match = terms.length ? Math.round((hits.length / terms.length) * 100) : null;

        return {
          ...formatEmployee(emp),
          hits,
          match,
        };
      })
      .filter((emp) => (terms.length ? emp.hits.length > 0 : true))
      .sort((a, b) => {
        if (terms.length) {
          return (b.match || 0) - (a.match || 0) || (b.availability || 0) - (a.availability || 0);
        }
        return (b.availability || 0) - (a.availability || 0) || (b.experience || 0) - (a.experience || 0);
      });

    res.json({
      talent: results,
      filters: { departments, locations },
    });
  } catch (e) {
    next(e);
  }
}

export async function listProjects(req, res, next) {
  try {
    const projects = await Project.find({ companyId: req.company._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ projects });
  } catch (e) {
    next(e);
  }
}

export async function createProject(req, res, next) {
  try {
    const { name, description = '', status = 'active', weeks = 8, requiredSkills = [], roles = [] } =
      req.body;
    if (!name?.trim()) {
      return res.status(400).json({ message: 'Project name is required' });
    }
    if (!['active', 'planned', 'completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid project status' });
    }

    const parsedWeeks = Number(weeks);
    const project = await Project.create({
      companyId: req.company._id,
      name: name.trim(),
      description: String(description).trim(),
      status,
      weeks: Number.isFinite(parsedWeeks) && parsedWeeks >= 1 ? parsedWeeks : 8,
      requiredSkills: normalizeSkillList(requiredSkills),
      roles: Array.isArray(roles) ? roles : [],
    });

    res.status(201).json({ project });
  } catch (e) {
    next(e);
  }
}

export async function updateProject(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid project ID' });
    }

    const project = await Project.findOne({ _id: id, companyId: req.company._id });
    if (!project) {
      return res.status(404).json({ message: 'Project not found in your company' });
    }

    const { name, description, status, weeks, requiredSkills, roles } = req.body;
    if (name !== undefined && String(name).trim()) project.name = String(name).trim();
    if (description !== undefined) project.description = String(description).trim();
    if (status !== undefined && ['active', 'planned', 'completed'].includes(status)) {
      project.status = status;
    }
    if (weeks !== undefined && Number(weeks) >= 1) project.weeks = Number(weeks);
    if (requiredSkills !== undefined) project.requiredSkills = normalizeSkillList(requiredSkills);
    if (roles !== undefined && Array.isArray(roles)) project.roles = roles;

    await project.save();
    res.json({ project });
  } catch (e) {
    next(e);
  }
}

export async function getAnalytics(req, res, next) {
  try {
    await syncLegacyEmployees();
    const companyId = req.company._id;

    const [
      totalEmployees,
      availableEmployees,
      activeProjects,
      byDepartment,
      byLocation,
      topSkills,
      availabilityBuckets,
    ] = await Promise.all([
      Employee.countDocuments({}),
      Employee.countDocuments({ availability: { $gt: 0 } }),
      Project.countDocuments({ companyId, status: 'active' }),
      Employee.aggregate([
        {
          $group: {
            _id: {
              $cond: [
                { $eq: [{ $trim: { input: { $ifNull: ['$department', ''] } } }, ''] },
                'Unassigned',
                '$department',
              ],
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1, _id: 1 } },
        { $project: { _id: 0, name: '$_id', count: 1 } },
      ]),
      Employee.aggregate([
        {
          $group: {
            _id: {
              $cond: [
                { $eq: [{ $trim: { input: { $ifNull: ['$location', ''] } } }, ''] },
                'Unspecified',
                '$location',
              ],
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1, _id: 1 } },
        { $project: { _id: 0, name: '$_id', count: 1 } },
      ]),
      aggregateSkillDistribution(15),
      Employee.aggregate([
        {
          $group: {
            _id: {
              $switch: {
                branches: [
                  { case: { $eq: ['$availability', 0] }, then: '0% (Fully allocated)' },
                  { case: { $lt: ['$availability', 50] }, then: '1%–49% available' },
                ],
                default: '50%–100% available',
              },
            },
            count: { $sum: 1 },
          },
        },
        { $project: { _id: 0, name: '$_id', count: 1 } },
      ]),
    ]);

    res.json({
      totalEmployees,
      availableEmployees,
      activeProjects,
      byDepartment,
      byLocation,
      topSkills,
      byAvailability: availabilityBuckets,
    });
  } catch (e) {
    next(e);
  }
}
