# 📊 NNH AI Studio - Database Schema Documentation

## Overview

This document describes the complete database schema for NNH AI Studio, a Google My Business management platform powered by AI.

**Database**: PostgreSQL (via Supabase)  
**ORM**: Drizzle ORM  
**Total Tables**: 5

---

## 📋 Table Structure

### 1. `profiles` - User Profiles

Stores user account information.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PRIMARY KEY, DEFAULT `gen_random_uuid()` | Unique user identifier |
| `email` | `text` | NOT NULL, UNIQUE | User email address |
| `full_name` | `text` | NULLABLE | User's full name |
| `avatar_url` | `text` | NULLABLE | URL to user's avatar image |
| `created_at` | `timestamp` | NOT NULL, DEFAULT `now()` | Account creation timestamp |
| `updated_at` | `timestamp` | NOT NULL, DEFAULT `now()` | Last update timestamp |

**Indexes:**
- `profiles_email_idx` on `email` (for fast email lookups)

**Relations:**
- One-to-Many: `profiles` → `gmb_accounts`

---

### 2. `gmb_accounts` - Google My Business Accounts

Stores Google My Business account connections per user.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PRIMARY KEY, DEFAULT `gen_random_uuid()` | Unique account identifier |
| `profile_id` | `uuid` | NOT NULL, FOREIGN KEY → `profiles.id` | Owner user profile |
| `account_name` | `text` | NOT NULL | Display name for the account |
| `account_number` | `text` | NULLABLE, UNIQUE | GMB account number |
| `access_token` | `text` | NULLABLE | OAuth access token (encrypted) |
| `refresh_token` | `text` | NULLABLE | OAuth refresh token (encrypted) |
| `token_expiry` | `timestamp` | NULLABLE | Token expiration timestamp |
| `is_active` | `text` | NOT NULL, DEFAULT `'true'` | Account status |
| `created_at` | `timestamp` | NOT NULL, DEFAULT `now()` | Account creation timestamp |
| `updated_at` | `timestamp` | NOT NULL, DEFAULT `now()` | Last update timestamp |

**Foreign Keys:**
- `gmb_accounts_profile_id_profiles_id_fk`: `profile_id` → `profiles.id` (ON DELETE CASCADE)

**Indexes:**
- `gmb_accounts_profile_id_idx` on `profile_id` (for user account queries)
- `gmb_accounts_account_number_idx` on `account_number` (for account lookups)

**Relations:**
- Many-to-One: `gmb_accounts` → `profiles`
- One-to-Many: `gmb_accounts` → `gmb_locations`

---

### 3. `gmb_locations` - Business Locations

Stores individual business locations/branches under each GMB account.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PRIMARY KEY, DEFAULT `gen_random_uuid()` | Unique location identifier |
| `account_id` | `uuid` | NOT NULL, FOREIGN KEY → `gmb_accounts.id` | Parent GMB account |
| `location_name` | `text` | NOT NULL | Business location name |
| `location_id` | `text` | NOT NULL, UNIQUE | Google location ID |
| `address` | `text` | NULLABLE | Street address |
| `city` | `text` | NULLABLE | City name |
| `state` | `text` | NULLABLE | State/province |
| `country` | `text` | NULLABLE | Country name |
| `postal_code` | `text` | NULLABLE | Postal/ZIP code |
| `phone` | `text` | NULLABLE | Phone number |
| `website` | `text` | NULLABLE | Website URL |
| `category` | `text` | NULLABLE | Business category |
| `latitude` | `numeric(10, 7)` | NULLABLE | GPS latitude |
| `longitude` | `numeric(10, 7)` | NULLABLE | GPS longitude |
| `rating` | `numeric(3, 2)` | NULLABLE | Average rating (0.00-5.00) |
| `total_reviews` | `integer` | DEFAULT `0` | Total number of reviews |
| `place_id` | `text` | NULLABLE | Google Place ID |
| `is_active` | `text` | NOT NULL, DEFAULT `'true'` | Location status |
| `last_sync_at` | `timestamp` | NULLABLE | Last sync with Google API |
| `created_at` | `timestamp` | NOT NULL, DEFAULT `now()` | Location creation timestamp |
| `updated_at` | `timestamp` | NOT NULL, DEFAULT `now()` | Last update timestamp |

**Foreign Keys:**
- `gmb_locations_account_id_gmb_accounts_id_fk`: `account_id` → `gmb_accounts.id` (ON DELETE CASCADE)

**Indexes:**
- `gmb_locations_account_id_idx` on `account_id` (for account location queries)
- `gmb_locations_location_id_idx` on `location_id` (for Google ID lookups)
- `gmb_locations_place_id_idx` on `place_id` (for Place ID lookups)

**Unique Constraints:**
- `gmb_locations_location_id_unique` on `location_id`

**Relations:**
- Many-to-One: `gmb_locations` → `gmb_accounts`
- One-to-Many: `gmb_locations` → `gmb_reviews`
- One-to-Many: `gmb_locations` → `gmb_questions`

---

### 4. `gmb_reviews` - Customer Reviews

