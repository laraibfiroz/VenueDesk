import mongoose from 'mongoose';
import { config } from './env.js';

export async function connectDb() {
  await mongoose.connect(config.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
