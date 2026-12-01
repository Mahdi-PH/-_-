-- part 5 of 7 (run in order)

-- result agreement + Elo. Each player reports the final order; a strict majority of the (non-forfeited) reports wins, otherwise the match is voided.
create or replace function kc_ranked_resolve(p_code text) returns void language plpgsql security definer as $$
declare r rooms; plist text[]; forf text[]:='{}'; act text[]; rep text[]; missing text[]; timed boolean; best text[]; bestc int; total int; n int; i int; j int; s numeric; k int;
  ratings int[]:='{}'; mts int[]:='{}'; deltas int[]:='{}'; cand text[]; votes jsonb:='{}'; bestk text; u text; pr profiles; cur int:=kc_season(); opp jsonb;
begin
  select * into r from rooms where code=p_code for update;
  if r.code is null or r.state='done' or coalesce((r.settings->>'ranked')::boolean,false) is not true then return; end if;
  select array_agg(x->>'uid' order by ord) into plist from jsonb_array_elements(r.players) with ordinality t(x,ord); n:=array_length(plist,1);
  select coalesce(array_agg(uid::text order by created_at),'{}') into forf from ranked_results where room_code=p_code and forfeit;
  select coalesce(array_agg(u2),'{}') into act from unnest(plist) u2 where not (u2=any(forf));
  select coalesce(array_agg(uid::text),'{}') into rep from ranked_results where room_code=p_code and not forfeit and uid::text=any(act);
  select coalesce(array_agg(u2),'{}') into missing from unnest(act) u2 where not (u2=any(rep));
  timed:= exists(select 1 from ranked_results where room_code=p_code and not forfeit and created_at<now()-interval '60 seconds');
  if array_length(missing,1) is not null then
    if not timed then return; end if;
    forf:=forf||missing; rep:=(select coalesce(array_agg(x),'{}') from unnest(rep) x);
  end if;
  if coalesce(array_length(rep,1),0)=0 then update rooms set state='done', settings=settings||'{"void":true}' where code=p_code; return; end if;
  total:=array_length(rep,1);
  for u in select unnest(rep) loop
    select array(select e.v from jsonb_array_elements_text(rr.ord) with ordinality e(v,o) where not (e.v=any(forf)) order by e.o)
           || (select coalesce(array_agg(f order by ford desc),'{}') from unnest(forf) with ordinality ff(f,ford)) into cand
      from ranked_results rr where rr.room_code=p_code and rr.uid=u::uuid;
    votes:=jsonb_set(votes, array[cand::text], to_jsonb(coalesce((votes->>(cand::text))::int,0)+1));
  end loop;
  select key, value::int into bestk, bestc from jsonb_each_text(votes) order by value::int desc limit 1;
  best:=bestk::text[];
  if best is null or bestc*2<=total or array_length(best,1)<>n or exists(select 1 from unnest(plist) p where not (p=any(best))) then
    update rooms set state='done', settings=settings||'{"void":true}' where code=p_code; return; end if;
  -- ratings (after season rollover)
  foreach u in array best loop perform kc_sync_season(u::uuid); select * into pr from profiles where uid=u::uuid;
    ratings:=ratings||coalesce(pr.rating,1000); mts:=mts||coalesce(pr.ranked_matches,0); end loop;
  for i in 1..n loop s:=0;
    for j in 1..n loop continue when i=j; s:=s+(case when i<j then 1 when i=j then 0.5 else 0 end)-1/(1+power(10,(ratings[j]-ratings[i])/400.0)); end loop;
    k:=case when mts[i]<10 then 40 when ratings[i]<1800 then 24 else 16 end;
    deltas:=deltas||(case when (k*s/(n-1))<0 then -round(abs(k*s/(n-1))) else round(k*s/(n-1)) end)::int;
  end loop;
  perform set_config('kc.trusted','1',true);
  for i in 1..n loop
    opp:=(select jsonb_agg(best[x]) from generate_series(1,n) x where x<>i);
    update profiles set rating=greatest(0,ratings[i]+deltas[i]), ranked_matches=coalesce(ranked_matches,0)+1, ranked_wins=coalesce(ranked_wins,0)+(case when i=1 then 1 else 0 end), season_id=cur where uid=best[i]::uuid;
    insert into rating_history(uid,room_code,old_rating,new_rating,delta,place,opponents,season) values(best[i]::uuid,p_code,ratings[i],greatest(0,ratings[i]+deltas[i]),deltas[i],i,opp,cur) on conflict do nothing;
  end loop;
  update rooms set state='done' where code=p_code;
end $$;
create or replace function kc_ranked_status(p_code text) returns jsonb language plpgsql security definer as $$ declare h rating_history; r rooms; begin
  select * into h from rating_history where room_code=p_code and uid=auth.uid();
  if h.id is not null then return jsonb_build_object('status','done','old',h.old_rating,'rating',h.new_rating,'delta',h.delta,'place',h.place,'season',h.season,'matches',(select ranked_matches from profiles where uid=auth.uid())); end if;
  select * into r from rooms where code=p_code; if r.code is null then return jsonb_build_object('status','void'); end if;
  if coalesce((r.settings->>'void')::boolean,false) then return jsonb_build_object('status','void'); end if;
  return jsonb_build_object('status','pending'); end $$;
create or replace function kc_ranked_submit_result(p_code text, p_order jsonb) returns jsonb language plpgsql security definer as $$ begin
  if not exists(select 1 from rooms r, jsonb_array_elements(r.players) x where r.code=p_code and x->>'uid'=auth.uid()::text) then return jsonb_build_object('status','void'); end if;
  insert into ranked_results(room_code,uid,ord) values(p_code,auth.uid(),p_order) on conflict (room_code,uid) do nothing;
  perform kc_ranked_resolve(p_code); return kc_ranked_status(p_code); end $$;
create or replace function kc_ranked_result(p_code text) returns jsonb language plpgsql security definer as $$ begin
  perform kc_ranked_resolve(p_code); return kc_ranked_status(p_code); end $$;

select 'part 5 of 7 OK' as result;
