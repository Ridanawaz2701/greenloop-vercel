import { z } from 'zod';
import { DAYS } from '../models/Slot.js';
import { STATUSES } from '../models/PickupRequest.js';

const text = (min, max, msg) =>
  z.string({ required_error: msg, invalid_type_error: msg }).trim().min(min, msg).max(max, msg);

const objectId = (msg) => z.string({ required_error: msg, invalid_type_error: msg }).regex(/^[0-9a-fA-F]{24}$/, msg);

/** JSON may carry "12" or 12; reject anything else (arrays, objects, null, booleans). */
const numeric = (v) => (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : v);

/* ---------- Auth ---------- */
export const registerSchema = z.object({
  name: text(3, 60, 'Enter your full name (3 to 60 characters).'),
  email: z.string({ required_error: 'Enter a valid email address.', invalid_type_error: 'Enter a valid email address.' })
    .trim().toLowerCase().email('Enter a valid email address.').max(120, 'Enter a valid email address.'),
  password: z.string({ required_error: 'Choose a password.', invalid_type_error: 'Choose a password.' })
    .min(8, 'Use at least 8 characters.')
    .max(72, 'Use at most 72 characters.')
    .regex(/[A-Za-z]/, 'Include at least one letter.')
    .regex(/\d/, 'Include at least one number.'),
});   // unknown keys such as "role" are stripped: nobody can register as a coordinator

export const loginSchema = z.object({
  email: z.string({ required_error: 'Enter your email.', invalid_type_error: 'Enter your email.' }).trim().toLowerCase().min(3, 'Enter your email.').max(120, 'Enter your email.'),
  password: z.string({ required_error: 'Enter your password.', invalid_type_error: 'Enter your password.' }).min(1, 'Enter your password.').max(72, 'Enter your password.'),
});

/* ---------- Pickup requests ---------- */
export const requestSchema = z.object({
  name: text(3, 60, 'Enter your full name (3 to 60 characters).'),
  phone: z.string({ required_error: 'Enter a valid mobile number like 0300-1234567.', invalid_type_error: 'Enter a valid mobile number like 0300-1234567.' })
    .trim().regex(/^03\d{2}-?\d{7}$/, 'Enter a valid mobile number like 0300-1234567.').transform((s) => s.replace('-', '')),
  address: text(8, 120, 'Enter a pickup address (8 to 120 characters).'),
  slotId: objectId('Choose a pickup slot.'),
  materials: z.array(z.string({ invalid_type_error: 'One or more materials are not recognised.' }),
    { required_error: 'Select at least one material.', invalid_type_error: 'Select at least one material.' })
    .min(1, 'Select at least one material.').max(10, 'One or more materials are not recognised.')
    .transform((a) => [...new Set(a)]),
  weight: z.preprocess(numeric, z.number({ required_error: 'Estimated weight must be a number between 1 and 200 kg.', invalid_type_error: 'Estimated weight must be a number between 1 and 200 kg.' })
    .min(1, 'Estimated weight must be a number between 1 and 200 kg.').max(200, 'Estimated weight must be a number between 1 and 200 kg.')
    .transform((n) => Math.round(n * 10) / 10)),
  notes: z.preprocess((v) => (v === null || v === undefined ? '' : v),
    z.string({ invalid_type_error: 'Notes must be text of at most 200 characters.' }).trim().max(200, 'Notes must be text of at most 200 characters.')),
});

export const statusChangeSchema = z.object({
  status: z.enum(['confirmed', 'collected', 'rejected'], { errorMap: () => ({ message: 'Choose confirmed, collected or rejected.' }) }),
  note: z.preprocess((v) => (v === null || v === undefined ? '' : v),
    z.string({ invalid_type_error: 'The note must be text of at most 200 characters.' }).trim().max(200, 'The note must be text of at most 200 characters.')),
});

/* ---------- Slots (coordinator) ---------- */
export const slotSchema = z.object({
  zone: text(2, 60, 'Enter a zone name (2 to 60 characters).'),
  day: z.enum(DAYS, { errorMap: () => ({ message: 'Choose a day from Monday to Saturday.' }) }),
  timeRange: z.string({ required_error: 'Use a time range like 09:00–11:00.', invalid_type_error: 'Use a time range like 09:00–11:00.' })
    .trim().regex(/^\d{2}:\d{2}\s?[–-]\s?\d{2}:\d{2}$/, 'Use a time range like 09:00–11:00.')
    .transform((s) => s.replace(/\s?-\s?/, '–').replace(/\s/g, '')),
  capacity: z.preprocess(numeric, z.number({ invalid_type_error: 'Capacity must be a whole number from 1 to 100.', required_error: 'Capacity must be a whole number from 1 to 100.' })
    .int('Capacity must be a whole number from 1 to 100.').min(1, 'Capacity must be a whole number from 1 to 100.').max(100, 'Capacity must be a whole number from 1 to 100.')),
  maxKg: z.preprocess(numeric, z.number({ invalid_type_error: 'Max load must be a whole number from 1 to 200 kg.', required_error: 'Max load must be a whole number from 1 to 200 kg.' })
    .int('Max load must be a whole number from 1 to 200 kg.').min(1, 'Max load must be a whole number from 1 to 200 kg.').max(200, 'Max load must be a whole number from 1 to 200 kg.')),
  materials: z.array(z.string(), { required_error: 'Choose at least one accepted material.', invalid_type_error: 'Choose at least one accepted material.' })
    .min(1, 'Choose at least one accepted material.').transform((a) => [...new Set(a)]),
});

/* ---------- Query strings (invalid values -> 400) ---------- */
const qText = (max) => z.string().trim().max(max).optional();
export const slotQuerySchema = z.object({
  zone: qText(60), day: qText(15), material: qText(30), q: qText(60),
  available: z.enum(['1', '0', 'true', 'false']).optional(),
});
export const requestQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  zone: qText(60), q: qText(60),
  slot: objectId('Invalid slot id.').optional(),
  page: z.coerce.number().int().min(1).max(10000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});
