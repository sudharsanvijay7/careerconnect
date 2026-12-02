import { Schema, model } from 'mongoose';
import { APPROVAL_STATUSES, EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, JOB_CATEGORIES } from '../types';

const jobSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    company: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    postedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    responsibilities: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    skills: { type: [String], default: [] },
    benefits: { type: [String], default: [] },
    category: { type: String, enum: JOB_CATEGORIES, required: true, index: true },
    location: { type: String, required: true, trim: true, maxlength: 150 },
    employmentType: { type: String, enum: EMPLOYMENT_TYPES, required: true },
    experienceLevel: { type: String, enum: EXPERIENCE_LEVELS, required: true },
    salaryMin: { type: Number, min: 0, default: 0 },
    salaryMax: { type: Number, min: 0, default: 0 },
    currency: { type: String, default: 'USD', maxlength: 6 },
    deadline: { type: Date },
    isActive: { type: Boolean, default: true },
    approvalStatus: { type: String, enum: APPROVAL_STATUSES, default: 'approved' },
    adminNote: { type: String, default: '', maxlength: 500 },
  },
  { timestamps: true },
);

jobSchema.index({ isActive: 1, approvalStatus: 1, createdAt: -1 });
jobSchema.index({ employmentType: 1 });
jobSchema.index({ experienceLevel: 1 });

export const Job = model('Job', jobSchema);
