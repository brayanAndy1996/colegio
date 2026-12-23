// Ficha del alumno para su familia: recojo, salud y datos.
import { useState } from 'react'
import { Button, Chip } from '@heroui/react'
import { Bus, Check, ChevronRight, DoorOpen, FileText, HeartPulse, Pencil, Pill, Plus, QrCode, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import * as P from '../dominio/recojo'
import * as S from '../dominio/salud'
import { USOS_IMAGEN, imagenDe, permitirImagen } from '../dominio/comunicados'
import { fechaCorta, fechaDoc, fechaMedia, relativa, siguienteLectivo, soloDigitos, sumarDias, titulo, validar } from '../dominio/base'
import { alumnoPor, apoderadoPor, dondeEstudia, nombreCorto, saludDe } from '../dominio/reglas'
import type { Alumno, Salud } from '../dominio/tipos'
import { QrEjemplo } from '../components/QrEjemplo'
import { Documento, type Doc } from '../components/Documentos'
import { Archivo, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Interruptor, Pantalla, Pastillas, SelectorHijo, Titulo, Vacio } from '../components/ui'

const caja = 'rounded-[24px] bg-white p-4 shadow-sm'
const PARENTESCO = ['Madre', 'Padre', 'Abuelo', 'Abuela', 'Tío o tía', 'Hermano o hermana mayor', 'Movilidad particular', 'Otro']
const HORAS = ['9:00 a. m.', '10:00 a. m.', '10:30 a. m.', '11:00 a. m.', '12:00 p. m.', '1:00 p. m.']
export function FichaFamilia() {
  const { d, alumno, param } = useApp()
  const a = alumno!
  const [vista, setVista] = useState<'recojo' | 'salud' | 'datos'>(param === 'salud' ? 'salud' : 'recojo')
  return (
    <Pantalla encabezado={<Encabezado titulo="Ficha del alumno" />}>
      <SelectorHijo />
      <div className="mt-3"><Pastillas etiqueta="Ver" valor={vista} onChange={setVista} opciones={[{ id: 'recojo', t: 'Recojo' }, { id: 'salud', t: `Salud${S.fichaAlDia(d, a) ? '' : ' · por confirmar'}` }, { id: 'datos', t: 'Datos y fotos' }]} /></div>
      <div className="mt-3">{vista === 'recojo' ? <VistaRecojo key={a.id} a={a} /> : vista === 'salud' ? <VistaSalud key={a.id} a={a} /> : <VistaDatos a={a} />}</div>
    </Pantalla>
  )
}

// ---------- Recojo ----------
function VistaRecojo({ a }: { a: Alumno }) {
  const { d, dni, hacer } = useApp()
  const [hoja, setHoja] = useState<'' | 'qr' | 'persona' | 'unavez' | 'retiro' | 'restriccion'>('')
  const V = { nombre: '', dni: '', parentesco: PARENTESCO[4], celular: '', documento: '' }
  const [f, setF] = useState(V)
  const [visto, setVisto] = useState(false)
  const hoyClases = P.estaDentro(d, a)
  const [r, setR] = useState({ fecha: d.hoy, hora: HORAS[3], motivo: '', quien: dni })
  const plan = P.planDe(d, a)
  const personas = P.personasDe(d, a)
  const salio = d.salieron[`${d.hoy}|${a.id}`]
  const autor = (d.autorizados[dni] ?? []).filter((x) => !x.solo)
  const restr = P.restriccionesDe(d, a.id)
  const retiros = d.retiros.filter((x) => x.alumno === a.id && x.fecha >= d.hoy && x.estado !== 'entregado')
  const movil = d.moviles.find((m) => m.alumnos.includes(a.id))
  const cod = P.codigoDe(d, a)
  const e = { nombre: f.nombre.trim().split(/\s+/).length < 2 ? 'Escribe nombres y apellidos' : '', dni: validar.dni(f.dni), celular: validar.celular(f.celular) }
  const abrir = (h: typeof hoja) => { setF(V); setVisto(false); setHoja(h) }
  const agregar = () => {
    setVisto(true)
    if (Object.values(e).some(Boolean)) return
    if (autor.some((x) => x.dni === f.dni) || f.dni === dni) return void hacer(() => A.falla('Esa persona ya está autorizada'))
    hacer((x) => ({ ...x, autorizados: { ...x.autorizados, [dni]: [...(x.autorizados[dni] ?? []), { id: A.nuevoId('a'), nombre: titulo(f.nombre), dni: f.dni, parentesco: f.parentesco, celular: f.celular, estado: 'por validar' as const }] } }), 'Persona agregada', 'Secretaría valida su DNI antes del primer recojo.')
    setHoja('')
  }
  const datosPersona = (con: boolean) => (
    <>
      <Campo id="aut-n" label="Nombres y apellidos" valor={f.nombre} onChange={(v) => setF({ ...f, nombre: v })} error={visto ? e.nombre : ''} />
      <Campo id="aut-d" label="DNI" modo="numeric" valor={f.dni} onChange={(v) => setF({ ...f, dni: soloDigitos(v, 8) })} error={visto ? e.dni : ''} />
      {con && <Campo id="aut-c" label="Celular" modo="tel" valor={f.celular} onChange={(v) => setF({ ...f, celular: soloDigitos(v, 9) })} error={visto ? e.celular : ''} />}
      {con && <Elegir label="Parentesco" valor={f.parentesco} onChange={(v) => setF({ ...f, parentesco: v })} opciones={PARENTESCO.map((x) => ({ id: x, t: x }))} />}
    </>
  )
  return (
    <>
      <div className={`rounded-[28px] p-5 ${salio ? 'bg-mint-100' : 'bg-lav-100'}`}>
        <div className="flex items-center gap-2"><div className="flex-1"><p className={`text-sm font-semibold ${salio ? 'text-mint-700' : 'text-lav-600'}`}>{salio ? `Salió a las ${salio.hora}` : plan.modo === 'solo' ? 'Hoy' : 'Hoy recoge'}</p><p className="mt-1 text-[22px] font-extrabold leading-tight">{salio ? salio.quien : P.quienTexto(d, a, plan)}</p>{!salio && plan.soloHoy && <p className="text-sm text-muted">Cambio solo por hoy</p>}</div><span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-lav-600">{plan.modo === 'movilidad' ? <Bus className="size-7" /> : <ShieldCheck className="size-7" />}</span></div>
        {!salio && hoyClases && (
          <>
            {plan.modo === 'persona' && <Button fullWidth size="lg" className="mt-3" onPress={() => setHoja('qr')}><QrCode className="size-5" /> Ver código de hoy</Button>}
            <div className="mt-3"><Elegir label="Cambiar solo por hoy" valor={plan.modo === 'persona' ? plan.quien : plan.modo} onChange={(v) => hacer((x) => P.elegirRecojo(x, dni, a.id, v === 'solo' ? { modo: 'solo', quien: '' } : v === 'movilidad' ? { modo: 'movilidad', quien: movil!.id } : { modo: 'persona', quien: v }, true), 'Cambio guardado', 'Portería ya lo ve.')} opciones={[...personas.map((x) => ({ id: x.dni, t: x.nombre, d: x.unaVez ? 'Solo por hoy' : x.parentesco })), ...(movil ? [{ id: 'movilidad', t: `Movilidad ${movil.placa}` }] : []), ...(P.puedeSolo(d, a) ? [{ id: 'solo', t: 'Sale sin compañía' }] : [])]} /></div>
            <button type="button" onClick={() => abrir('unavez')} className="mt-2 h-10 w-full text-sm font-semibold text-lav-600">Hoy viene otra persona</button>
          </>
        )}
        {!salio && !hoyClases && <p className="mt-2 text-sm text-muted">El código aparece los días de clases.</p>}
      </div>
      {P.puedeSolo(d, a) && <div className={`mt-3 ${caja}`}><Interruptor titulo={`${a.nombres.split(' ')[0]} puede salir sin compañía`} descripcion="Todos los días. Te avisamos cuando salga" isSelected={d.recojos[a.id]?.modo === 'solo'} onChange={(v) => hacer((x) => P.elegirRecojo(x, dni, a.id, v ? { modo: 'solo', quien: '' } : { modo: 'persona', quien: dni }, false), v ? 'Permiso registrado' : 'Permiso retirado')} /></div>}
      <Titulo>Antes de hora</Titulo>
      <div className="flex flex-col gap-2">
        {retiros.map((x) => <Fila key={x.id} icono={<DoorOpen className="size-5" />} color="bg-peach-100 text-peach-700" titulo={x.origen === 'topico' ? 'Tópico pidió que vengas' : `${x.fecha === d.hoy ? 'Hoy' : fechaMedia(x.fecha)}, ${x.hora}`} detalle={x.respuesta ?? x.motivo} derecha={<Chip size="sm" variant="soft" color={x.estado === 'aprobado' ? 'success' : x.estado === 'rechazado' ? 'danger' : 'warning'}>{x.estado === 'pedido' ? 'En revisión' : x.estado === 'aprobado' ? 'Aprobado' : 'No aprobado'}</Chip>} />)}
        <Button variant="secondary" fullWidth onPress={() => setHoja('retiro')} className="bg-white shadow-sm"><DoorOpen className="size-4" /> Pedir que salga antes</Button>
      </div>
      <Titulo>Personas autorizadas</Titulo>
      <div className="flex flex-col gap-2">
        {[{ id: 'yo', nombre: P.personasDe(d, a)[0]?.nombre ?? '', parentesco: apoderadoPor(d, dni)!.parentesco, dni, estado: 'validado' }, ...autor].map((x) => <Fila key={x.id} icono={x.nombre.split(' ').slice(0, 2).map((y) => y[0]).join('')} color={x.estado === 'validado' ? undefined : 'bg-peach-100 text-peach-700'} titulo={x.nombre} detalle={`${x.parentesco} · DNI ••••${x.dni.slice(-4)}${x.estado === 'validado' ? '' : ' · por validar'}`} derecha={x.id !== 'yo' && <Button isIconOnly size="sm" variant="ghost" aria-label={`Quitar a ${x.nombre}`} onPress={() => hacer((y) => ({ ...y, autorizados: { ...y.autorizados, [dni]: y.autorizados[dni].filter((z) => z.id !== x.id) } }), 'Persona quitada', x.nombre)}><Trash2 className="size-4" /></Button>} />)}
        <Button variant="secondary" fullWidth onPress={() => abrir('persona')} className="bg-white shadow-sm"><Plus className="size-4" /> Agregar persona</Button>
      </div>
      <Titulo>Quién no puede recoger</Titulo>
      <div className="flex flex-col gap-2">
        {restr.map((x) => <Fila key={x.id} icono={<ShieldAlert className="size-5" />} color="bg-coral-100 text-coral-700" titulo={x.nombre} detalle={`${x.documento}${x.intentos.length ? ` · vino el ${x.intentos.at(-1)}` : ''}`} derecha={<Chip size="sm" variant="soft" color={x.estado === 'vigente' ? 'danger' : 'warning'}>{x.estado === 'vigente' ? 'Vigente' : 'Por validar'}</Chip>} />)}
        <button type="button" onClick={() => abrir('restriccion')} className="h-11 text-sm font-semibold text-lav-600">Registrar una orden judicial</button>
      </div>

      <Hoja abierta={hoja === 'qr'} cerrar={() => setHoja('')} titulo="Código de hoy" detalle={`${nombreCorto(a)} · ${dondeEstudia(d, a)}`}>
        <div className="flex flex-col items-center text-center"><div className="rounded-[24px] bg-lav-100 p-4"><QrEjemplo semilla={cod} className="size-44" /></div><p className="mt-3 text-[34px] font-extrabold tracking-[0.18em] tabular">{cod.slice(0, 3)} {cod.slice(3)}</p><p className="mt-1 font-bold">{P.quienTexto(d, a, plan)}</p><p className="text-sm text-muted">Vale solo hoy, {fechaMedia(d.hoy)}. En portería también piden su DNI.</p></div>
      </Hoja>
      <Hoja abierta={hoja === 'persona'} cerrar={() => setHoja('')} titulo="Agregar persona autorizada" detalle="Podrá recoger cualquier día" pie={<Button fullWidth size="lg" onPress={agregar}>Agregar</Button>}>{datosPersona(true)}</Hoja>
      <Hoja abierta={hoja === 'unavez'} cerrar={() => setHoja('')} titulo="Hoy viene otra persona" detalle="Vale solo por hoy. Debe traer su DNI" pie={<Button fullWidth size="lg" onPress={() => { setVisto(true); if (!Object.values(e).some(Boolean) && hacer((x) => P.autorizarUnaVez(x, dni, a.id, f), 'Autorizado solo por hoy', 'Portería ya lo ve.')) setHoja('qr') }}>Autorizar por hoy</Button>}>{datosPersona(true)}</Hoja>
      <Hoja abierta={hoja === 'retiro'} cerrar={() => setHoja('')} titulo="Pedir que salga antes" detalle="Secretaría lo aprueba" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.pedirRetiro(x, dni, { alumno: a.id, ...r }), 'Pedido enviado', 'Te avisamos cuando secretaría lo apruebe.')) { setHoja(''); setR({ ...r, motivo: '' }) } }}>Enviar</Button>}>
        <div className="grid grid-cols-2 gap-3"><Campo id="re-f" label="Fecha" tipo="date" min={d.hoy} valor={r.fecha} onChange={(v) => setR({ ...r, fecha: v })} /><Elegir label="Hora" valor={r.hora} onChange={(v) => setR({ ...r, hora: v })} opciones={HORAS.map((x) => ({ id: x, t: x }))} /></div>
        <Elegir label="Quién viene" valor={r.quien} onChange={(v) => setR({ ...r, quien: v })} opciones={personas.map((x) => ({ id: x.dni, t: x.nombre, d: x.parentesco }))} />
        <Campo id="re-m" label="Motivo" valor={r.motivo} onChange={(v) => setR({ ...r, motivo: v })} placeholder="Ej.: cita médica" />
      </Hoja>
      <Hoja abierta={hoja === 'restriccion'} cerrar={() => setHoja('')} titulo="Registrar una orden judicial" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.pedirRestriccion(x, dni, { alumno: a.id, nombre: f.nombre, dni: f.dni, documento: f.documento }), 'Enviado a dirección', 'Mientras lo revisa, portería consulta antes de entregar.')) setHoja('') }}>Enviar a dirección</Button>}>
        <p className="rounded-2xl bg-lav-50 p-3 text-sm">La madre y el padre pueden recoger a su hijo. El colegio solo puede impedirlo con una resolución judicial o una medida de protección.</p>
        {datosPersona(false)}
        <Archivo nombre="Resolución o medida de protección" ayuda="Obligatorio. Lo ve solo dirección" valor={f.documento} onChange={(v) => setF({ ...f, documento: v })} />
      </Hoja>
    </>
  )
}

