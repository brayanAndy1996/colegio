// Acompañamiento docente: rúbricas, visitas, conversación, compromisos, colegas y mirada del colegio.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as A from '../src/dominio/acciones.ts'
import * as C from '../src/dominio/acompana.ts'
import { completarHasta2028 } from '../src/dominio/apertura.ts'
import { lectivosEntre } from '../src/dominio/base.ts'
import { datosIniciales } from '../src/dominio/inicio.ts'
import { pedirLicencia } from '../src/dominio/personal.ts'
import * as R from '../src/dominio/reglas.ts'
import type { Datos, NivelRubrica, RubricaId } from '../src/dominio/tipos.ts'

const D = datosIniciales()
const [CARLOS, MILAGROS, PATRICIA] = ['99200001', '99200002', '99300002']
const para = (d: Datos, dni: string) => d.avisos.filter((x) => x.para === dni).map((x) => x.titulo)
const N = (n: NivelRubrica) => Object.fromEntries(C.IDS.map((r) => [r, n])) as Record<RubricaId, NivelRubrica>
const o = (d: Datos, id = 'ob3') => d.observaciones.find((x) => x.id === id)!
const anotada = C.IDS.reduce((d, r) => C.anotar(d, 'ob3', `Hecho observado sobre ${r} en la sección`, [r]), D)
const fin = (x: Partial<Parameters<typeof C.terminar>[2]> = {}) => ({ minutos: 90, presentes: 26, involucrados: 24, apoyos: false, ...x })

test('rúbricas del manual: cinco, con sus cuatro niveles y promedio simple', () => {
  assert.deepEqual(C.IDS, ['involucra', 'razona', 'retro', 'respeto', 'regula'])
  assert.ok(C.RUBRICAS.every((r) => r.niveles.length === 4 && r.mira.length))
  assert.equal(C.promedio({ involucra: 3, razona: 2, retro: 2, respeto: 4, regula: 3 }), 2.8)
  const t = (involucrados: number, apoyos = false) => C.topeInvolucra({ presentes: 100, involucrados, apoyos })
  assert.deepEqual([49, 50, 75, 76, 90, 91].map((x) => t(x)), [1, 2, 2, 3, 3, 4])
  assert.deepEqual([39, 40, 65, 80].map((x) => t(x, true)), [1, 2, 3, 4], 'con estudiantes con discapacidad pide menos')
})

test('se avisa antes y se visita una clase de verdad', () => {
  const e = C.porVisitar(D, 'central')[0]
  const f = C.minimaFecha(D)
  assert.equal(f, '2027-05-19')
  const op = lectivosEntre(f, '2027-06-04').flatMap((x) => C.clasesPara(D, e.dni, x))[0]
  assert.throws(() => C.programar(D, { docente: e.dni, fecha: '2027-05-18', seccion: op.c.seccion, hora: op.c.hora }), /2 días hábiles/)
  assert.throws(() => C.programar(D, { docente: e.dni, fecha: op.fecha, seccion: op.c.seccion, hora: 6 }), /45 a 90 minutos|A esa hora/)
  assert.throws(() => C.programar(D, { docente: CARLOS, fecha: '2027-05-24', seccion: 'central-P4-A', hora: 3 }), /visita en curso/)
  const d = C.programar(D, { docente: e.dni, fecha: op.fecha, seccion: op.c.seccion, hora: op.c.hora })
  assert.ok(d.avisos.some((x) => x.para === e.dni && /no para calificarte/.test(x.detalle)))
  assert.equal(C.programadas(d).length, 1)
})

test('la propuesta de la semana respeta dos visitas por día, sin cruces ni repetidos', () => {
  const [d, n] = C.proponerSemana(D, 'central')
  assert.equal(n, 10)
  const l = C.programadas(d)
  for (const f of new Set(l.map((x) => x.fecha))) assert.ok(l.filter((x) => x.fecha === f).length <= 2)
  assert.equal(new Set(l.map((x) => x.docente)).size, 10)
  assert.ok(l.every((x) => R.clasesDocente(d, x.docente, x.fecha).some((c) => c.seccion === x.seccion && c.hora === x.hora)))
})

test('si el docente falta ese día, la visita se reprograma', () => {
  const d = pedirLicencia(D, CARLOS, { tipo: 'medico', desde: '2027-05-17', hasta: '2027-05-17', motivo: '' })
  assert.equal(C.tareas(d).find((x) => x.o.id === 'ob3')!.que, 'reprogramar')
  assert.throws(() => C.anotar(d, 'ob3', 'Hecho observado en la sección', ['retro']), /no está hoy/)
  assert.equal(C.tareas(D).find((x) => x.o.id === 'ob3')!.que, 'observar')
  assert.equal(C.tareas({ ...D, hoy: '2027-05-18' }).find((x) => x.o.id === 'ob3')!.que, 'reprogramar')
  assert.throws(() => C.anotar({ ...D, hoy: '2027-05-18' }, 'ob3', 'Hecho observado en la sección', ['retro']), /reprograma la visita/)
})

