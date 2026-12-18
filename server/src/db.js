import mongoose from 'mongoose';
import { config } from './config.js';

mongoose.set('strictQuery', true);

export async function connectDb(uri = config.mongoUri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  // Build indexes (unique email, partial unique indexes that stop double bookings) before serving traffic.
  await mongoose.syncIndexes();
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.disconnect();
}

/**
 * Serverless (Vercel) connection: reused across invocations of a warm function and never calls
 * syncIndexes() per request. Indexes are built once by `npm run seed` (or any run of connectDb()).
 */
const cache = (globalThis.__greenloopMongo ??= { promise: null });

export function connectDbServerless(uri = config.mongoUri) {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose.connection);
  cache.promise ??= mongoose
    .connect(uri, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5, bufferCommands: false })
    .then(() => mongoose.connection)
    .catch((err) => { cache.promise = null; throw err; });   // let the next request retry
  return cache.promise;
}
