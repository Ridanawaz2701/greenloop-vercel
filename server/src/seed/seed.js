// npm run seed  -> wipes the GreenLoop collections and loads the demo data.
import { config } from '../config.js';
import { connectDb, disconnectDb } from '../db.js';
import { seedDatabase } from './data.js';

if (config.isProd && process.env.SEED_ALLOW_PRODUCTION !== 'true') {
  console.error('Refusing to wipe a production database. Set SEED_ALLOW_PRODUCTION=true if you really mean it.');
  process.exit(1);
}
await connectDb();
const r = await seedDatabase({ withRequests: !process.argv.includes('--no-requests') });
console.log(`Seeded ${r.materials} materials, ${r.slots} slots, ${r.users} demo accounts (password from SEED_PASSWORD, default in .env.example).`);
await disconnectDb();
