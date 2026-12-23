// Trámites: solicitud, firma, verificación, ficha, exoneraciones, evaluaciones fuera de fecha, datos personales, orden de mérito y traslado.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import { completarHasta2028 } from '../src/dominio/apertura.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { MATEO, ROSA, SOFIA, VALENTINA } from '../src/dominio/poblacion.ts'
import { alumnoPor, anualArea, areasDe, lista, notaDe } from '../src/dominio/reglas.ts'
import * as W from '../src/dominio/tareas.ts'
import * as T from '../src/dominio/tramites.ts'
import type { Datos } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const N = completarHasta2028(D)
const [CARLOS, NELLY, PATRICIA] = ['99200001', '99300001', '99300002']
const al = (d: Datos, id: string) => alumnoPor(d, id)!
const para = (d: Datos, q: string) => d.avisos.filter((x) => x.para === q)
const tr = (d: Datos, c: string) => d.tramites.find((x) => x.codigo === c)!
const publico = (d: Datos): Datos => ({ ...d, config: { ...d.config, gestion: 'publica' } })
const pide = (d: Datos, tipo: T.TipoTramite, x: Partial<T.FormTramite> = {}) => T.pedir(d, ROSA.dni, { tipo, alumno: MATEO, motivo: 'Para una beca municipal', ...x })

test('constancia: secretaría prepara, dirección firma y la familia la abre', () => {
  assert.throws(() => pide(D, 'constancia-estudios', { motivo: '' }), /para qué/)
  const [d, c] = pide(D, 'constancia-estudios')
  assert.equal(tr(d, c).limite, '2027-05-19')
  assert.throws(() => pide(d, 'constancia-estudios'), /en curso/)
  assert.throws(() => T.firmar(d, [c], 'Patricia Salazar'), /por firmar/)
  const p = T.preparar(d, c, 'Nelly Cáceres')
  assert.ok(para(p, PATRICIA).some((x) => /Por firmar/.test(x.titulo)))
  const [f] = T.firmar(p, [c], 'Patricia Salazar')
  assert.equal(T.emitidoDe(f, c)!.codigo.length, 8)
  assert.equal(tr(T.abrir(f, c), c).estado, 'entregado')
  assert.equal(tr(f, c).pasos!.length, 3)
})

test('verificar: solo con el código y el DNI correctos', () => {
  const e = D.emitidos[0]
  assert.equal(T.verificar(D, e.codigo.toLowerCase(), MATEO)!.nombre, 'Mateo Huamán Quispe')
  assert.equal(T.verificar(D, `${e.codigo.slice(0, 4)}-${e.codigo.slice(4)}`, MATEO)!.codigo, e.codigo)
  assert.equal(T.verificar(D, e.codigo, SOFIA), null)
  assert.equal(T.verificar(D, 'AAAAAAAA', MATEO), null)
  const x = T.anularDocumento(D, e.codigo, 'Se emitió con un error', 'Patricia Salazar')
  assert.equal(T.verificar(x, e.codigo, MATEO)!.anulado, 'Se emitió con un error')
  assert.throws(() => T.anularDocumento(x, e.codigo, 'Otra vez lo mismo', 'Patricia'), /Ya está anulado/)
  const cs = Array.from({ length: 3000 }, (_, i) => T.codigoVerificacion(`TR-2027-${i}`))
  assert.equal(new Set(cs).size, 3000)
})

