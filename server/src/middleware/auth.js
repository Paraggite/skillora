import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Company from '../models/Company.js';
import Employee from '../models/Employee.js';

export async function authMiddleware(req, res, next) {
  try {
    const token =
      req.cookies?.token || req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'Please sign in' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('_id name email role createdAt');
    if (!user) {
      return res.status(401).json({ message: 'Invalid or expired session' });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }
}

export async function companyMiddleware(req, res, next) {
  try {
    if (!req.user || req.user.role !== 'company') {
      return res.status(403).json({
        message: 'Access denied. Company workspace requires a company account.',
      });
    }

    const company = await Company.findOne({ userId: req.user.id });
    if (!company) {
      return res.status(404).json({ message: 'Company profile not found' });
    }

    req.company = company;
    next();
  } catch (err) {
    next(err);
  }
}

export async function employeeMiddleware(req, res, next) {
  try {
    if (!req.user || req.user.role !== 'employee') {
      return res.status(403).json({
        message: 'Access denied. This resource requires an employee account.',
      });
    }

    const employee = await Employee.findOne({ userId: req.user.id });
    req.employee = employee || null;
    next();
  } catch (err) {
    next(err);
  }
}

export const requireAuth = authMiddleware;
