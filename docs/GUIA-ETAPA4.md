# Etapa 4 · Reproductor por link — guía y límites

## Cómo se usa en la TV
1. Abre el link `/tv` en el navegador de la TV (o stick HDMI).
2. Presiona **OK** en el control: el botón «Iniciar pantalla completa» ya viene enfocado. Ese toque también habilita el audio de los videos que lo tengan activado.
3. Si nunca se ha conectado, muestra el código de 6 dígitos; enlázala desde el panel → Pantallas.
4. Diario en sucursal: solo prender la TV y presionar OK una vez. Si se sale de pantalla completa, el botón reaparece solo.

## Sin internet
- La TV guarda la última programación publicada y descarga sus imágenes y videos completos.
- Si se va el internet, sigue reproduciendo en ciclo, incluido el video desde caché, sin pedir código.
- Al volver la red, se actualiza sola en menos de 1 minuto (Realtime + consulta cada 60 s). La versión nueva entra cuando sus archivos ya bajaron.
- El botón **Recargar** del panel vuelve a pedir los datos; nunca recarga la página ni saca de pantalla completa.

## Audio
- Por zona de video en el editor: «Reproducir con audio en la TV» + volumen. Apagado por defecto.
- Límite del navegador: ningún link puede sonar solo al abrir; hace falta el toque de OK en «Iniciar pantalla completa». Después de ese toque, los videos con audio activado suenan a su volumen.
- Si la TV o el navegador bloquean el audio, el video sigue en silencio, sin congelarse.

## Lo que NO se puede lograr solo con un link (según modelo de TV)
- **Encender la TV sola** ni abrir el navegador al prenderla: eso depende de la TV/stick (algunos sticks Android permiten app de arranque; un link no).
- **Pantalla completa sin toque**: el navegador exige el OK del control; no se puede simular.
- **Audio sin toque**: igual, bloqueado por el navegador hasta la primera interacción.
- **Evitar el salvapantallas/menús de la TV**: Wake Lock ayuda donde el navegador lo soporta; si la TV tiene temporizador propio de apagado, hay que apagarlo en ajustes de la TV.
- **Girar la imagen por hardware**: el giro 90°/270° se hace por software en la página; funciona, pero el rendimiento depende del procesador de la TV.
- **Video 4K o códecs raros**: se acepta MP4 H.264 hasta 50 MB; si la TV no decodifica H.264 por hardware, el video puede ir lento. Recomendado 1080×1920.
- **Caché infinita**: el navegador pone límite de almacenamiento; con muchos videos pesados puede borrar caché vieja. La programación guardada se re-descarga al volver la red.

## Prueba de aceptación
1. Publica un anuncio con imagen y uno con video (uno con audio activado).
2. En la TV abre `/tv`, OK en «Iniciar pantalla completa»: se ve en ciclo, con fundido, y el video con audio suena.
3. Desconecta el internet 10 minutos: sigue mostrando imagen y video, sin pedir código y sin salir de pantalla completa.
4. Reconecta y publica un cambio desde el celular: aparece en menos de 2 minutos sin tocar la TV.

## Corrección video en TV real (1.6.2)
- El video arranca en silencio (`autoplay muted playsInline`), sin controles ni icono play gigante: hasta que reproduce se ve el respaldo blanco OBS.
- Al terminar (`ended`), fallar (`error`) o atorarse más de 10 s sin avanzar, salta solo al siguiente anuncio. El ciclo mezcla videos e imágenes sin quedarse pegado.
- Al presionar OK en «Iniciar pantalla completa» se reintenta la reproducción; el audio solo suena en videos activados.
- La caché ya no bloquea: la programación se muestra primero y los archivos se descargan en segundo plano. Caché `v5-video`: respuestas parciales/vacías se descartan, los rangos se sirven desde la copia completa y una URL firmada caducada no impide usar el archivo guardado.
- Códec: MP4 H.264 (AVC) + AAC. H.265/AV1 dentro de `.mp4` se rechaza al subir con mensaje para convertirlo.
- TV horizontal: rotación **0°** en Pantallas (el contenido vertical se ve centrado y derecho). 90°/270° solo para TVs montadas en vertical.