test('certificado: 7 días calendario, por nivel, y se paga solo en el privado', () => {
  assert.deepEqual(T.nivelesCertificado(D, al(D, SOFIA)), ['inicial', 'primaria', 'secundaria'])
  assert.deepEqual(T.nivelesCertificado(D, al(D, VALENTINA)), ['inicial'])
  assert.throws(() => pide(D, 'certificado'), /Elige el nivel/)
  const [d, c] = pide(D, 'certificado', { datos: { nivel: 'primaria' } })
  assert.deepEqual([tr(d, c).limite, tr(d, c).costo], ['2027-05-24', 20])
  assert.throws(() => T.preparar(d, c, 'Nelly'), /Falta el pago/)
  const [e, boleta] = T.pagarTramite(d, c, 'Yape')
  assert.match(boleta, /^B001-\d{6}$/)
  assert.equal(e.cobros[0].monto, 20)
  assert.throws(() => T.pagarTramite(e, c, 'Yape'), /nada por pagar/)
  assert.doesNotThrow(() => T.preparar(e, c, 'Nelly'))
  const [g, h] = pide(publico(D), 'certificado', { datos: { nivel: 'primaria' } })
  assert.equal(tr(g, h).costo, undefined)
  // Vale el último que se emite
  const uno = T.firmar(T.preparar(g, h, 'Nelly'), [h], 'Patricia')[0]
  const [k, h2] = pide(uno, 'certificado', { datos: { nivel: 'primaria' } })
  const dos = T.firmar(T.preparar(k, h2, 'Nelly'), [h2], 'Patricia')[0]
  assert.match(T.emitidoDe(dos, h)!.anulado!, /más nuevo/)
  assert.equal(T.emitidoDe(dos, h2)!.anulado, undefined)
})

test('certificado: solo grados terminados, y la deuda retiene solo su año', () => {
  const m = T.cursados(D, al(D, MATEO))
  assert.deepEqual(m.filter((x) => x.grado.nivel === 'primaria').map((x) => x.anio), [2024, 2025, 2026])
  assert.ok(m.every((x) => Object.values(x.notas).every((v) => ['A', 'B', 'AD'].includes(String(v)))))
  const s = T.cursados(N, al(N, SOFIA))
  const y27 = s.find((x) => x.anio === 2027)!
  assert.ok(typeof y27.notas['Matemática'] === 'number' && y27.situacion === 'Promovido')
  assert.ok(!s.some((x) => x.anio === 2028))
  // Con deuda en mayo de 2027, los años anteriores se certifican igual
  const v: Datos = { ...D, hoy: '2027-07-05' }
  const [d, c] = pide(v, 'certificado', { datos: { nivel: 'primaria' } })
  assert.doesNotThrow(() => T.preparar(T.pagarTramite(d, c, 'Yape')[0], c, 'Nelly'))
  assert.ok(T.cursados(v, al(v, MATEO)).every((x) => !x.retenido))
})

test('observar y corregir: el plazo vuelve a empezar; retirar solo quien lo pidió', () => {
  const [d, c] = pide(D, 'ficha', { datos: { nombres: 'Mateo Andrés' }, archivo: 'foto-borrosa.jpg' })
  assert.throws(() => T.observar(d, c, 'mal', 'Nelly'), /qué falta/)
  const o = T.observar({ ...d, hoy: '2027-05-20' }, c, 'La foto del DNI no se lee', 'Nelly')
  assert.ok(para(o, ROSA.dni).some((x) => /Falta algo/.test(x.titulo)))
  assert.throws(() => T.subsanar(o, c, ROSA.dni, { texto: '', archivo: '' }), /Adjunta/)
  const s = T.subsanar({ ...o, hoy: '2027-05-24' }, c, ROSA.dni, { texto: '', archivo: 'dni.pdf' })
  assert.deepEqual([tr(s, c).estado, tr(s, c).archivo, tr(s, c).limite], ['recibido', 'dni.pdf', '2027-06-08'])
  assert.throws(() => T.desistir(s, c, '98100002'), /quien lo pidió/)
  assert.equal(tr(T.desistir(s, c, ROSA.dni), c).estado, 'retirado')
})

test('ficha: el cambio se ve en todo el colegio y anula lo firmado con el nombre anterior', () => {
  assert.throws(() => pide(D, 'ficha', { datos: { nombres: 'Mateo' } }), /al menos un dato/)
  assert.throws(() => pide(D, 'ficha', { datos: { apellidos: 'Huamán Quispe Rojas' } }), /DNI o la partida/)
  assert.throws(() => pide(D, 'ficha', { datos: { celular: '12' } }), /celular/)
  const [d, c] = pide(D, 'ficha', { datos: { nombres: 'mateo andrés', celular: '900000099' }, archivo: 'dni.pdf' })
  assert.deepEqual(tr(d, c).datos, { nombres: 'Mateo Andrés', celular: '900000099' })
  const [e, n] = T.aplicarFicha(d, c, 'Nelly')
  assert.equal(al(e, MATEO).nombres, 'Mateo Andrés')
  assert.equal(e.apoderados[ROSA.dni].celular, '900000099')
  assert.equal(n, 1)
  assert.match(T.verificar(e, D.emitidos[0].codigo, MATEO)!.anulado!, /Cambió el nombre/)
  assert.ok(lista(e, 'central-P4-A').some((a) => a.nombres === 'Mateo Andrés'))
  // Solo contacto: sin documento y sin anular nada
  const [f, k] = pide(D, 'ficha', { datos: { direccion: 'Av. Aviación 1200' } })
  assert.equal(T.aplicarFicha(f, k, 'Nelly')[1], 0)
})