test('se anotan hechos, no conclusiones, y una evidencia por rúbrica', () => {
  assert.ok(C.pareceJuicio('Tiene un buen vínculo con los niños') && C.pareceJuicio('Alcanza el nivel III') && C.pareceJuicio('Explica bien'))
  assert.equal(C.pareceJuicio('Se agacha y habla a la altura de los niños'), false)
  assert.equal(C.pareceJuicio('12 de 15 discuten en parejas; dos juegan con una pelota'), false)
  const uno = C.anotar(D, 'ob3', '22 de 26 leen el problema en parejas', ['involucra'])
  assert.throws(() => C.terminar(uno, 'ob3', fin()), /Falta una evidencia de razonamiento, retroalimentación, respeto y convivencia/)
  assert.throws(() => C.terminar(anotada, 'ob3', fin({ minutos: 40 })), /entre 45 y 90/)
  assert.throws(() => C.terminar(anotada, 'ob3', fin({ involucrados: 30 })), /Revisa cuántos/)
  assert.throws(() => C.valorar(anotada, 'ob3', N(3), {}), /Primero termina la observación/)
  assert.equal(o(anotada).notas[0].hora, '10:39 a. m.')
})

test('la valoración respeta lo observado', () => {
  const d = C.terminar(anotada, 'ob3', fin({ involucrados: 18 }))
  assert.throws(() => C.valorar(d, 'ob3', { retro: 3 }, {}), /Falta valorar/)
  assert.throws(() => C.valorar(d, 'ob3', N(3), {}), /18 de 26.*máximo al nivel II/)
  assert.equal(o(C.valorar(d, 'ob3', { ...N(3), involucra: 2 }, {})).estado, 'valorada')
  const m = C.terminar(anotada, 'ob3', fin({ marca: { rubrica: 'regula', texto: 'Dejó sin recreo a un estudiante por conversar' } }))
  assert.ok(para(m, PATRICIA).some((t) => /Posible maltrato/.test(t)))
  assert.throws(() => C.valorar(m, 'ob3', N(3), {}), /queda en el nivel I/)
})

test('el docente mira su clase antes de conocer los niveles', () => {
  const v = C.valorar(C.terminar(anotada, 'ob3', fin()), 'ob3', { ...N(3), retro: 2 }, {})
  assert.equal(C.veNiveles(o(v), CARLOS), false)
  assert.equal(C.veNiveles(o(v), PATRICIA), true)
  assert.throws(() => C.autoevaluar(v, 'ob3', { retro: 3 }, 'Me gustó cómo trabajaron'), /cinco rúbricas/)
  const a = C.autoevaluar(v, 'ob3', N(3), 'Me gustó cómo trabajaron. Me faltó el cierre.')
  assert.ok(para(a, PATRICIA).some((t) => /ya miró su clase/.test(t)))
  assert.throws(() => C.autoevaluar(D, 'ob3', N(3), 'Me gustó cómo trabajaron'), /después de la visita/)
})

test('conversar 45 minutos, una fortaleza y hasta tres compromisos comprobables', () => {
  const v = C.valorar(C.terminar(anotada, 'ob3', fin()), 'ob3', { ...N(3), retro: 2 }, {})
  const c = { rubrica: 'retro' as const, texto: 'Anotar una dificultad de cada grupo y volver a preguntar', plazo: '2027-06-04' }
  const f = { minutos: 45, fortaleza: 'Cambió los grupos según lo que propusieron', mejora: 'retro' as const, compromisos: [c] }
  assert.throws(() => C.conversar(v, 'ob3', { ...f, minutos: 20 }), /al menos 45 minutos/)
  assert.throws(() => C.conversar(v, 'ob3', { ...f, fortaleza: '' }), /fortaleza/)
  assert.throws(() => C.conversar(v, 'ob3', { ...f, compromisos: [c, c, c, c] }), /Hasta tres/)
  assert.throws(() => C.conversar(v, 'ob3', { ...f, compromisos: [{ ...c, plazo: '2027-06-05' }] }), /día de clases/)
  const d = C.conversar(v, 'ob3', f)
  assert.equal(C.veNiveles(o(d), CARLOS), true)
  const z = C.firmar(d, 'ob3', 'De acuerdo')
  assert.equal(o(z).estado, 'cerrada')
  assert.equal(C.focoDe(z, CARLOS), 'retro')
  assert.equal(C.misCompromisos(z, CARLOS).length, 3)
})

