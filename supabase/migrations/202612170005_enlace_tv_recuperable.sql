-- Panel de Cartelería OBS · 1.7.4 enlace de TV recuperable
-- Ejecutar completo una vez en Supabase > SQL Editor.
-- Corrige: el panel reclamaba el código, pero si la respuesta con la
-- credencial se perdía o la TV no podía guardarla, la pantalla se quedaba
-- mostrando el código para siempre porque la credencial solo se entregaba
-- una vez. Ahora el secreto de 256 bits de esa TV puede recuperar siempre
-- la MISMA credencial de la MISMA pantalla, sin crear otra.

create or replace function public.claim_pairing(p_code text,p_branch_id uuid,p_name text)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v_pair pairing_sessions%rowtype; v_screen uuid;
begin
 if auth.uid() is null then raise exception 'Inicia sesión'; end if;
 if (select count(*) from claim_attempts where user_id=auth.uid() and created_at>now()-interval '15 minutes')>=10 then
  raise exception 'Demasiados intentos. Espera 15 minutos.';
 end if;
 insert into claim_attempts(user_id) values(auth.uid());
 select * into v_pair
 from pairing_sessions
 where code_hash=encode(extensions.digest(p_code,'sha256'),'hex')
   and expires_at>now() and claimed_screen_id is null
 order by created_at desc limit 1 for update;
 if not found then raise exception 'Código no válido o vencido'; end if;
 insert into screens(branch_id,name,current_ad_title)
 values(p_branch_id,coalesce(nullif(trim(p_name),''),'TV'),'Esperando confirmación de la TV')
 returning id into v_screen;
 update pairing_sessions set claimed_screen_id=v_screen where id=v_pair.id;
 return jsonb_build_object('screen_id',v_screen,'status','claimed');
end $$;

create or replace function public.tv_poll_pairing(p_secret text)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v_pair pairing_sessions%rowtype; v_token text;
begin
 select * into v_pair
 from pairing_sessions
 where secret_hash=encode(extensions.digest(p_secret,'sha256'),'hex')
 limit 1 for update;
 if not found then return jsonb_build_object('status','invalid'); end if;

 if v_pair.claimed_screen_id is null then
  if v_pair.expires_at<=now() then return jsonb_build_object('status','expired'); end if;
  return jsonb_build_object('status','waiting','expires_at',v_pair.expires_at);
 end if;

 -- Credencial determinista derivada del secreto privado de esta TV y de su
 -- pantalla. Re-sondear devuelve la misma credencial; no se guarda en texto
 -- plano y una respuesta perdida ya no deja la TV atorada en el código.
 v_token:=encode(extensions.digest(
  'obs-tv-v2:'||p_secret||':'||v_pair.claimed_screen_id::text,'sha256'),'hex');
 update screens
 set device_token_hash=encode(extensions.digest(v_token,'sha256'),'hex'),
     last_seen_at=now(),
     current_ad_title=case
       when current_ad_title='Esperando confirmación de la TV' then 'Bienvenida'
       else current_ad_title end
 where id=v_pair.claimed_screen_id;
 if not found then return jsonb_build_object('status','invalid'); end if;
 update pairing_sessions
 set token_delivered_at=coalesce(token_delivered_at,now())
 where id=v_pair.id;
 return jsonb_build_object(
  'status','claimed','device_token',v_token,'screen_id',v_pair.claimed_screen_id);
end $$;

revoke all on function public.tv_poll_pairing(text) from public;
revoke all on function public.claim_pairing(text,uuid,text) from public,anon;
grant execute on function public.tv_poll_pairing(text) to anon,authenticated;
grant execute on function public.claim_pairing(text,uuid,text) to authenticated;
