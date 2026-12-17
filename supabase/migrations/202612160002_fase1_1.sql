-- Panel de Cartelería OBS · Fase 1.1 (correctiva)
-- Ejecutar completo en Supabase > SQL Editor sobre el proyecto ya creado.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
alter table public.ads add column if not exists design jsonb;

create or replace function public.tv_create_pairing() returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v_code text; v_secret text; v_id uuid;
begin
 delete from pairing_sessions where expires_at<now()-interval '1 day';
 loop
  v_code:=lpad((floor(random()*1000000))::int::text,6,'0');
  exit when not exists(select 1 from pairing_sessions where code_hash=encode(extensions.digest(v_code,'sha256'),'hex') and expires_at>now() and claimed_screen_id is null);
 end loop;
 v_secret:=encode(extensions.gen_random_bytes(32),'hex');
 insert into pairing_sessions(code_hash,secret_hash,expires_at)
 values(encode(extensions.digest(v_code,'sha256'),'hex'),encode(extensions.digest(v_secret,'sha256'),'hex'),now()+interval '15 minutes') returning id into v_id;
 return jsonb_build_object('code',v_code,'secret',v_secret,'expires_at',now()+interval '15 minutes');
end $$;

create or replace function public.claim_pairing(p_code text,p_branch_id uuid,p_name text) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v_pair pairing_sessions%rowtype; v_screen uuid;
begin
 if auth.uid() is null then raise exception 'Inicia sesión'; end if;
 if (select count(*) from claim_attempts where user_id=auth.uid() and created_at>now()-interval '15 minutes')>=10 then raise exception 'Demasiados intentos. Espera 15 minutos.'; end if;
 insert into claim_attempts(user_id) values(auth.uid());
 select * into v_pair from pairing_sessions where code_hash=encode(extensions.digest(p_code,'sha256'),'hex') and expires_at>now() and claimed_screen_id is null order by created_at desc limit 1 for update;
 if not found then raise exception 'Código no válido o vencido'; end if;
 insert into screens(branch_id,name) values(p_branch_id,coalesce(nullif(trim(p_name),''),'TV')) returning id into v_screen;
 update pairing_sessions set claimed_screen_id=v_screen where id=v_pair.id;
 return jsonb_build_object('screen_id',v_screen);
end $$;

create or replace function public.tv_poll_pairing(p_secret text) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v_pair pairing_sessions%rowtype; v_token text;
begin
 select * into v_pair from pairing_sessions where secret_hash=encode(extensions.digest(p_secret,'sha256'),'hex') limit 1 for update;
 if not found then return jsonb_build_object('status','invalid'); end if;
 if v_pair.claimed_screen_id is null then
   if v_pair.expires_at<=now() then return jsonb_build_object('status','expired'); end if;
   return jsonb_build_object('status','waiting','expires_at',v_pair.expires_at);
 end if;
 if v_pair.token_delivered_at is not null then return jsonb_build_object('status','claimed'); end if;
 v_token:=encode(extensions.gen_random_bytes(32),'hex');
 update screens set device_token_hash=encode(extensions.digest(v_token,'sha256'),'hex'),last_seen_at=now() where id=v_pair.claimed_screen_id;
 update pairing_sessions set token_delivered_at=now() where id=v_pair.id;
 return jsonb_build_object('status','claimed','device_token',v_token,'screen_id',v_pair.claimed_screen_id);
end $$;

create or replace function public.tv_get_program(p_token text) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v_screen screens%rowtype; v_branch branches%rowtype; v_items jsonb; v_today date;
begin
 select * into v_screen from screens where device_token_hash=encode(extensions.digest(p_token,'sha256'),'hex') limit 1;
 if not found then return jsonb_build_object('status','invalid'); end if;
 select * into v_branch from branches where id=v_screen.branch_id;
 v_today:=(now() at time zone 'America/Mexico_City')::date;
 select coalesce(jsonb_agg(payload order by sort_order,published_at),'[]'::jsonb) into v_items
 from published_items where branch_id=v_screen.branch_id
   and (starts_on is null or starts_on<=v_today) and (ends_on is null or ends_on>=v_today);
 update screens set last_seen_at=now() where id=v_screen.id;
 return jsonb_build_object('status','ok','screen',jsonb_build_object('id',v_screen.id,'name',v_screen.name,'rotation',v_screen.rotation,'reload_requested_at',v_screen.reload_requested_at),
  'branch',to_jsonb(v_branch),'items',v_items,'server_time',now());
end $$;

create or replace function public.tv_heartbeat(p_token text,p_current_title text default '') returns jsonb language plpgsql security definer set search_path=public,extensions as $$
begin
 update screens set last_seen_at=now(),current_ad_title=left(coalesce(p_current_title,''),160)
 where device_token_hash=encode(extensions.digest(p_token,'sha256'),'hex');
 if not found then return jsonb_build_object('status','invalid'); end if;
 return jsonb_build_object('status','ok');
end $$;

revoke all on function public.tv_create_pairing() from public;
revoke all on function public.tv_poll_pairing(text) from public;
revoke all on function public.tv_get_program(text) from public;
revoke all on function public.tv_heartbeat(text,text) from public;
revoke all on function public.claim_pairing(text,uuid,text) from public;
grant execute on function public.tv_create_pairing() to anon,authenticated;
grant execute on function public.tv_poll_pairing(text) to anon,authenticated;
grant execute on function public.tv_get_program(text) to anon,authenticated;
grant execute on function public.tv_heartbeat(text,text) to anon,authenticated;
grant execute on function public.claim_pairing(text,uuid,text) to authenticated;
