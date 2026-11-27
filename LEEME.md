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

## Copiar el estilo de una foto editada por ChatGPT (recomendado)

1. Editá **una** foto en ChatGPT.
2. En la app tocá **Importar estilo** → **Copiar de una foto editada**.
3. Elegí la **original** y la **editada**, ponele un nombre y tocá **Calcular estilo** (tarda unos segundos).
4. La app alinea las dos fotos, mide cómo cambió cada color y guarda los ajustes como estilo. Después lo aplicás a todas las fotos de esa misma sesión.

Por qué así y no con los números que da ChatGPT: los valores que escribe ChatGPT ("Contraste +12, Sombras +20...") **no coinciden con la imagen que genera**. Medido sobre la foto del evento, aplicar sus números dejaba la diferencia casi igual que sin editar (12,7 contra 13,3 de error de color), mientras que copiando de la foto la diferencia baja a alrededor de 6, que es cerca del máximo posible (4,75) con una edición de color.

## Pegar un JSON o un preset de Lightroom

En **Importar estilo** → **Pegar JSON**. Acepta claves en español o inglés, tablas `{"ajuste": "Contraste", "valor": 12}` y presets `.xmp` de Lightroom.

## Limitaciones

- Reproduce el **color y el tono**. No reproduce lo que la IA *inventa*: fondo desenfocado, objetos borrados, cambios de luz por zonas o retoque de piel.
- ChatGPT edita cada foto distinto. Un estilo copiado de una foto funciona mejor en fotos con luz parecida (misma sesión o mismo lugar).
- Los estilos guardados quedan en ese teléfono. Para pasarlos a otro, usá **Ver JSON** → Copiar e importalo allá.
