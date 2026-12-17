# Etapa 5 · Diseño premium OBS (1.8.0)

Diseño aplicado sin cambiar la lógica de la 1.7.8: ciclo, video fluido, enlace recuperable, modo ligero Roku/Tizen/webOS/Fire TV, rotación automática, publicación y logo grande quedan intactos.

## Criterio visual

- Panel tipo Linear/Stripe: blanco, retícula de 8 px, bordes de 1 px, radios 12/16, sombras suaves, una acción principal azul por vista.
- Pantallas tipo Apple/Nike/Porsche: fondo blanco, mucho aire, logo real protagonista, un solo acento azul eléctrico, sin brillos, rebotes ni píldoras pulsantes.
- Colores OBS: marino `#0A1E4A`, eléctrico `#0066FF`, cielo `#35B6FF`, blanco. Montserrat en todo.
- Iconos lineales propios; sin emojis en navegación ni controles.
- Microinteracciones de 200 ms en panel y fundido de 600 ms en TV. `prefers-reduced-motion` y modo ligero apagan animaciones no esenciales.
- Botones de al menos 44 px, foco visible, contraste AA en texto y controles principales.
- Estados claros en español: cargando con esqueleto, vacío con siguiente paso, éxito/error en aviso, error de acceso junto al formulario.

## Publicar

Descomprime la corrección encima del proyecto y corre:

```powershell
git add -A
git commit -m "1.8.0 etapa 5 diseno premium"
git push
```

Espera Actions en verde. En la TV debe verse `v1.8.0 · SW v14-etapa5-premium` antes de pantalla completa. Sin SQL nuevo.

## Prueba en pantalla real

1. Abre `obssoluciones.com/main/tv` en Android/Google TV o stick.
2. Confirma logo nítido, ciclo completo y video fluido en dos vueltas.
3. Apaga y enciende: no debe pedir código otra vez si el navegador conserva el enlace.
4. En Roku sin stick la barra del navegador sigue siendo límite del sistema, no de la app.
