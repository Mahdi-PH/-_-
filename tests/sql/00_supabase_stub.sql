create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create publication supabase_realtime;
grant usage on schema public to authenticated; grant usage on schema auth to authenticated;
