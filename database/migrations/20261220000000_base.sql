-- Supabase makes the schema "auth" and its roles itself. It also gives every
-- new table and function of the schema "public" to "anon" and "authenticated".
-- Hertz only gives what is needed, one right after the other: nothing by default.
alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges in schema public revoke all on functions from anon, authenticated, service_role;
