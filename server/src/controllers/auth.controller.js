import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import Company from '../models/Company.js';

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
}

function normalizeSkills(skills) {
  if (!Array.isArray(skills)) {
    if (typeof skills === 'string') {
      return [...new Set(skills.split(',').map((s) => s.trim()).filter(Boolean))];
    }
    return [];
  }
  return [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))];
}

function publicUser(user, employee = null, company = null) {
  const base = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };

  if (user.role === 'company' && company) {
    return {
      ...base,
      companyId: company._id,
      companyName: company.companyName,
      industry: company.industry,
      companySize: company.companySize,
      website: company.website,
      location: company.location,
      description: company.description,
      logo: company.logo,
    };
  }

  if (user.role === 'employee' && employee) {
    return {
      ...base,
      employeeProfileId: employee._id,
      companyId: employee.companyId || null,
      employeeId: employee.employeeId,
      fullName: employee.fullName,
      department: employee.department,
      designation: employee.designation,
      location: employee.location,
      experience: employee.experience,
      skills: employee.skills,
      resume: employee.resume,
      availability: employee.availability,
      bio: employee.bio,
      profileImage: employee.profileImage,
      assessmentScores: employee.assessmentScores || {},
      assessmentSummary: employee.assessmentSummary || null,
    };
  }

  return base;
}

export async function register(req, res, next) {
  let createdUser = null;
  try {
    const {
      name,
      email,
      password,
      role = 'employee',
      // Employee fields
      employeeId,
      department,
      designation,
      location,
      companyId,
      experience,
      skills,
      availability,
      bio,
      resume,
      // Company fields
      companyName,
      industry,
      companySize,
      website,
      description,
      logo,
    } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: 'Please complete all required fields' });
    }
    if (!['employee', 'company'].includes(role)) {
      return res.status(400).json({ message: 'Invalid account type' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    if (role === 'employee') {
      if (!employeeId?.trim() || !department?.trim() || !designation?.trim()) {
        return res
          .status(400)
          .json({ message: 'Employee ID, department and designation are required' });
      }

      const existingEmpId = await Employee.findOne({ employeeId: employeeId.trim() });
      if (existingEmpId) {
        return res.status(409).json({ message: 'Employee ID is already registered' });
      }

      let validCompanyId = null;
      if (companyId) {
        if (!mongoose.Types.ObjectId.isValid(companyId)) {
          return res.status(400).json({ message: 'Invalid company selection' });
        }
        const companyExists = await Company.exists({ _id: companyId });
        if (!companyExists) {
          return res.status(404).json({ message: 'Selected company not found' });
        }
        validCompanyId = companyId;
      }

      const passwordHash = await bcrypt.hash(password, 12);
      createdUser = await User.create({
        name: name.trim(),
        email: cleanEmail,
        passwordHash,
        role: 'employee',
      });

      const parsedExperience = Number(experience);
      const parsedAvailability =
        availability === undefined || availability === '' ? 100 : Number(availability);

      const employee = await Employee.create({
        userId: createdUser._id,
        companyId: validCompanyId,
        employeeId: employeeId.trim(),
        fullName: name.trim(),
        designation: designation.trim(),
        department: department.trim(),
        location: location?.trim() || '',
        experience: Number.isFinite(parsedExperience) && parsedExperience >= 0 ? parsedExperience : 0,
        skills: normalizeSkills(skills),
        resume: resume?.trim() || '',
        availability:
          Number.isFinite(parsedAvailability) && parsedAvailability >= 0 && parsedAvailability <= 100
            ? parsedAvailability
            : 100,
        bio: bio?.trim() || '',
      });

      const token = signToken(createdUser);
      return res
        .cookie('token', token, cookieOptions)
        .status(201)
        .json({ user: publicUser(createdUser, employee, null), employee });
    }

    // Company registration
    if (!companyName?.trim()) {
      return res.status(400).json({ message: 'Company name is required' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    createdUser = await User.create({
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      role: 'company',
    });

    const company = await Company.create({
      userId: createdUser._id,
      companyName: companyName.trim(),
      industry: industry?.trim() || '',
      companySize: companySize?.trim() || '',
      website: website?.trim() || '',
      location: location?.trim() || '',
      description: description?.trim() || '',
      logo: logo?.trim() || '',
    });

    const token = signToken(createdUser);
    return res
      .cookie('token', token, cookieOptions)
      .status(201)
      .json({ user: publicUser(createdUser, null, company), company });
  } catch (e) {
    if (createdUser?._id) {
      await User.findByIdAndDelete(createdUser._id).catch(() => {});
    }
    next(e);
  }
}

async function ensureEmployeeProfile(user) {
  if (user.role !== 'employee') return null;
  let employee = await Employee.findOne({ userId: user._id });
  if (employee) return employee;

  const raw = await User.collection.findOne({ _id: user._id });
  employee = await Employee.create({
    userId: user._id,
    fullName: raw?.name || user.name || 'Employee',
    employeeId: raw?.employeeId || undefined,
    department: raw?.department || '',
    designation: raw?.designation || '',
    location: raw?.location || '',
    experience: 0,
    skills: [],
    availability: 100,
  });
  return employee;
}

export async function login(req, res, next) {
  try {
    const { email, password, expectedRole } = req.body;
    const user = await User.findOne({ email: email?.trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (expectedRole && user.role !== expectedRole) {
      return res
        .status(403)
        .json({ message: `This account is not registered as a ${expectedRole}.` });
    }

    const [employee, company] = await Promise.all([
      ensureEmployeeProfile(user),
      user.role === 'company' ? Company.findOne({ userId: user._id }) : null,
    ]);

    const token = signToken(user);
    res
      .cookie('token', token, cookieOptions)
      .json({ user: publicUser(user, employee, company), employee, company });
  } catch (e) {
    next(e);
  }
}

export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const [employee, company] = await Promise.all([
      ensureEmployeeProfile(user),
      user.role === 'company' ? Company.findOne({ userId: user._id }) : null,
    ]);

    res.json({ user: publicUser(user, employee, company), employee, company });
  } catch (e) {
    next(e);
  }
}

export async function updateMe(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name } = req.body;
    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: 'Name is required' });
      }
      user.name = String(name).trim();
      await user.save();
    }

    if (user.role === 'employee') {
      const {
        employeeId,
        department,
        designation,
        location,
        companyId,
        experience,
        skills,
        availability,
        bio,
        profileImage,
      } = req.body;

      let employee = await Employee.findOne({ userId: user._id });
      if (!employee) {
        employee = new Employee({ userId: user._id, fullName: user.name });
      } else if (name !== undefined) {
        employee.fullName = user.name;
      }

      if (employeeId !== undefined) {
        const cleanId = String(employeeId).trim();
        if (!cleanId) {
          return res.status(400).json({ message: 'Employee ID is required' });
        }
        const conflict = await Employee.findOne({
          employeeId: cleanId,
          _id: { $ne: employee._id },
        });
        if (conflict) {
          return res.status(409).json({ message: 'Employee ID is already registered' });
        }
        employee.employeeId = cleanId;
      }

      if (department !== undefined) {
        if (!String(department).trim()) {
          return res.status(400).json({ message: 'Department is required' });
        }
        employee.department = String(department).trim();
      }
      if (designation !== undefined) {
        if (!String(designation).trim()) {
          return res.status(400).json({ message: 'Designation is required' });
        }
        employee.designation = String(designation).trim();
      }
      if (location !== undefined) employee.location = String(location).trim();
      if (companyId !== undefined) {
        if (!companyId) {
          employee.companyId = null;
        } else {
          if (!mongoose.Types.ObjectId.isValid(companyId)) {
            return res.status(400).json({ message: 'Invalid company selection' });
          }
          const exists = await Company.exists({ _id: companyId });
          if (!exists) {
            return res.status(404).json({ message: 'Selected company not found' });
          }
          employee.companyId = companyId;
        }
      }
      if (experience !== undefined) {
        const parsed = Number(experience);
        if (Number.isFinite(parsed) && parsed >= 0) employee.experience = parsed;
      }
      if (skills !== undefined) employee.skills = normalizeSkills(skills);
      if (availability !== undefined) {
        const parsed = Number(availability);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100) {
          employee.availability = parsed;
        }
      }
      if (bio !== undefined) employee.bio = String(bio).trim();
      if (profileImage !== undefined) employee.profileImage = String(profileImage).trim();

      await employee.save();
      return res.json({ user: publicUser(user, employee, null), employee });
    }

    if (user.role === 'company') {
      const { companyName, industry, companySize, website, location, description, logo } =
        req.body;

      let company = await Company.findOne({ userId: user._id });
      if (!company) {
        return res.status(404).json({ message: 'Company profile not found' });
      }

      if (companyName !== undefined) {
        if (!String(companyName).trim()) {
          return res.status(400).json({ message: 'Company name is required' });
        }
        company.companyName = String(companyName).trim();
      }
      if (industry !== undefined) company.industry = String(industry).trim();
      if (companySize !== undefined) company.companySize = String(companySize).trim();
      if (website !== undefined) company.website = String(website).trim();
      if (location !== undefined) company.location = String(location).trim();
      if (description !== undefined) company.description = String(description).trim();
      if (logo !== undefined) company.logo = String(logo).trim();

      await company.save();
      return res.json({ user: publicUser(user, null, company), company });
    }

    res.json({ user: publicUser(user) });
  } catch (e) {
    next(e);
  }
}

