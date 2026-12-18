import mongoose from 'mongoose';

const materialSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true, lowercase: true },
  label: { type: String, required: true, trim: true },
  ratePerKg: { type: Number, required: true, min: 1 },   // Rs per kg
  sortOrder: { type: Number, default: 0 },
});

export const Material = mongoose.model('Material', materialSchema);
