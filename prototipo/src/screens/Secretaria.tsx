import { useState } from 'react'
import { Button, Chip, toast } from '@heroui/react'
import { ChevronRight, CircleAlert, ClipboardCheck, Copy, FileCheck2, FileText, Hourglass, Plus, UserPlus, Wallet } from 'lucide-react'
import { useApp } from '../store'
import * as A from '../dominio/acciones'
import { INICIO_CLASES, diasEntre, enumerar, fechaDoc, fechaLarga, fechaMedia, mayus, nombreMes, relativa, semilla, siguienteLectivo, soles, sumarHabiles } from '../dominio/base'
import { GRADO, GRADOS } from '../dominio/catalogo'
import { ausencias, mesesPorRegistrar } from '../dominio/asistencia'
import { porRegistrar } from '../dominio/cierre'
import { pendientes } from '../dominio/pagos'
import { nomina2028 } from '../dominio/plan'
import {
  ETAPA, alumnoPor, alumnosDelAnio, alumnosDelProximo, apoderadoPor, costosAdmision, dondeEstudia, edadAl31Marzo, hayVacante, matriculaAbierta, nombreCorto, nombreLista, plazo, puedeEvaluarse, secciones2028, vacantes, vacantesSeccion,
} from '../dominio/reglas'
import type { DocPost, Postulacion } from '../dominio/tipos'
import { Documento, type Doc } from '../components/Documentos'
import { HojaPago } from '../components/Pago'
import { AvisoApertura } from './Apertura'
import { AvisoRecojo } from './Recojo'
import { AvisoPersonal } from './Personal'
import { AvisoReportes } from './Reportes'
import { AvisoBiblioteca } from './Biblioteca'
import { AvisoInventario } from './Inventario'
import { deSecretaria, nombreTramite, pedir, preparar } from '../dominio/tramites'
import { AccionTarjeta, Botonera, Campo, Datos2, Elegir, Encabezado, Fila, Hoja, Pantalla, Pastillas, SelectorSede, Titulo, Vacio } from '../components/ui'
import { Pasos } from './Matricula'

/** Lo que secretaría tiene que hacer ahora con una postulación. */
export function siguientePaso(p: Postulacion, hoy: string): string {
  if (p.docs.some((x) => x.estado === 'entregado')) return 'Revisar documentos'
  if (p.etapa === 'recibida') return p.docs.some((x) => x.estado === 'observado') ? 'Esperar corrección' : 'Programar cita'
  if (p.etapa === 'citada') return p.cita && p.cita.fecha > hoy ? `Cita ${relativa(p.cita.fecha, hoy)}` : 'Registrar resultado'
  if (p.etapa === 'espera') return 'Esperar vacante'
  if (p.etapa === 'admitida') return 'Esperar el pago'
  if (p.etapa === 'pagada') return 'Registrar matrícula'
  return ETAPA[p.etapa].t
}
const urgente = (p: Postulacion, hoy: string) => ['Revisar documentos', 'Programar cita', 'Registrar resultado', 'Registrar matrícula'].includes(siguientePaso(p, hoy))
const porSiagie = (d: Parameters<typeof alumnosDelAnio>[0]) => [...alumnosDelAnio(d), ...alumnosDelProximo(d)].filter((a) => a.siagie.estado === 'pendiente')

