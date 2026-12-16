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