## Video intermitente: corrección 1.6.3
- **Watchdog:** si el video se pausa, se congela o se queda cargando, reintenta solo hasta 5 veces: reproducir → recargar conservando la posición → bajar directo de red por si la copia guardada está dañada → recargar. Si aun así no puede, muestra el respaldo OBS y salta al siguiente anuncio. Con un solo anuncio muestra la bienvenida 15 segundos y vuelve a intentar; nunca se queda pegado ni con el icono play gigante.
- **Precarga secuencial:** 4 segundos después de que arranca el anuncio actual, la TV descarga **un archivo a la vez**, empezando por el siguiente del ciclo. Ya no descarga todos los videos mientras reproduce (eso competía por internet y procesador y causaba que a veces sí y a veces no).
- **Caché `v6-video-estable`:** los rangos de video se sirven en streaming, sin cargar el archivo completo en memoria por cada pedazo que pide la TV. Una misma descarga se comparte entre precarga y reproductor.
- **Registro en Pantallas:** sin SQL nuevo. La TV reporta su estado en el latido y en **Panel → Pantallas** se ve junto a la TV: «Video: cargando», «Video: reintentando 2/5» o «Video: no compatible, saltando». Al recuperarse el aviso desaparece. También queda un registro local de los últimos 20 eventos en la TV.
- Solo el video más largo de un anuncio manda el fin; los videos cortos de otras zonas repiten en su zona y si uno secundario falla no corta todo el anuncio.

## Cómo exportar video para que la TV no se trabe (H.264)
La extensión `.mp4` no garantiza nada: adentro debe ir **H.264 (AVC)**, no H.265/HEVC ni AV1. Ajustes recomendados al exportar:
- Formato: **MP4**, códec de video **H.264 (AVC)**, perfil High o Main.
- Tamaño: el de su zona (pantalla completa vertical **1080×1920**). No subas 4K: la TV lo decodifica lento y se traba.
- Cuadros: **25 o 30 fps constantes** (no variable/VFR).
- Bitrate: **6–10 Mbps** en vertical completa; menos en zonas chicas. Máximo 50 MB por archivo.
- Audio: **AAC**, 44.1 o 48 kHz, 128 kbps. Sin audio también funciona.
- Activa **«Web optimized» / «Fast start»** si tu editor lo ofrece: el video arranca sin esperar a descargar completo.
- En HandBrake (gratis): preset «Fast 1080p30», Video Encoder **H.264 (x264)**, Framerate **30 constante**, y marca **Web Optimized**. En CapCut: exporta 1080×1920, 30 fps, bitrate recomendado/medio; evita «HEVC» si aparece la opción.
- Si un video ya publicado se traba seguido, vuelve a exportarlo con estos ajustes y súbelo de nuevo: casi siempre es H.265, 4K o bitrate demasiado alto.

