// Psicología: agenda del día, casos con sus permisos, notas reservadas, recomendaciones y derivación a un centro de salud.
import { useState } from 'react'
import { Button, Chip } from '@heroui/react'
import { CalendarPlus, Check, HeartPulse, Home, Lock, MessageCircleHeart, NotebookPen, School, Siren } from 'lucide-react'
import { useApp } from '../store'
import * as T from '../dominio/tutoria'
import { esLectivo, fechaLarga, fechaMedia, mayus, siguienteLectivo } from '../dominio/base'
import { empleado } from '../dominio/catalogo'
import { alumnoPor, apoderadoPor, dondeEstudia, nombreCorto, seccionPor } from '../dominio/reglas'
import type { CasoPsico } from '../dominio/tipos'
import { Botonera, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, SelectorSede, Titulo, Vacio } from '../components/ui'
import { AvisoInclusion, ComoApoyar } from './Inclusion'
import { FilaCaso, HORAS, PasosRiesgo } from './Tutoria'

export function Psicologia() {
  const { d, sede, multiSede } = useApp()
  const [vista, setVista] = useState<'hoy' | 'casos'>('hoy')
  const [filtro, setFiltro] = useState<'abiertos' | 'cerrados'>('abiertos')
  const [id, setId] = useState('')
  const g = T.agenda(d)
  const l = T.casos(d).filter((c) => (filtro === 'cerrados') === !!c.cierra && (sede === 'todas' || seccionPor(d, alumnoPor(d, c.alumno)!.seccion)!.sede === sede))
  const cita = (x: T.CitaDia, tarde?: boolean) => <Fila key={x.cita.id} icono={<MessageCircleHeart className="size-5" />} color={tarde ? 'bg-peach-100 text-peach-700' : undefined} titulo={nombreCorto(x.a)} detalle={`${tarde ? `${mayus(fechaMedia(x.cita.fecha))}, ` : ''}${x.cita.hora} · ${dondeEstudia(d, x.a)}`} derecha={<Chip size="sm" variant="soft" color={tarde ? 'warning' : 'accent'}>{tarde ? 'Sin registrar' : 'Cita'}</Chip>} onPress={() => setId(x.c.id)} />
  const grupo = (t: string, x: CasoPsico[]) => x.length > 0 && <><Titulo>{t}</Titulo><div className="flex flex-col gap-2">{x.map((c) => <FilaCaso key={c.id} c={c} onPress={() => setId(c.id)} />)}</div></>
  const nada = !g.riesgo.length && !g.hoy.length && !g.atrasadas.length && !g.nuevos.length && !g.citar.length && !g.avances.length
  return (
    <Pantalla encabezado={<Encabezado titulo="Psicología" />}>
      <Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'hoy', t: 'Hoy' }, { id: 'casos', t: 'Todos los casos' }]} />
      {vista === 'hoy' ? <div className="mt-3">
        {g.riesgo.length > 0 && <div className="mb-3 flex flex-col gap-2">{g.riesgo.map((c) => <FilaCaso key={c.id} c={c} onPress={() => setId(c.id)} />)}</div>}
        <div className="rounded-[28px] bg-lav-100 p-5"><p className="text-sm font-semibold text-lav-600">{mayus(fechaLarga(d.hoy))}</p><p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight">{g.hoy.length ? `${g.hoy.length} ${g.hoy.length === 1 ? 'cita' : 'citas'}` : esLectivo(d.hoy) ? 'Sin citas hoy' : 'Hoy no hay clases'}</p></div>
        <div className="mt-3 flex flex-col gap-2 empty:hidden">{g.hoy.map((x) => cita(x))}{g.atrasadas.map((x) => cita(x, true))}<AvisoInclusion /></div>
        {grupo('Piden conversar', g.nuevos)}
        {grupo('Falta poner cita', g.citar)}
        {grupo('Preguntar cómo va su tratamiento', g.avances)}
        {nada && <div className="mt-3"><Vacio dibujo>Todo al día.</Vacio></div>}
      </div> : <div className="mt-3">
        <div className="flex gap-2">{multiSede && <SelectorSede compacto />}<Elegir label="Casos" compacto className="flex-1" valor={filtro} onChange={(v) => setFiltro(v as 'abiertos')} opciones={[{ id: 'abiertos', t: 'Abiertos' }, { id: 'cerrados', t: 'Cerrados' }]} /></div>
        <div className="mt-3 flex flex-col gap-2">{l.length ? l.map((c) => <FilaCaso key={c.id} c={c} onPress={() => setId(c.id)} />) : <Vacio>No hay casos {filtro}.</Vacio>}</div>
      </div>}
      {id && <Caso id={id} cerrar={() => setId('')} />}
    </Pantalla>
  )
}

