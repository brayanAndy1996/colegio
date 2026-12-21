# Prototipo navegable · Colegio app

Maqueta funcional para definir el estilo de la aplicación antes de construir el sistema real.
Pensada para celular. Todos los datos son de ejemplo ("hoy" es el lunes 17 de mayo de 2027).

## Stack

- React 19 + Vite + TypeScript
- [HeroUI v3](https://heroui.com) (componentes) + Tailwind CSS v4
- Tipografía Plus Jakarta Sans, iconos Lucide
- Ilustraciones propias en SVG (`src/components/Ilustraciones.tsx`)

## Ejecutar

```bash
npm install
npm run dev
```

`npm run build` genera `dist/`, que se abre desde cualquier ruta (`base: './'`).

## Estilo

El tema está en `src/index.css`:

- Acento lavanda `#6C5CE7`, fondo `#F6F5FB`, texto `#1E1B39`.
- Colores de apoyo por área: durazno, menta, cielo, rosa y coral (`--color-*` en `@theme`).
- Tarjetas con radio grande (24–28 px), sombras suaves y botones de 52 px de alto.
- Solo modo claro por ahora.

## Pantallas

| Perfil | Pantallas |
| --- | --- |
| Común | Bienvenida, ingreso, elegir perfil y sede, menú lateral agrupado, postulación de alumnos nuevos (admisión 2028) |
| Familia | Inicio, asistencia, notas (0–20 y AD/A/B/C), tareas, pagos, comunicados, horario, ficha del alumno con recojo seguro por QR, trámites y Libro de Reclamaciones, matrícula 2028, comedor (saldo y recargas), movilidad, biblioteca |
| Alumno | Inicio, tareas, notas, horario, carné digital con QR, biblioteca (préstamos y reservas), comedor y kiosko, movilidad |
| Docente | Inicio, tomar asistencia, registro de notas, tareas, comunicados, horario, mis alumnos, convivencia, reserva de ambientes, mi asistencia y permisos |
| Dirección | Panel, alumnos, admisión, cobranza y reclamos, convivencia, tópico, comunicados, personal (asistencia y permisos), horarios (generador), ambientes e inventario, reportes, configuración |

La configuración del colegio (privado o público, niveles, una o varias sedes, bimestres o trimestres)
cambia la app al instante: un solo sistema para todos los casos.

## Estructura

```
src/
  data.ts            datos de ejemplo
  store.tsx          estado global y rutas (#inicio, #notas…)
  App.tsx            marco del teléfono y panel de la demo
  components/        ui.tsx (piezas comunes) e Ilustraciones.tsx
  screens/           Acceso, Familia, Gestiones, Docente, Direccion, Matricula, Alumnos, Servicios,
                     Alumno, Vida, Operacion
```
