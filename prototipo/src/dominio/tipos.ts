export type Nivel = 'inicial' | 'primaria' | 'secundaria'
export type Rol = 'apoderado' | 'alumno' | 'docente' | 'secretaria' | 'direccion' | 'topico' | 'porteria' | 'comedor' | 'movilidad' | 'psicologia'
export type Gestion = 'privada' | 'publica'
export type Periodo = 'bimestre' | 'trimestre'
export type Tono = 'lav' | 'peach' | 'mint' | 'sky' | 'rose' | 'coral' | 'gris'
export type Escala = 'vigesimal' | 'literal'
export type Anio = 2027 | 2028

export type GradoId = 'I3' | 'I4' | 'I5' | 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'S1' | 'S2' | 'S3' | 'S4' | 'S5'
export interface Grado { id: GradoId; nivel: Nivel; nombre: string; corto: string; edad: number; escala: Escala }

export interface Sede { id: string; nombre: string; distrito: string; color: 'lav' | 'peach' | 'mint' | 'sky' }

export interface Seccion { id: string; sede: string; grado: GradoId; letra: string; nombre: string; aforo: number; tutor: string; aula: string }

export interface Persona { dni: string; nombres: string; apellidos: string; celular: string; correo: string }
export interface Apoderado extends Persona { parentesco: string; direccion: string }

export type TipoMatricula = 'continuador' | 'ingresante' | 'traslado'
export interface Alumno {
  id: string // su DNI
  nombres: string
  apellidos: string
  sexo: 'F' | 'M'
  nacimiento: string
  apoderado: string // DNI
  seccion: string
  ingreso: string // primer día de clases
  matricula: { codigo: string; fecha: string; tipo: TipoMatricula; procedencia?: string }
  siagie: { estado: 'registrado' | 'pendiente'; limite?: string }
  docsPendientes?: string[]
  nee?: boolean
  estado: 'matriculado' | 'trasladado'
  /** Último día en el colegio, si se trasladó. */
  baja?: string
  salida?: 'traslado' | 'retiro' | 'separación'
  /** Solo los alumnos de ejemplo tienen historia generada (asistencia, notas y pagos). */
  ejemplo?: boolean
}

// ---------- Admisión y matrícula ----------
export type EtapaPost = 'recibida' | 'citada' | 'espera' | 'admitida' | 'pagada' | 'matriculada' | 'no-admitida' | 'desistida'
export type EstadoDoc = 'falta' | 'entregado' | 'validado' | 'observado'
export interface DocPost { id: string; nombre: string; estado: EstadoDoc; archivo?: string; obs?: string }
export interface Postulacion {
  codigo: string
  anio: Anio
  creada: string
  canal: 'web' | 'secretaría'
  alumno: { dni: string; nombres: string; apellidos: string; sexo: 'F' | 'M'; nacimiento: string }
  apoderado: Apoderado
  grado: GradoId
  sede: string
  procedencia?: string
  nee: boolean
  hermano?: string
  docs: DocPost[]
  etapa: EtapaPost
  cita?: { tipo: 'reunion' | 'ubicacion'; fecha: string; hora: string }
  motivo?: string
  pago?: { medio: string; fecha: string; boletas: string[]; total: number }
  seccion?: string
  historial: { fecha: string; quien: string; texto: string }[]
}

// ---------- Vida escolar ----------
export type EstadoAsistencia = 'presente' | 'tardanza' | 'falta' | 'justificada'
/** `j`: tardanza justificada. `s`: no asiste por una suspensión. */
export interface Marca { e: EstadoAsistencia; h?: string; j?: boolean; s?: boolean }
/** `fechas` trae todos los días si son varios; `fecha` es el primero. */
export interface Justificacion { id: string; alumno: string; fecha: string; fechas?: string[]; motivo: string; archivo?: string; estado: 'enviada' | 'aceptada' | 'rechazada'; enviada?: string }
export type TipoSeguimiento = 'llamada' | 'visita' | 'demuna' | 'retorno' | 'retiro'
export interface Seguimiento { id: string; alumno: string; tipo: TipoSeguimiento; fecha: string; texto: string; por: string }
/** Salida antes de hora, con quien lo recoge. */
export interface SalidaAntes { id: string; alumno: string; fecha: string; hora: string; motivo: string; recoge: string; por: string }

/** `v` es la nota (0 a 20 o letra) o 'NE' si no se evaluó; en ese caso `rec` guarda el motivo. */
export interface NotaReg { v: number | string; pub: boolean; rec?: string }

// ---------- Cierre de notas ----------
export interface Registro { estado: 'abierto' | 'entregado' | 'observado'; fecha?: string; por?: string; obs?: string }
export interface Cierre { fecha: string; por: string }
export interface Rectificacion {
  id: string; alumno: string; per: number; area: string; comp: number
  de: number | string; a: number | string; rec?: string
  motivo: string; sustento?: string; pide: string; fecha: string
  estado: 'pendiente' | 'aprobada' | 'rechazada'; respuesta?: string; resuelta?: string
}
export type Situacion = 'pendiente' | 'promovido' | 'recuperacion' | 'permanece'

/** Lo que un docente pide a una sección. 'familia' es para inicial: voluntaria y sin nota. */
export type ClaseTarea = 'tarea' | 'evaluacion' | 'materiales' | 'familia'
export interface Tarea {
  id: string; seccion: string; area: string; docente: string; titulo: string; detalle: string; creada: string; vence: string; archivo?: string
  clase?: ClaseTarea // sin dato: tarea
  comp?: number // competencia del área
  criterios?: string[] // qué se va a valorar
  alumnos?: string[] // solo para algunos
  conNota?: boolean
  antes?: string // fecha original, si se alargó el plazo
}
/** `devuelta`: el docente pidió corregirla. `veces`: cuántas veces se envió. */
export interface Entrega { fecha: string; archivo?: string; comentario?: string; tarde?: boolean; nota?: number | string; retro?: string; revisada?: string; criterios?: boolean[]; devuelta?: string; veces?: number }

