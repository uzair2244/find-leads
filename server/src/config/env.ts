import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('5000'),
  MONGODB_URI: z.string().default('mongodb://localhost:27017/findlead'),
  JWT_SECRET: z.string().min(10),
  JWT_EXPIRES_IN: z.string().default('7d'),
  ORS_API_KEY: z.string().default(''),
  SMTP_EMAIL: z.string().email('Valid Gmail is required'),
  SMTP_APP_PASSWORD: z.string().min(1, 'SMTP app password is required'),
  GROQ_API_KEY: z.string().min(1, 'Groq API key is required'),
  SENDER_NAME: z.string().default('Uzair Shahid'),
  SENDER_PORTFOLIO: z.string().default('https://uzair-shahid.vercel.app/'),
});

export const env = envSchema.parse(process.env);
