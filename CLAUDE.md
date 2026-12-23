# Veinte: guía para trabajar en este repositorio

Software de gestión escolar para colegios peruanos, privados y públicos, que se alquilará con el logo de cada colegio. Lo que hay es una **versión de prueba realista**: HTML, CSS y JavaScript, sin servidor ni base de datos. Los datos viven en el navegador.

Responde en español, con frases cortas y sin términos técnicos innecesarios.

## Lo que el equipo pide siempre

- Que sea lo más realista posible: se usa como el software real y lo que hace un perfil se ve en los demás.
- Que siga siendo de prueba: sin backend ni base de datos.
- Primero el celular (390 px), estilo HeroUI con lavanda claro.
- Cualquier combinación de niveles, una o varias sedes, privado o público.
- Notas de 0 a 20 desde 2027 (de 2.° de primaria a 5.° de secundaria); con letras en inicial y 1.° de primaria.

## Dónde está cada cosa

- `docs/requerimientos.md`: reglas por proceso, con su origen (oficial, prensa o guía, colegio) y la fuente numerada; qué es simulado; qué falta confirmar. **Léelo por secciones, según el proceso que vayas a tocar.**
- `prototipo/README.md`: cómo probar cada proceso y para qué sirve cada archivo de `src/dominio/`.
- `prototipo/src/dominio/`: reglas, funciones puras sin pantallas. Los imports llevan `.ts`.
- `prototipo/src/screens/` y `src/components/`: pantallas y piezas comunes (`ui.tsx`). Los documentos imprimibles están en `Documentos.tsx`.
- `prototipo/src/marca.ts`: nombre y logo del software. `public/favicon.svg` lleva el mismo dibujo.

## Cómo agregar o cambiar algo

1. Busca la norma vigente y léela en su texto, no en un resumen. Si no hay, márcala como propuesta («Colegio») y agrégala a «Por confirmar».
2. Escribe la regla en `src/dominio/` con su prueba en `pruebas/*.test.ts`. Si algo no se permite, `falla('motivo')`: la pantalla muestra ese texto.
3. Haz la pantalla en cada perfil al que le toque y los avisos (`avisar`).
4. Agrega un recorrido en `pruebas/procesos.cjs` y las rutas nuevas en `pruebas/pantallas.cjs`.
5. Actualiza `docs/requerimientos.md`, `prototipo/README.md` y, si hay un proceso nuevo, la etiqueta `claude:search` de `index.html` (menos de 600 caracteres).

Si cambias la forma de `Datos` (`src/dominio/tipos.ts`):

- sube `VERSION` en `src/dominio/inicio.ts`, porque los datos guardados con otra forma se descartan;
- da su valor inicial en `datosIniciales()` y decide qué pasa con él en `abrirAnio` (`apertura.ts`), que abre 2028;
- si no afecta los indicadores, agrégalo a `AJENAS` en `reportes.ts`.

Una ruta nueva va en `PERMISOS` (`src/store.tsx`), `src/App.tsx` y `src/components/menus.ts`.

Cuidados:

- `acciones.ts` y otros módulos se importan entre sí: no uses lo importado de ellos en constantes de primer nivel.
- `CUENTAS_DOCENTE` y la familia de Rosa se manejan a mano; lo de los demás se simula con `azar()` y `semilla()`, siempre igual.
- Los datos sensibles se filtran en el dominio, no en la pantalla (por ejemplo, `verCaso` en `tutoria.ts`).
- La página es pública: nada de datos reales, y los documentos dicen que son de prueba.
- Trata a cada persona por su nombre o de forma neutra; no supongas su género.

## Probar

Desde `prototipo/`:

```bash
npm install
```

```bash
npx tsc -b && npm test
```

```bash
npm run archivo
```

`npm run archivo` construye `dist/` y el archivo único `dist/colegio-prueba.html`, que usa `procesos.cjs`.

```bash
SOLO='parte del nombre' node pruebas/procesos.cjs carpeta-de-capturas
```

`pantallas.cjs` y `recorrido.cjs` necesitan `npx vite preview --port 4173 --strictPort` abierto. Con `SOLO=2027` o `SOLO=2028`, `pantallas.cjs` revisa un solo año. `procesos.cjs` completo tarda unos tres minutos: córrelo sin nada más a la vez, porque con el equipo cargado fallan esperas que sí están bien.

Mira las capturas antes de dar algo por terminado. Entrega solo con todo en verde.

## Entregar

- La página pública es el artifact `46f109fa-ed06-41a1-9cf8-641d70596cb7`. Se actualiza con todo `dist/` menos `colegio-prueba.html`, reemplazando los archivos anteriores. Antes, revisa su versión actual.
- Al equipo se le envía también `dist/colegio-prueba.html`.
- Al contar lo hecho: cómo probarlo paso a paso, qué es oficial y qué es propuesta, y qué no se pudo comprobar.

## Estado

Procesos hechos: matrícula, notas y cierre, horarios, planificación e inicio 2028, pagos, asistencia y convivencia, tareas y comunicados, salud y recojo, personal, acompañamiento, reportes, biblioteca e inventario, comedor y movilidad, trámites, primeros puestos, tutoría e inclusión.

Sigue: el plan del sistema real (base de datos, servidor, seguridad y etapas). Lo pendiente de confirmar está en la sección 8 de `docs/requerimientos.md`.
