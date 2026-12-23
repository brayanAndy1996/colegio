// Situación inicial de la prueba: lunes 17 de mayo de 2027, segunda semana del II bimestre.
import { hora12, sumarHabiles } from './base.ts'
import { CONFIG_BASE, seccionesDe } from './catalogo.ts'
import { EJEMPLO, MATEO, ROSA, SOFIA, VALENTINA } from './poblacion.ts'
import { AUSENTES, alumnosDelAnio, cobranza, cuotas, documentosPara, gradoDe, nombreCorto, notaDe, vencidas, type Moroso } from './reglas.ts'
import { PRODUCTOS_BASE } from './servicios.ts'
import { codigoVerificacion } from './tramites.ts'
import type { Acuerdo, Alumno, Apoderado, Beca, Cobro, Datos, GestionCobro, GradoId, Incidencia, Movil, Postulacion, Tarea } from './tipos.ts'

/** Un alumno de ejemplo de esa sección. */
const de = (seccion: string, k: number) => EJEMPLO.alumnos.filter((a) => a.seccion === seccion)[k]
const tutor = (seccion: string) => seccionesDe(seccion.split('-')[0]).find((s) => s.id === seccion)!.tutor
const apo = (seccion: string, k: number) => { const p = EJEMPLO.apoderados[de(seccion, k).apoderado]; return `${p.nombres.split(' ')[0]} ${p.apellidos.split(' ')[0]}` }

export const HOY_INICIAL = '2027-05-17'
export const VERSION = 21

const t = (id: string, seccion: string, area: string, docente: string, titulo: string, detalle: string, creada: string, vence: string, extra: Partial<Tarea> = {}): Tarea =>
  ({ id, seccion: `central-${seccion}`, area, docente, titulo, detalle, creada: `2027-05-${creada}`, vence: `2027-05-${vence}`, ...extra })

function post(n: number, anio: 2027 | 2028, dia: string, al: [string, string, 'F' | 'M', string], apo: [string, string, string], grado: GradoId, sede: string, extra: Partial<Postulacion>, entregados = 9): Postulacion {
  const apoderado: Apoderado = { dni: String(98900000 + n), nombres: apo[0], apellidos: apo[1], parentesco: apo[2], celular: `90001000${n}`, correo: `familia${n}@correo.example`, direccion: 'Av. Aviación 2450, San Borja' }
  return {
    codigo: `ADM-${anio}-${String(n).padStart(4, '0')}`, anio, creada: `2027-05-${dia}`, canal: 'web',
    alumno: { dni: String(99900000 + n), nombres: al[0], apellidos: al[1], sexo: al[2], nacimiento: al[3] },
    apoderado, grado, sede, nee: false, etapa: 'recibida',
    docs: documentosPara(grado, apo[2], !!extra.nee).map((x, i) => (i < entregados ? { ...x, estado: extra.etapa && extra.etapa !== 'recibida' ? 'validado' : 'entregado', archivo: `${x.id}.jpg` } : x)),
    historial: [{ fecha: `2027-05-${dia}`, quien: 'Familia', texto: 'Envió la postulación desde la web' }],
    ...extra,
  }
}

const caso = (n: string, fecha: string, hora: string, lugar: string, tipo: Incidencia['tipo'], papeles: Incidencia['papeles'], seccion: string, descripcion: string, registra: string, extra: Partial<Incidencia>): Incidencia =>
  ({ id: `i${n}`, codigo: `LRI-2027-${n}`, fecha, hora, lugar, tipo, papeles, alumnos: Object.keys(papeles), seccion, descripcion, registra, medidas: '', familia: true, estado: 'abierta', versiones: [], decisiones: [], tareas: {}, seguimiento: [], ...extra })
/** Primero quien falta hace más tiempo. */
const ausentes = Object.entries(AUSENTES).sort((x, y) => x[1].localeCompare(y[1])).map(([id]) => id)

