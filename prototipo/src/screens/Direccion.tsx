import { useMemo, useState } from 'react'
import { Alert, Button, Checkbox, CheckboxGroup, Chip, Description, Label, Radio, RadioGroup, toast } from '@heroui/react'
import { AlertTriangle, BookX, Building2, CalendarRange, FileCheck2, GraduationCap, Info, Plus, School, ShieldAlert, Trash2, UserPlus, Users, Wallet, type LucideIcon } from 'lucide-react'
import { useApp, type Ruta } from '../store'
import { AvisoInclusion } from './Inclusion'
import { AvisoTutoria } from './Tutoria'
import { FIN_CLASES, INICIO_CLASES, diaSemana, esLectivo, fechaCorta, fechaLarga, fechaMedia, mayus, miles, soles, sumarDias, sumarHabiles } from '../dominio/base'
import { NIVELES, NIVEL_NOMBRE } from '../dominio/catalogo'
import { tablero } from '../dominio/cierre'
import { ausencias, siguienteAusencia } from '../dominio/asistencia'
import { pendientesDe } from '../dominio/disciplina'
import { pendientes } from '../dominio/pagos'
import { FECHAS_2028, alertas, alumnosDelAnio, asistenciaGrupo, cobranza, dondeEstudia, gradoDe, nivelesAbiertos, nombreCorto, nombrePeriodo, periodoEnCierre, plazo, seccionPor, tarifa } from '../dominio/reglas'
import type { Sede } from '../dominio/tipos'
import { IlusSede } from '../components/Ilustraciones'
import { AvisoApertura } from './Apertura'
import { AvisoVisitas } from './Visitas'
import { AvisoSalud } from './Topico'
import { AvisoRecojo } from './Recojo'
import { AvisoPersonal } from './Personal'
import { AvisoAcompana } from './Acompana'
import { AvisoReportes } from './Reportes'
import { AvisoBiblioteca } from './Biblioteca'
import { AvisoInventario } from './Inventario'
import { AvisoComedor } from './Comedor'
import { AvisoTramites } from './Tramites'
import { leerLogo } from '../components/Tarjeta'
import { AccionTarjeta, Anillo, Campo, Datos2, Elegir, Encabezado, Fila, Interruptor, Pantalla, SelectorSede, Titulo, Vacio } from '../components/ui'
import { Nomina } from './Secretaria'