// ---------- Inicio de secretaría ----------
export function InicioSecretaria() {
  const { d, ir, yo, esPrivada, multiSede, sede } = useApp()
  const post = d.postulaciones.filter((p) => urgente(p, d.hoy))
  const tram = d.tramites.filter((t) => deSecretaria(t) && alumnoPor(d, t.alumno)).sort((x, y) => x.limite.localeCompare(y.limite))
  const siagie = porSiagie(d)
  const notas = porRegistrar(d, sede).length
  const pagos = esPrivada ? pendientes(d) : null
  const aus = ausencias(d, sede)
  const meses = mesesPorRegistrar(d, sede)
  const validar = Object.values(d.autorizados).flat().filter((x) => x.estado === 'por validar').length
  const cajaVieja = esPrivada && A.cajaAbierta(d)
  return (
    <Pantalla encabezado={<Encabezado />}>
      <p className="text-sm font-medium text-muted">{mayus(fechaLarga(d.hoy))}</p>
      <h1 className="mt-0.5 text-[30px] font-extrabold leading-tight tracking-tight">Hola, {yo.nombres}</h1>
      {multiSede && <div className="mt-3"><SelectorSede compacto /></div>}

      <div className="mt-4 rounded-[28px] bg-lav-100 p-5">
        <p className="text-sm font-semibold text-lav-600">Por atender hoy</p>
        <p className="mt-1 text-[40px] font-extrabold leading-none tracking-tight tabular">{post.length + tram.length + siagie.length}</p>
        <p className="mt-1.5 text-sm text-muted">{post.length} postulaciones · {tram.length} trámites · {siagie.length} registros en SIAGIE</p>
        <Button fullWidth size="lg" className="mt-4" onPress={() => ir('postular')}><UserPlus className="size-5" /> Matricular alumno nuevo</Button>
      </div>

      <div className="mt-3 flex flex-col gap-2 empty:hidden"><AvisoApertura /><AvisoRecojo /><AvisoPersonal /><AvisoReportes /><AvisoBiblioteca /><AvisoInventario /></div>
      <Titulo accion={{ texto: 'Todas', ruta: 'admision' }}>Matrícula</Titulo>
      <div className="flex flex-col gap-2">
        {post.length === 0 && <Vacio>No hay postulaciones por atender.</Vacio>}
        {post.slice(0, 4).map((p) => <FilaPost key={p.codigo} p={p} />)}
      </div>

      {siagie.length > 0 && <><Titulo>Registrar en SIAGIE</Titulo><Siagie /></>}
      {notas > 0 && <div className="mt-3"><Fila icono={<FileCheck2 className="size-5" />} color="bg-mint-100 text-mint-700" titulo="Notas por registrar en SIAGIE" detalle={`${notas} ${notas === 1 ? 'sección' : 'secciones'}`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('cierre')} /></div>}

      {pagos && (pagos.depositos.length > 0 || pagos.devoluciones.length > 0 || (cajaVieja && cajaVieja.fecha < d.hoy)) && (
        <><Titulo accion={{ texto: 'Caja', ruta: 'cobranza' }}>Pagos</Titulo><div className="flex flex-col gap-2">
          {cajaVieja && cajaVieja.fecha < d.hoy && <Fila icono={<Wallet className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`Falta cerrar la caja del ${fechaMedia(cajaVieja.fecha)}`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('cobranza', 'caja')} />}
          {pagos.depositos.length > 0 && <Fila icono={pagos.depositos.length} color="bg-sky-100 text-sky-700" titulo="Depósitos por confirmar" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('cobranza', 'depositos')} />}
          {pagos.devoluciones.length > 0 && <Fila icono={pagos.devoluciones.length} color="bg-mint-100 text-mint-700" titulo="Devoluciones por pagar" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('cobranza', 'caja')} />}
        </div></>
      )}

      {(aus.length > 0 || meses.length > 0 || validar > 0) && (
        <><Titulo accion={{ texto: 'Ver', ruta: 'asistencia' }}>Asistencia</Titulo><div className="flex flex-col gap-2">
          {aus.length > 0 && <Fila icono={aus.length} color="bg-coral-100 text-coral-700" titulo="Alumnos que faltan 3 días o más" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('asistencia', 'ausencias')} />}
          {meses.length > 0 && <Fila icono={<ClipboardCheck className="size-5" />} color="bg-peach-100 text-peach-700" titulo={`Asistencia de ${enumerar(meses.map((x) => nombreMes(x.mes)))}`} detalle="Por registrar en SIAGIE" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('asistencia', 'mes')} />}
          {validar > 0 && <Fila icono={validar} color="bg-sky-100 text-sky-700" titulo="Personas por validar para el recojo" derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('recojo')} />}
        </div></>
      )}

      <Titulo accion={{ texto: 'Todos', ruta: 'tramites' }}>Trámites</Titulo>
      <div className="flex flex-col gap-2">
        {tram.length === 0 && <Vacio>No hay trámites pendientes.</Vacio>}
        {tram.slice(0, 3).map((t) => {
          const a = alumnoPor(d, t.alumno)
          return <Fila key={t.codigo} icono={<FileText className="size-5" />} titulo={nombreTramite(t.tipo)} detalle={`${a ? nombreCorto(a) : ''} · ${plazo(d.hoy, t.limite)}`} derecha={<ChevronRight className="size-5 text-muted" />} onPress={() => ir('tramites', t.codigo)} />
        })}
      </div>
      <Titulo>Accesos</Titulo>
      <div className="grid grid-cols-2 gap-2.5">
        <AccionTarjeta icono={ClipboardCheck} color="text-sky-700" texto="Buscar un alumno" onPress={() => ir('alumnos')} />
        {esPrivada ? <AccionTarjeta icono={Wallet} color="text-peach-700" texto="Caja y pensiones" onPress={() => ir('cobranza')} /> : <AccionTarjeta icono={FileText} color="text-peach-700" texto="Trámites" onPress={() => ir('tramites')} />}
      </div>
    </Pantalla>
  )
}

