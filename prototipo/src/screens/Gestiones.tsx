// Avisos automáticos de asistencia, notas, pagos y trámites.
import { useEffect } from 'react'
import { Mail, Megaphone } from 'lucide-react'
import { useApp, type Ruta } from '../store'
import { relativa } from '../dominio/base'
import { Encabezado, Fila, Pantalla, Vacio } from '../components/ui'

export function Avisos() {
  const { d, avisos, dni, hacer, ir, ver } = useApp()
  // Se marcan como leídos al salir de la pantalla
  const deSeccion = avisos.filter((a) => a.para !== dni && !a.leido).map((a) => a.id).join()
  useEffect(() => () => {
    hacer((x) => {
      const lecturas = deSeccion ? { ...x.lecturas, ...Object.fromEntries(deSeccion.split(',').map((id) => [`${id}|${dni}`, x.hoy])) } : x.lecturas
      return lecturas !== x.lecturas || x.avisos.some((a) => a.para === dni && !a.leido) ? { ...x, lecturas, avisos: x.avisos.map((a) => (a.para === dni ? { ...a, leido: true } : a)) } : x
    })
  }, [dni, hacer, deSeccion])
  return (
    <Pantalla encabezado={<Encabezado titulo="Avisos" />}>
      <div className="flex flex-col gap-2">
        {!avisos.length && <Vacio dibujo>Aquí aparecen los avisos de asistencia, notas, pagos y trámites.</Vacio>}
        {avisos.map((a) => (
          <Fila key={a.id} icono={a.canal === 'correo' ? <Mail className="size-5" /> : <Megaphone className="size-5" />} color={a.leido ? 'bg-lav-50 text-muted' : 'bg-lav-100 text-lav-600'} titulo={<span className={a.leido ? '' : 'font-extrabold'}>{a.titulo}</span>} detalle={<>{a.detalle}<span className="block text-xs">{relativa(a.fecha, d.hoy)}, {a.hora}</span></>}
            onPress={a.ruta ? () => { if (a.alumno) ver({ hijo: a.alumno }); ir(a.ruta as Ruta) } : undefined} derecha={!a.leido && <span className="size-2.5 shrink-0 rounded-full bg-accent" role="img" aria-label="Sin leer" />} />
        ))}
      </div>
    </Pantalla>
  )
}
