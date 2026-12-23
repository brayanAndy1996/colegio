// Personal: licencias, reemplazos, suplencias, legajo, marcación y asistencia mensual.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import { completarHasta2028 } from '../src/dominio/apertura.ts'
import { empleado } from '../src/dominio/catalogo.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import * as P from '../src/dominio/personal.ts'
import { MATEO, ROSA } from '../src/dominio/poblacion.ts'
import * as R from '../src/dominio/reglas.ts'
import type { Datos } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const PUB: Datos = { ...D, config: { ...D.config, gestion: 'publica' } }
const [CARLOS, MILAGROS, RAUL, ANDREA, PATRICIA, NELLY] = ['99200001', '99200002', '99200009', '99200005', '99300002', '99300001']
const para = (d: Datos, dni: string) => d.avisos.filter((x) => x.para === dni).map((x) => x.titulo)
const lic = (x: Partial<P.FormLicencia> = {}): P.FormLicencia => ({ tipo: 'medico', desde: '2027-05-17', hasta: '2027-05-17', motivo: '', ...x })
const s4A = R.seccionPor(D, 'central-P4-A')!

test('cada licencia tiene su máximo, según el régimen', () => {
  assert.throws(() => P.pedirLicencia(D, CARLOS, lic({ tipo: 'duelo', hasta: '2027-05-22' })), /hasta 5 días calendario/)
  assert.doesNotThrow(() => P.pedirLicencia(PUB, CARLOS, lic({ tipo: 'duelo', hasta: '2027-05-24' })))
  assert.throws(() => P.pedirLicencia(PUB, CARLOS, lic({ tipo: 'duelo', hasta: '2027-05-25' })), /hasta 8/)
  assert.throws(() => P.pedirLicencia(D, CARLOS, lic({ tipo: 'paternidad', hasta: '2027-05-27' })), /hasta 10/)
  assert.doesNotThrow(() => P.pedirLicencia(D, CARLOS, lic({ tipo: 'paternidad', hasta: '2027-06-05', extra: true })))
  assert.throws(() => P.pedirLicencia(D, CARLOS, lic({ tipo: 'oncologico', desde: '2027-05-26', hasta: '2027-05-28' })), /hasta 2 días hábiles/)
  assert.throws(() => P.pedirLicencia(D, MILAGROS, lic({ tipo: 'maternidad', desde: '2027-05-24', hasta: '2027-08-29', doc: 'citt.pdf' })), /15 días de anticipación/)
  assert.throws(() => P.pedirLicencia(D, MILAGROS, lic({ tipo: 'maternidad', desde: '2027-06-01', hasta: '2027-09-06' })), /Adjunta el CITT/)
  assert.equal(P.tiposPara(D).some((x) => x.id === 'onomastico'), false)
  assert.equal(P.tiposPara(PUB).some((x) => x.id === 'onomastico'), true)
})

test('se puede avisar tarde un hecho urgente, pero no pedir a destiempo lo demás', () => {
  assert.doesNotThrow(() => P.pedirLicencia(D, CARLOS, lic({ desde: '2027-05-13', hasta: '2027-05-13' })))
  assert.throws(() => P.pedirLicencia(D, CARLOS, lic({ desde: '2027-05-12', hasta: '2027-05-12' })), /dos días hábiles después/)
  assert.throws(() => P.pedirLicencia(D, CARLOS, lic({ tipo: 'personal', motivo: 'Trámite del banco' })), /1 día de anticipación/)
  assert.throws(() => P.pedirLicencia(D, CARLOS, lic({ tipo: 'personal', desde: '2027-05-19', hasta: '2027-05-19' })), /Explica el motivo/)
  const d = P.pedirLicencia(D, CARLOS, lic({ hasta: '2027-05-19' }))
  assert.throws(() => P.pedirLicencia(d, CARLOS, lic({ tipo: 'personal', desde: '2027-05-19', hasta: '2027-05-19', motivo: 'Trámite del banco' })), /Ya tienes una licencia/)
})

test('un derecho no se niega: se pide el documento', () => {
  const d = P.pedirLicencia(D, CARLOS, lic())
  const id = d.licencias[0].id
  assert.throws(() => P.rechazarLicencia(d, id, 'Hay evaluaciones'), /Es un derecho/)
  const o = P.observarLicencia(d, id, 'Falta el certificado médico')
  assert.equal(P.estadoLic(o, o.licencias[0]).t, 'Falta algo')
  assert.equal(P.sustentar(o, id, 'certificado.pdf').licencias[0].estado, 'pedida')
  const p = P.pedirLicencia(D, CARLOS, lic({ tipo: 'personal', desde: '2027-05-19', hasta: '2027-05-19', motivo: 'Trámite del banco' }))
  assert.equal(P.rechazarLicencia(p, p.licencias[0].id, 'Ese día hay evaluaciones').licencias[0].estado, 'rechazada')
  // Sin el documento a tiempo, el día no se paga
  const a = { ...P.aprobarLicencia(d, id), hoy: '2027-05-21' }
  assert.equal(P.sinSustento(a, a.licencias[0]), true)
  assert.equal(P.parteMensual({ ...a, hoy: '2027-06-01' }, '2027-05').find((x) => x.e.dni === CARLOS)!.sinGoce, 1)
})

