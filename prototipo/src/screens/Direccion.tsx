import {
  Alert, Button, Checkbox, CheckboxGroup, Chip, Description, Input, Label, Radio, RadioGroup, Switch, TextField, toast,
} from '@heroui/react'
import {
  AlertTriangle, BookX, Building2, FileSpreadsheet, GraduationCap, Info, Plus, ShieldAlert, Trash2, UserPlus, Users, Wallet,
} from 'lucide-react'
import { useApp } from '../store'
import { ALERTAS, ASISTENCIA_SEMANA, HOY, KPI_SEDE, NIVEL_NOMBRE, type Nivel, type Sede } from '../data'
import { IlusSede } from '../components/Ilustraciones'
import { AccionTarjeta, Anillo, Encabezado, Pantalla, SelectorSede, Titulo } from '../components/ui'

// ---------- Panel de dirección ----------
export function InicioDireccion() {
  const { sedeActual, config, esPrivada, multiSede, set, ir } = useApp()
  const k = KPI_SEDE[multiSede ? sedeActual : 'central'] ?? KPI_SEDE.todas
  const niveles = (Object.keys(config.niveles) as Nivel[]).filter((n) => config.niveles[n])
  const porNivel: Record<Nivel, number> = { inicial: 91, primaria: 95, secundaria: 93 }
  const nombreSede = sedeActual === 'todas' || !multiSede ? (multiSede ? 'Todas las sedes' : config.sedes[0]?.nombre) : config.sedes.find((s) => s.id === sedeActual)?.nombre

  return (
    <Pantalla encabezado={<Encabezado />}>
      <p className="text-sm font-medium text-muted">{HOY.texto}</p>
      <h1 className="mt-0.5 text-[30px] font-extrabold leading-tight tracking-tight">Hola, Patricia</h1>
      <div className="mt-3 flex items-center gap-2">
        {multiSede ? <SelectorSede compacto /> : <Chip variant="soft" color="accent">{nombreSede}</Chip>}
      </div>

      {/* Asistencia de hoy */}
      <div className="mt-4 flex items-center gap-4 rounded-[28px] bg-lav-100 p-5">
        <div className="flex-1">
          <p className="text-sm font-semibold text-lav-600">Asistencia de hoy</p>
          <p className="mt-1 text-[40px] font-extrabold leading-none tracking-tight tabular">{k.asistencia}%</p>
          <p className="mt-1.5 text-sm text-muted">{Math.round((k.alumnos * k.asistencia) / 100).toLocaleString('es-PE')} de {k.alumnos.toLocaleString('es-PE')} alumnos</p>
        </div>
        <Anillo valor={k.asistencia} texto={<Users className="size-6 text-lav-600" />} etiqueta="Asistencia de hoy" tam="5rem" />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {[
          { t: 'Alumnos', v: k.alumnos.toLocaleString('es-PE'), I: GraduationCap, c: 'bg-sky-100 text-sky-700' },
          { t: 'Docentes', v: k.docentes, I: Users, c: 'bg-mint-100 text-mint-700' },
          esPrivada
            ? { t: 'Morosidad', v: `${k.morosidad}%`, I: Wallet, c: 'bg-peach-100 text-peach-700' }
            : { t: 'Incidencias', v: k.incidencias, I: AlertTriangle, c: 'bg-coral-100 text-coral-700' },
        ].map(({ t, v, I, c }) => (
          <div key={t} className="rounded-[22px] bg-white p-3.5 shadow-sm">
            <span className={`flex size-9 items-center justify-center rounded-xl ${c}`}>
              <I className="size-4.5" aria-hidden="true" />
            </span>
            <p className="mt-2 text-xl font-extrabold tabular">{v}</p>
            <p className="text-xs font-semibold text-muted">{t}</p>
          </div>
        ))}
      </div>

      {/* Gráfico de la semana */}
      <div className="mt-3 rounded-[28px] bg-white p-5 shadow-sm">
        <div className="flex items-baseline justify-between">
          <p className="font-bold">Asistencia de la semana pasada</p>
          <p className="text-sm text-muted">%</p>
        </div>
        <div className="mt-4 flex h-36 items-end justify-between gap-3" role="img" aria-label={`Asistencia por día: ${ASISTENCIA_SEMANA.map((d) => `${d.dia} ${d.valor}%`).join(', ')}`}>
          {ASISTENCIA_SEMANA.map((d) => {
            const alto = ((d.valor - 80) / 20) * 100
            const min = d.valor === Math.min(...ASISTENCIA_SEMANA.map((x) => x.valor))
            return (
              <div key={d.dia} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-xs font-bold tabular">{d.valor}</span>
                <span className={`w-full max-w-9 rounded-xl ${min ? 'bg-peach-400' : 'bg-accent'}`} style={{ height: `${alto}%` }} />
                <span className="text-xs font-semibold text-muted">{d.dia}</span>
              </div>
            )
          })}
        </div>
        <p className="mt-3 text-sm text-muted">El viernes bajó a 89%: 3 secciones de secundaria salieron de paseo.</p>
      </div>

      {/* Por nivel */}
      <Titulo>Por nivel</Titulo>
      <div className="flex flex-col gap-2.5 rounded-[24px] bg-white p-4 shadow-sm">
        {niveles.map((n) => (
          <div key={n} className="flex items-center gap-3">
            <span className="w-20 text-sm font-semibold">{NIVEL_NOMBRE[n]}</span>
            <span className="h-3 flex-1 overflow-hidden rounded-full bg-lav-50">
              <span className="block h-full rounded-full bg-accent" style={{ width: `${porNivel[n]}%` }} />
            </span>
            <span className="w-10 text-right text-sm font-bold tabular">{porNivel[n]}%</span>
          </div>
        ))}
      </div>

      {/* Alertas tempranas */}
      <Titulo>Alertas tempranas</Titulo>
      <div className="flex flex-col gap-2">
        {ALERTAS.filter((a) => niveles.some((n) => a.seccion.includes(NIVEL_NOMBRE[n]))).map((a) => (
          <button
            key={a.alumno}
            type="button"
            onClick={() => toast('Seguimiento', { description: `Se abriría la ficha de ${a.alumno} con su historial.` })}
            className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-sm"
          >
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${a.tipo === 'asistencia' ? 'bg-peach-100 text-peach-700' : a.tipo === 'notas' ? 'bg-lav-100 text-lav-600' : 'bg-coral-100 text-coral-700'}`}>
              {a.tipo === 'notas' ? <BookX className="size-5" aria-hidden="true" /> : <AlertTriangle className="size-5" aria-hidden="true" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{a.alumno}</span>
              <span className="block text-sm text-muted">{a.motivo}</span>
              <span className="block text-xs text-muted">{a.seccion}</span>
            </span>
          </button>
        ))}
      </div>

      {multiSede && sedeActual === 'todas' && (
        <>
          <Titulo>Sedes</Titulo>
          <div className="flex flex-col gap-2">
            {config.sedes.map((s) => {
              const ks = KPI_SEDE[s.id] ?? KPI_SEDE.central
              return (
                <button key={s.id} type="button" onClick={() => set({ sedeActual: s.id })} className="flex items-center gap-3 rounded-[22px] bg-white p-3 text-left shadow-sm">
                  <IlusSede color={s.color} className="h-12 w-14 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{s.nombre}</span>
                    <span className="block text-sm text-muted">{s.distrito} · {s.alumnos.toLocaleString('es-PE')} alumnos</span>
                  </span>
                  <span className="text-right">
                    <span className="block font-extrabold tabular">{ks.asistencia}%</span>
                    <span className="block text-xs text-muted">asistencia</span>
                  </span>
                </button>
              )
            })}
          </div>
        </>
      )}

      <Titulo>Acciones</Titulo>
      <div className="grid grid-cols-2 gap-2.5">
        <AccionTarjeta icono={FileSpreadsheet} color="text-mint-700" texto="Exportar para SIAGIE" onPress={() => toast.success('Nómina lista', { description: 'Archivo en el formato de carga del SIAGIE (por confirmar con la UGEL).' })} />
        <AccionTarjeta icono={UserPlus} color="text-sky-700" texto="Admisión 2028" onPress={() => ir('admision')} />
        <AccionTarjeta icono={ShieldAlert} color="text-coral-700" texto="Convivencia" onPress={() => ir('convivencia')} />
        <AccionTarjeta icono={Building2} color="text-lav-600" texto="Configurar colegio" onPress={() => ir('configuracion')} />
      </div>
    </Pantalla>
  )
}

// ---------- Configuración del colegio ----------
const NUEVAS_SEDES: Omit<Sede, 'id'>[] = [
  { nombre: 'Sede Este', distrito: 'Ate', alumnos: 0, color: 'sky' },
  { nombre: 'Sede Oeste', distrito: 'San Miguel', alumnos: 0, color: 'lav' },
  { nombre: 'Sede Callao', distrito: 'Callao', alumnos: 0, color: 'peach' },
]

export function Configuracion() {
  const { config, setConfig, set, sedeActual } = useApp()
  const niveles = (Object.keys(config.niveles) as Nivel[]).filter((n) => config.niveles[n])

  const agregarSede = () => {
    const libre = NUEVAS_SEDES.find((s) => !config.sedes.some((x) => x.nombre === s.nombre))
    if (!libre) return
    setConfig({ sedes: [...config.sedes, { ...libre, id: libre.nombre.toLowerCase().replace(/\s/g, '-') }] })
  }
  const quitarSede = (id: string) => {
    setConfig({ sedes: config.sedes.filter((s) => s.id !== id) })
    if (sedeActual === id) set({ sedeActual: 'todas' })
  }

  return (
    <Pantalla encabezado={<Encabezado titulo="Configuración" />}>
      <p className="text-[15px] text-muted">Un solo sistema para colegios privados y públicos, con uno o varios niveles y sedes. Los cambios se ven al instante en toda la app.</p>

      <section className="mt-5 rounded-[28px] bg-white p-5 shadow-sm">
        <TextField fullWidth value={config.colegio} onChange={(v) => setConfig({ colegio: v })} id="conf-nombre">
          <Label>Nombre del colegio</Label>
          <Input className="h-12 text-base" />
        </TextField>
      </section>

      <section className="mt-3 rounded-[28px] bg-white p-5 shadow-sm">
        <RadioGroup value={config.gestion} onChange={(v) => setConfig({ gestion: v as typeof config.gestion })}>
          <Label className="text-base font-bold">Tipo de gestión</Label>
          <Radio value="privada" className="mt-2">
            <Radio.Content>
              <Radio.Control><Radio.Indicator /></Radio.Control>
              <span>
                <span className="block font-semibold">Privada</span>
                <Description>Activa pensiones, boletas electrónicas y Libro de Reclamaciones.</Description>
              </span>
            </Radio.Content>
          </Radio>
          <Radio value="publica" className="mt-2">
            <Radio.Content>
              <Radio.Control><Radio.Indicator /></Radio.Control>
              <span>
                <span className="block font-semibold">Pública (nacional)</span>
                <Description>Sin cobros: se ocultan pensiones y morosidad.</Description>
              </span>
            </Radio.Content>
          </Radio>
        </RadioGroup>
      </section>

      <section className="mt-3 rounded-[28px] bg-white p-5 shadow-sm">
        <CheckboxGroup
          value={niveles}
          onChange={(v) => {
            if (v.length === 0) {
              toast.warning('Debe quedar al menos un nivel')
              return
            }
            setConfig({ niveles: { inicial: v.includes('inicial'), primaria: v.includes('primaria'), secundaria: v.includes('secundaria') } })
          }}
        >
          <Label className="text-base font-bold">Niveles que ofrece</Label>
          <Description>Por ejemplo, solo primaria, solo secundaria o los tres.</Description>
          {(['inicial', 'primaria', 'secundaria'] as Nivel[]).map((n) => (
            <Checkbox key={n} value={n} className="mt-2">
              <Checkbox.Content>
                <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                {NIVEL_NOMBRE[n]}
              </Checkbox.Content>
            </Checkbox>
          ))}
        </CheckboxGroup>
      </section>

      <section className="mt-3 rounded-[28px] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-base font-bold">Sedes</p>
          <Button size="sm" variant="secondary" onPress={agregarSede} isDisabled={config.sedes.length >= 6}>
            <Plus className="size-4" /> Agregar
          </Button>
        </div>
        <p className="mt-1 text-sm text-muted">{config.sedes.length === 1 ? 'Con una sola sede no se muestran selectores de sede.' : `${config.sedes.length} sedes: aparece el selector de sede en el panel y el menú.`}</p>
        <ul className="mt-3 flex flex-col gap-2">
          {config.sedes.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-lav-50 p-2 pr-2">
              <IlusSede color={s.color} className="h-10 w-12 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{s.nombre}</span>
                <span className="block text-xs text-muted">{s.distrito}</span>
              </span>
              <Button isIconOnly size="sm" variant="ghost" aria-label={`Quitar ${s.nombre}`} isDisabled={config.sedes.length === 1} onPress={() => quitarSede(s.id)}>
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-3 rounded-[28px] bg-white p-5 shadow-sm">
        <RadioGroup value={config.periodo} onChange={(v) => setConfig({ periodo: v as typeof config.periodo })} orientation="horizontal">
          <Label className="text-base font-bold">Periodos de evaluación</Label>
          <div className="mt-2 flex gap-4">
            <Radio value="bimestre">
              <Radio.Content>
                <Radio.Control><Radio.Indicator /></Radio.Control>
                4 bimestres
              </Radio.Content>
            </Radio>
            <Radio value="trimestre">
              <Radio.Content>
                <Radio.Control><Radio.Indicator /></Radio.Control>
                3 trimestres
              </Radio.Content>
            </Radio>
          </div>
        </RadioGroup>
        <p className="mt-5 text-base font-bold">Escala de calificación 2027</p>
        <div className="mt-2 flex flex-col gap-2">
          {[
            { g: 'Inicial y 1.° de primaria', e: 'Literal: AD, A, B, C', on: config.niveles.inicial || config.niveles.primaria },
            { g: '2.° de primaria a 5.° de secundaria', e: 'Vigesimal: 0 a 20', on: config.niveles.primaria || config.niveles.secundaria },
          ]
            .filter((x) => x.on)
            .map((x) => (
              <div key={x.g} className="flex items-center justify-between gap-3 rounded-2xl bg-lav-50 p-3">
                <span className="text-sm font-semibold">{x.g}</span>
                <Chip size="sm" variant="soft" color="accent">{x.e}</Chip>
              </div>
            ))}
        </div>
        <Alert status="accent" className="mt-3">
          <Alert.Indicator><Info className="size-5" /></Alert.Indicator>
          <Alert.Content>
            <Alert.Description>El MINEDU anunció la vuelta a la escala de 0 a 20 en 2027. La escala se configura por grado para ajustarla cuando salga la norma final.</Alert.Description>
          </Alert.Content>
        </Alert>
      </section>

      <section className="mt-3 rounded-[28px] bg-white p-5 shadow-sm">
        <p className="text-base font-bold">Módulos</p>
        <div className="mt-3 flex flex-col gap-4">
          {[
            { t: 'Pensiones y boletas', d: config.gestion === 'privada' ? 'Cobros, Yape/Plin y boletas SUNAT' : 'No disponible en gestión pública', on: config.gestion === 'privada', dis: true },
            { t: 'Libro de Reclamaciones virtual', d: 'Obligatorio en colegios privados', on: config.gestion === 'privada', dis: true },
            { t: 'Convivencia e incidencias', d: 'Libro de Registro de Incidencias', on: true, dis: false },
            { t: 'Tareas en línea', d: 'Entregas desde la app', on: true, dis: false },
          ].map((m) => (
            <Switch key={m.t} defaultSelected={m.on} isSelected={m.dis ? m.on : undefined} isDisabled={m.dis}>
              <Switch.Control><Switch.Thumb /></Switch.Control>
              <Switch.Content className="flex-col items-start gap-0">
                <Label>{m.t}</Label>
                <Description>{m.d}</Description>
              </Switch.Content>
            </Switch>
          ))}
        </div>
      </section>

      <Button fullWidth size="lg" className="mt-5" onPress={() => toast.success('Configuración guardada')}>
        Guardar cambios
      </Button>
    </Pantalla>
  )
}
