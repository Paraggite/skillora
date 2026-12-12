import mongoose from 'mongoose';
import Assessment, { ASSESSMENT_CATEGORIES } from '../models/Assessment.js';
import AssessmentResult from '../models/AssessmentResult.js';
import Employee from '../models/Employee.js';
import User from '../models/User.js';
import { generateAIAssessment } from '../services/assessmentAI.service.js';

async function getOrCreateEmployee(req) {
  if (req.employee) return req.employee;
  const user = await User.findById(req.user.id).lean();
  if (!user) return null;
  const raw = await User.collection.findOne({ _id: user._id });
  return Employee.create({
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
}

function buildPerformanceSummary(categoryScores, percentage) {
  const evaluated = ASSESSMENT_CATEGORIES.map((cat) => ({
    cat,
    ...categoryScores[cat],
  })).filter((c) => c.total > 0);

  if (!evaluated.length) {
    return 'Assessment completed. This reflects your responses to generated workplace scenarios.';
  }

  const strong = evaluated
    .filter((c) => c.percentage >= 75)
    .map((c) => c.cat);
  const focus = evaluated
    .filter((c) => c.percentage < 60)
    .map((c) => c.cat);

  const parts = [
    `You scored ${percentage}% across ${evaluated.length} capability areas based on your responses to generated workplace scenarios.`,
  ];
  if (strong.length) {
    parts.push(`Strongest areas in this attempt: ${strong.join(', ')}.`);
  }
  if (focus.length) {
    parts.push(`Areas to practice further: ${focus.join(', ')}.`);
  }
  parts.push(
    'Note: This evaluates judgment on simulated workplace scenarios and is not a clinical or personality test.'
  );
  return parts.join(' ');
}

export async function generateAssessment(req, res, next) {
  try {
    const employee = await getOrCreateEmployee(req);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    const recentAssessments = await Assessment.find({ employeeId: employee._id })
      .sort({ createdAt: -1 })
      .limit(2)
      .select('questions.question')
      .lean();

    const avoidQuestions = recentAssessments
      .flatMap((a) => (a.questions || []).map((q) => q.question))
      .slice(0, 12);

    const { questions, modelUsed } = await generateAIAssessment({
      employeeProfile: employee,
      avoidQuestions,
    });

    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);

    const assessment = await Assessment.create({
      employeeId: employee._id,
      userId: req.user.id,
      questions,
      personalizationContext: {
        designation: employee.designation || '',
        department: employee.department || '',
        experience: employee.experience ?? 0,
        skills: employee.skills || [],
      },
      modelUsed,
      status: 'in_progress',
      expiresAt,
    });

    const sanitizedQuestions = assessment.questions.map((q) => ({
      _id: q._id,
      category: q.category,
      difficulty: q.difficulty,
      question: q.question,
      options: q.options,
    }));

    res.status(201).json({
      assessment: {
        _id: assessment._id,
        totalQuestions: sanitizedQuestions.length,
        estimatedMinutes: Math.max(10, Math.round(sanitizedQuestions.length * 0.85)),
        expiresAt: assessment.expiresAt,
        createdAt: assessment.createdAt,
        questions: sanitizedQuestions,
      },
    });
  } catch (e) {
    next(e);
  }
}

export async function submitAssessment(req, res, next) {
  try {
    const employee = await getOrCreateEmployee(req);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    const { assessmentId, answers } = req.body;
    if (!assessmentId || !mongoose.Types.ObjectId.isValid(assessmentId)) {
      return res.status(400).json({ message: 'Valid assessmentId is required' });
    }

    const assessment = await Assessment.findOne({
      _id: assessmentId,
      employeeId: employee._id,
    });
    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found' });
    }
    if (assessment.status === 'completed') {
      return res.status(409).json({ message: 'This assessment has already been submitted' });
    }
    if (assessment.expiresAt && assessment.expiresAt < new Date()) {
      assessment.status = 'expired';
      await assessment.save();
      return res
        .status(400)
        .json({ message: 'This assessment has expired. Please start a new assessment.' });
    }

    // Normalize submitted answers into Map<questionId, selectedOption>
    const answerMap = new Map();
    if (Array.isArray(answers)) {
      for (const entry of answers) {
        if (!entry || !entry.questionId) continue;
        answerMap.set(String(entry.questionId), Number(entry.selectedOption));
      }
    } else if (answers && typeof answers === 'object') {
      for (const [qId, opt] of Object.entries(answers)) {
        answerMap.set(String(qId), Number(opt));
      }
    } else {
      return res.status(400).json({ message: 'Answers must be provided' });
    }

    const validIds = new Set(assessment.questions.map((q) => q._id.toString()));
    for (const submittedId of answerMap.keys()) {
      if (!validIds.has(submittedId)) {
        return res
          .status(400)
          .json({ message: 'Invalid question ID submitted for this assessment' });
      }
    }

    if (answerMap.size !== assessment.questions.length) {
      return res
        .status(400)
        .json({ message: 'Please answer all questions before submitting' });
    }

    const categoryTotals = {};
    for (const cat of ASSESSMENT_CATEGORIES) {
      categoryTotals[cat] = { correct: 0, total: 0, percentage: 0 };
    }

    let correctAnswers = 0;
    const responses = [];
    const breakdown = [];

    for (const q of assessment.questions) {
      const qId = q._id.toString();
      const selectedOption = answerMap.get(qId);
      if (!Number.isInteger(selectedOption) || selectedOption < 0 || selectedOption > 3) {
        return res.status(400).json({ message: 'Each answer must be an option index from 0 to 3' });
      }

      const isCorrect = selectedOption === q.correctAnswer;
      if (isCorrect) correctAnswers += 1;

      if (!categoryTotals[q.category]) {
        categoryTotals[q.category] = { correct: 0, total: 0, percentage: 0 };
      }
      categoryTotals[q.category].total += 1;
      if (isCorrect) categoryTotals[q.category].correct += 1;

      responses.push({
        questionId: q._id,
        category: q.category,
        selectedOption,
        isCorrect,
      });

      breakdown.push({
        questionId: q._id,
        category: q.category,
        difficulty: q.difficulty,
        question: q.question,
        options: q.options,
        selectedOption,
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanation: q.explanation || '',
      });
    }

    for (const cat of Object.keys(categoryTotals)) {
      const entry = categoryTotals[cat];
      entry.percentage = entry.total > 0 ? Math.round((entry.correct / entry.total) * 100) : 0;
    }

    const totalQuestions = assessment.questions.length;
    const percentage = Math.round((correctAnswers / totalQuestions) * 100);
    const summary = buildPerformanceSummary(categoryTotals, percentage);
    const completedAt = new Date();

    const savedResult = await AssessmentResult.create({
      employeeId: employee._id,
      userId: req.user.id,
      assessmentId: assessment._id,
      totalQuestions,
      correctAnswers,
      percentage,
      categoryScores: categoryTotals,
      responses,
      summary,
      completedAt,
    });

    assessment.status = 'completed';
    await assessment.save();

    // Sync real category scores onto Employee for Candidate Comparison
    const employeeScores = {};
    for (const [cat, stats] of Object.entries(categoryTotals)) {
      if (stats.total > 0) {
        employeeScores[cat] = stats.percentage;
      }
    }
    employee.assessmentScores = employeeScores;
    employee.assessmentSummary = {
      score: correctAnswers,
      total: totalQuestions,
      percentage,
      completedAt,
    };
    await employee.save();

    res.status(201).json({
      result: {
        _id: savedResult._id,
        assessmentId: savedResult.assessmentId,
        totalQuestions,
        correctAnswers,
        percentage,
        categoryScores: categoryTotals,
        summary,
        completedAt,
        breakdown,
      },
    });
  } catch (e) {
    next(e);
  }
}

export async function getAssessmentHistory(req, res, next) {
  try {
    const employee = await getOrCreateEmployee(req);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    const history = await AssessmentResult.find({ employeeId: employee._id })
      .sort({ completedAt: -1 })
      .select(
        '_id assessmentId totalQuestions correctAnswers percentage categoryScores summary completedAt'
      )
      .lean();

    res.json({ history });
  } catch (e) {
    next(e);
  }
}