test('exoneración: Religión vale desde la matrícula; Educación Física, con documento médico', () => {
  assert.throws(() => pide(D, 'exoneracion', { alumno: VALENTINA, datos: { area: 'Educación Religiosa' } }), /inicial/)
  assert.throws(() => pide(D, 'exoneracion', { datos: { area: 'Educación Física', tipo: 'total' }, motivo: 'Tiene una lesión en la rodilla' }), /documento médico/)
  assert.throws(() => pide(D, 'exoneracion', { datos: { area: 'Educación Física', tipo: 'temporal' }, motivo: 'Tiene una lesión en la rodilla', archivo: 'x.pdf' }), /hasta cuándo/)
  const [d, c] = pide(D, 'exoneracion', { datos: { area: 'Educación Física', tipo: 'total' }, motivo: 'Tiene una lesión en la rodilla', archivo: 'informe.pdf' })
  assert.throws(() => T.decidir(d, c, true, '', 'Patricia'), /qué hará el estudiante/)
  const e = T.decidir(d, c, true, 'Llevará el registro de los partidos y ayudará con el material', 'Patricia')
  assert.match(tr(e, c).resolucion!, /^RD 027-2027$/)
  assert.ok(para(e, CARLOS).some((x) => /exoneración de Educación Física/.test(x.titulo)))
  // No se evalúa y no cuenta para el año; el periodo ya cerrado queda como estaba
  const f = A.irADia(e, '2027-07-26')
  assert.equal(notaDe(f, al(f, MATEO), 1, 'Educación Física', 0)!.v, 'NE')
  assert.equal(notaDe(f, al(f, MATEO), 0, 'Educación Física', 0)!.v, notaDe(D, al(D, MATEO), 0, 'Educación Física', 0)!.v)
  assert.throws(() => pide(e, 'exoneracion', { datos: { area: 'Educación Física', tipo: 'total' }, motivo: 'Otra vez la misma lesión', archivo: 'x.pdf' }), /Ya tiene/)
  // Parcial: se sigue evaluando. Religión en mayo: vale para 2028
  const [p, q] = pide(D, 'exoneracion', { datos: { area: 'Educación Física', tipo: 'parcial' }, motivo: 'No puede correr por asma', archivo: 'informe.pdf' })
  const g = A.irADia(T.decidir(p, q, true, 'Hará los ejercicios sentados y con pausas', 'Patricia'), '2027-07-26')
  assert.notEqual(notaDe(g, al(g, MATEO), 1, 'Educación Física', 0)!.v, 'NE')
  const [r, s] = pide(D, 'exoneracion', { datos: { area: 'Educación Religiosa' } })
  const h = T.decidir(r, s, true, 'Leerá en la biblioteca durante esa hora', 'Patricia')
  assert.equal(h.exoneraciones[0].anio, 2028)
  assert.notEqual(notaDe(h, al(h, MATEO), 0, 'Educación Religiosa', 0)!.v, 'NE')
})

test('exonerado en 2028: el certificado lo dice y la promoción no lo cuenta', () => {
  const [r, s] = pide(D, 'exoneracion', { alumno: SOFIA, datos: { area: 'Educación Religiosa' } })
  const n = completarHasta2028(T.decidir(r, s, true, 'Leerá en la biblioteca durante esa hora', 'Patricia'))
  assert.equal(n.exoneraciones.length, 1)
  const a = al(n, SOFIA)
  const f: Datos = { ...n, hoy: '2028-07-31' }
  assert.equal(notaDe(f, a, 0, 'Educación Religiosa', 0)!.v, 'NE')
  assert.equal(anualArea(f, a, areasDe(f, a).find((x) => x.nombre === 'Educación Religiosa')!), null)
})

