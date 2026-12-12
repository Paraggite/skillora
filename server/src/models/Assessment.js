import mongoose from 'mongoose';

export const ASSESSMENT_CATEGORIES = [
  'Communication',
  'Leadership',
  'Problem Solving',
  'Teamwork',
  'Decision Making',
  'Adaptability',
  'Analytical Thinking',
  'Accountability',
];

const questionSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ASSESSMENT_CATEGORIES,
    required: true,
  },
  question: {
    type: String,
    required: true,
    trim: true,
  },
  options: {
    type: [String],
    required: true,
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length === 4,
      message: 'Each question must have exactly 4 options',
    },
  },
  correctAnswer: {
    type: Number,
    required: true,
    min: 0,
    max: 3,
  },
  explanation: {
    type: String,
    trim: true,
    default: '',
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium',
  },
});

const assessmentSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    questions: {
      type: [questionSchema],
      required: true,
    },
    personalizationContext: {
      designation: { type: String, default: '' },
      department: { type: String, default: '' },
      experience: { type: Number, default: 0 },
      skills: { type: [String], default: [] },
    },
    modelUsed: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed', 'expired'],
      default: 'in_progress',
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Assessment', assessmentSchema);
