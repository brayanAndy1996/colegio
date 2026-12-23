import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import * as C from '../src/dominio/comedor.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { MATEO, ROSA, SOFIA, VALENTINA } from '../src/dominio/poblacion.ts'
import { alumnoPor, alumnosDelAnio, lista } from '../src/dominio/reglas.ts'
import type { Datos } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const [CARLOS, PATRICIA, NELLY, ROCIO] = ['99200001', '99300002', '99300001', '99300003']
const al = (d: Datos, id: string) => alumnoPor(d, id)!
const para = (d: Datos, q: string) => d.avisos.filter((x) => x.para === q)
const publico = (d: Datos = D): Datos => ({ ...d, config: { ...d.config, gestion: 'publica' } })

test('alergias: solo las de comida, leídas de la ficha de salud', () => {
  assert.deepEqual(C.alergiasDe(D, al(D, SOFIA)), ['mani'])
  assert.deepEqual(C.alergiasDe(D, al(D, MATEO)), []) // penicilina no es del comedor
  assert.deepEqual(C.alergiasDe(D, al(D, VALENTINA)), [])
  const d: Datos = { ...D, salud: { ...D.salud, [MATEO]: { sangre: 'O+', alergias: 'Leche y camarones', condiciones: '', seguro: '' } as Datos['salud'][string] } }
  assert.deepEqual(C.alergiasDe(d, al(d, MATEO)), ['leche', 'mariscos'])
})

test('menú: dos semanas que se alternan y nunca dos platos con el mismo alérgeno sin salida', () => {
  assert.equal(C.menuDe(D, '2027-05-17')!.plato, 'Ají de gallina con arroz')
  assert.notEqual(C.menuDe(D, '2027-05-24')!.plato, C.menuDe(D, '2027-05-17')!.plato)
  assert.equal(C.menuDe(D, '2027-05-31')!.plato, C.menuDe(D, '2027-05-17')!.plato)
  assert.equal(C.menuDe(D, '2027-05-22'), null)
  assert.deepEqual(C.semana('2027-05-19').length, 5)
  for (const x of C.MENU_BASE) assert.ok(!x.alergenos.some((k) => x.otra.alergenos.includes(k)), x.plato)
  assert.equal(C.platoPara(D, al(D, SOFIA), '2027-05-17'), 'otra')
  assert.equal(C.platoPara(D, al(D, MATEO), '2027-05-17'), 'menu')
})

test('almuerzo por adelantado: hasta el día anterior y sin lo que le da alergia', () => {
  assert.throws(() => C.pedirAlmuerzo(D, MATEO, [D.hoy], ROSA.dni), /día anterior/)
  assert.throws(() => C.pedirAlmuerzo(publico(), MATEO, ['2027-05-19'], ROSA.dni), /no se cobra/)
  const [d, n] = C.pedirAlmuerzo(D, SOFIA, ['2027-05-31', '2027-06-01', '2027-06-05'], ROSA.dni)
  assert.equal(n, 2) // el sábado no cuenta
  assert.equal(C.almuerzoDe(d, SOFIA, '2027-05-31').plato, 'otra')
  assert.throws(() => C.pedirAlmuerzo(D, SOFIA, ['2027-05-31'], ROSA.dni, 'menu'), /lleva maní/)
  assert.equal(C.comprometido(d, SOFIA), C.comprometido(D, SOFIA) + 18)
  assert.equal(C.almuerzoDe(C.cancelarAlmuerzo(d, SOFIA, '2027-05-31'), SOFIA, '2027-05-31'), undefined)
  assert.throws(() => C.cancelarAlmuerzo(D, SOFIA, D.hoy), /día anterior/)
})

