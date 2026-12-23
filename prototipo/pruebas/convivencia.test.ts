// Reglas de asistencia, disciplina escolar y protocolos de violencia.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import * as S from '../src/dominio/asistencia.ts'
import * as C from '../src/dominio/disciplina.ts'
import { FALTAS, PROTOCOLOS } from '../src/dominio/faltas.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { MATEO, ROSA, SOFIA, VALENTINA } from '../src/dominio/poblacion.ts'
import * as R from '../src/dominio/reglas.ts'
import type { Datos } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const en = (hoy: string, d: Datos = D): Datos => ({ ...d, hoy })
const al = (d: Datos, id: string) => R.alumnoPor(d, id)!
const S5 = D.incidencias.find((i) => i.codigo === 'LRI-2027-0012')!.alumnos[0]
const base = { fecha: D.hoy, hora: '10:30 a. m.', lugar: 'Aula 207', descripcion: 'Interrumpió la explicación varias veces.', medidas: '', registra: 'Carlos Mendoza' }
const otro = R.lista(D, 'central-P4-A').find((a) => a.id !== MATEO)!.id
const reunion = { fecha: '2027-05-19', hora: '4:00 p. m.' }

test('catálogo: 10 faltas graves y 18 muy graves, y 7 protocolos con sus plazos', () => {
  assert.equal(FALTAS.filter((f) => f.g === 'grave').length, 10)
  assert.equal(FALTAS.filter((f) => f.g === 'muy grave').length, 18)
  assert.deepEqual(PROTOCOLOS.map((p) => p.dias), [30, 30, 20, 30, 30, 30, 0])
  assert.deepEqual(PROTOCOLOS.map((p) => p.tareas.length), [8, 8, 12, 10, 9, 9, 5])
  assert.ok(PROTOCOLOS.every((p) => p.siseve === p.tareas.some((t) => t.siseve)))
})

test('justificar: 5 días hábiles, varios días con documento y aviso anticipado', () => {
  // Valentina faltó el 4 de mayo: el plazo venció el 11
  assert.throws(() => A.justificar(D, VALENTINA, '2027-05-04', 'Cita médica'), /ya venció/)
  const f = A.tomarAsistencia(D, 'central-P4-A', Object.fromEntries(R.lista(D, 'central-P4-A').map((a) => [a.id, { e: a.id === MATEO ? 'falta' as const : 'presente' as const }])), '99200001')[0]
  assert.doesNotThrow(() => A.justificar(en('2027-05-24', f), MATEO, '2027-05-17', 'Cita médica'))
  assert.throws(() => A.justificar(en('2027-05-25', f), MATEO, '2027-05-17', 'Cita médica'), /ya venció/)
  const dias = ['2027-05-26', '2027-05-27', '2027-05-28']
  assert.throws(() => A.justificar(D, MATEO, dias, 'Campeonato de natación'), /adjunta un documento/)
  const p = A.justificar(D, MATEO, dias, 'Campeonato de natación', 'carta.pdf')
  assert.throws(() => A.justificar(p, MATEO, '2027-05-27', 'Otro motivo'), /Ya enviaste/)
  const ok = A.resolverJustificacion(p, p.justificaciones[0].id, true)
  assert.equal(R.marcaDe(en('2027-05-27', ok), al(ok, MATEO), '2027-05-27')!.e, 'justificada')
  assert.throws(() => A.justificar(D, MATEO, '2027-05-22', 'Viaje familiar'), /días de clase/)
})

test('tardanzas: la justificada no cuenta, y la cuarta del bimestre es falta grave', () => {
  const marcas = Object.fromEntries(['2027-05-10', '2027-05-11', '2027-05-12', '2027-05-13'].map((f) => [`${f}|${MATEO}`, { e: 'tardanza' as const, h: '8:15' }]))
  const d = { ...D, asistencia: { ...D.asistencia, ...marcas } }
  const a = al(d, MATEO)
  assert.equal(C.tardanzasDe(d, a, 1), 4)
  assert.deepEqual(C.porReiteracion(d, [a]).map((x) => x.falta), ['gd'])
  const j = A.justificar(d, MATEO, '2027-05-13', 'Accidente en la vía')
  const ok = A.resolverJustificacion(j, j.justificaciones[0].id, true)
  assert.equal(C.tardanzasDe(ok, a, 1), 3)
  assert.equal(C.porReiteracion(ok, [a]).length, 0)
  const [r] = C.registrarCaso(d, { ...base, tipo: 'conducta', falta: 'gd', alumnos: [MATEO], papeles: { [MATEO]: 'responsable' }, descripcion: 'Cuatro tardanzas sin justificar.' })
  assert.equal(C.porReiteracion(r, [a]).length, 0, 'no se registra dos veces')
  assert.ok(C.porReiteracion(en('2027-07-19'), R.alumnosDelAnio(D)).every((x) => R.gradoDe(D, x.a).nivel !== 'inicial'), 'en inicial no es falta del niño')
})

