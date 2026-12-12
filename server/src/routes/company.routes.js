import { Router } from 'express';
import { authMiddleware, companyMiddleware } from '../middleware/auth.js';
import {
  getDashboardOverview,
  getSkillsDistribution,
  getTopTalent,
  getRecentTalent,
  getSkillGaps,
  listEmployees,
  createEmployee,
  updateEmployee,
  searchTalent,
  listProjects,
  createProject,
  updateProject,
  getAnalytics,
} from '../controllers/company.controller.js';

const router = Router();

router.use(authMiddleware, companyMiddleware);

router.get('/dashboard/overview', getDashboardOverview);
router.get('/dashboard/skills', getSkillsDistribution);
router.get('/dashboard/top-talent', getTopTalent);
router.get('/dashboard/recent-talent', getRecentTalent);
router.get('/dashboard/skill-gaps', getSkillGaps);

router.get('/employees', listEmployees);
router.post('/employees', createEmployee);
router.patch('/employees/:id', updateEmployee);

router.get('/talent/search', searchTalent);
router.get('/talent', searchTalent);

router.get('/projects', listProjects);
router.post('/projects', createProject);
router.patch('/projects/:id', updateProject);

router.get('/analytics', getAnalytics);

export default router;