// ---------- Pagos y cobranza ----------
/** `boleta` es el número del comprobante: B001 si es boleta, F001 si es factura. */
export interface PagoHecho { fecha: string; medio: string; boleta: string; monto: number; interes?: number; op?: string; ruc?: string; razon?: string }
/** 'cubierto': lo paga una beca. 'acuerdo': se paga dentro de un acuerdo. */
export type EstadoCuota = 'pagado' | 'vencido' | 'pendiente' | 'programado' | 'cubierto' | 'acuerdo'
/** `monto` ya descuenta la beca; `lista` es el precio sin ella. */
export interface Cuota { id: string; concepto: string; monto: number; lista: number; interes: number; vence: string; estado: EstadoCuota; pago?: PagoHecho; beca?: Beca }
export type TipoBeca = 'orfandad' | 'economica' | 'hermanos' | 'convenio'
export interface Beca {
  id: string; alumno: string; tipo: TipoBeca; pct: number; desde: string; hasta?: string
  estado: 'pendiente' | 'observada' | 'aprobada' | 'rechazada'; motivo: string; sustento: string; jurada?: boolean
  pide: string; fecha: string; limite: string; resolucion?: string; respuesta?: string; resuelta?: string
}
export interface Acuerdo {
  id: string; alumno: string; cuotas: string[]; conceptos: string[]; capital: number; interes: number; partes: { monto: number; vence: string }[]
  motivo: string; pide: string; fecha: string; estado: 'pendiente' | 'aprobado' | 'rechazado' | 'anulado'; respuesta?: string; resuelto?: string
}
export interface Deposito {
  id: string; alumno: string; cuotas: string[]; conceptos: string[]; monto: number; banco: string; op: string; fecha: string; archivo: string
  enviado: string; estado: 'por confirmar' | 'confirmado' | 'observado'; respuesta?: string; noFigura?: boolean
}
export interface NotaCredito { numero: string; boleta: string; alumno: string; concepto: string; monto: number; motivo: string; fecha: string; por: string }
export interface Devolucion {
  id: string; alumno: string; para: string; concepto: string; filas: [string, number][]; monto: number; fecha: string; limite: string
  estado: 'por pagar' | 'pagada' | 'sin saldo'; medio?: string; pagada?: string
}
export interface Caja { id: string; fecha: string; por: string; abre: string; inicial: number; cierra?: string; esperado?: number; contado?: number; motivo?: string }
/** Movimiento de dinero registrado en la prueba. Las devoluciones van en negativo. */
export interface Cobro { id: string; fecha: string; hora: string; quien: string; alumno?: string; cuota?: string; detalle: string; medio: string; comprobante: string; monto: number; caja?: string }
export type TipoGestion = 'recordatorio' | 'llamada' | 'carta' | 'reunion'
export interface GestionCobro { id: string; alumno: string; tipo: TipoGestion; fecha: string; texto: string; por: string }

export type Audiencia = { tipo: 'colegio' } | { tipo: 'nivel'; id: Nivel } | { tipo: 'sede'; id: string } | { tipo: 'grado'; id: GradoId; sede?: string } | { tipo: 'seccion'; id: string } | { tipo: 'alumnos'; ids: string[] } | { tipo: 'docentes' }
/** Si `fecha` es futura, está programado. */
export interface Comunicado {
  id: string; de: string; cargo: string; para: Audiencia; tipo: 'general' | 'importante' | 'reunion' | 'encuesta' | 'autorizacion'; titulo: string; cuerpo: string; fecha: string; hora: string; limite?: string
  archivo?: string; opciones?: string[]; evento?: { fecha: string; hora: string; lugar: string }; visita?: string; informe?: string
  corregido?: { fecha: string; motivo: string }; anulado?: { fecha: string; motivo: string }; acta?: { fecha: string; asistieron: string[]; acuerdos: string }
}
/** Quién firmó un permiso y cuándo. `sin`: actividades en las que no participa. `papel`: quién lo registró. */
export interface Firma { fecha: string; hora: string; por: string; dni: string; sin?: string[]; papel?: string }
export interface Visita {
  id: string; codigo: string; responsable: string; acompanan: string[]; secciones: string[]
  destino: string; lugar: string; objetivo: string; actividades: string[]; presupuesto?: string
  fecha: string; vuelve: string; sale: string; regresa: string // horas de salida y regreso
  traslado: 'pie' | 'transporte' | 'agencia'; proveedor?: string; horas: number // horas de trayecto
  docs: Record<string, string>; pedida: string
  estado: 'por aprobar' | 'observada' | 'aprobada' | 'en curso' | 'realizada' | 'suspendida'; obs?: string; observada?: string
  aprobada?: { fecha: string; por: string; resolucion?: string }; ugel?: string; comunicado?: string
  salida?: { hora: string; revisados: string[]; suben: string[] }; retorno?: { hora: string; vuelven: string[]; novedades?: string }
}
export interface Hilo { id: string; alumno: string; familia: string; docente: string; asunto: string; mensajes: { de: string; texto: string; fecha: string; hora: string }[] }

export interface Aviso { id: string; para: string; titulo: string; detalle: string; fecha: string; hora: string; ruta?: string; alumno?: string; leido: boolean; canal: 'app' | 'correo' }