test('en el colegio público resuelve la UGEL en cinco días hábiles', () => {
  const d = P.pedirLicencia(PUB, CARLOS, lic({ tipo: 'capacitacion', desde: '2027-05-26', hasta: '2027-05-27', motivo: 'Curso del Minedu' }))
  const u = P.aprobarLicencia(d, d.licencias[0].id)
  assert.equal(R.licencias(u)[0].estado, 'ugel')
  assert.equal(R.ausenciasEl(u, '2027-05-26').some((x) => x.dni === CARLOS), false, 'sin resolución no hay licencia')
  const r = R.licencias({ ...u, hoy: '2027-05-24' }).find((x) => x.dni === CARLOS && x.tipo === 'capacitacion')!
  assert.ok(r.estado === 'aprobada' && /^RD-2027-/.test(r.resolucion!))
  const h = P.pedirLicencia(PUB, CARLOS, lic({ tipo: 'cita', desde: '2027-05-19', horas: [0, 1] }))
  assert.equal(P.aprobarLicencia(h, h.licencias[0].id).licencias[0].estado, 'aprobada', 'los permisos por horas los firma dirección')
})

test('quien falta sale del horario, y sus clases quedan por cubrir', () => {
  const l = P.porCubrir(D)
  assert.ok(l.length > 0 && l.every((x) => x.titular === RAUL))
  assert.equal(R.clasesDocente(D, RAUL, D.hoy).length, 0)
  const x = l[0]
  const c = P.candidatos(D, D.hoy, x)
  assert.ok(c.length > 2 && c.every((y) => y.e.dni !== RAUL))
  assert.ok(c.every((y) => !R.clasesDocente(D, y.e.dni, D.hoy).some((z) => z.hora <= x.c.hora + x.largo - 1 && z.hora + z.largo - 1 >= x.c.hora)), 'todos están libres a esa hora')
  assert.equal(c.at(-1)!.e.dni, PATRICIA, 'dirección es la última opción')
  const ocupado = R.todasSecciones(D).filter((s) => s.sede === 'central').flatMap((s) => R.horarioDe(D, s, D.hoy)).find((z) => z.dni && z.hora === x.c.hora && z.seccion !== x.seccion)!
  assert.throws(() => P.cubrir(D, D.hoy, x.clave, ocupado.dni, 'Patricia'), /no está libre/)
  const d = P.cubrir(D, D.hoy, x.clave, c[0].e.dni, 'Patricia')
  const y = R.horarioDe(d, R.seccionPor(d, x.seccion)!, d.hoy).find((z) => z.hora === x.c.hora)!
  assert.ok(y.dni === c[0].e.dni && y.titular === 'Raúl Benites')
  assert.ok(R.clasesDocente(d, c[0].e.dni, d.hoy).some((z) => z.seccion === x.seccion), 'le aparece en su horario')
  assert.ok(para(d, c[0].e.dni).some((t) => /Reemplazas a Raúl/.test(t)))
  assert.equal(P.porCubrir(d).length, l.length - 1)
  assert.equal(P.porCubrir(P.quitarReemplazo(d, x.clave)).length, l.length)
})

test('cubrir todo respeta el máximo por semana y no duplica a nadie', () => {
  const [d, r] = P.cubrirTodo(D, '2027-05-17', '2027-05-21', 'Patricia')
  assert.equal(r.quedan, 0)
  assert.equal(['2027-05-17', '2027-05-18', '2027-05-20', '2027-05-21'].reduce((n, f) => n + P.porCubrir(d, f).length, 0), 0)
  const usos = Object.entries(d.coberturas).filter(([, c]) => ![P.APOYO, PATRICIA].includes(c.dni)).reduce<Record<string, number>>((m, [, c]) => ({ ...m, [c.dni]: (m[c.dni] ?? 0) + 1 }), {})
  assert.ok(Object.values(usos).every((n) => n <= 3))
  for (const f of ['2027-05-17', '2027-05-18']) {
    const vistos = new Set<string>()
    for (const s of R.todasSecciones(d)) for (const c of R.horarioDe(d, s, f)) if (c.color !== 'gris' && c.dni && !/-I\d-/.test(s.id)) for (let k = 0; k < c.largo; k++) { const q = `${c.dni}|${c.hora + k}`; assert.ok(!vistos.has(q), `${empleado(c.dni)!.nombres} está en dos aulas`); vistos.add(q) }
  }
})