function FilaPost({ p }: { p: Postulacion }) {
  const { d, ir } = useApp()
  const paso = siguientePaso(p, d.hoy)
  return (
    <Fila
      icono={p.alumno.nombres[0]} color="bg-sky-100 text-sky-700" etiqueta={`Abrir postulación de ${nombreCorto(p.alumno)}`}
      titulo={nombreCorto(p.alumno)}
      detalle={<>{GRADO[p.grado].nombre} · {p.anio}<span className={`block font-semibold ${urgente(p, d.hoy) ? 'text-lav-600' : 'text-muted'}`}>{paso}</span></>}
      derecha={<ChevronRight className="size-5 text-muted" aria-hidden="true" />} onPress={() => ir('admision', p.codigo)}
    />
  )
}

function Siagie() {
  const { d, hacer } = useApp()
  return (
    <div className="flex flex-col gap-2">
      {porSiagie(d).map((a) => (
        <Fila key={a.id} icono={<Hourglass className="size-5" />} color="bg-peach-100 text-peach-700" titulo={nombreLista(a)}
          detalle={`${dondeEstudia(d, a)} · DNI ${a.id} · ${diasEntre(d.hoy, a.siagie.limite!) < 0 ? 'fuera de plazo' : `quedan ${diasEntre(d.hoy, a.siagie.limite!) * 24} h`}`}
          derecha={<Button size="sm" onPress={() => hacer((x) => A.enSiagie(x, a.id), 'Registrado en SIAGIE', nombreCorto(a))}>Registrado</Button>} />
      ))}
      <p className="text-xs text-muted">SIAGIE no ofrece una conexión pública: secretaría lo registra en su web y aquí deja la marca.</p>
    </div>
  )
}

// ---------- Matrícula: bandeja y expediente ----------
type Filtro = 'atender' | 'proceso' | 'listas' | 'cerradas'
export function Admision() {
  const { param } = useApp()
  return param ? <Expediente key={param} codigo={param} /> : <Bandeja />
}

