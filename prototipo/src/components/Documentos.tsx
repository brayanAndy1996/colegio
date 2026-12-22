// Documentos que emite el colegio. Se arman con los datos del sistema y se pueden copiar o imprimir.
import { useRef, type ReactNode } from 'react'
import { Button, toast } from '@heroui/react'
import { Copy, Printer } from 'lucide-react'
import { useApp } from '../store'
import { fechaDoc, soles } from '../dominio/base'
import { CONDUCTA, GRADO, GRADOS, NIVELES, NIVEL_NOMBRE, empleado } from '../dominio/catalogo'
import { historico } from '../dominio/plan'
import {
  FECHAS_2028, LETRA_TEXTO, NE, SITUACION, alumnoPor, anualArea, apoderadoPor, areasCierre, areasDe, cierreDe, comentarioDe, conductaAnual, cuotas, dondeEstudia, lista, nombreLista, nombrePeriodo, notaAnual, notaArea, notaConducta, notaDe,
  periodos, promedio, resumenAsistencia, saludDe, seccionPor, secciones2028, siguienteDe, situacionDe, vacantes, versionLibreta,
} from '../dominio/reglas'
import type { Clase } from '../dominio/reglas'
import type { Nivel, Reclamo } from '../dominio/tipos'
import { Leyenda, Semana } from './Semana'
import { Hoja, Nota } from './ui'

export type Doc =
  | { tipo: 'constancia-matricula' | 'constancia-estudios' | 'certificado' | 'ficha-matricula'; alumno: string; codigo?: string }
  | { tipo: 'libreta'; alumno: string; periodo: number }
  | { tipo: 'consolidado'; seccion: string; periodo: number }
  | { tipo: 'informacion-2028' }
  | { tipo: 'horario'; titulo: string; detalle: string; dias: Clase[][]; de: 'seccion' | 'docente' }
  | { tipo: 'boleta'; alumno: string; cuota: string }
  | { tipo: 'reclamo'; reclamo: Reclamo }

