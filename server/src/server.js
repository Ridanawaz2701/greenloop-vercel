import { createApp } from './app.js';
import { config } from './config.js';
import { connectDb } from './db.js';
import { Material } from './models/Material.js';
import { seedDatabase } from './seed/data.js';

try {
  await connectDb();
  console.log(`[db] connected to ${config.mongoUri.replace(/\/\/[^@]*@/, '//***@')}`);
  // Optional: fill an empty database with the demo data (used for the hosted demo).
  if (config.autoSeed && (await Material.estimatedDocumentCount()) === 0) {
    await seedDatabase();
    console.log('[seed] empty database filled with demo data');
  }
  createApp().listen(config.port, () => console.log(`[server] GreenLoop on http://localhost:${config.port} (${config.env})`));
} catch (err) {
  console.error('[server] could not start:', err.message);
  process.exit(1);
}
