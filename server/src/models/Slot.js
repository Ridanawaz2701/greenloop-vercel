import mongoose from 'mongoose';

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const slotSchema = new mongoose.Schema(
  {
    zone: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    day: { type: String, required: true, enum: DAYS },
    timeRange: { type: String, required: true, trim: true, match: /^\d{2}:\d{2}\s?[–-]\s?\d{2}:\d{2}$/ },
    capacity: { type: Number, required: true, min: 1, max: 100, validate: Number.isInteger },
    // Places already taken (places booked outside the app + active requests). Changed only with atomic $inc.
    booked: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
    maxKg: { type: Number, required: true, min: 1, max: 200, validate: Number.isInteger },
    materials: {
      type: [String],
      validate: { validator: (v) => Array.isArray(v) && v.length > 0, message: 'Choose at least one accepted material.' },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: false,
      transform(_doc, ret) {
        ret.id = String(ret._id);
        ret.spaceLeft = Math.max(0, ret.capacity - ret.booked);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

slotSchema.index({ zone: 1, day: 1, timeRange: 1 }, { unique: true });
slotSchema.index({ day: 1 });

export const Slot = mongoose.model('Slot', slotSchema);
