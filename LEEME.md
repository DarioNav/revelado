# Revelado: editor de fotos para el iPhone

App web instalable (carpeta `app/`). Aplica estilos tipo Lightroom: luz, color, HSL y gradación de color. Todo se procesa en el teléfono, sin IA y sin subir las fotos a ningún servidor.

## Subirla a internet (una sola vez, gratis)

El iPhone necesita abrirla desde una dirección **https**. La forma más simple es Netlify Drop:

1. En la PC, entrá a https://app.netlify.com/drop y creá una cuenta gratis.
2. Arrastrá la carpeta **`app`** completa a la página.
3. Te da una dirección del tipo `https://nombre-al-azar.netlify.app`. Desde el panel de Netlify le podés cambiar el nombre.

Otra opción es GitHub Pages: se sube la carpeta `app` a un repositorio y se activa Pages.

## Instalarla en el iPhone

1. Abrí la dirección en **Safari**.
2. Tocá el botón Compartir y elegí **Agregar a pantalla de inicio**.
3. Queda como app, con su ícono, y funciona sin conexión.

## Uso

- **+**: cargar una o varias fotos.
- Elegí el estilo (por defecto, *Warm Editorial*).
- **Intensidad del estilo**: de 0 a 150 %.
- **Solo esta foto**: exposición, temperatura y matiz para corregir cada foto por separado.
- **Mantené apretada la foto** para ver el original.
- **Ajustes del estilo**: todos los controles del preset (Luz, Color, Efectos, HSL y Gradación). Podés guardar el resultado como estilo nuevo.
- **Exportar** → **Guardar en Fotos**: JPG listo para Instagram (1080 o 1440 px de lado corto, o máxima calidad).

## Traer un estilo desde ChatGPT

1. En la app tocá **Importar estilo** y después **Copiar el pedido para ChatGPT**.
2. En ChatGPT pegá ese pedido junto con la imagen que te gusta (y si podés, también la original).
3. Copiá el JSON que te devuelve, pegalo en la app y tocá **Guardar y aplicar**.

El importador acepta claves en español o inglés, tablas con el formato `{"ajuste": "Contraste", "valor": 12}` y presets `.xmp` exportados desde Lightroom.

## Limitaciones

- Reproduce el **color y el tono**, no los cambios que inventa la IA (fondo desenfocado, luz nueva, retoque de piel).
- La columna *Luminancia* del HSL del Warm Editorial estaba cortada en la captura y quedó en 0. Si la tenés, podés cargarla desde *Ajustes del estilo*.
- Los estilos guardados quedan en ese teléfono. Para pasarlos a otro, usá **Ver JSON** → Copiar e importalo allá.
