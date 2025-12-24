// lib/db/index.ts
import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

config({ path: '.env.local' }); // تحميل متغيرات البيئة

const connectionString = process.env.DATABASE_URL!;

// نستخدم postgres-js لأنه الأسرع في بيئة Serverless
const client = postgres(connectionString, { prepare: false });

export const db = drizzle(client, { schema });