export type EstadoTramite = 'recibido' | 'observado' | 'en proceso' | 'por firmar' | 'listo' | 'entregado' | 'rechazado' | 'retirado'
export interface PasoTramite { fecha: string; hora: string; quien: string; texto: string }
export interface Tramite {
  codigo: string; tipo: string; alumno: string; solicita: string; motivo: string; fecha: string; limite: string; estado: EstadoTramite; cita?: { fecha: string; hora: string; con: string }; respuesta?: string
  /** Lo que cambia según el trámite: nivel, área, fechas o datos nuevos de la ficha. */
  datos?: Record<string, string>; archivo?: string; costo?: number; pago?: { fecha: string; medio: string; boleta: string }; pasos?: PasoTramite[]; ventanilla?: boolean
  resolucion?: string // la del colegio, si dirección decide
}
/** Documento firmado. Con el código, cualquiera comprueba que es auténtico. */
export interface Emitido { codigo: string; tramite: string; tipo: string; alumno: string; nombre: string; donde: string; fecha: string; firma: string; extra?: string; anulado?: string }
export interface Exoneracion { id: string; alumno: string; area: string; anio: number; tipo: 'total' | 'temporal' | 'parcial'; desde: string; hasta?: string; actividad: string; resolucion: string }
export interface Prorroga { id: string; alumno: string; modo: 'adelantar' | 'postergar'; desde: string; hasta: string; causa: string; resolucion: string }

export interface Reclamo { codigo: string; tipo: 'reclamo' | 'queja'; dni: string; nombre: string; alumno?: string; detalle: string; pedido: string; monto?: string; fecha: string; limite: string; estado: 'pendiente' | 'respondido'; respuesta?: string; respondido?: string }

// ---------- Convivencia y disciplina ----------
export type Gravedad = 'leve' | 'grave' | 'muy grave'
export type Papel = 'responsable' | 'afectado' | 'testigo'
export type TipoMedida = 'verbal' | 'reparacion' | 'restriccion' | 'aula' | 'suspension' | 'condicional' | 'separacion'
export interface Medida {
  alumno: string; tipo: TipoMedida; detalle: string; fecha: string; por: string
  dias?: string[] // suspensión: días de clase que no asiste
  ugel?: string // separación definitiva: fecha del aviso a la UGEL
  reconsidera?: { fecha: string; texto: string; limite: string; resultado?: 'confirma' | 'revoca'; respuesta?: string; resuelta?: string }
}
export interface Version { alumno: string; quien: string; texto: string; fecha: string }
/** Registro del Libro de Incidencias. */
export interface Incidencia {
  id: string; codigo: string; fecha: string; hora: string; lugar: string
  tipo: 'conducta' | 'violencia' | 'accidente' | 'otro' | 'reporte'
  falta?: string // código del catálogo de faltas
  duda?: string // si no está clara la gravedad: hasta cuándo decide el comité
  protocolo?: number
  alumnos: string[]; papeles: Record<string, Papel>
  seccion: string; descripcion: string; medidas: string // lo que se hizo en el momento
  registra: string; familia: boolean; reporta?: string
  estado: 'abierta' | 'en seguimiento' | 'cerrada'
  siseve?: string // código del reporte
  versiones: Version[]; decisiones: Medida[]
  reunion?: { fecha: string; hora: string; acuerdos?: string }
  tareas: Record<string, { fecha: string; por: string; nota: string }> // número de tarea del protocolo
  seguimiento: { fecha: string; quien: string; texto: string }[]; cerrada?: string
}
export interface Merito { id: string; alumno: string; fecha: string; texto: string; por: string }
// ---------- Salud ----------
/** Qué pasó con el alumno después de la atención. */
export type Destino = 'clase' | 'reposo' | 'recogen' | 'derivado'
export interface Atencion { id: string; fecha: string; hora: string; alumno: string; motivo: string; accion: string; familia: boolean; temperatura?: number; destino?: Destino; por?: string; medicina?: string }
/** Historia de enfermería, a partir de la entrevista con la familia. `docentes` es lo único que ven los docentes. */
export interface Historia { fecha: string; por: string; escuela: string; hogar: string; docentes: string }
/** Medicina que manda la familia, siempre con receta. Sin `hora` se da solo si la necesita. */
export interface Medicina {
  id: string; alumno: string; nombre: string; dosis: string; hora: string; motivo: string; desde: string; hasta: string; receta: string; caduca: string; unidades: number
  estado: 'por revisar' | 'observada' | 'activa' | 'terminada'; obs?: string; pedida: string; firma: string; revisada?: { fecha: string; por: string }
}
export interface Dosis { id: string; medicina: string; alumno: string; fecha: string; hora: string; dada: boolean; nota: string; por: string }
export interface Accidente {
  id: string; codigo: string; alumno: string; fecha: string; hora: string; lugar: string; que: string; grave: boolean; por: string
  llamadas: { fecha: string; hora: string; texto: string; por: string }[]
  traslado?: { medio: string; lugar: string; acompana: string; seguro: string; hora: string }; informe?: string; medida?: { texto: string; por: string; fecha: string }; cerrado?: string
}
export interface Contagio { id: string; alumno: string; seccion: string; enfermedad: string; fecha: string; estado: 'sospecha' | 'confirmado' | 'descartado'; por: string; centro?: string; ugel?: string; comunicado?: string; alta?: { fecha: string; archivo: string } }
export interface Campana { id: string; titulo: string; que: string; fecha: string; centro: string; secciones: string[]; comunicado: string; resultados: Record<string, 'aplicado' | 'no quiso' | 'no vino' | 'no corresponde'>; cerrada?: string }

