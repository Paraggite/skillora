import { Router } from 'express';
import {
  register,
  login,
  me,
  updateMe,
  saveAssessment,
  logout,
  listPublicCompanies,
} from '../controllers/auth.controller.js';
import { authMiddleware, employeeMiddleware } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/companies', listPublicCompanies);
router.get('/me', authMiddleware, me);
router.patch('/me', authMiddleware, updateMe);
router.post('/assessment', authMiddleware, employeeMiddleware, saveAssessment);
router.post('/logout', logout);

export default router;