// ---------- Salud ----------
function VistaSalud({ a }: { a: Alumno }) {
  const { d, dni, hacer } = useApp()
  const s = saludDe(d, a)
  const apo = apoderadoPor(d, dni)!
  const [edita, setEdita] = useState<Salud | null>(null)
  const [nueva, setNueva] = useState(false)
  const [doc, setDoc] = useState<Doc | null>(null)
  const M = { nombre: '', dosis: '', hora: '10:30 a. m.', motivo: '', desde: siguienteLectivo(sumarDias(d.hoy, -1)), hasta: '', receta: '', caduca: '' }
  const [f, setF] = useState(M)
  const al = S.fichaAlDia(d, a)
  const meds = d.medicinas.filter((m) => m.alumno === a.id && !S.terminada(d, m))
  const ats = S.atencionesDe(d, a.id)
  const h = d.historias[a.id]
  const choque = S.choca(d, a, f.nombre)
  const guardar = () => { if (edita && hacer((x) => S.guardarFicha(x, a.id, edita), 'Ficha confirmada', 'Tópico ya la ve.')) setEdita(null) }
  return (
    <>
      {!al && <div className="mb-3 rounded-[24px] bg-peach-100 p-4"><p className="font-bold">Confirma la ficha de {d.anio}</p><p className="mt-0.5 text-sm text-peach-700">Revisa alergias, condiciones y el número de emergencia.</p><Button fullWidth className="mt-3" onPress={() => setEdita({ ...s, emergencia: s.emergencia || apo.celular })}>Revisar y confirmar</Button></div>}
      <div className={caja}>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Ficha de salud</h2><Button size="sm" variant="secondary" onPress={() => setEdita({ ...s, emergencia: s.emergencia || apo.celular })}><Pencil className="size-4" /> Editar</Button></div>
        <Datos2 filas={[['Alergias', s.alergias || 'Ninguna registrada'], ['Condiciones', s.condiciones || 'Ninguna registrada'], ['Riesgo grave', s.grave ? 'Sí' : ''], ['En una crisis', s.plan ?? ''], ['No puede hacer', s.limite ?? ''], ['Grupo sanguíneo', s.sangre || 'Por completar'], ['Seguro', s.seguro || 'Por completar'], ['Centro de salud', s.centro ?? ''], ['Emergencia', s.emergencia || apo.celular], ['Confirmada', al && s.confirmada ? fechaMedia(s.confirmada) : 'Falta este año']]} />
        {h && <p className="mt-3 text-sm"><b>Tópico recomienda en casa:</b> {h.hogar || 'sin indicaciones'}</p>}
      </div>
      <Titulo>Medicinas en el colegio</Titulo>
      <div className="flex flex-col gap-2">
        {!meds.length && <Vacio>Si necesita una medicina en horas de clases, pídelo aquí con su receta.</Vacio>}
        {meds.map((m) => { const u = d.dosis.find((x) => x.medicina === m.id); return <div key={m.id} className={caja}><p className="flex items-center gap-2 font-semibold"><Pill className="size-4 text-lav-600" /><span className="flex-1">{m.nombre}</span><Chip size="sm" variant="soft" color={m.estado === 'activa' ? 'success' : m.estado === 'observada' ? 'danger' : 'warning'}>{m.estado === 'activa' ? 'En tópico' : m.estado === 'observada' ? 'Falta algo' : 'Llévala a tópico'}</Chip></p><p className="mt-1 text-sm text-muted">{m.dosis} · {m.hora || 'solo si la necesita'} · hasta el {fechaMedia(m.hasta)}</p>{m.obs && <p className="mt-1.5 text-sm text-coral-700">{m.obs}</p>}{m.estado === 'activa' && <p className="mt-1.5 text-sm">Quedan {m.unidades} dosis{u ? `. Última: ${relativa(u.fecha, d.hoy)}, ${u.dada ? u.hora : 'no se dio'}` : ''}</p>}{m.estado === 'por revisar' && <p className="mt-1.5 text-sm">Entrégala en su envase original, con la receta.</p>}<button type="button" className="mt-1 h-9 text-sm font-semibold text-coral-700" onClick={() => hacer((x) => S.suspender(x, m.id), 'Medicina suspendida', 'Tópico ya lo sabe.')}>Suspender</button></div> })}
        <Button variant="secondary" fullWidth onPress={() => { setF(M); setNueva(true) }} className="bg-white shadow-sm"><Plus className="size-4" /> Pedir que le den una medicina</Button>
      </div>
      <Titulo>Atenciones en tópico</Titulo>
      <div className="flex flex-col gap-2">{!ats.length && <Vacio>Sin atenciones este año.</Vacio>}{ats.map((x) => <Fila key={x.id} icono={<HeartPulse className="size-5" />} color="bg-coral-100 text-coral-700" titulo={`${x.motivo}${x.temperatura ? `, ${x.temperatura} °C` : ''}`} detalle={<>{fechaCorta(x.fecha)}, {x.hora} {x.accion}{x.destino && <span className="block font-semibold">{S.DESTINOS[x.destino].t}</span>}{x.motivo === 'Golpe en la cabeza' && <button type="button" className="mt-1 block font-semibold text-lav-600" onClick={() => setDoc({ tipo: 'golpe-cabeza', atencion: x.id })}>Qué vigilar en casa</button>}</>} />)}</div>

      <Hoja abierta={!!edita} cerrar={() => setEdita(null)} titulo={al ? 'Editar la ficha' : `Confirmar la ficha de ${d.anio}`} detalle={nombreCorto(a)} pie={<Button fullWidth size="lg" onPress={guardar}>{al ? 'Guardar' : 'Está correcta'}</Button>}>
        {edita && (
          <>
            <Campo id="s-al" label="Alergias" opcional valor={edita.alergias} onChange={(v) => setEdita({ ...edita, alergias: v })} placeholder="Medicinas, alimentos o picaduras" />
            <Campo id="s-co" label="Condiciones de salud" opcional valor={edita.condiciones} onChange={(v) => setEdita({ ...edita, condiciones: v })} placeholder="Ej.: asma, epilepsia, diabetes" />
            {(edita.alergias.trim() || edita.condiciones.trim()) && <Interruptor titulo="Puede poner en riesgo su vida" isSelected={!!edita.grave} onChange={(v) => setEdita({ ...edita, grave: v })} />}
            {(edita.alergias.trim() || edita.condiciones.trim()) && <Campo id="s-pl" label="Qué hacer en una crisis" opcional={!edita.grave} area valor={edita.plan ?? ''} onChange={(v) => setEdita({ ...edita, plan: v })} ayuda="Lo verán sus docentes" />}
            <Campo id="s-li" label="Qué no puede hacer" opcional valor={edita.limite ?? ''} onChange={(v) => setEdita({ ...edita, limite: v })} placeholder="Ej.: natación hasta julio" />
            <Elegir label="Grupo sanguíneo" valor={edita.sangre || 'O+'} onChange={(v) => setEdita({ ...edita, sangre: v })} opciones={['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((x) => ({ id: x, t: x }))} />
            <Elegir label="Seguro" valor={edita.seguro || 'EsSalud'} onChange={(v) => setEdita({ ...edita, seguro: v })} opciones={['EsSalud', 'SIS', 'Seguro privado', 'Ninguno'].map((x) => ({ id: x, t: x }))} />
            <Campo id="s-ce" label="Centro de salud donde se atiende" opcional valor={edita.centro ?? ''} onChange={(v) => setEdita({ ...edita, centro: v })} />
            <Campo id="s-em" label="Celular de emergencia" modo="tel" valor={edita.emergencia} onChange={(v) => setEdita({ ...edita, emergencia: soloDigitos(v, 9) })} error={edita.emergencia.length === 9 ? validar.celular(edita.emergencia) : ''} />
          </>
        )}
      </Hoja>
      <Hoja abierta={nueva} cerrar={() => setNueva(false)} titulo="Pedir que le den una medicina" detalle="Solo con receta médica" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => S.pedirMedicina(x, dni, { alumno: a.id, ...f }), 'Autorización firmada', 'Lleva la medicina a tópico, en su envase.')) setNueva(false) }}>Firmar y enviar</Button>}>
        <Archivo nombre="Receta médica" ayuda="Obligatoria. Con nombre, dosis y fecha" valor={f.receta} onChange={(v) => setF({ ...f, receta: v })} />
        <Campo id="me-n" label="Medicina" valor={f.nombre} onChange={(v) => setF({ ...f, nombre: v })} placeholder="Ej.: Cetirizina 10 mg" error={choque ? `${choque}.` : ''} />
        <Campo id="me-d" label="Dosis" valor={f.dosis} onChange={(v) => setF({ ...f, dosis: v })} placeholder="Como dice la receta" />
        <Elegir label="Hora" valor={f.hora || 'rescate'} onChange={(v) => setF({ ...f, hora: v === 'rescate' ? '' : v })} opciones={[...HORAS.map((x) => ({ id: x, t: x })), { id: 'rescate', t: 'Solo si la necesita', d: 'Ej.: un inhalador' }]} />
        <Campo id="me-m" label="Para qué" valor={f.motivo} onChange={(v) => setF({ ...f, motivo: v })} />
        <div className="grid grid-cols-2 gap-3"><Campo id="me-i" label="Desde" tipo="date" min={d.hoy} valor={f.desde} onChange={(v) => setF({ ...f, desde: v })} /><Campo id="me-h" label="Hasta" tipo="date" min={f.desde} valor={f.hasta} onChange={(v) => setF({ ...f, hasta: v })} /></div>
        <Campo id="me-v" label="Vencimiento del envase" tipo="date" min={d.hoy} valor={f.caduca} onChange={(v) => setF({ ...f, caduca: v })} />
        <p className="text-sm text-muted">Al enviar, autorizas a tópico a darle esta medicina como indica la receta.</p>
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </>
  )
}