test('si el menú cambia y ya no puede comerlo, pasa a la otra opción y su familia se entera', () => {
  const [d] = C.pedirAlmuerzo(D, SOFIA, ['2027-05-20'], ROSA.dni)
  assert.equal(C.almuerzoDe(d, SOFIA, '2027-05-20').plato, 'menu')
  const m = C.menuDe(d, '2027-05-20')!
  assert.throws(() => C.cambiarMenu(d, D.hoy, m), /ya no se cambia/)
  const [e, n] = C.cambiarMenu(d, '2027-05-20', { ...m, plato: 'Carapulcra con arroz', alergenos: ['mani'] })
  assert.equal(n, 1)
  assert.equal(C.almuerzoDe(e, SOFIA, '2027-05-20').plato, 'otra')
  assert.ok(para(e, ROSA.dni).some((x) => /Cambió el menú/.test(x.titulo)))
  const [f] = C.cambiarMenu(d, '2027-05-20', { ...m, alergenos: ['mani'], otra: { plato: 'Causa con maní', alergenos: ['mani'] } })
  assert.equal(C.almuerzoDe(f, SOFIA, '2027-05-20'), undefined)
})

test('servir: una vez por día, cobra al servir y no le niega el plato a nadie', () => {
  assert.throws(() => C.servir(D, SOFIA, 'menu'), /lleva maní/)
  const d = C.servir(D, SOFIA)
  assert.equal(d.saldos[SOFIA], 13)
  assert.throws(() => C.servir(d, SOFIA), /ya almorzó/)
  const v = C.servir({ ...D, saldos: { ...D.saldos, [MATEO]: 4 } }, MATEO)
  assert.equal(v.saldos[MATEO], -5)
  assert.ok(para(v, ROSA.dni).some((x) => /Recarga el saldo/.test(x.titulo)))
  assert.ok(para(C.servir({ ...D, saldos: { ...D.saldos, [MATEO]: -9 } }, MATEO), NELLY).some((x) => /Dos almuerzos sin pagar/.test(x.titulo)))
  const l = C.comensales(D)
  assert.ok(l.length > 60 && l.length < 260, `${l.length} almuerzan`)
  assert.ok(l.every((x) => !C.chocan(D, x.a, x.plato === 'menu' ? C.menuDe(D, D.hoy)!.alergenos : C.menuDe(D, D.hoy)!.otra.alergenos).length))
  assert.ok(l.some((x) => x.a.id === SOFIA) && !l.some((x) => x.a.id === MATEO))
})

test('al pasar el día se cobra a quien vino, y a quien faltó no', () => {
  const base: Datos = { ...D, asistencia: { ...D.asistencia, [`2027-05-17|${SOFIA}`]: { e: 'presente' }, [`2027-05-18|${MATEO}`]: { e: 'falta' } } }
  const d = A.irADia(base, '2027-05-19')
  assert.equal(d.saldos[SOFIA], 13)
  assert.equal(d.saldos[MATEO], D.saldos[MATEO])
  assert.equal(C.almuerzoDe(d, MATEO, '2027-05-18'), undefined)
  assert.equal(A.irADia(d, '2027-05-20').saldos[SOFIA], 13)
})

test('kiosko: alergia, bloqueo de la familia, vencidos, tope y octógonos', () => {
  assert.throws(() => C.vender(D, SOFIA, 'k7'), /Alergia a maní/)
  const d = C.permitir(D, MATEO, 'k6', false)
  assert.throws(() => C.vender(d, MATEO, 'k6'), /no lo permite/)
  assert.doesNotThrow(() => C.vender(C.permitir(d, MATEO, 'k6', true), MATEO, 'k6'))
  assert.throws(() => C.vender({ ...D, hoy: '2027-05-24' }, MATEO, 'k7'), /Venció/)
  let x = D
  for (const p of ['k4', 'k4', 'k5']) x = C.vender(x, MATEO, p)
  assert.throws(() => C.vender(x, MATEO, 'k1'), /límite diario de S\/ 15\.00/)
  assert.doesNotThrow(() => C.servir(x, MATEO)) // el almuerzo no cuenta para el tope
  assert.doesNotThrow(() => C.vender(C.ponerLimite(x, MATEO, 0), MATEO, 'k1'))
  const f = { t: 'Galletas integrales', m: '2.50', tipo: 'envasado' as const, alergenos: [], octogonos: false, registro: 'RS 123', vence: '2027-12-01' }
  assert.throws(() => C.agregarProducto(D, { ...f, octogonos: true }), /octógonos/)
  assert.throws(() => C.agregarProducto(D, { ...f, registro: '' }), /registro sanitario/)
  assert.throws(() => C.agregarProducto(D, { ...f, vence: '2027-05-01' }), /vencimiento/)
  assert.throws(() => C.agregarProducto(D, { ...f, t: 'agua sin gas' }), /ya está/)
  assert.equal(C.agregarProducto(D, f).productos.at(-1)!.m, 2.5)
  assert.equal(C.porCarne(D, C.codigoCarne(MATEO))!.id, MATEO)
})

