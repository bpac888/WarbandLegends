-- Cooperative Special Events. Requires accounts, Championships and tournaments; safe to reapply.
begin;
create table if not exists public.special_event_events(event_key text primary key,event_id text not null,boss_index integer not null check(boss_index between 0 and 2),starts_at timestamptz not null,closes_at timestamptz not null,max_hp bigint not null check(max_hp>0),hp bigint not null check(hp>=0 and hp<=max_hp),finalized_at timestamptz);
create table if not exists public.special_event_standings(event_key text not null references public.special_event_events(event_key),user_id uuid not null references auth.users(id) on delete cascade,display_name text not null,damage bigint not null default 0 check(damage>=0),last_damage_at timestamptz,primary key(event_key,user_id));
create table if not exists public.special_event_attacks(id uuid primary key,event_key text not null references public.special_event_events(event_key),user_id uuid not null references auth.users(id) on delete cascade,initial_state jsonb not null,status text not null default 'open' check(status in ('open','complete','expired')),damage bigint not null default 0 check(damage>=0),tokens integer not null default 0,collected boolean not null default false,created_at timestamptz not null,expires_at timestamptz not null,settled_at timestamptz);
create index if not exists special_event_attacks_by_player on public.special_event_attacks(event_key,user_id);
create index if not exists special_event_open_attacks on public.special_event_attacks(status,expires_at);
create table if not exists public.special_event_awards(event_key text not null references public.special_event_events(event_key),user_id uuid not null references auth.users(id) on delete cascade,rank integer not null check(rank between 1 and 50),display_name text not null,rewards jsonb not null,snapshot jsonb not null,claimed boolean not null default false,primary key(event_key,user_id),unique(event_key,rank));
alter table public.special_event_events enable row level security;alter table public.special_event_standings enable row level security;alter table public.special_event_attacks enable row level security;alter table public.special_event_awards enable row level security;
revoke all on public.special_event_events,public.special_event_standings,public.special_event_attacks,public.special_event_awards from public,anon,authenticated;
grant all on public.special_event_events,public.special_event_standings,public.special_event_attacks,public.special_event_awards to service_role;
grant select,update on public.player_saves to service_role;
create or replace function public.special_event_now() returns timestamptz language sql volatile set search_path='' as $$select clock_timestamp()$$;
create or replace function public.special_event_current_key(chosen_event text default null) returns text language plpgsql stable set search_path='' as $$
declare d date:=(public.special_event_now() at time zone 'America/Los_Angeles')::date;id text:=chosen_event;
begin
 if id is null then id:=case when extract(day from d)<=8 then 'crimson_eclipse' when extract(day from d)<=16 then 'frostwake_siege' else 'veil_of_umbra' end;end if;
 if id not in('crimson_eclipse','frostwake_siege','veil_of_umbra') then raise exception 'Unknown Special Event';end if;
 return id||':'||to_char(d,'YYYY-MM');
end;$$;
create or replace function public.special_event_seed() returns void language plpgsql set search_path='' as $$
declare m date:=date_trunc('month',public.special_event_now() at time zone 'America/Los_Angeles')::date;i integer;id text;health bigint;
begin
 for i in 0..2 loop
  id:=(array['crimson_eclipse','frostwake_siege','veil_of_umbra'])[i+1];health:=case when i=1 then 6000000 else 5000000 end;
  insert into public.special_event_events(event_key,event_id,boss_index,starts_at,closes_at,max_hp,hp) values(id||':'||to_char(m,'YYYY-MM'),id,i,(m+i*8)::timestamp at time zone 'America/Los_Angeles',(m+(i+1)*8)::timestamp at time zone 'America/Los_Angeles',health,health) on conflict do nothing;
 end loop;