test('compromisos: evidencia, verificación y plazo nuevo si falta algo', () => {
  assert.deepEqual(C.porVerificar(D).map((x) => x.c.id), ['cp1'])
  assert.throws(() => C.verificar(D, 'ob1', 'cp1', false, '', 'Patricia'), /qué falta/)
  assert.ok(o(C.verificar(D, 'ob1', 'cp1', true, '', 'Patricia'), 'ob1').compromisos[0].cumplido)
  const n = C.verificar(D, 'ob1', 'cp1', false, 'Trae dos cuadernos', 'Patricia')
  assert.equal(o(n, 'ob1').compromisos[0].plazo, '2027-05-31')
  assert.equal(C.misCompromisos({ ...D, hoy: '2027-06-02' }, CARLOS).find((x) => x.c.id === 'cp2')!.e, 'vencido')
  const e = C.evidenciar(D, 'ob1', 'cp2', 'Comparamos dos soluciones cada lunes', '')
  assert.equal(C.porVerificar(e).length, 2)
})

test('entre colegas: sin niveles, fuera de su horario y sin decir por qué se elige a cada uno', () => {
  const l = C.colegasPara(D, CARLOS, 'retro')
  assert.ok(l.length > 1)
  assert.ok(l.every((x) => !R.clasesDocente(D, CARLOS, x.fecha).some((c) => c.hora <= x.c.hora + x.c.largo - 1 && c.hora + c.largo - 1 >= x.c.hora)))
  const d = C.visitarColega(D, CARLOS, l[0].e.dni, l[0], 'retro')
  const x = d.observaciones[0]
  assert.ok(para(d, l[0].e.dni).some((t) => /quiere aprender de tu clase/.test(t)))
  assert.throws(() => C.visitarColega(d, CARLOS, l[1].e.dni, l[1], 'retro'), /pendiente/)
  const h = C.anotar({ ...d, hoy: x.fecha }, x.id, 'Responde a un error con otra pregunta', [])
  assert.equal(o(C.cerrarPar(h, x.id, 'Haré una pregunta antes de corregir'), x.id).estado, 'cerrada')
  assert.equal(C.historial(d, l[0].e.dni).some((y) => y.par), false, 'no cuenta como visita de dirección')
})

test('mirada del colegio: reparto, avance y tema, sin señalar a nadie', () => {
  const m = C.mirada(D)
  assert.ok(m.visitados > 10 && m.visitados < m.docentes)
  assert.ok(C.IDS.every((r) => m.reparto[r].reduce((a, b) => a + b, 0) === m.valorados))
  assert.ok(C.IDS.every((r) => m.bien[r] >= m.bien[m.tema]))
  const oct = A.irADia(D, '2027-10-04')
  const x = C.mirada(oct, 'central')
  assert.ok(x.cambio && x.cambio.ahora > x.cambio.antes, 'mejoran entre visitas')
  assert.equal(o(oct).estado, 'cerrada')
  assert.ok(o(oct).conversa && o(oct, 'ob1').compromisos.every((c) => c.cumplido))
})

test('en la sede central las visitas no se hacen solas día a día', () => {
  const v = (d: Datos) => C.mirada(d, 'central').visitados
  let d = D
  for (let i = 0; i < 6; i++) d = A.pasarDia(d)
  assert.equal(v(d), v(D))
  assert.ok(C.mirada(d, 'norte').visitados >= C.mirada(D, 'norte').visitados)
})

test('trabajo colegiado con el tema que más hace falta', () => {
  const f = { tema: C.mirada(D, 'central').tema, que: 'Analizar tres ejemplos de retroalimentación', fecha: '2027-05-26', hora: '2:45 p. m.', sede: 'central' }
  const d = C.crearColegiado(D, f)
  assert.ok(para(d, CARLOS).some((t) => /Reunión colegiada/.test(t)) && d.colegiados[0].asisten.length > 20)
  assert.throws(() => C.cerrarColegiado(d, d.colegiados[0].id, 'Usar la lista de cotejo'), /es el mié 26 may/)
  assert.ok(C.cerrarColegiado({ ...d, hoy: '2027-05-26' }, d.colegiados[0].id, 'Usar la lista de cotejo').colegiados[0].vinieron!.length > 20)
})

test('2028 empieza sin visitas y con todos por visitar', () => {
  const n = completarHasta2028(D)
  assert.equal(n.observaciones.length, 0)
  assert.equal(C.mirada(n, 'central').visitados, 0)
  assert.ok(C.porVisitar(n, 'central').length > 20 && C.proponerSemana(n, 'central')[1] > 5)
})