test('supervisión: una por semestre, con plazo, respuesta y cierre', () => {
  assert.ok(C.tocaSupervisar(D))
  const f = { tipo: 'programada' as const, con: 'Marcos Rojas, CONEI', faltan: ['manos'], obs: 'Falta el afiche del lavado de manos', plazo: '2027-05-24' }
  assert.throws(() => C.supervisar(D, { ...f, con: '' }, 'Patricia'), /CONEI o APAFA/)
  assert.throws(() => C.supervisar(D, { ...f, plazo: '' }, 'Patricia'), /hasta cuándo/)
  const d = C.supervisar(D, f, 'Patricia')
  assert.ok(!C.tocaSupervisar(d) && C.tocaSupervisar({ ...d, hoy: '2027-08-10' }))
  assert.throws(() => C.cerrarSupervision(d, d.supervisiones[0].id), /todavía no responde/)
  assert.throws(() => C.corregir(d, d.supervisiones[0].id, 'Ya se puso el afiche', ''), /foto/)
  const e = C.cerrarSupervision(C.corregir(d, d.supervisiones[0].id, 'Ya se puso el afiche', 'afiche.jpg'), d.supervisiones[0].id)
  assert.equal(e.supervisiones[0].cierra, D.hoy)
  const q = C.quejarse(D, MATEO, 'El arroz estaba crudo', ROSA.dni)
  assert.equal(C.quejas(q).length, 1)
  assert.equal(C.quejas(C.supervisar(q, { ...f, tipo: 'por una queja', faltan: [], obs: '', plazo: '' }, 'Patricia')).length, 0)
  assert.throws(() => C.renovarDoc(D, 'contrato', '2029-12-31'), /por un año/)
  assert.ok(C.docsConcesion(D).some((x) => x.id === 'fumigacion' && x.pronto))
})

const E: C.FormEntrega = { hora: '07:25', raciones: String(C.necesitaPae(publico(), 'primaria')), lote: 'L-2705', vence: '2027-05-20', envases: true, estado: true, testigo: 'Lucía Paredes' }
test('PAE: acta con dos integrantes, y no se recibe tarde, vencido ni en mal estado', () => {
  const d = publico()
  assert.throws(() => C.recibirPae(D, 'primaria', E, 'Lidia Arce'), /privado/)
  assert.throws(() => C.recibirPae(d, 'primaria', { ...E, testigo: 'Lidia Arce' }, 'Lidia Arce'), /otro integrante/)
  assert.throws(() => C.recibirPae({ ...d, caes: [] }, 'primaria', E, 'Lidia Arce'), /conforma el comité/)
  assert.equal(C.recibirPae(d, 'primaria', E, 'Lidia Arce')[1].estado, 'conforme')
  assert.deepEqual(C.recibirPae(d, 'primaria', { ...E, raciones: String(+E.raciones - 12) }, 'Lidia Arce')[1].motivos, ['Faltan 12 raciones'])
  assert.equal(C.recibirPae(d, 'primaria', { ...E, hora: '08:29' }, 'Lidia Arce')[1].estado, 'conforme')
  const [t, x] = C.recibirPae(d, 'primaria', { ...E, hora: '08:30' }, 'Lidia Arce')
  assert.deepEqual([x.estado, x.motivos], ['rechazada', ['Llegó 60 minutos tarde']])
  assert.ok(para(t, PATRICIA).length && para(t, ROSA.dni).some((y) => /no hay ración/.test(y.titulo)))
  assert.equal(C.recibirPae(d, 'primaria', { ...E, vence: '2027-05-16' }, 'Lidia Arce')[1].estado, 'rechazada')
  assert.throws(() => C.recibirPae(t, 'primaria', E, 'Lidia Arce'), /ya se registró/)
  // Cada nivel tiene su comité y su acta. Firma el cargo más alto que esté presente
  assert.throws(() => C.recibirPae(d, 'inicial', { ...E, testigo: 'Milagros Soto' }, 'Lidia Arce'), /comité de inicial/)
  const [i] = C.recibirPae(d, 'inicial', { ...E, raciones: String(C.necesitaPae(d, 'inicial')), testigo: 'Milagros Soto' }, 'Patricia Salazar')
  assert.ok(C.entregaHoy(i, 'inicial') && !C.entregaHoy(i, 'primaria'))
  assert.deepEqual(C.firmasPae(C.recibirPae(d, 'primaria', E, 'Lidia Arce')[0], 'primaria', D.hoy).map((x) => x.nombre), ['Lucía Paredes', 'Lidia Arce'])
})