// ---------- Recojo ----------
export type ModoRecojo = 'persona' | 'solo' | 'movilidad'
/** Cómo sale un alumno. `quien` es el DNI de la persona o el id de la movilidad. */
export interface Recojo { modo: ModoRecojo; quien: string }
/** Persona a la que no se le puede entregar al alumno, por orden de una autoridad. */
export interface Restriccion { id: string; alumno: string; nombre: string; dni: string; documento: string; fecha: string; estado: 'por validar' | 'vigente' | 'levantada'; validada?: { fecha: string; por: string }; intentos: string[] }
export interface Retiro { id: string; alumno: string; fecha: string; hora: string; motivo: string; origen: 'familia' | 'topico'; quien: string; estado: 'pedido' | 'aprobado' | 'entregado' | 'rechazado'; respuesta?: string }
export interface SalidaDia { hora: string; modo: ModoRecojo; quien: string; dni?: string; por: string; antes?: string }
export interface Paradero { id: string; nombre: string; ida: string; vuelta: string }
export type Tramo = 'ida' | 'vuelta' | 'ambos'
/** `alumnos`: quienes regresan a casa en ella. `en`: paradero y tramo de cada uno, también de quien solo va de ida. */
export interface Movil {
  id: string; sede: string; placa: string; conductor: string; dni: string; auxiliar: string; auxiliarDni?: string; celular: string; alumnos: string[]; vence: { autorizacion: string; credencial: string; soat: string; revision: string }
  ruta: string; asientos: number; anio: number; paraderos: Paradero[]; en: Record<string, { paradero: string; tramo: Tramo }>
}
export interface Viaje {
  empieza: string; por: string; /** Paradero en el que está. */ va: number
  subio: Record<string, string>; no: Record<string, string>; bajo: Record<string, { hora: string; con: string }>
  llega?: string; recibe?: { hora: string; por: string; n: number }; incidentes: { hora: string; que: string; minutos: number }[]
}
export interface PedidoMovil { id: string; alumno: string; movil: string; paradero: string; tramo: Tramo; fecha: string; estado: 'enviado' | 'aceptado' | 'rechazado'; respuesta?: string }
/** Con `solo` vale únicamente para esa fecha y ese alumno. */
export interface Autorizado { id: string; nombre: string; parentesco: string; dni: string; celular: string; estado: 'validado' | 'por validar'; solo?: { fecha: string; alumno: string } }
// ---------- Personal ----------
export type TipoLicencia = 'medico' | 'maternidad' | 'paternidad' | 'duelo' | 'grave' | 'oncologico' | 'citacion' | 'capacitacion' | 'onomastico' | 'cita' | 'personal'
/** Licencia (días) o permiso (horas). `horas` son el primer y el último bloque de clase que pierde. */
export interface Licencia {
  id: string; dni: string; tipo: TipoLicencia; desde: string; hasta: string; horas?: [number, number]; motivo: string; pedida: string
  estado: 'pedida' | 'observada' | 'ugel' | 'aprobada' | 'rechazada' | 'anulada'
  /** Nacimiento múltiple o prematuro, o duelo en otra provincia: cambia el máximo de días. */
  extra?: boolean
  doc?: string; sustentada?: string; remitida?: string; resolucion?: string; respuesta?: string
}
/** Quién se hace cargo de una clase por un día. */
export interface Cobertura { dni: string; titular: string; modo: 'dicta' | 'acompaña'; por: string }
export interface Persona28 { dni: string; nombres: string; apellidos: string; celular: string; correo: string }
/** Reemplazo de toda la licencia, con contrato. El puesto queda reservado para el titular. */
export interface Suplencia extends Persona28 { titular: string; licencia: string; desde: string; hasta: string; area?: string; parcial?: boolean; presentado?: string; firmado: string }
export type TipoContrato = 'indeterminado' | 'parcial' | 'inicio' | 'suplencia' | 'nombrado' | 'contratado'
export interface Contrato { tipo: TipoContrato; desde: string; hasta?: string }
export interface Legajo { titulo: 'registrado' | 'en trámite' | 'falta'; antecedentes?: string; regiep?: string; contrato: Contrato; porRevisar?: { que: 'titulo' | 'antecedentes'; archivo: string; fecha: string }[] }
// ---------- Acompañamiento docente ----------
export type RubricaId = 'involucra' | 'razona' | 'retro' | 'respeto' | 'regula'
export type NivelRubrica = 1 | 2 | 3 | 4
/** Un hecho visto en la clase, con la hora y las rúbricas a las que sirve. */
export interface Nota { id: string; hora: string; texto: string; rubricas: RubricaId[] }
export interface Compromiso { id: string; rubrica: RubricaId; texto: string; plazo: string; evidencia?: { texto: string; archivo?: string; fecha: string }; cumplido?: { fecha: string; por: string }; falta?: string }
/** Visita de dirección a una clase o, con `par`, visita entre colegas para aprender, sin niveles. */
export interface Observacion {
  id: string; docente: string; observa: string; par?: boolean
  seccion: string; area: string; fecha: string; hora: number; inicio: string; fin: string
  estado: 'programada' | 'en curso' | 'observada' | 'valorada' | 'conversada' | 'cerrada' | 'suspendida'
  avisada: string; foco?: RubricaId; motivo?: string
  sesion?: string; notas: Nota[]
  minutos?: number; presentes?: number; involucrados?: number; apoyos?: boolean
  /** Maltrato o falta de respeto: el nivel es I y se sigue el protocolo. */
  marca?: { rubrica: 'respeto' | 'regula'; texto: string }
  niveles?: Record<RubricaId, NivelRubrica>; planifica?: Record<string, NivelRubrica>; valorada?: string
  auto?: { niveles: Record<RubricaId, NivelRubrica>; texto: string }
  conversa?: { fecha: string; minutos: number; fortaleza: string; mejora: RubricaId }
  compromisos: Compromiso[]; firma?: { fecha: string; comentario?: string }; aprendi?: string; simon?: string
}
/** Reunión de docentes para trabajar un tema en común. */
export interface Colegiado { id: string; tema: RubricaId; que: string; fecha: string; hora: string; sede: string; asisten: string[]; vinieron?: string[]; acuerdos?: string }
// ---------- Reportes de dirección ----------
export type IndicadorId = 'logro' | 'inicio' | 'aprobado' | 'interrumpen' | 'ausentismo' | 'asistencia' | 'tardanza' | 'personal' | 'cobrado' | 'morosidad' | 'visitas' | 'compromisos' | 'casos' | 'salud' | 'leidos'
/** `base`: resultado del año anterior, que el colegio carga al empezar. */
export interface MetaIndicador { v: number; base?: number; cambios: { fecha: string; de: number; motivo: string }[] }
/** Lo que el colegio decide hacer para acercarse a una meta. */
export interface Mejora { id: string; indicador: IndicadorId; que: string; quien: string; hasta: string; creada: string; hecha?: { fecha: string; nota: string } }
export type Publico = 'promotoria' | 'familias' | 'equipo'
export type EstadoMeta = 'cumple' | 'cerca' | 'lejos'
export interface CifraGuardada { id: IndicadorId; v: number; num: number; den: number; meta: number; estado: EstadoMeta; antes?: number; contra?: string }
/** Un informe enviado guarda sus cifras: no cambia aunque después cambien los datos. */
export interface Reporte {
  id: string; codigo: string; para: Publico; per: number; sede: string; fecha: string; corte: string; por: string; version: number; motivo?: string; preliminar?: boolean
  principal: { bien: boolean; texto: string }[]; mensaje: string; cifras: CifraGuardada[]; mejoras: { que: string; quien: string; hasta: string; estado: string }[]; reemplazado?: boolean
}
/** Pedido para completar una marca. La original no se toca. */
export interface Regularizacion { id: string; dni: string; fecha: string; que: 'entrada' | 'salida'; hora: string; motivo: string; estado: 'pedida' | 'aprobada' | 'rechazada'; por?: string }
export interface Reserva { id: string; ambiente: string; fecha: string; bloque: string; dni: string; quien: string }
// ---------- Comedor y kiosko ----------
export type Alergeno = 'mani' | 'leche' | 'huevo' | 'gluten' | 'pescado' | 'mariscos' | 'soya'
export interface Plato { plato: string; alergenos: Alergeno[] }
export interface MenuDia extends Plato { entrada: string; bebida: string; otra: Plato }
export interface Almuerzo { plato: 'menu' | 'otra'; por: string; servido?: string }
export interface Producto { id: string; t: string; m: number; tipo: 'fresco' | 'preparado' | 'envasado'; alergenos: Alergeno[]; registro?: string; vence?: string }
export interface Supervision {
  id: string; fecha: string; tipo: 'programada' | 'por una queja'; con: string; por: string; faltan: string[]; obs: string; plazo?: string
  respuesta?: { fecha: string; texto: string; archivo: string }; cierra?: string
}
export interface QuejaComida { id: string; alumno: string; fecha: string; texto: string; de: string; atendida?: string }
/** Comité de Alimentación Escolar: uno por nivel y por año. */
export interface Cae { anio: number; nivel: Nivel; acta: string; miembros: { cargo: string; nombre: string }[] }
export interface EntregaPae { hora: string; raciones: number; lote: string; vence: string; testigo: string; por: string; estado: 'conforme' | 'con observación' | 'rechazada'; motivos: string[]; retiran?: string }

