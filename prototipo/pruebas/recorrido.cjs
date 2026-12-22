// Recorrido completo en el navegador, a tamaño celular: una familia matricula a una alumna y el resto del colegio la ve.
// Uso: npm run build && npx vite preview --port 4173  ·  en otra terminal: node pruebas/recorrido.cjs [carpeta de capturas]
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const URL = process.env.URL || 'http://localhost:4173/'
const out = process.argv[2]
let actual
;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-PE' })
  const p = await ctx.newPage()
  actual = p
  const errores = []
  p.on('pageerror', (e) => errores.push(String(e)))
  p.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  p.setDefaultTimeout(4000)
  let n = 0
  const foto = async (t) => { if (out) { await p.waitForTimeout(300); await p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${t}.png` }) } }
  const boton = (t, q = p) => q.getByRole('button', { name: t }).first()
  const ve = async (t, q = p) => { await q.getByText(t).first().waitFor({ state: 'visible' }) }
  const campo = (id, v) => p.locator(`#${id} input, input#${id}, #${id} textarea, textarea#${id}`).first().fill(v)
  const elegir = async (label, op) => { await p.getByRole('button', { name: new RegExp(label) }).first().click(); await p.getByRole('option', { name: op }).first().click() }
  const entrar = async (dni, clave) => {
    await p.goto(URL + '#ingreso'); await p.evaluate(() => sessionStorage.clear()); await p.reload()
    await campo('usuario', dni); await campo('codigo-acceso', clave); await p.getByRole('button', { name: 'Ingresar', exact: true }).click()
  }
  const paso = (t) => console.log('✓', t)

  await p.goto(URL)
  await foto('bienvenida')
  await boton('Matricular a un alumno nuevo').click()
  await boton('Continuar').click()
  await ve('Indica la fecha de nacimiento'); paso('no deja avanzar sin datos')
  await p.locator('#m-nac').first().fill('2024-05-10').catch(() => campo('m-nac', '2024-05-10'))
  await boton('Continuar').click(); await ve(/desde los 3 años cumplidos/); await foto('edad-no-alcanza'); paso('rechaza a quien no cumple 3 años al 31 de marzo')
  await campo('m-nac', '2018-02-10'); await ve(/tenía 9 años/); await ve(/vacante/)
  await campo('m-proc', 'I.E. Los Cedros'); await foto('grado'); await boton('Continuar').click()
  await campo('m-nom', 'camila sofía'); await campo('m-ape', 'Reyes'); await campo('m-dni', '99400001'); await boton('Continuar').click()
  await ve('Escribe los dos apellidos'); await ve(/ya está matriculado con ese DNI/); await foto('dni-repetido'); paso('detecta un DNI ya matriculado y apellidos incompletos')
  await campo('m-ape', 'reyes campos'); await campo('m-dni', '99700123'); await p.getByRole('radio', { name: 'Femenino' }).click(); await boton('Continuar').click()
  await campo('m-adni', '98700123'); await campo('m-anom', 'Teresa'); await campo('m-aape', 'Campos Luna'); await campo('m-acel', '812345678'); await campo('m-acor', 'teresa'); await campo('m-adir', 'Jr. Huáscar 230, San Borja')
  await boton('Continuar').click(); await ve(/empieza con 9/); await ve(/Revisa el correo/); await foto('apoderado-errores')
  await campo('m-acel', '900012345'); await campo('m-acor', 'teresa.campos@correo.example'); await boton('Continuar').click()
  for (const d of ['DNI o partida de nacimiento del estudiante', 'DNI del apoderado']) await p.getByLabel(d, { exact: true }).setInputFiles({ name: 'foto.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') })
  await foto('documentos'); await boton('Continuar').click()
  await boton('Enviar postulación').click(); await ve(/Necesitamos tu conformidad/)
  await p.getByText('Leí el reglamento interno').click(); await p.getByText('Autorizo el tratamiento').click(); await foto('confirmar')
  await boton('Enviar postulación').click(); await ve('Postulación enviada')
  const codigo = (await p.getByText(/^ADM-2027-\d{4}$/).innerText()).trim(); await foto('enviada'); paso(`postulación ${codigo} enviada con un documento faltante`)
  await boton('Ver el avance').click(); await ve('Consultar postulación'); await campo('s-dni', '11111111'); await boton('Consultar').click(); await ve(/No encontramos/)
  await campo('s-dni', '98700123'); await boton('Consultar').click(); await ve('En revisión'); await ve('Pendiente: puedes subirlo ahora'); await foto('seguimiento'); paso('la familia consulta con código y DNI')

  await entrar('99300001', 'otra'); await ve('La contraseña no es correcta')
  await entrar('99300001', 'colegio2027'); await ve('Hola, Nelly'); await foto('secretaria')
  await boton(/Abrir postulación de Camila Sofía Reyes/).click(); await foto('expediente')
  await boton('Conforme').click(); await boton('Conforme').click()
  await boton('Programar prueba').click(); await foto('cita'); await boton('Programar y avisar').click()
  await boton('Adelantar la prueba a ese día').click(); await p.getByRole('button', { name: 'Admitir', exact: true }).click(); await ve('Registrar pago en caja'); await foto('admitida'); paso('secretaría revisa, cita y admite')

  await p.goto(URL + '#ingreso'); await p.evaluate(() => sessionStorage.clear()); await p.reload()
  await boton(/Teresa Campos/).click(); await p.getByRole('button', { name: 'Ingresar', exact: true }).click(); await ve('Hola, Teresa'); await foto('familia-nueva')
  await boton(/Postulación de Camila/).click(); await boton(/^Pagar S\//).click(); await foto('pago'); await p.getByRole('dialog').getByRole('button', { name: /^Pagar/ }).click(); await ve('Lista para matricular'); paso('la familia entra con su clave temporal y paga')

  await entrar('99300001', 'colegio2027'); await boton(/Abrir postulación de Camila Sofía Reyes/).click(); await boton('Registrar matrícula').click()
  await p.getByRole('radio', { name: /4\.° A/ }).click(); await p.getByRole('radio', { name: 'Hoy' }).click(); await foto('asignar-seccion'); await boton('Matricular').click(); await ve(/MAT-2027-1700/)
  await foto('matriculada'); await boton('Ficha única').click(); await ve('Ficha única de matrícula'); await ve('REYES CAMPOS').catch(() => ve('Reyes Campos')); await foto('ficha-unica'); paso('secretaría registra la matrícula y emite la ficha única')

  await entrar('99200001', 'colegio2027'); await ve('Falta tomar asistencia'); await foto('docente'); await boton('Tomar asistencia').click()
  const fila = p.getByRole('listitem').filter({ hasText: 'Camila Sofía' }); await fila.getByRole('radio', { name: 'Tardanza' }).click().catch(() => fila.getByRole('button', { name: 'Tardanza' }).click())
  await boton('Marcar tardanza').click(); await boton('El resto, presente').click(); await foto('asistencia'); await boton('Guardar asistencia').click(); await ve(/Se avisó a 1 familia/); paso('el docente la ve en su lista y toma asistencia')
  await p.goto(URL + '#registro'); await p.getByLabel(/Nota de Camila Sofía/).fill('9'); await boton('Publicar').click(); await ve(/Falta la recomendación para Camila/); await foto('nota-baja')
  await boton(/Recomendación para Camila/).click(); await campo('rec', 'Repasar fracciones con material concreto en casa'); await boton('Listo').click(); await boton('Publicar').click(); await ve('Notas publicadas'); paso('publica una nota de 9 solo con recomendación')
  await p.goto(URL + '#tareas'); await boton('Nueva').click(); await campo('nt-tit', 'Tabla de equivalencias'); await campo('nt-det', 'Completar la tabla de fracciones equivalentes de la ficha 10.'); await boton('Publicar tarea').click(); await ve('Tarea publicada'); paso('publica una tarea')

  await p.goto(URL + '#ingreso'); await p.evaluate(() => sessionStorage.clear()); await p.reload()
  await boton(/Teresa Campos/).click(); await p.getByRole('button', { name: 'Ingresar', exact: true }).click(); await ve(/Hoy llegó tarde/); await foto('familia-matriculada')
  await boton(/Avisos/).click(); await ve(/llegó tarde/); await ve(/Nueva nota/); await ve(/Tarea nueva/); await foto('avisos')
  await p.goto(URL + '#notas'); await p.getByRole('radio', { name: /^II bimestre/ }).click(); await p.getByRole('button', { name: /Matemática/ }).click(); await ve(/Repasar fracciones/); await foto('notas')
  await p.goto(URL + '#tareas'); await boton(/Tabla de equivalencias/).click(); await campo('t-com', 'Listo, profe'); await boton('Entregar').click(); await ve('Tarea entregada')
  await p.goto(URL + '#pagos'); await foto('pagos'); await boton('Pagar ahora').click(); await p.getByRole('dialog').getByRole('button', { name: /^Pagar/ }).click(); await ve('Pago realizado'); paso('la familia ve la tardanza, la nota y la tarea, y paga mayo')

  // Dos pestañas a la vez: lo que hace el docente llega solo
  const q = await ctx.newPage(); await q.goto(URL + '#ingreso'); await boton(/Carlos Mendoza/, q).click(); await q.goto(URL + '#tareas'); await boton(/Tabla de equivalencias/, q).click(); await boton(/Reyes Campos/, q).click()
  await q.locator('#cal-nota input, input#cal-nota').first().fill('17'); await boton('Enviar revisión', q).click(); await ve('Revisión enviada', q)
  await p.goto(URL + '#tareas'); await p.getByRole('tab', { name: /Revisadas/ }).click(); await ve('Tabla de equivalencias'); await foto('revisada'); paso('dos pestañas comparten los datos')

  await entrar('99300002', 'colegio2027'); await foto('direccion'); await p.goto(URL + '#alumnos'); await p.getByPlaceholder(/Nombre, apellido/).fill('reyes camila'); await ve('Reyes Campos, Camila Sofía'); await foto('directorio'); paso('dirección la encuentra en el directorio')
  assert.deepEqual(errores, [])
  await b.close()
  console.log('Recorrido completo sin errores')
})().catch(async (e) => { if (out) await actual?.screenshot({ path: `${out}/fallo.png` }).catch(() => {}); console.error('✗', e.message.split('\n').slice(0, 6).join('\n')); process.exit(1) })
