import { Router } from 'express';
import { authMiddleware, employeeMiddleware } from '../middleware/auth.js';
import {
  generateAssessment,
  submitAssessment,
  getAssessmentHistory,
} from '../controllers/assessment.controller.js';

const router = Router();

router.use(authMiddleware, employeeMiddleware);

router.post('/generate', generateAssessment);
router.post('/submit', submitAssessment);
router.get('/history', getAssessmentHistory);

export default router;
