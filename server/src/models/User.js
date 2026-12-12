import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['employee', 'company'], default: 'employee', index: true },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