// ---------- Biblioteca, textos y bienes ----------
export interface Libro { id: string; titulo: string; autor: string; categoria: string; niveles: Nivel[]; total: number; color: Tono; /** Qué tan pedido es, de 0 a 1. */ pide?: number; /** Se lee en la biblioteca, no sale. */ sala?: boolean }
export interface Prestamo {
  /** `copia`: cuál de los ejemplares. */
  id: string; libro: string; alumno: string; copia?: number; desde?: string; vence: string; renovado?: boolean; estado: 'reservado' | 'prestado' | 'devuelto' | 'perdido'
  cierra?: string; como?: 'bien' | 'dañado' | 'repuesto'; nota?: string; gusto?: number; opinion?: string; avisado?: 'pronto' | 'vencido'
}
/** Condición de un texto según el Banco del Libro: A nuevo, B se borran las marcas, C se puede restaurar, D ya no sirve. */
export type Condicion = 'A' | 'B' | 'C' | 'D'
export interface TextoPrestado {
  codigo: string; condicion: Condicion; fecha: string; por: string; /** La familia vio el estado en que lo recibió. */ visto?: string
  final?: Condicion | 'perdido'; devuelto?: string
  reporte?: { fecha: string; que: 'pérdida' | 'deterioro'; texto: string; firma: string; direccion?: string; llega?: string; antes?: string }
}
export interface PedidoTexto { id: string; alumno: string; texto: string; tipo: 'pide' | 'ofrece'; fecha: string; condicion?: Condicion; estado: 'enviado' | 'aceptado' | 'rechazado'; respuesta?: string }
export type EstadoBien = 'bueno' | 'regular' | 'malo'
export interface Bien {
  codigo: string; tipo: string; sede: string; lugar: string; cantidad: number; estado: EstadoBien; marca?: string; serie?: string; origen: string; anio: number
  /** Solo extintores: hasta cuándo sirve la recarga. */ vence?: string; baja?: string; perdido?: boolean
}
export interface Averia { id: string; bien: string; que: string; por: string; fecha: string; estado: 'reportada' | 'en reparación' | 'resuelta' | 'sin arreglo'; tecnico?: string; hasta?: string; nota?: string; cierra?: string }
export interface Baja { id: string; bien: string; causal: string; sustento: string; informe?: string; por: string; fecha: string; estado: 'pedida' | 'ugel' | 'aprobada' | 'rechazada'; resuelta?: string; respuesta?: string }
export interface Conteo { fecha: string; por: string; faltan: string[]; malos: string[]; sobra?: string }
export interface Toma { id: string; sede: string; abre: string; por: string; lugares: Record<string, Conteo>; cierra?: string; cierraPor?: string }
export interface Movimiento { id: string; alumno: string; detalle: string; fecha: string; hora: string; monto: number }

