-- Panel de Cartelería OBS · Fase 1
-- Ejecutar completo en Supabase > SQL Editor. No contiene llaves.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table public.branches(
 id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null,
 address text not null default '', phone text not null default '', whatsapp text not null default '443 471 9644',
 maps_url text not null default '', photo_url text not null default '',
 hours jsonb not null default '{"mon":[["08:00","14:00"],["16:00","18:00"]],"tue":[["08:00","14:00"],["16:00","18:00"]],"wed":[["08:00","14:00"],["16:00","18:00"]],"thu":[["08:00","14:00"],["16:00","18:00"]],"fri":[["08:00","14:00"],["16:00","18:00"]],"sat":[["08:00","14:00"]],"sun":[]}'::jsonb,
 closures jsonb not null default '[]'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.screens(
 id uuid primary key default gen_random_uuid(), branch_id uuid not null references public.branches(id) on delete restrict,
 name text not null default 'TV', rotation int not null default 0 check(rotation in (0,90,270)),
 device_token_hash text unique, last_seen_at timestamptz, current_ad_title text not null default '',
 reload_requested_at timestamptz, created_at timestamptz not null default now());
create table public.pairing_sessions(
 id uuid primary key default gen_random_uuid(), code_hash text not null, secret_hash text not null unique,
 expires_at timestamptz not null, claimed_screen_id uuid references public.screens(id) on delete set null,
 token_delivered_at timestamptz, created_at timestamptz not null default now());
create index pairing_code_idx on public.pairing_sessions(code_hash,expires_at);
create table public.claim_attempts(id bigint generated always as identity primary key,user_id uuid not null,created_at timestamptz not null default now());
create table public.ads(
 id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('image','video','qr')),
 title text not null default '', body text not null default '', link_url text not null default '',
 media_url text not null default '', media_path text not null default '', design jsonb, layout text not null default 'franja' check(layout in ('completa','franja')),
 duration_seconds numeric not null default 10 check(duration_seconds>0), sort_order int not null default 0,
 paused boolean not null default false, starts_on date, ends_on date, deleted_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.ad_branches(ad_id uuid not null references public.ads(id) on delete cascade,branch_id uuid not null references public.branches(id) on delete cascade,primary key(ad_id,branch_id));
create table public.published_items(
 id bigint generated always as identity primary key, ad_id uuid not null, branch_id uuid not null references public.branches(id) on delete cascade,
 payload jsonb not null, sort_order int not null default 0, starts_on date, ends_on date, published_at timestamptz not null default now());
create table public.publications(id uuid primary key default gen_random_uuid(),user_id uuid,summary text not null,screens_count int not null default 0,created_at timestamptz not null default now());

insert into public.branches(slug,name) values
('lazaro-cardenas','Lázaro Cárdenas'),('la-mira','La Mira'),('guacamayas','Guacamayas'),('patzcuaro','Pátzcuaro'),
('altozano','Altozano'),('villadiego','Villadiego'),('periferico','Periférico'),('uriangato','Uriangato'),
('zamora','Zamora'),('san-miguel','San Miguel de Allende'),('zihuatanejo','Zihuatanejo')
on conflict(slug) do nothing;

alter table public.branches enable row level security;
alter table public.screens enable row level security;
alter table public.pairing_sessions enable row level security;
alter table public.claim_attempts enable row level security;
alter table public.ads enable row level security;
alter table public.ad_branches enable row level security;
alter table public.published_items enable row level security;
alter table public.publications enable row level security;

-- Solo usuarios del panel (Auth, sin registro público). Las TVs no acceden a tablas: usan RPC con credencial propia.
create policy panel_branches on public.branches for all to authenticated using(true) with check(true);
create policy panel_screens on public.screens for all to authenticated using(true) with check(true);
create policy panel_ads on public.ads for all to authenticated using(true) with check(true);
create policy panel_ad_branches on public.ad_branches for all to authenticated using(true) with check(true);
create policy panel_published_read on public.published_items for select to authenticated using(true);
create policy panel_publications_read on public.publications for select to authenticated using(true);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('carteleria','carteleria',true,52428800,array['image/jpeg','image/png','image/webp','video/mp4'])
on conflict(id) do update set public=true,file_size_limit=52428800,allowed_mime_types=excluded.allowed_mime_types;
create policy carteleria_public_read on storage.objects for select to public using(bucket_id='carteleria');
create policy carteleria_panel_insert on storage.objects for insert to authenticated with check(bucket_id='carteleria');
create policy carteleria_panel_update on storage.objects for update to authenticated using(bucket_id='carteleria') with check(bucket_id='carteleria');
create policy carteleria_panel_delete on storage.objects for delete to authenticated using(bucket_id='carteleria');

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

create or replace function public.publish_changes(p_summary text) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v_screens int;
begin
 if auth.uid() is null then raise exception 'Inicia sesión'; end if;
 delete from published_items;
 insert into published_items(ad_id,branch_id,payload,sort_order,starts_on,ends_on)
 select a.id,ab.branch_id,to_jsonb(a),a.sort_order,a.starts_on,a.ends_on
 from ads a join ad_branches ab on ab.ad_id=a.id
 where a.deleted_at is null and a.paused=false;
 select count(*) into v_screens from screens s where exists(
   select 1 from ad_branches ab join ads a on a.id=ab.ad_id
   where ab.branch_id=s.branch_id and a.deleted_at is null and a.paused=false);
 insert into publications(user_id,summary,screens_count) values(auth.uid(),p_summary,v_screens);
 return jsonb_build_object('screens_count',v_screens,'published_at',now());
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
revoke all on function public.publish_changes(text) from public;
grant execute on function public.tv_create_pairing() to anon,authenticated;
grant execute on function public.tv_poll_pairing(text) to anon,authenticated;
grant execute on function public.tv_get_program(text) to anon,authenticated;
grant execute on function public.tv_heartbeat(text,text) to anon,authenticated;
grant execute on function public.claim_pairing(text,uuid,text) to authenticated;
grant execute on function public.publish_changes(text) to authenticated;

-- Realtime para publicar y monitoreo (si ya están, Supabase puede avisar duplicado: quitar esa línea y seguir).
alter publication supabase_realtime add table public.published_items;
alter publication supabase_realtime add table public.screens;
alter publication supabase_realtime add table public.publications;
