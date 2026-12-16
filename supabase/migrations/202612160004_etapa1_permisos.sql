-- Panel de Cartelería OBS · Etapa 1.1 (permisos)
-- Ejecutar completo en Supabase > SQL Editor.
-- Corrige: permission denied for table branches.
-- Causa: existían políticas RLS, pero faltaban los GRANT de tabla para
-- el rol authenticated. RLS filtra filas; GRANT permite usar la tabla.
-- No abre edición a anon: las TVs siguen usando solo funciones RPC.

begin;

-- PostgREST necesita poder entrar al esquema. Esto no concede datos por sí solo.
grant usage on schema public to anon, authenticated;

-- Cerrar acceso directo de anon/PUBLIC a las tablas del panel.
revoke all on table
  public.branches,
  public.screens,
  public.pairing_sessions,
  public.claim_attempts,
  public.ads,
  public.ad_branches,
  public.published_items,
  public.publications
from public, anon;

-- Panel autenticado: CRUD solo donde la app lo necesita.
grant select, insert, update, delete on table
  public.branches,
  public.screens,
  public.ads,
  public.ad_branches
to authenticated;

-- Historial/publicado: el panel solo lee. Publicar se hace con la RPC
-- security definer public.publish_changes(text).
revoke insert, update, delete on table
  public.published_items,
  public.publications
from authenticated;
grant select on table
  public.published_items,
  public.publications
to authenticated;

-- pairing_sessions y claim_attempts quedan sin acceso directo:
-- solo las funciones security definer pueden tocarlas.
revoke all on table public.pairing_sessions, public.claim_attempts
from authenticated;

-- Secuencias identity usadas por tablas del proyecto.
-- usage/select permite nextval/currval si una operación autenticada lo requiere;
-- no concede setval ni acceso directo a pairing/claim.
revoke all on sequence
  public.published_items_id_seq,
  public.claim_attempts_id_seq
from public, anon;
grant usage, select on sequence public.published_items_id_seq to authenticated;
revoke all on sequence public.claim_attempts_id_seq from authenticated;

-- Reafirmar RLS y políticas del panel (idempotente).
alter table public.branches enable row level security;
alter table public.screens enable row level security;
alter table public.pairing_sessions enable row level security;
alter table public.claim_attempts enable row level security;
alter table public.ads enable row level security;
alter table public.ad_branches enable row level security;
alter table public.published_items enable row level security;
alter table public.publications enable row level security;

drop policy if exists panel_branches on public.branches;
create policy panel_branches on public.branches
  for all to authenticated using (true) with check (true);

drop policy if exists panel_screens on public.screens;
create policy panel_screens on public.screens
  for all to authenticated using (true) with check (true);

drop policy if exists panel_ads on public.ads;
create policy panel_ads on public.ads
  for all to authenticated using (true) with check (true);

drop policy if exists panel_ad_branches on public.ad_branches;
create policy panel_ad_branches on public.ad_branches
  for all to authenticated using (true) with check (true);

drop policy if exists panel_published_read on public.published_items;
create policy panel_published_read on public.published_items
  for select to authenticated using (true);

drop policy if exists panel_publications_read on public.publications;
create policy panel_publications_read on public.publications
  for select to authenticated using (true);

-- Storage: bucket público de lectura para que la TV cargue imagen/video.
-- anon solo puede leer objetos del bucket carteleria; nunca subir/editar/borrar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'carteleria', 'carteleria', true, 52428800,
  array['image/jpeg','image/png','image/webp','video/mp4']
)
on conflict (id) do update
set public = true,
    file_size_limit = 52428800,
    allowed_mime_types = excluded.allowed_mime_types;

grant select on table storage.objects to anon, authenticated;
grant insert, update, delete on table storage.objects to authenticated;
revoke insert, update, delete on table storage.objects from anon, public;

drop policy if exists carteleria_public_read on storage.objects;
create policy carteleria_public_read on storage.objects
  for select to public
  using (bucket_id = 'carteleria');

drop policy if exists carteleria_panel_insert on storage.objects;
create policy carteleria_panel_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'carteleria');

drop policy if exists carteleria_panel_update on storage.objects;
create policy carteleria_panel_update on storage.objects
  for update to authenticated
  using (bucket_id = 'carteleria')
  with check (bucket_id = 'carteleria');

drop policy if exists carteleria_panel_delete on storage.objects;
create policy carteleria_panel_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'carteleria');

-- RPC: TV anon solo enlaza/consulta/reporta con su credencial;
-- conectar y publicar quedan solo para authenticated.
revoke all on function public.tv_create_pairing() from public;
revoke all on function public.tv_poll_pairing(text) from public;
revoke all on function public.tv_get_program(text) from public;
revoke all on function public.tv_heartbeat(text, text) from public;
revoke all on function public.claim_pairing(text, uuid, text) from public, anon;
revoke all on function public.publish_changes(text) from public, anon;

grant execute on function public.tv_create_pairing() to anon, authenticated;
grant execute on function public.tv_poll_pairing(text) to anon, authenticated;
grant execute on function public.tv_get_program(text) to anon, authenticated;
grant execute on function public.tv_heartbeat(text, text) to anon, authenticated;
grant execute on function public.claim_pairing(text, uuid, text) to authenticated;
grant execute on function public.publish_changes(text) to authenticated;

commit;

-- Comprobación opcional: debe devolver filas para authenticated y
-- ninguna de INSERT/UPDATE/DELETE para anon en tablas public del panel.
-- select grantee, table_name, privilege_type
-- from information_schema.role_table_grants
-- where table_schema = 'public'
--   and grantee in ('anon', 'authenticated')
-- order by grantee, table_name, privilege_type;
