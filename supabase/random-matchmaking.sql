-- Server-selected opponents; browser-supplied opponent IDs are ignored.
begin;
create or replace function public.championship_random_opponent(player uuid) returns uuid language plpgsql set search_path='' as $$
declare opponent uuid;day_start timestamptz:=((now() at time zone 'America/Los_Angeles')::date::timestamp at time zone 'America/Los_Angeles');
begin
 perform public.championship_maintain();
 select t.user_id into opponent from public.championship_teams t join public.player_saves p on p.user_id=t.user_id
 where t.user_id<>player and jsonb_array_length(t.defense_ids)=5 and coalesce((p.profile->>'openRoster')::boolean,false)=false
 and (select count(*) from public.championship_matches b where b.attacker_id=player and b.defender_id=t.user_id and b.created_at>=day_start)<3 order by random() limit 1;
 if opponent is null then raise exception 'No opponents available right now. Try again later';end if;return opponent;
end;$$;
create or replace function public.tournament_random_opponent(player uuid,m date) returns uuid language plpgsql set search_path='' as $$
declare opponent uuid;day_start timestamptz:=((public.tournament_now() at time zone 'America/Los_Angeles')::date::timestamp at time zone 'America/Los_Angeles');
begin
 perform public.tournament_maintain();if public.tournament_context(m)->>'phase'<>'active' then raise exception 'This tournament is not open for battles';end if;
 select t.user_id into opponent from public.tournament_teams t where t.month=m and t.user_id<>player and t.locked_at is not null
 and (select count(*) from public.tournament_matches b where b.month=m and b.attacker_id=player and b.defender_id=t.user_id and b.created_at>=day_start)<3 order by random() limit 1;
 if opponent is null then raise exception 'No opponents available right now. Try again later';end if;return opponent;
end;$$;
revoke all on function public.championship_random_opponent(uuid),public.tournament_random_opponent(uuid,date) from public,anon,authenticated;
grant execute on function public.championship_random_opponent(uuid),public.tournament_random_opponent(uuid,date) to service_role;
commit;
