import mongoose from 'mongoose';

export const ROLES = ['resident', 'coordinator'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 60 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120, unique: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'resident', required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;   // never leaves the server
        return ret;
      },
    },
  }
);

export const User = mongoose.model('User', userSchema);
