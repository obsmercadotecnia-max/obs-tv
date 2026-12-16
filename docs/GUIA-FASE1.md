# Panel de Cartelería OBS · Fase 1.3 visual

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
4. Panel: http://localhost:5188/ · TV: http://localhost:5188/tv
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
Caché completa sin internet y video desde caché son Fase 2. En Fase 1.3 visual no hay Service Worker: al cargar se desregistra cualquier Service Worker viejo de este origen y se borran sus cachés para que no bloquee la app.

## Corrección de permisos Etapa 1.1

Si aparece `permission denied for table branches`, ejecuta completo `supabase/migrations/202612160004_etapa1_permisos.sql` en Supabase SQL Editor y recarga el panel en http://localhost:5188/. No necesitas cambiar `.env`.
