// Reglas de pagos y cobranza: interés legal, becas, acuerdos, depósitos, caja, devoluciones y certificados.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import { enLetras, sumarMeses, validar } from '../src/dominio/base.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import * as P from '../src/dominio/pagos.ts'
import { MATEO, ROSA } from '../src/dominio/poblacion.ts'
import * as T from '../src/dominio/tramites.ts'
import * as R from '../src/dominio/reglas.ts'
import type { Datos } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const en = (hoy: string, d: Datos = D): Datos => ({ ...d, hoy })
const al = (d: Datos, id = MATEO) => R.alumnoPor(d, id)!
const cuota = (d: Datos, id: string, a = MATEO) => R.cuotas(d, al(d, a)).find((c) => c.id === id)!

test('interés: solo el legal, desde el día siguiente al vencimiento, y se puede quitar', () => {
  assert.equal(cuota(en('2027-05-31'), 'p05').interes, 0)
  const junio = en('2027-06-30')
  assert.equal(cuota(junio, 'p05').interes, 0.79, '30 días de S/ 480 al 1.99% anual')
  assert.equal(R.deuda(junio, al(junio)), 480, 'la deuda se cuenta sin intereses')
  assert.equal(cuota({ ...junio, config: { ...junio.config, cobranza: { ...junio.config.cobranza, interes: false } } }, 'p05').interes, 0)
  const [r, b] = A.pagarCuotas(junio, MATEO, ['p05'], 'Yape')
  assert.equal(r.pagos[`${MATEO}|p05`].interes, 0.79)
  assert.equal(r.cobros[0].monto, 480.79)
  assert.equal(b.length, 1)
})

test('comprobantes: factura solo con RUC válido, con su propia serie', () => {
  assert.equal(validar.ruc('20000000001'), '')
  assert.throws(() => A.pagarCuotas(D, MATEO, ['p05'], 'Yape', { ruc: '20000000002', razon: 'Prueba S.A.C.' }), /último dígito/)
  assert.throws(() => A.pagarCuotas(D, MATEO, ['p05'], 'Yape', { ruc: '20000000001', razon: '' }), /razón social/)
  const [r, f] = A.pagarCuotas(D, MATEO, ['p05'], 'Yape', { ruc: '20000000001', razon: 'Prueba S.A.C.' })
  assert.deepEqual(f, ['F001-000121'])
  assert.equal(r.corr.bol, D.corr.bol)
  assert.equal(P.anularCobro(r, MATEO, 'p05', P.MOTIVOS_ANULAR[0], 'Nelly')[1], 'FC01-000032')
  assert.equal(enLetras(480.79), 'CUATROCIENTOS OCHENTA CON 79/100 SOLES')
  assert.equal(enLetras(2101), 'DOS MIL CIENTO UNO CON 00/100 SOLES')
})

test('caja: el efectivo exige caja abierta, el arqueo cuadra y una diferencia se explica', () => {
  const base = P.resumenCaja(D, A.cajaAbierta(D)!).esperado
  const [r] = A.pagarCuotas(D, MATEO, ['p05'], 'Efectivo', { caja: true })
  assert.equal(P.resumenCaja(r, A.cajaAbierta(r)!).esperado, base + 480)
  assert.throws(() => P.cerrarCaja(r, base, '', 'Nelly'), /Faltan S\/ 480\.00/)
  const c = P.cerrarCaja(r, base + 480, '', 'Nelly')
  assert.equal(A.cajaAbierta(c), undefined)
  assert.throws(() => A.pagarCuotas(c, MATEO, ['p06'], 'Efectivo'), /abre la caja/)
  assert.ok(A.pagarCuotas(c, MATEO, ['p06'], 'Yape'), 'por la app se puede pagar con la caja cerrada')
  assert.throws(() => A.pagarCuotas(en('2027-05-18', r), MATEO, ['p06'], 'Efectivo'), /cierra la caja del lun 17 may/)
  assert.ok(P.abrirCaja(en('2027-05-18', c), 200, 'Nelly'))
  const cara = { ...D, config: { ...D.config, pension: { ...D.config.pension, primaria: 2100 } } }
  assert.throws(() => A.pagarCuotas(cara, MATEO, ['p05'], 'Efectivo'), /Desde S\/ 2,000\.00/)
  const salto = A.irADia(r, '2027-06-14')
  assert.equal(A.cajaAbierta(salto), undefined, 'al saltar varios días la caja ya se cerró')
  assert.equal(salto.cajas[0].contado, base + 480)
  const falta = P.cerrarCaja(r, base + 470, 'Se dio mal un vuelto', 'Nelly')
  assert.match(falta.avisos[0].titulo, /faltante de S\/ 10\.00/)
})