export function InicioDireccion() {
  const { d, sede, esPrivada, multiSede, ver, ir, yo, secciones } = useApp()
  const [nomina, setNomina] = useState(false)
  const x = useMemo(() => {
    const todos = alumnosDelAnio(d)
    const mios = todos.filter((a) => sede === 'todas' || seccionPor(d, a.seccion)!.sede === sede)
    const dias: string[] = []
    for (let f = sumarDias(d.hoy, -1); dias.length < 5; f = sumarDias(f, -1)) if (esLectivo(f)) dias.unshift(f)
    return {
      mios, hoy: asistenciaGrupo(d, mios, d.hoy), dias: dias.map((f) => ({ f, v: asistenciaGrupo(d, mios, f).pct })),
      niveles: NIVELES.filter((n) => d.config.niveles[n]).map((n) => ({ n, v: asistenciaGrupo(d, mios.filter((a) => gradoDe(d, a).nivel === n), d.hoy) })),
      alertas: alertas(d, mios), cob: cobranza(d, mios),
      sedes: d.config.sedes.map((s) => { const al = todos.filter((a) => seccionPor(d, a.seccion)!.sede === s.id); return { s, n: al.length, v: asistenciaGrupo(d, al, d.hoy).pct } }),
    }
  }, [d, sede])
  const min = Math.min(...x.dias.map((y) => y.v))
  const casos = d.incidencias.filter((i) => i.estado !== 'cerrada').map((i) => pendientesDe(d, i))
  const inc = casos.length
  const urge = casos.filter((p) => p.some((q) => q.limite && q.limite <= sumarHabiles(d.hoy, 1))).length
  const aus = ausencias(d, sede)
  const demuna = aus.filter((y) => siguienteAusencia(y) === 'Informar a la DEMUNA').length
  const rec = d.reclamos.filter((r) => r.estado === 'pendiente').sort((a, b) => a.limite.localeCompare(b.limite))
  const rect = d.rectificaciones.filter((r) => r.estado === 'pendiente').length
  const pagos = pendientes(d)
  const solicitudes = esPrivada ? pagos.becas.length + pagos.acuerdos.length : 0
  const enCierre = periodoEnCierre(d)
  const cierre = useMemo(() => (enCierre === null ? null : tablero(d, enCierre, sede)), [d, enCierre, sede])
  // Desde octubre recuerda el plazo de la Ley 32562
  const plan = d.anio === 2027 && esPrivada && !d.plan.costosInformados && d.hoy >= '2027-10-01'
  const abierto = !!cierre && cierre.cerradas.length < cierre.filas.length
  return (
    <Pantalla encabezado={<Encabezado />}>
      <p className="text-sm font-medium text-muted">{mayus(fechaLarga(d.hoy))}</p>
      <h1 className="mt-0.5 text-[30px] font-extrabold leading-tight tracking-tight">Hola, {yo.nombres}</h1>
      <div className="mt-3">{multiSede ? <SelectorSede compacto /> : <Chip variant="soft" color="accent">{d.config.sedes[0].nombre}</Chip>}</div>
      <div className="mt-4 flex items-center gap-4 rounded-[28px] bg-lav-100 p-5">
        <div className="flex-1"><p className="text-sm font-semibold text-lav-600">Asistencia de hoy</p><p className="mt-1 text-[40px] font-extrabold leading-none tracking-tight tabular">{x.hoy.total ? `${x.hoy.pct}%` : '—'}</p><p className="mt-1.5 text-sm text-muted">{esLectivo(d.hoy) ? `${miles(x.hoy.van)} de ${miles(x.hoy.total)} alumnos${x.hoy.sin ? ` · ${x.hoy.sin} por registrar` : ''}` : 'Hoy no hay clases'}</p></div>
        <Anillo valor={x.hoy.pct} texto={<Users className="size-6 text-lav-600" />} etiqueta="Asistencia de hoy" tam="5rem" />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {([
          { t: 'Alumnos', v: miles(x.mios.length), I: GraduationCap, c: 'bg-sky-100 text-sky-700', r: 'alumnos' },
          { t: 'Incidencias', v: inc, I: AlertTriangle, c: 'bg-coral-100 text-coral-700', r: 'convivencia' },
          esPrivada
            ? { t: 'Con deuda', v: x.cob.morosos.length, I: Wallet, c: 'bg-peach-100 text-peach-700', r: 'cobranza' }
            : { t: 'Secciones', v: secciones.filter((s) => sede === 'todas' || s.sede === sede).length, I: Building2, c: 'bg-mint-100 text-mint-700', r: 'horarios' },
        ] as { t: string; v: string | number; I: LucideIcon; c: string; r: Ruta }[]).map(({ t, v, I, c, r }) => (
          <button key={t} type="button" onClick={() => ir(r)} className="rounded-[22px] bg-white p-3.5 text-left shadow-sm"><span className={`flex size-9 items-center justify-center rounded-xl ${c}`}><I className="size-4.5" aria-hidden="true" /></span><p className="mt-2 text-xl font-extrabold tabular">{v}</p><p className="text-xs font-semibold text-muted">{t}</p></button>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-2 empty:hidden"><AvisoTutoria /><AvisoTramites /><AvisoRecojo /><AvisoPersonal /><AvisoAcompana /><AvisoSalud /><AvisoInclusion /><AvisoApertura /><AvisoVisitas /><AvisoReportes /><AvisoBiblioteca /><AvisoInventario /><AvisoComedor /></div>
      {(rec.length > 0 && esPrivada) || rect > 0 || abierto || plan || solicitudes > 0 || urge > 0 || demuna > 0 ? (
        <><Titulo>Pendientes de dirección</Titulo><div className="flex flex-col gap-2">
          {abierto && <Fila icono={<FileCheck2 className="size-5" />} color="bg-mint-100 text-mint-700" titulo={`Cierre del ${nombrePeriodo(d, enCierre!)}`} detalle={`${cierre!.entregados} de ${cierre!.registros} registros · ${cierre!.listas.length} secciones listas`} onPress={() => ir('cierre')} />}
          {plan && <Fila icono={<CalendarRange className="size-5" />} color="bg-peach-100 text-peach-700" titulo="Costos 2028 por informar" detalle={d.hoy > FECHAS_2028.costos ? 'El plazo ya venció' : `Hasta el ${fechaMedia(FECHAS_2028.costos)}`} onPress={() => ir('plan', 'informacion')} />}
          {urge > 0 && <Fila icono={urge} color="bg-coral-100 text-coral-700" titulo="Casos de convivencia con plazo hasta mañana" onPress={() => ir('convivencia')} />}
          {demuna > 0 && <Fila icono={demuna} color="bg-peach-100 text-peach-700" titulo="Ausencias por informar a la DEMUNA" onPress={() => ir('asistencia', 'ausencias')} />}
          {solicitudes > 0 && <Fila icono={solicitudes} color="bg-rose-100 text-rose-700" titulo="Becas y acuerdos por responder" onPress={() => ir('cobranza', 'solicitudes')} />}
          {rect > 0 && <Fila icono={rect} titulo="Rectificaciones de notas por aprobar" onPress={() => ir('cierre')} />}
          {esPrivada && rec.slice(0, 2).map((r) => <Fila key={r.codigo} icono={<ShieldAlert className="size-5" />} color="bg-peach-100 text-peach-700" titulo={mayus(`${r.tipo} ${r.codigo}`)} detalle={`Responder: ${plazo(d.hoy, r.limite)}`} onPress={() => ir('cobranza', r.codigo)} />)}
        </div></>
      ) : null}
      <div className="mt-3 rounded-[28px] bg-white p-5 shadow-sm">
        <p className="font-bold">Asistencia, últimos 5 días de clase</p>
        <div className="mt-4 flex h-36 items-end justify-between gap-3" role="img" aria-label={x.dias.map((y) => `${fechaMedia(y.f)} ${y.v}%`).join(', ')}>
          {x.dias.map((y) => <div key={y.f} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"><span className="text-xs font-bold tabular">{y.v}</span><span className={`w-full max-w-9 rounded-xl ${y.v === min ? 'bg-peach-400' : 'bg-accent'}`} style={{ height: `${Math.max(8, ((y.v - 85) / 15) * 100)}%` }} /><span className="text-xs font-semibold text-muted">{'DLMXJVS'[diaSemana(y.f)]}</span></div>)}
        </div>
        <p className="mt-3 text-sm text-muted">En porcentaje; el eje empieza en 85. El día más bajo fue el {fechaMedia(x.dias.find((y) => y.v === min)!.f)}.</p>
      </div>
      {esLectivo(d.hoy) && <Titulo>Hoy por nivel</Titulo>}
      <div className={`flex-col gap-2.5 rounded-[24px] bg-white p-4 shadow-sm ${esLectivo(d.hoy) ? 'flex' : 'hidden'}`}>
        {x.niveles.map(({ n, v }) => <div key={n} className="flex items-center gap-3"><span className="w-20 text-sm font-semibold">{NIVEL_NOMBRE[n]}</span><span className="h-3 flex-1 overflow-hidden rounded-full bg-lav-50"><span className="block h-full rounded-full bg-accent" style={{ width: `${v.pct}%` }} /></span><span className="w-12 text-right text-sm font-bold tabular">{v.pct}%</span></div>)}
      </div>
      <Titulo>Alertas tempranas ({x.alertas.length})</Titulo>
      <div className="flex flex-col gap-2">
        {!x.alertas.length && <Vacio>Sin alertas.</Vacio>}
        {x.alertas.slice(0, 4).map((y) => <Fila key={y.a.id} icono={y.tipo === 'notas' ? <BookX className="size-5" /> : <AlertTriangle className="size-5" />} color={y.tipo === 'notas' ? 'bg-lav-100 text-lav-600' : 'bg-peach-100 text-peach-700'} titulo={nombreCorto(y.a)} detalle={<>{y.motivo}<span className="block text-xs">{dondeEstudia(d, y.a)}</span></>} onPress={() => ir('alumnos', y.a.id)} />)}
      </div>
      {multiSede && sede === 'todas' && <><Titulo>Sedes</Titulo><div className="flex flex-col gap-2">{x.sedes.map(({ s, n, v }) => <button key={s.id} type="button" onClick={() => ver({ sede: s.id })} className="flex items-center gap-3 rounded-[22px] bg-white p-3 text-left shadow-sm"><IlusSede color={s.color} className="h-12 w-14 shrink-0" /><span className="min-w-0 flex-1"><span className="block font-semibold">{s.nombre}</span><span className="block text-sm text-muted">{s.distrito} · {miles(n)} alumnos</span></span><span className="text-right"><span className="block font-extrabold tabular">{n && esLectivo(d.hoy) ? `${v}%` : '—'}</span><span className="block text-xs text-muted">hoy</span></span></button>)}</div></>}
      <Titulo>Acciones</Titulo>
      <div className="grid grid-cols-2 gap-2.5">
        <AccionTarjeta icono={FileCheck2} color="text-mint-700" texto="Nómina por sección" onPress={() => setNomina(true)} />
        {d.anio === 2027 ? <AccionTarjeta icono={CalendarRange} color="text-lav-600" texto="Planificación 2028" onPress={() => ir('plan')} /> : <AccionTarjeta icono={School} color="text-lav-600" texto="Inicio de clases" onPress={() => ir('apertura')} />}
        <AccionTarjeta icono={UserPlus} color="text-sky-700" texto="Admisión y matrícula" onPress={() => ir('admision')} />
        <AccionTarjeta icono={ShieldAlert} color="text-coral-700" texto="Convivencia" onPress={() => ir('convivencia')} />
      </div>
      <Nomina abierta={nomina} cerrar={() => setNomina(false)} />
    </Pantalla>
  )
}

const NUEVAS: Omit<Sede, 'id'>[] = [{ nombre: 'Sede Este', distrito: 'Ate', color: 'sky' }, { nombre: 'Sede Oeste', distrito: 'San Miguel', color: 'lav' }, { nombre: 'Sede Callao', distrito: 'Callao', color: 'peach' }]
/** El logo del colegio sale en los documentos y en la imagen que comparten las familias. */
function LogoColegio() {
  const { d, configurar } = useApp()
  const [error, setError] = useState('')
  const subir = async (f?: File) => { if (!f) return; try { configurar({ logo: await leerLogo(f) }); setError(''); toast.success('Logo actualizado') } catch (e) { setError((e as Error).message) } }
  return (
    <div className="mt-4 flex items-center gap-3">
      <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-lav-50">{d.config.logo ? <img src={d.config.logo} alt="Logo del colegio" className="max-h-full max-w-full" /> : <School className="size-7 text-lav-600" aria-hidden="true" />}</span>
      <div className="min-w-0 flex-1"><p className="text-sm font-semibold">Logo del colegio</p><p className="text-xs text-muted">PNG con fondo transparente. Sale en los documentos y en lo que comparten las familias.</p>{error && <p className="text-xs font-semibold text-coral-700" role="alert">{error}</p>}
        <div className="mt-2 flex gap-2"><label className="flex h-9 cursor-pointer items-center rounded-xl bg-lav-100 px-3 text-sm font-semibold text-lav-600">{d.config.logo ? 'Cambiar' : 'Subir logo'}<input id="conf-logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={(e) => { void subir(e.target.files?.[0]); e.target.value = '' }} /></label>{d.config.logo && <Button size="sm" variant="tertiary" onPress={() => configurar({ logo: undefined })}>Quitar</Button>}</div>
      </div>
    </div>
  )
}
export function Configuracion() {
  const { d, configurar, sede, ver, esPrivada } = useApp()
  const c = d.config
  const niveles = NIVELES.filter((n) => c.niveles[n])
  const [nombre, setNombre] = useState(c.colegio)
  const [pen, setPen] = useState({ inicial: String(c.pension.inicial), primaria: String(c.pension.primaria), secundaria: String(c.pension.secundaria), ingreso: String(c.cuotaIngreso) })
  const num = (v: string) => v.replace(/\D/g, '').slice(0, 5)
  const mal = (v: string) => (Number(v) >= 50 ? '' : 'Desde S/ 50')
  const agregar = () => { const l = NUEVAS.find((s) => !c.sedes.some((x) => x.nombre === s.nombre)); if (l) configurar({ sedes: [...c.sedes, { ...l, id: l.nombre.toLowerCase().replace(/\s/g, '-') }] }) }
  const caja = 'mt-3 rounded-[28px] bg-white p-5 shadow-sm'
  return (
    <Pantalla encabezado={<Encabezado titulo="Configuración" />}>
      <p className="text-[15px] text-muted">Un solo sistema para colegios privados y públicos. Los cambios se ven al instante.</p>
      <section className={caja}><Campo id="conf-n" label="Nombre del colegio" valor={nombre} onChange={(v) => { setNombre(v); if (v.trim().length > 3) configurar({ colegio: v }) }} error={nombre.trim().length > 3 ? '' : 'Escribe el nombre'} /><LogoColegio /></section>
      <section className={caja}>
        <RadioGroup value={c.gestion} onChange={(v) => configurar({ gestion: v as typeof c.gestion })}>
          <Label className="text-base font-bold">Tipo de gestión</Label>
          {([['privada', 'Privada', 'Pensiones, boletas y Libro de Reclamaciones.'], ['publica', 'Pública (nacional)', 'Sin cobros: matrícula gratuita y sin pensiones.']] as const).map(([v, t, x]) => <Radio key={v} value={v} className="mt-2"><Radio.Content><Radio.Control><Radio.Indicator /></Radio.Control><span><span className="block font-semibold">{t}</span><Description>{x}</Description></span></Radio.Content></Radio>)}
        </RadioGroup>
      </section>
      {esPrivada && (
        <section className={caja}>
          {d.anio === 2028 && <><p className="text-base font-bold">Costos 2028</p><p className="text-sm text-muted">Se informaron antes de la matrícula y ya no cambian durante el año.</p><div className="mt-2"><Datos2 filas={NIVELES.filter((n) => c.niveles[n]).map((n) => [`Pensión ${NIVEL_NOMBRE[n].toLowerCase()}`, soles(tarifa(d, n, 2028).pension)])} /></div></>}
          <div className={d.anio === 2028 ? 'hidden' : ''}>
          <p className="text-base font-bold">Costos 2027</p><p className="text-sm text-muted">Cámbialos para simular tu colegio. En uno real ya no se mueven durante el año: se informan antes de la matrícula. La matrícula cuesta igual que una pensión, el máximo legal.</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {NIVELES.map((n) => <Campo key={n} id={`pen-${n}`} label={`Pensión ${NIVEL_NOMBRE[n].toLowerCase()}`} modo="numeric" valor={pen[n]} onChange={(v) => setPen({ ...pen, [n]: num(v) })} error={mal(pen[n])} />)}
            <Campo id="pen-i" label="Cuota de ingreso" modo="numeric" valor={pen.ingreso} onChange={(v) => setPen({ ...pen, ingreso: num(v) })} />
          </div>
          <Button className="mt-3" variant="secondary" fullWidth isDisabled={NIVELES.some((n) => mal(pen[n]))} onPress={() => { configurar({ pension: { inicial: +pen.inicial, primaria: +pen.primaria, secundaria: +pen.secundaria }, cuotaIngreso: +pen.ingreso }); toast.success('Costos actualizados', { description: 'Se aplican a las cuotas que aún no se pagan.' }) }}>Guardar costos</Button>
          </div>
          <p className="mt-6 text-base font-bold">Cobranza</p><p className="text-sm text-muted">Solo vale lo que se informó por escrito antes de la matrícula.</p>
          <div className="mt-3 flex flex-col gap-4">
            <Interruptor titulo="Interés legal por atraso" descripcion="1.99% al año: S/ 0.79 al mes por una pensión de S/ 480. No se cobran moras fijas" isSelected={c.cobranza.interes} onChange={(v) => configurar({ cobranza: { ...c.cobranza, interes: v } })} />
            <Interruptor titulo="Retener certificados" descripcion="Solo los de periodos no pagados. Nunca libretas ni constancias" isSelected={c.cobranza.retiene} onChange={(v) => configurar({ cobranza: { ...c.cobranza, retiene: v } })} />
            <Elegir label="Cuotas máximas en un acuerdo" valor={String(c.cobranza.partes)} onChange={(v) => configurar({ cobranza: { ...c.cobranza, partes: +v } })} opciones={[2, 3, 4, 5, 6].map((n) => ({ id: String(n), t: String(n) }))} />
          </div>
        </section>
      )}
      <section className={caja}>
        <CheckboxGroup value={niveles} onChange={(v) => { if (!v.length) { toast.warning('Debe quedar al menos un nivel'); return } configurar({ niveles: { inicial: v.includes('inicial'), primaria: v.includes('primaria'), secundaria: v.includes('secundaria') } }) }}>
          <Label className="text-base font-bold">Niveles que ofrece</Label>
          {nivelesAbiertos(d).map((n) => <Checkbox key={n} value={n} className="mt-2"><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>{NIVEL_NOMBRE[n]}</Checkbox.Content></Checkbox>)}
        </CheckboxGroup>
      </section>
      <section className={caja}>
        <div className="flex items-center justify-between"><p className="text-base font-bold">Sedes</p><Button size="sm" variant="secondary" onPress={agregar} isDisabled={c.sedes.length >= 6 || d.anio === 2028}><Plus className="size-4" /> Agregar</Button></div>
        <ul className="mt-3 flex flex-col gap-2">{c.sedes.map((s) => <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-lav-50 p-2"><IlusSede color={s.color} className="h-10 w-12 shrink-0" /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{s.nombre}</span><span className="block text-xs text-muted">{s.distrito}</span></span><Button isIconOnly size="sm" variant="ghost" aria-label={`Quitar ${s.nombre}`} isDisabled={c.sedes.length === 1} onPress={() => { if (sede === s.id) ver({ sede: 'todas' }); configurar({ sedes: c.sedes.filter((y) => y.id !== s.id) }) }}><Trash2 className="size-4" /></Button></li>)}</ul>
        <p className="mt-2 text-xs text-muted">{d.anio === 2028 ? 'Las sedes y los niveles nuevos se agregan antes de abrir el año.' : 'Quitar una sede oculta sus alumnos en la prueba; no los borra.'}</p>
      </section>
      <section className={caja}>
        <p className="text-base font-bold">Primeros puestos</p><p className="text-sm text-muted">Salen al cerrar cada periodo. Un nombre se muestra a otras familias solo si la suya aceptó.</p>
        <div className="mt-3 flex flex-col gap-4">
          <Interruptor titulo="Mostrar los cinco primeros de cada salón" isSelected={c.puestos.activo} onChange={(v) => configurar({ puestos: { ...c.puestos, activo: v } })} />
          {c.puestos.activo && <>{c.niveles.primaria && <Interruptor titulo="En primaria" descripcion="Desde 2.°, cuando empiezan las notas de 0 a 20" isSelected={c.puestos.primaria} onChange={(v) => configurar({ puestos: { ...c.puestos, primaria: v } })} />}{c.niveles.secundaria && <Interruptor titulo="En secundaria" isSelected={c.puestos.secundaria} onChange={(v) => configurar({ puestos: { ...c.puestos, secundaria: v } })} />}<Interruptor titulo="Mostrar promedios" descripcion="Si lo apagas, otras familias ven el puesto y el nombre, sin la nota" isSelected={c.puestos.promedios} onChange={(v) => configurar({ puestos: { ...c.puestos, promedios: v } })} /></>}
        </div>
      </section>
      <section className={caja}>
        <RadioGroup value={c.periodo} onChange={(v) => configurar({ periodo: v as typeof c.periodo })}>
          <Label className="text-base font-bold">Periodos de evaluación</Label>
          <div className="mt-2 flex gap-5">{([['bimestre', '4 bimestres'], ['trimestre', '3 trimestres']] as const).map(([v, t]) => <Radio key={v} value={v}><Radio.Content><Radio.Control><Radio.Indicator /></Radio.Control>{t}</Radio.Content></Radio>)}</div>
        </RadioGroup>
        <p className="mt-5 text-base font-bold">Cierre de cada periodo</p>
        <p className="text-sm text-muted">Días hábiles después del último día.</p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Elegir label="Docentes entregan" valor={String(c.cierre.entrega)} onChange={(v) => configurar({ cierre: { entrega: +v, libretas: Math.max(+v, c.cierre.libretas) } })} opciones={[1, 2, 3, 4].map((n) => ({ id: String(n), t: `${n} ${n === 1 ? 'día' : 'días'}` }))} />
          <Elegir label="Libretas" valor={String(c.cierre.libretas)} onChange={(v) => configurar({ cierre: { ...c.cierre, libretas: +v } })} opciones={[1, 2, 3, 4, 5].filter((n) => n >= c.cierre.entrega).map((n) => ({ id: String(n), t: `${n} ${n === 1 ? 'día' : 'días'}` }))} />
        </div>
        <p className="mt-5 text-base font-bold">Tareas</p>
        <p className="text-sm text-muted">Entregas por día en una sección, entre todas las áreas. No hay una cifra oficial.</p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Elegir label="Primaria" valor={String(c.tareas.primaria)} onChange={(v) => configurar({ tareas: { ...c.tareas, primaria: +v } })} opciones={[1, 2, 3, 4].map((n) => ({ id: String(n), t: `${n} por día` }))} />
          <Elegir label="Secundaria" valor={String(c.tareas.secundaria)} onChange={(v) => configurar({ tareas: { ...c.tareas, secundaria: +v } })} opciones={[1, 2, 3, 4, 5].map((n) => ({ id: String(n), t: `${n} por día` }))} />
        </div>
        <div className="mt-3"><Elegir label="Se recibe con retraso" valor={String(c.tareas.tarde)} onChange={(v) => configurar({ tareas: { ...c.tareas, tarde: +v } })} opciones={[0, 2, 5, 10].map((n) => ({ id: String(n), t: n ? `Hasta ${n} días de clase después` : 'No se recibe' }))} /></div>
        <p className="mt-5 text-base font-bold">Personal</p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Elegir label="Tolerancia al entrar" valor={String(c.personal.tolerancia)} onChange={(v) => configurar({ personal: { ...c.personal, tolerancia: +v } })} opciones={[0, 5, 10].map((n) => ({ id: String(n), t: n ? `${n} minutos` : 'Ninguna' }))} />
          <Elegir label="Reemplazos por semana" valor={String(c.personal.reemplazos)} onChange={(v) => configurar({ personal: { ...c.personal, reemplazos: +v } })} opciones={[1, 2, 3, 4, 5].map((n) => ({ id: String(n), t: `Hasta ${n}` }))} />
        </div>
        <p className="mt-5 text-base font-bold">Escala de calificación {d.anio}</p>
        <div className="mt-2 flex flex-col gap-2">{[['Inicial y 1.° de primaria', 'AD, A, B, C'], ['Desde 2.° de primaria', '0 a 20'], ['Conducta', '0 a 20']].map(([g, e]) => <div key={g} className="flex items-center justify-between gap-3 rounded-2xl bg-lav-50 p-3"><span className="text-sm font-semibold">{g}</span><Chip size="sm" variant="soft" color="accent">{e}</Chip></div>)}</div>
        <Alert status="accent" className="mt-3"><Alert.Indicator><Info className="size-5" /></Alert.Indicator><Alert.Content><Alert.Description>Mínimo aprobatorio: 11. Clases del {fechaCorta(INICIO_CLASES[d.anio])} al {fechaCorta(FIN_CLASES[d.anio])}.</Alert.Description></Alert.Content></Alert>
      </section>
    </Pantalla>
  )
}
