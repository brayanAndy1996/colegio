import {
  Bell, BookOpen, CalendarRange, Bus, CalendarCheck, CalendarClock, ChartColumn, ClipboardCheck, ClipboardSignature, DoorOpen, Eye, FileCheck2, FileText, Fingerprint, GraduationCap, HandHeart, HeartHandshake, HeartPulse, House, IdCard,
  LayoutDashboard, Library, MessageCircleHeart, Package, MapPin, Megaphone, PenLine, School, Settings, ShieldAlert, Trophy, UserPlus, Users, UtensilsCrossed, Wallet, type LucideIcon,
} from 'lucide-react'
import type { Ruta } from '../store'
import type { Anio, Rol } from '../dominio/tipos'

export interface ItemNav { ruta: Ruta; texto: string; icono: LucideIcon; grupo?: string }
const i = (ruta: Ruta, texto: string, icono: LucideIcon): ItemNav => ({ ruta, texto, icono })
const g = (grupo: string, items: (ItemNav | false)[]) => items.filter((x): x is ItemNav => !!x).map((x) => ({ ...x, grupo }))

export function itemsDeRol(rol: Rol, privada: boolean, anio: Anio, conHijos = true): { nav: ItemNav[]; menu: ItemNav[] } {
  const inicio = i('inicio', 'Inicio', House)
  const comunicados = i('comunicados', 'Comunicados', Megaphone)
  const apertura = i('apertura', anio === 2027 ? 'Apertura 2028' : 'Inicio de clases', School)
  const trabajo = i('mi-trabajo', 'Mi trabajo', Fingerprint)
  const biblioteca = i('biblioteca', 'Biblioteca y textos', Library)
  const inventario = i('inventario', 'Inventario', Package)
  const puestos = i('puestos', 'Primeros puestos', Trophy)
  const informes = i('informes', 'Informes del colegio', ChartColumn)
  const comedor = i('comedor', privada ? 'Comedor y kiosko' : 'Alimentación', UtensilsCrossed)
  if (rol === 'alumno') {
    const nav = [inicio, i('tareas', 'Tareas', BookOpen), i('notas', 'Notas', GraduationCap), i('horario', 'Horario', CalendarClock)]
    return { nav, menu: [...g('Día a día', [...nav, puestos, i('asistencia', 'Asistencia', CalendarCheck), i('tutoria', 'Tutoría', MessageCircleHeart), i('convivencia', 'Convivencia', HeartHandshake), comunicados]), ...g('Servicios', [i('carne', 'Carné digital', IdCard), biblioteca, comedor, i('movilidad', 'Movilidad', Bus)])] }
  }
  if (rol === 'docente') {
    const nav = [inicio, i('asistencia', 'Asistencia', ClipboardCheck), i('registro', 'Notas', PenLine), i('tareas', 'Tareas', BookOpen)]
    return {
      nav,
      menu: [
        ...g('Mis clases', [...nav, i('cierre', 'Cierre de notas', FileCheck2), i('alumnos', 'Mis alumnos', Users), i('tutoria', 'Tutoría', MessageCircleHeart), i('inclusion', 'Apoyos e inclusión', HandHeart), puestos, i('apertura', anio === 2028 ? 'Mi aula 2028' : 'Informe para 2028', School), i('horario', 'Mi horario', CalendarClock)]),
        ...g('Colegio', [i('convivencia', 'Convivencia', ShieldAlert), comunicados, i('visitas', 'Visitas de estudio', MapPin), i('tramites', 'Citas con familias', FileText), i('ambientes', 'Reservar ambientes', DoorOpen), biblioteca, i('inventario', 'Bienes de mi aula', Package), informes, i('acompanamiento', 'Acompañamiento', Eye), trabajo]),
      ],
    }
  }
  if (rol === 'topico') { const x = i('inicio', 'Tópico', HeartPulse); return { nav: [x, trabajo, comunicados], menu: g('Tópico', [x, trabajo, comunicados, informes]) } }
  if (rol === 'psicologia') { const x = i('inicio', 'Psicología', MessageCircleHeart); const y = i('inclusion', 'Inclusión', HandHeart); return { nav: [x, y, trabajo, comunicados], menu: g('Psicología', [x, y, trabajo, comunicados, informes]) } }
  if (rol === 'porteria') { const x = i('inicio', 'Portería', DoorOpen); return { nav: [x, trabajo, comunicados], menu: g('Portería', [x, trabajo, comunicados, informes]) } }
  if (rol === 'comedor') return { nav: [i('inicio', 'Comedor', UtensilsCrossed), i('avisos', 'Avisos', Bell)], menu: g('Comedor', [i('inicio', 'Comedor', UtensilsCrossed), i('avisos', 'Avisos', Bell)]) }
  if (rol === 'movilidad') return { nav: [i('inicio', 'Mi ruta', Bus), i('avisos', 'Avisos', Bell)], menu: g('Movilidad', [i('inicio', 'Mi ruta', Bus), i('avisos', 'Avisos', Bell)]) }
  if (rol === 'secretaria') {
    const nav = [inicio, i('admision', 'Matrícula', UserPlus), i('alumnos', 'Alumnos', Users), i('tramites', 'Trámites', FileText)]
    return {
      nav,
      menu: [
        ...g('Secretaría', [...nav, i('asistencia', 'Asistencia', CalendarCheck), i('cierre', 'Notas y libretas', FileCheck2), apertura, comunicados]),
        ...g('Servicios', [privada && i('cobranza', 'Caja y pensiones', Wallet), i('recojo', 'Recojo y movilidad', DoorOpen), biblioteca, inventario, privada && i('comedor', 'Saldos del comedor', UtensilsCrossed)]),
        ...g('Personal', [i('personal', 'Personal', Users), trabajo, informes]),
      ],
    }
  }
  if (rol === 'direccion') {
    const panel = i('inicio', 'Panel', LayoutDashboard)
    const conv = i('convivencia', 'Convivencia', ShieldAlert)
    return {
      nav: [panel, i('alumnos', 'Alumnos', Users), privada ? i('cobranza', 'Cobranza', Wallet) : conv, i('reportes', 'Reportes', ChartColumn)],
      menu: [
        ...g('Alumnos y familias', [panel, i('alumnos', 'Alumnos', Users), i('asistencia', 'Asistencia', CalendarCheck), i('tareas', 'Tareas', BookOpen), puestos, i('admision', 'Admisión y matrícula', UserPlus), privada && i('cobranza', 'Cobranza y reclamos', Wallet), i('tutoria', 'Tutoría y psicología', MessageCircleHeart), i('inclusion', 'Inclusión', HandHeart), conv, i('topico', 'Tópico', HeartPulse), i('recojo', 'Recojo y movilidad', DoorOpen), comedor, i('tramites', 'Trámites', FileText), comunicados, i('visitas', 'Visitas de estudio', MapPin)]),
        ...g('Gestión', [anio === 2027 && i('plan', 'Planificación 2028', CalendarRange), apertura, i('cierre', 'Cierre de notas', FileCheck2), i('acompanamiento', 'Acompañamiento', Eye), i('personal', 'Personal', Fingerprint), i('horarios', 'Horarios', CalendarClock), i('ambientes', 'Ambientes', DoorOpen), biblioteca, inventario, i('reportes', 'Reportes', ChartColumn), i('configuracion', 'Configuración', Settings)]),
      ],
    }
  }
  if (!conHijos) return { nav: [inicio], menu: g('Mi cuenta', [inicio, i('tramites', 'Trámites', FileText), comunicados]) }
  const nav = [inicio, i('asistencia', 'Asistencia', CalendarCheck), i('notas', 'Notas', GraduationCap), i('tareas', 'Tareas', BookOpen)]
  return {
    nav,
    menu: [
      ...g('Día a día', [...nav, puestos, i('tutoria', 'Tutoría y apoyo', MessageCircleHeart), i('convivencia', 'Convivencia', HeartHandshake), comunicados, i('horario', 'Horario', CalendarClock)]),
      ...g('Servicios', [privada && i('pagos', 'Pagos', Wallet), comedor, i('movilidad', 'Movilidad', Bus), biblioteca, i('ficha', 'Ficha y recojo', IdCard)]),
      ...g('Gestiones', [i('tramites', 'Trámites', FileText), informes, anio === 2027 && i('matricula', 'Matrícula 2028', ClipboardSignature)]),
    ],
  }
}