Stores customer reviews for each business location.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PRIMARY KEY, DEFAULT `gen_random_uuid()` | Unique review identifier |
| `location_id` | `uuid` | NOT NULL, FOREIGN KEY → `gmb_locations.id` | Parent location |
| `review_id` | `text` | NOT NULL, UNIQUE | Google review ID |
| `reviewer_name` | `text` | NOT NULL | Reviewer's display name |
| `reviewer_profile_photo` | `text` | NULLABLE | Reviewer's profile photo URL |
| `rating` | `integer` | NOT NULL | Star rating (1-5) |
| `comment` | `text` | NULLABLE | Review text content |
| `review_reply` | `text` | NULLABLE | Business owner's reply |
| `review_reply_time` | `timestamp` | NULLABLE | Reply timestamp |
| `star_rating` | `integer` | NULLABLE | Alternative rating field |
| `likes_count` | `integer` | DEFAULT `0` | Number of helpful votes |
| `review_time` | `timestamp` | NOT NULL | Review submission timestamp |
| `is_hidden` | `text` | NOT NULL, DEFAULT `'false'` | Visibility status |
| `created_at` | `timestamp` | NOT NULL, DEFAULT `now()` | Record creation timestamp |
| `updated_at` | `timestamp` | NOT NULL, DEFAULT `now()` | Last update timestamp |

**Foreign Keys:**
- `gmb_reviews_location_id_gmb_locations_id_fk`: `location_id` → `gmb_locations.id` (ON DELETE CASCADE)

**Indexes:**
- `gmb_reviews_location_id_idx` on `location_id` (for location review queries)
- `gmb_reviews_review_id_idx` on `review_id` (for Google ID lookups)
- `gmb_reviews_review_time_idx` on `review_time` (for chronological sorting)
- `gmb_reviews_rating_idx` on `rating` (for rating-based queries)

**Unique Constraints:**
- `gmb_reviews_review_id_unique` on `review_id`

**Relations:**
- Many-to-One: `gmb_reviews` → `gmb_locations`

---

### 5. `gmb_questions` - Q&A

Stores questions and answers for each business location.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PRIMARY KEY, DEFAULT `gen_random_uuid()` | Unique question identifier |
| `location_id` | `uuid` | NOT NULL, FOREIGN KEY → `gmb_locations.id` | Parent location |
| `question_id` | `text` | NOT NULL, UNIQUE | Google question ID |
| `question` | `text` | NOT NULL | Question text |
| `answer` | `text` | NULLABLE | Business owner's answer |
| `questioner_name` | `text` | NULLABLE | Questioner's display name |
| `questioner_profile_photo` | `text` | NULLABLE | Questioner's profile photo URL |
| `answer_time` | `timestamp` | NULLABLE | Answer submission timestamp |
| `question_time` | `timestamp` | NOT NULL | Question submission timestamp |
| `upvotes` | `integer` | DEFAULT `0` | Number of helpful votes |
| `is_active` | `text` | NOT NULL, DEFAULT `'true'` | Question status |
| `created_at` | `timestamp` | NOT NULL, DEFAULT `now()` | Record creation timestamp |
| `updated_at` | `timestamp` | NOT NULL, DEFAULT `now()` | Last update timestamp |

**Foreign Keys:**
- `gmb_questions_location_id_gmb_locations_id_fk`: `location_id` → `gmb_locations.id` (ON DELETE CASCADE)

**Indexes:**
- `gmb_questions_location_id_idx` on `location_id` (for location question queries)
- `gmb_questions_question_id_idx` on `question_id` (for Google ID lookups)
- `gmb_questions_question_time_idx` on `question_time` (for chronological sorting)

**Unique Constraints:**
- `gmb_questions_question_id_unique` on `question_id`

**Relations:**
- Many-to-One: `gmb_questions` → `gmb_locations`

---

## 🔗 Relationship Diagram

```
profiles (1)
  └── gmb_accounts (many)
        └── gmb_locations (many)
              ├── gmb_reviews (many)
              └── gmb_questions (many)
```

**Cascade Behavior:**
- Deleting a `profile` → deletes all `gmb_accounts`
- Deleting a `gmb_account` → deletes all `gmb_locations`
- Deleting a `gmb_location` → deletes all `gmb_reviews` and `gmb_questions`

---

## 📊 Statistics

- **Total Tables**: 5
- **Total Indexes**: 12
- **Total Foreign Keys**: 4
- **Total Unique Constraints**: 4

---

## 🔒 Security Considerations

1. **OAuth Tokens**: `access_token` and `refresh_token` should be encrypted at application level
2. **Cascade Deletes**: Ensure proper authorization before deleting parent records
3. **Indexes**: All foreign keys and frequently queried columns are indexed for performance

---

## 🚀 Usage Examples

### Query all locations for a user:
```typescript
const locations = await db
  .select()
  .from(gmbLocations)
  .innerJoin(gmbAccounts, eq(gmbLocations.accountId, gmbAccounts.id))
  .where(eq(gmbAccounts.profileId, userId));
```

### Get reviews with location info:
```typescript
const reviews = await db
  .select()
  .from(gmbReviews)
  .innerJoin(gmbLocations, eq(gmbReviews.locationId, gmbLocations.id))
  .where(eq(gmbLocations.id, locationId))
  .orderBy(desc(gmbReviews.reviewTime));
```

---

## 📝 Notes

- All timestamps use PostgreSQL `timestamp` type (without timezone)
- UUIDs are generated using `gen_random_uuid()` function
- Boolean values are stored as `text` ('true'/'false') for compatibility
- Decimal types use appropriate precision for their use case (ratings: 3,2; coordinates: 10,7)

