# Panel de Cartelería OBS · Etapa 4 · reproductor por link (sobre Etapa 3)

`/tv` abre con botón enorme enfocado «Iniciar pantalla completa» (OK del control remoto). En pantalla completa no hay botones ni cursor; si se sale, el botón reaparece. Nunca se recarga la página: el botón Recargar del panel vuelve a pedir los datos y ya no hay recarga diaria. Sin internet sigue reproduciendo la última programación y sus archivos (Service Worker con cachés versionadas `obs-carteleria-*-v4`, video desde caché con rangos, nunca respuestas vacías). Fundido de 600 ms entre anuncios precargando el siguiente. Wake Lock al abrir, al entrar a pantalla completa y al volver a la pestaña.

**Audio de video:** en el editor, cada zona de video trae «Reproducir con audio en la TV» (apagado por defecto) y volumen. El navegador solo deja sonar el audio después del toque en «Iniciar pantalla completa»; sin ese toque, o si la TV bloquea el audio, el video se ve en silencio y nunca se congela.

Puerto **5190**. Sin SQL nuevo. Copia tu `.env` anterior, doble clic a INICIAR-WINDOWS.bat y abre http://localhost:5190/ (TV en http://localhost:5190/tv). Guía y límites de TV por link en `docs/GUIA-ETAPA4.md`.

---
# Panel de Cartelería OBS · Etapa 3 · editor tipo OptiSigns (sobre Etapa 2)

Editor sin scroll de página en computadora: plantillas y zonas a la izquierda, lienzo vertical completo al centro (clic en una zona o arrastra una imagen/video encima), opciones de la zona a la derecha. Barra superior con nombre, Deshacer/Rehacer, Ver en pantalla completa, Guardar y Publicar. Guías y medidas apagadas por defecto. Selector de sucursal para previsualizar y botón Reproducir ciclo con los tiempos reales. Imagen/video con Ajustar o Rellenar y encuadre. Sucursales, fechas y duración van en el paso final Publicar, separados del diseño. En celular el lienzo queda fijo arriba y las opciones abajo. Puerto 5189. Sin SQL nuevo: el encuadre se guarda en el diseño JSON ya existente. Copia tu `.env` anterior a esta carpeta, doble clic a INICIAR-WINDOWS.bat y abre http://localhost:5189/ (TV en http://localhost:5189/tv).

# Panel de Cartelería OBS · Etapa 2 · vista previa real (sobre Fase 1.3) visual

Pantalla de sucursal inmersiva con microinteracciones, vista previa fiel fija, creador por secciones y zona viva editable: logo, sucursal, hora, fecha, abierto/cerrado, cuenta regresiva, aviso, WhatsApp, Red Azul y clima por configurar con fuente comercial (sin Open-Meteo). Colores OBS, Montserrat y logo real. Puerto 5189. No necesita SQL nuevo: la zona viva se guarda dentro del diseño JSON ya existente.

# Panel de Cartelería OBS · Etapa 2 · vista previa real (sobre Fase 1.3) visual

> Corrección: sin Service Worker en Fase 1. El sw.js viejo de localhost:5183 devolvía respuestas inválidas (`Failed to convert value to Response`) y bloqueaba `main.tsx`. Esta versión abre en puerto nuevo 5189 y al cargar desregistra Service Workers viejos de su origen y borra sus cachés. Cierra las pestañas de 5183/5184 y copia tu `.env` anterior a esta carpeta.

## Qué quedó construido
- Panel móvil en español con 3 secciones: Anuncios, Pantallas y Sucursales.
- Creador de pantalla con plantillas por zonas (Completa, Con franja, 3 zonas, Principal+QR, Dos mitades, Principal+2, Cuadrícula 2×2, Columnas), medidas exactas, vista previa fiel fija, imagen/video/QR/texto/bienvenida/capa viva por zona, sucursales y fechas. Borrador y Publicar cambios.
- TV vertical `/tv`: código aleatorio de 6 dígitos por 15 minutos, credencial propia, lienzo 1080×1920, Completa o Con franja 360, imagen 10 s, video según duración, sin sonido, nunca en blanco, señal cada 60 s.
- Supabase: Auth, base de datos, Storage, Realtime y RLS. La TV solo lee su programación y escribe su señal mediante funciones seguras.
- Sin clima. Horarios America/Mexico_City. Sin datos importantes en localStorage; ahí solo vive la credencial de esa TV.
- 11 sucursales cargadas, horario inicial y WhatsApp 443 471 9644. Direcciones/teléfonos/Maps/fotos vacíos hasta capturarlos.