type Modo = '' | 'citar' | 'sesion' | 'orientar' | 'salud' | 'avance' | 'riesgo' | 'cerrar'
function Caso({ id, cerrar }: { id: string; cerrar: () => void }) {
  const { d, yo, hacer } = useApp()
  const [modo, setModo] = useState<Modo>('')
  const c = T.casoPor(d, id)!
  const a = alumnoPor(d, c.alumno)!
  const sede = seccionPor(d, a.seccion)!.sede
  const e = T.etiquetaCaso(c)
  const cita = c.citas.find((x) => x.estado === 'acordada')
  const no = T.impideCitar(c)
  const [f, setF] = useState({ fecha: '', hora: '10:00 a. m.', vino: 'si' as 'si' | 'no', nota: '', aula: c.aula?.texto ?? '', casa: c.casa?.texto ?? '', centro: T.CENTROS_MENTAL[sede] ?? '', motivo: '', texto: '', desdeCasa: false })
  const p = (x: Partial<typeof f>) => setF({ ...f, ...x })
  const listo = (ok: unknown) => { if (ok) { setModo(''); setF((x) => ({ ...x, nota: '', texto: '', motivo: '' })) } }
  const citar = () => { p({ fecha: esLectivo(d.hoy) && c.hoy ? d.hoy : siguienteLectivo(d.hoy) }); setModo('citar') }
  const deQuien = c.pide === 'estudiante' ? 'Lo pidió el estudiante' : c.pide === 'familia' ? 'Lo pidió su familia' : nombreCorto(empleado(c.de)!)
  const pie = modo === 'citar' ? <Button fullWidth size="lg" onPress={() => listo(hacer((x) => T.citar(x, id, f.fecha, f.hora), 'Cita acordada', c.permiso?.si ? 'La familia recibió el aviso.' : undefined))}>Acordar</Button>
    : modo === 'sesion' ? <Button fullWidth size="lg" onPress={() => listo(hacer((x) => T.registrarCita(x, id, cita!.id, f.vino === 'si', f.nota), 'Sesión registrada', f.vino === 'si' && c.pide === 'estudiante' && !c.permiso && !c.riesgo ? 'Pedimos permiso a su familia para seguir.' : undefined))}>Guardar</Button>
      : modo === 'orientar' ? <Button fullWidth size="lg" onPress={() => listo(hacer((x) => T.orientar(x, id, f), 'Recomendaciones enviadas'))}>Enviar</Button>
        : modo === 'salud' ? <Button fullWidth size="lg" onPress={() => listo(hacer((x) => T.derivarSalud(x, id, f.centro, f.motivo), 'Ficha de derivación lista', 'La familia ya la tiene.'))}>Emitir ficha</Button>
          : modo === 'avance' ? <Button fullWidth size="lg" onPress={() => listo(hacer((x) => T.anotarAvance(x, id, f.texto, nombreCorto(yo)), 'Avance anotado', 'Su tutor lo verá.'))}>Guardar</Button>
            : modo === 'riesgo' ? <Button fullWidth size="lg" variant="danger" onPress={() => listo(hacer((x) => T.marcarRiesgo(x, id, f.desdeCasa, nombreCorto(yo)), 'Avisamos a dirección y a su tutor'))}>Avisar ahora</Button>
              : modo === 'cerrar' ? <Button fullWidth size="lg" onPress={() => { if (hacer((x) => T.cerrarCaso(x, id, f.texto), 'Caso cerrado')) cerrar() }}>Cerrar el caso</Button>
                : c.cierra ? undefined : cita && cita.fecha <= d.hoy ? <Button fullWidth size="lg" onPress={() => setModo('sesion')}><NotebookPen className="size-5" /> Registrar la sesión</Button> : !cita && !no ? <Button fullWidth size="lg" onPress={citar}><CalendarPlus className="size-5" /> Acordar una cita</Button> : undefined
  const accion = (m: Modo, I: typeof Home, t: string) => <button key={m} type="button" onClick={() => setModo(m)} className="flex min-h-12 items-center gap-2 rounded-2xl bg-lav-50 px-3 py-2 text-left text-sm font-semibold"><I className="size-4 shrink-0 text-lav-600" aria-hidden="true" />{t}</button>
  return (
    <Hoja abierta cerrar={modo ? () => setModo('') : cerrar} titulo={{ citar: 'Acordar una cita', sesion: 'Registrar la sesión', orientar: 'Recomendaciones', salud: 'Derivar a un centro de salud', avance: 'Cómo va su tratamiento', riesgo: 'Hay un riesgo', cerrar: 'Cerrar el caso', '': nombreCorto(a) }[modo]} detalle={modo ? nombreCorto(a) : `${c.codigo} · ${dondeEstudia(d, a)}`} pie={pie}>
      {modo === 'citar' && <><div className="grid grid-cols-2 gap-3"><Campo id="ps-f" label="Día" tipo="date" min={d.hoy} valor={f.fecha} onChange={(fecha) => p({ fecha })} /><Elegir label="Hora" valor={f.hora} onChange={(hora) => p({ hora })} opciones={HORAS.map((h) => ({ id: h, t: h }))} /></div>{!c.permiso?.si && <p className="text-sm text-muted">{c.riesgo ? 'Por el riesgo, no espera el permiso.' : 'Primera escucha: la pidió el estudiante. Su familia todavía no recibe un aviso.'}</p>}</>}
      {modo === 'sesion' && <><Botonera etiqueta="Asistencia" cols={2} valor={f.vino} onChange={(vino) => p({ vino })} opciones={[{ id: 'si', t: 'Conversamos' }, { id: 'no', t: 'No vino' }]} /><Campo id="ps-n" label="Tu nota" area opcional={f.vino === 'no'} valor={f.nota} onChange={(nota) => p({ nota })} ayuda="Es secreto profesional: solo la ves tú" />{f.vino === 'si' && <p className="rounded-2xl bg-coral-100 p-3 text-sm text-coral-700">Si hay un riesgo para su vida o su seguridad, guarda y marca el riesgo enseguida.</p>}</>}
      {modo === 'orientar' && <><Campo id="ps-a" label="Para el aula" area opcional valor={f.aula} onChange={(aula) => p({ aula })} ayuda="Lo lee su tutor. Di qué hacer, no lo que te contó" /><Campo id="ps-c" label="Para la casa" area opcional valor={f.casa} onChange={(casa) => p({ casa })} ayuda="Lo lee su familia" /></>}
      {modo === 'salud' && <><Campo id="ps-ce" label="Centro de salud" valor={f.centro} onChange={(centro) => p({ centro })} /><Campo id="ps-m" label="Para qué se deriva" area valor={f.motivo} onChange={(motivo) => p({ motivo })} ayuda="Una línea. No copies tus notas" /></>}
      {modo === 'avance' && <Campo id="ps-v" label="Qué dijo la familia o el centro" area valor={f.texto} onChange={(texto) => p({ texto })} ayuda="Lo ve su tutor, sin el motivo" />}
      {modo === 'riesgo' && <><p className="text-sm">Dirección y su tutor reciben el aviso ahora, sin detalles, y se abren los pasos a seguir.</p><Interruptor titulo="El peligro puede venir de su casa" descripcion="No se avisa a su familia: se pide protección" isSelected={f.desdeCasa} onChange={(desdeCasa) => p({ desdeCasa })} /></>}
      {modo === 'cerrar' && <Campo id="ps-x" label="Por qué se cierra" area valor={f.texto} onChange={(texto) => p({ texto })} />}
      {!modo && <>
        <Chip className="self-start" variant="soft" color={e.c}>{e.t}</Chip>
        {T.urgente(c) && !c.riesgo && <p className="rounded-2xl bg-coral-100 p-3 text-sm text-coral-700">Búscale ahora. No lleva cita previa: acuérdala para hoy cuando estén juntos.</p>}
        {c.riesgo && <PasosRiesgo c={c} />}
        <Datos2 filas={[['Desde', fechaMedia(c.abre)], ['Quién', deQuien], ['Tema', T.MOTIVOS[c.motivo]?.t], ['Permiso', c.permiso ? `${c.permiso.si ? 'Sí' : 'No'}, ${c.permiso.por}, ${fechaMedia(c.permiso.fecha)}` : no === 'Falta el permiso de su familia' ? 'Pedido, sin respuesta' : 'Todavía no se pide'], ['Familia', c.riesgo?.casa ? 'No llamar' : <a key="t" className="text-lav-600" href={`tel:+51${apoderadoPor(d, a.apoderado)!.celular}`}>{apoderadoPor(d, a.apoderado)!.celular}</a>]]} />
        {c.observado && <p className="text-sm"><b className="block">{c.pide === 'familia' ? 'Lo que notan en casa' : 'Lo que vio su tutor'}</b>{c.observado}</p>}
        {c.intento && <p className="text-sm"><b className="block">Lo que ya se hizo</b>{c.intento}</p>}
        <ComoApoyar a={a} />
        {c.citas.length > 0 && <div className="flex flex-col gap-2"><p className="flex items-center gap-1.5 font-bold"><Lock className="size-4 text-lav-600" aria-hidden="true" /> Sesiones, solo para ti</p>{[...c.citas].reverse().map((x) => <div key={x.id} className="rounded-2xl bg-lav-50 p-3 text-sm"><p className="flex justify-between gap-2"><b>{mayus(fechaMedia(x.fecha))}, {x.hora}</b><span className="text-muted">{x.estado === 'hecha' ? '' : mayus(x.estado)}</span></p>{x.nota && <p className="mt-1">{x.nota}</p>}</div>)}</div>}
        {(c.aula || c.casa) && <div className="rounded-2xl bg-mint-100 p-3 text-sm text-mint-700">{c.aula && <p><b>Para el aula:</b> {c.aula.texto}</p>}{c.casa && <p className={c.aula ? 'mt-1.5' : ''}><b>Para la casa:</b> {c.casa.texto}</p>}</div>}
        {c.salud && <div className="rounded-2xl bg-lav-50 p-3 text-sm"><b className="block">{c.salud.centro}</b><span className="text-muted">Derivado el {fechaMedia(c.salud.fecha)}. {c.salud.fue ? `Fue el ${fechaMedia(c.salud.fue)}.` : 'Su familia todavía no avisa si fue.'}</span>{c.salud.avances.map((x) => <p key={x.fecha + x.texto} className="mt-1.5"><span className="text-muted">{mayus(fechaMedia(x.fecha))}:</span> {x.texto}</p>)}</div>}
        {c.cierra ? <p className="rounded-2xl bg-mint-100 p-3 text-sm text-mint-700"><Check className="mr-1 inline size-4" aria-hidden="true" />Cerrado el {fechaMedia(c.cierra.fecha)}: {c.cierra.motivo}</p> : <div className="grid grid-cols-2 gap-2">
          {accion('orientar', School, 'Recomendar')}
          {c.salud ? accion('avance', HeartPulse, 'Anotar avance') : (c.permiso?.si || c.riesgo) && accion('salud', HeartPulse, 'Derivar a salud')}
          {!c.riesgo && accion('riesgo', Siren, 'Hay un riesgo')}
          {accion('cerrar', Check, 'Cerrar el caso')}
        </div>}
      </>}
    </Hoja>
  )
}
