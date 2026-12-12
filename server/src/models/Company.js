import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    companyName: { type: String, required: true, trim: true, index: true },
    industry: { type: String, trim: true, default: '' },
    companySize: { type: String, trim: true, default: '' },
    website: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    logo: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Company', companySchema);