test('un permiso por horas solo libera esas clases', () => {
  const f = '2027-05-20'
  const todas = R.todasSecciones(D).flatMap((s) => R.horarioDe({ ...D, licencias: [] }, s, f)).filter((c) => c.dni === ANDREA)
  const d = P.aprobarLicencia(D, 'lc1')
  const pierde = P.clasesAusentes(d, f).filter((x) => x.titular === ANDREA)
  assert.ok(pierde.every((x) => x.c.hora <= 2) && pierde.length === todas.filter((c) => c.hora <= 2).length)
})

test('la visita de estudio también deja clases por cubrir, y la sección que viaja no necesita reemplazo', () => {
  const f = '2027-05-28'
  assert.ok(R.horarioDe(D, s4A, f).filter((c) => c.color !== 'gris' && c.hora >= 1 && c.hora <= 4).every((c) => c.visita === 'Museo de sitio'))
  const l = P.clasesAusentes(D, f)
  assert.ok(l.length > 0 && l.every((x) => x.seccion !== 'central-P4-A'))
})

test('si el tutor falta, la asistencia no se queda esperando su cuenta', () => {
  const a = R.alumnoPor(D, MATEO)!
  assert.equal(R.marcaDe(D, a, D.hoy), null)
  const d = P.pedirLicencia(D, CARLOS, lic())
  assert.equal(R.asistenciaPendiente(d, 'central-P4-A'), false)
  assert.ok(R.marcaDe(d, a, d.hoy))
})

test('licencia larga: un suplente con contrato lleva todo, y al volver el titular recupera lo suyo', () => {
  const p = P.pedirLicencia(D, MILAGROS, lic({ tipo: 'maternidad', desde: '2027-06-01', hasta: '2027-09-06', doc: 'citt.pdf' }))
  const d = P.aprobarLicencia(p, p.licencias[0].id)
  const l = R.licencias(d)[0]
  assert.equal(P.necesitaSuplente(d, l), true)
  const f = { dni: '97000021', nombres: 'karla', apellidos: 'vera solís', celular: '900000321', correo: 'karla@correo.example' }
  const ok = { titulo: true, antecedentes: true, consulta: true }
  assert.throws(() => P.contratarSuplente(d, l.id, { ...f, dni: '97000666' }, ok), /impedimento/)
  assert.throws(() => P.contratarSuplente(d, l.id, f, { ...ok, antecedentes: false }), /antecedentes/)
  assert.throws(() => P.contratarSuplente(d, l.id, { ...f, dni: CARLOS }, ok), /Ya hay una persona/)
  const c = P.contratarSuplente(d, l.id, f, ok)
  assert.equal(R.seccionPor(c, 'central-I5-A')!.tutor, MILAGROS, 'todavía no empieza')
  const j = { ...c, hoy: '2027-06-08' }
  assert.equal(R.seccionPor(j, 'central-I5-A')!.tutor, '97000021')
  assert.equal(R.seccionesDocente(j, MILAGROS).length, 0)
  assert.equal(P.porCubrir(j).some((x) => x.titular === MILAGROS), false)
  assert.equal(P.legajoDe(j, '97000021').contrato.tipo, 'suplencia')
  assert.ok(c.avisos.some((x) => x.para === 'sec:central-I5-A' && /Karla Vera reemplaza a Milagros/.test(x.detalle)))
  assert.equal(R.seccionPor({ ...c, hoy: '2027-09-07' }, 'central-I5-A')!.tutor, MILAGROS)
})

test('legajo: documentos, REGIEP y contratos con fecha de término', () => {
  assert.deepEqual(P.faltaLegajo(D, '99200007'), ['Documento por revisar', 'Faltan antecedentes'])
  assert.deepEqual(P.faltaLegajo(P.revisarDocumento(D, '99200007', 'antecedentes', true), '99200007'), [])
  assert.deepEqual(P.faltaLegajo(D, '99200006'), ['Título en trámite'])
  assert.deepEqual(P.faltaLegajo(D, P.APOYO), ['Falta en el REGIEP'])
  assert.deepEqual(P.faltaLegajo(P.registrarRegiep(D, P.APOYO), P.APOYO), [])
  const e = P.enviarDocumento(D, CARLOS, 'antecedentes', 'certificado.pdf')
  assert.ok(para(e, NELLY).some((t) => /Documento de Carlos/.test(t)))
  const sur = P.equipo(D, 'sur').find((x) => x.rol === 'docente')!
  const dic: Datos = { ...D, hoy: '2027-12-01' }
  assert.ok(P.faltaLegajo(dic, sur.dni).some((x) => /Contrato hasta el vie 31 dic/.test(x)))
  assert.throws(() => P.renovarContrato(dic, sur.dni, '2028-12-31'), /hasta tres años/)
  assert.doesNotThrow(() => P.renovarContrato(dic, sur.dni, '2028-02-29'))
  assert.equal(P.legajoDe(P.pasarAIndeterminado(dic, sur.dni), sur.dni).contrato.hasta, undefined)
  assert.ok(P.noRenovar(dic, sur.dni).plan.bajas.includes(sur.dni))
  assert.throws(() => P.renovarContrato(dic, CARLOS, '2028-12-31'), /no vence/)
})

