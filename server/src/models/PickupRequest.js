import mongoose from 'mongoose';

export const STATUSES = ['pending', 'confirmed', 'collected', 'rejected'];
/** Statuses that hold a place in a slot. collected / rejected release it. */
export const ACTIVE_STATUSES = ['pending', 'confirmed'];

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { _id: false }
);

const requestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },   // owner (replaces the PHP owner_token)
    slot: { type: mongoose.Schema.Types.ObjectId, ref: 'Slot', required: true, index: true },
    // Snapshot of the slot at booking time: makes filtering/aggregation cheap and keeps history readable.
    zone: { type: String, required: true },
    day: { type: String, required: true },
    timeRange: { type: String, required: true },

    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 60 },
    phone: { type: String, required: true, match: /^03\d{9}$/ },
    address: { type: String, required: true, trim: true, minlength: 8, maxlength: 120 },
    materials: { type: [String], validate: (v) => v.length > 0 },
    weight: { type: Number, required: true, min: 1, max: 200 },
    credit: { type: Number, required: true, min: 0 },
    notes: { type: String, trim: true, maxlength: 200, default: '' },

    status: { type: String, enum: STATUSES, default: 'pending', required: true },
    active: { type: Boolean, default: true },   // true while status is pending/confirmed
    statusHistory: { type: [historySchema], default: [] },
  },
  { timestamps: true }
);

requestSchema.index({ user: 1, createdAt: -1 });
requestSchema.index({ status: 1, createdAt: -1 });
requestSchema.index({ zone: 1 });
// Safety nets for the Assignment 1/2 rules, enforced atomically by MongoDB for ACTIVE requests only:
requestSchema.index({ phone: 1, slot: 1 }, { unique: true, partialFilterExpression: { active: true }, name: 'one_active_request_per_phone_per_slot' });
requestSchema.index({ phone: 1, day: 1 }, { unique: true, partialFilterExpression: { active: true }, name: 'one_active_request_per_phone_per_day' });

export const PickupRequest = mongoose.model('PickupRequest', requestSchema);