/** Reparte a los alumnos en los paraderos, siempre igual. `ida`: quienes solo van de ida. */
const movil = (f: Omit<Movil, 'sede' | 'en' | 'paraderos'> & { paraderos: [string, string, string][]; ida?: Record<string, string> }): Movil => {
  const { ida = {}, paraderos, ...x } = f
  const p = paraderos.map(([nombre, a, b], i) => ({ id: `p${i + 1}`, nombre, ida: hora12(a), vuelta: hora12(b) }))
  return { ...x, sede: 'central', paraderos: p, en: { ...Object.fromEntries(x.alumnos.map((a, i) => [a, { paradero: p[i % p.length].id, tramo: 'ambos' as const }])), ...Object.fromEntries(Object.entries(ida).map(([a, q]) => [a, { paradero: q, tramo: 'ida' as const }])) } }
}
export function datosIniciales(): Datos {
  const d: Datos = {
    version: VERSION,
    hoy: HOY_INICIAL,
    anio: 2027,
    apertura: { carpeta: {}, local: {} },
    nominas: {},
    carpetas: {},
    diagnostico: {},
    informes: {},
    revision: {},
    config: structuredClone(CONFIG_BASE),
    corr: { adm: 7, mat: 1700, bol: 9001, tra: 415, rec: 16, rat: 1, fac: 121, nc: 32, bec: 5, acu: 4, dev: 8, res: 42, inc: 16, vis: 5, acc: 4, rd: 27, psi: 8 },
    alumnos: [],
    cambios: {},
    apoderados: {},
    claves: { '98900005': 'AMN-5205' },
    postulaciones: [
      post(1, 2028, '10', ['Renata', 'Flores Ccama', 'F', '2024-09-02'], ['Yesenia', 'Ccama Ramos', 'Madre'], 'I3', 'central', {
        etapa: 'citada', cita: { tipo: 'reunion', fecha: '2027-05-19', hora: '4:00 p. m.' },
        historial: [{ fecha: '2027-05-10', quien: 'Familia', texto: 'Envió la postulación desde la web' }, { fecha: '2027-05-13', quien: 'Nelly Cáceres', texto: 'Documentos conformes. Reunión informativa con la familia: mié 19 may, 4:00 p. m.' }],
      }),
      post(2, 2028, '12', ['Bruno', 'Salas Neyra', 'M', '2025-02-11'], ['Marco', 'Salas Díaz', 'Padre'], 'I3', 'norte', {}, 1),
      post(3, 2028, '15', ['Amaru', 'Condori Vilca', 'M', '2021-07-24'], ['Gladys', 'Vilca Soto', 'Madre'], 'P1', 'central', {}),
      post(4, 2028, '13', ['Kiara', 'Lozano Pinto', 'F', '2017-11-30'], ['Rubén', 'Lozano Cruz', 'Padre'], 'P5', 'sur', {
        procedencia: 'I.E. Los Cedros', etapa: 'citada', cita: { tipo: 'ubicacion', fecha: '2027-05-18', hora: '9:00 a. m.' },
        historial: [{ fecha: '2027-05-13', quien: 'Familia', texto: 'Envió la postulación desde la web' }, { fecha: '2027-05-14', quien: 'Nelly Cáceres', texto: 'Documentos conformes. Prueba de ubicación: mar 18 may, 9:00 a. m.' }],
      }),
      post(5, 2027, '11', ['Dylan', 'Ochoa Ramos', 'M', '2015-05-08'], ['Pilar', 'Ramos Ayala', 'Madre'], 'S1', 'sur', {
        procedencia: 'I.E. San Gabriel', etapa: 'admitida',
        historial: [{ fecha: '2027-05-11', quien: 'Familia', texto: 'Envió la postulación desde la web' }, { fecha: '2027-05-13', quien: 'Nelly Cáceres', texto: 'Prueba de ubicación rendida' }, { fecha: '2027-05-14', quien: 'Nelly Cáceres', texto: 'Admitido. Vacante separada; falta el pago' }],
      }),
      post(6, 2028, '16', ['Alessia', 'Vega Huerta', 'F', '2023-10-15'], ['Carmen', 'Huerta Luna', 'Abuela'], 'I4', 'central', { nee: true }, 2),
    ],
    ratificaciones: {},
    asistencia: Object.fromEntries(['2027-03-22', '2027-04-19', '2027-04-20'].map((f) => [`${f}|${de('central-S5-A', 3).id}`, { e: 'justificada', s: true }])),
    tomas: {},
    justificaciones: [],
    notas: {},
    registros: {},
    cierres: {},
    comentarios: {},
    recibidas: Object.fromEntries([MATEO, SOFIA, VALENTINA].map((x) => [`0|${x}`, '2027-05-12'])),
    rectificaciones: [],
    siagieNotas: {},
    recuperacion: {},
    horarios: [],
    borradores: {},
    plan: {
      secciones: {}, nuevos: {}, modo: 'mantener', mover: {}, bajas: [], contratados: [],
      costos: { pension: { ...CONFIG_BASE.pension }, matricula: { ...CONFIG_BASE.pension }, ingreso: CONFIG_BASE.cuotaIngreso },
      retiene: true, interes: true, reglamento: '', servicios: 'Tutoría, tópico y biblioteca', resolucion: 'R.D. N.° 0000-0000 (ejemplo)', promotor: 'Promotora Amanecer S.A.C. (ejemplo)', matricula: '2028-01-10',
    },
    tareas: [
      t('t1', 'P4-A', 'Matemática', '99200001', 'Fracciones homogéneas', 'Resolver los ejercicios 1 al 12 de la página 48 del cuaderno de trabajo y explicar el ejercicio 12 con un dibujo.', '14', '18', { comp: 0, criterios: ['Representa la fracción con un dibujo', 'Explica cómo llegó al resultado'] }),
      t('t2', 'P4-A', 'Comunicación', '99200003', 'Leyenda de mi región', 'Escribir una leyenda corta (una página) sobre la región de un familiar. Puede llevar ilustración.', '13', '20', { comp: 2, criterios: ['Tiene inicio, nudo y desenlace', 'Cuida la ortografía'] }),
      t('t3', 'P4-A', 'Ciencia y Tecnología', '99200004', 'Germinador de frijol', 'Registrar con fotos el crecimiento del frijol durante 5 días.', '14', '21', { comp: 0 }),
      t('t4', 'P4-A', 'Inglés', '99200005', 'My family tree', 'Árbol genealógico con 8 miembros y una oración por cada uno.', '10', '14', { comp: 2 }),
      t('t5', 'P4-A', 'Personal Social', '99200009', 'Línea de tiempo personal', 'Seis momentos importantes de tu vida con fotos o dibujos.', '03', '11', { comp: 0 }),
      t('t6', 'P4-A', 'Matemática', '99200001', 'Problemas con dinero', 'Ficha 6: compras en el mercado.', '04', '10', { comp: 0 }),
      t('t7', 'P4-B', 'Matemática', '99200001', 'Fracciones homogéneas', 'Resolver los ejercicios 1 al 12 de la página 48 del cuaderno de trabajo.', '14', '18', { comp: 0 }),
      t('t8', 'I5-A', 'Comunicación', '99200002', 'Leemos juntos', 'Lean en familia su cuento favorito y conversen sobre el personaje que más les gustó. Si quieren, compartan una foto o un dibujo.', '14', '21', { clase: 'familia', comp: 1 }),
      t('t9', 'S2-B', 'Matemática', '99200001', 'Ecuaciones lineales', 'Práctica dirigida 4: problemas 1 al 15.', '13', '18', { comp: 1 }),
      t('t10', 'S2-B', 'Ciencias Sociales', '99200009', 'Ensayo: la civilización Caral', 'Ensayo de 2 páginas con 3 fuentes citadas.', '10', '21', { comp: 0 }),
      t('t11', 'S2-B', 'Inglés', '99200005', 'Podcast en parejas', 'Grabar 3 minutos sobre hábitos saludables.', '05', '14', { comp: 0 }),
      t('t12', 'P5-A', 'Matemática', '99200001', 'Múltiplos y divisores', 'Ficha 9 completa.', '12', '19', { comp: 0 }),
      t('t13', 'S2-B', 'Matemática', '99200001', 'Práctica calificada', 'Ecuaciones lineales y sus gráficas. Traer regla.', '17', '20', { clase: 'evaluacion', comp: 1 }),
      t('t14', 'P4-A', 'Arte y Cultura', '99200006', 'Materiales para el mural', 'Témperas, un pincel grueso y papel reciclado.', '14', '20', { clase: 'materiales' }),
    ],
    entregas: {
      [`t4|${MATEO}`]: { fecha: '2027-05-14', archivo: 'family-tree.jpg' },
      [`t5|${MATEO}`]: { fecha: '2027-05-10', archivo: 'linea-de-tiempo.jpg', nota: 18, retro: 'Muy completa. Cuida la ortografía de las fechas.' },
      [`t6|${MATEO}`]: { fecha: '2027-05-09', archivo: 'ficha6.jpg', nota: 17, retro: 'Buen procedimiento. Revisa el vuelto en el problema 5.' },
      [`t11|${SOFIA}`]: { fecha: '2027-05-13', archivo: 'podcast.mp3' },
    },
    pagos: {},
    anulados: {},
    becas: [],
    acuerdos: [],
    depositos: [],
    notasCredito: [],
    devoluciones: [],
    cajas: [],
    cobros: [],
    gestiones: [],
    recordatorios: {},
    comunicados: [
      { id: 'c1', de: '99300002', cargo: 'Dirección', para: { tipo: 'seccion', id: 'central-P4-A' }, tipo: 'autorizacion', titulo: 'Permiso: museo de sitio', cuerpo: 'El viernes 28 de mayo visitaremos un museo de sitio, de 8:30 a. m. a 12:30 p. m. El traslado lo hace una empresa contratada por el colegio. Acompañan Carlos Mendoza y Lucía Paredes. No tiene costo adicional. Sin su permiso firmado, su hijo se queda en el colegio con actividades.', fecha: '2027-05-17', hora: '7:12 a. m.', limite: '2027-05-26', visita: 'v1' },
      { id: 'c2', de: '99300002', cargo: 'Dirección', para: { tipo: 'colegio' }, tipo: 'importante', titulo: 'Simulacro de sismo', cuerpo: 'El jueves 20 de mayo a las 10:00 a. m. realizaremos un simulacro de evacuación. Verifique que el contacto de emergencia de su hijo esté al día en la ficha.', fecha: '2027-05-14', hora: '3:20 p. m.' },
      { id: 'c7', de: '99300003', cargo: 'Tópico', para: { tipo: 'alumnos', ids: [...EJEMPLO.alumnos.filter((x) => ['central-P4-A', 'central-P5-A'].includes(x.seccion)).map((x) => x.id)] }, tipo: 'autorizacion', titulo: 'Vacuna contra el VPH', cuerpo: 'El jueves 3 de junio, personal del Centro de Salud San Borja vendrá al colegio. Protege contra el virus del papiloma humano, que puede causar cáncer. Puede doler el brazo o dar un poco de fiebre por un día. Es gratuita. Solo se atiende a quienes tengan el consentimiento firmado. Si su hijo estuvo enfermo o tuvo una reacción antes, escríbale a tópico.', fecha: '2027-05-13', hora: '12:15 p. m.', limite: '2027-06-02' },
      { id: 'c3', de: '99200001', cargo: 'Carlos Mendoza, tutor de 4.° A', para: { tipo: 'seccion', id: 'central-P4-A' }, tipo: 'reunion', titulo: 'Reunión de padres de 4.° A', cuerpo: 'Revisaremos los resultados del I bimestre y el plan del II bimestre.', fecha: '2027-05-13', hora: '11:05 a. m.', evento: { fecha: '2027-05-21', hora: '6:00 p. m.', lugar: 'Aula 207' } },
      { id: 'c6', de: '99300002', cargo: 'Dirección', para: { tipo: 'nivel', id: 'primaria' }, tipo: 'encuesta', titulo: 'Escuela de familias: elige el horario', cuerpo: 'En junio empezamos cuatro talleres sobre cómo acompañar el aprendizaje en casa. Dinos qué horario te sirve más.', fecha: '2027-05-14', hora: '9:30 a. m.', limite: '2027-05-21', opciones: ['Viernes, 6:00 p. m.', 'Sábado, 9:00 a. m.', 'Virtual, jueves 7:30 p. m.'] },
      { id: 'c4', de: '99300001', cargo: 'Secretaría académica', para: { tipo: 'colegio' }, tipo: 'general', titulo: 'Libretas del I bimestre disponibles', cuerpo: 'Las libretas del I bimestre ya se pueden ver en la sección Notas.', fecha: '2027-05-12', hora: '9:00 a. m.' },
      { id: 'c5', de: '99300002', cargo: 'Dirección', para: { tipo: 'docentes' }, tipo: 'general', titulo: 'Registro de notas del II bimestre', cuerpo: 'Las notas se registran por competencia, de 0 a 20 desde 2.° de primaria. Si la nota es menor a 11, incluyan una recomendación para la familia. Los registros se entregan desde el lunes 19 de julio.', fecha: '2027-05-10', hora: '8:10 a. m.' },
    ],
    lecturas: { [`c3|${ROSA.dni}`]: '2027-05-13', [`c4|${ROSA.dni}`]: '2027-05-12' },
    respuestas: {},
    firmas: {},
    visitas: [
      {
        id: 'v2', codigo: 'VE-2027-0004', responsable: '99200004', acompanan: ['99200009'], secciones: ['central-S2-B'], destino: 'Planta de tratamiento de agua', lugar: 'Carretera Central km 9, Ate', objetivo: 'Conocer cómo se potabiliza el agua y relacionarlo con las áreas de Ciencia y Tecnología y Ciencias Sociales.',
        actividades: ['Recorrido por la planta', 'Toma de muestras con el guía', 'Informe en equipos'], fecha: '2027-06-11', vuelve: '2027-06-11', sale: '8:00 a. m.', regresa: '1:00 p. m.', traslado: 'transporte', proveedor: 'Transportes de Prueba S.A.C.', horas: 1, docs: { accesible: 'bus-con-espacio-y-asistente.pdf', ruc: 'ruc-transporte.pdf' }, pedida: '2027-05-14', estado: 'por aprobar',
      },
      {
        id: 'v1', codigo: 'VE-2027-0003', responsable: '99200001', acompanan: ['99200003'], secciones: ['central-P4-A'], destino: 'Museo de sitio', lugar: 'Av. de Prueba 1200, Pueblo Libre', objetivo: 'Reconocer objetos de las primeras culturas y usar sus medidas en problemas de Matemática y Personal Social.',
        actividades: ['Visita guiada', 'Taller de cerámica', 'Refrigerio en el parque'], fecha: '2027-05-28', vuelve: '2027-05-28', sale: '8:30 a. m.', regresa: '12:30 p. m.', traslado: 'transporte', proveedor: 'Transportes de Prueba S.A.C.', horas: 1, docs: { accesible: 'bus-con-espacio-y-asistente.pdf', ruc: 'ruc-transporte.pdf', mtc: 'autorizacion-mtc.pdf' }, pedida: '2027-05-07', estado: 'aprobada', aprobada: { fecha: '2027-05-14', por: 'Patricia Salazar' }, comunicado: 'c1',
      },
    ],
    hilos: [
      { id: 'h1', alumno: de('central-P4-A', 3).id, familia: de('central-P4-A', 3).apoderado, docente: '99200001', asunto: 'Fracciones homogéneas', mensajes: [{ de: de('central-P4-A', 3).apoderado, texto: 'Buenos días, profesor. No entendimos el ejercicio 12: ¿el dibujo es de una sola fracción o de las dos?', fecha: '2027-05-17', hora: '7:40 a. m.' }] },
      { id: 'h2', alumno: MATEO, familia: ROSA.dni, docente: '99200003', asunto: 'Consulta general', mensajes: [{ de: ROSA.dni, texto: 'Profesora, ¿la leyenda puede ser sobre Ayacucho, de donde es su abuelita?', fecha: '2027-05-13', hora: '5:10 p. m.' }, { de: '99200003', texto: 'Claro que sí, señora Rosa. Sería muy bonito que la cuente ella.', fecha: '2027-05-14', hora: '8:05 a. m.' }] },
    ],
    imagen: {},
    verPuesto: {},
    saltos: [],
    avisos: [],
    tramites: [
      { codigo: 'TR-2027-0412', tipo: 'constancia-matricula', alumno: MATEO, solicita: ROSA.dni, motivo: 'Trámite en EsSalud', fecha: '2027-05-12', limite: '2027-05-13', estado: 'listo', pasos: [{ fecha: '2027-05-12', hora: '9:10 a. m.', quien: 'Rosa Quispe', texto: 'Pidió el documento' }, { fecha: '2027-05-12', hora: '11:30 a. m.', quien: 'Nelly Cáceres', texto: 'Lo preparó y lo envió a dirección' }, { fecha: '2027-05-13', hora: '8:40 a. m.', quien: 'Patricia Salazar', texto: 'Firmó el documento' }] },
      { codigo: 'TR-2027-0413', tipo: 'constancia-estudios', alumno: de('central-S3-A', 4).id, solicita: de('central-S3-A', 4).apoderado, motivo: 'Renovación de beca municipal', fecha: '2027-05-14', limite: '2027-05-18', estado: 'recibido' },
      { codigo: 'TR-2027-0414', tipo: 'certificado', alumno: de('norte-P6-B', 7).id, solicita: de('norte-P6-B', 7).apoderado, motivo: 'Concurso escolar', datos: { nivel: 'primaria' }, fecha: '2027-05-13', limite: '2027-05-20', estado: 'por firmar', costo: 20, pago: { fecha: '2027-05-13', medio: 'Yape', boleta: 'B001-008990' }, pasos: [{ fecha: '2027-05-14', hora: '10:05 a. m.', quien: 'Nelly Cáceres', texto: 'Lo preparó y lo envió a dirección' }] },
    ],
    emitidos: [{ codigo: codigoVerificacion('TR-2027-0412'), tramite: 'TR-2027-0412', tipo: 'constancia-matricula', alumno: MATEO, nombre: 'Mateo Huamán Quispe', donde: '4.° de primaria A', fecha: '2027-05-13', firma: 'Patricia Salazar' }],
    exoneraciones: [],
    prorrogas: [],
    reclamos: [
      { codigo: 'LR-2027-0015', tipo: 'queja', dni: de('central-P1-A', 2).apoderado, nombre: 'Familia de 1.° de primaria', detalle: 'Esperé más de una hora para ser atendida en secretaría.', pedido: 'Que se respete la hora de las citas.', fecha: '2027-05-11', limite: sumarHabiles('2027-05-11', 15), estado: 'pendiente' },
      { codigo: 'LR-2027-0014', tipo: 'reclamo', dni: de('central-S3-B', 6).apoderado, nombre: 'Familia de 3.° de secundaria', detalle: 'La pensión de abril aparece cobrada dos veces en mi estado de cuenta.', pedido: 'Devolución del cobro duplicado.', monto: '520', fecha: '2027-05-05', limite: sumarHabiles('2027-05-05', 15), estado: 'pendiente' },
    ],
    incidencias: [
      caso('0015', '2027-05-17', '8:20 a. m.', 'Patio', 'reporte', { [de('central-S3-B', 11).id]: 'testigo' }, 'central-S3-B', 'A un compañero le quitan el refrigerio casi todos los días en el recreo.', 'Estudiante', { reporta: de('central-S3-B', 11).id, familia: false }),
      caso('0013', '2027-05-14', '10:20 a. m.', 'Patio, en el recreo', 'conducta', { [de('central-S1-A', 3).id]: 'responsable', [de('central-S1-A', 9).id]: 'afectado' }, 'central-S1-A', 'Empujones e insultos durante el recreo. No hubo lesiones.', 'Raúl Benites', {
        falta: 'ge', protocolo: 1, estado: 'en seguimiento', siseve: 'SV-2027-118204', medidas: 'Se los separó y se conversó con cada uno.', reunion: { fecha: '2027-05-18', hora: '4:00 p. m.' },
        tareas: { 1: { fecha: '2027-05-14', por: 'Patricia Salazar', nota: 'Supervisión en recreos y cambio de ubicación en el aula' }, 4: { fecha: '2027-05-14', por: 'Patricia Salazar', nota: 'SV-2027-118204' } },
        seguimiento: [{ fecha: '2027-05-14', quien: 'Patricia Salazar', texto: 'Se citó a ambas familias, por separado, para el martes 18.' }],
      }),
      caso('0014', '2027-05-14', '12:10 p. m.', 'Aula', 'conducta', { [de('central-P5-A', 7).id]: 'responsable', [de('central-P5-A', 2).id]: 'afectado' }, 'central-P5-A', 'Compartió en el grupo del salón una foto de un compañero sin pedirle permiso.', 'Lucía Paredes', { falta: 'gh', duda: '2027-05-19', medidas: 'Se le pidió borrar la foto.' }),
      caso('0012', '2027-05-13', '11:30 a. m.', 'Laboratorio', 'conducta', { [de('central-S5-A', 3).id]: 'responsable' }, 'central-S5-A', 'Usó el celular durante la práctica después de dos avisos.', 'Jorge Ríos', { falta: 'gc', medidas: 'Guardó el celular y continuó la clase.', versiones: [{ alumno: de('central-S5-A', 3).id, quien: 'Estudiante, con su mamá', texto: 'Dice que respondía un mensaje de su casa.', fecha: '2027-05-14' }] }),
      caso('0011', '2027-05-07', '9:45 a. m.', 'Losa deportiva', 'accidente', { [de('central-P2-A', 5).id]: 'afectado' }, 'central-P2-A', 'Caída en la losa deportiva. Raspón en la rodilla.', 'Diego Campos', { estado: 'cerrada', cerrada: '2027-05-07', medidas: 'Atención en tópico y aviso a la familia.' }),
      caso('0010', '2027-05-05', '9:10 a. m.', 'Aula 207', 'conducta', { [MATEO]: 'responsable' }, 'central-P4-A', 'Jugaba con tarjetas durante la explicación, después de un aviso.', 'Carlos Mendoza', {
        falta: 'l5', estado: 'cerrada', cerrada: '2027-05-05', medidas: 'Guardó las tarjetas.', versiones: [{ alumno: MATEO, quien: 'Estudiante', texto: 'Ya había terminado el ejercicio.', fecha: '2027-05-05' }],
        decisiones: [{ alumno: MATEO, tipo: 'verbal', detalle: '', fecha: '2027-05-05', por: 'Carlos Mendoza' }], seguimiento: [{ fecha: '2027-05-05', quien: 'Carlos Mendoza', texto: 'Se comprometió a pedir otro ejercicio cuando termine antes.' }],
      }),
      ...([['0008', '2027-04-15', 'ga', 'Rompió una silla del aula al jugar con sus compañeros.', ['2027-04-19', '2027-04-20']], ['0005', '2027-03-18', 'gc', 'Usó el celular durante un examen.', ['2027-03-22']]] as const).map(([c, f, falta, texto, dias]) => caso(c, f, '10:00 a. m.', 'Aula', 'conducta', { [de('central-S5-A', 3).id]: 'responsable' }, 'central-S5-A', texto, 'Jorge Ríos', {
        falta, estado: 'cerrada', cerrada: dias[0], versiones: [{ alumno: de('central-S5-A', 3).id, quien: 'Estudiante, con su mamá', texto: 'Reconoce lo que pasó.', fecha: f }], reunion: { fecha: dias[0], hora: '4:00 p. m.', acuerdos: 'La familia hará seguimiento semanal con tutoría.' },
        decisiones: [{ alumno: de('central-S5-A', 3).id, tipo: 'suspension', detalle: 'Falta grave', fecha: f, por: 'Patricia Salazar', dias: [...dias] }],
      })),
    ],
    meritos: [{ id: 'me1', alumno: SOFIA, fecha: '2027-05-10', texto: 'Ayudó a una compañera nueva a ponerse al día en Matemática.', por: 'Carlos Mendoza' }],
    condicionales: {},
    seguimientos: [
      ...(ausentes[2] ? [{ id: 'sg2', alumno: ausentes[2], tipo: 'llamada' as const, fecha: '2027-05-14', texto: 'La mamá dice que tiene varicela y traerá el certificado.', por: 'Nelly Cáceres' }] : []),
      ...(ausentes[0] ? [{ id: 'sg1', alumno: ausentes[0], tipo: 'llamada' as const, fecha: '2027-05-04', texto: 'No contestan en el celular registrado.', por: 'Nelly Cáceres' }] : []),
    ],
    retornos: {},
    salidas: [],
    siagieAsistencia: {},
    atenciones: [
      { id: 'at3', fecha: '2027-05-14', hora: '11:40 a. m.', alumno: de('central-I4-A', 5).id, motivo: 'Signos de contagio', accion: 'Ampollas en manos y boca, con fiebre. Esperó en tópico, aparte de los demás.', familia: true, temperatura: 38.2, destino: 'recogen', por: 'Rocío Valdivia' },
      { id: 'at4', fecha: '2027-05-12', hora: '10:22 a. m.', alumno: de('central-S2-A', 6).id, motivo: 'Golpe o caída', accion: 'Cayó en la losa y no puede mover la muñeca. Se inmovilizó.', familia: true, destino: 'derivado', por: 'Rocío Valdivia' },
      { id: 'at1', fecha: '2027-05-11', hora: '10:25 a. m.', alumno: VALENTINA, motivo: 'Dificultad para respirar', accion: 'Usó su inhalador y mejoró en diez minutos. Se llamó a la mamá.', familia: true, destino: 'clase', por: 'Rocío Valdivia' },
      { id: 'at2', fecha: '2027-05-07', hora: '9:50 a. m.', alumno: MATEO, motivo: 'Golpe o caída', accion: 'Hielo en la rodilla.', familia: true, destino: 'clase', por: 'Rocío Valdivia' },
    ],
    historias: {
      [VALENTINA]: { fecha: '2027-03-12', por: 'Rocío Valdivia', escuela: 'Tiene asma leve. Inhalador en tópico y otro en su mochila. Evitar polvo y carreras largas con frío.', hogar: 'Traer el inhalador nuevo antes de que venza.', docentes: 'Asma: si le cuesta respirar, siéntala, ayúdala con su inhalador y avisa a tópico.' },
    },
    medicinas: [
      { id: 'md1', alumno: VALENTINA, nombre: 'Salbutamol inhalador', dosis: '2 inhalaciones con aerocámara', hora: '', motivo: 'Crisis de asma', desde: '2027-03-12', hasta: '2027-12-17', receta: 'receta-salbutamol.pdf', caduca: '2028-02-28', unidades: 160, estado: 'activa', pedida: '2027-03-11', firma: 'Rosa Quispe Mamani', revisada: { fecha: '2027-03-12', por: 'Rocío Valdivia' } },
      { id: 'md2', alumno: de('central-P3-A', 4).id, nombre: 'Montelukast 5 mg', dosis: '1 tableta masticable', hora: '10:30 a. m.', motivo: 'Tratamiento para el asma', desde: '2027-05-10', hasta: '2027-05-28', receta: 'receta-montelukast.pdf', caduca: '2028-05-31', unidades: 9, estado: 'activa', pedida: '2027-05-07', firma: 'Su apoderado', revisada: { fecha: '2027-05-10', por: 'Rocío Valdivia' } },
      { id: 'md3', alumno: de('central-S1-A', 6).id, nombre: 'Cefalexina 500 mg', dosis: '1 cápsula', hora: '12:00 p. m.', motivo: 'Infección de la piel', desde: '2027-05-18', hasta: '2027-05-24', receta: 'receta-cefalexina.jpg', caduca: '2028-01-31', unidades: 0, estado: 'por revisar', pedida: '2027-05-17', firma: 'Su apoderado' },
    ],
    dosis: [{ id: 'ds1', medicina: 'md1', alumno: VALENTINA, fecha: '2027-05-11', hora: '10:25 a. m.', dada: true, nota: 'Le costaba respirar después de correr', por: 'Rocío Valdivia' }],
    accidentes: [
      { id: 'ac3', codigo: 'ACC-2027-0003', alumno: de('central-S2-A', 6).id, fecha: '2027-05-12', hora: '10:22 a. m.', lugar: 'Losa deportiva', que: 'Cayó en la losa y no puede mover la muñeca. Se inmovilizó.', grave: true, por: 'Rocío Valdivia', llamadas: [{ fecha: '2027-05-12', hora: '10:25 a. m.', texto: 'Contestó su papá. Va directo al hospital.', por: 'Rocío Valdivia' }], traslado: { medio: 'Vehículo del colegio', lugar: 'Hospital de Prueba, emergencia', acompana: 'Diego Campos', seguro: 'EsSalud', hora: '10:40 a. m.' } },
    ],
    contagios: [
      { id: 'cg1', alumno: de('central-I4-A', 5).id, seccion: 'central-I4-A', enfermedad: 'Manos, pies y boca', fecha: '2027-05-14', estado: 'sospecha', por: 'Rocío Valdivia' },
    ],
    campanas: [{ id: 'cm1', titulo: 'Vacuna contra el VPH', que: 'Protege contra el virus del papiloma humano, que puede causar cáncer. Puede doler el brazo o dar un poco de fiebre por un día.', fecha: '2027-06-03', centro: 'Centro de Salud San Borja', secciones: ['central-P4-A', 'central-P5-A'], comunicado: 'c7', resultados: {} }],
    botiquin: { 'central|gasa': { cantidad: 4, vence: '2028-04-30' }, 'central|yodo': { cantidad: 1, vence: '2027-05-31' }, 'norte|suero': { cantidad: 2, vence: '2027-04-30' } },
    botiquinRevisado: { central: { fecha: '2027-04-12', por: 'Rocío Valdivia' }, norte: { fecha: '2027-04-12', por: 'Rocío Valdivia' }, sur: { fecha: '2027-05-05', por: 'Rocío Valdivia' } },
    recojos: {},
    restricciones: [{ id: 'rs1', alumno: de('central-P1-A', 3).id, nombre: 'Hernán Prueba Soto', dni: '98900099', documento: 'medida-de-proteccion.pdf', fecha: '2027-03-15', estado: 'vigente', validada: { fecha: '2027-03-15', por: 'Patricia Salazar' }, intentos: [] }],
    retiros: [{ id: 'rt1', alumno: de('central-S3-A', 7).id, fecha: '2027-05-17', hora: '11:00 a. m.', motivo: 'Cita médica en EsSalud', origen: 'familia', quien: de('central-S3-A', 7).apoderado, estado: 'pedido' }],
    salieron: {},
    esperas: {},
    puertas: {},
    moviles: [
      movil({ id: 'mv1', placa: 'BXR-482', conductor: 'Wilfredo Ramos', dni: '98900071', auxiliar: 'Gladys Torres', auxiliarDni: '98900073', celular: '900000774', ruta: 'Surquillo – San Borja', asientos: 14, anio: 2016,
        paraderos: [['Av. Aviación, cuadra 41', '6:52', '14:58'], ['Parque Reducto', '7:01', '14:49'], ['Av. Las Begonias, cuadra 3', '7:09', '14:41'], ['Av. San Luis, cuadra 25', '7:18', '14:32']], alumnos: [2, 5, 9].map((n) => de('central-P2-A', n).id).concat([4, 8].map((n) => de('central-P3-B', n).id)), ida: { [MATEO]: 'p3' }, vence: { autorizacion: '2027-12-31', credencial: '2028-03-31', soat: '2027-09-15', revision: '2027-08-20' } }),
      movil({ id: 'mv2', placa: 'CKP-117', conductor: 'Edith Salas', dni: '98900072', auxiliar: 'Pedro Luna', celular: '900000775', ruta: 'La Victoria – San Luis', asientos: 10, anio: 2019,
        paraderos: [['Av. México, cuadra 12', '6:58', '14:50'], ['Av. Canadá, cuadra 20', '7:10', '14:38']], alumnos: [1, 7].map((n) => de('central-P5-A', n).id).concat([3].map((n) => de('central-P6-A', n).id)), vence: { autorizacion: '2027-12-31', credencial: '2027-11-30', soat: '2027-05-10', revision: '2027-07-31' } }),
    ],
    autorizados: {
      [ROSA.dni]: [
        { id: 'a2', nombre: 'Julio Huamán Torres', parentesco: 'Padre', dni: '98100002', celular: '900000002', estado: 'validado' },
        { id: 'a3', nombre: 'Carmen Mamani Ccori', parentesco: 'Abuela', dni: '98100003', celular: '900000003', estado: 'validado' },
      ],
    },
    salud: {},
    observaciones: [
      { id: 'ob3', docente: '99200001', observa: '99300002', seccion: 'central-P4-A', area: 'Matemática', fecha: '2027-05-17', hora: 3, inicio: '10:35', fin: '12:05', estado: 'programada', avisada: '2027-05-12', foco: 'retro', notas: [], compromisos: [] },
      {
        id: 'ob2', docente: '99200002', observa: '99300002', seccion: 'central-I5-A', area: 'Juego libre en sectores', fecha: '2027-05-13', hora: 1, inicio: '8:30', fin: '9:30', estado: 'valorada', avisada: '2027-05-10', sesion: 'plan-juego-libre.pdf',
        notas: [
          { id: 'n21', hora: '8:36 a. m.', texto: 'Pregunta a los niños a qué sector quieren ir y qué harán. Todos eligen; 20 de 21 empiezan a jugar.', rubricas: ['involucra', 'respeto'] },
          { id: 'n22', hora: '8:49 a. m.', texto: 'En construcción pregunta: «¿Qué pasaría si ponemos el bloque grande arriba?». Dos niños prueban y se cae la torre.', rubricas: ['razona'] },
          { id: 'n23', hora: '9:02 a. m.', texto: 'Recorre los cinco sectores. A una niña le dice «qué bonito» y sigue.', rubricas: ['retro'] },
          { id: 'n24', hora: '9:14 a. m.', texto: 'Dos niños pelean por un carrito. Se agacha, les recuerda el acuerdo de turnos y ellos deciden quién va primero.', rubricas: ['regula', 'respeto'] },
        ],
        minutos: 60, presentes: 21, involucrados: 20, valorada: '2027-05-14',
        niveles: { involucra: 4, razona: 3, retro: 2, respeto: 4, regula: 4 }, planifica: { anual: 3, unidad: 3, secuencia: 3, activa: 4, recursos: 3 }, compromisos: [],
      },
      {
        id: 'ob1', docente: '99200001', observa: '99300002', seccion: 'central-P4-A', area: 'Matemática', fecha: '2027-04-12', hora: 3, inicio: '10:35', fin: '12:05', estado: 'cerrada', avisada: '2027-04-07', sesion: 'sesion-12-abril.pdf',
        notas: [
          { id: 'n11', hora: '10:41 a. m.', texto: 'Presenta un problema de la bodega. 22 de 26 leen y comentan en parejas.', rubricas: ['involucra'] },
          { id: 'n12', hora: '10:55 a. m.', texto: 'Pregunta «¿por qué se multiplica aquí?». Responde un estudiante y pasa al ejercicio siguiente.', rubricas: ['razona'] },
          { id: 'n13', hora: '11:10 a. m.', texto: 'Recorre las mesas y dice «bien» o «revisa el cálculo». En tres casos da el resultado.', rubricas: ['retro'] },
          { id: 'n14', hora: '11:32 a. m.', texto: 'Pide opinión sobre cómo repartir los grupos y cambia su idea por la de los estudiantes.', rubricas: ['respeto'] },
          { id: 'n15', hora: '11:48 a. m.', texto: 'Recuerda la norma de turnos antes de la puesta en común. Hay dos interrupciones cortas.', rubricas: ['regula'] },
        ],
        minutos: 90, presentes: 26, involucrados: 22, valorada: '2027-04-12',
        niveles: { involucra: 3, razona: 2, retro: 2, respeto: 4, regula: 3 }, planifica: { anual: 3, unidad: 3, secuencia: 2, activa: 3, recursos: 3 },
        auto: { niveles: { involucra: 3, razona: 3, retro: 3, respeto: 4, regula: 3 }, texto: 'Participaron bastante. Me faltó tiempo para revisar los cuadernos de todos.' },
        conversa: { fecha: '2027-04-13', minutos: 50, fortaleza: 'Pidió la opinión de la sección y la usó para organizar los grupos.', mejora: 'retro' },
        compromisos: [
          { id: 'cp1', rubrica: 'retro', texto: 'Responder a los errores con una pregunta y no con el resultado, en todas las sesiones de fracciones', plazo: '2027-05-14', evidencia: { texto: 'Preparé una lista de preguntas para los errores más comunes. En la última práctica, 19 de 27 corrigieron solos.', archivo: 'lista-de-preguntas.pdf', fecha: '2027-05-13' } },
          { id: 'cp2', rubrica: 'razona', texto: 'Comparar dos soluciones distintas en la pizarra una vez por semana', plazo: '2027-05-28' },
        ],
        firma: { fecha: '2027-04-13', comentario: 'De acuerdo. Me sirvió ver los ejemplos de mi propia clase.' },
      },
    ],
    metas: {},
    mejoras: [
      { id: 'me2', indicador: 'inicio', que: 'Dar refuerzo de Matemática a 2.° de secundaria, martes y jueves después de clases', quien: '99200001', hasta: '2027-06-18', creada: '2027-05-12' },
      { id: 'me1', indicador: 'ausentismo', que: 'Llamar a la familia cuando un alumno falta tres días seguidos', quien: '99300001', hasta: '2027-04-30', creada: '2027-03-15', hecha: { fecha: '2027-04-30', nota: 'Secretaría llama desde el tercer día y anota cada llamada en Ausencias.' } },
    ],
    reportes: [],
    motivosRetiro: {},
    censos: {},
    colegiados: [],
    licencias: [
      { id: 'lc4', dni: '99200009', tipo: 'medico', desde: '2027-05-17', hasta: '2027-05-18', motivo: 'Fiebre alta desde anoche', pedida: '2027-05-17', estado: 'pedida' },
      { id: 'lc1', dni: '99200005', tipo: 'cita', desde: '2027-05-20', hasta: '2027-05-20', horas: [0, 2], motivo: 'Cita en EsSalud', pedida: '2027-05-14', estado: 'pedida' },
      { id: 'lc2', dni: '99200004', tipo: 'capacitacion', desde: '2027-05-21', hasta: '2027-05-21', horas: [0, 3], motivo: 'Taller de laboratorio que organiza la UGEL', pedida: '2027-05-13', estado: 'pedida' },
      { id: 'lc3', dni: '99200001', tipo: 'personal', desde: '2027-05-10', hasta: '2027-05-10', horas: [5, 6], motivo: 'Trámite personal', pedida: '2027-05-06', estado: 'aprobada' },
    ],
    coberturas: {},
    actividades: {},
    suplencias: [],
    legajos: { '99200001': { titulo: 'registrado' }, '99200002': { titulo: 'registrado' }, '99200006': { titulo: 'en trámite' }, '99200007': { antecedentes: '', porRevisar: [{ que: 'antecedentes', archivo: 'certificado-unico-laboral.pdf', fecha: '2027-05-14' }] }, '99300005': { regiep: '' } },
    regularizaciones: [],
    partes: { '2027-03': { fecha: '2027-04-05', por: 'Nelly Cáceres' }, '2027-04': { fecha: '2027-05-05', por: 'Nelly Cáceres' } },
    marcaciones: { '99200001|2027-05-14': { entrada: '7:24 a. m.' } },
    reservas: [
      { id: 'rv1', ambiente: 'lab', fecha: '2027-05-18', bloque: '8:00', dni: '99200004', quien: 'Jorge Ríos' },
      { id: 'rv2', ambiente: 'lab', fecha: '2027-05-18', bloque: '10:35', dni: '99200004', quien: 'Jorge Ríos' },
      { id: 'rv3', ambiente: 'comp', fecha: '2027-05-18', bloque: '9:30', dni: '99200005', quien: 'Andrea Flores' },
      { id: 'rv4', ambiente: 'aud', fecha: '2027-05-20', bloque: '9:30', dni: '99300002', quien: 'Dirección' },
    ],
    prestamos: [
      { id: 'pr1', libro: 'l1', alumno: SOFIA, desde: '2027-05-14', vence: '2027-05-21', estado: 'prestado' },
      { id: 'pr2', libro: 'l2', alumno: MATEO, desde: '2027-04-29', vence: '2027-05-06', estado: 'devuelto', como: 'bien', cierra: '2027-05-06' },
      { id: 'pr3', libro: 'l14', alumno: VALENTINA, desde: '2027-04-23', vence: '2027-04-30', estado: 'devuelto', como: 'bien', cierra: '2027-04-29', gusto: 5, opinion: 'Le gustó adivinar qué animal subía después.' },
    ],
    colaLibros: [],
    librosNuevos: [],
    ejemplares: {},
    retirados: {},
    porReparar: { 'central|l5': [9] },
    recomendados: [{ id: 'rl1', seccion: 'central-P4-A', libro: 'l10', motivo: 'Cuenta un viaje por los Andes, como el que vemos en Personal Social.', por: '99200001', fecha: '2027-05-13' }],
    devueltos: {},
    textosPrestados: { [`${MATEO}|P4-MAT`]: { codigo: 'CP4MAT-021', condicion: 'B', fecha: '2027-03-10', por: '99300001', visto: '2027-03-10' } },
    pedidosTexto: [],
    banco: {},
    donados: {},
    devolucionTextos: {},
    restaurados: {},
    bajaTextos: {},
    siagieTextos: {},
    textosUgel: {},
    bienes: { 'CEN-IMP-001': { estado: 'malo' } },
    bienesNuevos: [],
    averias: [
      { id: 'av1', bien: 'CEN-LAP-007', que: 'El teclado no responde', por: '99200005', fecha: '2027-05-12', estado: 'en reparación', tecnico: 'Soporte de Prueba S.A.C.', hasta: '2027-05-21' },
      { id: 'av2', bien: 'CEN-IMP-001', que: 'Atasca el papel y mancha las hojas', por: '99300001', fecha: '2027-05-05', estado: 'sin arreglo', nota: 'El técnico dice que ya no hay repuestos', cierra: '2027-05-11' },
    ],
    bajas: [{ id: 'bj1', bien: 'CEN-IMP-001', causal: 'raee', sustento: 'Ya no imprime y no hay repuestos para ese modelo.', informe: 'informe-tecnico.pdf', por: '99300001', fecha: '2027-05-14', estado: 'pedida' }],
    inventarios: [],
    saldos: { [MATEO]: 37.5, [SOFIA]: 22, [VALENTINA]: 12.5 },
    limites: { [MATEO]: 15 },
    bloqueos: {},
    menus: {},
    almuerzos: { [`2027-05-18|${MATEO}`]: { plato: 'menu', por: ROSA.dni }, [`2027-05-17|${SOFIA}`]: { plato: 'otra', por: ROSA.dni } },
    productos: PRODUCTOS_BASE,
    concesion: { empresa: 'Sabores de Prueba E.I.R.L.', contrato: '2027-12-31', sanidad: '2027-09-30', manipulacion: '2028-02-28', fumigacion: '2027-06-10' },
    supervisiones: [],
    quejasComida: [],
    caes: [
      { anio: 2027, nivel: 'inicial', acta: '2027-03-15', miembros: [{ cargo: 'Presidenta', nombre: 'Patricia Salazar' }, { cargo: 'Secretaria', nombre: 'Milagros Soto' }, { cargo: 'Vocal administrativa', nombre: 'Elsa Cruz' }, { cargo: 'Vocal, familias', nombre: 'Julia Prueba Ramos' }] },
      { anio: 2027, nivel: 'primaria', acta: '2027-03-15', miembros: [{ cargo: 'Presidenta', nombre: 'Patricia Salazar' }, { cargo: 'Secretaria', nombre: 'Lucía Paredes' }, { cargo: 'Vocal administrativa', nombre: 'Lidia Arce' }, { cargo: 'Vocal, familias', nombre: 'Rosa Quispe' }] },
    ],
    entregasPae: {},
    consumoPae: {},
    viajes: {},
    noVan: {},
    pedidosMovil: [],
    ordenTemas: {},
    sesiones: {},
    temasPedidos: {},
    conversaciones: [
      { id: 'cv1', alumno: de('central-P4-A', 14).id, con: '99200001', pide: 'tutor', motivo: 'amigos', estado: 'hecha', creada: '2027-05-04', fecha: '2027-05-05', hora: '10:45 a. m.', lugar: 'Patio o corredor', acuerdos: 'Invitará a dos compañeros a su juego del recreo y me contará cómo le fue.', reserva: 'En el recreo se sienta sin compañía junto al kiosko desde fines de abril.', vuelve: '2027-05-17' },
      { id: 'cv2', alumno: MATEO, con: '99200001', pide: 'tutor', motivo: 'metas', estado: 'hecha', creada: '2027-04-19', fecha: '2027-04-21', hora: '1:00 p. m.', lugar: 'Biblioteca', acuerdos: 'Leerá diez minutos cada noche y marcará su avance en la agenda.', reserva: 'Se cansa pronto con los textos largos. Conviene mirar cómo lee en clase.' },
    ],
    casosPsico: [
      { id: 'ps7', codigo: 'PSI-2027-0007', alumno: de('central-S3-A', 10).id, abre: '2027-05-14', de: de('central-S3-A', 10).id, pide: 'estudiante', motivo: 'animo', observado: '', citas: [] },
      { id: 'ps6', codigo: 'PSI-2027-0006', alumno: de('central-P6-B', 12).id, abre: HOY_INICIAL, de: tutor('central-P6-B'), pide: 'tutor', motivo: 'amigos', observado: 'Desde hace tres semanas no quiere hacer trabajos en grupo y dos veces salió del salón llorando.', intento: 'Conversamos el 6 y el 12 de mayo y cambié los grupos.', citas: [] },
      {
        id: 'ps5', codigo: 'PSI-2027-0005', alumno: de('central-S1-A', 6).id, abre: '2027-04-26', de: tutor('central-S1-A'), pide: 'tutor', motivo: 'animo', observado: 'Dejó de participar desde la segunda semana de abril y en el recreo se queda en el aula.', intento: 'Conversación el 21 de abril y llamada a su casa.',
        permiso: { si: true, fecha: '2027-04-27', por: apo('central-S1-A', 6) },
        citas: [{ id: 'ct1', fecha: '2027-04-30', hora: '10:00 a. m.', estado: 'hecha', nota: 'Primera entrevista. Se siente fuera del grupo desde el cambio de sección. Acordamos dos actividades.' }, { id: 'ct2', fecha: '2027-05-10', hora: '10:00 a. m.', estado: 'hecha', nota: 'Cumplió una de las dos actividades y volvió al taller de música.' }, { id: 'ct3', fecha: '2027-05-18', hora: '11:00 a. m.', estado: 'acordada' }],
        aula: { texto: 'Darle un papel claro en los trabajos de grupo y saludarle por su nombre al entrar.', fecha: '2027-05-10' }, casa: { texto: 'Conversar cada noche cinco minutos sobre algo bueno del día, sin pantallas.', fecha: '2027-05-10' },
      },
      {
        id: 'ps4', codigo: 'PSI-2027-0004', alumno: de('central-S4-B', 8).id, abre: '2027-04-05', de: tutor('central-S4-B'), pide: 'tutor', motivo: 'animo', observado: 'Se duerme en clase casi todos los días y bajó de peso desde marzo, según su mamá.', intento: 'Reunión con la familia el 2 de abril.',
        permiso: { si: true, fecha: '2027-04-06', por: apo('central-S4-B', 8) }, citas: [{ id: 'ct4', fecha: '2027-04-08', hora: '9:00 a. m.', estado: 'hecha', nota: 'Entrevista con estudiante y su mamá. Necesita evaluación de salud.' }],
        aula: { texto: 'Permitirle salir a tomar aire. No exponerle si se queda dormido.', fecha: '2027-04-08' }, salud: { centro: 'Centro de Salud Mental Comunitario de Prueba, San Borja', motivo: 'Evaluar sueño y alimentación, y orientar a su familia.', fecha: '2027-04-08', fue: '2027-04-16', avances: [{ fecha: '2027-04-16', texto: 'Tiene citas cada quince días. Asiste con su mamá.', por: 'Teresa Valdez' }] },
      },
      { id: 'ps3', codigo: 'PSI-2027-0003', alumno: de('central-P5-B', 9).id, abre: '2027-03-22', de: tutor('central-P5-B'), pide: 'tutor', motivo: 'casa', observado: 'Llegó varias veces sin tarea y dijo que extraña a su papá, que viajó por trabajo.', intento: 'Conversación y nota en la agenda.', permiso: { si: true, fecha: '2027-03-23', por: apo('central-P5-B', 9) }, citas: [{ id: 'ct5', fecha: '2027-03-26', hora: '9:30 a. m.', estado: 'hecha', nota: 'Se adapta bien. Llaman al papá tres veces por semana.' }], cierra: { fecha: '2027-04-23', motivo: 'Retomó sus tareas y su ánimo habitual.' } },
    ],
    pedagogicos: [],
    planes: [],
    saei: {
      resolucion: 'RD-2027-0011', fecha: '2027-03-10', ugel: '2027-03-12', miembros: [{ dni: '99300006', funcion: 'Profesional de apoyo' }, { dni: '99300005', funcion: 'Auxiliar de educación' }],
      actividades: [{ id: 'as3', tipo: 'docentes', tema: 'Cómo dar instrucciones por pasos', fecha: '2027-04-22', por: 'Teresa Valdez' }, { id: 'as2', tipo: 'direccion', tema: 'Barreras del local: gradas y ruido', fecha: '2027-04-08', por: 'Teresa Valdez' }, { id: 'as1', tipo: 'sensibiliza', tema: 'Todos aprendemos distinto, con familias', fecha: '2027-03-19', por: 'Teresa Valdez' }],
    },
    movimientos: [
      { id: 'k1', alumno: MATEO, detalle: 'Almuerzo del día', fecha: '2027-05-14', hora: '1:05 p. m.', monto: -9 },
      { id: 'k2', alumno: MATEO, detalle: 'Recarga con Yape', fecha: '2027-05-13', hora: '8:40 p. m.', monto: 50 },
      { id: 'k3', alumno: SOFIA, detalle: 'Almuerzo del día', fecha: '2027-05-14', hora: '1:10 p. m.', monto: -9 },
    ],
  }
  // Una rectificación del I bimestre espera la decisión de dirección
  const al = de('central-P4-B', 5)
  const nota = notaDe(d, al, 0, 'Matemática', 1)!.v as number
  d.rectificaciones = [{ id: 'rc1', alumno: al.id, per: 0, area: 'Matemática', comp: 1, de: nota, a: Math.min(20, nota + 2), motivo: 'Faltó sumar la práctica calificada del 28 de abril, que rindió después por salud.', sustento: 'practica-28-abril.pdf', pide: '99200001', fecha: '2027-05-14', estado: 'pendiente' }]
  return conPagos(d)
}

