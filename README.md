# Guías de estudio GeoGuessr 🌍

Guías en PDF (una por continente + Fundamentos) para aprender a reconocer los 118 países y territorios que GeoGuessr trata como lugares del juego (los que tienen mapa oficial propio en geoguessr.com, consultados en su API `api/v3/social/maps/browse/popular/official`). Los lugares con algo de cobertura pero sin mapa propio (Egipto, Malí, Antártida, Svalbard, islas remotas…) van en una sola página de 'Rarezas' en Fundamentos (`data/rarezas.json`).

## PDFs (carpeta `pdf/`)

| Archivo | Contenido |
|---|---|
| `00-fundamentos.pdf` | Método, cámaras, líneas, bolardos, señales, STOP, alfabetos, matrículas, dominios, lista de países que conducen por la izquierda, tabla maestra de dominios y prefijos, todas las banderas |
| `01-europa.pdf` | 49 países y territorios |
| `02-asia.pdf` | 32 (incluye Turquía y Oriente Medio) |
| `03-africa.pdf` | 18 |
| `04-norteamerica.pdf` | 16 (incluye Centroamérica y Caribe) |
| `05-sudamerica.pdf` | 10 |
| `06-oceania.pdf` | 9 |
| `07-antartida.pdf` | 2 (Antártida y Georgia del Sur) |

Cada guía de continente tiene: portada, cómo usar la guía, zonas, tabla resumen (dominio, prefijo, lado, idiomas), índice, **una página por país** y páginas de banderas para ponerse a prueba.

## Datos (carpeta `data/`) — pensados para reutilizar en una web o app

- `continents.json`: continentes, zonas y paleta de colores pastel de cada uno.
- `countries/*.json`: una ficha por país. Campos:

```json
{
  "id": "es",                 // código ISO (o "us-ak" para subterritorios)
  "name": "España", "name_en": "Spain", "flag": "🇪🇸",
  "continent": "europa", "region": "Europa del Sur",
  "capital": "Madrid", "tld": ".es", "phone": "+34",
  "drive": "Derecha",         // "Izquierda" | "Derecha" | "—"
  "languages": ["Español", "Catalán"], "currency": "Euro (EUR)", "script": "Latino (ñ)",
  "plates": "descripción de las matrículas",
  "coverage": "generación de cámara y coche de Google",
  "clues": [{"k": "Carretera", "v": "..."}],   // cómo reconocerlo
  "zones": [{"name": "Norte verde", "text": "..."}],
  "tips": ["trucos rápidos"],
  "plonkit": "https://www.plonkit.net/spain"
}
```

- `fundamentos.json`: secciones de la guía de Fundamentos.

## Web interactiva (carpeta `web/`)

Publicada en https://roxisanm.github.io/geogeser/ (GitHub Pages, rama `gh-pages` = contenido de `web/`). Para actualizarla tras regenerar la web: `git subtree split --prefix web -b gh-pages && git push -f origin gh-pages`.

`web/index.html` es una app de una sola página (sin servidor): ábrela con doble clic. Tiene los 118 países con ficha, fotos y pistas; dibujos esquemáticos en SVG de bolardos, postes, líneas de carretera, matrículas, coches de Google, señales de STOP y chevrones (definidos por parámetros en `data/metas.json`); la sección Fundamentos; y un quiz (bandera, dominio, prefijo, capital, bolardo, matrícula, coche, chevrón → país) con racha guardada en el navegador.

- Fuentes: `web/src/app.js` (dibujos SVG, vistas, quiz) y `web/src/style.css` (tema GeoGuessr).
- Regenerar tras cambiar datos o fuentes: `python3 build/web.py` (inlina datos, CSS y JS en `web/index.html`; las fotos se cargan desde `web/img/` (copia JPEG de `assets/plonkit`), así que la carpeta `web/` es autónoma).
- Los dibujos son esquemáticos: sirven para recordar colores y formas, no son copias exactas.

## Regenerar los PDFs

Requiere Google Chrome instalado (se usa en modo headless) y Python 3.

```bash
python3 build/generate.py
```

Opciones: `python3 build/generate.py europa` (solo una guía), `--html-only` (solo HTML en `build/html/`), `--check` (comprueba que ninguna página se desborda).

Para modificar una ficha, edita el JSON y vuelve a ejecutar el generador. El diseño (tema oscuro inspirado en geoguessr.com: índigo #171235, morado #7950e5, verde #97e851, tipografía Nunito negrita cursiva) está en la constante `CSS` de `build/generate.py`; el color de acento de cada continente, en `data/continents.json`.

## Fotos (carpetas `assets/plonkit/` y `data/photos/`)

- `assets/plonkit/<slug>/<nombre>.jpg`: fotos de Street View descargadas de Plonk It (640 px, JPEG). Se conserva también el `.webp` original de 800 px.
- `data/plonkit_tips.json`: por país, las pistas con foto extraídas de Plonk It (`{slug: [{id, step, img, text, tags, link}]}`); `step` 1 = cómo reconocer el país, 2 = zonas.
- `data/photos/*.json`: pie de foto en español de cada pista (`{slug: {id: "texto"}}`). Si una pista no tiene traducción, el PDF muestra el texto original en inglés.
- `data/fundamentos_fotos.json`: fotos de la guía de principiantes de Plonk It usadas en Fundamentos, con su pie en español.

En el PDF cada país muestra hasta 8 fotos de "Cómo reconocerlo" y hasta 4 de "Zonas"; la paginación la hace un script dentro del HTML antes de imprimir, y las fotos se agrandan para rellenar el espacio sobrante de cada página.

## Créditos

Lista de países, estructura (identificar → zonas → pistas concretas) y fotos tomadas de [Plonk It](https://www.plonkit.net), licencia CC BY-NC-SA 4.0 (uso no comercial, con atribución). Textos resumidos y traducidos al español para estudio personal. Cada página enlaza a su guía completa en plonkit.net.

### Revisar un dibujo contra la foto real
`python3 build/render_meta.py --kind bollards --id hu --out /tmp/hu.png` renderiza a PNG cualquier entrada de `data/metas.json` (kinds: bollards, poles, roadlines, plates, cars, stops, chevrons); con `--entry archivo.json` renderiza una propuesta sin tocar los datos. Los bolardos (49) y postes (53) se revisaron uno a uno frente a las fotos de Plonkit; los parámetros disponibles están documentados en los propios renderers de `web/src/app.js` (SVG.bollard, SVG.pole).
