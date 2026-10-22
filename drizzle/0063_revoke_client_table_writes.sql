-- The browser only ever reads public tables through Supabase; every write goes
-- through the server (Drizzle, postgres role). The old grants let any signed-in
-- user update their own profiles row from the console, e.g. set
-- subscription_tier = 'agency', clear is_suspended, or clear locations.paused_at.
-- Reads stay as they are (still filtered by RLS). handle_new_user is
-- SECURITY DEFINER, so signup is unaffected.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLES FROM anon, authenticated;
