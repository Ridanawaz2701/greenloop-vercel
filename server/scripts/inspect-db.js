// npm run inspect  -> prints what MongoDB holds: collections, document counts, indexes and one sample document each.
import mongoose from 'mongoose';
import { config } from '../src/config.js';
import { connectDb, disconnectDb } from '../src/db.js';
import '../src/models/User.js';
import '../src/models/Material.js';
import '../src/models/Slot.js';
import '../src/models/PickupRequest.js';

await connectDb();
const db = mongoose.connection.db;
console.log(`database: ${mongoose.connection.name}  (${config.mongoUri.replace(/\/\/[^@]*@/, '//***@')})\n`);

for (const c of ['users', 'materials', 'slots', 'pickuprequests']) {
  const col = db.collection(c);
  const n = await col.countDocuments();
  const idx = (await col.indexes()).map((i) => `${i.name}${i.unique ? ' (unique)' : ''}${i.partialFilterExpression ? ' (partial: active=true)' : ''}`);
  console.log(`== ${c}: ${n} documents`);
  console.log(`   indexes: ${idx.join(', ')}`);
  const sample = await col.findOne(c === 'pickuprequests' ? { status: 'confirmed' } : c === 'users' ? { role: 'resident' } : {});
  if (sample?.passwordHash) sample.passwordHash = `${sample.passwordHash.slice(0, 20)}… (bcrypt hash, ${sample.passwordHash.length} chars)`;
  console.log(JSON.stringify(sample, null, 2).split('\n').map((l) => `   ${l}`).join('\n'), '\n');
}
await disconnectDb();
