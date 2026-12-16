# Cartelería OBS en GitHub Pages (sin Netlify)

## Antes de empezar: privado o público
- Repositorio **público**: GitHub Pages funciona en plan gratuito.
- Repositorio **privado**: GitHub Pages requiere plan de pago (Pro/Team/Enterprise). Aun así, el sitio publicado queda accesible para cualquiera que tenga el link; el control de acceso a Pages es función Enterprise. La protección real es el login del panel + RLS de Supabase.
- Nunca subas `.env`, contraseñas ni `service_role`. La llave `anon/publishable` sí viaja dentro del JavaScript publicado (es pública por diseño); por eso RLS debe estar activa.

## 1. Crear el repositorio
1. GitHub → **New repository**.
2. Nombre sugerido: `panel-carteleria-obs`.
3. Elige **Public** si estás en plan gratuito, o **Private** si tienes plan de pago.
4. No marques README ni .gitignore (ya van en el proyecto).
5. Sube todo el contenido de esta carpeta a la rama **main**. No subas `node_modules`, `dist` ni `.env`.

## 2. Guardar las variables de Supabase
En el repo: **Settings → Secrets and variables → Actions**.
1. Pestaña **Variables → New repository variable**: `VITE_SUPABASE_URL` = la URL de tu proyecto Supabase.
2. Pestaña **Secrets → New repository secret**: `VITE_SUPABASE_ANON_KEY` = llave anon/publishable.
3. No pegues estos valores en chats ni en archivos del repo.

## 3. Activar Pages
1. **Settings → Pages**.
2. En **Build and deployment → Source** elige **GitHub Actions**.
3. Ve a la pestaña **Actions**: el flujo “Publicar en GitHub Pages” compila, prueba y publica solo en cada push a `main`. También puedes correrlo con **Run workflow**.

## 4. Links que vas a usar
Si tu usuario es `USUARIO` y el repo `panel-carteleria-obs`:
- Panel (celular/computadora): `https://USUARIO.github.io/panel-carteleria-obs/`
- TV (otra red, otra ciudad): `https://USUARIO.github.io/panel-carteleria-obs/tv`
La ruta `/tv` funciona porque la compilación copia `index.html` a `404.html` (truco SPA de Pages); el navegador puede registrar un 404 en consola, pero la pantalla carga. Respaldo: `.../panel-carteleria-obs/#/tv`.

## 5. Prueba entre redes
1. En la TV abre el link `/tv`, presiona **Iniciar pantalla completa** con OK y conecta el código en el panel.
2. Desde tu celular con datos móviles entra al panel, sube imagen y video, **Publicar cambios**.
3. Debe verse en la TV en menos de 2 minutos. Desconecta el internet de la TV 10 minutos: sigue reproduciendo desde caché sin pedir código.

## Límites de GitHub Pages
- Solo sitio estático: no hay servidor ni variables en tiempo de ejecución; las `VITE_` se incrustan al compilar. Si cambias una variable, vuelve a correr el flujo.
- Tamaño del sitio publicado: máximo 1 GB. Ancho de banda suave: 100 GB/mes. Compilaciones: 10 por hora.
- No se pueden poner encabezados HTTP propios ni redirecciones de servidor.
- Dominio propio (ej. `obssoluciones.com/tv`) se puede conectar después en Settings → Pages → Custom domain; requiere tocar DNS y esperar el certificado HTTPS.
- El Service Worker solo controla rutas bajo `/panel-carteleria-obs/`; por eso la TV debe abrir siempre ese link completo.
