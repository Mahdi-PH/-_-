-- part 4 of 7 (run in order)
-- queue: join / leave / poll (poll also runs matchmaking: window +-100, +50 per 10 s up to +-400; start with 4, or after 45 s with >=2)
create or replace function kc_ranked_join() returns jsonb language plpgsql security definer as $$ declare me profiles; begin
  select * into me from profiles where uid=auth.uid(); if me.uid is null then return jsonb_build_object('error','noprofile'); end if;
  perform kc_sync_season(auth.uid()); select * into me from profiles where uid=auth.uid();
  insert into ranked_queue(uid,rating,joined,seen,room_code) values(auth.uid(),coalesce(me.rating,1000),now(),now(),null)
    on conflict (uid) do update set rating=excluded.rating, joined=now(), seen=now(), room_code=null;
  return jsonb_build_object('status','waiting'); end $$;
create or replace function kc_ranked_leave() returns void language plpgsql security definer as $$ begin delete from ranked_queue where uid=auth.uid() and room_code is null; end $$;
create or replace function kc_ranked_poll() returns jsonb language plpgsql security definer as $$
declare me ranked_queue; a record; c record; grp uuid[]; n int; win_a numeric; win_c numeric; rcode text; r rooms; pl jsonb; used uuid[]:='{}'; elapsed numeric;
begin
  perform pg_advisory_xact_lock(7001);
  update ranked_queue set seen=now() where uid=auth.uid() and room_code is null;
  delete from ranked_queue where room_code is null and seen<now()-interval '20 seconds';
  delete from ranked_queue where room_code is not null and seen<now()-interval '5 minutes';
  select * into me from ranked_queue where uid=auth.uid();
  if me.uid is null then return jsonb_build_object('status','idle'); end if;
  if me.room_code is null then
    for a in select * from ranked_queue where room_code is null order by joined loop
      continue when a.uid=any(used);
      grp:=array[a.uid]; win_a:=least(400,100+50*floor(extract(epoch from now()-a.joined)/10));
      for c in select * from ranked_queue q where q.room_code is null and q.uid<>a.uid and not (q.uid=any(used))
          and abs(q.rating-a.rating)<=least(win_a,least(400,100+50*floor(extract(epoch from now()-q.joined)/10))) order by abs(q.rating-a.rating), q.joined limit 3 loop
        grp:=grp||c.uid; end loop;
      n:=array_length(grp,1); elapsed:=extract(epoch from now()-a.joined);
      if n=4 or (n>=2 and elapsed>=45) then
        used:=used||grp;
        select jsonb_agg(jsonb_build_object('uid',p.uid,'name',p.name,'av',p.av,'ready',true) order by array_position(grp,p.uid)) into pl from profiles p where p.uid=any(grp);
        loop rcode:='R'||upper(substr(md5(random()::text||clock_timestamp()::text),1,5)); exit when not exists(select 1 from rooms where rooms.code=rcode); end loop;
        insert into rooms(code,tribe_id,host,settings,state,players) values(rcode,null,grp[1],
          jsonb_build_object('ranked',true,'players',n,'rounds',14,'qdiff',2,'timer',30,'turnTime',20),'playing',pl);
        update ranked_queue set room_code=rcode where uid=any(grp);
      end if;
    end loop;
    select * into me from ranked_queue where uid=auth.uid();
  end if;
  if me.room_code is not null then
    select * into r from rooms where rooms.code=me.room_code; delete from ranked_queue where uid=auth.uid();
    return jsonb_build_object('status','matched','room',to_jsonb(r));
  end if;
  return jsonb_build_object('status','waiting','elapsed',extract(epoch from now()-me.joined),'window',least(400,100+50*floor(extract(epoch from now()-me.joined)/10)),
    'waiting',(select count(*) from ranked_queue where room_code is null));
end $$;

select 'part 4 of 7 OK' as result;