test('marcación: no se cambia, se regulariza', () => {
  const d = P.marcar(D, CARLOS, 'entrada', '07:41')
  assert.equal(P.tardanza(d, P.marcaPersonal(d, CARLOS, d.hoy)!.entrada), 11)
  assert.equal(P.tardanza(d, '7:35 a. m.'), 0, 'dentro de la tolerancia')
  assert.throws(() => P.marcar(d, CARLOS, 'entrada', '07:20'), /La marca no se cambia/)
  assert.throws(() => P.marcar(D, CARLOS, 'salida', '14:45'), /Primero marca tu entrada/)
  assert.throws(() => P.pedirRegularizacion(D, CARLOS, { fecha: '2027-05-14', que: 'entrada', hora: '07:20', motivo: 'Me equivoqué' }), /sí tiene entrada/)
  assert.throws(() => P.pedirRegularizacion(D, CARLOS, { fecha: '2027-04-14', que: 'salida', hora: '14:50', motivo: 'Me olvidé de marcar' }), /abril ya se envió/)
  const r = P.pedirRegularizacion(D, CARLOS, { fecha: '2027-05-14', que: 'salida', hora: '14:50', motivo: 'Me olvidé de marcar' })
  const ok = P.resolverRegularizacion(r, r.regularizaciones[0].id, true, 'Patricia')
  const m = P.marcaPersonal(ok, CARLOS, '2027-05-14')!
  assert.ok(m.salida === undefined && P.salidaDe(m) === '2:50 p. m.', 'la original queda como estaba')
  const enf = P.pedirLicencia(D, CARLOS, lic())
  assert.throws(() => P.marcar(enf, CARLOS, 'entrada', '07:20'), /tienes licencia/)
})

test('asistencia del mes: se responde todo antes y después no se corrige', () => {
  assert.throws(() => P.enviarParte(D, '2027-05', 'Nelly'), /todavía no termina/)
  const j: Datos = { ...P.pedirRegularizacion(D, CARLOS, { fecha: '2027-05-14', que: 'salida', hora: '14:50', motivo: 'Me olvidé de marcar' }), hoy: '2027-06-01' }
  assert.deepEqual(P.partesPendientes(j), ['2027-05'])
  assert.equal(P.limiteParte('2027-05'), '2027-06-03')
  assert.throws(() => P.enviarParte(j, '2027-05', 'Nelly'), /1 marca por regularizar y 3 licencias/)
  const l = P.parteMensual(j, '2027-05')
  assert.ok(l.length > 60 && l.every((x) => x.asistio + x.injustificadas + x.conGoce + x.sinGoce === x.dias))
  assert.ok(l.some((x) => x.tardanzas > 0) && l.filter((x) => x.injustificadas).length < 6)
  assert.match(P.csvParte(j, '2027-05').split('\r\n')[0], /^DNI;Apellidos y nombres;Cargo/)
  const s = A.irADia(D, '2027-07-05')
  assert.deepEqual([Object.keys(s.partes).length, P.partesPendientes(s).length], [3, 1])
  assert.equal(P.porResponder(s).length, 0)
  assert.equal(P.partesPendientes(A.irADia(D, '2027-07-12')).length, 0)
})

test('cada cierto tiempo falta alguien, y el resto del año sigue en pie', () => {
  const dias = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2027, 5, 1 + i)).toISOString().slice(0, 10))
  const con = dias.filter((f) => R.licencias({ ...D, hoy: f }).some((l) => l.id.startsWith('av')))
  assert.ok(con.length > 5 && con.length < 25, `${con.length} días`)
  const n = completarHasta2028(D)
  assert.deepEqual([n.licencias.length, n.suplencias.length, Object.keys(n.coberturas).length, Object.keys(n.partes).length], [0, 0, 0, 0])
  assert.ok(P.equipo(n).length > 60 && R.horarioDe(n, R.seccionPor(n, R.hijosDe(n, ROSA.dni)[0].seccion)!, n.hoy).length > 3)
})
