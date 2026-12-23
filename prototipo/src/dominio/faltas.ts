// Catálogo de faltas y medidas (Decreto Supremo 021-2026-MINEDU) y protocolos de violencia escolar (RM 383-2025-MINEDU).
import type { Gravedad, TipoMedida } from './tipos.ts'

export interface Falta { id: string; g: Gravedad; t: string; protocolo?: number }
const f = (g: Gravedad, id: string, t: string, protocolo?: number): Falta => ({ g, id, t, protocolo })
/** Las graves y muy graves siguen el orden de los numerales 7.3.1 y 7.3.2. Las leves las fija el reglamento interno. */
export const FALTAS: Falta[] = [
  f('leve', 'l1', 'Tardanza sin justificar'),
  f('leve', 'l2', 'Uniforme o presentación personal'),
  f('leve', 'l3', 'Interrumpir la clase'),
  f('leve', 'l4', 'Salir del aula sin permiso'),
  f('leve', 'l5', 'Comer o jugar durante la clase'),
  f('grave', 'ga', 'Daño a la propiedad escolar'),
  f('grave', 'gb', 'Reincidencia en faltas leves'),
  f('grave', 'gc', 'Uso indebido del celular u otro dispositivo'),
  f('grave', 'gd', 'Tardanza reiterada sin justificar'),
  f('grave', 'ge', 'Agresión física sin lesión o psicológica', 1),
  f('grave', 'gf', 'Posesión de sustancias prohibidas'),
  f('grave', 'gg', 'Justificativo adulterado'),
  f('grave', 'gh', 'Vulnerar la intimidad o dignidad de una persona'),
  f('grave', 'gi', 'Incitar a conductas peligrosas o humillantes'),
  f('grave', 'gj', 'Atentar contra la imagen de la comunidad educativa'),
  f('muy grave', 'ma', 'Actos de odio o apología a la violencia'),
  f('muy grave', 'mb', 'Discriminación'),
  f('muy grave', 'mc', 'Actos de connotación sexual, acoso o violencia sexual', 4),
  f('muy grave', 'md', 'Acoso escolar', 2),
  f('muy grave', 'me', 'Alteración violenta del orden'),
  f('muy grave', 'mf', 'Destrucción intencional de infraestructura'),
  f('muy grave', 'mg', 'Extorsión o cobro de cupos'),
  f('muy grave', 'mh', 'Falsa denuncia o difamación'),
  f('muy grave', 'mi', 'Falsificación de documentos oficiales'),
  f('muy grave', 'mj', 'Difundir datos personales'),
  f('muy grave', 'mk', 'Fraude en evaluaciones'),
  f('muy grave', 'ml', 'Captación para actividades delictivas o apuestas'),
  f('muy grave', 'mm', 'Comercializar sustancias prohibidas'),
  f('muy grave', 'mn', 'Portar o usar armas u objetos punzocortantes', 3),
  f('muy grave', 'mo', 'Suplantar la identidad de otra persona'),
  f('muy grave', 'mp', 'Artefactos incendiarios o explosivos'),
  f('muy grave', 'mq', 'Grabar o difundir imágenes sin permiso'),
  f('muy grave', 'mr', 'Hurto o robo'),
]
export const faltaPor = (id?: string) => FALTAS.find((x) => x.id === id)

export const MEDIDAS: Record<TipoMedida, { t: string; d: string; sancion: boolean }> = {
  verbal: { t: 'Amonestación verbal', d: 'Conversación con el estudiante', sancion: false },
  reparacion: { t: 'Reparación del daño', d: 'Acción concreta para reparar', sancion: false },
  restriccion: { t: 'Restricción de actividades', d: 'Recreación o extracurriculares, sin quitar refrigerio ni descanso', sancion: false },
  aula: { t: 'Separación temporal del aula', d: 'Trabaja en otro espacio, con supervisión', sancion: false },
  suspension: { t: 'Suspensión', d: 'De 1 a 3 días hábiles', sancion: true },
  condicional: { t: 'Matrícula condicional', d: 'Compromiso para el año siguiente', sancion: true },
  separacion: { t: 'Separación definitiva', d: 'Expulsión. Se informa a la UGEL', sancion: true },
}

