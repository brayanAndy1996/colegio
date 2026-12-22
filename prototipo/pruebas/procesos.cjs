// Prueba los demás procesos entre perfiles. Por defecto usa el archivo único dist/colegio-prueba.html, abierto desde el disco.
const { chromium } = require('playwright')
const path = require('node:path')
const URL = process.env.URL || `file://${path.resolve(__dirname, '../dist/colegio-prueba.html')}`
const out = process.argv[2]
const CLAVE = 'colegio2027'
const casos = {
  async 'matrícula en ventanilla, sin cita, y registro en SIAGIE'({ entrar, ir, boton, ve, p }) {
    await entrar('99300001'); await boton('Matricular alumno nuevo').click(); await boton('Ejemplo').click()
    for (let i = 0; i < 4; i++) await boton('Continuar').click()
    await p.getByText('Leí el reglamento interno').click(); await p.getByText('Autorizo el tratamiento').click(); await boton('Registrar postulación').click()
    await boton('Conforme').click(); await boton('Conforme').click(); await boton('Admitir sin cita').click(); await boton('Registrar pago en caja').click()
    await p.getByRole('dialog').getByRole('button', { name: /^Registrar/ }).click(); await boton('Registrar matrícula').click(); await p.getByRole('button', { name: 'Matricular', exact: true }).click(); await ve(/MAT-2027-1700/)
    await ir('inicio'); await ve('Registrar en SIAGIE'); await ve(/quedan 72 h/); await p.getByRole('button', { name: 'Registrado', exact: true }).click(); await ve('Registrado en SIAGIE')
  },
  async 'colegio público: admite y matricula sin pagos'({ entrar, ir, boton, ve, p, noVe }) {
    await entrar('99300002'); await ir('configuracion'); await p.getByText('Pública (nacional)').click()
    await entrar('99300001'); await ir('admision'); await boton(/Abrir postulación de Amaru/).click(); await ve(/no se evalúa al niño|Revisa los documentos/)
    await boton('Conforme').click(); await boton('Conforme').click(); await ve(/En este grado no se evalúa al niño/); await boton('Admitir sin cita').click(); await noVe('Registrar pago en caja')
    await boton('Registrar matrícula').click(); await p.getByRole('button', { name: 'Matricular', exact: true }).click(); await ve(/MAT-2028-1700/)
    await entrar('98100001'); await noVe('Pagar')
  },
  async 'grado lleno: lista de espera'({ entrar, ir, boton, ve, campo, p }) {
    await p.goto(URL + '#postular'); await boton('Ejemplo').click(); await campo('m-nac', '2012-09-10'); await campo('m-proc', 'I.E. Los Cedros'); await p.getByRole('radio', { name: /Sur/ }).click(); await ve(/No quedan vacantes/)
    for (let i = 0; i < 4; i++) await boton('Continuar').click()
    await p.getByText('Leí el reglamento interno').click(); await p.getByText('Autorizo el tratamiento').click(); await boton('Enviar postulación').click(); await ve('Postulación enviada')
    await entrar('99300001'); await ir('admision'); await p.locator('button').filter({ hasText: '3.° de secundaria' }).first().click(); await boton('Conforme').click(); await boton('Conforme').click(); await boton('Programar prueba').click(); await boton('Programar y avisar').click(); await boton('Adelantar la prueba').click(); await ve(/No quedan vacantes/); await boton('Lista de espera').click(); await ve('Aún sin vacantes')
  },
  async 'autorización, justificación y cita'({ entrar, ir, boton, ve, campo, p }) {
    await entrar('99200001'); await ir('asistencia'); await p.getByRole('listitem').filter({ hasText: 'Huamán Quispe' }).getByRole('radio', { name: 'Falta' }).click(); await boton('El resto, presente').click(); await boton('Guardar asistencia').click(); await ve(/guardada/)
    await entrar('98100001'); await ve('Hoy no asistió'); await ir('asistencia'); await boton('Justificar').click(); await campo('motivo', 'Cita médica en la posta'); await boton('Enviar justificación').click(); await ve('En revisión')
    await ir('comunicados'); await boton(/Visita al museo/).click(); await p.getByRole('button', { name: 'Autorizo', exact: true }).click(); await ve('autorizaste')
    await ir('tramites'); await boton(/Cita con la tutora/).click(); await campo('tr-m', 'Avance en lectura'); await boton('Pedir cita').click(); await ve('Solicitud enviada')
    await entrar('99200001'); await ve('Justificaciones por revisar'); await ir('asistencia'); await p.getByRole('button', { name: 'Aceptar', exact: true }).click(); await ve('Falta justificada'); await ir('tramites'); await boton('Confirmar').click(); await ve('Cita confirmada')
    await ir('comunicados'); await boton(/Visita al museo/).click(); await ve(/autorizan/)
    await entrar('98100001'); await ve('Falta de hoy justificada')
  },
  async 'constancia, reclamo y respuesta'({ entrar, ir, boton, ve, campo, p }) {
    await entrar('98100001'); await ir('tramites'); await boton(/Constancia de estudios/).click(); await campo('tr-m', 'Trámite de beca'); await boton('Solicitar').click(); await ve(/TR-2027-0415/)
    await boton('Registrar reclamo o queja').click(); await campo('lr-d', 'Me cobraron dos veces la movilidad.'); await campo('lr-p', 'Devolución'); await p.getByRole('dialog').getByRole('button', { name: 'Registrar', exact: true }).click(); await ve(/LR-2027-0016/)
    await entrar('99300001'); await ir('tramites'); await p.locator('div').filter({ hasText: /Mateo Huamán/ }).last().waitFor(); const tarjeta = p.locator('.rounded-\\[22px\\]').filter({ hasText: 'Mateo' }); await tarjeta.getByRole('button', { name: 'Emitir' }).click(); await ve('Documento emitido')
    await entrar('99300002'); await ir('cobranza'); await boton(/LR-2027-0016/).click(); await boton('Enviar respuesta').click(); await ve('Escribe una respuesta completa'); await campo('lr-r', 'Revisamos su caso y devolveremos el cobro duplicado.'); await boton('Enviar respuesta').click(); await ve('Respuesta enviada')
    await entrar('98100001'); await ir('tramites'); await p.getByText('Constancia de estudios').nth(1).waitFor(); await ve(/respondido/)
  },
  async 'convivencia, SíseVe y tópico'({ entrar, ir, boton, ve, campo, p }) {
    await entrar('99200001'); await ir('convivencia'); await boton('Registrar incidencia').click(); await p.getByRole('dialog').getByRole('button', { name: /Tipo/ }).click(); await p.getByRole('option', { name: 'Violencia escolar' }).click()
    await p.getByRole('dialog').getByPlaceholder(/Nombre, apellido/).fill('mateo huaman'); await p.getByRole('dialog').getByRole('button', { name: /Mateo Huamán/ }).click(); await campo('in-d', 'Discusión con empujones a la salida del recreo.'); await p.getByRole('dialog').getByRole('button', { name: 'Registrar', exact: true }).click(); await ve('Falta SíseVe')
    await entrar('99300002'); await ir('convivencia'); await boton(/Discusión con empujones/).click(); await campo('in-s', 'Se conversó con las familias'); await boton('Cerrar caso').click(); await ve(/Antes de cerrar/); await boton('Ya lo reporté').click(); await boton('Cerrar caso').click(); await ve('Caso cerrado')
    await ir('topico'); await boton('Registrar atención').click(); await p.getByRole('dialog').getByPlaceholder(/Nombre, apellido/).fill('mateo huaman'); await p.getByRole('dialog').getByRole('button', { name: /Mateo Huamán/ }).click(); await ve(/Alergia: Penicilina/); await campo('to-a', 'Reposo y agua'); await p.getByRole('dialog').getByRole('button', { name: 'Registrar', exact: true }).click(); await ve('Atención registrada')
    await entrar('98100001'); await ir('avisos'); await ve(/atendido en tópico/); await ve('Citación de tutoría'); await ir('ficha'); await ve(/Reposo y agua/)
  },
  async 'kiosko con límite, biblioteca y paso del tiempo'({ entrar, ir, boton, ve, p }) {
    await entrar('99300001'); await ir('comedor'); await p.getByPlaceholder(/Nombre, apellido/).fill('mateo huaman'); await p.getByRole('button', { name: /Mateo Huamán/ }).click()
    await boton('Cobrar').click(); await ve(/28\.50/); await boton('Cobrar').click(); await ve(/Supera el límite diario/)
    await entrar('98100001'); await ir('biblioteca'); await boton('Reservar').click(); await ve('Libro reservado'); await entrar('99300001'); await ir('biblioteca'); await boton('Entregar').click(); await ve('Libro entregado')
    await p.evaluate(() => { const k = 'colegio-prueba-datos'; const d = JSON.parse(localStorage.getItem(k)); d.hoy = '2027-06-01'; localStorage.setItem(k, JSON.stringify(d)) })
    await entrar('98100001'); await ve(/venció el 31 may/); await ir('matricula'); await boton('Continuar').click(); await ve(/tiene pensiones vencidas|tienen pensiones vencidas/)
  },
  async 'cierre: el docente completa y entrega, dirección devuelve y cierra, la familia recibe la libreta'({ entrar, ir, boton, ve, campo, p, foto }) {
    await entrar('99200001'); await ir('cierre'); await ve('Cerrado'); await p.getByRole('radio', { name: /^II bimestre/ }).click(); await ve(/desde el lun 19 jul/); await saltar(p, '2027-07-19')
    await entrar('99200001'); await ve('Cierre del II bimestre'); await foto('docente-inicio'); await ir('cierre'); await ve(/Falta: 3 notas y 1 recomendación/); await foto('docente-cierre')
    const fila = (t) => p.getByRole('listitem').filter({ hasText: t })
    await fila('4.° A · Matemática').getByRole('button', { name: 'Completar' }).click(); await ve('Registro de notas')
    // La primera competencia incompleta es la 3: falta una recomendación
    await ve('Falta la recomendación'); await foto('registro-faltantes'); await boton(/^Recomendación para/).click(); await campo('rec', 'Dibujar figuras con regla y medir los lados en casa'); await boton('Listo').click(); await boton('Publicar').click(); await ve('Notas publicadas')
    await p.getByRole('button', { name: /Competencia/ }).first().click(); await p.getByRole('option', { name: /gestión de datos/ }).click(); await ve('3 por completar')
    const notas = p.getByLabel(/^Nota de/); await notas.nth(0).fill('14'); await notas.nth(1).fill('12')
    await p.getByRole('listitem').nth(2).getByRole('button').click(); await p.getByRole('dialog').getByText('No evaluado').first().click(); await p.getByRole('radio', { name: 'Ausencia prolongada por salud' }).click(); await foto('no-evaluado'); await boton('Listo').click()
    await boton('Publicar').click(); await ve(/27 de 27 con nota/); await ir('cierre'); await fila('4.° A · Matemática').getByRole('button', { name: 'Entregar' }).click(); await foto('entregar'); await p.getByRole('dialog').getByRole('button', { name: 'Entregar' }).click(); await ve('Registro entregado')
    await ir('registro'); await ve(/dirección te lo tiene que devolver/)
    // Dirección lo devuelve y el docente lo corrige
    await entrar('99300002'); await ir('cierre'); await ve('Registros entregados'); await p.getByRole('radio', { name: /En espera/ }).click(); await boton(/4\.° A primaria/).click(); await foto('direccion-seccion'); await boton('Devolver').click(); await boton('Devolver').click(); await ve('Explica qué debe corregirse'); await campo('dv-o', 'Revisa el promedio de la competencia 4'); await p.getByRole('dialog').getByRole('button', { name: 'Devolver' }).click(); await ve('Registro devuelto')
    await entrar('99200001'); await ir('cierre'); await ve('Revisa el promedio de la competencia 4')
    for (let i = 0; i < 6 && await p.getByRole('button', { name: 'Entregar', exact: true }).count(); i++) { await p.getByRole('button', { name: 'Entregar', exact: true }).first().click(); await p.getByRole('dialog').getByRole('button', { name: 'Entregar' }).click(); await p.getByRole('dialog').waitFor({ state: 'detached' }) }
    // Conducta de 4.° A
    await fila('4.° A · Conducta').getByRole('button', { name: 'Completar' }).click(); const con = p.getByLabel(/^Nota de/); await con.nth(0).fill('9'); await con.nth(1).fill('15'); await ve('Falta describir la conducta'); await boton('Publicar').click(); await ve(/Falta describir la conducta de/); await boton(/^Descripción para/).click(); await campo('rec', 'Discutió con sus compañeros en tres recreos'); await campo('com', 'Conviene una reunión con la familia'); await foto('conducta'); await boton('Listo').click(); await boton('Publicar').click(); await ve('Notas publicadas')
    await ir('cierre'); await fila('4.° A · Conducta').getByRole('button', { name: 'Entregar' }).click(); await p.getByRole('dialog').getByRole('button', { name: 'Entregar' }).click(); await ve('Registro entregado')
    // Cierre
    await saltar(p, '2027-07-27'); await entrar('99300002'); await ve(/Cierre del II bimestre/); await ir('cierre'); await foto('direccion-cierre'); await boton(/^Recordar a/).click(); await ve(/Recordatorio a/); await boton(/Cerrar las \d+ listas/).click(); await foto('confirmar-cierre'); await p.getByRole('dialog').getByRole('button', { name: 'Cerrar', exact: true }).last().click(); await ve(/secciones cerradas/)
    await p.getByRole('radio', { name: /^Cerradas/ }).click(); const mia = boton(/4\.° A primaria.*Central/); if (await mia.count()) { await mia.click() } else { await boton(/4\.° A primaria/).click() } await boton('Consolidado').click(); await ve('Consolidado de notas'); await foto('consolidado')
    await entrar('98100001'); await ve(/Libreta del II bimestre/); await foto('familia-inicio'); await boton(/^Libreta del II/).click(); await foto('familia-notas'); await boton('Ver libreta').click(); await ve('Informe de progreso'); await foto('libreta'); await p.getByRole('dialog').getByRole('button', { name: /Close|Cerrar/ }).first().click(); await boton('Ya la revisé').click(); await ve(/La revisaste/)
    await entrar('99300001'); await ve('Notas por registrar en SIAGIE'); await ir('cierre'); await foto('secretaria'); await boton('Ya está en SIAGIE').click(); await ve(/registrada en SIAGIE/)
  },
  async 'horario: dirección limita a un docente, genera, ajusta y publica; todos ven el cambio desde su lunes'({ entrar, ir, boton, ve, p, foto, noVe }) {
    await entrar('99300002'); await ir('horarios'); await ve('Sin cruces'); await foto('horario-vigente'); await boton('Preparar un cambio').click()
    await boton(/^22h Carlos Mendoza/).click(); await ve('Cuándo no puede dictar'); await p.getByRole('button', { name: 'Lunes completo' }).click(); await foto('horario-docente'); await boton('Listo').click(); await ve('7 h sin dictar'); await foto('horario-docentes')
    await p.getByRole('tab', { name: 'Reglas' }).click(); await ve('Siempre se cumple'); await foto('horario-reglas'); await p.getByRole('tab', { name: 'Docentes' }).click()
    await boton('Generar horario').click(); await ve('Armando el horario'); await foto('horario-generando'); await p.getByText('Sin cruces: se puede publicar').waitFor({ timeout: 25000 }); await foto('horario-resultado')
    // Mueve un bloque que choca: se fija ahí y se reacomoda el resto
    await p.getByRole('button', { name: /^Mar .*Matemática|^Mié .*Matemática|^Jue .*Matemática/ }).first().click(); await ve('Mover a'); await foto('horario-mover'); await p.getByRole('dialog').getByRole('button', { name: /se reacomoda el resto/ }).first().click()
    await p.getByText('Bloque movido y fijado').first().waitFor({ timeout: 25000 }); await ve('Sin cruces: se puede publicar'); await foto('horario-movido')
    await boton('Publicar').click(); await ve('Empieza a regir el'); await foto('horario-publicar'); await p.getByRole('dialog').getByRole('button', { name: 'Publicar' }).click(); await ve('Horario publicado desde el lun 24 may'); await ve('Cambio publicado.')
    await entrar('99200001'); await ve('Hoy tienes'); await ir('avisos'); await ve(/Tu horario cambia desde el lun 24 may/); await ir('horario'); await ve('El horario cambia el lun 24 may'); await boton('Ver el nuevo').click(); await ve('No tienes clases este día'); await p.getByRole('radio', { name: 'Semana completa' }).click(); await foto('horario-docente-nuevo')
    await entrar('98100001'); await ir('avisos'); await ve(/Nuevo horario desde el lun 24 may/); await ir('horario'); await boton('Ver el nuevo').click(); await p.getByRole('radio', { name: 'Semana completa' }).click(); await foto('horario-familia'); await boton('Copiar o imprimir').click(); await ve('Horario semanal'); await foto('horario-imprimir')
    await saltar(p, '2027-05-24'); await entrar('99200001'); await ve(/Hoy solo tienes tutoría|Hoy no tienes clases/); await entrar('98100001'); await ir('horario'); await noVe('Ver el nuevo')
  },
  async 'horario: reasignar una sección y detectar lo imposible'({ entrar, ir, boton, ve, p, foto }) {
    await entrar('99300002'); await ir('horarios'); await boton('Preparar un cambio').click(); await boton(/^22h Carlos Mendoza/).click()
    const fila = p.getByRole('dialog').getByRole('listitem').filter({ hasText: '4.° B' }); await fila.getByRole('button', { name: 'Cambiar' }).click(); await p.getByRole('dialog').getByRole('button', { name: /Pasa a/ }).click(); await p.getByRole('option').first().click(); await ve('Sección reasignada'); await boton('Listo').click()
    await ve(/tiene 27 horas: el máximo es 26/); await foto('horario-imposible'); if (await boton('Generar horario').isEnabled()) throw new Error('no debía dejar generar')
    await p.getByRole('tab', { name: 'Reglas' }).click(); await boton('Más: Máximo de horas por docente').click(); await p.getByText(/tiene 27 horas/).waitFor({ state: 'detached' }); await boton('Generar horario').click(); await p.getByText('Sin cruces: se puede publicar').waitFor({ timeout: 25000 })
    await boton('Descartar borrador').click(); await ve('Preparar un cambio')
  },
  async 'rectificación después del cierre'({ entrar, ir, boton, ve, campo, p, foto }) {
    await entrar('99200001'); await ir('cierre'); await boton('Pedir rectificación').click(); await p.getByRole('dialog').getByPlaceholder(/Nombre, apellido/).fill('mateo huaman'); await p.getByRole('dialog').getByRole('button', { name: /Mateo Huamán/ }).click()
    await p.getByRole('dialog').getByRole('button', { name: /Competencia/ }).click(); await p.getByRole('option', { name: 'Resuelve problemas de cantidad' }).click(); await campo('rc-n', '19'); await boton('Enviar a dirección').click(); await ve('Explica el motivo con más detalle'); await campo('rc-m', 'No se sumó la práctica 3, que rindió después'); await foto('pedir-rectificacion'); await boton('Enviar a dirección').click(); await ve('Pedido enviado')
    await entrar('99300002'); await ve('Rectificaciones de notas por aprobar'); await ir('cierre'); await ve('Rectificaciones por aprobar'); await foto('direccion-rectificacion'); await p.locator('div.shadow-sm').filter({ hasText: 'Mateo Huamán' }).getByRole('button', { name: 'Aprobar', exact: true }).click(); await ve('Nota corregida')
    await entrar('98100001'); await ve(/Se corrigió una nota/); await ir('notas'); await ve('Versión 2'); await ir('avisos'); await ve(/Se corrigió una nota de Mateo/)
    await entrar('99300001'); await ir('cierre'); await ve('1 nota corregida')
  },
  async 'fin de año: situación final, recuperación y ratificación'({ entrar, ir, boton, ve, p, foto }) {
    await saltar(p, '2028-01-14'); await entrar('98100001'); await ir('notas'); await p.getByRole('radio', { name: /^IV/ }).click(); await ve('Pasa a 5.° de primaria'); await foto('situacion-final')
    await entrar('99300002'); await ir('cierre'); await p.getByRole('radio', { name: /^IV/ }).click(); await ve('Situación final'); await foto('fin-de-anio'); await ve(/Los resultados se registran al terminar/)
    await saltar(p, '2028-02-14'); await entrar('99300002'); await ir('cierre'); await boton('Resultado').click(); for (const c of await p.getByRole('dialog').getByRole('textbox').all()) await c.fill('14'); await foto('recuperacion'); await boton('Registrar').click(); await ve('Resultado registrado'); await ve('Promovido')
  },
}
/** Cambia la fecha de la prueba, como lo hace el panel. */
async function saltar(p, hoy) {
  const { datosIniciales } = await import('../src/dominio/inicio.ts')
  if (p.url() === 'about:blank') await p.goto(URL)
  await p.evaluate(([x, h]) => { const k = 'colegio-prueba-datos'; const d = JSON.parse(localStorage.getItem(k) ?? x); d.hoy = h; localStorage.setItem(k, JSON.stringify(d)) }, [JSON.stringify(datosIniciales()), hoy])
}
;(async () => {
  const b = await chromium.launch()
  let mal = 0
  const solo = process.env.SOLO
  const probar = async ([nombre, f]) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } })
    const p = await ctx.newPage()
    p.setDefaultTimeout(4000)
    const errores = []
    p.on('pageerror', (e) => errores.push(String(e)))
    const boton = (t) => p.getByRole('button', { name: t }).first()
    const campo = (id, v) => p.locator(`#${id} input, input#${id}, #${id} textarea, textarea#${id}`).first().fill(v)
    const ve = (t) => p.getByText(t).first().waitFor({ state: 'visible' })
    let nf = 0
    const foto = async (t) => { if (out) { await p.waitForTimeout(350); await p.screenshot({ path: `${out}/c${String(++nf).padStart(2, '0')}-${t}.png` }) } }
    const noVe = async (t) => { if (await p.getByText(t, { exact: true }).count()) throw new Error(`no debía verse: ${t}`) }
    const ir = (r) => p.goto(`${URL}#${r}`)
    const entrar = async (dni) => { await p.goto(`${URL}#ingreso`); await p.evaluate(() => sessionStorage.clear()); await p.reload(); await campo('usuario', dni); await campo('codigo-acceso', CLAVE); await p.getByRole('button', { name: 'Ingresar', exact: true }).click(); await ve(/^Hola, /) }
    try {
      await f({ p, boton, campo, ve, noVe, ir, entrar, foto })
      if (errores.length) throw new Error(errores[0])
      console.log('✓', nombre)
    } catch (e) {
      mal++
      if (out) await p.screenshot({ path: `${out}/fallo-${mal}.png` })
      console.log('✗', nombre, '·', e.message.split('\n').slice(0, 4).join(' '))
    }
    await ctx.close()
  }
  const lista = Object.entries(casos).filter(([n]) => !solo || n.includes(solo))
  for (let i = 0; i < lista.length; i += 5) await Promise.all(lista.slice(i, i + 5).map(probar))
  await b.close()
  process.exit(mal ? 1 : 0)
})()
