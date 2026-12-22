// Documentos que emite el colegio. Se arman con los datos del sistema y se pueden copiar o imprimir.
import { useRef, type ReactNode } from 'react'
import { Button, toast } from '@heroui/react'
import { Copy, Printer } from 'lucide-react'
import { useApp } from '../store'
import { fechaDoc, soles } from '../dominio/base'
import { GRADO, empleado } from '../dominio/catalogo'
import {
  LETRA_TEXTO, alumnoPor, apoderadoPor, areasDe, cuotas, dondeEstudia, notaArea, notaConducta, notaDe, periodos, promedio, resumenAsistencia, saludDe, seccionPor,
} from '../dominio/reglas'
import type { Reclamo } from '../dominio/tipos'
import { Hoja, Nota } from './ui'

export type Doc =
  | { tipo: 'constancia-matricula' | 'constancia-estudios' | 'certificado' | 'ficha-matricula'; alumno: string; codigo?: string }
  | { tipo: 'libreta'; alumno: string; periodo: number }
  | { tipo: 'boleta'; alumno: string; cuota: string }
  | { tipo: 'reclamo'; reclamo: Reclamo }

const TITULO = {
  'constancia-matricula': 'Constancia de matrícula', 'constancia-estudios': 'Constancia de estudios', certificado: 'Certificado de estudios', 'ficha-matricula': 'Ficha única de matrícula',
  libreta: 'Informe de progreso', boleta: 'Boleta de venta electrónica', reclamo: 'Hoja de reclamación',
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
    return (
      <>
        {cab(`${p.n} ${d.config.periodo} 2027`)}
        <Linea k="Estudiante" v={nombre} /><Linea k="Grado y sección" v={dondeEstudia(d, a)} />
        {areasDe(d, a).map((ar) => {
          const n = notaArea(d, a, doc.periodo, ar)
          return (
            <div key={ar.nombre} className="mt-3">
              <p className="flex items-center justify-between font-bold">{ar.nombre}{!lit && <Nota valor={n} />}</p>
              {ar.competencias.map((c, i) => {
                const x = notaDe(d, a, doc.periodo, ar.nombre, i)
                return <div key={c} className="border-b border-dashed border-separator py-0.5"><p className="flex justify-between gap-3"><span className="text-muted">{c}</span><b>{x?.pub ? x.v : '—'}</b></p>{x?.pub && x.rec && <p className="text-xs">Recomendación: {x.rec}</p>}</div>
              })}
            </div>
          )
        })}
        <div className="mt-3"><Linea k="Conducta" v={notaConducta(d, a, doc.periodo)} />{pr !== null && <Linea k="Promedio" v={pr.toFixed(1)} />}<Linea k="Asistencia" v={`${r.pct}% · ${r.tardanza} tardanzas · ${r.falta} faltas`} /></div>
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
    const cerrados = periodos(d).map((p, i) => ({ ...p, i })).filter((p) => p.hasta < d.hoy)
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