test('depósito: se confirma con el extracto del día siguiente y no se repite', () => {
  const f = { banco: 'BCP', op: '12345678', fecha: '2027-06-10', archivo: 'v.jpg' }
  const d = en('2027-06-10')
  assert.throws(() => P.enviarDeposito(d, MATEO, ['p05'], { ...f, op: '12' }), /6 a 12 dígitos/)
  assert.throws(() => P.enviarDeposito(d, MATEO, ['p05'], { ...f, archivo: '' }), /voucher/)
  assert.throws(() => P.enviarDeposito(d, MATEO, ['p05'], { ...f, fecha: '2027-06-11' }), /fecha/)
  const r = P.enviarDeposito(d, MATEO, ['p05'], f)
  const id = r.depositos[0].id
  assert.throws(() => P.enviarDeposito(r, MATEO, ['p05'], { ...f, op: '99999999' }), /por confirmar/)
  assert.throws(() => A.pagarCuotas(r, MATEO, ['p05'], 'Yape'), /por confirmar/)
  assert.throws(() => P.resolverDeposito(r, id, true, ''), /día siguiente/)
  const [ok] = P.resolverDeposito(en('2027-07-10', r), id, true, '')
  assert.equal(ok.pagos[`${MATEO}|p05`].interes, 0.26, 'el interés se cuenta hasta el día del depósito')
  assert.equal(ok.depositos[0].estado, 'confirmado')
  assert.throws(() => P.resolverDeposito(D, 'dp2', true, ''), /No está en el extracto/)
  assert.throws(() => P.resolverDeposito(D, 'dp2', false, 'no'), /Explica/)
  assert.equal(P.resolverDeposito(D, 'dp2', false, 'El número de operación no figura en el banco')[0].depositos[1].estado, 'observado')
})

test('beca por orfandad: es derecho, cubre desde el hecho y devuelve lo ya pagado', () => {
  const a = D.becas[0].alumno
  assert.throws(() => P.resolverBeca(D, 'BEC-2027-0004', 'rechazar', { respuesta: 'No hay presupuesto este año' }), /la ley da derecho/)
  const d = P.resolverBeca(D, 'BEC-2027-0004', 'aprobar', {})
  assert.equal(cuota(d, 'p03', a).estado, 'pagado', 'marzo es anterior')
  for (const m of ['p04', 'p05', 'p12']) assert.equal(cuota(d, m, a).estado, 'cubierto')
  assert.equal(d.devoluciones[0].monto, 520)
  assert.equal(d.notasCredito[0].numero, 'BC01-000032')
  assert.throws(() => A.pagarCuotas(d, a, ['p05'], 'Yape'), /cubierta por la beca/)
  assert.throws(() => P.terminarBeca(d, 'BEC-2027-0004', 'Decisión del colegio'), /hasta terminar los estudios/)
  assert.throws(() => P.pedirBeca(D, { alumno: MATEO, tipo: 'orfandad', motivo: 'Falleció el papá', hecho: '2027-05-01', sustento: 'acta.pdf', jurada: false }, ROSA.dni), /declaración jurada/)
})

test('otros beneficios: los decide dirección, no cambian lo ya pagado y terminan a fin de mes', () => {
  const [p] = A.pagarCuotas(D, MATEO, ['p05'], 'Yape')
  const [d, id] = P.otorgarBeca(p, { alumno: MATEO, tipo: 'hermanos', pct: 10, desde: '2027-05-01', motivo: 'Tres hermanos en el colegio' }, '99300002')
  assert.equal(cuota(d, 'p05').monto, 480)
  assert.equal(cuota(d, 'p06').monto, 432)
  assert.equal(cuota(d, 'p06').lista, 480)
  assert.throws(() => P.otorgarBeca(d, { alumno: MATEO, tipo: 'convenio', pct: 5, desde: '2027-06-01', motivo: 'Convenio' }, '99300002'), /Ya tiene un beneficio/)
  const fin = P.terminarBeca(en('2027-07-05', d), id, 'Terminó el convenio')
  assert.equal(cuota(fin, 'p07').monto, 432)
  assert.equal(cuota(fin, 'p08').monto, 480)
})

