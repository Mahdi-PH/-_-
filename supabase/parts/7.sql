-- part 7 of 7 (run in order)

-- ===== profile save via RPC (avoids client-side upsert RLS edge cases) =====
create or replace function kc_save_profile(p_name text, p_username text, p_av int) returns profiles language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); r profiles;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  insert into profiles(uid,name,username,av,seen) values(me,left(p_name,14),left(p_username,16),coalesce(p_av,0),now())
  on conflict(uid) do update set name=excluded.name, username=excluded.username, av=excluded.av, seen=now()
  returning * into r;
  return r;
end $$;
grant execute on function kc_save_profile(text,text,int) to authenticated;

select 'part 7 of 7 OK' as result;
