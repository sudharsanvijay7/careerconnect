import { Schema, model } from 'mongoose';

const savedJobSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    job: { type: Schema.Types.ObjectId, ref: 'Job', required: true },
  },
  { timestamps: true },
);

savedJobSchema.index({ user: 1, job: 1 }, { unique: true });

export const SavedJob = model('SavedJob', savedJobSchema);