// ---------- Horarios ----------
/** Con qué límites se armó un horario. Se revisa siempre con los suyos. */
export interface LimitesHorario { losa: number; maxHoras: number }
export interface VersionHorario {
  limites?: LimitesHorario
  id: string; sede: string; desde: string; publicado: string; por: string
  celdas: Record<string, string> // seccion → códigos de área, hora por hora
  docentes: Record<string, string> // seccion|area → DNI, solo lo que cambió
  libre: Record<'primaria' | 'secundaria', string[]>
  cambios: number
}
export interface BorradorHorario {
  docentes: Record<string, string>
  libre: Record<'primaria' | 'secundaria', string[]>
  noDisponible: Record<string, number[]> // DNI → horas de la semana
  reglas: { temprano: boolean; sol: boolean; huecos: boolean; conservar: boolean; losa: number; maxHoras: number }
  fijas: string[]
  celdas?: Record<string, string>
}

// ---------- Planificación 2028 ----------
export interface Costos { pension: Record<Nivel, number>; matricula: Record<Nivel, number>; ingreso: number }
export interface Contratado { dni: string; nombres: string; apellidos: string; celular: string; correo: string; area: string; sede: string }
export interface Plan2028 {
  secciones: Record<string, { n: number; aforo: number }> // sede|grado, solo lo que cambia respecto de 2027
  nuevos: Record<string, number> // sede|grado → ingresantes que se esperan
  confirmado?: string // fecha en que se confirmaron las secciones
  modo: 'mantener' | 'equilibrar'
  mover: Record<string, string> // alumno → sección elegida a mano
  bajas: string[] // docentes que no siguen
  contratados: Contratado[]
  costos: Costos
  retiene: boolean // retiene certificados por deuda
  interes: boolean // cobra interés legal por atraso
  reglamento: string
  servicios: string
  resolucion: string
  promotor: string
  matricula: string // desde cuándo se matricula
  costosInformados?: string
  informado?: string
}

export interface Config {
  colegio: string
  gestion: Gestion
  niveles: Record<Nivel, boolean>
  sedes: Sede[]
  periodo: Periodo
  pension: Record<Nivel, number>
  cuotaIngreso: number
  /** Días hábiles después del último día del periodo. */
  cierre: { entrega: number; libretas: number }
  /** Condiciones de pago informadas antes de la matrícula 2027. */
  cobranza: { interes: boolean; retiene: boolean; partes: number }
  /** Entregas por día en una sección y días de clase en que se recibe con retraso. */
  tareas: { primaria: number; secundaria: number; tarde: number }
  /** Minutos de tolerancia al entrar y reemplazos por semana que puede hacer cada docente. */
  personal: { tolerancia: number; reemplazos: number }
  /** Primeros puestos por salón: si se muestran, en qué niveles y si las demás familias ven los promedios. */
  puestos: { activo: boolean; primaria: boolean; secundaria: boolean; promedios: boolean }
  /** Logo del colegio, como imagen pequeña. */
  logo?: string
}

// ---------- Apertura del año 2028 ----------
/** Lo que se hace antes de abrir el año. */
export interface Apertura {
  matricula?: string // fecha en que se cerró la matrícula
  carpeta: Record<string, string> // documento → archivo
  enviada?: string
  local: Record<string, { fecha: string; por: string }> // sede|requisito
}
/** Con qué arranca 2028: lo que salió del plan y de la matrícula. */
export interface Curso {
  abierto: string; por: string
  secciones: Seccion[]; docentes: Record<string, string>; celdas: Record<string, Record<string, string>>; equipo: Record<string, string[]>; limites: Record<string, LimitesHorario>
  nomina: Record<string, string> // alumno → sección
  ingresan: Record<string, number> // sección → nuevos simulados
  saldos: Record<string, number> // deuda de 2027 que sigue pendiente
  condicionales: Record<string, string>
}
export type NivelDx = 'inicio' | 'proceso' | 'logrado'