test('acuerdo de pago: reemplaza la deuda por cuotas y permite ratificar 2028 mientras esté al día', () => {
  const d = en('2027-08-02')
  assert.equal(R.vencidas(d, al(d)).length, 3)
  assert.throws(() => P.pedirAcuerdo(D, MATEO, { n: 3, primera: '2027-05-24', motivo: 'Baja de ingresos' }, ROSA.dni), /No hay pensiones vencidas/)
  assert.throws(() => P.pedirAcuerdo(d, MATEO, { n: 9, primera: '2027-08-10', motivo: 'Baja de ingresos' }, ROSA.dni), /2 a 6/)
  const [r, id] = P.pedirAcuerdo(d, MATEO, { n: 4, primera: '2027-08-10', motivo: 'Me redujeron las horas' }, ROSA.dni)
  assert.equal(R.pausaCobro(r, al(r)), 'Acuerdo por aprobar')
  assert.equal(A.recordar(r, [{ a: al(r), monto: 1440, cuotas: ['mayo'] }]).gestiones.length, r.gestiones.length, 'no se cobra mientras se revisa')
  const ok = P.resolverAcuerdo(r, id, true, '')
  assert.equal(R.vencidas(ok, al(ok)).length, 0)
  const partes = R.cuotas(ok, al(ok)).filter((c) => c.id.startsWith(id))
  assert.equal(Math.round(partes.reduce((n, c) => n + c.monto, 0) * 100) / 100, Math.round((ok.acuerdos[0].capital + ok.acuerdos[0].interes) * 100) / 100)
  assert.doesNotThrow(() => A.ratificar(ok, ROSA.dni, { [MATEO]: true }, {}))
  assert.throws(() => A.pagarCuotas(ok, MATEO, ['p05'], 'Yape'), /dentro del acuerdo/)
  const tarde = en('2027-08-20', ok)
  assert.equal(P.estadoAcuerdo(tarde, ok.acuerdos[0]), 'atrasado')
  assert.throws(() => A.ratificar(tarde, ROSA.dni, { [MATEO]: true }, {}), /vencidas/)
  const [pago] = A.pagarCuotas(ok, MATEO, [partes[0].id], 'Yape')
  assert.equal(P.estadoAcuerdo(en('2027-08-20', pago), ok.acuerdos[0]), 'al día')
  assert.equal(sumarMeses('2027-12-31', 2), '2028-02-29')
})

/** Traslado completo de Mateo, con la resolución del colegio nuevo. */
const sale = (d: Datos) => { const [t, c] = T.pedir(d, ROSA.dni, { tipo: 'traslado', alumno: MATEO, motivo: 'I.E. Los Cedros' }); return T.cerrarTraslado(T.subirResolucion(t, c, { numero: 'RD 012-2027', fecha: D.hoy, archivo: 'rd.pdf' }, 'Rosa'), c, 'Nelly') }
test('traslado: la deuda no lo impide, y la cuota de ingreso se devuelve en proporción', () => {
  const l = R.liquidacionDe(D, al(D))
  assert.deepEqual([l.total, l.cursados, l.ing!.monto], [11, 4, 1300])
  assert.equal(l.filas[0][1], 827.27)
  assert.equal(l.neto, 384.77, 'descuenta la pensión de mayo y suma el saldo del comedor')
  const r = sale(D)
  assert.equal(al(r).baja, D.hoy)
  assert.equal(r.devoluciones[0].monto, 384.77)
  assert.equal(r.saldos[MATEO], 0)
  assert.ok(R.cuotas(r, al(r)).every((x) => x.pago), 'la deuda quedó compensada')
  assert.equal(R.cuotas(r, al(r)).at(-1)!.id, 'p05', 'no se cobran los meses siguientes')
  // Con pensiones adelantadas, vuelven completas
  const [ad] = A.pagarCuotas(D, MATEO, ['p05', 'p06', 'p07'], 'Yape')
  assert.equal(R.liquidacionDe(ad, al(ad)).neto, 827.27 + 960 + 37.5)
  assert.deepEqual(sale(ad).notasCredito.slice(0, 2).map((x) => x.concepto), ['Pensión de julio', 'Pensión de junio'])
})