export async function saveAssessment(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user || user.role !== 'employee') {
      return res.status(403).json({ message: 'Only employees can submit assessments' });
    }

    const employee = await ensureEmployeeProfile(user);
    const { scores = {}, score, total, percentage, completedAt } = req.body;

    const cleanScores = {};
    if (scores && typeof scores === 'object' && !Array.isArray(scores)) {
      for (const [key, val] of Object.entries(scores)) {
        const cleanKey = String(key).trim();
        const num = Number(val);
        if (cleanKey && Number.isFinite(num)) {
          cleanScores[cleanKey] = Math.max(0, Math.min(100, Math.round(num)));
        }
      }
    }

    employee.assessmentScores = cleanScores;
    employee.assessmentSummary = {
      score: Number.isFinite(Number(score)) ? Number(score) : null,
      total: Number.isFinite(Number(total)) ? Number(total) : null,
      percentage: Number.isFinite(Number(percentage)) ? Number(percentage) : null,
      completedAt: completedAt ? new Date(completedAt) : new Date(),
    };

    await employee.save();
    res.json({
      user: publicUser(user, employee, null),
      employee,
    });
  } catch (e) {
    next(e);
  }
}

export async function listPublicCompanies(req, res, next) {
  try {
    const companies = await Company.find()
      .select('_id companyName industry location')
      .sort({ companyName: 1 })
      .limit(100);
    res.json({ companies });
  } catch (e) {
    next(e);
  }
}

export function logout(req, res) {
  res
    .clearCookie('token', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })
    .json({ message: 'Signed out' });
}
