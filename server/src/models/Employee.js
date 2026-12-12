import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    employeeId: { type: String, trim: true },
    fullName: { type: String, required: true, trim: true },
    designation: { type: String, trim: true, default: '' },
    department: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    experience: { type: Number, default: 0, min: 0 },
    skills: { type: [String], default: [] },
    resume: { type: String, trim: true, default: '' },
    availability: { type: Number, default: 100, min: 0, max: 100 },
    bio: { type: String, trim: true, default: '' },
    profileImage: { type: String, trim: true, default: '' },
    projects: { type: [String], default: [] },
    certifications: { type: [String], default: [] },
    assessmentScores: { type: mongoose.Schema.Types.Mixed, default: {} },
    assessmentSummary: {
      score: { type: Number, default: null },
      total: { type: Number, default: null },
      percentage: { type: Number, default: null },
      completedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

employeeSchema.index({ employeeId: 1 }, { unique: true, sparse: true });
employeeSchema.index({ companyId: 1, department: 1 });
employeeSchema.index({ companyId: 1, availability: -1 });
employeeSchema.index({ companyId: 1, skills: 1 });

export default mongoose.model('Employee', employeeSchema);