test('la deuda retiene solo el certificado del año que se debe, si se avisó', () => {
  const d = en('2027-07-05')
  assert.ok(R.deudaCertificado(d, al(d)).length > 0)
  assert.equal(R.deudaCertificado(d, al(d), 2026).length, 0)
  assert.equal(R.deudaCertificado({ ...d, config: { ...d.config, cobranza: { ...d.config.cobranza, retiene: false } } }, al(d)).length, 0)
  assert.equal(R.deudaCertificado({ ...d, config: { ...d.config, gestion: 'publica' } }, al(d)).length, 0)
})

test('anular un cobro del día devuelve el efectivo; el de otro día queda por devolver', () => {
  const [p] = A.pagarCuotas(D, MATEO, ['p05'], 'Efectivo', { caja: true })
  const antes = P.resumenCaja(D, A.cajaAbierta(D)!).esperado
  const [r, n] = P.anularCobro(p, MATEO, 'p05', P.MOTIVOS_ANULAR[0], 'Nelly')
  assert.equal(n, 'BC01-000032')
  assert.equal(P.resumenCaja(r, A.cajaAbierta(r)!).esperado, antes)
  assert.equal(cuota(r, 'p05').estado, 'pendiente')
  const [y] = P.anularCobro(D, MATEO, 'p04', P.MOTIVOS_ANULAR[1], 'Nelly')
  assert.equal(y.devoluciones[0].estado, 'por pagar')
  assert.equal(cuota(y, 'p04').estado, 'vencido', 'el pago de ejemplo no reaparece')
  assert.equal(P.pagarDevolucion(y, y.devoluciones[0].id, 'Transferencia').devoluciones[0].estado, 'pagada')
  const poca = P.abrirCaja(P.cerrarCaja(y, antes, '', 'Nelly'), 50, 'Nelly')
  assert.throws(() => P.pagarDevolucion(poca, y.devoluciones[0].id, 'Efectivo'), /En caja hay S\/ 50\.00/)
})

test('avisos: 3 días antes de vencer y al vencer, solo al apoderado', () => {
  let d = en('2027-05-27')
  d = A.pasarDia(d)
  assert.ok(d.avisos.some((x) => x.titulo === 'Tu pago vence pronto' && x.para === ROSA.dni))
  d = A.pasarDia(A.pasarDia(d))
  assert.equal(d.hoy, '2027-06-01')
  assert.ok(d.avisos.some((x) => x.titulo === 'Venció un pago'))
  assert.ok(d.avisos.every((x) => !['99400001', '99400002', '99400003'].includes(x.para)), 'nunca se escribe al alumno')
})

test('matrícula 2028: quien ratificó la paga cuando se abre', () => {
  const [r] = A.ratificar(D, ROSA.dni, { [MATEO]: true }, {})
  const plan = { ...r.plan, costosInformados: '2027-11-10', informado: '2027-11-12', costos: { ...r.plan.costos, matricula: { ...r.plan.costos.matricula, primaria: 500 } } }
  assert.equal(cuota({ ...r, plan, hoy: '2027-12-20' }, 'm28'), undefined)
  assert.equal(cuota({ ...r, plan, hoy: '2028-01-10' }, 'm28').monto, 500)
})

test('cobranza: los tramos suman lo vencido y los montos por medio, lo recaudado', () => {
  const co = R.cobranza(en('2027-10-18'), R.alumnosDelAnio(D))
  const s = (l: number[]) => Math.round(l.reduce((n, x) => n + x, 0))
  assert.equal(s(co.tramos.map((x) => x.monto)), Math.round(co.vencido))
  assert.equal(s(Object.values(co.medios)), Math.round(co.recaudado))
  assert.equal(co.tramos.reduce((n, x) => n + x.familias, 0), co.morosos.length)
})