/** Casos de pagos y cobranza para que cada pantalla tenga algo que atender. */
function conPagos(d: Datos): Datos {
  const deben = cobranza(d, alumnosDelAnio(d)).morosos.filter((x) => x.a.apoderado !== ROSA.dni)
  const con = (ids: string) => deben.filter((x) => vencidas(d, x.a).map((c) => c.id).join() === ids)
  const [dos, uno] = [con('p03,p04'), con('p04')]
  const [a1, a2] = dos
  const [d1, d2] = uno
  const total = (x: Moroso) => Math.round((x.monto + x.interes) * 100) / 100
  const conceptos = (x: Moroso) => vencidas(d, x.a).map((c) => c.concepto)
  const acuerdo = (id: string, x: Moroso, vence: string[], extra: Partial<Acuerdo>): Acuerdo => {
    const parte = Math.floor((total(x) / vence.length) * 100) / 100
    return {
      id, alumno: x.a.id, cuotas: ['p03', 'p04'], conceptos: conceptos(x), capital: x.monto, interes: x.interes, motivo: '', pide: x.a.apoderado, fecha: '2027-05-14', estado: 'pendiente',
      partes: vence.map((v, i) => ({ vence: v, monto: i < vence.length - 1 ? parte : Math.round((total(x) - parte * (vence.length - 1)) * 100) / 100 })), ...extra,
    }
  }
  const beca = (id: string, a: Alumno, extra: Partial<Beca>): Beca => ({ id, alumno: a.id, tipo: 'economica', pct: 50, desde: '2027-05-01', estado: 'pendiente', motivo: '', sustento: '', pide: a.apoderado, fecha: '2027-05-13', limite: sumarHabiles('2027-05-13', 10), ...extra })
  const acuerdos = [
    acuerdo('ACU-2027-0003', a2, ['2027-05-24', '2027-06-24'], { motivo: 'Me redujeron las horas de trabajo en abril.' }),
    acuerdo('ACU-2027-0002', a1, ['2027-05-10', '2027-06-10', '2027-07-12'], { estado: 'aprobado', fecha: '2027-05-04', resuelto: '2027-05-05', motivo: 'Tuve un gasto de salud en marzo.' }),
  ]
  const dobl = de('central-S3-B', 6)
  const [c1, c2] = alumnosDelAnio(d).filter((a) => a.apoderado !== ROSA.dni && cuotas(d, a).find((c) => c.id === 'p05')?.estado === 'pendiente' && !vencidas(d, a).length)
  const cobro = (n: number, a: Alumno, hora: string, medio: string): Cobro => ({ id: `cb${n}`, fecha: HOY_INICIAL, hora, quien: nombreCorto(a), alumno: a.id, cuota: 'p05', detalle: 'Pensión de mayo', medio, comprobante: `B001-00${8998 + n}`, monto: d.config.pension[gradoDe(d, a).nivel], caja: 'cj2' })
  const cobros = [cobro(2, c2, '8:40 a. m.', 'Yape'), cobro(1, c1, '8:15 a. m.', 'Efectivo')]
  return {
    ...d, acuerdos, cobros,
    pagos: {
      [`${a1.a.id}|ACU-2027-0002-1`]: { fecha: '2027-05-10', medio: 'Yape', boleta: 'B001-008997', monto: acuerdos[1].partes[0].monto },
      ...Object.fromEntries(cobros.map((c) => [`${c.alumno}|p05`, { fecha: c.fecha, medio: c.medio, boleta: c.comprobante, monto: c.monto }])),
    },
    becas: [
      beca('BEC-2027-0004', de('central-S4-A', 6), { tipo: 'orfandad', pct: 100, desde: '2027-04-18', jurada: true, sustento: 'acta-de-defuncion.pdf', motivo: 'Falleció el padre, que pagaba los estudios.' }),
      beca('BEC-2027-0003', de('norte-P4-A', 3), { fecha: '2027-05-12', sustento: 'carta-de-cese.pdf', motivo: 'La mamá perdió su trabajo en abril.' }),
      beca('BEC-2027-0001', de('central-P3-A', 4), { estado: 'aprobada', desde: '2027-03-01', hasta: '2027-12-31', fecha: '2027-02-10', resuelta: '2027-02-18', resolucion: 'RD-2027-018', sustento: 'informe-social.pdf', motivo: 'Situación económica evaluada por el colegio.' }),
    ],
    depositos: [
      { id: 'dp1', alumno: d1.a.id, cuotas: ['p04'], conceptos: conceptos(d1), monto: d1.monto, banco: 'BCP', op: '004512887', fecha: '2027-05-14', archivo: 'voucher-bcp.jpg', enviado: '2027-05-14', estado: 'por confirmar' },
      { id: 'dp2', alumno: d2.a.id, cuotas: ['p04'], conceptos: conceptos(d2), monto: d2.monto, banco: 'Interbank', op: '881204', fecha: '2027-05-13', archivo: 'captura.jpg', enviado: '2027-05-15', estado: 'por confirmar', noFigura: true },
    ],
    notasCredito: [{ numero: 'BC01-000031', boleta: 'B001-007742', alumno: dobl.id, concepto: 'Pensión de abril', monto: 520, motivo: 'Se cobró dos veces', fecha: '2027-05-12', por: 'Nelly Cáceres' }],
    devoluciones: [{ id: 'DEV-2027-0007', alumno: dobl.id, para: dobl.apoderado, concepto: 'Devolución por pago anulado', filas: [['Pensión de abril, B001-007742', 520]], monto: 520, fecha: '2027-05-12', limite: '2027-05-19', estado: 'por pagar' }],
    cajas: [
      { id: 'cj2', fecha: HOY_INICIAL, por: 'Nelly Cáceres', abre: '7:45 a. m.', inicial: 200 },
      { id: 'cj1', fecha: '2027-05-14', por: 'Nelly Cáceres', abre: '7:50 a. m.', inicial: 200, cierra: '4:35 p. m.', esperado: 1640, contado: 1640 },
    ],
    gestiones: deben.filter((x) => x.dias > 40 && ![a1, a2, d1, d2].includes(x)).slice(0, 6).flatMap((x, i): GestionCobro[] => [
      ...(i % 2 ? [] : [{ id: `ge${i}b`, alumno: x.a.id, tipo: 'llamada' as const, fecha: '2027-05-11', texto: 'Pagará a fin de mes, cuando cobre.', por: 'Nelly Cáceres' }]),
      { id: `ge${i}a`, alumno: x.a.id, tipo: 'recordatorio', fecha: '2027-05-05', texto: 'Por la app', por: 'Nelly Cáceres' },
    ]),
  }
}