end;$$;
create or replace function public.special_event_maintain() returns void language plpgsql set search_path='' as $$
declare t timestamptz;e record;
begin
 perform pg_advisory_xact_lock(732094);t:=public.special_event_now();perform public.special_event_seed();
 update public.special_event_attacks set status='expired',settled_at=t where status='open' and expires_at<=t;
 for e in select * from public.special_event_events where finalized_at is null and (closes_at<=t or hp=0 and not exists(select 1 from public.special_event_attacks a where a.event_key=special_event_events.event_key and a.status='open')) order by event_key for update loop
  insert into public.special_event_awards(event_key,user_id,rank,display_name,rewards,snapshot)
   select e.event_key,r.user_id,r.place,r.display_name,case r.place when 1 then '{"gems":1000,"gold":10000,"lootTickets":25}'::jsonb when 2 then '{"gems":750,"gold":7500,"lootTickets":20}'::jsonb when 3 then '{"gems":500,"gold":5000,"lootTickets":15}'::jsonb else '{"gems":250,"gold":2500,"lootTickets":10}'::jsonb end,to_jsonb(r)-'place'||jsonb_build_object('rank',r.place)
   from(select user_id,display_name,damage,row_number() over(order by damage desc,last_damage_at asc,user_id) place from public.special_event_standings where event_key=e.event_key and damage>0) r where r.place<=50 on conflict do nothing;
  update public.special_event_events set finalized_at=t where event_key=e.event_key;
 end loop;
end;$$;
create or replace function public.special_event_context(chosen_event text) returns jsonb language plpgsql set search_path='' as $$
declare e public.special_event_events;t timestamptz;
begin
 perform public.special_event_maintain();t:=public.special_event_now();select * into strict e from public.special_event_events where event_key=public.special_event_current_key(chosen_event);if t<e.starts_at or t>=e.closes_at or e.hp=0 or e.finalized_at is not null then raise exception 'No Special Event is available to attack';end if;return to_jsonb(e);
end;$$;
create or replace function public.special_event_dashboard(player uuid,chosen_event text default null) returns jsonb language plpgsql set search_path='' as $$
declare e public.special_event_events;t timestamptz;phase text;ranking jsonb;awards jsonb;damage_done bigint;attacks bigint;place bigint;pending integer;earnings jsonb;
begin
 perform public.special_event_maintain();t:=public.special_event_now();select * into strict e from public.special_event_events where event_key=public.special_event_current_key(chosen_event);phase:=case when t<e.starts_at then 'upcoming' when e.hp=0 then 'defeated' when t>=e.closes_at then 'ended' else 'active' end;
 with ranked as(select user_id,display_name,damage,row_number() over(order by damage desc,last_damage_at asc,user_id) rank from public.special_event_standings where event_key=e.event_key and damage>0) select coalesce(jsonb_agg(to_jsonb(r) order by rank),'[]'::jsonb) into ranking from ranked r where rank<=50;
 select damage into damage_done from public.special_event_standings where event_key=e.event_key and user_id=player;select count(*) into attacks from public.special_event_attacks where event_key=e.event_key and user_id=player;
 select rank into place from(select user_id,row_number() over(order by damage desc,last_damage_at asc,user_id) rank from public.special_event_standings where event_key=e.event_key and damage>0) r where user_id=player;
 select coalesce(jsonb_agg(to_jsonb(a)-'user_id' order by event_key desc),'[]'::jsonb) into awards from public.special_event_awards a where user_id=player;
 select coalesce(sum(tokens),0) into pending from public.special_event_attacks where user_id=player and event_key=e.event_key and not collected;
 select coalesce(jsonb_agg(to_jsonb(r)),'[]') into earnings from(select event_key,sum(tokens) tokens from public.special_event_attacks where user_id=player and event_key like e.event_id||':%' and not collected and tokens>0 group by event_key) r;
 return jsonb_build_object('event_key',e.event_key,'playerId',player,'phase',phase,'event',to_jsonb(e),'damage',coalesce(damage_done,0),'attacksUsed',attacks,'rank',place,'rankings',ranking,'awards',awards,'pendingTokens',pending,'earnings',earnings);
end;$$;
create or replace function public.special_event_start(player uuid,player_name text,battle_id uuid,m text,state jsonb) returns jsonb language plpgsql set search_path='' as $$
declare e public.special_event_events;t timestamptz;deadline timestamptz;
begin
 perform public.special_event_maintain();t:=public.special_event_now();select * into strict e from public.special_event_events where event_key=m for update;if m<>public.special_event_current_key(e.event_id) or t<e.starts_at or t>=e.closes_at or e.hp=0 or e.finalized_at is not null then raise exception 'No Special Event is available to attack';end if;
 if exists(select 1 from public.special_event_attacks where user_id=player and status='open') then raise exception 'Finish your current Special Event attack';end if;
 if(select count(*) from public.special_event_attacks where event_key=m and user_id=player)>=20 then raise exception 'All 20 Special Event attacks have been used';end if;
 insert into public.special_event_standings(event_key,user_id,display_name) values(m,player,player_name) on conflict(event_key,user_id) do update set display_name=excluded.display_name;
 deadline:=least(t+interval '30 minutes',e.closes_at);insert into public.special_event_attacks(id,event_key,user_id,initial_state,created_at,expires_at) values(battle_id,m,player,state,t,deadline);
 return jsonb_build_object('id',battle_id,'state',state,'expiresAt',deadline);