// ---------- Tutoría, psicología e inclusión ----------
/** `reserva` solo la leen quien conversó y psicología; `acuerdos` los ve la familia. */
export interface Conversacion {
  id: string; alumno: string; con: string; pide: 'tutor' | 'estudiante'; motivo: string; estado: 'pedida' | 'acordada' | 'hecha' | 'anulada'
  creada: string; fecha?: string; hora?: string; lugar?: string; acuerdos?: string; reserva?: string; vuelve?: string
}
export type PasoRiesgo = 'acompanar' | 'familia' | 'salud' | 'entrega' | 'volver'
export interface CitaPsico { id: string; fecha: string; hora: string; estado: 'acordada' | 'hecha' | 'no vino'; nota?: string }
/** Caso de psicología. `nota` de cada cita es secreto profesional: no sale de la cuenta de psicología. */
export interface CasoPsico {
  id: string; codigo: string; alumno: string; abre: string; de: string; pide: 'tutor' | 'estudiante' | 'familia'; motivo: string; observado: string; intento?: string; hoy?: boolean
  permiso?: { si: boolean; fecha: string; por: string; texto?: string }
  citas: CitaPsico[]
  aula?: { texto: string; fecha: string }
  casa?: { texto: string; fecha: string }
  salud?: { centro: string; motivo: string; fecha: string; fue?: string; avances: { fecha: string; texto: string; por: string }[] }
  riesgo?: { fecha: string; hora: string; por: string; casa: boolean; pasos: Partial<Record<PasoRiesgo, { fecha: string; hora: string; por: string; nota: string }>> }
  cierra?: { fecha: string; motivo: string }
}
export type TipoBarrera = 'acceso' | 'actitud' | 'curricular' | 'organizacion'
export type QuienFirma = 'familia' | 'direccion' | 'saei'
export type Firmas = Partial<Record<QuienFirma, { fecha: string; por: string; nota?: string }>>
export type Observado = 'si' | 'a veces' | 'no'
/** Informe pedagógico, con las partes del Anexo 1 de la norma del año escolar 2027. */
export interface Pedagogico {
  id: string; alumno: string; fecha: string; por: string; motivo: 'seguimiento' | 'alerta'; diagnostico: 'si' | 'no' | 'proceso'; cual?: string
  fortalezas: string; observa: Record<string, { v: Observado; nota?: string }>; barreras: Partial<Record<TipoBarrera, string>>; familia: string
  desafios: { area: string; logra: string; apoyo: string }[]; conclusiones: string; ajustes: string[]; pep: boolean; inicia?: string; externo: string[]; compromisos: string; firmas: Firmas
}
export interface MetaPersonal { area: string; meta: string; como: string }
export type AvanceMeta = 'lograda' | 'avanza' | 'cambiar'
/** Plan educativo personalizado. `previo`: el que reemplaza. */
export interface PlanPersonal {
  id: string; alumno: string; informe?: string; desde: string; hasta: string; por: string; metas: MetaPersonal[]; ajustes: string[]; firmas: Firmas
  revisiones: Record<number, { fecha: string; por: string; texto: string; avance: AvanceMeta[] }>; previo?: string
}
/** Equipo del Servicio de Apoyo Educativo Interno. */
export interface Saei { resolucion: string; fecha: string; miembros: { dni: string; funcion: string }[]; ugel?: string; actividades: { id: string; tipo: 'sensibiliza' | 'docentes' | 'direccion'; tema: string; fecha: string; por: string }[] }