test('PAE: consumo por sección, sobrantes, alergias y malestar', () => {
  const [d] = C.recibirPae(publico(), 'primaria', E, 'Lidia Arce')
  const s = 'central-P4-A'
  const r = C.resumenPae(d, 'primaria')
  assert.ok(r.faltan.some((x) => x.s.id === s) && r.comieron > 0 && r.sobran > 0)
  assert.throws(() => C.anotarConsumo(publico(), s, '10', CARLOS), /no hay raciones/)
  assert.throws(() => C.anotarConsumo(d, s, '99', CARLOS), /de 0 a/)
  assert.throws(() => C.anotarConsumo(d, s, '10', PATRICIA), /tutoría/)
  const e = C.anotarConsumo(d, s, '20', CARLOS)
  assert.equal(C.consumoDe(e, s)!.n, 20)
  assert.equal(C.resumenPae(e, 'primaria').sobran, r.sobran - 20)
  const con: Datos = { ...d, salud: { ...d.salud, [MATEO]: { sangre: 'O+', alergias: 'Leche', condiciones: '', seguro: '' } as Datos['salud'][string] } }
  assert.ok(C.noPuedenPae(con, s, '2027-05-17').some((x) => x.a.id === MATEO))
  const g = C.reportarMalestar(d, [MATEO], 'Dolor de estómago y vómitos')
  assert.equal(C.entregaHoy(g, 'primaria')!.retiran, '2027-05-24')
  assert.ok(para(g, ROCIO).length && para(g, PATRICIA).some((x) => /Detén el reparto/.test(x.titulo)) && para(g, ROSA.dni).length)
})

test('comité: en marzo o durante el año, el de ahora; desde octubre, el del año siguiente', () => {
  const f = { secretario: 'Raúl Benites', administrativo: 'Lidia Arce', familias: ['Rosa Quispe', ''], declara: true }
  assert.equal(C.conformarCae(publico(), 'primaria', f).caes[0].anio, 2027)
  const o = C.conformarCae({ ...publico(), hoy: '2027-10-15' }, 'primaria', f)
  assert.ok(C.caeDe(o, 'primaria', 2028) && C.caeDe(o, 'primaria') && !C.caeDe(o, 'inicial', 2028))
  assert.throws(() => C.conformarCae(D, 'primaria', { ...f, familias: [''] }), /representante de las familias/)
  assert.throws(() => C.conformarCae(D, 'primaria', { ...f, administrativo: 'raul benites' }), /un solo cargo/)
  assert.throws(() => C.conformarCae(D, 'primaria', { ...f, declara: false }), /proveedores/)
  assert.throws(() => C.conformarCae(D, 'inicial', f), /Lidia Arce ya está en el comité de otro nivel/)
})

test('la población tiene alergias a comida en más de una familia', () => {
  const n = alumnosDelAnio(D).filter((a) => C.alergiasDe(D, a).length).length
  assert.ok(n > 5 && n < 60, `${n}`)
  assert.ok(lista(D, 'central-P4-A').length > 20)
})
