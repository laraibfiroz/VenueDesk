import { config } from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { User } from '../src/models/User.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run make-coordinator -- someone@example.com');
  process.exit(1);
}

await connectDb();
const user = await User.findOne({ email });
if (!user) {
  console.log(`User not found: ${email}`);
  await disconnectDb();
  process.exit(0);
}
user.role = 'coordinator';
await user.save();
console.log(`Promoted ${email} to coordinator.`);
await disconnectDb();
