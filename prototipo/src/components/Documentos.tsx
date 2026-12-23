// Documentos que emite el colegio. Se arman con los datos del sistema y se pueden copiar o imprimir.
import { useRef, type ReactNode } from 'react'
import { Button, toast } from '@heroui/react'
import { Copy, Printer } from 'lucide-react'
import { useApp } from '../store'
import { BLOQUES_LECTIVOS, FERIADOS, PERIODOS, diaSemana, enLetras, enumerar, fechaCorta, fechaDoc, fechaMedia, hora12, lectivosEntre, mayus, miles, nombreMes, soles, sumarDias } from '../dominio/base'
import { CONDUCTA, GRADO, GRADOS, NIVELES, NIVEL_NOMBRE, empleado } from '../dominio/catalogo'
import { NIVEL, RUBRICAS, nombreObserva, promedio as promedioRubricas, visitaPor } from '../dominio/acompana'
import { trayectoria } from '../dominio/apertura'
import { hojaMensual } from '../dominio/asistencia'
import { sinNombres } from '../dominio/disciplina'
import { FALTAS, MEDIDAS, faltaPor, protocoloPor } from '../dominio/faltas'
import { TIPO_BECA, estadoAcuerdo } from '../dominio/pagos'
import { horasSemana, legajoDe } from '../dominio/personal'
import { atenciones } from '../dominio/salud'
import { historico } from '../dominio/plan'
import { permisos } from '../dominio/visitas'
import {
  FECHAS_2028, LETRA_TEXTO, NE, SITUACION, aPagar, alumnoActual, alumnoPor, anualArea, apoderadoPor, areasCierre, areasDe, cierreDe, comentarioDe, conductaAnual, cuotas, dondeEstudia, lista, nombreCorto, nombreLista, nombrePeriodo, notaAnual, notaArea, notaConducta, notaDe,
  periodos, promedio, resumenAsistencia, saludDe, seccionPor, secciones2028, siguienteDe, sumar, situacionDe, vacantes, versionLibreta,
} from '../dominio/reglas'
import type { Clase } from '../dominio/reglas'
import * as R from '../dominio/reportes'
import * as T from '../dominio/textos'
import * as N from '../dominio/bienes'
import * as C from '../dominio/comedor'
import * as M from '../dominio/movilidad'
import * as Q from '../dominio/tramites'
import * as I from '../dominio/inclusion'
import { casoPor } from '../dominio/tutoria'
import { docsMovil } from '../dominio/recojo'
import type { Firmas, Gravedad, Nivel, QuienFirma, Reclamo, Reporte, TipoBarrera } from '../dominio/tipos'
import { QrEjemplo } from './QrEjemplo'
import { Leyenda, Semana } from './Semana'
import { Hoja, Nota } from './ui'

/** Con `archivo`, el documento se arma con los datos de 2027. */
export type Doc = { archivo?: boolean } & (
  | { tipo: 'constancia-matricula' | 'constancia-estudios' | 'certificado' | 'merito' | 'ficha-matricula'; alumno: string; codigo?: string }
  | { tipo: 'resolucion'; codigo: string }
  | { tipo: 'mis-datos'; codigo: string }
  | { tipo: 'resolucion-traslado'; alumno: string }
  | { tipo: 'libreta'; alumno: string; periodo: number }
  | { tipo: 'consolidado'; seccion: string; periodo: number }
  | { tipo: 'informacion-2028' }
  | { tipo: 'horario'; titulo: string; detalle: string; dias: Clase[][]; de: 'seccion' | 'docente' }
  | { tipo: 'boleta'; alumno: string; cuota: string }
  | { tipo: 'nota-credito'; numero: string }
  | { tipo: 'estado-cuenta'; alumno: string }
  | { tipo: 'carta-cobranza'; alumno: string }
  | { tipo: 'acuerdo'; id: string }
  | { tipo: 'beca'; id: string }
  | { tipo: 'devolucion'; id: string }
  | { tipo: 'acta-caso'; id: string; para?: string }
  | { tipo: 'normas-disciplina' }
  | { tipo: 'asistencia-mes'; seccion: string; mes: number }
  | { tipo: 'calendario' }
  | { tipo: 'permiso-visita'; comunicado: string; alumno: string }
  | { tipo: 'relacion-visita'; id: string }
  | { tipo: 'golpe-cabeza'; atencion: string }
  | { tipo: 'constancia-trabajo'; dni: string }
  | { tipo: 'ficha-observacion'; id: string }
  | { tipo: 'informe'; r: Reporte }
  | { tipo: 'reporte-texto'; alumno: string; texto: string }
  | { tipo: 'ficha-banco'; sede: string }
  | { tipo: 'ficha-baja'; id: string }
  | { tipo: 'acta-inventario'; id: string }
  | { tipo: 'acta-supervision'; id: string }
  | { tipo: 'acta-raciones'; fecha: string; nivel: Nivel }
  | { tipo: 'relacion-movilidad'; id: string }
  | { tipo: 'contrato-suplencia'; dni: string }
  | { tipo: 'accidente'; id: string }
  | { tipo: 'trayectoria'; alumno: string }
  | { tipo: 'reclamo'; reclamo: Reclamo }
  | { tipo: 'informe-pedagogico'; id: string }
  | { tipo: 'plan-personal'; alumno: string; id?: string }
  | { tipo: 'derivacion'; id: string }
)

const TITULO = {
  'constancia-matricula': 'Constancia de matrícula', 'constancia-estudios': 'Constancia de estudios', certificado: 'Certificado de estudios', merito: 'Constancia de orden de mérito', resolucion: 'Resolución directoral', 'mis-datos': 'Datos que guarda el colegio', 'resolucion-traslado': 'Resolución de traslado', 'ficha-matricula': 'Ficha única de matrícula',
  'informe-pedagogico': 'Informe pedagógico', 'plan-personal': 'Plan educativo personalizado', derivacion: 'Ficha de derivación', libreta: 'Informe de progreso', informe: 'Informe de gestión', 'reporte-texto': 'Reporte de pérdida de textos', 'ficha-banco': 'Ficha resumen del Banco del Libro', 'ficha-baja': 'Ficha de baja', 'acta-inventario': 'Acta de inventario', 'acta-supervision': 'Acta de supervisión', 'acta-raciones': 'Acta de entrega y recepción', 'relacion-movilidad': 'Relación de alumnos', consolidado: 'Consolidado de notas', horario: 'Horario semanal', 'informacion-2028': 'Información del año 2028', boleta: 'Comprobante electrónico', 'nota-credito': 'Nota de crédito electrónica', 'estado-cuenta': 'Estado de cuenta', 'carta-cobranza': 'Carta de cobranza', acuerdo: 'Acuerdo de pago', beca: 'Resolución de beca', devolucion: 'Devolución', 'acta-caso': 'Registro de convivencia', 'normas-disciplina': 'Normas de disciplina', 'asistencia-mes': 'Registro de asistencia', reclamo: 'Hoja de reclamación', calendario: 'Calendario escolar 2028', trayectoria: 'Trayectoria del estudiante', 'permiso-visita': 'Permiso firmado', 'relacion-visita': 'Relación de participantes', 'golpe-cabeza': 'Qué vigilar en casa', accidente: 'Registro de accidente', 'constancia-trabajo': 'Constancia de trabajo', 'ficha-observacion': 'Ficha de la visita', 'contrato-suplencia': 'Contrato de suplencia',
}
const Linea = ({ k, v }: { k: string; v: ReactNode }) => <p className="flex justify-between gap-4 border-b border-dashed border-separator py-1"><span className="min-w-0 text-muted">{k}</span><span className="max-w-[65%] shrink-0 text-right font-semibold">{v || '—'}</span></p>

const Parte = ({ t, children }: { t: string; children: ReactNode }) => <section className="mt-3"><p className="font-bold">{t}</p>{children}</section>

export function Documento({ doc, cerrar }: { doc: Doc | null; cerrar: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(ref.current?.innerText ?? '')
      toast.success('Documento copiado')
    } catch {
      toast.warning('El navegador no permitió copiar')
    }
  }
  // Dentro del visor de Claude no se puede imprimir; en el archivo HTML sí.
  const imprime = window.self === window.top
  return (
    <Hoja
      abierta={!!doc}
      cerrar={cerrar}
      titulo={doc ? TITULO[doc.tipo] : ''}
      pie={
        <>
          <Button variant="secondary" size="lg" className="flex-1" onPress={copiar}><Copy className="size-5" /> Copiar</Button>
          {imprime && <Button size="lg" className="flex-1" onPress={() => window.print()}><Printer className="size-5" /> Imprimir</Button>}
        </>
      }
    >
      {doc && <div ref={ref} className="papel rounded-2xl border border-border bg-white p-4 text-[13px] leading-relaxed"><Contenido doc={doc} /></div>}
    </Hoja>
  )
}

