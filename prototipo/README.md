# Colegio app · versión de prueba

Sistema escolar que se usa como si fuera el real, sin servidor ni base de datos: todo es HTML, CSS y JavaScript en el navegador.
Lo que hace un perfil se ve en los demás. Las reglas están en [`docs/requerimientos.md`](../docs/requerimientos.md).

## Usarlo

```bash
npm install
npm run dev
```

`npm run archivo` genera `dist/colegio-prueba.html`: un solo archivo que se abre con doble clic, sin internet.

## Cuentas de prueba

Contraseña de todas: `colegio2027`. Las familias admitidas durante la prueba reciben su propia clave temporal.

| DNI | Persona | Perfil |
| --- | --- | --- |
| 98100001 | Rosa Quispe | Familia de Mateo, Valentina y Sofía |
| 99400003 | Sofía Huamán | Alumna de 2.° de secundaria |
| 99200001 | Carlos Mendoza | Docente de Matemática y tutor de 4.° A |
| 99200002 | Milagros Soto | Docente de inicial |
| 99300001 | Nelly Cáceres | Secretaría |
| 99300002 | Patricia Salazar | Dirección |

Para probar dos perfiles a la vez, abre dos pestañas: comparten los datos, pero cada una tiene su sesión.

## Cómo está hecho

React, HeroUI y Tailwind, compilados a HTML, CSS y JavaScript.

```
src/dominio/     reglas, sin pantallas
  base.ts        calendario 2027, fechas y validaciones
  catalogo.ts    grados, áreas, secciones, personal y horarios
  poblacion.ts   alumnos y familias ficticios (siempre los mismos)
  inicio.ts      situación inicial: lunes 17 de mayo de 2027
  reglas.ts      lo que se calcula: vacantes, asistencia, notas, cuotas, alertas
  acciones.ts    lo que se puede hacer y cuándo no se permite
src/store.tsx    guarda los datos en el navegador y la sesión en cada pestaña
src/components/  piezas comunes, documentos y pagos
src/screens/     pantallas por proceso
```

En el servidor real, `dominio/` se puede reutilizar: no depende del navegador.

## Pruebas

```bash
npm test
```

```bash
npm run archivo && npx vite preview --port 4173
```

```bash
npm run test:navegador
```

- `reglas.test.ts`: edades, vacantes, pagos, notas y horarios.
- `recorrido.cjs`: una familia matricula a una alumna y la ven secretaría, docente y dirección.
- `procesos.cjs`: colegio público, lista de espera, reclamos, convivencia, tópico y otros, sobre el archivo único.
- `pantallas.cjs`: abre todas las pantallas de cada perfil y busca errores y desbordes.