/** Todo lo que se guarda. Lo que no está aquí se calcula. */
export interface Datos {
  version: number
  hoy: string
  anio: Anio // año escolar en curso
  apertura: Apertura
  curso?: Curso // solo desde que se abre 2028
  previo?: Datos // 2027 completo, tal como quedó
  nominas: Record<string, string> // sección → nómina aprobada en SIAGIE
  carpetas: Record<string, string> // apoderado → fecha en que la recibió
  diagnostico: Record<string, NivelDx> // alumno|área
  informes: Record<string, { texto: string; fecha: string; por: string }> // alumno → recomendaciones para su docente del año siguiente
  revision: Record<string, string> // sección → cuándo revisó la tutoría esa información
  config: Config
  corr: Record<'adm' | 'mat' | 'bol' | 'tra' | 'rec' | 'rat' | 'fac' | 'nc' | 'bec' | 'acu' | 'dev' | 'res' | 'inc' | 'vis' | 'acc' | 'rd' | 'psi', number>
  alumnos: Alumno[] // matriculados durante la prueba
  cambios: Record<string, Partial<Alumno>>
  apoderados: Record<string, Apoderado>
  claves: Record<string, string>
  postulaciones: Postulacion[]
  ratificaciones: Record<string, { continua: boolean; fecha: string; codigo: string }>
  asistencia: Record<string, Marca> // fecha|alumno
  tomas: Record<string, { por: string; hora: string }> // fecha|seccion
  justificaciones: Justificacion[]
  notas: Record<string, NotaReg> // alumno|periodo|area|competencia
  registros: Record<string, Registro> // periodo|seccion|area
  cierres: Record<string, Cierre> // periodo|seccion
  comentarios: Record<string, string> // alumno|periodo
  recibidas: Record<string, string> // periodo|alumno: la familia revisó la libreta
  rectificaciones: Rectificacion[]
  siagieNotas: Record<string, string> // periodo|seccion
  recuperacion: Record<string, { fecha: string; por: string; notas: Record<string, number | string> }> // alumno → area|competencia
  horarios: VersionHorario[]
  borradores: Record<string, BorradorHorario> // por sede; las de 2028 llevan @2028
  plan: Plan2028
  tareas: Tarea[]
  entregas: Record<string, Entrega> // tarea|alumno
  pagos: Record<string, PagoHecho> // alumno|cuota
  anulados: Record<string, string> // alumno|cuota → nota de crédito
  becas: Beca[]
  acuerdos: Acuerdo[]
  depositos: Deposito[]
  notasCredito: NotaCredito[]
  devoluciones: Devolucion[]
  cajas: Caja[]
  cobros: Cobro[]
  gestiones: GestionCobro[]
  recordatorios: Record<string, string>
  comunicados: Comunicado[]
  lecturas: Record<string, string> // comunicado|dni
  respuestas: Record<string, string> // comunicado|alumno en los permisos; comunicado|familia en lo demás
  firmas: Record<string, Firma> // comunicado|alumno
  visitas: Visita[]
  hilos: Hilo[]
  imagen: Record<string, { usos: string[]; fecha: string; por: string }> // alumno
  verPuesto: Record<string, { familia?: boolean; alumno?: boolean }> // alumno: si otras familias ven su nombre entre los primeros
  saltos: [string, string][] // tramos que la prueba pasó de golpe
  avisos: Aviso[]
  tramites: Tramite[]
  emitidos: Emitido[]
  exoneraciones: Exoneracion[]
  prorrogas: Prorroga[]
  reclamos: Reclamo[]
  incidencias: Incidencia[]
  meritos: Merito[]
  condicionales: Record<string, { fecha: string; motivo: string }>
  seguimientos: Seguimiento[]
  retornos: Record<string, string> // alumno ausente → desde cuándo vuelve
  salidas: SalidaAntes[]
  historias: Record<string, Historia> // alumno
  medicinas: Medicina[]
  dosis: Dosis[]
  accidentes: Accidente[]
  contagios: Contagio[]
  campanas: Campana[]
  botiquin: Record<string, { cantidad: number; vence?: string }> // sede|producto
  botiquinRevisado: Record<string, { fecha: string; por: string }> // sede
  recojos: Record<string, Recojo> // alumno: siempre; fecha|alumno: solo ese día
  restricciones: Restriccion[]
  retiros: Retiro[]
  salieron: Record<string, SalidaDia> // fecha|alumno
  esperas: Record<string, { hora: string; texto: string; por: string }[]> // fecha|alumno
  moviles: Movil[]
  /** fecha|sede → hora en que portería empezó la salida del día. Antes, solo se sale con un retiro aprobado */
  puertas: Record<string, string>
  siagieAsistencia: Record<string, string> // AAAA-MM|seccion
  atenciones: Atencion[]
  autorizados: Record<string, Autorizado[]>
  salud: Record<string, Salud>
  observaciones: Observacion[]
  colegiados: Colegiado[]
  metas: Partial<Record<IndicadorId, MetaIndicador>>
  mejoras: Mejora[]
  reportes: Reporte[]
  motivosRetiro: Record<string, string> // alumno: lo pide el Censo Educativo
  censos: Record<string, { fecha: string; por: string }> // matricula o resultado
  licencias: Licencia[]
  coberturas: Record<string, Cobertura> // fecha|seccion|hora
  /** Qué dejó preparado el titular para esa clase. */
  actividades: Record<string, string> // fecha|seccion|hora
  suplencias: Suplencia[]
  legajos: Record<string, Partial<Legajo>>
  regularizaciones: Regularizacion[]
  partes: Record<string, { fecha: string; por: string }> // AAAA-MM: asistencia del personal ya enviada
  marcaciones: Record<string, { entrada?: string; salida?: string }> // dni|fecha
  reservas: Reserva[]
  prestamos: Prestamo[]
  colaLibros: { libro: string; alumno: string; fecha: string }[]
  librosNuevos: Libro[]
  ejemplares: Record<string, number> // sede|libro: los que se sumaron
  retirados: Record<string, number[]> // sede|libro: ejemplares perdidos o sin arreglo
  porReparar: Record<string, number[]> // sede|libro
  recomendados: { id: string; seccion: string; libro: string; motivo: string; por: string; fecha: string }[]
  devueltos: Record<string, string> // préstamo simulado que se cerró en el mostrador
  textosPrestados: Record<string, TextoPrestado> // alumno|texto
  pedidosTexto: PedidoTexto[]
  banco: Record<string, Record<Condicion, number>> // sede|texto: con qué empezó 2028
  donados: Record<string, number> // sede|texto
  devolucionTextos: Record<string, { fecha: string; por: string }> // seccion
  restaurados: Record<string, number> // sede|texto
  bajaTextos: Record<string, { fecha: string; n: number }> // sede|texto
  siagieTextos: Record<string, string> // seccion
  textosUgel: Record<string, string> // sede: cuándo se reportó lo que falta y lo que sobra
  bienes: Record<string, Partial<Bien>>
  bienesNuevos: Bien[]
  averias: Averia[]
  bajas: Baja[]
  inventarios: Toma[]
  saldos: Record<string, number>
  limites: Record<string, number> // tope de gasto por día en el kiosko
  bloqueos: Record<string, string[]> // alumno: productos que su familia no permite
  menus: Record<string, MenuDia> // fecha: cambios al menú de siempre
  almuerzos: Record<string, Almuerzo> // fecha|alumno
  productos: Producto[]
  concesion: { empresa: string; contrato: string; sanidad: string; manipulacion: string; fumigacion: string } // hasta cuándo vale cada uno
  supervisiones: Supervision[]
  quejasComida: QuejaComida[]
  caes: Cae[]
  entregasPae: Record<string, EntregaPae> // fecha|nivel
  consumoPae: Record<string, { n: number; por: string }> // fecha|seccion
  viajes: Record<string, Viaje> // fecha|movilidad|ida o vuelta
  noVan: Record<string, string> // fecha|alumno|ida o vuelta: motivo
  pedidosMovil: PedidoMovil[]
  movimientos: Movimiento[]
  ordenTemas: Record<string, string[]> // seccion: en qué orden van los talleres de tutoría, si su tutor lo cambió
  sesiones: Record<string, { fecha: string; por: string; tema: string; otro?: string; nota?: string }> // seccion|lunes de esa semana
  temasPedidos: Record<string, string[]> // alumno: de qué quiere conversar en tutoría
  conversaciones: Conversacion[]
  casosPsico: CasoPsico[]
  pedagogicos: Pedagogico[]
  planes: PlanPersonal[]
  saei: Saei | null
}
/** `grave`: puede poner en riesgo su vida. `plan`: qué hacer en una crisis. `limite`: lo que no puede hacer. `confirmada`: cuándo la revisó la familia. */
export interface Salud { sangre: string; alergias: string; condiciones: string; seguro: string; emergencia: string; grave?: boolean; plan?: string; limite?: string; centro?: string; confirmada?: string }