function Contenido({ doc }: { doc: Doc }) {
  const { d: actual, nombreColegio } = useApp()
  // Lo que se pide de 2027 cuando ya empezó 2028 sale del archivo, tal como quedó
  const d = actual.previo && (doc.archivo || doc.tipo === 'informacion-2028' || (['certificado', 'ficha-matricula', 'constancia-matricula', 'constancia-estudios', 'merito'].includes(doc.tipo) && 'alumno' in doc && !alumnoActual(actual, doc.alumno))) ? actual.previo : actual
  const cab = (sub?: string) => (
    <div className="mb-3 border-b-2 border-accent pb-2">
      {actual.config.logo && <img src={actual.config.logo} alt="" className="float-right ml-3 max-h-14 max-w-20" />}
      <p className="text-base font-extrabold">{nombreColegio}</p>
      <p className="text-muted">{sub ?? `Año escolar ${d.anio}`}</p>
      <p className="mt-1 inline-block rounded bg-coral-100 px-1.5 text-[11px] font-bold text-coral-700">Versión de prueba · sin valor oficial</p>
    </div>
  )
  const firma = (dni: string) => { const e = empleado(dni)!; return <p className="mt-6 text-center"><span className="mx-auto mb-1 block w-40 border-t border-ink" />{e.nombres} {e.apellidos}<br /><span className="text-muted">{e.cargo}</span></p> }

  if (doc.tipo === 'reclamo') {
    const r = doc.reclamo
    return <>{cab('Libro de Reclamaciones virtual')}<Linea k="Código" v={r.codigo} /><Linea k="Tipo" v={r.tipo} /><Linea k="Fecha" v={fechaDoc(r.fecha)} /><Linea k="Presenta" v={`${r.nombre} · DNI ${r.dni}`} />{r.monto && <Linea k="Monto reclamado" v={soles(Number(r.monto))} />}<p className="mt-2"><b>Detalle:</b> {r.detalle}</p><p className="mt-1"><b>Pedido:</b> {r.pedido}</p><Linea k="Responder hasta" v={fechaDoc(r.limite)} />{r.respuesta && <p className="mt-2"><b>Respuesta ({fechaDoc(r.respondido!)}):</b> {r.respuesta}</p>}</>
  }
  if (doc.tipo === 'informacion-2028') {
    const p = d.plan
    const privada = d.config.gestion === 'privada'
    const niveles = NIVELES.filter((n) => d.config.niveles[n])
    const secs = secciones2028(d)
    const aforos = (n: Nivel) => [...new Set(secs.filter((s) => GRADO[s.grado].nivel === n).map((s) => s.aforo))].sort((x, y) => x - y).join(' o ')
    return (
      <>
        {cab('Año escolar 2028')}
        <p className="text-muted">{p.informado ? `Entregada a las familias el ${fechaDoc(p.informado)}` : 'Borrador: aún no se entrega a las familias'}</p>
        <Parte t="Reglamento interno"><p>{p.reglamento || 'Por adjuntar'}</p></Parte>
        {privada && (
          <>
            <Parte t="Costos"><table className="w-full"><thead><tr className="text-left text-xs text-muted"><th>Nivel</th><th className="text-right">Matrícula</th><th className="text-right">Pensión</th></tr></thead><tbody>{niveles.map((n) => <tr key={n} className="border-t border-dashed border-separator"><td className="py-0.5">{NIVEL_NOMBRE[n]}</td><td className="text-right font-semibold tabular">{soles(p.costos.matricula[n])}</td><td className="text-right font-semibold tabular">{soles(p.costos.pension[n])}</td></tr>)}</tbody></table><Linea k="Cuota de ingreso" v={soles(p.costos.ingreso)} /><p className="mt-1 text-xs">La matrícula se paga al matricularse. Son 10 pensiones, de marzo a diciembre, y cada una vence el último día de su mes; la de diciembre, el último día de clases. La cuota de ingreso se paga una sola vez; su devolución sigue el reglamento de la Ley 26549. {p.costosInformados ? `Montos informados el ${fechaDoc(p.costosInformados)}.` : 'Montos por informar.'}</p></Parte>
            <Parte t="Costos de los últimos cinco años"><table className="w-full text-xs"><thead><tr className="text-left text-muted"><th>Año</th>{niveles.map((n) => <th key={n} className="text-right">{NIVEL_NOMBRE[n]}</th>)}<th className="text-right">Ingreso</th></tr></thead><tbody>{historico(d, niveles[0]).map((h, i) => <tr key={h.anio} className="border-t border-dashed border-separator"><td>{h.anio}</td>{niveles.map((n) => <td key={n} className="text-right tabular">{historico(d, n)[i].pension}</td>)}<td className="text-right tabular">{h.ingreso}</td></tr>)}</tbody></table><p className="mt-1 text-xs text-muted">En soles. La matrícula costó lo mismo que una pensión.</p></Parte>
            <Parte t="Pagos atrasados"><p>{p.interes ? 'Se cobra solo el interés legal.' : 'No se cobra interés.'} Quien debe pensiones no puede reservar el año siguiente, salvo que tenga un acuerdo de pago al día.</p></Parte>
            <Parte t="Certificados de estudios"><p>{p.retiene ? 'El colegio retiene los certificados de los periodos no pagados.' : 'El colegio no retiene certificados por deuda.'}</p></Parte>
          </>
        )}
        <Parte t="Vacantes"><table className="w-full text-xs"><thead><tr className="text-left text-muted"><th>Grado</th>{d.config.sedes.map((s) => <th key={s.id} className="text-right">{s.nombre.replace('Sede ', '')}</th>)}</tr></thead><tbody>{GRADOS.filter((g) => d.config.niveles[g.nivel]).map((g) => <tr key={g.id} className="border-t border-dashed border-separator"><td>{g.nivel === 'inicial' ? g.nombre : g.nombre.replace(' de ', ' ')}</td>{d.config.sedes.map((s) => { const v = vacantes(d, 2028, s.id, g.id); return <td key={s.id} className="text-right tabular">{v.libres + v.inclusion}</td> })}</tr>)}</tbody></table><p className="mt-1 text-xs">Incluye 2 por aula reservadas para estudiantes con discapacidad. Se postula en la web o en secretaría con el DNI del alumno y del apoderado.</p></Parte>
        <Parte t="Matrícula"><p>Desde el {fechaDoc(privada ? p.matricula : FECHAS_2028.matriculaPublica)}.</p></Parte>
        <Parte t="Plan curricular"><p>Currículo Nacional: 30 horas semanales en inicial y primaria, y 35 en secundaria, con tutoría y horas de refuerzo.</p></Parte>
        <Parte t="Evaluación y asistencia"><p>Inicial y 1.° de primaria con AD, A, B y C; desde 2.° de primaria, de 0 a 20. La libreta se entrega al cerrar cada {d.config.periodo}. La asistencia se toma a diario y se avisa a la familia.</p></Parte>
        <Parte t="Calendario y horario"><p>Inicio el {fechaDoc(FECHAS_2028.inicio)} (provisional, hasta que salga la norma del año escolar 2028). Clases de lunes a viernes, de 8:00 a 12:50 en inicial y primaria y hasta la 1:35 p. m. en secundaria.</p></Parte>
        <Parte t="Máximo de estudiantes por aula">{niveles.map((n) => <Linea key={n} k={NIVEL_NOMBRE[n]} v={aforos(n)} />)}</Parte>
        <Parte t="Servicios de apoyo"><p>{p.servicios}</p></Parte>
        <Parte t="Autorización"><p>{p.resolucion}</p></Parte>
        {privada && <Parte t="Promotor"><p>{p.promotor}</p></Parte>}
        {firma('99300002')}
      </>
    )
  }
  if (doc.tipo === 'reporte-texto') {
    const a = alumnoPor(d, doc.alumno)!
    const t = T.textoPor(d, doc.texto)
    const x = T.textoDe(d, a, t)
    const r = x?.reporte
    if (!x || !r) return null
    const s = seccionPor(d, a.seccion)!
    return <>{cab('Banco del Libro · anexo 5')}<Linea k="Estudiante" v={nombreLista(a)} /><Linea k="Grado y sección" v={dondeEstudia(d, a)} /><Linea k="Sede" v={d.config.sedes.find((y) => y.id === s.sede)?.nombre} /><Linea k="Área curricular" v={t.area} /><Linea k="Código del texto" v={r.antes ?? x.codigo} /><Linea k="Motivo" v={r.que === 'pérdida' ? 'Se perdió' : 'Deterioro irreparable'} /><Linea k="Fecha" v={fechaDoc(r.fecha)} /><p className="mt-3 font-bold">Qué pasó</p><p>{r.texto}</p>{r.antes && <p className="mt-2">Se entregó otro ejemplar, código {x.codigo}.</p>}<p className="mt-6 text-center"><span className="mx-auto mb-1 block w-40 border-t border-ink" />{r.firma}<br /><span className="text-muted">Madre, padre o apoderado</span></p>{r.direccion ? firma('99300002') : <p className="mt-3 text-center text-muted">Falta la firma de dirección</p>}</>
  }
  if (doc.tipo === 'ficha-banco') {
    const l = T.ficha(d, doc.sede)
    return (
      <>
        {cab(`Estado del Banco del Libro ${d.anio} · ${d.config.sedes.find((y) => y.id === doc.sede)?.nombre}`)}
        <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b border-ink text-left"><th className="py-1">Texto</th>{['Total', 'A', 'B', 'C', 'D', 'No volvió', 'En uso'].map((h) => <th key={h} className="px-1 text-right">{h}</th>)}</tr></thead><tbody>{l.map((f) => <tr key={f.t.id} className="border-b border-dashed border-separator"><td className="py-1 pr-1">{f.t.area}, <span className="whitespace-nowrap">{GRADO[f.t.grado].corto} {GRADO[f.t.grado].nivel}</span></td>{[f.total, f.A, f.B, f.C, f.D, f.perdidos, f.enUso].map((n, i) => <td key={i} className="px-1 text-right tabular">{n}</td>)}</tr>)}</tbody></table></div>
        <p className="mt-2 text-xs text-muted">{T.CONDICIONES.map((c) => `${c}: ${T.CONDICION[c].que.toLowerCase()}`).join('. ')}.</p>
        {firma('99300002')}
      </>
    )
  }
  if (doc.tipo === 'ficha-baja') {
    const x = N.bajas(d).find((y) => y.id === doc.id)!
    const b = N.bienPor(d, x.bien)!
    return <>{cab(`Ficha de descripción del bien · ${N.tipoBien(b.tipo).raee ? 'aparato electrónico' : 'mobiliario y otros'}`)}<Linea k="Bien" v={N.nombreBien(b)} /><Linea k="Código" v={b.codigo} /><Linea k="Serie" v={b.serie} /><Linea k="Ubicación" v={`${b.lugar}, ${d.config.sedes.find((y) => y.id === b.sede)?.nombre}`} /><Linea k="Origen" v={`${b.origen}, ${b.anio}`} /><Linea k="Causal" v={N.causal(x.causal).t} /><Linea k="Documento" v={x.informe} /><Linea k="Estado" v={{ pedida: 'Por revisar', ugel: 'En la UGEL', aprobada: 'Aprobada', rechazada: 'No aprobada' }[x.estado]} /><p className="mt-3 font-bold">Sustento</p><p>{x.sustento}</p>{firma('99300002')}</>
  }
  if (doc.tipo === 'acta-inventario') {
    const t = d.inventarios.find((y) => y.id === doc.id)!
    const r = N.resultadoToma(d, t)
    const fila = (c: string) => { const b = N.bienPor(d, c)!; return <li key={c}>{N.nombreBien(b)}, {c}, {b.lugar}</li> }
    return <>{cab(`Toma de inventario · ${d.config.sedes.find((y) => y.id === t.sede)?.nombre}`)}<Linea k="Empezó" v={fechaDoc(t.abre)} /><Linea k="Se cerró" v={t.cierra ? fechaDoc(t.cierra) : ''} /><Linea k="Lugares contados" v={Object.keys(t.lugares).length} /><p className="mt-3 font-bold">Resumen</p>{N.resumenBienes(d, t.sede).map((x) => <Linea key={x.t.id} k={x.t.varios} v={`${miles(x.sirven)} de ${miles(x.hay)} funcionan`} />)}{([['No se encontraron', r.faltan], ['No funcionan', r.malos]] as const).map(([k, l]) => <div key={k}><p className="mt-3 font-bold">{k} ({l.length})</p>{l.length ? <ul className="list-disc pl-5">{l.map(fila)}</ul> : <p>Ninguno</p>}</div>)}{r.sobran.length > 0 && <><p className="mt-3 font-bold">Sin registrar</p><ul className="list-disc pl-5">{r.sobran.map((x) => <li key={x.lugar}>{x.lugar}: {x.que}</li>)}</ul></>}{firma('99300002')}</>
  }
  if (doc.tipo === 'acta-supervision') {
    const s = d.supervisiones.find((y) => y.id === doc.id)!
    return <>{cab('Supervisión de quiosco, cafetería y comedor escolar')}<Linea k="Fecha" v={fechaDoc(s.fecha)} /><Linea k="Motivo" v={mayus(s.tipo)} /><Linea k="Concesión" v={d.concesion.empresa} /><Linea k="Contrato hasta" v={fechaDoc(d.concesion.contrato)} /><Linea k="Acompaña" v={s.con} /><p className="mt-3 font-bold">Lo que se revisó</p>{C.REVISION.map((x) => <Linea key={x.id} k={x.t} v={s.faltan.includes(x.id) ? 'No cumple' : 'Cumple'} />)}{s.obs && <><p className="mt-3 font-bold">Observaciones</p><p>{s.obs}</p></>}{s.plazo && <p className="mt-1">Se corrige hasta el {fechaDoc(s.plazo)}.</p>}{s.respuesta && <><p className="mt-3 font-bold">Respuesta del {fechaDoc(s.respuesta.fecha)}</p><p>{s.respuesta.texto}</p></>}{s.cierra && <p className="mt-3 font-bold">Cerrada el {fechaDoc(s.cierra)}</p>}{firma('99300002')}{firma(C.COMEDOR)}</>
  }
  if (doc.tipo === 'acta-raciones') {
    const e = C.entregaHoy(d, doc.nivel, doc.fecha)!
    const f = C.firmasPae(d, doc.nivel, doc.fecha)
    return <>{cab(`Programa de Alimentación Escolar · ${NIVEL_NOMBRE[doc.nivel]}`)}<Linea k="Fecha y hora" v={`${fechaDoc(doc.fecha)}, ${hora12(e.hora)}`} /><Linea k="Hora acordada" v={C.HORA_PAE} /><Linea k="Alimentos" v={C.racionDe(doc.fecha)?.t} /><Linea k="Raciones" v={miles(e.raciones)} /><Linea k="Lote" v={e.lote} /><Linea k="Vencimiento" v={fechaDoc(e.vence)} /><Linea k="Resultado" v={mayus(e.estado)} />{e.motivos.length > 0 && <><p className="mt-3 font-bold">Observaciones</p><ul className="list-disc pl-5">{e.motivos.map((x) => <li key={x}>{x}</li>)}</ul></>}{e.retiran && <p className="mt-2">El programa retira el lote hasta el {fechaDoc(e.retiran)}.</p>}<p className="mt-3 font-bold">Firman por el comité</p>{f[0].n > 0 && <p>En ausencia de {f[0].n > 1 ? 'la presidencia y la secretaría' : 'la presidencia'}.</p>}{f.map((x, i) => <p key={x.nombre} className="mt-6 text-center"><span className="mx-auto mb-1 block w-40 border-t border-ink" />{x.nombre}<br /><span className="text-muted">{x.cargo}{i ? ', presente' : ''}</span></p>)}</>
  }
  if (doc.tipo === 'relacion-movilidad') {
    const m = d.moviles.find((y) => y.id === doc.id)!
    return <>{cab(`Movilidad ${m.placa} · ${m.ruta}`)}<Linea k="Conductor" v={`${m.conductor}, DNI ${m.dni}`} /><Linea k="Acompañante" v={m.auxiliar} /><Linea k="Celular" v={m.celular} /><Linea k="Asientos con cinturón" v={m.asientos} />{docsMovil(d, m).map((x) => <Linea key={x.id} k={x.t} v={`Hasta el ${fechaDoc(x.vence)}`} />)}{m.paraderos.map((p) => <div key={p.id}><p className="mt-3 font-bold">{p.nombre}</p><p className="text-muted">Ida {p.ida} · vuelta {p.vuelta}</p><ul className="list-disc pl-5">{Object.entries(m.en).filter(([, x]) => x.paradero === p.id).map(([id, x]) => { const a = alumnoPor(d, id)!; const f = apoderadoPor(d, a.apoderado)!; return <li key={id}>{nombreLista(a)}, {dondeEstudia(d, a)}. {M.TRAMOS.find((y) => y.id === x.tramo)!.t}. {nombreCorto(f)}, {f.celular}</li> })}</ul></div>)}</>
  }
  if (doc.tipo === 'resolucion') {
    const t = d.tramites.find((y) => y.codigo === doc.codigo)!
    const al = alumnoPor(d, t.alumno)!
    const x = t.datos!
    return <>{cab(t.resolucion)}<p>Visto el pedido {t.codigo} de la familia de <b>{al.nombres} {al.apellidos}</b>, de {dondeEstudia(d, al)}{t.archivo ? `, con el documento ${t.archivo}` : ''}.</p><p className="mt-3 font-bold">Se resuelve</p>{t.tipo === 'exoneracion' ? <><p>Exonerar{x.tipo === 'parcial' ? ' en parte' : ''} de las competencias de {x.area}{x.tipo === 'temporal' ? ` hasta el ${fechaDoc(x.hasta)}` : ` en ${d.exoneraciones.find((e) => e.resolucion === t.resolucion)?.anio ?? d.anio}`} y registrarlo en SIAGIE.</p><p className="mt-2"><b>{x.tipo === 'parcial' ? 'Cómo participará:' : 'Actividad en esa hora, sin calificación:'}</b> {t.respuesta}</p></> : <><p>Autorizar que se {x.modo === 'adelantar' ? 'adelanten' : 'posterguen'} sus evaluaciones del {fechaDoc(x.desde)} al {fechaDoc(x.hasta)}, por {x.causa.toLowerCase()}, y registrar los resultados en SIAGIE.</p><p className="mt-2"><b>Cómo se le evaluará:</b> {t.respuesta}</p></>}{firma('99300002')}</>
  }
  if (doc.tipo === 'mis-datos') {
    const t = d.tramites.find((y) => y.codigo === doc.codigo)!
    const al = alumnoPor(d, t.alumno)!
    return <>{cab('Respuesta a un derecho sobre datos personales')}<Linea k="Pedido" v={t.codigo} /><Linea k="Estudiante" v={`${al.nombres} ${al.apellidos}`} /><Linea k="Pide" v={Q.DERECHOS.find((y) => y.id === t.datos!.derecho)?.t} /><p className="mt-3 font-bold">Respuesta</p><p>{t.respuesta}</p>{t.datos!.derecho === 'acceso' && Q.datosGuardados(d, al).map((y) => <div key={y.t} className="mt-3 break-inside-avoid"><p className="font-bold">{y.t}</p><p>{y.que}.</p><p className="text-muted">Lo ve: {y.ve}.</p></div>)}{firma('99300002')}</>
  }
  if (doc.tipo === 'informe') {
    const r = doc.r
    const todo = r.para === 'promotoria'
    return (
      <>
        {cab(`Informe del ${R.esAnio(d, r.per) ? `año ${d.anio}` : `${R.nombreRango(d, r.per)} ${d.anio}`}`)}
        <Linea k="Código" v={`${r.id === 'borrador' ? 'Borrador' : r.codigo}${r.version > 1 ? `, versión ${r.version}` : ''}`} /><Linea k="Para" v={R.nombrePublico(d, r.para)} /><Linea k="Alcance" v={r.sede === 'todas' ? 'Todo el colegio' : d.config.sedes.find((s) => s.id === r.sede)?.nombre} /><Linea k="Periodo" v={`${fechaDoc(R.rango(d, r.per).desde)} al ${fechaDoc(r.corte)}`} /><Linea k="Fecha" v={fechaDoc(r.fecha)} />
        {r.preliminar && <p className="mt-2 font-bold">Preliminar: todavía no se cierran todas las notas.</p>}
        {r.motivo && <p className="mt-2"><b>Qué cambia:</b> {r.motivo}</p>}
        {r.mensaje && <p className="mt-3 whitespace-pre-line">{r.mensaje}</p>}
        {r.principal.length > 0 && <><p className="mt-3 font-bold">Lo principal</p><ul className="list-disc pl-5">{r.principal.map((x) => <li key={x.texto}><b>{x.bien ? 'Va bien.' : 'Por mejorar.'}</b> {x.texto}</li>)}</ul></>}
        {R.COMPROMISOS.map((c) => {
          const l = r.cifras.filter((x) => R.indicador(x.id).c === c.id)
          return l.length > 0 && (
            <section key={c.id} className="mt-3 break-inside-avoid"><p className="font-bold">{c.t}</p>{todo && <p className="text-xs text-muted">Compromiso de gestión escolar {c.id}: {c.oficial.toLowerCase()}</p>}
              <table className="mt-1 w-full text-xs"><thead><tr className="border-b border-ink text-left"><th className="py-1">Indicador</th><th className="px-1 text-right">Resultado</th><th className="px-1 text-right">Meta</th><th className="pl-1 text-right">Antes</th></tr></thead>
                <tbody>{l.map((x) => <tr key={x.id} className="border-b border-dashed border-separator align-top"><td className="py-1 pr-2">{R.indicador(x.id).t}<span className="block text-muted">{x.num < 0 ? 'No se detalla para cuidar a los estudiantes' : `${R.ESTADO_META[x.estado]}${todo ? ` · ${miles(Math.round(x.num))} de ${miles(Math.round(x.den))} ${R.indicador(x.id).de}` : ''}`}</span></td><td className="px-1 text-right font-bold tabular">{x.num < 0 ? 'Menos de 5' : R.conPct(x.v)}</td><td className="px-1 text-right tabular">{R.conPct(x.meta)}</td><td className="pl-1 text-right tabular">{x.antes === undefined || x.num < 0 ? '—' : R.conPct(x.antes)}</td></tr>)}</tbody></table>
            </section>
          )
        })}
        {r.cifras.some((x) => x.contra) && <p className="mt-1 text-xs text-muted">Antes: {r.cifras.find((x) => x.contra)!.contra!.length > 4 ? `el ${r.cifras.find((x) => x.contra)!.contra}` : `resultado de ${r.cifras.find((x) => x.contra)!.contra}`}.{r.cifras.some((x) => R.otraEscala(d, x.id, x.contra)) ? ' En 2026 se calificaba con letras: la comparación de notas solo orienta.' : ''}</p>}
        {r.mejoras.length > 0 && <section className="mt-3 break-inside-avoid"><p className="font-bold">Qué haremos</p><table className="mt-1 w-full text-xs"><thead><tr className="border-b border-ink text-left"><th className="py-1">Acción</th><th className="px-1">A cargo</th><th className="pl-1 text-right">Hasta</th></tr></thead><tbody>{r.mejoras.map((x) => <tr key={x.que} className="border-b border-dashed border-separator align-top"><td className="py-1 pr-2">{x.que}{x.estado === 'hecha' && <span className="block text-muted">Hecha</span>}</td><td className="px-1">{x.quien}</td><td className="whitespace-nowrap pl-2 text-right">{fechaCorta(x.hasta)}</td></tr>)}</tbody></table></section>}
        {firma('99300002')}
      </>
    )
  }
  if (doc.tipo === 'horario') return <>{cab(doc.detalle)}<p className="mb-2 text-base font-bold">{doc.titulo}</p><Semana dias={doc.dias} de={doc.de} /><Leyenda dias={doc.dias} />{firma('99300002')}</>
  if (doc.tipo === 'consolidado') {
    const s = seccionPor(d, doc.seccion)!
    const cols = areasCierre(s)
    const fin = doc.periodo === periodos(d).length - 1
    const cierre = cierreDe(d, doc.periodo, s.id)
    return (
      <>
        {cab(`${nombrePeriodo(d, doc.periodo)} ${d.anio} · ${GRADO[s.grado].nombre} ${GRADO[s.grado].nivel === 'inicial' ? s.nombre.replace(GRADO[s.grado].nombre, '').trim() : s.letra}`)}
        <p className="mb-2 text-muted">{cierre ? `Cerrado por ${cierre.por} el ${fechaDoc(cierre.fecha)}` : 'Preliminar: el periodo sigue abierto'}</p>
        <div className="overflow-x-auto"><table className="w-full text-xs">
          <thead><tr className="border-b border-ink text-left"><th className="sticky left-0 bg-white py-1 pr-2">Estudiante</th>{cols.map((c) => <th key={c.nombre} title={c.nombre} className="px-1 text-center">{c.corto}</th>)}{fin && cierre && <th className="px-1">Situación</th>}</tr></thead>
          <tbody>{lista(d, s.id).map((a, i) => <tr key={a.id} className="border-b border-dashed border-separator"><td className="sticky left-0 max-w-36 truncate bg-white py-1 pr-2">{i + 1}. {nombreLista(a)}</td>{cols.map((c) => { const v = c === CONDUCTA ? notaDe(d, a, doc.periodo, c.nombre, 0)?.v ?? null : notaArea(d, a, doc.periodo, c, false); return <td key={c.nombre} className={`px-1 text-center font-semibold tabular ${v === 'C' || (typeof v === 'number' && v < 11) ? 'text-coral-700' : ''}`}>{v ?? '–'}</td> })}{fin && cierre && <td className="whitespace-nowrap px-1">{SITUACION[situacionDe(d, a).estado].t}</td>}</tr>)}</tbody>
        </table></div>
        <p className="mt-2 text-xs text-muted">{cols.map((c) => `${c.corto}: ${c.nombre}`).join(' · ')}. NE: no evaluado.</p>
        {firma('99300002')}
      </>
    )
  }
  if (doc.tipo === 'asistencia-mes') {
    const s = seccionPor(d, doc.seccion)!
    const h = hojaMensual(d, doc.seccion, doc.mes)
    return (
      <>
        {cab(`${mayus(nombreMes(doc.mes))} de ${d.anio} · ${s.nombre}`)}
        <div className="overflow-x-auto"><table className="text-[10px]">
          <thead><tr className="border-b border-ink"><th className="sticky left-0 bg-white py-1 pr-2 text-left">Estudiante</th>{h.dias.map((f) => <th key={f} className="min-w-4 text-center tabular">{+f.slice(8)}</th>)}<th className="px-1">F</th><th className="px-1">J</th><th className="px-1">T</th></tr></thead>
          <tbody>{h.filas.map((x, i) => <tr key={x.a.id} className="border-b border-dashed border-separator"><td className="sticky left-0 max-w-32 truncate bg-white py-0.5 pr-2">{i + 1}. {nombreLista(x.a)}</td>{x.celdas.map((c, k) => <td key={k} className={`text-center font-semibold ${c === 'F' ? 'text-coral-700' : c === '•' ? 'text-muted' : ''}`}>{c}</td>)}<td className="px-1 text-center font-bold">{x.faltas}</td><td className="px-1 text-center">{x.justificadas}</td><td className="px-1 text-center">{x.tardanzas}</td></tr>)}</tbody>
        </table></div>
        <p className="mt-2 text-xs text-muted">• asistió · F falta · J falta justificada · T tardanza · U tardanza justificada · S suspensión</p>
        {firma(s.tutor)}
      </>
    )
  }
  if (doc.tipo === 'calendario') {
    const bloques = BLOQUES_LECTIVOS.filter((b) => b.desde > '2028')
    const ps = PERIODOS[2028][d.config.periodo]
    const feriados = Object.entries(FERIADOS).filter(([f]) => f >= bloques[0].desde && f <= bloques[1].hasta && diaSemana(f) % 6)
    return (
      <>
        {cab('Calendario escolar 2028')}
        <p className="font-bold">Clases</p>
        {bloques.map((b) => <Linea key={b.desde} k={`${fechaMedia(b.desde)} al ${fechaMedia(b.hasta)}`} v={`${lectivosEntre(b.desde, b.hasta).length} días`} />)}
        <p className="mt-3 font-bold">{d.config.periodo === 'bimestre' ? 'Bimestres' : 'Trimestres'}</p>
        {ps.map((p) => <Linea key={p.n} k={`${p.n} ${d.config.periodo}`} v={`${fechaMedia(p.desde)} al ${fechaMedia(p.hasta)}`} />)}
        <p className="mt-3 font-bold">Sin clases</p>
        <Linea k="Vacaciones de medio año" v={`${fechaMedia(sumarDias(bloques[0].hasta, 3))} al ${fechaMedia(sumarDias(bloques[1].desde, -3))}`} />
        {feriados.map(([f, t]) => <Linea key={f} k={t} v={fechaMedia(f)} />)}
        <p className="mt-3 text-muted">Fechas provisionales: el Ministerio de Educación todavía no publica la norma del año escolar 2028. Usa la estructura de 2027.</p>
      </>
    )
  }
  if (doc.tipo === 'permiso-visita') {
    const c = d.comunicados.find((x) => x.id === doc.comunicado)!
    const v = d.visitas.find((x) => x.id === c.visita)
    const f = d.firmas[`${c.id}|${doc.alumno}`]
    const a = alumnoPor(d, doc.alumno)!
    return (
      <>
        {cab(v ? 'Visita de estudio' : 'Permiso')}
        <p>Yo, <b>{f?.por}</b>, con DNI {f?.dni}, autorizo a <b>{a.nombres} {a.apellidos}</b>, con DNI {a.id}, {dondeEstudia(d, a)}, a participar en:</p>
        {v ? <div className="mt-2"><Linea k="Destino" v={v.destino} /><Linea k="Lugar" v={v.lugar} /><Linea k="Fecha" v={fechaDoc(v.fecha)} /><Linea k="Horario" v={`${v.sale} a ${v.regresa}`} /><Linea k="Traslado" v={v.traslado === 'pie' ? 'A pie' : v.proveedor} /><Linea k="A cargo de" v={enumerar([v.responsable, ...v.acompanan].map((x) => { const e = empleado(x)!; return `${e.nombres} ${e.apellidos.split(' ')[0]}` }))} /></div> : <p className="mt-2">{c.titulo}</p>}
        {v && <p className="mt-3"><b>Participa en:</b> {enumerar(v.actividades.filter((x) => !f?.sin?.includes(x)))}.{f?.sin?.length ? <> <b>No participa en:</b> {enumerar(f.sin)}.</> : ''}</p>}
        <p className="mt-3 text-muted">{f?.papel ? `Firmado en papel. Lo registró ${f.papel}` : 'Firmado desde la aplicación'} el {f && fechaDoc(f.fecha)}, a las {f?.hora} Se puede retirar hasta el {c.limite && fechaDoc(c.limite)}.</p>
      </>
    )
  }
  if (doc.tipo === 'golpe-cabeza') {
    const x = atenciones(d).find((y) => y.id === doc.atencion)!
    const a = alumnoPor(d, x.alumno)!
    return (
      <>
        {cab('Tópico')}
        <p><b>{a.nombres} {a.apellidos}</b> se golpeó la cabeza el {fechaDoc(x.fecha)}, a las {x.hora} {x.accion}</p>
        <p className="mt-3 font-bold">Qué vigilar durante las próximas 24 horas</p>
        <p className="mt-3 font-bold text-coral-700">Vaya a emergencia si aparece alguno de estos signos:</p>
        <ul className="mt-1 list-inside list-disc">{['Vomita más de una vez', 'Está muy somnoliento o cuesta que despierte', 'El dolor de cabeza aumenta', 'Está confundido, habla o camina raro', 'Tiene convulsiones o pierde el conocimiento', 'Le sale sangre o líquido claro por la nariz o los oídos'].map((y) => <li key={y}>{y}</li>)}</ul>
        <p className="mt-3">SAMU 106 · Bomberos 116. No le dé medicinas sin consultar a un médico.</p>
        <p className="mt-3 text-muted">Orientación general: no reemplaza la evaluación médica. Atendió {x.por ?? 'tópico'}.</p>
      </>
    )
  }
  if (doc.tipo === 'ficha-observacion') {
    const o = visitaPor(d, doc.id)!
    const e = empleado(o.docente)!
    return (
      <>
        {cab('Acompañamiento docente · confidencial')}
        <Linea k="Docente" v={`${e.nombres} ${e.apellidos}`} /><Linea k="Clase" v={`${seccionPor(d, o.seccion)?.nombre}, ${o.area}`} /><Linea k="Fecha" v={`${fechaDoc(o.fecha)}, ${o.inicio} a ${o.fin}`} /><Linea k="Estudiantes" v={`${o.involucrados} de ${o.presentes} involucrados`} /><Linea k="Visita" v={nombreObserva(o.observa)} />
        <p className="mt-3 font-bold">Desempeños</p>{RUBRICAS.map((r) => <Linea key={r.id} k={r.t} v={`Nivel ${NIVEL[o.niveles![r.id]].r}`} />)}<Linea k="Promedio" v={promedioRubricas(o.niveles).toFixed(1)} />
        <p className="mt-3 font-bold">Hechos observados</p><ul className="list-inside list-disc">{o.notas.map((n) => <li key={n.id}>{n.hora.replace(/ [ap]\. m\./, '')}. {n.texto}</li>)}</ul>
        <p className="mt-3"><b>Fortaleza:</b> {o.conversa!.fortaleza}</p>
        <p className="mt-3 font-bold">Compromisos</p><ul className="list-inside list-disc">{o.compromisos.map((c) => <li key={c.id}>{c.texto}, hasta el {fechaDoc(c.plazo)}</li>)}</ul>
        <p className="mt-3">Conversaron {o.conversa!.minutos} minutos el {fechaDoc(o.conversa!.fecha)}. {o.firma ? `El docente dio su conformidad el ${fechaDoc(o.firma.fecha)}.` : 'Falta la conformidad del docente.'}</p>
        <p className="mt-3 text-muted">Documento formativo, con las rúbricas del Minedu. No reemplaza la Evaluación del Desempeño Docente.</p>
        {firma('99300002')}
      </>
    )
  }
  if (doc.tipo === 'constancia-trabajo') {
    const e = empleado(doc.dni)!
    const c = legajoDe(d, doc.dni).contrato
    return (
      <>
        {cab('Constancia de trabajo')}
        <p>La dirección de {nombreColegio} deja constancia de que <b>{e.nombres} {e.apellidos}</b>, con DNI {e.dni}, trabaja en esta institución como <b>{e.cargo.charAt(0).toLowerCase() + e.cargo.slice(1)}</b>, desde el {fechaDoc(c.desde)}{c.hasta ? ` y hasta el ${fechaDoc(c.hasta)}` : ''}.</p>
        <p className="mt-3">Se expide a pedido de la persona interesada, el {fechaDoc(d.hoy)}.</p>
        {firma('99300002')}
      </>
    )
  }
  if (doc.tipo === 'contrato-suplencia') {
    const s = d.suplencias.find((x) => x.dni === doc.dni)!
    const t = empleado(s.titular)!
    return (
      <>
        {cab('Contrato de trabajo de suplencia')}
        <Linea k="Colegio" v={nombreColegio} /><Linea k="Suplente" v={`${s.nombres} ${s.apellidos}, DNI ${s.dni}`} /><Linea k="Puesto" v={t.cargo} /><Linea k="Jornada" v={`${horasSemana(d, s.titular) || horasSemana(d, s.dni)} horas de clase por semana${s.parcial ? ', a tiempo parcial' : ''}`} />
        <p className="mt-2"><b>Causa:</b> cubrir temporalmente a {t.nombres} {t.apellidos}, titular del puesto, que está con licencia.</p>
        <p className="mt-2"><b>Duración:</b> del {fechaDoc(s.desde)} al {fechaDoc(s.hasta)}. Termina cuando se reincorpora el titular, a quien se le reserva el puesto.</p>
        <p className="mt-2">{nombreColegio} registra a la persona contratada en la planilla electrónica desde su primer día de trabajo.</p>
        <p className="mt-2 text-muted">Resumen de prueba: el contrato real lo redacta el asesor legal, con la remuneración y los datos del empleador.</p>
        {firma('99300002')}
      </>
    )
  }
  if (doc.tipo === 'accidente') {
    const x = d.accidentes.find((y) => y.id === doc.id)!
    const a = alumnoPor(d, x.alumno)!
    return (
      <>
        {cab(`Registro de accidente ${x.codigo}`)}
        <Linea k="Estudiante" v={`${a.nombres} ${a.apellidos}`} /><Linea k="Grado y sección" v={dondeEstudia(d, a)} /><Linea k="Fecha y hora" v={`${fechaDoc(x.fecha)}, ${x.hora}`} /><Linea k="Lugar" v={x.lugar} />
        <p className="mt-2"><b>Qué pasó:</b> {x.que}</p>
        <p className="mt-2"><b>Aviso a la familia:</b> {x.llamadas.map((l) => `${fechaCorta(l.fecha)}, ${l.hora} ${l.texto}`).join(' ')}</p>
        {x.traslado && <p className="mt-2"><b>Traslado:</b> {x.traslado.medio} a {x.traslado.lugar}, con {x.traslado.acompana}. Seguro: {x.traslado.seguro}.</p>}
        <p className="mt-2"><b>Informe médico:</b> {x.informe}</p><p className="mt-2"><b>Qué se corrigió:</b> {x.medida?.texto}</p>
        {firma('99300002')}
      </>
    )
  }
  if (doc.tipo === 'relacion-visita') {
    const v = d.visitas.find((x) => x.id === doc.id)!
    const si = permisos(d, v).si
    return (
      <>
        {cab(`Visita de estudio ${v.codigo}`)}
        <Linea k="Destino" v={v.destino} /><Linea k="Fecha" v={fechaDoc(v.fecha)} /><Linea k="Traslado" v={v.traslado === 'pie' ? 'A pie' : v.proveedor} />
        <p className="mt-3 font-bold">Personal del colegio</p>{[v.responsable, ...v.acompanan].map((x) => { const e = empleado(x)!; return <Linea key={x} k={`${e.apellidos}, ${e.nombres}`} v={`DNI ${x}`} /> })}
        <p className="mt-3 font-bold">Estudiantes con permiso firmado ({si.length})</p>{si.map(({ a, sin }) => <Linea key={a.id} k={`${nombreLista(a)}${sin.length ? ` · sin ${enumerar(sin).toLowerCase()}` : ''}`} v={`DNI ${a.id}`} />)}
        <p className="mt-3 text-muted">El responsable la comprueba antes de subir y al regresar.</p>
      </>
    )
  }
  if (doc.tipo === 'trayectoria') {
    const t = trayectoria(actual, doc.alumno)
    const x = t.antes
    return (
      <>
        {cab('Información para el docente de 2028')}
        <Linea k="Estudiante" v={`${t.a.nombres} ${t.a.apellidos}`} /><Linea k="2028" v={dondeEstudia(actual, t.a)} />
        {x ? (
          <>
            <Linea k="2027" v={`${x.donde}, con ${x.tutor}`} /><Linea k="Situación final" v={x.situacion} />{x.cargo && <Linea k="Por subsanar" v={x.cargo} />}
            <Parte t="Aprendizaje">{x.areas.map((y) => <Linea key={y.nombre} k={y.nombre} v={y.nota ?? '—'} />)}{x.reforzar.length > 0 && <p className="mt-1.5">Conviene reforzar {enumerar(x.reforzar.map((y) => y.nombre))}.</p>}{x.reforzar.flatMap((y) => y.bajas.map((c) => <p key={y.nombre + c} className="text-muted">{y.nombre}: {c}</p>))}</Parte>
            <Parte t="Asistencia y conducta"><Linea k="Asistencia" v={`${x.asistencia.pct}% · ${x.asistencia.falta} faltas · ${x.asistencia.tardanza} tardanzas`} /><Linea k="Conducta anual" v={x.conducta ?? '—'} /><Linea k="Registro" v={x.faltas || 'Sin faltas'} /></Parte>
          </>
        ) : <p className="mt-2">Es nuevo en el colegio. Su certificado de estudios está en secretaría; el diagnóstico mostrará con qué llega.</p>}
        <Parte t="Apoyos y cuidados">{t.condicional && <p className="font-semibold text-peach-700">Matrícula condicional. {t.condicional}.</p>}{t.apoyos.length ? t.apoyos.map((y) => <p key={y}>{y}</p>) : !t.condicional && <p className="text-muted">Ninguno registrado.</p>}</Parte>
        {x && <Parte t="Recomendaciones para 2028"><p>{x.recomienda ?? 'Su docente de 2027 no dejó recomendaciones.'}</p></Parte>}
        <p className="mt-3 text-muted">Uso interno del docente y del equipo directivo. No se comparte con otras familias.</p>
      </>
    )
  }
  const firmas = (por: string, f: Firmas) => <Parte t="Firmas"><Linea k="Docente o tutor" v={nombreCorto(empleado(por)!)} />{(Object.keys(I.FIRMA) as QuienFirma[]).map((q) => <div key={q}><Linea k={I.FIRMA[q]} v={f[q] ? `${f[q]!.por}, ${fechaCorta(f[q]!.fecha)}` : 'Por firmar'} />{f[q]?.nota && <p className="text-xs">Agregó: {f[q]!.nota}</p>}</div>)}</Parte>
  const apoyos = (l: string[]) => (Object.keys(I.GRUPO_AJUSTE) as I.GrupoAjuste[]).map((g) => { const x = l.filter((y) => I.ajuste(y).g === g); return x.length > 0 && <p key={g} className="mt-1"><span className="text-muted">{I.GRUPO_AJUSTE[g]}:</span> {x.map((y) => I.ajuste(y).t.toLowerCase()).join('; ')}.</p> })
  if (doc.tipo === 'informe-pedagogico') {
    const x = I.pedagogicos(d).find((y) => y.id === doc.id)!
    const a = alumnoPor(d, x.alumno)!
    return (
      <>
        {cab(`Año escolar ${x.fecha.slice(0, 4)} · partes del Anexo 1 de la norma`)}
        <Linea k="Estudiante" v={`${a.nombres} ${a.apellidos}`} /><Linea k="Grado y sección" v={dondeEstudia(d, a)} /><Linea k="Fecha" v={fechaDoc(x.fecha)} /><Linea k="Motivo" v={x.motivo === 'alerta' ? 'Señales de alerta' : 'Seguimiento'} /><Linea k="Diagnóstico" v={x.diagnostico === 'si' ? x.cual : x.diagnostico === 'proceso' ? 'En proceso' : 'No tiene'} />
        <Parte t="Fortalezas e intereses"><p>{x.fortalezas}</p></Parte>
        <Parte t="Lo que se observa en el aula">{I.OBSERVA.map((o) => <div key={o.id} className="border-b border-dashed border-separator py-0.5"><p className="flex justify-between gap-3"><span className="text-muted">{o.t}</span><b className="shrink-0">{{ si: 'Sí', 'a veces': 'A veces', no: 'No' }[x.observa[o.id].v]}</b></p>{x.observa[o.id].v !== 'si' && <p className="text-xs">{x.observa[o.id].nota}</p>}</div>)}</Parte>
        <Parte t="Barreras del entorno">{(Object.keys(I.BARRERA) as TipoBarrera[]).filter((b) => x.barreras[b]?.trim()).map((b) => <p key={b}><span className="text-muted">{I.BARRERA[b].t}:</span> {x.barreras[b]}</p>)}</Parte>
        {x.familia && <Parte t="Su familia"><p>{x.familia}</p></Parte>}
        <Parte t="Áreas donde necesita apoyo">{x.desafios.map((y) => <p key={y.area}><b>{y.area}.</b> Hoy: {y.logra} Apoyo: {y.apoyo}</p>)}</Parte>
        <Parte t="Conclusión"><p>{x.conclusiones}</p></Parte>
        <Parte t="Apoyos desde el primer día">{apoyos(x.ajustes)}</Parte>
        <Parte t="Qué sigue"><p>{x.pep ? `Necesita un plan personalizado, desde el ${fechaDoc(x.inicia!)}.` : 'Sigue con estos apoyos y se vuelve a revisar.'}{x.externo.length > 0 && ` Se orienta a la familia hacia: ${x.externo.join('; ').toLowerCase()}.`}</p>{x.compromisos && <p className="mt-1">{x.compromisos}</p>}</Parte>
        {firmas(x.por, x.firmas)}
      </>
    )
  }
  if (doc.tipo === 'plan-personal') {
    const x = (doc.id && d.planes.find((y) => y.id === doc.id)) || I.planDe(d, doc.alumno)!
    const a = alumnoPor(d, doc.alumno)!
    return (
      <>
        {cab(`Del ${fechaDoc(x.desde)} al ${fechaDoc(x.hasta)}`)}
        <Linea k="Estudiante" v={`${a.nombres} ${a.apellidos}`} /><Linea k="Grado y sección" v={dondeEstudia(d, a)} />
        <Parte t="Metas">{x.metas.map((m) => <p key={m.meta} className="mt-1"><b>{m.area}.</b> {m.meta}. <span className="text-muted">Se verá así: {m.como.charAt(0).toLowerCase() + m.como.slice(1)}.</span></p>)}</Parte>
        <Parte t="Apoyos">{apoyos(x.ajustes)}</Parte>
        <Parte t="Cómo se evalúa"><p>Con criterios ajustados a este plan. La libreta indica los apoyos que recibió. Se revisa al cerrar cada {d.config.periodo}.</p></Parte>
        {Object.keys(x.revisiones).length > 0 && <Parte t="Revisiones">{Object.entries(x.revisiones).map(([per, r]) => <p key={per}><b>{nombrePeriodo(d, Number(per))}:</b> {r.texto}</p>)}</Parte>}
        {firmas(x.por, x.firmas)}
      </>
    )
  }
  if (doc.tipo === 'derivacion') {
    const c = casoPor(d, doc.id)!
    const a = alumnoPor(d, c.alumno)!
    const s = c.salud!
    return (
      <>
        {cab(fechaDoc(s.fecha))}
        <Linea k="Para" v={s.centro} /><Linea k="Estudiante" v={`${a.nombres} ${a.apellidos}`} /><Linea k="DNI" v={a.id} /><Linea k="Nacimiento" v={fechaDoc(a.nacimiento)} /><Linea k="Grado" v={dondeEstudia(d, a)} /><Linea k="Quien le acompaña" v={(() => { const p = apoderadoPor(d, a.apoderado)!; return `${p.nombres} ${p.apellidos}, ${p.celular}` })()} />
        <Parte t="Para qué se deriva"><p>{s.motivo}</p></Parte>
        <Parte t="Pedimos al centro"><p>Una constancia de atención y, si la familia está de acuerdo, recomendaciones para el aula.</p></Parte>
        <p className="mt-3 text-muted">Es información de salud. La lleva la familia en sobre cerrado.</p>
        {firma('99300006')}
      </>
    )
  }
  if (doc.tipo === 'normas-disciplina') {
    const lista = (g: Gravedad) => <ul className="mt-1 list-disc pl-4">{FALTAS.filter((f) => f.g === g).map((f) => <li key={f.id}>{f.t}</li>)}</ul>
    return (
      <>
        {cab(`Régimen disciplinario ${d.anio}`)}
        <p>Resumen del Decreto Supremo 021-2026-MINEDU y del reglamento interno.</p>
        <p className="mt-3 font-bold">Faltas leves</p><p className="text-muted">Las atiende el docente. Tres en el año pasan a falta grave.</p>{lista('leve')}
        <p className="mt-3 font-bold">Faltas graves</p><p className="text-muted">Las atiende dirección. Más de tres tardanzas sin justificar en un bimestre también lo son.</p>{lista('grave')}
        <p className="mt-3 font-bold">Faltas muy graves</p>{lista('muy grave')}
        <p className="mt-3 font-bold">Medidas</p><ul className="mt-1 list-disc pl-4">{Object.values(MEDIDAS).map((m) => <li key={m.t}><b>{m.t}.</b> {m.d}.</li>)}</ul>
        <p className="mt-3 font-bold">Tus derechos</p><ul className="mt-1 list-disc pl-4"><li>Dar tu versión antes de que se decida, con tu familia si la falta es grave o muy grave.</li><li>Recibir copia del registro.</li><li>Pedir la reconsideración de una separación definitiva en 3 días hábiles.</li><li>Entrar siempre al colegio: no se puede impedir por tardanza, inasistencia o presentación.</li><li>Nunca recibir castigo físico ni humillante, ni perder refrigerio, baño o descanso.</li></ul>
        {firma('99300002')}
      </>
    )
  }
  if (doc.tipo === 'acta-caso') {
    const x = d.incidencias.find((y) => y.id === doc.id)!
    // En la copia para una familia no aparecen los datos de los demás estudiantes
    const otros = x.alumnos.filter((y) => y !== doc.para)
    const quien = (id: string) => { const a = alumnoPor(d, id); return doc.para && id !== doc.para ? `Estudiante ${otros.indexOf(id) + 1}` : a ? `${a.nombres} ${a.apellidos}, ${dondeEstudia(d, a)}` : 'Estudiante retirado' }
    const mia = <T extends { alumno: string }>(l: T[]) => l.filter((y) => !doc.para || y.alumno === doc.para)
    const pr = protocoloPor(x.protocolo)
    return (
      <>
        {cab(`Libro de Registro de Incidencias · ${x.codigo}`)}
        <Linea k="Fecha y hora" v={`${fechaDoc(x.fecha)}${x.hora ? `, ${x.hora}` : ''}`} /><Linea k="Lugar" v={x.lugar} /><Linea k="Registró" v={x.registra} />{x.falta && !x.duda && <Linea k="Falta" v={`${faltaPor(x.falta)!.t} (${faltaPor(x.falta)!.g})`} />}{pr && !doc.para && <Linea k="Protocolo" v={`${pr.n}. ${pr.corto}`} />}{x.siseve && !doc.para && <Linea k="SíseVe" v={x.siseve} />}
        <p className="mt-3 font-bold">Hechos</p><p>{doc.para ? sinNombres(d, x, doc.para) : x.descripcion}</p>
        <p className="mt-3 font-bold">Estudiantes</p>{x.alumnos.map((y) => <Linea key={y} k={quien(y)} v={x.papeles[y]} />)}
        {mia(x.versiones).length > 0 && <><p className="mt-3 font-bold">Versiones</p>{mia(x.versiones).map((v, k) => <p key={k} className="mt-1">“{v.texto}” <span className="text-muted">{v.quien}, {fechaDoc(v.fecha)}</span></p>)}</>}
        {mia(x.decisiones).length > 0 && <><p className="mt-3 font-bold">Medidas</p>{mia(x.decisiones).map((m, k) => <p key={k} className="mt-1">{quien(m.alumno)}: <b>{MEDIDAS[m.tipo].t.toLowerCase()}</b>{m.dias ? `, ${m.dias.map(fechaCorta).join(', ')}` : ''}. {m.detalle}</p>)}</>}
        {x.reunion?.acuerdos && <><p className="mt-3 font-bold">Acuerdos</p><p>{x.reunion.acuerdos}</p></>}
        {!doc.para && pr && <><p className="mt-3 font-bold">Acciones del protocolo</p>{pr.tareas.filter((t) => x.tareas[t.n]).map((t) => <p key={t.n} className="mt-1">{t.n}. {t.t}. <span className="text-muted">{x.tareas[t.n].nota}, {fechaDoc(x.tareas[t.n].fecha)}</span></p>)}</>}
        <p className="mt-3 text-xs text-muted">Documento confidencial, protegido por la Ley 29733.</p>
        {firma('99300002')}
      </>
    )
  }
  // Pagos: el número de RUC del colegio es de ejemplo
  const emisor = <Linea k="RUC del colegio" v="20000000001 (ejemplo)" />
  const Tabla = ({ filas }: { filas: [string, number][] }) => <table className="mt-2 w-full"><tbody>{filas.map(([k, v]) => <tr key={k} className="border-b border-dashed border-separator"><td className="py-1 pr-3">{k}</td><td className="whitespace-nowrap text-right font-semibold tabular">{v < 0 ? '−' : ''}{soles(Math.abs(v))}</td></tr>)}</tbody></table>
  const estudiante = (id: string) => { const x = alumnoPor(d, id)!; return `${x.nombres} ${x.apellidos}, DNI ${x.id}` }
  if (doc.tipo === 'nota-credito') {
    const x = d.notasCredito.find((y) => y.numero === doc.numero)!
    return <>{cab('Nota de crédito electrónica')}{emisor}<Linea k="Número" v={x.numero} /><Linea k="Fecha" v={fechaDoc(x.fecha)} /><Linea k="Anula" v={x.boleta} /><Linea k="Motivo" v={x.motivo} /><Linea k="Alumno" v={estudiante(x.alumno)} /><Linea k="Concepto" v={x.concepto} /><Linea k="Total" v={soles(x.monto)} /></>
  }
  if (doc.tipo === 'devolucion') {
    const x = d.devoluciones.find((y) => y.id === doc.id)!
    const p = apoderadoPor(d, x.para)!
    return <>{cab(x.id)}<Linea k="Concepto" v={x.concepto} /><Linea k="Familia" v={`${p.nombres} ${p.apellidos}, DNI ${p.dni}`} /><Linea k="Alumno" v={estudiante(x.alumno)} /><Linea k="Fecha" v={fechaDoc(x.fecha)} /><Tabla filas={x.filas} /><p className="mt-2 text-base font-extrabold">{x.monto >= 0 ? 'A devolver' : 'Saldo por pagar'}: {soles(Math.abs(x.monto))}</p><p className="text-muted">{x.estado === 'pagada' ? `Pagada el ${fechaDoc(x.pagada!)}, ${x.medio === 'Efectivo' ? 'en efectivo' : 'por transferencia'}.` : x.monto > 0 ? `Se paga hasta el ${fechaDoc(x.limite)}.` : 'No impide el traslado.'}</p>{x.concepto.includes('traslado') && <p className="mt-2 text-xs text-muted">La ley pide devolver la cuota de ingreso en proporción al tiempo de permanencia y permite descontar la deuda. Se cuenta por grados mientras no exista la fórmula oficial.</p>}</>
  }
  if (doc.tipo === 'acuerdo') {
    const x = d.acuerdos.find((y) => y.id === doc.id)!
    const p = apoderadoPor(d, alumnoPor(d, x.alumno)!.apoderado)!
    return <>{cab(x.id)}<Linea k="Estado" v={estadoAcuerdo(d, x)} /><Linea k="Familia" v={`${p.nombres} ${p.apellidos}, DNI ${p.dni}`} /><Linea k="Alumno" v={estudiante(x.alumno)} /><Linea k="Por" v={x.conceptos.join(', ')} /><Linea k="Deuda" v={soles(x.capital)} />{x.interes > 0 && <Linea k="Interés legal hasta la fecha" v={soles(x.interes)} />}<p className="mt-3 font-bold">Cuotas</p>{x.partes.map((q, i) => { const pago = d.pagos[`${x.alumno}|${x.id}-${i + 1}`]; return <Linea key={q.vence} k={`${i + 1}. ${fechaDoc(q.vence)}`} v={`${soles(q.monto)}${pago ? ' · pagada' : ''}`} /> })}<p className="mt-3">Mientras se cumple, no corre más interés. Las pensiones de los meses siguientes se pagan en sus fechas.</p>{firma('99300002')}</>
  }
  if (doc.tipo === 'beca') {
    const x = d.becas.find((y) => y.id === doc.id)!
    const ley = x.tipo === 'orfandad'
    return <>{cab(`Resolución directoral ${x.resolucion}`)}<p>Se concede a <b>{estudiante(x.alumno)}</b>, {dondeEstudia(d, alumnoPor(d, x.alumno)!)}, {TIPO_BECA[x.tipo].t.replace(/^(Beca|Descuento)/, (t) => (t === 'Beca' ? 'una beca' : 'un descuento'))} de <b>{x.pct}%</b>{ley ? ', según la Ley 23585 y el Decreto Supremo 026-83-ED' : ''}.</p><Linea k="Desde" v={fechaDoc(x.desde)} /><Linea k="Hasta" v={x.hasta ? fechaDoc(x.hasta) : 'Terminar la secundaria'} /><Linea k="Cubre" v={ley ? 'Matrícula, pensiones y certificados' : 'Pensiones'} />{x.sustento && <Linea k="Sustento" v={x.sustento} />}{x.resuelta && <p className="mt-3">Lima, {fechaDoc(x.resuelta)}.</p>}{firma('99300002')}</>
  }
  const a = alumnoPor(d, doc.alumno)
  if (!a) return <p>No encontramos al alumno.</p>
  const s = seccionPor(d, a.seccion)!
  const sede = d.config.sedes.find((x) => x.id === s.sede)?.nombre
  const apo = apoderadoPor(d, a.apoderado)!
  const nombre = `${a.nombres} ${a.apellidos}`
  const anio = a.ingreso.slice(0, 4)

  if (doc.tipo === 'boleta') {
    const c = cuotas(d, a).find((x) => x.id === doc.cuota)
    if (!c?.pago) return <p>Esta cuota no está pagada.</p>
    const g = c.pago
    const factura = g.boleta.startsWith('F')
    return (
      <>
        {cab(factura ? 'Factura electrónica' : 'Boleta de venta electrónica')}
        {emisor}<Linea k="Número" v={g.boleta} /><Linea k="Fecha" v={fechaDoc(g.fecha)} />
        <Linea k="Cliente" v={factura ? g.razon : `${apo.nombres} ${apo.apellidos}`} /><Linea k={factura ? 'RUC' : 'DNI'} v={factura ? g.ruc : apo.dni} />
        <p className="mt-2"><b>{c.concepto}{c.id.startsWith('p') ? ` de ${anio}` : ''}</b><br />Alumno: {nombre}, DNI {a.id}, {dondeEstudia(d, a)}</p>
        <Linea k="Importe" v={soles(g.monto)} />{!!g.interes && <Linea k="Interés legal por atraso" v={soles(g.interes)} />}<Linea k="Operación inafecta" v={soles(aPagar(c))} /><Linea k="IGV" v={soles(0)} />
        <p className="mt-2 flex justify-between text-base font-extrabold"><span>Total</span><span className="tabular">{soles(aPagar(c))}</span></p>
        <p className="text-xs">SON: {enLetras(aPagar(c))}</p>
        <Linea k="Medio de pago" v={`${g.medio}${g.op ? ` · op. ${g.op}` : ''}`} />
        <p className="mt-2 text-xs text-muted">Emisión simulada: no se envía a SUNAT.</p>
      </>
    )
  }
  if (doc.tipo === 'estado-cuenta') {
    const cs = cuotas(d, a)
    const debe = cs.filter((c) => c.estado === 'vencido')
    const estado = { pagado: 'Pagado', vencido: 'Vencido', pendiente: 'Este mes', programado: 'Por vencer', cubierto: 'Beca', acuerdo: 'En acuerdo' }
    return (
      <>
        {cab(`Estado de cuenta al ${fechaDoc(d.hoy)}`)}
        <Linea k="Alumno" v={nombre} /><Linea k="Grado" v={dondeEstudia(d, a)} /><Linea k="Apoderado" v={`${apo.nombres} ${apo.apellidos}`} />
        <table className="mt-3 w-full text-xs"><thead><tr className="text-left text-muted"><th>Concepto</th><th>Vence</th><th className="pl-2 text-right">Monto</th><th className="pl-2 text-right">Interés</th><th className="pl-2 text-right">Estado</th></tr></thead><tbody>{cs.map((c) => <tr key={c.id} className="border-t border-dashed border-separator"><td className="py-1 pr-1">{mayus(c.concepto.replace('Pensión de ', ''))}</td><td className="whitespace-nowrap">{fechaCorta(c.vence)}</td><td className="pl-2 text-right tabular">{c.monto.toFixed(2)}</td><td className="pl-2 text-right tabular">{c.interes ? c.interes.toFixed(2) : '–'}</td><td className={`pl-2 text-right ${c.estado === 'vencido' ? 'font-bold text-coral-700' : ''}`}>{estado[c.estado]}</td></tr>)}</tbody></table>
        <p className="mt-3 text-base font-extrabold">Vencido: {soles(sumar(debe))}</p>
      </>
    )
  }
  if (doc.tipo === 'carta-cobranza') {
    const debe = cuotas(d, a).filter((c) => c.estado === 'vencido')
    const interes = debe.reduce((n, c) => n + c.interes, 0)
    return (
      <>
        {cab('Carta de cobranza')}
        <p>Lima, {fechaDoc(d.hoy)}</p>
        <p className="mt-2">{apo.nombres} {apo.apellidos}<br />DNI {apo.dni}</p>
        <p className="mt-3">Según nuestros registros, está pendiente el pago de {enumerar(debe.map((c) => c.concepto.toLowerCase()))} de {nombre}, {dondeEstudia(d, a)}.</p>
        <Tabla filas={[...debe.map((c) => [`${c.concepto}, venció el ${fechaCorta(c.vence)}`, c.monto] as [string, number]), ...(interes ? [['Interés legal a la fecha', interes] as [string, number]] : []), ['Total', sumar(debe)]]} />
        <p className="mt-3">Puede pagar por la app, en el banco o en caja. Si no puede pagar todo ahora, pida un acuerdo de pago en la sección Pagos. Si ya pagó, envíenos el comprobante.</p>
        <p className="mt-2">La asistencia, las evaluaciones y la libreta de {a.nombres} no dependen de este pago.</p>
        {firma('99300002')}
      </>
    )
  }
  if (doc.tipo === 'libreta') {
    const p = periodos(d)[doc.periodo]
    const r = resumenAsistencia(d, a, p.desde, p.hasta < d.hoy ? p.hasta : d.hoy)
    const lit = GRADO[s.grado].escala === 'literal'
    const pr = promedio(d, a, doc.periodo)
    const fin = doc.periodo === periodos(d).length - 1 && situacionDe(d, a).estado !== 'pendiente' ? situacionDe(d, a) : null
    const cierre = cierreDe(d, doc.periodo, s.id)
    const version = versionLibreta(d, a, doc.periodo)
    const cn = notaDe(d, a, doc.periodo, CONDUCTA.nombre, 0)
    const comentario = comentarioDe(d, a, doc.periodo)
    return (
      <>
        {cab(`${p.n} ${d.config.periodo} ${d.anio}`)}
        <Linea k="Estudiante" v={nombre} /><Linea k="Grado y sección" v={dondeEstudia(d, a)} />{cierre && <Linea k="Emitida" v={`${fechaDoc(cierre.fecha)}${version > 1 ? ` · versión ${version}` : ''}`} />}
        {fin && <p className="mt-2 text-xs text-muted">Cada competencia muestra la nota del periodo y la anual.</p>}
        {areasDe(d, a).map((ar) => {
          const n = notaArea(d, a, doc.periodo, ar)
          return (
            <div key={ar.nombre} className="mt-3">
              <p className="flex items-center justify-between font-bold">{ar.nombre}{!lit && <span className="flex items-center gap-1.5"><Nota valor={n} />{fin && <Nota valor={anualArea(d, a, ar)} />}</span>}</p>
              {ar.competencias.map((c, i) => {
                const x = notaDe(d, a, doc.periodo, ar.nombre, i)
                return <div key={c} className="border-b border-dashed border-separator py-0.5"><p className="flex justify-between gap-3"><span className="text-muted">{c}</span><b className="shrink-0 tabular">{x?.pub ? x.v : '—'}{fin && ` · ${notaAnual(d, a, ar.nombre, i) ?? '—'}`}</b></p>{x?.pub && x.rec && <p className="text-xs">{x.v === NE ? 'No evaluado' : 'Recomendación'}: {x.rec}</p>}</div>
              })}
            </div>
          )
        })}
        <div className="mt-3"><Linea k="Conducta" v={fin ? `${notaConducta(d, a, doc.periodo) ?? '—'} · anual ${conductaAnual(d, a) ?? '—'}` : notaConducta(d, a, doc.periodo)} />{cn?.pub && cn.rec && <p className="text-xs">{cn.rec}</p>}{pr !== null && <Linea k="Promedio" v={pr.toFixed(1)} />}<Linea k="Asistencia" v={`${r.pct}% · ${r.tardanza} tardanzas · ${r.falta} faltas`} /></div>
        {comentario && <p className="mt-3"><b>Comentario de tutoría:</b> {comentario}</p>}
        {(() => { const y = I.apoyosLibreta(d, a, doc.periodo); return y && <div className="mt-3"><p className="font-bold">Apoyos educativos que recibió</p>{apoyos(y.ajustes)}{y.texto && <p className="mt-1">{y.texto}</p>}</div> })()}
        {fin && <p className="mt-3 rounded bg-lav-50 p-2"><b>Situación final:</b> {fin.estado === 'promovido' ? (siguienteDe(d, a) ? `promovido a ${siguienteDe(d, a)!.nombre}` : 'concluyó la secundaria') : SITUACION[fin.estado].t.toLowerCase()}{fin.areas.length ? ` en ${fin.areas.join(', ')}` : ''}{fin.cargo ? `, con ${fin.cargo} por subsanar` : ''}{fin.condicional ? '. Matrícula 2028 condicional por conducta' : ''}. Criterio provisional.</p>}
        {lit && <p className="mt-2 text-xs text-muted">{Object.entries(LETRA_TEXTO).map(([k, v]) => `${k}: ${v.toLowerCase()}`).join(' · ')}</p>}
        {firma(s.tutor)}
      </>
    )
  }
  if (doc.tipo === 'ficha-matricula') {
    const sal = saludDe(d, a)
    return (
      <>
        {cab(`Año escolar ${anio}`)}
        <Linea k="Código de matrícula" v={a.matricula.codigo} /><Linea k="Fecha" v={fechaDoc(a.matricula.fecha)} /><Linea k="Tipo" v={a.matricula.tipo} />
        <p className="mt-3 font-bold">Estudiante</p>
        <Linea k="Apellidos" v={a.apellidos} /><Linea k="Nombres" v={a.nombres} /><Linea k="DNI" v={a.id} /><Linea k="Nacimiento" v={fechaDoc(a.nacimiento)} /><Linea k="Sexo" v={a.sexo === 'F' ? 'Femenino' : 'Masculino'} />
        <Linea k="Grado y sección" v={dondeEstudia(d, a)} /><Linea k="Sede" v={sede} />{a.matricula.procedencia && <Linea k="Procedencia" v={a.matricula.procedencia} />}{a.nee && <Linea k="Educación inclusiva" v="Requiere apoyos" />}
        <p className="mt-3 font-bold">Apoderado</p>
        <Linea k="Nombre" v={`${apo.nombres} ${apo.apellidos}`} /><Linea k="Parentesco" v={apo.parentesco} /><Linea k="DNI" v={apo.dni} /><Linea k="Celular" v={apo.celular} /><Linea k="Correo" v={apo.correo} /><Linea k="Dirección" v={apo.direccion} />
        <p className="mt-3 font-bold">Salud</p>
        <Linea k="Grupo sanguíneo" v={sal.sangre} /><Linea k="Alergias" v={sal.alergias || 'Ninguna registrada'} /><Linea k="Seguro" v={sal.seguro} />
        {a.docsPendientes && <p className="mt-3 rounded bg-peach-100 p-2 text-peach-700">Por regularizar con declaración jurada: {a.docsPendientes.join(', ')}.</p>}
        {firma('99300002')}
      </>
    )
  }
  if (doc.tipo === 'resolucion-traslado') return <>{cab(`Resolución de traslado ${a.matricula.codigo.replace('MAT-', '')}`)}<p>Se formaliza el traslado de <b>{nombre}</b>, con DNI {a.id}, que viene de <b>{a.matricula.procedencia || 'otra institución educativa'}</b>.</p><p className="mt-2">Queda matriculad{a.sexo === 'F' ? 'a' : 'o'} en {dondeEstudia(d, a)}, {sede}, desde el {fechaDoc(a.ingreso)}. Se registra en SIAGIE en un plazo máximo de 72 horas y se comunica al colegio de origen, que recién entonces puede disponer de su vacante.</p>{firma('99300002')}</>
  const emi = doc.codigo ? Q.emitidoDe(actual, doc.codigo) : undefined
  const cierra = <><p className="mt-3">Se expide a solicitud de la parte interesada, el {fechaDoc(emi?.fecha ?? actual.hoy)}.</p>{emi ? <>{emi.anulado ? <p className="mt-3 rounded bg-coral-100 p-2 font-bold text-coral-700">Ya no vale. {emi.anulado}.</p> : firma('99300002')}<div className="mt-4 flex items-center gap-3 border-t border-dashed border-separator pt-3"><QrEjemplo semilla={emi.codigo} className="size-16 shrink-0" /><p className="text-xs"><b className="block text-sm tabular">{emi.codigo.slice(0, 4)}-{emi.codigo.slice(4)}</b>Compruébalo en «Verificar un documento», con este código y el DNI.</p></div></> : <p className="mt-3 rounded bg-peach-100 p-2 text-peach-700">Vista previa: todavía no está firmado y no vale como documento.</p>}</>
  if (doc.tipo === 'merito') {
    const o = Q.ordenDe(actual, a.id)
    if (!o) return <>{cab()}<p>El orden de mérito sale cuando se cierran las actas del año.</p></>
    return <>{cab(`Año escolar ${o.anio}`)}<p>Se deja constancia de que <b>{nombre}</b>, con DNI {a.id}, ocupó el <b>puesto {o.mio.puesto} de {o.l.length}</b> en {o.grado}, en {o.anio}{o.parte && <>, y pertenece al <b>{o.parte.toLowerCase()}</b></>}.</p><div className="mt-2"><Linea k="Calificativo del grado" v={`${o.mio.v.toFixed(3)} de 10`} /><Linea k="Estudiantes del grado" v={o.l.length} /></div><p className="mt-2 text-xs text-muted">Se calcula con las notas finales de las áreas, llevadas a la escala de 2.5 a 10 de la norma de evaluación.</p>{cierra}</>
  }
  if (doc.tipo === 'certificado') {
    const t = actual.tramites.find((y) => y.codigo === doc.codigo)
    const todos = Q.cursados(d, a)
    const niveles = t?.datos?.nivel ? [t.datos.nivel as Nivel] : NIVELES.filter((n) => todos.some((x) => x.grado.nivel === n))
    if (!niveles.length) return <>{cab()}<p>{nombre} todavía no termina ningún grado.</p></>
    return (
      <>
        {cab('Calificaciones de los grados terminados')}
        <p>Se certifica que <b>{nombre}</b>, con DNI {a.id}, terminó estos grados:</p>
        {niveles.map((n) => {
          const l = todos.filter((x) => x.grado.nivel === n)
          const areas = [...new Set(l.flatMap((x) => Object.keys(x.notas)))]
          return (
            <section key={n} className="mt-3 break-inside-avoid"><p className="font-bold">{NIVEL_NOMBRE[n]}</p>
              <table className="mt-1 w-full table-fixed text-xs"><thead><tr className="border-b border-ink text-left"><th className="w-[36%] py-1 pr-1">Área</th>{l.map((x) => <th key={x.anio} className="text-center">{x.grado.corto}<span className="block text-[10px] font-normal text-muted">{x.anio}</span></th>)}</tr></thead><tbody>{areas.map((ar) => <tr key={ar} className="border-b border-dashed border-separator"><td className="break-words py-1 pr-1 leading-tight">{ar}</td>{l.map((x) => <td key={x.anio} className="text-center font-semibold tabular">{x.retenido ? '' : x.notas[ar] === 'Exonerado' ? 'EXO' : x.notas[ar] ?? '—'}</td>)}</tr>)}<tr><td className="py-1 pr-1 text-muted">Situación</td>{l.map((x) => <td key={x.anio} className="text-center text-muted">{x.retenido ? 'Retenido' : { Promovido: 'P', Permanece: 'PG', 'Requiere recuperación': 'RR' }[x.situacion] ?? '—'}</td>)}</tr></tbody></table>
              {l.filter((x) => x.retenido).map((x) => <p key={x.anio} className="mt-2 text-peach-700">{x.anio} está retenido por pensiones pendientes, como se informó antes de la matrícula. Sale cuando pague o tenga un acuerdo al día.</p>)}
            </section>
          )
        })}
        <p className="mt-2 text-xs text-muted">P: promovido. Hasta 2026 se calificaba con letras; desde 2027, de 0 a 20.{todos.some((x) => Object.values(x.notas).includes('Exonerado')) ? ' EXO: exonerado.' : ''}</p>
        {cierra}
      </>
    )
  }
  return (
    <>
      {cab()}
      <p>La dirección de {nombreColegio} deja constancia de que <b>{emi?.nombre ?? nombre}</b>, identificad{a.sexo === 'F' ? 'a' : 'o'} con DNI {a.id}, {doc.tipo === 'constancia-matricula' ? <>está matriculad{a.sexo === 'F' ? 'a' : 'o'} en <b>{emi?.donde ?? dondeEstudia(d, a)}</b>, {sede}, en el año escolar {emi?.fecha.slice(0, 4) ?? d.anio}.</> : <>cursa estudios en <b>{emi?.donde ?? dondeEstudia(d, a)}</b>, {sede}, con una asistencia de {resumenAsistencia(d, a, a.ingreso, emi?.fecha ?? d.hoy).pct}% a la fecha.</>}</p>
      {doc.tipo === 'constancia-matricula' && <div className="mt-2"><Linea k="Código de matrícula" v={a.matricula.codigo} /><Linea k="Código del estudiante" v={a.id} /><Linea k="Representante legal" v={`${apo.nombres} ${apo.apellidos}`} /></div>}
      {cierra}
    </>
  )
}
