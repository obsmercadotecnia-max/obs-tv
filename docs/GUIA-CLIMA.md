# Clima por sucursal (1.8.2)
Cada sucursal muestra el clima de su ciudad (Sucursales → "Ciudad para el clima").
Fuente comercial: WeatherAPI. La llave NUNCA va en el navegador ni en el chat.
1. Crea cuenta gratis en weatherapi.com y copia tu API key (no la pegues en chat).
2. Supabase proyecto panel-carteleria-obs → Edge Functions → Secrets: WEATHERAPI_KEY = tu llave.
3. Despliega la función `clima` (supabase/functions/clima) desde Supabase o CLI: `supabase functions deploy clima`.
4. Corre el SQL supabase/migrations/202612170006_clima_sucursal.sql en SQL Editor.
Sin llave/función, la pantalla dice "Clima por configurar" y no inventa datos.