function Bandeja() {
  const { d, ir, sede, multiSede, rol } = useApp()
  const [filtro, setFiltro] = useState<Filtro>('atender')
  const [nomina, setNomina] = useState(false)
  const todas = d.postulaciones.filter((p) => d.config.niveles[GRADO[p.grado].nivel] && d.config.sedes.some((s) => s.id === p.sede) && (sede === 'todas' || p.sede === sede))
  const grupo: Record<Filtro, Postulacion[]> = {
    atender: todas.filter((p) => urgente(p, d.hoy)),
    proceso: todas.filter((p) => !urgente(p, d.hoy) && ['recibida', 'citada', 'espera', 'admitida'].includes(p.etapa)),
    listas: todas.filter((p) => p.etapa === 'matriculada'),
    cerradas: todas.filter((p) => ['no-admitida', 'desistida'].includes(p.etapa)),
  }
  const grados = GRADOS.filter((g) => d.config.niveles[g.nivel])
  const [anio, setAnio] = useState<'2027' | '2028'>(String(d.anio) as '2027')
  const sedes = d.config.sedes.filter((s) => sede === 'todas' || s.id === sede)
  return (
    <Pantalla encabezado={<Encabezado titulo="Matrícula" derecha={<Button size="sm" onPress={() => ir('postular')}><Plus className="size-4" /> Nuevo</Button>} />}>
      {multiSede && <div className="mb-3"><SelectorSede compacto /></div>}
      <Pastillas etiqueta="Filtrar" valor={filtro} onChange={setFiltro} opciones={[{ id: 'atender', t: `Por atender (${grupo.atender.length})` }, { id: 'proceso', t: `En espera (${grupo.proceso.length})` }, { id: 'listas', t: `Matriculados (${grupo.listas.length})` }, { id: 'cerradas', t: `Cerradas (${grupo.cerradas.length})` }]} />
      <div className="mt-3 flex flex-col gap-2">
        {grupo[filtro].length === 0 && <Vacio dibujo>{filtro === 'atender' ? 'Todo al día. Las postulaciones nuevas aparecen aquí.' : 'No hay postulaciones en esta lista.'}</Vacio>}
        {grupo[filtro].map((p) => <FilaPost key={p.codigo} p={p} />)}
      </div>
      {porSiagie(d).length > 0 && rol === 'secretaria' && <><Titulo>Registrar en SIAGIE</Titulo><Siagie /></>}

      <div className="mb-3 mt-6 flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-bold">Vacantes</h2>
        {d.anio === 2027 && <Elegir label="Año" compacto className="w-28" valor={anio} onChange={(v) => setAnio(v as '2027')} opciones={[{ id: '2027', t: '2027' }, { id: '2028', t: '2028' }]} />}
      </div>
      <div className="flex flex-col gap-2.5 rounded-[24px] bg-white p-4 shadow-sm">
        {grados.map((g) => {
          const v = sedes.map((s) => vacantes(d, Number(anio) as 2027, s.id, g.id)).reduce((x, y) => ({ aforo: x.aforo + y.aforo, ocupadas: x.ocupadas + y.ocupadas, separadas: x.separadas + y.separadas, inclusion: x.inclusion + y.inclusion, libres: x.libres + y.libres }))
          return (
            <div key={g.id} className="grid grid-cols-[7.5rem_1fr_3.6rem] items-center gap-2.5 text-sm">
              <span className="truncate font-semibold">{g.nivel === 'secundaria' ? `${g.corto} secundaria` : g.nivel === 'primaria' ? `${g.corto} primaria` : g.nombre}</span>
              <span className="flex h-2.5 overflow-hidden rounded-full bg-lav-50" role="img" aria-label={`${v.ocupadas} ocupadas, ${v.separadas} separadas de ${v.aforo}`}><span className="bg-accent" style={{ width: `${(v.ocupadas / Math.max(1, v.aforo)) * 100}%` }} /><span className="bg-lav-300" style={{ width: `${(v.separadas / Math.max(1, v.aforo)) * 100}%` }} /></span>
              <span className={`text-right font-bold tabular ${v.libres ? '' : 'text-coral-700'}`}>{v.libres ? `${v.libres} libres` : 'Lleno'}</span>
            </div>
          )
        })}
        <p className="text-xs text-muted">{anio === String(d.anio) ? 'Cupos por aforo de aula, menos matriculados y vacantes separadas.' : 'Según las secciones del plan 2028. Descuenta a quienes pasan de grado y reserva 2 por aula para inclusión.'}</p>
      </div>
      <Button fullWidth variant="secondary" className="mt-3 bg-white shadow-sm" onPress={() => setNomina(true)}><FileCheck2 className="size-4" /> Nómina por sección</Button>
      <Nomina abierta={nomina} cerrar={() => setNomina(false)} />
    </Pantalla>
  )
}

export function Nomina({ abierta, cerrar }: { abierta: boolean; cerrar: () => void }) {
  const { d, secciones } = useApp()
  const [sec, setSec] = useState(secciones[0]?.id ?? '')
  const alumnos = alumnosDelAnio(d).filter((a) => a.seccion === sec).sort((a, b) => nombreLista(a).localeCompare(nombreLista(b), 'es'))
  const copiar = async () => {
    const filas = alumnos.map((a, i) => [i + 1, a.id, a.apellidos, a.nombres, a.sexo, a.nacimiento.split('-').reverse().join('/'), a.matricula.codigo, a.siagie.estado].join('\t'))
    try {
      await navigator.clipboard.writeText(['N.°\tDNI\tApellidos\tNombres\tSexo\tNacimiento\tMatrícula\tSIAGIE', ...filas].join('\n'))
      toast.success('Nómina copiada', { description: 'Pégala en Excel: cada dato va en su columna.' })
    } catch {
      toast.warning('El navegador no permitió copiar')
    }
  }
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Nómina por sección" detalle={`${alumnos.length} alumnos`} pie={<Button fullWidth size="lg" onPress={copiar}><Copy className="size-5" /> Copiar para Excel</Button>}>
      <Elegir label="Sección" valor={sec} onChange={setSec} opciones={secciones.map((s) => ({ id: s.id, t: `${s.nombre} · ${GRADO[s.grado].nivel}`, d: d.config.sedes.find((x) => x.id === s.sede)?.nombre }))} />
      <ol className="flex flex-col text-sm">
        {alumnos.map((a, i) => <li key={a.id} className="flex gap-3 border-b border-separator py-1.5"><span className="w-6 text-right tabular text-muted">{i + 1}</span><span className="flex-1">{nombreLista(a)}</span><span className="tabular text-muted">{a.id}</span></li>)}
      </ol>
    </Hoja>
  )
}

