-- Panel de Cartelería OBS · Etapa 1 (errores graves)
-- Ejecutar completo en Supabase > SQL Editor. No borra datos de anuncios ni sucursales.
-- Corrige publish_changes: el delete lleva where para que la API no lo bloquee.
create or replace function public.publish_changes(p_summary text) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v_screens int;
begin
 if auth.uid() is null then raise exception 'Inicia sesión'; end if;
 delete from published_items where id is not null;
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
revoke all on function public.publish_changes(text) from public;
grant execute on function public.publish_changes(text) to authenticated;
