// Calcula el horario con que empieza el año y lo guarda en src/dominio/horario-base.ts.
// Se vuelve a ejecutar solo si cambian el plan de estudios, las secciones o el reparto de docentes: npm run horario
import { writeFileSync } from 'node:fs'
import { SEDES_BASE } from '../src/dominio/catalogo.ts'
import { crearGenerador, problemaBase, validar, type Celdas } from '../src/dominio/horario.ts'

const r: Record<string, Celdas> = {}
for (const { id } of SEDES_BASE) {
  const p = problemaBase(id)
  // De varios intentos se queda con el mejor
  const [mejor] = [1, 2].map((i) => {
    const g = crearGenerador(p, i, 1400000)
    while (g.avanzar(500000) < 1);
    const c = g.resultado()
    const v = validar(p, c)
    return { c, v, puntos: v.problemas.length * 1000 + v.huecos * 20 - v.temprano + v.sol }
  }).sort((a, b) => a.puntos - b.puntos)
  r[id] = mejor.c
  console.log(id, mejor.v)
}
writeFileSync(new URL('../src/dominio/horario-base.ts', import.meta.url), `// Generado por herramientas/horario-base.ts: no editar a mano.
import type { Celdas } from './horario.ts'
export const HORARIO_BASE: Record<string, Celdas> = ${JSON.stringify(r, null, 1).replaceAll('"', "'")}
`)