test('ausencias seguidas: familia, DEMUNA a los 15 días y retiro a los 60', () => {
  const [x, , z] = S.ausencias(D)
  assert.equal(x.dias, 20)
  assert.equal(S.siguienteAusencia(x), 'Informar a la DEMUNA')
  assert.equal(z.etapa, 'seguir')
  assert.throws(() => S.seguirAusencia(D, z.a.id, 'demuna', 'No responden', 'Nelly'), /desde los 15 días/)
  assert.throws(() => S.seguirAusencia(D, x.a.id, 'retiro', 'No responden', 'Nelly'), /después de 60 días/)
  let d = S.seguirAusencia(D, x.a.id, 'demuna', 'Oficio 014-2027', 'Nelly')
  const vuelve = S.seguirAusencia(d, x.a.id, 'retorno', 'Estuvo de viaje', 'Nelly', '2027-05-19')
  assert.ok(!S.ausencias(en('2027-05-19', vuelve)).some((y) => y.a.id === x.a.id))
  // Con vacantes, conserva su lugar. Sin vacantes y con alguien esperando, se puede retirar
  assert.throws(() => S.seguirAusencia(en('2027-07-01', d), x.a.id, 'retiro', 'Sin respuesta de la familia', 'Nelly'), /conserva su lugar/)
  const s = R.seccionPor(d, x.a.seccion)!
  const pide = (etapa: 'admitida' | 'espera', i: number) => ({ ...d.postulaciones[0], codigo: `ADM-2027-9${i}`, anio: 2027 as const, sede: s.sede, grado: s.grado, etapa })
  const libres = R.vacantes(d, 2027, s.sede, s.grado).libres
  const lleno = { ...d, postulaciones: [...Array.from({ length: libres }, (_, i) => pide('admitida', i)), ...d.postulaciones] }
  assert.throws(() => S.seguirAusencia(en('2027-07-01', lleno), x.a.id, 'retiro', 'Sin respuesta de la familia', 'Nelly'), /Nadie espera/)
  d = S.seguirAusencia(en('2027-07-01', { ...lleno, postulaciones: [pide('espera', 99), ...lleno.postulaciones] }), x.a.id, 'retiro', 'Sin respuesta de la familia', 'Nelly')
  assert.equal(al(d, x.a.id).salida, 'retiro')
  assert.ok(!R.lista(d, x.a.seccion).some((a) => a.id === x.a.id))
})

test('puerta: ingreso tarde y salida antes de hora con quien recoge', () => {
  const falto = R.alumnosDelAnio(D).find((a) => R.marcaDe(D, a, D.hoy)?.e === 'falta' && !R.AUSENTES[a.id])!
  assert.throws(() => S.registrarIngreso(D, falto.id, '07:50', 'Secretaría'), /8:01/)
  const d = S.registrarIngreso(D, falto.id, '09:15', 'Secretaría')
  assert.deepEqual(R.marcaDe(d, al(d, falto.id), D.hoy), { e: 'tardanza', h: '9:15' })
  assert.throws(() => S.registrarSalida(D, { alumno: falto.id, motivo: 'Cita médica', recoge: 'Mamá' }, 'Nelly'), /no figura presente/)
  assert.throws(() => S.registrarSalida(D, { alumno: SOFIA, motivo: 'Cita médica', recoge: '' }, 'Nelly'), /quién lo recoge/)
  const s = S.registrarSalida(D, { alumno: SOFIA, motivo: 'Cita médica', recoge: 'Julio Huamán Torres' }, 'Nelly')
  assert.ok(s.avisos.some((x) => x.para === ROSA.dni && /salió antes de hora/.test(x.titulo)))
})

