-- Runs once, on an empty database. On supabase.com, these roles are not yours.
\set password `echo "$POSTGRES_PASSWORD"`
alter role supabase_auth_admin with password :'password';
alter role supabase_storage_admin with password :'password';
