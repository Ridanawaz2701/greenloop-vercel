import { ZodError } from 'zod';

/** An error that is safe to show to the client. */
export class ApiError extends Error {
  constructor(status, message, { errors = {}, code = 'error' } = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
}

export const badRequest = (msg, o) => new ApiError(400, msg, { code: 'bad_request', ...o });
export const unauthorized = (msg = 'Please log in to continue.') => new ApiError(401, msg, { code: 'unauthenticated' });
export const forbidden = (msg = 'You do not have permission to do that.') => new ApiError(403, msg, { code: 'forbidden' });
export const notFound = (msg = 'Not found.') => new ApiError(404, msg, { code: 'not_found' });
export const conflict = (msg, o) => new ApiError(409, msg, { code: 'conflict', ...o });
export const invalid = (errors, msg = 'Please fix the highlighted problems.') =>
  new ApiError(422, msg, { errors, code: 'validation' });

/** Turns a zod error into { field: firstMessage }. */
export function zodToFields(err) {
  const out = {};
  for (const issue of err.issues) {
    const key = issue.path.length ? String(issue.path[0]) : '_';
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/** Validates input with a zod schema; throws a 422 ApiError listing the problems per field. */
export function parse(schema, data) {
  const r = schema.safeParse(data ?? {});
  if (!r.success) throw invalid(zodToFields(r.error));
  return r.data;
}

export function notFoundHandler(req, res) {
  res.status(404).json({ ok: false, code: 'not_found', message: `No route for ${req.method} ${req.originalUrl.split('?')[0]}.`, errors: {} });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ ok: false, code: err.code, message: err.message, errors: err.errors });
  }
  if (err instanceof ZodError) {
    return res.status(422).json({ ok: false, code: 'validation', message: 'Please fix the highlighted problems.', errors: zodToFields(err) });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, code: 'bad_request', message: 'The request body is not valid JSON.', errors: {} });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ ok: false, code: 'too_large', message: 'The request body is too large.', errors: {} });
  }
  if (err?.name === 'CastError') {
    return res.status(400).json({ ok: false, code: 'bad_request', message: 'That id is not valid.', errors: {} });
  }
  if (err?.name === 'ValidationError' && err.errors) {
    const fields = {};
    for (const [k, v] of Object.entries(err.errors)) fields[k] = v.message;
    return res.status(422).json({ ok: false, code: 'validation', message: 'Please fix the highlighted problems.', errors: fields });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ ok: false, code: 'conflict', message: 'That record already exists.', errors: {} });
  }
  console.error('[GreenLoop] Unhandled error:', err);   // details stay in the server log
  res.status(500).json({ ok: false, code: 'server', message: 'Something went wrong on the server. Please try again.', errors: {} });
}

export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