end;$$;
create or replace function public.special_event_complete(player uuid,battle_id uuid,amount bigint) returns jsonb language plpgsql set search_path='' as $$
declare a public.special_event_attacks;e public.special_event_events;credit bigint;t timestamptz;
begin
 perform public.special_event_maintain();t:=public.special_event_now();select * into strict a from public.special_event_attacks where id=battle_id and user_id=player for update;
 if a.status='open' then
  select * into strict e from public.special_event_events where event_key=a.event_key for update;
  if e.finalized_at is not null or t>=e.closes_at then raise exception 'The Special Event event has ended';end if;
  credit:=greatest(0,least(coalesce(amount,0),(a.initial_state#>>'{enemies,0,hp}')::bigint));
  update public.special_event_events set hp=greatest(0,hp-credit) where event_key=a.event_key;
  update public.special_event_standings set damage=damage+credit,last_damage_at=case when credit>0 then t else last_damage_at end where event_key=a.event_key and user_id=player;
  update public.special_event_attacks set damage=credit,tokens=case when credit>0 then least(8,greatest(1,credit/5000)) else 0 end,status='complete',settled_at=t where id=battle_id returning * into a;
 end if;
 perform public.special_event_maintain();return jsonb_build_object('damage',a.damage,'outcome',a.status,'tokens',a.tokens,'dashboard',public.special_event_dashboard(player,(select event_id from public.special_event_events where event_key=a.event_key)));
end;$$;
create or replace function public.special_event_claim(player uuid,reward_event_key text,expected_revision bigint) returns jsonb language plpgsql set search_path='' as $$
declare a public.special_event_awards;p public.player_saves;g bigint;j bigint;l bigint;coins bigint;currency text;
begin
 perform public.special_event_maintain();
 select * into strict a from public.special_event_awards where event_key=reward_event_key and user_id=player for update;
 select * into strict p from public.player_saves where user_id=player for update;
 if a.claimed then return jsonb_build_object('profile',p.profile,'revision',p.revision);end if;
 if p.revision<>expected_revision then raise exception 'Your progress changed elsewhere. Reload before collecting';end if;
 g:=coalesce((p.profile->>'gold')::bigint,0)+(a.rewards->>'gold')::bigint;j:=coalesce((p.profile->>'gems')::bigint,0)+(a.rewards->>'gems')::bigint;l:=coalesce((p.profile->>'lootTickets')::bigint,0)+(a.rewards->>'lootTickets')::bigint;
 if g>999999999 or j>999999999 or l>999999 then raise exception 'Make room in your resources before collecting this reward';end if;
 select case event_id when 'crimson_eclipse' then 'eclipse_sigil' when 'frostwake_siege' then 'frostwake_shard' else 'veil_mark' end into currency from public.special_event_events where event_key=reward_event_key;
 coins:=coalesce((p.profile->'eventTokens'->>currency)::bigint,0)+case a.rank when 1 then 40 when 2 then 30 when 3 then 20 else 10 end;
 if coins>999999999 then raise exception 'Make room in event currency before collecting';end if;
 p.profile:=jsonb_set(p.profile,array['eventTokens',currency],to_jsonb(coins));
 update public.player_saves set profile=jsonb_set(jsonb_set(jsonb_set(p.profile,'{gold}',to_jsonb(g)),'{gems}',to_jsonb(j)),'{lootTickets}',to_jsonb(l)),revision=revision+1,updated_at=now() where user_id=player returning * into p;
 update public.special_event_awards set claimed=true where event_key=reward_event_key and user_id=player;
 return jsonb_build_object('profile',p.profile,'revision',p.revision);
end;
$$;


create or replace function public.special_event_collect(player uuid,m text,expected_revision bigint) returns jsonb language plpgsql set search_path='' as $$
declare p public.player_saves;e public.special_event_events;coins bigint;amount integer;contributions integer;currency text;
begin
 perform public.special_event_maintain();select * into strict p from public.player_saves where user_id=player for update;select * into strict e from public.special_event_events where event_key=m;
 if p.revision<>expected_revision then raise exception 'Your progress changed elsewhere. Reload before collecting';end if;
 select coalesce(sum(tokens),0),count(*) filter(where tokens>0) into amount,contributions from public.special_event_attacks where user_id=player and event_key=m and status='complete' and not collected;
 if amount=0 then return jsonb_build_object('profile',p.profile,'revision',p.revision);end if;
 currency:=case e.event_id when 'crimson_eclipse' then 'eclipse_sigil' when 'frostwake_siege' then 'frostwake_shard' else 'veil_mark' end;coins:=coalesce((p.profile->'eventTokens'->>currency)::bigint,0)+amount;
 if coins>999999999 then raise exception 'Make room in event currency before collecting';end if;
 p.profile:=jsonb_set(p.profile,array['eventTokens',currency],to_jsonb(coins));p.profile:=jsonb_set(p.profile,'{eventWins}',to_jsonb(least(999999999,coalesce((p.profile->>'eventWins')::bigint,0)+contributions)));
 update public.player_saves set profile=p.profile,revision=revision+1,updated_at=now() where user_id=player returning * into p;
 update public.special_event_attacks set collected=true where user_id=player and event_key=m and status='complete' and not collected;
 return jsonb_build_object('profile',p.profile,'revision',p.revision);
end;$$;
-- Receipts persist per account across devices and sign-ins. Only server access is allowed.
create table if not exists public.competition_notice_receipts(user_id uuid not null references auth.users(id) on delete cascade,notice_key text not null,seen_at timestamptz not null default now(),primary key(user_id,notice_key));
alter table public.competition_notice_receipts enable row level security;revoke all on public.competition_notice_receipts from public,anon,authenticated;grant all on public.competition_notice_receipts to service_role;
create or replace function public.special_event_notices(player uuid) returns jsonb language plpgsql set search_path='' as $$
declare ctx jsonb;notices jsonb:='[]';e record;key text;
begin
 perform public.special_event_maintain();ctx:=public.tournament_context();key:='tournament:'||(ctx->>'month');
 if ctx->>'phase' in('signup','active') and not exists(select 1 from public.competition_notice_receipts where user_id=player and notice_key=key) then notices:=notices||jsonb_build_array(jsonb_build_object('key',key,'kind','tournament','phase',ctx->>'phase','start',ctx->>'month'));end if;
 for e in select * from public.special_event_events where starts_at<=public.special_event_now() and closes_at>public.special_event_now() order by starts_at loop
  key:='special-event:'||e.event_key;
  if not exists(select 1 from public.competition_notice_receipts where user_id=player and notice_key=key) then notices:=notices||jsonb_build_array(jsonb_build_object('key',key,'kind','special-event','eventId',e.event_id));end if;
 end loop;return notices;
end;$$;
create or replace function public.special_event_notice_ack(player uuid,notice text) returns boolean language plpgsql set search_path='' as $$
declare allowed jsonb;ok boolean;
begin
 allowed:=public.special_event_notices(player);if not exists(select 1 from jsonb_array_elements(allowed) v where v->>'key'=notice) then return false;end if;
 insert into public.competition_notice_receipts(user_id,notice_key) values(player,notice) on conflict do nothing;ok:=found;return ok;
end;$$;
revoke all on function public.special_event_now(),public.special_event_current_key(text),public.special_event_seed(),public.special_event_maintain(),public.special_event_context(text),public.special_event_dashboard(uuid,text),public.special_event_start(uuid,text,uuid,text,jsonb),public.special_event_complete(uuid,uuid,bigint),public.special_event_claim(uuid,text,bigint),public.special_event_collect(uuid,text,bigint),public.special_event_notices(uuid),public.special_event_notice_ack(uuid,text) from public,anon,authenticated;
grant execute on function public.special_event_now(),public.special_event_current_key(text),public.special_event_seed(),public.special_event_maintain(),public.special_event_context(text),public.special_event_dashboard(uuid,text),public.special_event_start(uuid,text,uuid,text,jsonb),public.special_event_complete(uuid,uuid,bigint),public.special_event_claim(uuid,text,bigint),public.special_event_collect(uuid,text,bigint),public.special_event_notices(uuid),public.special_event_notice_ack(uuid,text) to service_role;
commit;
