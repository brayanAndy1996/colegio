// Abre todas las pantallas de cada perfil, en colegio privado y público y en varios momentos del año, y busca errores, texto roto y desbordes a 390 y 360 px.
const { chromium } = require('playwright')
const URL = process.env.URL || 'http://localhost:4173/'
const out = process.argv[2]
const RUTAS = {
  '98100001': ['apoderado', ['inicio', 'tutoria', 'puestos', 'asistencia', 'notas', 'tareas', 'pagos', 'comunicados', 'comunicados/mensajes', 'comunicados/c1', 'avisos', 'horario', 'comedor', 'movilidad', 'biblioteca', 'biblioteca/textos', 'biblioteca/lecturas', 'informes', 'ficha', 'ficha/salud', 'tramites', 'convivencia', 'matricula', 'postular']],
  '99400003': ['alumno', ['inicio', 'tutoria', 'puestos', 'tareas', 'notas', 'horario', 'asistencia', 'carne', 'biblioteca', 'biblioteca/textos', 'comedor', 'movilidad', 'convivencia', 'comunicados']],
  '99200001': ['docente', ['inicio', 'tutoria', 'tutoria/conversar', 'tutoria/psico', 'inclusion', 'puestos', 'informes', 'biblioteca', 'biblioteca/textos', 'biblioteca/catalogo', 'inventario', 'asistencia', 'registro', 'cierre', 'tareas', 'visitas', 'visitas/v1', 'comunicados/mensajes', 'alumnos', 'horario', 'convivencia', 'convivencia/nuevo', 'comunicados', 'tramites', 'ambientes', 'mi-trabajo', 'mi-trabajo/licencias', 'mi-trabajo/reemplazos', 'mi-trabajo/legajo', 'acompanamiento', 'acompanamiento/ob1', 'acompanamiento/ob3', 'apertura']],
  '99200002': ['docente', ['inicio', 'tutoria', 'tutoria/conversar', 'inclusion', 'apertura', 'asistencia', 'registro', 'cierre', 'tareas', 'comunicados', 'horario']],
  '99300001': ['secretaria', ['inicio', 'tramites/todos', 'recojo/movilidad', 'biblioteca/textos', 'biblioteca/catalogo', 'inventario', 'inventario/bienes', 'inventario/toma', 'asistencia', 'asistencia/ausencias', 'asistencia/mes', 'admision', 'cierre', 'alumnos', 'tramites', 'comunicados', 'cobranza', 'cobranza/depositos', 'cobranza/deudas', 'cobranza/cuenta:99400001', 'recojo', 'recojo/movilidad', 'personal', 'personal/mes', 'mi-trabajo', 'biblioteca', 'comedor', 'apertura', 'apertura/matricula']],
  '99300002': ['direccion', ['inicio', 'tutoria', 'inclusion', 'inclusion/planes', 'inclusion/equipo', 'puestos', 'tramites', 'tramites/firmar', 'tramites/todos', 'verificar', 'comedor', 'comedor/menu', 'comedor/comite', 'comedor/registro', 'recojo/movilidad', 'biblioteca', 'biblioteca/textos', 'inventario', 'inventario/bienes', 'inventario/toma', 'asistencia', 'asistencia/ausencias', 'asistencia/mes', 'convivencia/nuevo', 'convivencia/caso:i0013', 'convivencia/caso:i0012', 'plan', 'apertura', 'apertura/matricula', 'apertura/carpeta', 'apertura/local', 'cierre', 'alumnos', 'admision', 'cobranza', 'cobranza/deudas', 'cobranza/solicitudes', 'cobranza/reclamos', 'cobranza/cuenta:99400001', 'convivencia', 'tareas', 'visitas', 'visitas/v2', 'topico', 'topico/medicinas', 'topico/accidentes', 'topico/contagios', 'topico/campanas', 'topico/fichas', 'topico/botiquin', 'recojo', 'recojo/movilidad', 'tramites', 'comunicados', 'comunicados/c1', 'comunicados/c3', 'personal', 'personal/licencias', 'personal/equipo', 'personal/mes', 'acompanamiento', 'acompanamiento/plan', 'acompanamiento/docentes', 'acompanamiento/mirada', 'acompanamiento/ob1', 'acompanamiento/ob2', 'acompanamiento/ob3', 'horarios', 'ambientes', 'reportes', 'reportes/informe', 'reportes/metas', 'reportes/censo', 'reportes/logro', 'reportes/asistencia', 'reportes/ausentismo', 'reportes/cobrado', 'reportes/visitas', 'reportes/leidos', 'reportes/interrumpen', 'reportes/casos', 'configuracion']],
  '99300003': ['topico', ['inicio', 'informes', 'topico/medicinas', 'topico/accidentes', 'topico/contagios', 'topico/campanas', 'topico/fichas', 'topico/botiquin', 'comunicados', 'mi-trabajo']],
  '99300006': ['psicologia', ['inicio', 'inclusion', 'inclusion/planes', 'inclusion/equipo', 'avisos', 'comunicados', 'mi-trabajo', 'informes']],
  '98900076': ['comedor', ['inicio', 'comedor/menu', 'comedor/productos', 'comedor/docs', 'comedor/comite', 'comedor/registro', 'avisos']],
  '98900073': ['movilidad', ['inicio', 'movilidad/lista', 'movilidad/pedidos', 'avisos']],
  '99300004': ['porteria', ['inicio', 'recojo/movilidad', 'comunicados', 'mi-trabajo/licencias']],
}
;(async () => {
  const b = await chromium.launch()
  const fallas = []
  const { datosIniciales } = await import('../src/dominio/inicio.ts')
  const { irADia } = await import('../src/dominio/acciones.ts')
  const { completarHasta2028 } = await import('../src/dominio/apertura.ts')
  // SOLO=2027 o SOLO=2028 revisa un solo año, para poder correrlos a la vez
  const solo = process.env.SOLO
  const de2028 = solo === '2027' ? null : completarHasta2028(datosIniciales())
  const estado = (hoy) => irADia(hoy < '2028-03-13' ? datosIniciales() : de2028, hoy)
  const revisar = async (dni, rol, rutas, publico, ancho, hoy) => {
    const ctx = await b.newContext({ viewport: { width: ancho, height: 844 } })
    const p = await ctx.newPage()
    if (hoy) await ctx.addInitScript((x) => { if (!localStorage.getItem('colegio-prueba-datos')) localStorage.setItem('colegio-prueba-datos', x) }, JSON.stringify(estado(hoy)))
    const aqui = () => `${dni}/${rol}${publico ? '/publico' : ''}/${ancho}${hoy ? `/${hoy}` : ''}`
    let ruta = ''
    p.on('pageerror', (e) => fallas.push(`${aqui()}/${ruta}: ${e}`))
    p.on('console', (m) => m.type() === 'error' && fallas.push(`${aqui()}/${ruta}: ${m.text()}`))
    await p.goto(URL)
    await p.evaluate(([d, r]) => sessionStorage.setItem('colegio-prueba-vista', JSON.stringify({ sesion: { dni: d, rol: r }, ruta: 'inicio', param: '', hijo: '', sede: 'todas' })), [dni, rol])
    if (publico) {
      await p.evaluate(() => sessionStorage.setItem('colegio-prueba-vista', JSON.stringify({ sesion: { dni: '99300002', rol: 'direccion' }, ruta: 'configuracion', param: '', hijo: '', sede: 'todas' })))
      await p.goto(`${URL}?c#configuracion`); await p.getByText('Pública (nacional)').click()
      await p.evaluate(([d, r]) => sessionStorage.setItem('colegio-prueba-vista', JSON.stringify({ sesion: { dni: d, rol: r }, ruta: 'inicio', param: '', hijo: '', sede: 'todas' })), [dni, rol])
    }
    for (ruta of rutas) {
      // «ruta/sección» abre una pestaña de la pantalla
      const [r0, param = ''] = ruta.split('/')
      await p.evaluate(([d, r, q, x]) => sessionStorage.setItem('colegio-prueba-vista', JSON.stringify({ sesion: { dni: d, rol: r }, ruta: q, param: x, hijo: '', sede: 'todas' })), [dni, rol, r0, param])
      await p.goto(`${URL}?x=${ruta.replace(/\W/g, '')}#${r0}`)
      await p.locator('#pantalla').waitFor({ timeout: 9000 }).catch(() => fallas.push(`${aqui()}/${ruta}: no abrió`))
      await p.waitForFunction(() => !document.querySelector('[data-calculando]'), null, { timeout: 8000 }).catch(() => fallas.push(`${aqui()}/${ruta}: se quedó calculando`))
      const r = await p.evaluate(() => {
        const m = document.querySelector('#pantalla')
        const txt = m?.innerText ?? ''
        const anchos = [...(m?.querySelectorAll('*') ?? [])].filter((e) => { const q = e.getBoundingClientRect(); return q.width > 0 && q.right > innerWidth + 1 && !e.closest('.no-scrollbar.overflow-x-auto, .overflow-x-auto, .sr-only, svg, .tabs__list-container, [class*=tabs], [aria-hidden=true], [data-react-aria-prevent-focus]') }).slice(0, 2).map((e) => `${e.tagName}.${String(e.className).slice(0, 60)}`)
        return { hash: location.hash.slice(1), raro: txt.match(/undefined|NaN|\[object|null\b/)?.[0], anchos }
      })
      if (r.hash !== r0) fallas.push(`${aqui()}/${ruta}: terminó en ${r.hash}`)
      if (r.raro) fallas.push(`${aqui()}/${ruta}: texto "${r.raro}"`)
      if (r.anchos.length) fallas.push(`${aqui()}/${ruta}: desborda ${r.anchos.join(' | ')}`)
      if (out && !publico && ancho === 390) { await p.waitForTimeout(150); await p.screenshot({ path: `${out}/${rol}-${dni.slice(-1)}-${ruta.replace(/\W/g, '')}${hoy ?? ''}.png` }) }
    }
    await ctx.close()
  }
  const casos = Object.entries(RUTAS)
  if (solo !== '2028') {
    await Promise.all(casos.slice(0, 3).map(([d, [r, x]]) => revisar(d, r, x, false, 390)))
    await Promise.all(casos.slice(3).map(([d, [r, x]]) => revisar(d, r, x, false, 390)))
    await Promise.all([['98100001', 'apoderado'], ['99300001', 'secretaria'], ['99300002', 'direccion']].map(([d, r]) => revisar(d, r, RUTAS[d][1], true, 360)))
  }
  // Semana de gestión, después del cierre del año y al terminar la recuperación
  const NO_CAMBIAN = ['postular', 'movilidad', 'comedor', 'ambientes', 'configuracion', 'convivencia/nuevo']
  for (const hoy of [...(solo === '2028' ? [] : ['2027-07-27', '2027-12-22', '2028-02-14']), ...(de2028 ? ['2028-03-13', '2028-05-22', '2028-12-27'] : [])]) await Promise.all(['98100001', '99400003', '99200001', ...(['2027-12-22', '2028-03-13'].includes(hoy) ? ['99200002'] : []), '99300001', '99300002', '99300003', '99300004', '99300006'].map((d) => revisar(d, RUTAS[d][0], RUTAS[d][1].filter((r) => !NO_CAMBIAN.includes(r)), false, 390, hoy)))
  await b.close()
  console.log(fallas.length ? [...new Set(fallas)].join('\n') : 'Todas las pantallas abren sin errores ni desbordes')
  process.exit(fallas.length ? 1 : 0)
})()