// ---------- Datos ----------
function VistaDatos({ a }: { a: Alumno }) {
  const { d, dni, hacer } = useApp()
  const foto = imagenDe(d, a)
  return (
    <>
      <div className={caja}>
        <p className="font-bold">Fotos de {a.nombres}</p>
        <p className="mt-0.5 text-sm text-muted">{foto ? `Decidiste el ${fechaMedia(d.imagen[a.id].fecha)}. Puedes cambiarlo cuando quieras.` : 'El colegio no publica fotos sin tu permiso. Elige dónde sí.'}</p>
        <div className="mt-3 flex flex-col gap-4">{USOS_IMAGEN.map((u) => <Interruptor key={u.id} titulo={u.t} isSelected={!!foto?.[u.id]} onChange={(v) => hacer((x) => permitirImagen(x, a.id, USOS_IMAGEN.map((y) => y.id).filter((y) => (y === u.id ? v : foto?.[y])), dni), v ? 'Permiso registrado' : 'Permiso retirado', v ? u.t : `Ya no se publicará en: ${u.t.toLowerCase()}`)} />)}</div>
        {!foto && <Button fullWidth variant="secondary" className="mt-4" onPress={() => hacer((x) => permitirImagen(x, a.id, [], dni), 'Respuesta registrada', 'No se publicarán sus fotos.')}>No autorizo ninguno</Button>}
      </div>
      <Titulo>Matrícula</Titulo>
      <Datos2 filas={[['Código', a.matricula.codigo], ['Sección', dondeEstudia(d, a)], ['Nacimiento', fechaDoc(a.nacimiento)], ['DNI', a.id], ['Por regularizar', a.docsPendientes?.join(', ')]]} />
    </>
  )
}