## Horizontal 1920×1080 + fecha completa (1.7.0, 17 dic 2026)
- **Crear horizontal:** Panel → Anuncios → Nuevo anuncio → en el editor, arriba de Plantillas elige **Horizontal 1920×1080**. Salen 8 plantillas horizontales (Completa, Con franja OBS 1920×780 + 300, 3 zonas, Principal + capa viva lateral 1440 + 480, Principal + QR lateral, Dos mitades, Principal + 2 módulos, Cuadrícula 2×2). Cada zona dice su medida exacta: diseña el archivo a esa medida y no se recorta. La vista previa es el mismo lienzo 1920×1080 escalado, fiel a la TV.
- **Vertical intacto:** las 8 plantillas 1080×1920 y el video estable (watchdog, precarga secuencial, caché v6) no cambiaron.
- **TV horizontal:** en Panel → Pantallas deja la rotación en **0° · TV horizontal**. Un anuncio horizontal se ve completo 1920×1080, sin recorte y sin girar. **90°/270° · TV vertical** sigue solo para TVs montadas en vertical con anuncios verticales. En un mismo ciclo pueden mezclarse anuncios verticales y horizontales: cada uno se ajusta completo a la pantalla (con franjas blancas si la orientación no coincide con la TV).
- **Fecha completa:** la capa viva ya nunca corta la fecha con «…». En franja vertical angosta baja a dos líneas («Miércoles 16 de / diciembre»); en horizontal cabe en una línea. El tamaño se calcula contra el peor caso «Miércoles 30 de septiembre» en todas las zonas, verticales y horizontales.
- **Sin SQL nuevo:** la orientación viaja dentro del diseño guardado del anuncio. No hay que correr nada en Supabase.
- **Pruebas:** `npm test` 27/27 (incluye: plantillas horizontales cubren 1920×1080 exacto sin traslape; fecha completa en ≤2 líneas en las 40 zonas; sin `text-overflow: ellipsis` en la capa viva). Build GitHub Pages con base `/obs-tv/` correcto.
- **No probado:** TV física horizontal ni vertical con esta versión, ni captura visual en navegador (sin Chromium en el entorno de construcción). Pendiente tu prueba mañana antes de Etapa 5: crear un anuncio horizontal con franja, publicarlo y verlo completo en la TV; y revisar que la fecha se lea entera en la franja vertical.

### Publicar esta corrección (GitHub Pages)
1. Descomprime `panel-carteleria-obs-etapa4-horizontal-fecha-correccion.zip` **encima** de tu carpeta del proyecto (la que tiene `.git`), reemplazando archivos. No borres tu `.env`.
2. En esa carpeta, en terminal:
   ```
   git add -A
   git commit -m "Horizontal 1920x1080 y fecha completa sin corte"
   git push
   ```
3. Espera el deploy verde en GitHub → Actions. Panel: https://obsmercadotecnia-max.github.io/obs-tv/ · TV: https://obsmercadotecnia-max.github.io/obs-tv/tv
4. Prueba: crea un anuncio **Horizontal → Con franja OBS**, sube una imagen 1920×780, publica y míralo en la TV (rotación 0°). Revisa la fecha completa en la franja.


## Bienvenida, capa viva y rotación (1.7.1)
- Bienvenida y capa viva se pueden poner en cualquier zona, vertical u horizontal: la composición se adapta a la medida exacta (fila, dividida con foto o apilada), en blanco premium, sin cortarse ni encimarse.
- Rotación por defecto en TV horizontal: contenido horizontal a 0° y contenido vertical girado 90° para llenar la pantalla. En Panel → Pantallas cada TV puede fijar la dirección vertical en 90° o 270°, o dejarla en Automático.

