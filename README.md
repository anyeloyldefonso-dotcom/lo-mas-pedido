# LO MÁS PEDIDO - Tienda de Streaming en Soles

Tienda web de servicios de streaming en soles peruanos (S/), con envío por WhatsApp, panel de perfil y boleta descargable.

## Estructura
- `index.html` — Estructura principal
- `style.css` — Estilos visuales
- `app.js` — Lógica principal de la aplicación
- `boleta-png.js` — Módulo de descarga de boleta en PNG

## Uso
1. Crea una carpeta y guarda los 5 archivos dentro.
2. Abre `index.html` en tu navegador.
3. Para descargar PNG correctamente, usa un servidor local (ej. Live Server de VS Code) debido a las políticas de CORS de `html2canvas`.

## Características
- Catálogo de servicios y combos streaming
- Carrito de compras con selección de meses (1, 2, 3, 6, 12)
- Panel de perfil con localStorage
- Boleta digital con descuentos y ahorros
- Envío por WhatsApp (51948280547)
- Descarga de boleta en PNG
- Globo de bienvenida (una sola vez por sesión)