/** `desde` y `hasta`: días hábiles contados desde que se conoció el hecho. */
export interface TareaProtocolo { n: number; etapa: 'Acción' | 'Derivación' | 'Seguimiento' | 'Cierre'; t: string; acta: string; desde?: number; hasta: number; siseve?: boolean }
export interface Protocolo { n: number; t: string; corto: string; dias: number; siseve: boolean; nota?: string; tareas: TareaProtocolo[] }
type Fila = [TareaProtocolo['etapa'], string, string, number, number?]
const p = (n: number, corto: string, t: string, dias: number, siseve: boolean, filas: Fila[], nota?: string): Protocolo => ({
  n, corto, t, dias, siseve, nota, tareas: filas.map(([etapa, x, acta, hasta, desde], i) => ({ n: i + 1, etapa, t: x, acta, hasta, desde, siseve: x.includes('SíseVe') })),
})
/** El protocolo no fija un día límite. */
export const SIN_PLAZO = 999
const LIBRO = 'Registrar el caso en el libro y en el portal SíseVe'
const SEGUIR = 'Reunión con la familia de quien agredió para verificar compromisos'
const CERRAR = 'Cerrar el caso e informar a las familias'
const entrePares = (separado: boolean): Fila[] => [
  ['Acción', 'El Comité de Gestión del Bienestar define medidas de protección y correctivas', 'Acta de reunión del comité', 2],
  ['Acción', 'Reunión con tutores: talleres, tutoría individual y orientación a familias', 'Acta de primera reunión con tutores', 2],
  ['Acción', `Reunión${separado ? ' por separado' : ''} con las familias para informar medidas y compromisos`, 'Acta de primera reunión con familias', 2],
  ['Acción', LIBRO, 'Libro de Incidencias y SíseVe', 3],
  ['Derivación', 'Derivar al centro de salud o servicio especializado', 'Acta de reunión con la familia', 2],
  ['Seguimiento', 'Reunión con tutores para evaluar avances', 'Acta de segunda reunión con tutores', 29, 7],
  ['Seguimiento', SEGUIR, 'Acta; oficio a la DEMUNA si no cumplen', 29, 7],
  ['Cierre', CERRAR, 'Acta de cierre con cargo de notificación', 30, 7],
]
const SIN_ENTREVISTAS = 'No se entrevista ni se interroga a la víctima, y no se concilia. La investigación es de la Fiscalía y la Policía.'
export const PROTOCOLOS: Protocolo[] = [
  p(1, 'Violencia física o psicológica', 'Violencia física o psicológica entre estudiantes', 30, true, entrePares(false)),
  p(2, 'Acoso escolar', 'Acoso entre estudiantes (bullying y ciberbullying)', 30, true, entrePares(true)),
  p(3, 'Uso de armas', 'Violencia entre estudiantes con uso de armas', 20, true, [
    ['Acción', 'Avisar a la Policía y a las familias; informar a la UGEL en 24 horas', 'Informe a la UGEL', 1],
    ['Acción', 'El Comité de Gestión del Bienestar define medidas de protección y correctivas', 'Acta de reunión del comité', 2],
    ['Acción', 'Reunión con los tutores de los estudiantes', 'Acta de primera reunión con tutores', 2],
    ['Acción', 'Reunión con las familias para informar las medidas', 'Acta de primera reunión con familias', 2],
    ['Acción', 'Comunicar las medidas a la comunidad educativa', 'Comunicado o acta', 2],
    ['Acción', LIBRO, 'Libro de Incidencias y SíseVe', 3],
    ['Acción', 'Informar a la UGEL las acciones adoptadas', 'Oficio con informe', 3],
    ['Derivación', 'Derivar al centro de salud si necesita atención psicológica', 'Ficha de derivación', 3],
    ['Seguimiento', 'Actividades de prevención con tutores y estudiantes', 'Plan de actividades', 19, 4],
    ['Seguimiento', 'Reunión con el tutor de quien agredió', 'Acta de segunda reunión con el tutor', 19, 4],
    ['Seguimiento', SEGUIR, 'Acta; oficio a la DEMUNA si no cumplen', 19, 4],
    ['Cierre', CERRAR, 'Acta de cierre con cargo de notificación', 20, 4],
  ], 'Si el arma está en el colegio, nadie la toca: se espera a la Policía.'),
  p(4, 'Violencia sexual entre estudiantes', 'Violencia sexual entre estudiantes', 30, true, [
    ['Acción', 'Recibir la denuncia y levantar el acta con la familia', 'Acta de denuncia', 1],
    ['Acción', 'Comunicar a la Comisaría o Fiscalía si la familia no denuncia', 'Denuncia u oficio', 1],
    ['Acción', LIBRO, 'Libro de Incidencias y SíseVe', 1],
    ['Acción', 'Definir las medidas de protección con coordinación de tutoría', 'Acta de reunión', 2],
    ['Acción', 'Informar a los tutores sobre medidas y seguimiento', 'Acta de primera reunión con tutores', 2],
    ['Acción', 'Reunión por separado con las familias', 'Acta de primera reunión con familias', 2],
    ['Derivación', 'Orientar a la familia sobre el CEM y el centro de salud', 'Acta de reunión con la familia', 2],
    ['Seguimiento', 'Reunión con el tutor para asegurar la continuidad educativa', 'Acta de segunda reunión con tutores', 29, 3],
    ['Seguimiento', SEGUIR, 'Acta; oficio a la DEMUNA si no cumplen', 29, 3],
    ['Cierre', CERRAR, 'Acta de cierre con cargo de notificación', 30, 3],
  ], SIN_ENTREVISTAS),
  p(5, 'Castigo físico o humillante', 'Castigo físico y humillante del personal hacia un estudiante', 30, true, [
    ['Acción', 'Recibir la denuncia y levantar el acta con la familia', 'Acta de denuncia', 1],
    ['Acción', 'El Comité de Gestión del Bienestar define medidas de protección', 'Acta de reunión del comité', 2],
    ['Acción', 'Informar a la familia el protocolo y las medidas', 'Acta de primera reunión con la familia', 2],
    ['Acción', 'Aplicar el reglamento interno al personal e informar a la UGEL', 'Ficha de derivación a la UGEL', 3],
    ['Acción', LIBRO, 'Libro de Incidencias y SíseVe', 3],
    ['Derivación', 'Orientar a la familia para acudir al centro de salud', 'Acta de reunión con la familia', 2],
    ['Seguimiento', 'Reunión con el tutor para asegurar la continuidad educativa', 'Acta de reunión con tutores', 29, 4],
    ['Seguimiento', 'Reunión con la familia para verificar que no haya represalias', 'Acta de segunda reunión con la familia', 29, 4],
    ['Cierre', CERRAR, 'Acta de cierre', 30, 4],
  ]),
  p(6, 'Violencia sexual del personal', 'Violencia sexual del personal hacia un estudiante', 30, true, [
    ['Acción', 'Recibir la denuncia', 'Acta de denuncia', 0],
    ['Acción', 'Comunicar de inmediato a la Comisaría o Fiscalía si la familia no lo hizo', 'Denuncia u oficio con acta', 0],
    ['Acción', 'Separar preventivamente a la persona denunciada y avisar a la UGEL', 'Documento de separación', 1],
    ['Acción', LIBRO, 'Libro de Incidencias y SíseVe', 1],
    ['Acción', 'Enviar a la UGEL la denuncia y la resolución', 'Oficio con documentos', 2],
    ['Acción', 'Definir el acompañamiento con coordinación de tutoría', 'Acta de reunión', 2],
    ['Derivación', 'Acompañar a la familia al CEM y al centro de salud', 'Ficha de derivación', 3],
    ['Seguimiento', 'Asegurar la permanencia y el acompañamiento del estudiante', 'Informe del tutor', 29, 4],
    ['Cierre', CERRAR, 'Acta de cierre', 30, 4],
  ], SIN_ENTREVISTAS),
  p(7, 'Violencia en el entorno familiar', 'Violencia de una persona del entorno familiar o comunitario', 0, false, [
    ['Acción', 'Informar a dirección el mismo día', 'Comunicación verbal o escrita', 0],
    ['Acción', 'Avisar a un familiar no involucrado y denunciar ante la Comisaría, Fiscalía o Juzgado', 'Acta y oficio de denuncia', 0],
    ['Derivación', 'Orientar hacia el CEM y el centro de salud', 'Acta de derivación', 1],
    ['Seguimiento', 'Acompañamiento desde tutoría, con informe cada bimestre', 'Informe del tutor', SIN_PLAZO, 1],
    ['Cierre', 'Cerrar al cumplir las acciones, en coordinación con el CEM', 'Cargo de derivación al CEM', SIN_PLAZO, 1],
  ], 'No se reporta en el SíseVe. El colegio está obligado a denunciar. La Línea 100 orienta gratis.'),
]
export const protocoloPor = (n?: number) => PROTOCOLOS.find((x) => x.n === n)
/** En estos casos el colegio no interroga ni aplica medidas por su cuenta: actúan la Fiscalía y la Policía. */
export const RESERVADOS = [4, 6, 7]