test('registro mensual: cuadra con las marcas y se envía al terminar el mes', () => {
  const d = en('2027-06-01')
  const h = S.hojaMensual(d, 'central-P5-A', 5)
  assert.equal(h.filas.length, R.lista(d, 'central-P5-A').length)
  for (const f of h.filas) assert.equal(f.faltas, f.celdas.filter((c) => c === 'F').length)
  assert.equal(S.csvAsistencia(d, 'central-P5-A', 5).split('\r\n').length, h.filas.length + 1)
  assert.throws(() => S.registrarMes(D, 5, ['central-P5-A']), /todavía no termina/)
  const [p] = S.mesesPorRegistrar(d)
  assert.equal(p.mes, 5)
  assert.equal(S.mesesPorRegistrar(S.registrarMes(d, 5, p.secs.map((s) => s.id))).length, 0)
})

test('falta leve: decide el docente, después de escuchar al estudiante', () => {
  const [d] = C.registrarCaso(D, { ...base, tipo: 'conducta', falta: 'l3', alumnos: [MATEO], papeles: { [MATEO]: 'responsable' } })
  const id = d.incidencias[0].id
  assert.ok(d.avisos.some((x) => x.para === ROSA.dni && /Falta leve/.test(x.detalle)))
  const verbal = { tipo: 'verbal' as const, detalle: '' }
  assert.throws(() => C.decidir(d, id, MATEO, verbal, 'Carlos Mendoza', 'docente'), /escuchar a Mateo/)
  const v = C.darVersion(d, id, MATEO, 'Estudiante', 'Quería responder')
  assert.throws(() => C.decidir(v, id, MATEO, { tipo: 'suspension', detalle: 'Reincide', dias: 1, desde: '2027-05-18' }, 'Carlos', 'docente'), /las decide dirección/)
  assert.throws(() => C.decidir(v, id, MATEO, { tipo: 'suspension', detalle: 'Reincide', dias: 1, desde: '2027-05-18' }, 'Patricia', 'direccion'), /tercera en el bimestre/)
  const ok = C.decidir(v, id, MATEO, verbal, 'Carlos Mendoza', 'docente')
  assert.equal(C.cerrarCaso(ok, id, 'Se comprometió a levantar la mano', 'Carlos').incidencias[0].estado, 'cerrada')
})

test('tres faltas leves en el año llevan a una falta grave por reincidencia', () => {
  let d = D
  for (const f of ['l3', 'l4']) [d] = C.registrarCaso(d, { ...base, tipo: 'conducta', falta: f, alumnos: [MATEO], papeles: { [MATEO]: 'responsable' } })
  assert.deepEqual(C.porReiteracion(d, [al(d, MATEO)]).map((x) => x.falta), ['gb'])
  assert.deepEqual(C.causasCondicional(d, al(d, MATEO)), ['3 faltas leves reiteradas'])
  ;[d] = C.registrarCaso(d, { ...base, tipo: 'conducta', falta: 'gb', alumnos: [MATEO], papeles: { [MATEO]: 'responsable' } })
  assert.equal(C.porReiteracion(d, [al(d, MATEO)]).length, 0)
})

test('falta grave: decide dirección, cita a la familia y suspende hasta 3 días', () => {
  const i = D.incidencias.find((x) => x.codigo === 'LRI-2027-0012')!
  const f = { tipo: 'suspension' as const, detalle: 'Uso reiterado del celular', dias: 2, desde: '2027-05-20', reunion }
  assert.throws(() => C.decidir(D, i.id, S5, f, 'Jorge', 'docente'), /decide dirección/)
  assert.throws(() => C.decidir(D, i.id, S5, { ...f, dias: 4 }, 'Patricia', 'direccion'), /1 a 3 días/)
  assert.throws(() => C.decidir(D, i.id, S5, { ...f, reunion: undefined }, 'Patricia', 'direccion'), /Cita a la familia/)
  const d = C.decidir(D, i.id, S5, f, 'Patricia', 'direccion')
  assert.deepEqual(C.casoPor(d, i.id)!.decisiones[0].dias, ['2027-05-20', '2027-05-21'])
  assert.equal(R.marcaDe(en('2027-05-21', d), al(d, S5), '2027-05-21')!.s, true)
  assert.equal(C.suspensionesDe(d, S5).length, 3)
  assert.throws(() => C.cerrarCaso(d, i.id, 'Terminó la suspensión', 'Patricia'), /reunión con la familia/)
  assert.throws(() => C.guardarAcuerdos(d, i.id, 'La familia guardará el celular', 'Patricia'), /mié 19 may/)
  const r = C.guardarAcuerdos(en('2027-05-19', d), i.id, 'La familia guardará el celular en casa', 'Patricia')
  assert.equal(C.cerrarCaso(r, i.id, 'Se cumplieron los acuerdos', 'Patricia').incidencias.find((x) => x.id === i.id)!.estado, 'cerrada')
})

