import { Schema, model } from 'mongoose';
import { APPLICATION_STATUSES } from '../types';

const applicationSchema = new Schema(
  {
    job: { type: Schema.Types.ObjectId, ref: 'Job', required: true },
    applicant: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recruiter: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    coverLetter: { type: String, trim: true, maxlength: 5000, default: '' },
    resume: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      size: { type: Number, default: 0 },
      storage: { type: String, enum: ['cloudinary', 'local'], default: 'local' },
    },
    status: { type: String, enum: APPLICATION_STATUSES, default: 'Applied' },
    statusHistory: {
      type: [
        new Schema(
          { status: String, changedAt: { type: Date, default: Date.now } },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { timestamps: true },
);

// A job seeker can apply to a given job only once
applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });
applicationSchema.index({ status: 1 });

export const Application = model('Application', applicationSchema);
