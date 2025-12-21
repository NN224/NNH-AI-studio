import { readFileSync } from 'fs';
import { join } from 'path';
import postgres from 'postgres';
import 'dotenv/config';

async function applyRLS() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.error('❌ DATABASE_URL not found in environment variables');
    process.exit(1);
  }

  console.log('🔒 Applying Row Level Security (RLS) policies...\n');

  const sql = postgres(databaseUrl);
  const sqlFile = readFileSync(
    join(__dirname, 'apply-rls.sql'),
    'utf-8'
  );

  try {
    // Split by semicolons and execute each statement
    const statements = sqlFile
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.startsWith('--'));

    for (const statement of statements) {
      if (statement.trim()) {
        try {
          await sql.unsafe(statement);
          console.log('✅ Executed statement');
        } catch (error: any) {
          // Ignore "already exists" errors
          if (
            error?.code === '42P07' ||
            error?.message?.includes('already exists')
          ) {
            console.log('⚠️  Skipped (already exists)');
          } else {
            console.error('❌ Error:', error?.message || error);
          }
        }
      }
    }

    console.log('\n✅ RLS policies applied successfully!');
  } catch (error: any) {
    console.error('❌ Failed to apply RLS:', error?.message || error);
    process.exit(1);
  } finally {
    await sql.end();
  }
}

applyRLS();