test('matrícula condicional y separación: causas, UGEL, reconsideración y salida', () => {
  const i = D.incidencias.find((x) => x.codigo === 'LRI-2027-0012')!
  assert.deepEqual(C.causasCondicional(D, al(D, S5)), ['2 suspensiones en el año'])
  const c = C.decidir(D, i.id, S5, { tipo: 'condicional', detalle: 'Dos suspensiones previas', reunion }, 'Patricia', 'direccion')
  assert.equal(R.situacionDe(c, al(c, S5)).condicional, true)
  const sep = { tipo: 'separacion' as const, detalle: 'Tres suspensiones en el año', reunion }
  assert.throws(() => C.decidir(D, i.id, S5, sep, 'Patricia', 'direccion'), /muy grave o después de tres/)
  let d = C.decidir(D, i.id, S5, { tipo: 'suspension', detalle: 'Uso del celular', dias: 1, desde: '2027-05-18', reunion }, 'Patricia', 'direccion')
  d = C.decidir(d, i.id, S5, sep, 'Patricia', 'direccion')
  const m = () => C.separacionDe(C.casoPor(d, i.id)!)!
  assert.equal(C.plazoReconsiderar(m()), '2027-05-20')
  assert.throws(() => C.ejecutarSeparacion(d, i.id), /se puede reconsiderar/)
  assert.throws(() => C.pedirReconsideracion(en('2027-05-21', d), i.id, 'Pedimos otra oportunidad para terminar el año'), /ya venció/)
  const sinPedir = C.avisarUgel(en('2027-05-21', d), i.id, 'Patricia')
  assert.throws(() => C.ejecutarSeparacion(en('2027-05-21', d), i.id), /informa a la UGEL/)
  assert.equal(al(C.ejecutarSeparacion(sinPedir, i.id), S5).salida, 'separación')
  d = C.pedirReconsideracion(en('2027-05-20', d), i.id, 'Pedimos otra oportunidad para terminar el año')
  assert.equal(C.estadoSeparacion(d, m()), 'por resolver')
  d = C.resolverReconsideracion(d, i.id, 'revoca', 'El comité acepta el compromiso de la familia')
  assert.equal(C.estadoSeparacion(d, m()), 'revocada')
  assert.throws(() => C.ejecutarSeparacion(d, i.id), /se puede reconsiderar/)
})

test('protocolo de violencia: se activa solo, exige sus tareas y no se cierra antes', () => {
  const f = { ...base, tipo: 'conducta' as const, falta: 'ge', alumnos: [MATEO, otro], papeles: { [MATEO]: 'responsable' as const, [otro]: 'afectado' as const } }
  assert.throws(() => C.registrarCaso(D, { ...f, papeles: { [MATEO]: 'responsable', [otro]: 'testigo' } }), /quién fue afectado/)
  let [d] = C.registrarCaso(D, f)
  const id = d.incidencias[0].id
  assert.equal(d.incidencias[0].protocolo, 1)
  assert.throws(() => C.hacerTarea(d, id, 4, 'x', 'Patricia'), /código que da el portal/)
  assert.throws(() => C.hacerTarea(d, id, 6, 'Avances del aula', 'Patricia'), /desde el mié 26 may/)
  for (const n of [1, 2, 3, 5]) d = C.hacerTarea(d, id, n, 'Acta firmada', 'Patricia')
  d = C.hacerTarea(d, id, 4, 'SV-2027-000111', 'Patricia')
  d = C.darVersion(d, id, MATEO, 'Estudiante, con su mamá', 'Estábamos jugando')
  d = C.decidir(d, id, MATEO, { tipo: 'reparacion', detalle: 'Pedirá disculpas en tutoría', reunion }, 'Patricia', 'direccion')
  d = C.guardarAcuerdos(en('2027-05-26', d), id, 'Ambas familias acuerdan conversar en casa', 'Patricia')
  assert.throws(() => C.cerrarCaso(d, id, 'Todo en orden ahora', 'Patricia'), /reunión con tutores/)
  for (const n of [6, 7]) d = C.hacerTarea(d, id, n, 'Avances positivos', 'Patricia')
  d = C.cerrarCaso(d, id, 'La violencia cesó y hay mejoras', 'Patricia')
  assert.ok(d.incidencias.find((x) => x.id === id)!.tareas[8])
})

