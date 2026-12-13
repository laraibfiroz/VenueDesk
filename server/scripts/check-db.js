import { config } from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/config/db.js';

try {
  await connectDb();
  console.log('Database connection OK.');
  await disconnectDb();
} catch (error) {
  console.error(`Database connection failed: ${error.message}`);
  process.exit(1);
}