## 1. Crear Supabase nuevo
1. Entra a supabase.com e inicia sesión.
2. New project. Nombre: `carteleria-obs`. Elige región cercana y guarda la contraseña de base de datos en tu gestor, no en el chat.
3. Espera a que termine de crear.
4. Menú izquierdo: SQL Editor → New query.
5. Proyecto nuevo: abre `supabase/migrations/202612160001_fase1.sql`, copia todo, pégalo y pulsa Run. Proyecto ya creado en Fase 1: ejecuta solo `supabase/migrations/202612160002_fase1_1.sql` (corrige código TV/pgcrypto y agrega diseño por zonas).
6. Si avisa que una tabla ya está en Realtime, borra solo esa línea `alter publication...` y vuelve a Run.
7. Authentication → Users → Add user: crea tu correo y contraseña del panel.
8. Authentication → Providers → Email: deja Email activado y desactiva permitir registro público / sign-ups si tu plan lo muestra.
9. Project Settings → API: copia Project URL y anon public key. Nunca copies service_role al panel ni a Netlify.

## 2. Probar en tu computadora
1. Copia `.env.example` como `.env.local`.
2. Pega URL en `VITE_SUPABASE_URL` y anon key en `VITE_SUPABASE_ANON_KEY`.
3. Doble clic a `INICIAR-WINDOWS.bat` o ejecuta `npm install` y `npm run dev`.
4. Panel: http://localhost:5189/ · TV: http://localhost:5189/tv
5. Sin `.env.local`, abre en demostración para ver la interfaz, pero no sincroniza entre dispositivos.

## 3. GitHub
1. github.com → New repository → nombre `panel-carteleria-obs`, Private, sin README.
2. En la carpeta del proyecto ejecuta los comandos que GitHub muestra para subir un repositorio existente.
3. No subas `.env.local`; ya está ignorado.

## 4. Netlify
1. netlify.com → Add new site → Import an existing project → GitHub → `panel-carteleria-obs`.
2. Build command: `npm run build`. Publish directory: `dist`.
3. Site configuration → Environment variables: agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
4. Deploy site. Al terminar tendrás HTTPS.
5. Panel: la dirección principal. TV: esa dirección + `/tv`.

## Prueba de aceptación Fase 1
1. En una TV o computadora de otra red abre `/tv`; debe mostrar código de 6 dígitos.
2. En tu celular con datos móviles abre el panel, inicia sesión, Pantallas → escribe código, elige sucursal y Conectar TV.
3. Anuncios → + Nuevo anuncio → sube imagen → Todas → Desde hoy → Guardar → Publicar cambios.
4. Debe verse en la TV en menos de 2 minutos. Repite con video MP4 H.264 menor a 50 MB.
5. Recarga panel y TV: debe seguir ahí y la TV no debe pedir código otra vez.
6. Pantallas debe marcarla conectada y decir qué muestra.

## No probado todavía
Sin tus cuentas nuevas no se probó Supabase real, login real, subida real a Storage, enlace TV real entre redes, Netlify ni GitHub remoto. Sí se probó compilación, pruebas automáticas y rutas locales `/` y `/tv`.
Caché completa sin internet y video desde caché son Fase 2; en Fase 1 solo queda cascarón básico de Service Worker.

## Etapa 2 · vista previa real
Antes de abrir esta versión, ejecuta en Supabase SQL Editor: `supabase/migrations/202612160003_etapa1_errores_graves.sql`. Copia tu `.env` anterior. Panel http://localhost:5189/ · TV http://localhost:5189/tv
Correcciones: TV no se desenlaza sin internet (solo `invalid` borra credencial), publicar con `where`, duración real del video más largo, giro 90/270 llena pantalla, no guardar zonas vacías ni mostrar medidas en TV, errores visibles, vista previa de Pantallas con contenido publicado y botón Publicar calculado contra lo publicado tras recargar.

## Corrección de permisos Etapa 1.1

Si el panel muestra `permission denied for table branches`, ejecuta en Supabase SQL Editor `supabase/migrations/202612160004_etapa1_permisos.sql`. Agrega los GRANT que faltaban para `authenticated`, reafirma RLS/Storage y no abre edición a `anon`. Puerto sigue en 5189.

## Etapa 2 · vista previa real (puerto 5189)
Stage único 1080×1920 px usado en editor, miniaturas, vista previa de pantalla y TV; se ajusta solo con transform scale. Dentro del Stage todo en px, margen 48 y texto mínimo 28. Composiciones completa/media/cuarto/franja, límites con contador, contenidos que no caben no se ofrecen y franja con máximo 3 elementos.
Prueba visual: `npm run test:stage` (Playwright, 8 plantillas × 5 contenidos con textos largos; capturas en `capturas-etapa2/`).