test('protocolos según edad y papel; en los reservados el colegio no interroga', () => {
  const [v1, v2] = R.lista(D, 'central-I5-A').map((a) => a.id)
  assert.equal(C.protocoloDe(D, 'ge', { alumnos: [v1, v2], papeles: { [v1]: 'responsable', [v2]: 'afectado' } }).n, undefined, 'entre niños de inicial no aplica')
  const [p1, p2] = R.lista(D, 'central-P1-A').map((a) => a.id)
  assert.equal(C.protocoloDe(D, 'md', { alumnos: [p1, p2], papeles: { [p1]: 'responsable', [p2]: 'afectado' } }).n, 1, 'menores de 9 años')
  assert.equal(C.protocoloDe(D, 'md', { alumnos: [S5, SOFIA], papeles: { [S5]: 'responsable', [SOFIA]: 'afectado' } }).n, 2)
  assert.equal(C.protocoloDe(D, 'mn', { alumnos: [S5], papeles: { [S5]: 'responsable' } }).n, undefined, 'portar sin usar no activa el protocolo de armas')
  const [d] = C.registrarCaso(D, { ...base, tipo: 'violencia', protocolo: 7, alumnos: [SOFIA], papeles: { [SOFIA]: 'afectado' }, descripcion: 'Contó una situación de violencia en casa.' })
  const i = d.incidencias[0]
  assert.throws(() => C.darVersion(d, i.id, SOFIA, 'Estudiante', 'Lo que pasó'), /Fiscalía o la Policía/)
  assert.ok(!d.avisos.some((x) => x.para === ROSA.dni), 'no se avisa por la app a la familia')
  assert.ok(!C.casosDeFamilia(d, SOFIA).some((x) => x.id === i.id), 'ni lo ve en su lista')
})

test('duda sobre la gravedad: la resuelve el comité en 3 días hábiles', () => {
  const i = D.incidencias.find((x) => x.duda)!
  assert.equal(C.gravedadDe(i), undefined)
  assert.match(C.impide(D, i, C.conPapel(i, 'responsable')[0], 'verbal', 'direccion'), /comité define/)
  const d = C.clasificar(D, i.id, 'gh', 'Patricia')
  assert.equal(C.gravedadDe(C.casoPor(d, i.id)!), 'grave')
  const [n] = C.registrarCaso(D, { ...base, tipo: 'conducta', falta: 'gh', duda: true, alumnos: [MATEO], papeles: { [MATEO]: 'responsable' } })
  assert.equal(n.incidencias[0].duda, '2027-05-20')
})

test('reporte reservado: la familia lo envía y dirección lo clasifica', () => {
  const [r, cod] = C.reportar(D, { alumno: SOFIA, dni: ROSA.dni, de: 'Familia', papel: 'afectado', lugar: 'Redes', texto: 'La excluyen y se burlan en el grupo del salón' })
  const i = r.incidencias[0]
  assert.equal(i.codigo, cod)
  assert.throws(() => C.cerrarCaso(r, i.id, 'Se conversó con ellas', 'Patricia'), /clasificar el reporte/)
  const [d] = C.registrarCaso(r, { ...base, tipo: 'conducta', falta: 'md', alumnos: [SOFIA, S5], papeles: { [SOFIA]: 'afectado', [S5]: 'responsable' }, reporte: i.id })
  assert.equal(d.incidencias.length, r.incidencias.length)
  assert.equal(d.incidencias.find((x) => x.id === i.id)!.protocolo, 2)
})
