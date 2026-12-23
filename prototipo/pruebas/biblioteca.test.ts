// Biblioteca, Banco del Libro e inventario de bienes.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { irADia, pasarDia, salir } from '../src/dominio/acciones.ts'
import { completarHasta2028 } from '../src/dominio/apertura.ts'
import * as B from '../src/dominio/biblioteca.ts'
import * as N from '../src/dominio/bienes.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { MATEO, SOFIA, VALENTINA } from '../src/dominio/poblacion.ts'
import { alumnoPor, lista } from '../src/dominio/reglas.ts'
import { cedula } from '../src/dominio/reportes.ts'
import * as T from '../src/dominio/textos.ts'
import type { Condicion, Datos } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const PUB: Datos = { ...D, config: { ...D.config, gestion: 'publica' } }
const [ROSA, CARLOS, NELLY, PATRICIA] = ['98100001', '99200001', '99300001', '99300002']
const cuadra = (d: Datos) => { for (const s of d.config.sedes) for (const l of B.catalogo(d)) { const n = B.libres(d, l, s.id); assert.ok(n >= 0 && n <= B.ejemplaresDe(d, l, s.id), `${l.titulo} en ${s.id}: ${n}`) } }

test('nunca hay más libros prestados que ejemplares, ningún día del año', () => {
  for (const f of ['2027-05-17', '2027-05-20', '2027-06-14', '2027-07-22', '2027-09-08', '2027-12-15', '2027-12-29']) cuadra(irADia(D, f))
  assert.equal(B.enMostrador(irADia(D, '2027-12-29')).length, 0, 'en vacaciones todo está en su estante')
})
test('una reserva se guarda dos días hábiles y luego vence', () => {
  const l = B.libroPor(D, 'l5')
  const d = B.reservar(D, MATEO, 'l5')
  assert.equal(B.libres(d, l, 'central'), B.libres(D, l, 'central') - 1)
  assert.equal(d.prestamos[0].vence, '2027-05-19')
  assert.throws(() => B.reservar(d, MATEO, 'l5'), /ya lo tiene/)
  assert.throws(() => B.reservar(D, MATEO, 'l8'), /consulta/)
  const e = irADia(d, '2027-05-20')
  assert.equal(B.suyos(e, MATEO).length, 0)
  assert.ok(e.avisos.some((a) => a.para === ROSA && a.titulo === 'Venció una reserva'))
})
test('hasta tres libros; con uno vencido no se lleva otro', () => {
  const d = ['l2', 'l5', 'l13'].reduce((x, l) => B.prestar(x, MATEO, l), D)
  assert.equal(B.suyos(d, MATEO).length, 3)
  assert.throws(() => B.reservar(d, MATEO, 'l10'), /Hasta 3/)
  let e = B.prestar(D, MATEO, 'l5')
  assert.equal(e.prestamos[0].vence, '2027-05-24')
  for (let i = 0; i < 6; i++) e = pasarDia(e)
  assert.equal(e.hoy, '2027-05-25')
  assert.ok(B.vencido(e, e.prestamos[0]))
  assert.throws(() => B.reservar(e, MATEO, 'l10'), /ya venció/)
  assert.throws(() => B.renovar(e, e.prestamos[0].id), /Ya venció/)
  assert.equal(e.avisos.filter((a) => a.titulo === 'Venció el préstamo de El principito').length, 1, 'un solo aviso')
})
test('se renueva una vez y solo si nadie lo espera', () => {
  const d = B.renovar(D, 'pr1')
  assert.equal(d.prestamos.find((p) => p.id === 'pr1')!.vence, '2027-05-28')
  assert.throws(() => B.renovar(d, 'pr1'), /una vez/)
  const otro = lista(D, 'central-S3-A')[4].id
  assert.throws(() => B.renovar({ ...D, colaLibros: [{ libro: 'l1', alumno: otro, fecha: D.hoy }] }, 'pr1'), /esperando/)
})
test('la lista de espera guarda el libro para quien llegó primero', () => {
  assert.throws(() => B.reservar(D, MATEO, 'l12'), /prestados/)
  assert.throws(() => B.esperar(D, MATEO, 'l5'), /ejemplar libre/)
  const otro = lista(D, 'central-P5-A')[2].id
  let d = B.esperar(B.esperar(D, MATEO, 'l12'), otro, 'l12')
  const suyo = B.enMostrador(d, 'central').find((p) => p.libro === 'l12')!
  d = B.devolver(d, suyo.id, 'bien')
  assert.equal(B.suyos(d, MATEO)[0].libro, 'l12')
  assert.deepEqual(d.colaLibros.map((x) => x.alumno), [otro])
  assert.ok(d.avisos.some((a) => a.para === ROSA && a.titulo === 'Ya llegó Matilda'))
  // Sin que nadie toque nada, también llega con los días
  let e = B.esperar(D, SOFIA, 'l4')
  for (let i = 0; i < 6 && e.colaLibros.length; i++) e = pasarDia(e)
  assert.equal(e.colaLibros.length, 0)
  cuadra(e)
})
test('un libro dañado se repara; uno perdido se repone sin multa y mientras tanto no se presta otro', () => {
  const l = B.libroPor(D, 'l1')
  assert.throws(() => B.devolver(D, 'pr1', 'dañado'), /daño/)
  const d = B.devolver(D, 'pr1', 'dañado', 'Tapa despegada')
  assert.equal(B.libres(d, l, 'central'), B.libres(D, l, 'central'))
  assert.equal(B.libres(B.devolver(D, 'pr1', 'bien'), l, 'central'), B.libres(D, l, 'central') + 1)
  assert.equal(B.libres(B.reparar(d, 'central', 'l1', true), l, 'central'), B.libres(D, l, 'central') + 1)
  assert.equal(B.ejemplaresDe(B.reparar(d, 'central', 'l1', false), l, 'central'), 5)
  const p = B.perder(D, 'pr1', 'Lo dejó en el bus')
  assert.equal(B.ejemplaresDe(p, l, 'central'), 5)
  assert.throws(() => B.reservar(p, SOFIA, 'l5'), /reponer/)
  const r = B.reponer(p, 'pr1', 'Los ríos profundos, usado')
  assert.equal(B.ejemplaresDe(r, l, 'central'), 6)
  assert.equal(B.leidos(r, SOFIA).length, 0)
  assert.doesNotThrow(() => B.reservar(r, SOFIA, 'l5'))
})
test('el docente recomienda a su sección y ve quién lee', () => {
  assert.throws(() => B.recomendar(D, 'central-S5-A', 'l1', 'Porque lo trabajaremos en clase', CARLOS), /donde enseñas/)
  const d = B.recomendar(D, 'central-P4-A', 'l13', 'Cuentos cortos para leer en familia', CARLOS)
  assert.equal(B.recomendadosPara(d, alumnoPor(d, MATEO)!).length, 2)
  assert.equal(d.avisos[0].para, ROSA)
  const l = B.lecturasSeccion(D, 'central-P4-A')
  assert.equal(l.length, lista(D, 'central-P4-A').length)
  assert.equal(l.find((x) => x.a.id === MATEO)!.n, 1)
})
test('público: todos tienen textos con código, y en inicial no hay', () => {
  const m = T.textosAlumno(PUB, alumnoPor(PUB, MATEO)!)
  assert.deepEqual(m.map((x) => x.t.area), ['Comunicación', 'Matemática'])
  assert.ok(m.every((x) => x.x?.codigo))
  assert.equal(T.textosAlumno(PUB, alumnoPor(PUB, VALENTINA)!).length, 0)
  const cod = lista(PUB, 'central-P4-A').map((a) => T.textoDe(PUB, a, T.textoPor(PUB, 'P4-COM'))!.codigo)
  assert.equal(new Set(cod).size, cod.length, 'cada código es de un solo alumno')
  assert.deepEqual(T.textosDe(PUB, 'P1').map((t) => t.tipo), ['cuaderno', 'cuaderno'])
  for (const f of T.ficha(PUB, 'central')) assert.ok(f.enUso + f.banco <= f.total, f.t.id)
})
test('público: lo que falta se pide a la UGEL y llega a los quince días hábiles', () => {
  assert.deepEqual(T.diferencias(PUB, 'central').map((x) => [x.t.id, x.n]), [['P5-COM', 5], ['S2-COM', -3]])
  assert.equal(T.diferencias(D, 'central').length, 0)
  const sin = (d: Datos) => lista(d, 'central-S2-A').concat(lista(d, 'central-S2-B')).filter((a) => !T.textoDe(d, a, T.textoPor(d, 'S2-COM'))).length
  assert.ok(sin(PUB) > 0)
  const d = T.reportarUgel(PUB, 'central')
  assert.ok(sin(irADia(d, '2027-06-04')) > 0)
  assert.equal(sin(irADia(d, T.llega(d, 'central'))), 0)
  assert.throws(() => T.reportarUgel(d, 'central'), /Ya se reportó/)
})
test('un texto perdido lleva la firma de la familia y la de dirección, y se repone sin cobrar', () => {
  assert.throws(() => T.reportar(PUB, MATEO, 'P4-MAT', { que: 'pérdida', texto: 'Bus' }, 'Rosa'), /qué pasó/)
  const d = T.reportar(PUB, MATEO, 'P4-MAT', { que: 'pérdida', texto: 'Se quedó en el bus de regreso' }, 'Rosa Quispe')
  assert.throws(() => T.entregarReposicion(d, MATEO, 'P4-MAT', 'A'), /dirección firma/)
  const [e, como] = T.firmarReporte(d, MATEO, 'P4-MAT')
  assert.equal(como, 'banco')
  const x = T.textoDe(e, alumnoPor(e, MATEO)!, T.textoPor(e, 'P4-MAT'))!
  assert.equal(x.reporte!.antes, 'CP4MAT-021')
  assert.notEqual(x.codigo, 'CP4MAT-021')
  // Sin ejemplares libres, el público espera a la UGEL
  const seg = lista(PUB, 'central-S2-B').find((a) => T.textoDe(PUB, a, T.textoPor(PUB, 'S2-COM')))!
  const [g, otra] = T.firmarReporte(T.reportar(PUB, seg.id, 'S2-COM', { que: 'deterioro', texto: 'Se mojó por completo' }, 'Apoderado'), seg.id, 'S2-COM')
  assert.equal(otra, 'ugel')
  assert.throws(() => T.entregarReposicion(g, seg.id, 'S2-COM', 'A'), /La UGEL lo envía/)
  assert.ok(T.entregarReposicion(irADia(g, '2027-06-01'), seg.id, 'S2-COM', 'A'))
})
test('privado: se pide del banco o se da el del año pasado; nunca se exige uno nuevo', () => {
  const a = alumnoPor(D, MATEO)!
  const antes = T.enBanco(D, 'central', T.textoPor(D, 'P4-COM'))
  const d = T.pedirTexto(D, MATEO, 'P4-COM')
  assert.throws(() => T.pedirTexto(d, MATEO, 'P4-COM'), /Ya lo pediste/)
  const e = T.atenderPedido(d, d.pedidosTexto[0].id, true, { condicion: 'B' })
  assert.equal(T.textoDe(e, a, T.textoPor(e, 'P4-COM'))!.condicion, 'B')
  assert.equal(T.enBanco(e, 'central', T.textoPor(e, 'P4-COM')), antes - 1)
  assert.deepEqual(T.paraDar(D, a).map((t) => t.id), ['P3-COM', 'P3-MAT'])
  assert.throws(() => T.ofrecerTexto(D, MATEO, 'P4-COM', 'B'), /todavía lo usa/)
  assert.throws(() => T.ofrecerTexto(D, MATEO, 'P3-COM', 'D'), /no sirve/)
  const o = T.ofrecerTexto(D, MATEO, 'P3-COM', 'B')
  const r = T.atenderPedido(o, o.pedidosTexto[0].id, true)
  assert.equal(T.existencias(r, 'central', T.textoPor(r, 'P3-COM')), T.existencias(D, 'central', T.textoPor(D, 'P3-COM')) + 1)
})
test('en diciembre el tutor revisa cada texto; la ficha suma y lo perdido no retiene documentos', () => {
  assert.throws(() => T.devolverSeccion(PUB, 'central-P4-A', {}, CARLOS), /desde el lun 6 dic/)
  const d = irADia(PUB, '2027-12-10')
  assert.deepEqual(T.seccionesPorDevolver(d, CARLOS).map((s) => s.id), ['central-P4-A'])
  const l = T.porDevolver(d, 'central-P4-A')
  assert.throws(() => T.devolverSeccion(d, 'central-P4-A', {}, CARLOS), /Falta revisar/)
  const m = Object.fromEntries(l.map((x, i) => [T.claveTexto(x.a.id, x.t.id), (['B', 'B', 'C', 'D', 'perdido'] as (Condicion | 'perdido')[])[i % 5]]))
  assert.throws(() => T.devolverSeccion(d, 'central-P4-A', m, '99200002'), /tutoría/)
  const e = T.devolverSeccion(d, 'central-P4-A', m, CARLOS)
  assert.equal(T.porDevolver(e, 'central-P4-A').length, 0)
  const f = irADia(e, '2028-01-12')
  for (const x of T.ficha(f, 'central')) assert.equal(x.enUso, 0, x.t.id)
  const c = T.ficha(f, 'central').find((x) => x.t.id === 'P4-MAT')!
  assert.ok(c.C > 0 && c.D > 0 && c.perdidos > 0)
  const r = T.restaurar(f, 'central', 'P4-MAT', c.C)
  assert.equal(T.ficha(r, 'central').find((x) => x.t.id === 'P4-MAT')!.B, c.B + c.C)
  // Tres años de uso: Matemática de primaria es de 2025; Comunicación, de 2026
  assert.ok(T.bajaTexto(f, 'central', 'P4-MAT').bajaTextos['central|P4-MAT'])
  assert.throws(() => T.bajaTexto(f, 'central', 'P4-COM'), /al terminar 2028/)
})
test('quien se va del colegio queda con sus textos y libros por devolver', () => {
  const a = lista(PUB, 'central-P4-A').find((x) => x.apoderado === ROSA)!
  const d = salir(PUB, a.id, 'traslado')
  assert.deepEqual(T.textosDeSalidas(d).map((x) => x.a.id), [a.id, a.id])
  const e = T.recibirDeSalida(d, a.id, 'P4-COM', 'B')
  assert.equal(T.textosDeSalidas(e).length, 1)
})
test('una avería avisa, se repara o termina en baja con su sustento', () => {
  assert.throws(() => N.reportarAveria(D, 'CEN-LAP-007', 'No prende la pantalla', CARLOS), /Ya está reportado/)
  const d = N.reportarAveria(D, 'CEN-PRY-007', 'Prende, pero no muestra imagen', CARLOS)
  assert.equal(d.avisos[0].para, NELLY)
  const id = d.averias[0].id
  assert.ok(!N.operativo(d, N.bienPor(d, 'CEN-PRY-007')!))
  const e = N.cerrarAveria(N.mandarReparar(d, id, { tecnico: 'Soporte de Prueba', hasta: '2027-05-24' }), id, false, 'La lámpara cuesta más que el equipo')
  assert.equal(N.bienPor(e, 'CEN-PRY-007')!.estado, 'malo')
  const b = N.bienPor(e, 'CEN-PRY-007')!
  assert.ok(!N.causalesDe(b).some((c) => c.id === 'chatarra'), 'un aparato electrónico no se da de baja como chatarra')
  assert.throws(() => N.pedirBaja(e, b.codigo, { causal: 'raee', sustento: 'La reparación cuesta más que uno nuevo', informe: '' }, NELLY), /informe técnico/)
  const f = N.pedirBaja(e, b.codigo, { causal: 'raee', sustento: 'La reparación cuesta más que uno nuevo', informe: 'informe.pdf' }, NELLY)
  assert.throws(() => N.pedirBaja(f, b.codigo, { causal: 'raee', sustento: 'La reparación cuesta más que uno nuevo', informe: 'x.pdf' }, NELLY), /Ya se pidió/)
  const g = N.resolverBaja(f, f.bajas[0].id, true)
  assert.equal(g.bajas[0].estado, 'aprobada')
  assert.ok(!N.enUso(g, 'central').some((x) => x.codigo === b.codigo))
})
test('en el público la baja espera a la UGEL diez días hábiles', () => {
  const d = N.resolverBaja(PUB, 'bj1', true)
  assert.equal(d.bajas[0].estado, 'ugel')
  assert.ok(N.enUso(irADia(d, '2027-05-28'), 'central').some((x) => x.codigo === 'CEN-IMP-001'))
  const e = irADia(d, '2027-06-01')
  assert.ok(!N.enUso(e, 'central').some((x) => x.codigo === 'CEN-IMP-001'))
  assert.ok(e.avisos.some((a) => a.para === PATRICIA && a.titulo === 'La UGEL aprobó una baja'))
})
test('un bien nuevo pide su documento y no repite serie', () => {
  const f = { tipo: 'proyector', sede: 'central', lugar: 'Aula 207', cantidad: '1', marca: 'Epson', serie: 'X9K2-1187', origen: 'Compra', documento: 'factura.pdf' }
  assert.throws(() => N.altaBien(D, { ...f, documento: '' }), /comprobante/)
  assert.throws(() => N.altaBien(D, { ...f, cantidad: '2' }), /uno por uno/)
  const [d, c] = N.altaBien(D, f)
  assert.equal(N.bienPor(d, c)!.lugar, 'Aula 207')
  assert.equal(new Set(N.bienes(d).map((b) => b.codigo)).size, N.bienes(d).length)
  assert.throws(() => N.altaBien(d, f), /Ya hay un bien con esa serie/)
  assert.equal(cedula(d, 'primaria', 'central').equipos.find((x) => x.t === 'Proyectores')!.hay, cedula(D, 'primaria', 'central').equipos.find((x) => x.t === 'Proyectores')!.hay + 1)
})
test('la toma de inventario junta el conteo de todos y deja por aclarar lo que falta', () => {
  let d = N.abrirToma(D, 'central')
  const t = d.inventarios[0]
  assert.throws(() => N.abrirToma(d, 'central'), /en curso/)
  assert.throws(() => N.contar(d, t.id, 'Aula 201', { faltan: [], malos: [], sobra: '' }, CARLOS), /su aula/)
  assert.throws(() => N.cerrarToma(d, t.id), /Falta contar/)
  d = N.contar(d, t.id, 'Aula 207', { faltan: ['CEN-PRY-007'], malos: [], sobra: 'Un ventilador donado' }, CARLOS)
  d = irADia(d, '2027-05-20')
  for (const l of N.avanceToma(d, d.inventarios[0]).faltan) d = N.contar(d, t.id, l, { faltan: [], malos: [], sobra: '' }, PATRICIA)
  const e = N.cerrarToma(d, t.id)
  const r = N.resultadoToma(e, e.inventarios[0])
  assert.ok(r.faltan.includes('CEN-PRY-007'))
  assert.equal(r.sobran[0].que, 'Un ventilador donado')
  assert.ok(N.perdidosBienes(e, 'central').some((b) => b.codigo === 'CEN-PRY-007'))
  assert.equal(N.bienPor(N.aparecio(e, 'CEN-PRY-007'), 'CEN-PRY-007')!.perdido, false)
})
test('los extintores se avisan 30 días antes y la recarga dura un año', () => {
  const l = N.porRecargar(D, 'central')
  assert.ok(l.length >= 2)
  assert.throws(() => N.recargar(D, [l[0].codigo], ''), /certificado/)
  const d = N.recargar(D, l.map((b) => b.codigo), 'certificado.pdf')
  assert.equal(N.porRecargar(d, 'central').length, 0)
  assert.equal(N.bienPor(d, l[0].codigo)!.vence, '2028-05-17')
})
test('en 2028 empieza un año nuevo: préstamos en cero, textos por repartir y bienes que siguen', () => {
  const d = completarHasta2028(PUB)
  assert.equal(B.suyos(d, MATEO).length, 0)
  cuadra(d)
  assert.equal(N.bienPor(d, 'CEN-LAP-007')!.lugar, 'Sala de cómputo')
  for (const f of T.ficha(d, 'central')) assert.ok(f.total > 0 && f.enUso + f.banco <= f.total, `${f.t.id} ${f.total} ${f.enUso} ${f.banco}`)
  const s = T.porEntregar(d, CARLOS)[0]
  assert.ok(s)
  const [e, n] = T.entregarSeccion(d, s.id, CARLOS)
  assert.ok(n > 0)
  assert.equal(T.porEntregar(e, CARLOS).length, 0)
})