test('postergar evaluaciones mueve lo que vencía en esas fechas', () => {
  const x = { modo: 'postergar', causa: 'Accidente', desde: '2027-05-18', hasta: '2027-05-28' }
  assert.throws(() => pide(D, 'evaluaciones', { datos: x }), /documento que lo sustenta/)
  assert.throws(() => pide(D, 'evaluaciones', { datos: { ...x, desde: '2027-05-10' }, archivo: 'x.pdf' }), /desde hoy/)
  assert.throws(() => pide(D, 'evaluaciones', { datos: { ...x, hasta: '2027-09-28' }, archivo: 'x.pdf' }), /60 días/)
  const [d, c] = pide(D, 'evaluaciones', { datos: x, archivo: 'informe.pdf' })
  const e = T.decidir(d, c, true, 'Al volver rinde Matemática y Comunicación en la hora de asesoría', 'Patricia')
  const t = W.tareasDe(D, al(D, MATEO)).find((y) => y.vence >= x.desde && y.vence <= x.hasta)!
  assert.deepEqual(W.plazoDe(e, t, al(e, MATEO)), { vence: '2027-05-31', extra: true })
  assert.equal(W.plazoDe(D, t, al(D, MATEO)).vence, t.vence)
  assert.ok(para(e, CARLOS).some((y) => /Posterga las evaluaciones/.test(y.titulo)))
  // Al extranjero: con notas del periodo anterior. En marzo todavía no las hay
  assert.throws(() => pide({ ...D, hoy: '2027-03-22' }, 'evaluaciones', { datos: { ...x, causa: 'Mudanza al extranjero', desde: '2027-04-01', hasta: '2027-04-09' }, archivo: 'x.pdf' }), /notas del periodo anterior/)
})

test('datos personales: 20 días hábiles para verlos y 10 para borrar u oponerse', () => {
  const [d, c] = pide(D, 'datos', { datos: { derecho: 'acceso' }, motivo: '' })
  assert.equal(tr(d, c).limite, '2027-06-15')
  const [e, k] = pide(D, 'datos', { datos: { derecho: 'cancelacion' }, motivo: 'Borren las fotos de la actuación de abril' })
  assert.equal(tr(e, k).limite, '2027-05-31')
  assert.throws(() => pide(D, 'datos', { datos: { derecho: 'oposicion' }, motivo: '' }), /qué dato/)
  assert.equal(tr(T.decidir(d, c, true, 'Te enviamos el detalle de lo que guardamos', 'Patricia'), c).estado, 'listo')
  assert.ok(T.datosGuardados(D, al(D, MATEO)).length >= 6)
  assert.ok(!T.datosGuardados(publico(D), al(D, MATEO)).some((x) => x.t === 'Pagos'))
})

test('orden de mérito: escala de la norma, empates y porciones', () => {
  assert.deepEqual([20, 11, 0].map(T.aMerito), [10, 6.625, 2.5])
  assert.throws(() => pide(D, 'merito', { alumno: SOFIA }), /en diciembre/)
  assert.throws(() => pide(D, 'merito'), /solo de secundaria/)
  const o = T.ordenDe(N, SOFIA)!
  assert.deepEqual([o.anio, o.grado], [2027, '2.° de secundaria'])
  assert.ok(o.l.length > 40 && o.l.every((x, i) => !i || x.v <= o.l[i - 1].v) && o.l.at(-1)!.puesto === o.l.length)
  assert.ok(o.mio.v > 7.5 && o.mio.v < 10)
  const tercio = o.l[Math.ceil(o.l.length / 3) - 1]
  assert.ok(T.ordenDe(N, tercio.a.id)!.parte, 'el último del tercio está dentro')
  assert.equal(T.ordenDe(N, o.l.at(-1)!.a.id)!.parte, '')
  const [d, c] = pide(N, 'merito', { alumno: SOFIA })
  const f = T.firmar(T.preparar(d, c, 'Nelly'), [c], 'Patricia')[0]
  assert.match(T.emitidoDe(f, c)!.extra!, /^Puesto \d+ de \d+/)
})

