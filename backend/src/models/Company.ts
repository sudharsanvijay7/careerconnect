import { Schema, model } from 'mongoose';

const companySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150, unique: true },
    logo: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      storage: { type: String, enum: ['cloudinary', 'local'], default: 'local' },
    },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    website: { type: String, trim: true, maxlength: 300, default: '' },
    industry: { type: String, trim: true, maxlength: 120, default: '' },
    location: { type: String, trim: true, maxlength: 150, default: '' },
    size: { type: String, trim: true, maxlength: 60, default: '' },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true },
);

export const Company = model('Company', companySchema);
