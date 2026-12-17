-- 1.8.1 Clima por sucursal: ciudad editable por sucursal.
alter table public.branches add column if not exists weather_city text;
update public.branches set weather_city = case slug
  when 'lazaro-cardenas' then 'Lázaro Cárdenas, Michoacán'
  when 'la-mira' then 'La Mira, Michoacán'
  when 'guacamayas' then 'Guacamayas, Michoacán'
  when 'patzcuaro' then 'Pátzcuaro, Michoacán'
  when 'altozano' then 'Morelia, Michoacán'
  when 'villadiego' then 'Morelia, Michoacán'
  when 'periferico' then 'Morelia, Michoacán'
  when 'uriangato' then 'Uriangato, Guanajuato'
  when 'zamora' then 'Zamora, Michoacán'
  when 'san-miguel' then 'San Miguel de Allende, Guanajuato'
  when 'zihuatanejo' then 'Zihuatanejo, Guerrero'
  else weather_city end
where weather_city is null or weather_city = '';