const HORAS = ['8:30 a. m.', '10:00 a. m.', '3:00 p. m.', '4:00 p. m.']
function Expediente({ codigo }: { codigo: string }) {
  const { d, ir, hacer, yo, esPrivada, secciones } = useApp()
  const quien = nombreCorto(yo)
  const p = d.postulaciones.find((x) => x.codigo === codigo)
  const [obs, setObs] = useState<DocPost | null>(null)
  const [texto, setTexto] = useState('')
  const [hoja, setHoja] = useState<'' | 'cita' | 'cerrar' | 'pago' | 'matricula'>('')
  const dias = [1, 2, 3, 4, 5].map((n) => sumarHabiles(d.hoy, n))
  const [fecha, setFecha] = useState(dias[1])
  const [hora, setHora] = useState(HORAS[1])
  const [cierre, setCierre] = useState('')
  const [sec, setSec] = useState('')
  const [dia, setDia] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  if (!p) return <Pantalla encabezado={<Encabezado titulo="Postulación" atras={() => ir('admision')} />}><Vacio>No encontramos esa postulación.</Vacio></Pantalla>

  const evalua = puedeEvaluarse(p.grado, p.alumno.nacimiento, p.anio)
  const cupo = hayVacante(d, p)
  const costos = costosAdmision(d, p.grado, p.anio)
  const revisar = p.docs.some((x) => x.estado === 'entregado')
  const observado = p.docs.some((x) => x.estado === 'observado')
  const abierta = !['matriculada', 'no-admitida', 'desistida'].includes(p.etapa)
  // En 2028 se usan las secciones del plan y su nómina
  const posibles = (p.anio > d.anio ? secciones2028(d) : secciones).filter((s) => s.sede === p.sede && s.grado === p.grado)
  const cupos = (id: string) => { const s = posibles.find((x) => x.id === id)!; return p.anio === d.anio ? vacantesSeccion(d, s) : s.aforo - nomina2028(d).get(id)!.length }
  const abre = matriculaAbierta(d, p.anio)
  const elegida = sec || (posibles.find((s) => cupos(s.id) > 0)?.id ?? '')
  const primeros = p.anio === d.anio && d.hoy >= INICIO_CLASES[d.anio] ? [d.hoy, siguienteLectivo(d.hoy), siguienteLectivo(siguienteLectivo(d.hoy))] : [INICIO_CLASES[2028]]
  const motivos = ['No hay vacantes en el grado', 'La familia desistió', ...(evalua ? ['No alcanzó el nivel en la prueba de ubicación'] : [])]
  const al = p.etapa === 'matriculada' ? alumnoPor(d, p.alumno.dni) : undefined
  const familia = apoderadoPor(d, p.apoderado.dni) ?? p.apoderado

  const accion = () => {
    if (revisar) return <p className="text-sm">Revisa los documentos entregados: márcalos como conformes u obsérvalos.</p>
    if (p.etapa === 'recibida' || p.etapa === 'espera') return (
      <>
        <p className="text-sm">{observado ? 'Hay un documento observado. Puedes esperar la corrección o seguir con declaración jurada.' : evalua ? 'Programa la prueba de ubicación.' : 'Programa la reunión informativa con la familia. En este grado no se evalúa al niño.'}</p>
        <Button fullWidth size="lg" className="mt-3" onPress={() => setHoja('cita')}>Programar {evalua ? 'prueba' : 'reunión'}</Button>
        {p.etapa === 'recibida' && <Button fullWidth size="lg" variant="secondary" className="mt-2 bg-white" isDisabled={!cupo} onPress={() => hacer((x) => A.admitir(x, codigo, quien), 'Admitido', 'Se separó la vacante y la familia recibió su acceso.')}>{cupo ? 'Admitir sin cita' : 'Sin vacantes'}</Button>}
        {p.etapa === 'espera' && <Button fullWidth size="lg" variant="secondary" className="mt-2 bg-white" isDisabled={!cupo} onPress={() => hacer((x) => A.admitir(x, codigo, quien), 'Admitido')}>{cupo ? 'Hay vacante: admitir' : 'Aún sin vacantes'}</Button>}
      </>
    )
    if (p.etapa === 'citada') return (
      <>
        <p className="text-sm">{p.cita!.tipo === 'ubicacion' ? 'Prueba de ubicación' : 'Reunión con la familia'}: <b>{fechaMedia(p.cita!.fecha)}, {p.cita!.hora}</b></p><p className="mt-1 text-sm text-muted">Cuando termine, registra el resultado.</p>
        {p.cita!.fecha > d.hoy && <Button fullWidth size="lg" variant="secondary" className="mt-3 bg-white" onPress={() => hacer((x) => A.irADia(x, p.cita!.fecha), `Hoy es ${fechaLarga(p.cita!.fecha)}`)}>Adelantar la prueba a ese día</Button>}
        <p className={`mt-2 text-sm font-semibold ${cupo ? 'text-mint-700' : 'text-coral-700'}`}>{cupo ? 'Hay vacante en el grado y la sede.' : 'No quedan vacantes en el grado y la sede.'}</p>
        <div className="mt-3 flex gap-2">
          <Button size="lg" variant="secondary" className="flex-1 bg-white" onPress={() => (cupo ? setHoja('cerrar') : hacer((x) => A.cerrarPost(x, codigo, 'espera', 'No hay vacantes por ahora', quien), 'Pasó a lista de espera'))}>{cupo ? 'No admitir' : 'Lista de espera'}</Button>
          <Button size="lg" className="flex-1" isDisabled={!cupo || p.cita!.fecha > d.hoy} onPress={() => hacer((x) => A.admitir(x, codigo, quien), 'Admitido', 'Se separó la vacante y la familia recibió su acceso.')}>Admitir</Button>
        </div>
      </>
    )
    if (p.etapa === 'admitida') return (
      <>
        <p className="text-sm">{abre.abierta ? 'La familia puede pagar desde la app o en caja. La vacante está separada.' : `La vacante está separada. ${abre.motivo}`}</p>
        <Button fullWidth size="lg" className="mt-3" isDisabled={!abre.abierta} onPress={() => setHoja('pago')}>Registrar pago en caja</Button>
      </>
    )
    if (p.etapa === 'pagada') return (
      <>
        <p className="text-sm">{esPrivada ? `Pagó ${soles(p.pago?.total ?? 0)} con ${p.pago?.medio}. ` : ''}{abre.abierta ? 'Asigna la sección y completa la matrícula.' : `La vacante está separada. ${abre.motivo}`}</p>
        <Button fullWidth size="lg" className="mt-3" isDisabled={!abre.abierta} onPress={() => { setDia(primeros[primeros.length > 1 ? 1 : 0]); setHoja('matricula') }}>Registrar matrícula</Button>
      </>
    )
    if (al) return (
      <>
        <p className="text-sm"><b>{al.matricula.codigo}</b> · {dondeEstudia(d, al)}, desde el {fechaMedia(al.ingreso)}.</p>
        <div className="mt-3 flex gap-2">
          <Button className="flex-1 bg-white" variant="secondary" onPress={() => hacer((x) => { const [r, c] = pedir(x, al.apoderado, { tipo: 'constancia-matricula', alumno: al.id, motivo: 'Matrícula nueva' }, nombreCorto(yo)); return preparar(r, c, nombreCorto(yo)) }, 'Constancia enviada a dirección', 'La familia la verá en la app cuando esté firmada.')}>Constancia</Button>
          <Button className="flex-1" onPress={() => setDoc({ tipo: 'ficha-matricula', alumno: al.id })}>Ficha única</Button>
        </div>
      </>
    )
    return <p className="text-sm">{p.motivo}</p>
  }

  return (
    <Pantalla encabezado={<Encabezado titulo={p.codigo} atras={() => ir('admision')} />}>
      <div className="rounded-[28px] bg-lav-100 p-5">
        <div className="flex items-center justify-between gap-2"><Chip size="sm" color={ETAPA[p.etapa].c}>{ETAPA[p.etapa].t}</Chip><span className="text-xs text-muted">{p.canal === 'web' ? 'Web' : 'Ventanilla'} · {fechaMedia(p.creada)}</span></div>
        <p className="mt-2 text-[24px] font-extrabold leading-tight">{nombreCorto(p.alumno)}</p>
        <p className="mb-4 text-sm text-muted">{GRADO[p.grado].nombre} · {p.anio} · {d.config.sedes.find((s) => s.id === p.sede)?.nombre}</p>
        {accion()}
      </div>

      <Titulo>Documentos</Titulo>
      <div className="flex flex-col gap-2">
        {p.docs.map((x) => (
          <div key={x.id} className="rounded-[20px] bg-white p-3.5 shadow-sm">
            <div className="flex items-start gap-2 text-sm">
              <span className="min-w-0 flex-1"><b className="block leading-snug">{x.nombre}</b><span className="block truncate text-muted">{x.estado === 'observado' ? `Observado: ${x.obs}` : x.archivo ?? 'No entregado: declaración jurada'}</span></span>
              {x.estado !== 'entregado' && <Chip size="sm" variant="soft" color={x.estado === 'validado' ? 'success' : x.estado === 'observado' ? 'danger' : 'warning'}>{x.estado === 'validado' ? 'Conforme' : x.estado === 'observado' ? 'Observado' : 'Pendiente'}</Chip>}
            </div>
            {x.estado === 'entregado' && abierta && (
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="secondary" className="flex-1" onPress={() => { setObs(x); setTexto('') }}>Observar</Button>
                <Button size="sm" className="flex-1" onPress={() => hacer((y) => A.documento(y, codigo, x.id, 'validado', quien))}>Conforme</Button>
              </div>
            )}
          </div>
        ))}
      </div>

      <Titulo>Datos</Titulo>
      <div className="flex flex-col gap-2">
        <Datos2 filas={[['Alumno', `${p.alumno.nombres} ${p.alumno.apellidos}`], ['DNI', p.alumno.dni], ['Nacimiento', fechaDoc(p.alumno.nacimiento)], [`Edad al 31 mar ${p.anio}`, `${edadAl31Marzo(p.alumno.nacimiento, p.anio)} años`], ['Procedencia', p.procedencia], ['Inclusión', p.nee ? 'Requiere apoyos' : ''], ['Hermanos', p.hermano ? 'Ya estudian en el colegio' : '']]} />
        <Datos2 filas={[['Apoderado', `${familia.nombres} ${familia.apellidos}`], ['Parentesco', familia.parentesco], ['DNI', familia.dni], ['Celular', familia.celular], ['Correo', familia.correo], ['Dirección', familia.direccion]]} />
      </div>
      {abierta && <><Titulo>Avance</Titulo><div className="rounded-[24px] bg-white p-4 shadow-sm"><Pasos p={p} /></div></>}
      <Titulo>Historial</Titulo>
      <ol className="flex flex-col gap-2 rounded-[24px] bg-white p-4 text-sm shadow-sm">{[...p.historial].reverse().map((h, i) => <li key={i}><b>{h.texto}</b><span className="block text-muted">{fechaMedia(h.fecha)} · {h.quien}</span></li>)}</ol>
      {abierta && p.etapa !== 'pagada' && <button type="button" onClick={() => { setCierre('La familia desistió'); setHoja('cerrar') }} className="mt-4 h-11 w-full text-sm font-semibold text-coral-700">Cerrar postulación</button>}

      <Hoja abierta={!!obs} cerrar={() => setObs(null)} titulo="Observar documento" detalle={obs?.nombre} pie={<Button fullWidth size="lg" isDisabled={texto.trim().length < 5} onPress={() => { if (hacer((x) => A.documento(x, codigo, obs!.id, 'observado', quien, { obs: texto.trim() }), 'Observación enviada', 'La familia puede volver a subirlo.')) setObs(null) }}>Enviar observación</Button>}>
        <Campo id="obs" label="Qué debe corregir" area valor={texto} onChange={setTexto} placeholder="Ej.: la foto está borrosa" />
      </Hoja>
      <Hoja abierta={hoja === 'cita'} cerrar={() => setHoja('')} titulo={evalua ? 'Prueba de ubicación' : 'Reunión informativa'} detalle={nombreCorto(p.alumno)} pie={<Button fullWidth size="lg" onPress={() => { if (hacer((x) => A.citar(x, codigo, fecha, hora, quien), 'Cita programada', `${fechaMedia(fecha)}, ${hora}`)) setHoja('') }}>Programar y avisar</Button>}>
        <Botonera etiqueta="Día" cols={5} valor={fecha} onChange={setFecha} opciones={dias.map((x) => ({ id: x, t: fechaMedia(x) }))} />
        <Botonera etiqueta="Hora" cols={2} valor={hora} onChange={setHora} opciones={HORAS.map((x) => ({ id: x, t: x }))} />
      </Hoja>
      <Hoja abierta={hoja === 'cerrar'} cerrar={() => setHoja('')} titulo="Cerrar postulación" detalle={nombreCorto(p.alumno)} pie={<Button fullWidth size="lg" variant="danger" isDisabled={!cierre} onPress={() => { if (hacer((x) => A.cerrarPost(x, codigo, cierre === 'La familia desistió' ? 'desistida' : 'no-admitida', cierre, quien), 'Postulación cerrada')) setHoja('') }}>Cerrar</Button>}>
        <Elegir label="Motivo" valor={cierre} onChange={setCierre} opciones={motivos.map((x) => ({ id: x, t: x }))} />
        {!evalua && <p className="flex gap-2 rounded-2xl bg-peach-100 p-3 text-sm text-peach-700"><CircleAlert className="mt-0.5 size-4" /> En inicial y 1.° de primaria no se puede rechazar por el desempeño del niño.</p>}
      </Hoja>
      {costos && <HojaPago caja abierta={hoja === 'pago'} cerrar={() => setHoja('')} titulo="Pago en caja" detalle={`Cuota de ingreso ${soles(costos.ingreso)} + matrícula ${soles(costos.matricula)}`} total={costos.total} codigo={String(semilla(codigo) % 99999999)} pagar={(m) => { if (hacer((x) => A.pagarAdmision(x, codigo, m, true), 'Pago registrado', (b) => `Boletas ${b.join(' y ')}`)) setHoja('') }} />}
      <Hoja abierta={hoja === 'matricula'} cerrar={() => setHoja('')} titulo="Registrar matrícula" detalle={`${nombreCorto(p.alumno)} · ${GRADO[p.grado].nombre}`} pie={<Button fullWidth size="lg" isDisabled={!elegida} onPress={() => { if (hacer((x) => A.matricular(x, codigo, elegida, dia, quien), 'Matrícula registrada', 'Ya figura en su sección y la familia recibió el aviso.')) setHoja('') }}>Matricular</Button>}>
        <Botonera etiqueta="Sección" cols={2} valor={elegida} onChange={setSec} opciones={posibles.map((s) => ({ id: s.id, t: `${s.nombre} · ${cupos(s.id) > 0 ? `${cupos(s.id)} ${cupos(s.id) === 1 ? 'vacante' : 'vacantes'}` : 'completa'}`, off: cupos(s.id) <= 0 }))} />
        <Botonera etiqueta="Primer día de clases" cols={primeros.length} valor={dia} onChange={setDia} opciones={primeros.map((x) => ({ id: x, t: primeros.length > 1 ? mayus(relativa(x, d.hoy)) : fechaDoc(x) }))} />
        {p.docs.some((x) => x.estado === 'falta' || x.estado === 'observado') && <p className="rounded-2xl bg-peach-100 p-3 text-sm text-peach-700">Quedará por regularizar con declaración jurada: {p.docs.filter((x) => x.estado === 'falta' || x.estado === 'observado').map((x) => x.nombre.toLowerCase()).join(', ')}.</p>}
        {p.anio === d.anio && primeros.length > 1 && p.procedencia && <p className="text-sm text-muted">Es un traslado desde {p.procedencia}: hay 72 horas para registrarlo en SIAGIE.</p>}
      </Hoja>
      <Documento doc={doc} cerrar={() => setDoc(null)} />
    </Pantalla>
  )
}
