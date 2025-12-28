import 'dotenv/config';
import { db } from '../lib/db';
import { sql } from 'drizzle-orm';

async function addSpecialHoursColumn() {
  try {
    console.log('Checking for special_hours column...');
    
    // Check if column exists
    const result = await db.execute(sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'locations' 
      AND column_name = 'special_hours'
    `);
    
    console.log('Query result:', result, 'Type:', typeof result, Array.isArray(result) ? 'array' : 'not array');

    const rows = Array.isArray(result) ? result : [];

    if (rows.length > 0) {
      console.log('✅ Column special_hours already exists');
    } else {
      console.log('Adding special_hours column...');
      await db.execute(sql`ALTER TABLE locations ADD COLUMN IF NOT EXISTS special_hours jsonb`);
      console.log('✅ Column special_hours added successfully');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

addSpecialHoursColumn();