/** Lo urgente de hoy, en el inicio de la familia. */
export function UrgenteSalud() {
  const { d, dni, hijos, hacer } = useApp()
  const [id, setId] = useState('')
  const [quien, setQuien] = useState(dni)
  const rt = d.retiros.filter((r) => r.origen === 'topico' && r.fecha === d.hoy && r.estado === 'aprobado' && hijos.some((h) => h.id === r.alumno))
  const ac = d.accidentes.filter((x) => x.fecha === d.hoy && !x.cerrado && hijos.some((h) => h.id === x.alumno))
  const r = rt.find((x) => x.id === id)
  const a = r && alumnoPor(d, r.alumno)!
  return (
    <>
      {ac.map((x) => { const h = alumnoPor(d, x.alumno)!; return <div key={x.id} className="rounded-[24px] bg-coral-100 p-4"><p className="font-extrabold text-coral-700">{h.nombres} va a un centro de salud</p><p className="mt-1 text-sm">{x.que}</p>{x.traslado ? <><p className="mt-2 text-sm font-bold">{x.traslado.lugar}</p><p className="text-sm">{x.traslado.medio}, con {x.traslado.acompana}. Lleva el DNI de {h.nombres.split(' ')[0]}. Seguro: {x.traslado.seguro}.</p></> : <p className="mt-1 text-sm">Tópico te está llamando.</p>}</div> })}
      {rt.map((x) => { const h = alumnoPor(d, x.alumno)!; const q = P.personasDe(d, h).find((y) => y.dni === x.quien); return <div key={x.id} className="rounded-[24px] bg-coral-100 p-4"><p className="font-extrabold text-coral-700">{h.nombres} está en tópico</p><p className="mt-1 text-sm">{x.motivo}. {q ? `Portería espera a ${q.nombre}.` : 'Necesita ir a casa.'}</p><Button fullWidth size="sm" className="mt-3" variant={q ? 'secondary' : 'primary'} onPress={() => { setQuien(x.quien || dni); setId(x.id) }}>{q ? 'Cambiar quién va' : 'Decir quién va'}</Button></div> })}
      {r && a && <Hoja abierta cerrar={() => setId('')} titulo={`¿Quién va por ${a.nombres}?`} detalle="Portería le pedirá su DNI" pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => P.irPor(x, r.id, dni, quien), 'Listo', 'Portería y tópico ya lo saben.')) setId('') }}>Voy en camino</Button>}><div className="flex flex-col gap-2" role="radiogroup" aria-label="Quién va">{P.personasDe(d, a).map((x) => <button key={x.dni} type="button" role="radio" aria-checked={quien === x.dni} onClick={() => setQuien(x.dni)} className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm ${quien === x.dni ? 'bg-accent text-white' : 'bg-lav-50'}`}><span className="flex-1"><b className="block">{x.nombre}</b>{x.parentesco}</span>{quien === x.dni && <Check className="size-5" />}</button>)}</div></Hoja>}
    </>
  )
}
export function FichasPorConfirmar() {
  const { d, hijos, ir, ver } = useApp()
  const fichas = hijos.filter((h) => !S.fichaAlDia(d, h) && h.ingreso <= d.hoy)
  if (!fichas.length) return null
  return <Fila icono={<FileText className="size-5" />} color="bg-peach-100 text-peach-700" titulo={fichas.length === 1 ? `Ficha de salud de ${fichas[0].nombres}` : `${fichas.length} fichas de salud`} detalle={`Confírmalas para ${d.anio}`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => { ver({ hijo: fichas[0].id }); ir('ficha', 'salud') }} />
}
