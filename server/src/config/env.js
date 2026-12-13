import 'dotenv/config';
import { z } from 'zod';
import { IANAZone } from 'luxon';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  CLIENT_URL: z.string().url(),
  APP_TIMEZONE: z.string().refine((zone) => IANAZone.isValidZone(zone), 'Must be a valid IANA timezone'),
  MAX_BOOKING_HOURS: z.coerce.number().int().positive().default(8),
  MIN_LEAD_MINUTES: z.coerce.number().int().nonnegative().default(30),
  MAX_ADVANCE_DAYS: z.coerce.number().int().positive().default(60)
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const lines = parsed.error.issues.map((issue) => `- ${issue.path.join('.')}: ${issue.message}`);
  console.error(`Invalid server environment:\n${lines.join('\n')}`);
  process.exit(1);
}

export const config = Object.freeze(parsed.data);