test('traslado: sigue matriculado hasta que llega la resolución del colegio nuevo', () => {
  const [d, c] = pide(D, 'traslado', { motivo: 'I.E. Los Cedros' })
  const e = T.alistarSalida(d, c, 'Nelly')
  assert.equal(al(e, MATEO).estado, 'matriculado')
  assert.throws(() => T.cerrarTraslado(e, c, 'Nelly'), /Falta la resolución/)
  assert.throws(() => T.subirResolucion(e, c, { numero: 'RD 45', fecha: '2027-06-01', archivo: 'x.pdf' }, 'Rosa'), /fecha/)
  const f = T.subirResolucion({ ...e, hoy: '2027-05-21' }, c, { numero: 'RD 045-2027', fecha: '2027-05-20', archivo: 'rd.pdf' }, 'Rosa')
  assert.ok(para(f, NELLY).some((x) => /Llegó la resolución/.test(x.titulo)))
  const g = T.cerrarTraslado(f, c, 'Nelly')
  assert.deepEqual([al(g, MATEO).estado, al(g, MATEO).baja], ['trasladado', '2027-05-21'])
  assert.ok(!g.moviles.some((m) => m.en[MATEO]), 'deja su asiento en la movilidad')
  assert.equal(T.vencido({ ...e, hoy: '2027-08-20' }, tr(e, c)), false, 'esperar al otro colegio no es retraso del nuestro')
})

test('reclamos: 15 días hábiles en el privado y 30 en el público', () => {
  const f = { tipo: 'reclamo' as const, dni: ROSA.dni, nombre: 'Rosa Quispe', alumno: MATEO, detalle: 'No me atendieron en la hora de la cita', pedido: 'Otra cita' }
  assert.equal(A.reclamar(D, f)[0].reclamos[0].limite, '2027-06-08')
  assert.ok(A.reclamar(publico(D), f)[0].reclamos[0].limite >= '2027-06-28')
})

test('ventanilla: secretaría lo registra a nombre de la familia', () => {
  const [d, c] = T.pedir(D, NELLY, { tipo: 'constancia-matricula', alumno: SOFIA, motivo: 'Trámite en el banco' }, 'Nelly Cáceres')
  assert.deepEqual([tr(d, c).solicita, tr(d, c).ventanilla], [ROSA.dni, true])
  assert.ok(T.buscarTramite(d, 'sofia').some((t) => t.codigo === c))
})

test('exalumnos: piden su certificado, con el año en que se fueron', () => {
  const [d, c] = pide(D, 'traslado', { motivo: 'I.E. Los Cedros' })
  const g = T.cerrarTraslado(T.subirResolucion(d, c, { numero: 'RD 045-2027', fecha: D.hoy, archivo: 'rd.pdf' }, 'Rosa'), c, 'Nelly')
  assert.deepEqual(T.exalumnosDe(g, ROSA.dni).map((a) => a.id), [MATEO])
  assert.throws(() => pide(g, 'constancia-estudios'), /ya no estudia aquí/)
  assert.doesNotThrow(() => pide(g, 'certificado', { datos: { nivel: 'primaria' } }))
  // Egresó o no continuó: el certificado incluye 2027
  const sin: Datos = { ...N, curso: { ...N.curso!, nomina: Object.fromEntries(Object.entries(N.curso!.nomina).filter(([k]) => k !== SOFIA)) } }
  assert.deepEqual(T.exalumnosDe(sin, ROSA.dni).map((a) => a.id), [SOFIA])
  const [e, k] = T.pagarTramite(...((x) => [x[0], x[1], 'Yape'] as const)(pide(sin, 'certificado', { alumno: SOFIA, datos: { nivel: 'secundaria' } })))
  void k
  const t = e.tramites[0].codigo
  const f = T.firmar(T.preparar(e, t, 'Nelly'), [t], 'Patricia')[0]
  assert.match(T.emitidoDe(f, t)!.donde, /hasta 2027/)
  assert.deepEqual(T.cursados(T.suAnio(sin, SOFIA), al(sin, SOFIA)).filter((y) => y.grado.nivel === 'secundaria').map((y) => y.anio), [2026, 2027])
})
