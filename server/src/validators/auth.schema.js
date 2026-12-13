import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72).regex(/[A-Za-z]/, 'Password must contain at least one letter.')
    .regex(/\d/, 'Password must contain at least one digit.')
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1)
}).strict();
