// Situación inicial de la prueba: lunes 17 de mayo de 2027, segunda semana del II bimestre.
import { sumarHabiles } from './base.ts'
import { CONFIG_BASE } from './catalogo.ts'
import { EJEMPLO, MATEO, ROSA, SOFIA, VALENTINA } from './poblacion.ts'
import { documentosPara, notaDe } from './reglas.ts'
import type { Apoderado, Datos, GradoId, Postulacion, Tarea } from './tipos.ts'

/** Un alumno de ejemplo de esa sección. */
const de = (seccion: string, k: number) => EJEMPLO.alumnos.filter((a) => a.seccion === seccion)[k]

export const HOY_INICIAL = '2027-05-17'
export const VERSION = 8

const t = (id: string, seccion: string, area: string, docente: string, titulo: string, detalle: string, creada: string, vence: string): Tarea =>
  ({ id, seccion: `central-${seccion}`, area, docente, titulo, detalle, creada: `2027-05-${creada}`, vence: `2027-05-${vence}` })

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

export function datosIniciales(): Datos {
  const d: Datos = {
    version: VERSION,
    hoy: HOY_INICIAL,
    config: structuredClone(CONFIG_BASE),
    corr: { adm: 7, mat: 1700, bol: 9001, tra: 415, rec: 16, rat: 1 },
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
    asistencia: {},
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
      retiene: false, reglamento: '', servicios: 'Tutoría, tópico y biblioteca', resolucion: 'R.D. N.° 0000-0000 (ejemplo)', promotor: 'Promotora Amanecer S.A.C. (ejemplo)', matricula: '2028-01-10',
    },
    tareas: [
      t('t1', 'P4-A', 'Matemática', '99200001', 'Fracciones homogéneas', 'Resolver los ejercicios 1 al 12 de la página 48 del cuaderno de trabajo y explicar el ejercicio 12 con un dibujo.', '14', '18'),
      t('t2', 'P4-A', 'Comunicación', '99200003', 'Leyenda de mi región', 'Escribir una leyenda corta (una página) sobre la región de un familiar. Puede llevar ilustración.', '13', '20'),
      t('t3', 'P4-A', 'Ciencia y Tecnología', '99200004', 'Germinador de frijol', 'Registrar con fotos el crecimiento del frijol durante 5 días.', '14', '21'),
      t('t4', 'P4-A', 'Inglés', '99200005', 'My family tree', 'Árbol genealógico con 8 miembros y una oración por cada uno.', '10', '14'),
      t('t5', 'P4-A', 'Personal Social', '99200009', 'Línea de tiempo personal', 'Seis momentos importantes de tu vida con fotos o dibujos.', '03', '11'),
      t('t6', 'P4-A', 'Matemática', '99200001', 'Problemas con dinero', 'Ficha 6: compras en el mercado.', '04', '10'),
      t('t7', 'P4-B', 'Matemática', '99200001', 'Fracciones homogéneas', 'Resolver los ejercicios 1 al 12 de la página 48 del cuaderno de trabajo.', '14', '18'),
      t('t8', 'I5-A', 'Comunicación', '99200002', 'Mi cuento favorito', 'Traer el cuento favorito de casa para contarlo en ronda.', '14', '19'),
      t('t9', 'S2-B', 'Matemática', '99200001', 'Ecuaciones lineales', 'Práctica dirigida 4: problemas 1 al 15.', '13', '18'),
      t('t10', 'S2-B', 'Ciencias Sociales', '99200009', 'Ensayo: la civilización Caral', 'Ensayo de 2 páginas con 3 fuentes citadas.', '10', '21'),
      t('t11', 'S2-B', 'Inglés', '99200005', 'Podcast en parejas', 'Grabar 3 minutos sobre hábitos saludables.', '05', '14'),
      t('t12', 'P5-A', 'Matemática', '99200001', 'Múltiplos y divisores', 'Ficha 9 completa.', '12', '19'),
    ],
    entregas: {
      [`t4|${MATEO}`]: { fecha: '2027-05-14', archivo: 'family-tree.jpg' },
      [`t5|${MATEO}`]: { fecha: '2027-05-10', archivo: 'linea-de-tiempo.jpg', nota: 18, retro: 'Muy completa. Cuida la ortografía de las fechas.' },
      [`t6|${MATEO}`]: { fecha: '2027-05-09', archivo: 'ficha6.jpg', nota: 17, retro: 'Buen procedimiento. Revisa el vuelto en el problema 5.' },
      [`t11|${SOFIA}`]: { fecha: '2027-05-13', archivo: 'podcast.mp3' },
    },
    pagos: {},
    recordatorios: {},
    comunicados: [
      { id: 'c1', de: '99200001', cargo: 'Carlos Mendoza, tutor de 4.° A', para: { tipo: 'seccion', id: 'central-P4-A' }, tipo: 'autorizacion', titulo: 'Visita al museo de sitio', cuerpo: 'El viernes 28 de mayo visitaremos un museo de sitio, de 8:30 a. m. a 12:30 p. m. El traslado es en bus contratado por el colegio. Necesitamos su autorización firmada para que su hijo participe.', fecha: '2027-05-17', hora: '7:12 a. m.', limite: '2027-05-26' },
      { id: 'c2', de: '99300002', cargo: 'Dirección', para: { tipo: 'colegio' }, tipo: 'importante', titulo: 'Simulacro de sismo', cuerpo: 'El jueves 20 de mayo a las 10:00 a. m. realizaremos un simulacro de evacuación. Verifique que el contacto de emergencia de su hijo esté al día en la ficha.', fecha: '2027-05-14', hora: '3:20 p. m.' },
      { id: 'c3', de: '99200001', cargo: 'Carlos Mendoza, tutor de 4.° A', para: { tipo: 'seccion', id: 'central-P4-A' }, tipo: 'general', titulo: 'Reunión de padres de 4.° A', cuerpo: 'Viernes 21 de mayo, 6:00 p. m., en el aula 207. Revisaremos los resultados del I bimestre y el plan del II bimestre.', fecha: '2027-05-13', hora: '11:05 a. m.' },
      { id: 'c4', de: '99300001', cargo: 'Secretaría académica', para: { tipo: 'colegio' }, tipo: 'general', titulo: 'Libretas del I bimestre disponibles', cuerpo: 'Las libretas del I bimestre ya se pueden ver en la sección Notas.', fecha: '2027-05-12', hora: '9:00 a. m.' },
      { id: 'c5', de: '99300002', cargo: 'Dirección', para: { tipo: 'docentes' }, tipo: 'general', titulo: 'Registro de notas del II bimestre', cuerpo: 'Las notas se registran por competencia, de 0 a 20 desde 2.° de primaria. Si la nota es menor a 11, incluyan una recomendación para la familia. Los registros se entregan desde el lunes 19 de julio.', fecha: '2027-05-10', hora: '8:10 a. m.' },
    ],
    lecturas: { [`c3|${ROSA.dni}`]: '2027-05-13', [`c4|${ROSA.dni}`]: '2027-05-12' },
    respuestas: {},
    avisos: [],
    tramites: [
      { codigo: 'TR-2027-0412', tipo: 'constancia-matricula', alumno: MATEO, solicita: ROSA.dni, motivo: 'Trámite en EsSalud', fecha: '2027-05-12', limite: '2027-05-13', estado: 'listo' },
      { codigo: 'TR-2027-0413', tipo: 'constancia-estudios', alumno: de('central-S3-A', 4).id, solicita: de('central-S3-A', 4).apoderado, motivo: 'Renovación de beca municipal', fecha: '2027-05-14', limite: '2027-05-18', estado: 'recibido' },
      { codigo: 'TR-2027-0414', tipo: 'certificado', alumno: de('norte-P6-B', 7).id, solicita: de('norte-P6-B', 7).apoderado, motivo: 'Concurso escolar', fecha: '2027-05-13', limite: '2027-05-20', estado: 'en proceso' },
    ],
    reclamos: [
      { codigo: 'LR-2027-0015', tipo: 'queja', dni: de('central-P1-A', 2).apoderado, nombre: 'Familia de 1.° de primaria', detalle: 'Esperé más de una hora para ser atendida en secretaría.', pedido: 'Que se respete la hora de las citas.', fecha: '2027-05-11', limite: sumarHabiles('2027-05-11', 15), estado: 'pendiente' },
      { codigo: 'LR-2027-0014', tipo: 'reclamo', dni: de('central-S3-B', 6).apoderado, nombre: 'Familia de 3.° de secundaria', detalle: 'La pensión de abril aparece cobrada dos veces en mi estado de cuenta.', pedido: 'Devolución del cobro duplicado.', monto: '520', fecha: '2027-05-05', limite: sumarHabiles('2027-05-05', 15), estado: 'pendiente' },
    ],
    incidencias: [
      { id: 'i1', fecha: '2027-05-14', tipo: 'violencia', alumnos: [de('central-S1-A', 3).id, de('central-S1-A', 9).id], seccion: 'central-S1-A', descripcion: 'Empujones e insultos repetidos durante el recreo.', medidas: 'Se separó a los estudiantes y se conversó con cada uno.', registra: 'Raúl Benites', familia: true, estado: 'en seguimiento', siseve: '2027-05-14', seguimiento: [{ fecha: '2027-05-14', quien: 'Patricia Salazar', texto: 'Se citó a ambas familias para el miércoles 19.' }] },
      { id: 'i2', fecha: '2027-05-07', tipo: 'accidente', alumnos: [de('central-P2-A', 5).id], seccion: 'central-P2-A', descripcion: 'Caída en la losa deportiva. Raspón en la rodilla.', medidas: 'Atención en tópico y aviso a la familia.', registra: 'Diego Campos', familia: true, estado: 'cerrada', seguimiento: [] },
    ],
    atenciones: [
      { id: 'at1', fecha: '2027-05-11', hora: '10:25 a. m.', alumno: VALENTINA, motivo: 'Dificultad para respirar', accion: 'Usó su inhalador. Se llamó a la mamá.', familia: true },
      { id: 'at2', fecha: '2027-05-07', hora: '9:50 a. m.', alumno: MATEO, motivo: 'Golpe o caída', accion: 'Hielo en la rodilla. Volvió a clase.', familia: true },
    ],
    autorizados: {
      [ROSA.dni]: [
        { id: 'a2', nombre: 'Julio Huamán Torres', parentesco: 'Padre', dni: '98100002', celular: '900000002', estado: 'validado' },
        { id: 'a3', nombre: 'Carmen Mamani Ccori', parentesco: 'Abuela', dni: '98100003', celular: '900000003', estado: 'validado' },
      ],
    },
    salud: {},
    permisos: [
      { id: 'pm1', dni: '99200005', persona: 'Andrea Flores', cargo: 'Docente de Inglés', tipo: 'Salud', fecha: '2027-05-20', horario: 'Todo el día', detalle: 'Cita médica en EsSalud', estado: 'pendiente' },
      { id: 'pm2', dni: '99200004', persona: 'Jorge Ríos', cargo: 'Docente de Ciencia y Tecnología', tipo: 'Capacitación', fecha: '2027-05-21', horario: '8:00 a 11:00', detalle: 'Taller de la UGEL', estado: 'pendiente' },
      { id: 'pm3', dni: '99200001', persona: 'Carlos Mendoza', cargo: 'Docente de Matemática', tipo: 'Personal', fecha: '2027-05-10', horario: '12:05 a 13:35', detalle: 'Trámite personal', estado: 'aprobado' },
    ],
    marcaciones: {},
    reservas: [
      { id: 'rv1', ambiente: 'lab', fecha: '2027-05-18', bloque: '8:00', dni: '99200004', quien: 'Jorge Ríos' },
      { id: 'rv2', ambiente: 'lab', fecha: '2027-05-18', bloque: '10:35', dni: '99200004', quien: 'Jorge Ríos' },
      { id: 'rv3', ambiente: 'comp', fecha: '2027-05-18', bloque: '9:30', dni: '99200005', quien: 'Andrea Flores' },
      { id: 'rv4', ambiente: 'aud', fecha: '2027-05-20', bloque: '9:30', dni: '99300002', quien: 'Dirección' },
    ],
    prestamos: [{ id: 'pr1', libro: 'l1', alumno: SOFIA, vence: '2027-05-21', estado: 'prestado' }],
    saldos: { [MATEO]: 37.5, [SOFIA]: 22, [VALENTINA]: 12.5 },
    limites: { [MATEO]: true },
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
  return d
}