const TITULO = {
  'constancia-matricula': 'Constancia de matrícula', 'constancia-estudios': 'Constancia de estudios', certificado: 'Certificado de estudios', 'ficha-matricula': 'Ficha única de matrícula',
  libreta: 'Informe de progreso', consolidado: 'Consolidado de notas', horario: 'Horario semanal', 'informacion-2028': 'Información del año 2028', boleta: 'Boleta de venta electrónica', reclamo: 'Hoja de reclamación',
}
const Linea = ({ k, v }: { k: string; v: ReactNode }) => <p className="flex justify-between gap-4 border-b border-dashed border-separator py-1"><span className="text-muted">{k}</span><span className="text-right font-semibold">{v || '—'}</span></p>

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
  const { d, nombreColegio } = useApp()
  const cab = (sub?: string) => (
    <div className="mb-3 border-b-2 border-accent pb-2">
      <p className="text-base font-extrabold">{nombreColegio}</p>
      <p className="text-muted">{sub ?? 'Año escolar 2027'}</p>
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
    const Parte = ({ t, children }: { t: string; children: ReactNode }) => <section className="mt-3"><p className="font-bold">{t}</p>{children}</section>
    return (
      <>
        {cab('Año escolar 2028')}
        <p className="text-muted">{p.informado ? `Entregada a las familias el ${fechaDoc(p.informado)}` : 'Borrador: aún no se entrega a las familias'}</p>
        <Parte t="Reglamento interno"><p>{p.reglamento || 'Por adjuntar'}</p></Parte>
        {privada && (
          <>
            <Parte t="Costos"><table className="w-full"><thead><tr className="text-left text-xs text-muted"><th>Nivel</th><th className="text-right">Matrícula</th><th className="text-right">Pensión</th></tr></thead><tbody>{niveles.map((n) => <tr key={n} className="border-t border-dashed border-separator"><td className="py-0.5">{NIVEL_NOMBRE[n]}</td><td className="text-right font-semibold tabular">{soles(p.costos.matricula[n])}</td><td className="text-right font-semibold tabular">{soles(p.costos.pension[n])}</td></tr>)}</tbody></table><Linea k="Cuota de ingreso" v={soles(p.costos.ingreso)} /><p className="mt-1 text-xs">La matrícula se paga al matricularse. Son 10 pensiones, de marzo a diciembre, y cada una vence el último día de su mes; la de diciembre, el último día de clases. La cuota de ingreso se paga una sola vez; su devolución sigue el reglamento de la Ley 26549. {p.costosInformados ? `Montos informados el ${fechaDoc(p.costosInformados)}.` : 'Montos por informar.'}</p></Parte>
            <Parte t="Costos de los últimos cinco años"><table className="w-full text-xs"><thead><tr className="text-left text-muted"><th>Año</th>{niveles.map((n) => <th key={n} className="text-right">{NIVEL_NOMBRE[n]}</th>)}<th className="text-right">Ingreso</th></tr></thead><tbody>{historico(d, niveles[0]).map((h, i) => <tr key={h.anio} className="border-t border-dashed border-separator"><td>{h.anio}</td>{niveles.map((n) => <td key={n} className="text-right tabular">{historico(d, n)[i].pension}</td>)}<td className="text-right tabular">{h.ingreso}</td></tr>)}</tbody></table><p className="mt-1 text-xs text-muted">En soles. La matrícula costó lo mismo que una pensión.</p></Parte>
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
  if (doc.tipo === 'horario') return <>{cab(doc.detalle)}<p className="mb-2 text-base font-bold">{doc.titulo}</p><Semana dias={doc.dias} de={doc.de} /><Leyenda dias={doc.dias} />{firma('99300002')}</>
  if (doc.tipo === 'consolidado') {
    const s = seccionPor(d, doc.seccion)!
    const cols = areasCierre(s)
    const fin = doc.periodo === periodos(d).length - 1
    const cierre = cierreDe(d, doc.periodo, s.id)
    return (
      <>
        {cab(`${nombrePeriodo(d, doc.periodo)} 2027 · ${GRADO[s.grado].nombre} ${GRADO[s.grado].nivel === 'inicial' ? s.nombre.replace(GRADO[s.grado].nombre, '').trim() : s.letra}`)}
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
    return <>{cab('Boleta de venta electrónica')}<Linea k="Número" v={c.pago.boleta} /><Linea k="Fecha" v={fechaDoc(c.pago.fecha)} /><Linea k="Cliente" v={`${apo.nombres} ${apo.apellidos}`} /><Linea k="DNI" v={apo.dni} /><Linea k="Alumno" v={nombre} /><Linea k="Concepto" v={c.concepto} /><Linea k="Medio de pago" v={c.pago.medio} /><Linea k="Operación inafecta" v={soles(c.pago.monto)} /><Linea k="IGV" v={soles(0)} /><Linea k="Total" v={soles(c.pago.monto)} /></>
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
        {cab(`${p.n} ${d.config.periodo} 2027`)}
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
  const cierra = <><p className="mt-3">Se expide a solicitud de la parte interesada, el {fechaDoc(d.hoy)}.</p>{doc.codigo && <p className="mt-1 text-muted">Código {doc.codigo}</p>}{firma('99300002')}</>
  if (doc.tipo === 'certificado') {
    const cerrados = periodos(d).map((p, i) => ({ ...p, i })).filter((p) => cierreDe(d, p.i, a.seccion))
    return (
      <>
        {cab()}
        <p>Se certifica que <b>{nombre}</b>, con DNI {a.id}, {dondeEstudia(d, a)}, obtuvo estas calificaciones en los periodos cerrados de 2027:</p>
        <div className="mt-2">{areasDe(d, a).map((ar) => <Linea key={ar.nombre} k={ar.nombre} v={cerrados.map((p) => `${p.n}: ${notaArea(d, a, p.i, ar) ?? '—'}`).join(' · ')} />)}</div>
        {cierra}
      </>
    )
  }
  return (
    <>
      {cab()}
      <p>La dirección de {nombreColegio} deja constancia de que <b>{nombre}</b>, identificad{a.sexo === 'F' ? 'a' : 'o'} con DNI {a.id}, {doc.tipo === 'constancia-matricula' ? <>está matriculad{a.sexo === 'F' ? 'a' : 'o'} en <b>{dondeEstudia(d, a)}</b>, {sede}, con código {a.matricula.codigo} desde el {fechaDoc(a.matricula.fecha)}.</> : <>cursa estudios en <b>{dondeEstudia(d, a)}</b>, {sede}, con una asistencia de {resumenAsistencia(d, a, a.ingreso, d.hoy).pct}% a la fecha.</>}</p>
      {cierra}
    </>
  )
}