## Publicación, logo, video, imágenes y diagnóstico (1.7.2)
- **Versión visible:** antes de pantalla completa, `/tv` muestra abajo a la izquierda `v1.7.4 · SW v9-enlace-tv`.
- **Revisar publicación en GitHub:** repo `obs-tv` → pestaña **Actions** → corrida más reciente de **Publicar en GitHub Pages**. Debe tener palomita verde en `build` y `deploy`. Si `npm test` falla, no se publica y la TV sigue con la versión anterior.
- **Logo en GitHub Pages:** todas las rutas usan la base real del repositorio. En Panel → Pantallas se muestra la dirección completa de TV con botón **Copiar dirección**.
- **Logo actual (1.7.8):** PNG grande **1200×417 px**, azul OBS `#0092FF` con fondo transparente, importado en el bundle (`src/assets/logo-obs.png`) para no depender de rutas en GitHub Pages. Sobre blanco se usa azul; sobre azul marino/eléctrico la app lo pasa a blanco con filtro, conservando la transparencia. No hay SVG en el proyecto.
- **Video al subir:** se leen las pistas reales y se convierte en el navegador con Mediabunny/WebCodecs a MP4 H.264 High nivel 4.1 o menor, yuv420p, máximo 1080×1920 o 1920×1080, 30 fps, unos 8 Mbps, AAC y Fast Start. Hay barra de progreso. Máximo **51 s** para quedar debajo de 50 MB a ese bitrate. Si el navegador no puede decodificar/codificar, rechaza y explica cómo exportarlo en CapCut/HandBrake.
- **Un video por anuncio:** el editor bloquea un segundo video porque muchas TVs no reproducen dos a la vez.
- **Reproducción:** un solo anuncio con video usa `loop` sin destruir el elemento. Varios anuncios usan dos capas permanentes; la siguiente se precarga y decodifica oculta y el fundido empieza con su primer cuadro. Un programa nuevo entra solo cuando todos sus archivos descargaron completos; mientras sigue el anterior.
- **Miniaturas:** el panel muestra imagen fija (póster) del video, no reproduce el video en la lista.
- **Imágenes:** se guarda el original y una versión WebP calidad 92 del tamaño exacto de la zona, sin agrandar la imagen; si es chica avisa «Se verá pixelada. Súbela de al menos ___ × ___». El fondo borroso se genera una vez al subir; la TV ya no usa `filter: blur`. Archivos con `cacheControl` de un año.
- **Diagnóstico:** abre la dirección de TV con `?diagnostico=1` al final. Muestra navegador, resolución, devicePixelRatio, formatos, caché, versión SW, patrón de nitidez y video de prueba sin giro y con giro CSS 90°, con error y cuadros perdidos. Fotografía esa pantalla antes de dar por resuelto el giro en esa TV.
- **Solo se comprueba en TV real:** ciclo de video 30 minutos sin negro/blanco/logo entre vueltas, mezcla 2 videos + 2 imágenes, apagar/prender sin internet y nitidez de foto 1080×1920 con texto pequeño.


## Enlace de TV recuperable (1.7.4)
- Antes de publicar esta versión, ejecuta una vez en Supabase → SQL Editor el archivo `supabase/migrations/202612170005_enlace_tv_recuperable.sql`.
- Si una TV ya estaba atorada mostrando el código y no cierras esa pantalla, al correr el SQL debe cambiar sola en el siguiente sondeo, sin meter otro código.
- La TV sondea de inmediato y cada 2 segundos, reanuda el mismo código si se recarga y cambia a contenido aunque su navegador no pueda guardar la credencial; en ese caso avisa antes de pantalla completa que al apagarla puede pedir código otra vez.
- En el panel, una pantalla recién reclamada dice «Esperando confirmación de la TV» hasta que la TV confirma; ya no se presenta como conectada solo por aceptar el código.

## TVs débiles: Roku, Tizen, webOS, Fire TV (1.7.5)
- Modo ligero automático en Roku/Philips, Samsung Tizen, LG webOS, Fire TV, Android/Google TV y navegadores sin Service Worker o pantalla completa: sin SW, una sola capa, sondeo cada 15 s, programa aplicado al instante y estado visible abajo a la izquierda (sucursal · pantalla · conexión · versión · ligero).
- Si una TV muestra otra sucursal: en el panel, Pantallas → selector de sucursal de esa TV; o en la TV abre `/tv?reset=1` y enlaza de nuevo eligiendo la sucursal (ya no hay sucursal por defecto al conectar).
- Diagnóstico: `/tv?diagnostico=1` muestra modo, enlace guardado y programa guardado.
- Límite real: el navegador de Roku no garantiza pantalla completa, Wake Lock ni guardar el enlace al apagar. Si tras 1.7.5 la TV sigue sin guardar enlace o se duerme, la solución confiable es un stick Android/Google TV o Fire TV con navegador, o una mini PC; la app ya entra en modo ligero ahí también.
