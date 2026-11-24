-- Keep historical Titan records, but prevent any old client from opening a new hunt.
begin;
do $upgrade$begin
 if to_regprocedure('public.titan_context()') is not null then
  execute $f$create or replace function public.titan_context() returns jsonb language plpgsql set search_path='' as $body$begin raise exception 'Titans have moved into Special Events';end;$body$$f$;
 end if;
 if to_regprocedure('public.titan_start(uuid,text,uuid,date,jsonb)') is not null then
  execute $f$create or replace function public.titan_start(player uuid,player_name text,battle_id uuid,m date,state jsonb) returns jsonb language plpgsql set search_path='' as $body$begin raise exception 'Titans have moved into Special Events';end;$body$$f$;
 end if;
end;$upgrade$;
commit;
