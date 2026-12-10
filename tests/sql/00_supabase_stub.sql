create schema auth; create table auth.users(id uuid primary key, email text, encrypted_password text, email_confirmed_at timestamptz, is_anonymous boolean default true,
  confirmation_token text, recovery_token text, email_change_token_new text, email_change text, raw_app_meta_data jsonb, updated_at timestamptz, created_at timestamptz default now(), last_sign_in_at timestamptz);
create schema if not exists extensions; do $$ begin create role anon; exception when duplicate_object then null; end $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create publication supabase_realtime;
grant usage on schema public to authenticated; grant usage on schema auth to authenticated;
