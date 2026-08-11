import { z } from 'zod';

const envSchema = z.object({
  PORT: z.string().default('3000'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(1, 'JWT_SECRET is required'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default('mock-cloud'),
  CLOUDINARY_API_KEY: z.string().optional().default('mock-key'),
  CLOUDINARY_API_SECRET: z.string().optional().default('mock-secret'),
  CLOUDINARY_UPLOAD_PRESET: z.string().optional(),
});

function parseEnv() {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('❌ CRITICAL: Invalid Environment Variables in Serverless Environment:');
    console.error(JSON.stringify(result.error.format(), null, 2));
    throw new Error(`Environment validation failed: ${result.error.issues.map(i => i.path.join('.')).join(', ')}`);
  }
  return result.data;
}

export const env = parseEnv();
