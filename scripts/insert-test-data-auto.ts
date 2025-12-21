import postgres from 'postgres';
import 'dotenv/config';

const USER_ID = 'c7f73832-23c0-47f4-ada2-803631a4572a';
const USER_EMAIL = 'info@nnh.ae';

async function insertTestData() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.error('❌ DATABASE_URL not found in environment variables');
    process.exit(1);
  }

  console.log('🚀 Starting test data insertion...\n');
  console.log(`📋 User ID: ${USER_ID}`);
  console.log(`📧 Email: ${USER_EMAIL}\n`);

  const sql = postgres(databaseUrl);

  try {
    await sql.begin(async (sql) => {
      // 1. Insert/Update Profile
      console.log('1️⃣  Inserting/updating profile...');
      // Check if profile exists by ID or email
      const existingById = await sql`
        SELECT id FROM profiles WHERE id = ${USER_ID} LIMIT 1
      `;
      const existingByEmail = await sql`
        SELECT id FROM profiles WHERE email = ${USER_EMAIL} LIMIT 1
      `;
      
      if (existingById.length > 0) {
        // Profile exists with this ID, just update
        await sql`
          UPDATE profiles 
          SET full_name = 'Test User', email = ${USER_EMAIL}
          WHERE id = ${USER_ID}
        `;
        console.log('   ✅ Profile updated (existing ID)\n');
      } else {
        // Profile doesn't exist with this ID
        if (existingByEmail.length > 0 && existingByEmail[0]) {
          // Profile exists with this email but different ID
          // Delete old data first (cascade will handle related records)
          const oldId = existingByEmail[0].id;
          console.log(`   ⚠️  Profile exists with different ID: ${oldId}`);
          console.log('   🗑️  Deleting old profile and related data...');
          await sql`DELETE FROM profiles WHERE id = ${oldId}`;
          console.log('   ✅ Old profile deleted');
        }
        
        // Insert new profile (only if not already updated above)
        await sql`
          INSERT INTO profiles (id, email, full_name, avatar_url)
          VALUES (${USER_ID}, ${USER_EMAIL}, 'Test User', NULL)
          ON CONFLICT (id) DO UPDATE
          SET full_name = EXCLUDED.full_name, email = EXCLUDED.email
        `;
        console.log('   ✅ Profile inserted/updated\n');
      }

      // 2. Insert GMB Account
      console.log('2️⃣  Inserting GMB account...');
      const accountResult = await sql`
        INSERT INTO gmb_accounts (profile_id, account_name, account_number, is_active)
        VALUES (${USER_ID}, 'Test Business Account', 'test-account-123', 'true')
        ON CONFLICT (account_number) DO UPDATE
        SET account_name = EXCLUDED.account_name, is_active = EXCLUDED.is_active
        RETURNING id
      `;
      const account = accountResult[0];
      if (!account) {
        throw new Error('Failed to insert GMB account');
      }
      console.log(`   ✅ GMB account inserted/updated (ID: ${account.id})\n`);

      // 3. Insert Location
      console.log('3️⃣  Inserting location...');
      const locationResult = await sql`
        INSERT INTO gmb_locations (
          account_id, location_name, location_id, address, city, state, country,
          postal_code, phone, rating, total_reviews, is_active
        )
        VALUES (
          ${account.id}, 'Test Restaurant', 'test-location-456',
          '123 Main Street', 'Dubai', 'Dubai', 'United Arab Emirates',
          '12345', '+971501234567', 4.5, 10, 'true'
        )
        ON CONFLICT (location_id) DO UPDATE
        SET location_name = EXCLUDED.location_name, rating = EXCLUDED.rating
        RETURNING id
      `;
      const location = locationResult[0];
      if (!location) {
        throw new Error('Failed to insert location');
      }
      console.log(`   ✅ Location inserted/updated (ID: ${location.id})\n`);

      // 4. Insert Review
      console.log('4️⃣  Inserting review...');
      await sql`
        INSERT INTO gmb_reviews (
          location_id, review_id, reviewer_name, rating, comment, review_time, is_hidden
        )
        VALUES (
          ${location.id}, 'test-review-789', 'John Doe', 5,
          'Great food and excellent service! Highly recommended.',
          NOW() - INTERVAL '2 days', 'false'
        )
        ON CONFLICT (review_id) DO UPDATE
        SET comment = EXCLUDED.comment, rating = EXCLUDED.rating
      `;
      console.log('   ✅ Review inserted/updated\n');

      // 5. Insert Question
      console.log('5️⃣  Inserting question...');
      await sql`
        INSERT INTO gmb_questions (
          location_id, question_id, question, questioner_name, question_time, is_active
        )
        VALUES (
          ${location.id}, 'test-question-101', 'What are your opening hours?',
          'Jane Smith', NOW() - INTERVAL '5 days', 'true'
        )
        ON CONFLICT (question_id) DO UPDATE
        SET question = EXCLUDED.question, is_active = EXCLUDED.is_active
      `;
      console.log('   ✅ Question inserted/updated\n');
    });

    console.log('🎉 All test data inserted successfully!');
    console.log('\n📊 Summary:');
    console.log('   ✅ 1 Profile');
    console.log('   ✅ 1 GMB Account');
    console.log('   ✅ 1 Location');
    console.log('   ✅ 1 Review');
    console.log('   ✅ 1 Question');
    console.log('\n💡 Refresh http://localhost:3000/test-db to see the data!');
  } catch (error: any) {
    console.error('❌ Error inserting test data:', error?.message || error);
    process.exit(1);
  } finally {
    await sql.end();
  }
}

insertTestData();

