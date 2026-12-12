import mongoose from 'mongoose';

const projectRoleSchema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true },
    skills: { type: [String], default: [] },
    level: { type: String, trim: true, default: 'intermediate' },
    allocation: { type: Number, default: 50, min: 0, max: 100 },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['active', 'planned', 'completed'],
      default: 'active',
      index: true,
    },
    weeks: { type: Number, default: 8, min: 1 },
    requiredSkills: { type: [String], default: [] },
    roles: { type: [projectRoleSchema], default: [] },
  },
  { timestamps: true }
);

projectSchema.index({ companyId: 1, status: 1 });

export default mongoose.model('Project', projectSchema);
