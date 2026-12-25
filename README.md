# Editor 3D online para piezas de impresión 3D

Combina figuras con medidas exactas, añade **roscas métricas, agujeros y cajas con tapa**, y descarga el **STL** o un **3MF con colores**. Funciona en el navegador, sin instalar nada y sin cuenta.

![Editor 3D con un soporte en L, un tornillo y una tuerca](portada.jpg)

👉 **Úsalo online:** https://expertos3d.com/software-3d/editor-3d-online (con guía paso a paso y preguntas frecuentes)

## Qué hace

- **Figuras:** caja, cilindro, esfera, cono, prisma, tubo, cuña, anillo y ranura, con las medidas en milímetros.
- **Tornillería:** tornillo, tuerca y agujero roscado de M3 a M24 con rosca real de 60°, o con tu propio diámetro y paso. También agujeros para tornillo con avellanado o alojamiento para la cabeza.
- **Cajas:** con tapa y postes para tornillos.
- **Operaciones:** unir, restar e intersecar. Después puedes seguir cambiando las medidas de cada pieza.
- **Archivos:** abre STL, exporta STL o 3MF con un color por pieza y guarda el proyecto para seguir otro día.
- **Visor 3D:** en expertos3d.com, un botón abre la pieza en el [visor 3D](https://expertos3d.com/software-3d/visor-3d-online) para revisar paredes finas, voladizos y tamaño, y el visor la puede devolver al editor. La pieza no se envía a ningún servidor. Formato: [`docs/PUENTE.md`](https://github.com/Expertos3D/visor-3d-online/blob/main/docs/PUENTE.md) del visor. En una copia suelta el botón solo aparece si el elemento `#e3ded` tiene `data-visor` con la ruta del visor.

## Primera pieza

1. Pulsa «Caja» y escribe sus medidas.
2. Pulsa «Agujero para tornillo»: aparece en rojo sobre la caja. Elige la métrica.
3. Pulsa «Restar».
4. Pulsa «Descargar STL».

En [`ejemplos/`](ejemplos) hay tres STL hechos con el editor: tornillo con tuerca, caja y soporte.

## Holgura de las roscas

El tornillo y la tuerca traen 0,15 mm de holgura por lado cada uno. Es un punto de partida, no una cifra garantizada: depende de tu impresora y del material. Imprime antes una prueba corta.

## Qué no hace

- No tiene bocetos ni redondeo de aristas cualesquiera.
- No exporta STEP.
- No repara mallas con huecos. El visor 3D corrige los defectos más comunes.

## Usarlo en tu ordenador

Descarga [`index.html`](index.html) y ábrelo en el navegador. Necesita conexión: al pulsar «Abrir el editor» carga dos bibliotecas desde jsDelivr. Tus piezas no se envían a ningún servidor.

Para cambiar el código, edita los archivos de `src/` y ejecuta `python3 build.py`, que vuelve a crear `index.html`.

## Licencia

Código bajo licencia MIT (ver [LICENSE](LICENSE)). Usa estas bibliotecas, que no se incluyen en el repositorio:

- [three.js](https://github.com/mrdoob/three.js) 0.187.0, licencia MIT
- [Manifold](https://github.com/elalish/manifold) 4.0.0, licencia Apache 2.0

Hecho por [EXPERTOS3D](https://expertos3d.com), guías de impresión 3D en español.

---

**EN:** Browser-based editor for 3D-printable parts: primitives with exact dimensions, real ISO metric threads, screw holes, boxes with lids, boolean operations, STL import, and STL / coloured 3MF export. Spanish interface. No account; your parts stay in your browser. Open `index.html` (needs a connection to load three.js and Manifold from jsDelivr) or use it online: https://expertos3d.com/software-3d/editor-3d-online
