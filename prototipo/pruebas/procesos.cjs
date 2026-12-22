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
}
;(async () => {
  const b = await chromium.launch()
  let mal = 0
  const probar = async ([nombre, f]) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } })
    const p = await ctx.newPage()
    p.setDefaultTimeout(4000)
    const errores = []
    p.on('pageerror', (e) => errores.push(String(e)))
    const boton = (t) => p.getByRole('button', { name: t }).first()
    const campo = (id, v) => p.locator(`#${id} input, input#${id}, #${id} textarea, textarea#${id}`).first().fill(v)
    const ve = (t) => p.getByText(t).first().waitFor({ state: 'visible' })
    const noVe = async (t) => { if (await p.getByText(t, { exact: true }).count()) throw new Error(`no debía verse: ${t}`) }
    const ir = (r) => p.goto(`${URL}#${r}`)
    const entrar = async (dni) => { await p.goto(`${URL}#ingreso`); await p.evaluate(() => sessionStorage.clear()); await p.reload(); await campo('usuario', dni); await campo('codigo-acceso', CLAVE); await p.getByRole('button', { name: 'Ingresar', exact: true }).click(); await ve(/^Hola, /) }
    try {
      await f({ p, boton, campo, ve, noVe, ir, entrar })
      if (errores.length) throw new Error(errores[0])
      console.log('✓', nombre)
    } catch (e) {
      mal++
      if (out) await p.screenshot({ path: `${out}/fallo-${mal}.png` })
      console.log('✗', nombre, '·', e.message.split('\n').slice(0, 4).join(' '))
    }
    await ctx.close()
  }
  const lista = Object.entries(casos)
  await Promise.all(lista.slice(0, 4).map(probar))
  await Promise.all(lista.slice(4).map(probar))
  await b.close()
  process.exit(mal ? 1 : 0)
})()
