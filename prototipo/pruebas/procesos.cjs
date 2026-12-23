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
  async 'colegio público: admite y matricula sin pagos'({ entrar, ir, boton, ve, p, noVe, foto }) {
    await entrar('99300002'); await ir('configuracion'); await p.getByText('Pública (nacional)').click()
    await entrar('99300001'); await ir('admision'); await boton(/Abrir postulación de Amaru/).click(); await foto('publico'); await ve(/no se evalúa al niño|Revisa los documentos/)
    await boton('Conforme').click(); await boton('Conforme').click(); await ve(/En este grado no se evalúa al niño/); await boton('Admitir sin cita').click(); await noVe('Registrar pago en caja'); await ve(/La matrícula 2028 abre el lun 10 ene de 2028/)
    await saltar(p, '2028-01-10'); await entrar('99300001'); await ir('admision'); await boton(/Abrir postulación de Amaru/).click(); await boton('Registrar matrícula').click(); await p.getByRole('button', { name: 'Matricular', exact: true }).click(); await ve(/MAT-2028-1700/)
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
    await ir('comunicados'); await boton(/museo de sitio/).click(); await p.getByRole('button', { name: 'Autorizo', exact: true }).click(); await ve('autorizaste')
    await ir('tramites'); await boton(/Cita con la tutora/).click(); await campo('tr-m', 'Avance en lectura'); await boton('Pedir cita').click(); await ve('Solicitud enviada')
    await entrar('99200001'); await ve('Justificaciones por revisar'); await ir('asistencia'); await p.getByRole('button', { name: 'Aceptar', exact: true }).click(); await ve('Falta justificada'); await ir('tramites'); await boton('Confirmar').click(); await ve('Cita confirmada')
    await ir('comunicados'); await boton(/museo de sitio/).click(); await ve('Autorizan')
    await entrar('98100001'); await ve('Falta de hoy justificada')
  },
  async 'constancia, reclamo y respuesta'({ entrar, ir, boton, ve, campo, p }) {
    await entrar('98100001'); await ir('tramites'); await boton(/Constancia de estudios/).click(); await campo('tr-m', 'Trámite de beca'); await boton('Solicitar').click(); await ve(/TR-2027-0415/)
    await boton('Registrar reclamo o queja').click(); await campo('lr-d', 'Me cobraron dos veces la movilidad.'); await campo('lr-p', 'Devolución'); await p.getByRole('dialog').getByRole('button', { name: 'Registrar', exact: true }).click(); await ve(/LR-2027-0016/)
    await entrar('99300001'); await ir('tramites'); await p.locator('div').filter({ hasText: /Mateo Huamán/ }).last().waitFor(); const tarjeta = p.locator('.rounded-\\[22px\\]').filter({ hasText: 'Mateo' }); await tarjeta.getByRole('button', { name: 'Emitir' }).click(); await ve('Documento emitido')
    await entrar('99300002'); await ir('cobranza'); await p.getByRole('radio', { name: /Reclamos/ }).click(); await boton(/LR-2027-0016/).click(); await boton('Enviar respuesta').click(); await ve('Escribe una respuesta completa'); await campo('lr-r', 'Revisamos su caso y devolveremos el cobro duplicado.'); await boton('Enviar respuesta').click(); await ve('Respuesta enviada')
    await entrar('98100001'); await ir('tramites'); await p.getByText('Constancia de estudios').nth(1).waitFor(); await ve(/respondido/)
  },
  async 'convivencia: el docente registra una falta leve, la familia da su versión y se cierra'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog')
    const ventanas = (n) => p.waitForFunction((x) => document.querySelectorAll('[role=dialog]').length === x, n)
    await entrar('99200001'); await ir('convivencia'); await boton('Registrar hecho').click(); await p.getByRole('button', { name: /Falta/ }).last().click(); await p.getByRole('option', { name: 'Interrumpir la clase' }).click()
    await p.getByPlaceholder(/Nombre, apellido/).fill('mateo huaman'); await boton(/Mateo Huamán/).click(); await boton('Registrar').click(); await ve('Describe los hechos con más detalle'); await campo('cv-d', 'Interrumpió la explicación después de dos avisos.'); await foto('nuevo'); await boton('Registrar').click(); await ve(/LRI-2027-0016/)
    await boton(/Interrumpir la clase/).click(); await ve('Escuchar a Mateo'); await boton(/Decidir medida para Mateo/).click(); await dlg.getByText('Antes hay que escuchar a Mateo: registra su versión').first().waitFor(); await p.keyboard.press('Escape')
    await entrar('98100001'); await ir('convivencia'); await ve('Faltas en el año'); await boton(/Interrumpir la clase/).click(); await boton('Dar versión').click(); await campo('fa-t', 'Quería avisar que un compañero se sentía mal'); await boton('Enviar versión').click(); await ve('Versión enviada')
    await entrar('99200001'); await ir('avisos'); await ve('La familia dio su versión'); await ir('convivencia'); await boton(/Interrumpir la clase/).click(); await ve('Quería avisar que un compañero se sentía mal'); await boton(/Decidir medida para Mateo/).click(); await p.getByRole('radio', { name: /^Amonestación verbal/ }).click(); await boton('Aplicar medida').click(); await ve('Medida registrada')
    await boton('Cerrar caso').click(); await campo('ci-t', 'Acordamos una señal para pedir la palabra'); await dlg.getByRole('button', { name: 'Cerrar', exact: true }).click(); await ve('Caso cerrado'); await boton('Volver').click()
    await boton('Reconocer').click(); await dlg.getByPlaceholder(/Nombre, apellido/).fill('mateo huaman'); await dlg.getByRole('button', { name: /Mateo Huamán/ }).click(); await campo('me-t', 'Ayudó a un compañero que se sentía mal'); await dlg.getByRole('button', { name: 'Enviar', exact: true }).click(); await ve('Reconocimiento enviado')
    await entrar('98100001'); await ir('convivencia'); await ve('Ayudó a un compañero que se sentía mal'); await boton(/Interrumpir la clase/).click(); await boton('Ver copia').click(); await ve('Documento confidencial, protegido por la Ley 29733.'); await foto('copia'); await p.keyboard.press('Escape'); await ventanas(1); await boton('Ver copia').waitFor(); await p.keyboard.press('Escape'); await ventanas(0); await boton('Normas de disciplina').click(); await ve('Tus derechos'); await foto('normas')
  },
  async 'convivencia: la alumna reporta acoso, se activa el protocolo y se cierra con el SíseVe'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); p.setDefaultTimeout(6000)
    await entrar('99400003'); await ir('convivencia'); await boton('Reportar un hecho').click(); await campo('re-t', 'Un grupo me excluye y se burla de mí en el chat del salón'); await foto('reportar'); await dlg.getByRole('button', { name: 'Enviar', exact: true }).click(); await ve(/LRI-2027-0016/)
    await entrar('99300002'); await ir('convivencia'); await p.locator('button').filter({ hasText: 'Reporte por revisar' }).filter({ hasText: '2.° B' }).click(); await boton('Revisar y clasificar').click(); await p.getByRole('radio', { name: 'Muy grave' }).click(); await p.getByRole('button', { name: /Falta/ }).last().click(); await p.getByRole('option', { name: 'Acoso escolar' }).click()
    await p.getByPlaceholder(/Nombre, apellido/).fill('99500700'); await boton(/Joaquín Coronado/).click(); await ve('Se activa el protocolo 2: acoso escolar.'); await foto('clasificar'); await boton('Clasificar').click(); await ve('Hecho registrado')
    await boton(/Acoso escolar/).click(); const tarea = async (t, n) => { await boton(t).click(); await campo('ta-t', n); await boton('Marcar como hecha').click(); await ve('Tarea cumplida') }
    await tarea(/^Marcar: El Comité de Gestión/, 'Cambio de grupo y supervisión'); await tarea(/^Marcar: Reunión con tutores: talleres/, 'Taller el jueves'); await tarea(/^Marcar: Reunión por separado/, 'Ambas familias citadas')
    await boton(/^Marcar: Registrar el caso en el libro/).click(); await campo('ta-t', 'x'); await boton('Marcar como hecha').click(); await ve('Escribe el código que da el portal SíseVe'); await campo('ta-t', 'SV-2027-000123'); await boton('Marcar como hecha').click(); await tarea(/^Marcar: Derivar al centro/, 'Derivada a psicología del centro de salud')
    await boton('Registrar versión').click(); await p.getByRole('radio', { name: 'Joaquín' }).click(); await p.getByRole('radio', { name: /con su mamá/ }).click(); await campo('ve-t', 'Dice que era una broma'); await boton('Guardar').click(); await ve('Versión registrada')
    await boton(/Decidir medida para Joaquín/).click(); await ve(/También corresponde matrícula condicional/); await p.getByRole('radio', { name: /^Reparación/ }).click(); await campo('md-d', 'Pedirá disculpas en tutoría'); await foto('medida'); await boton('Aplicar medida').click(); await ve('Medida registrada'); await foto('protocolo')
    await saltar(p, '2027-05-27'); await entrar('99300002'); await ir('convivencia'); await boton(/Acoso escolar/).click(); await boton('Registrar acuerdos').click(); await campo('ac-t', 'La familia supervisará el uso del celular'); await boton('Guardar').click(); await tarea(/^Marcar: Reunión con tutores para evaluar/, 'Buenos avances'); await tarea(/^Marcar: Reunión con la familia de quien/, 'Cumplen los acuerdos')
    await boton('Cerrar caso').click(); await campo('ci-t', 'El acoso cesó y ambos están acompañados'); await dlg.getByRole('button', { name: 'Cerrar', exact: true }).click(); await ve('Las familias recibieron el aviso.')
    await entrar('99400003'); await ir('convivencia'); await ve('atendido')
  },
  async 'convivencia: suspensión, separación y reconsideración de la familia'({ entrar, ir, boton, ve, campo, p, foto }) {
    const { datosIniciales } = await import('../src/dominio/inicio.ts'); const { alumnoPor } = await import('../src/dominio/reglas.ts'); const d = datosIniciales(); const a = alumnoPor(d, d.incidencias.find((x) => x.id === 'i0012').alumnos[0])
    await entrar('99300002'); await ir('convivencia'); await boton(/Uso indebido del celular/).click(); await boton(/Decidir medida para Joaquín/).click(); await p.getByRole('radio', { name: /^Suspensión/ }).click(); await p.getByRole('radio', { name: '2', exact: true }).click(); await campo('md-d', 'Tercera vez que usa el celular en clase'); await foto('suspension'); await boton('Aplicar medida').click(); await ve(/18 may, 19 may/)
    await boton(/Otra medida para Joaquín/).click(); await p.getByRole('radio', { name: /^Separación definitiva/ }).click(); await campo('md-d', 'Tres suspensiones en el año'); await boton('Aplicar medida').click(); await ve(/La familia puede reconsiderar hasta el 20 may/); await foto('separacion')
    await entrar(a.apoderado); await ir('asistencia'); await ir('convivencia'); await boton(/Uso indebido del celular/).click(); await ve(/No asiste: mar 18 may, mié 19 may/); await boton('Reconsiderar').click(); await campo('fa-t', 'Pedimos terminar el año con un compromiso firmado'); await boton('Enviar solicitud').click(); await ve('Responden en 5 días hábiles.')
    await entrar('99300002'); await ir('convivencia'); await boton(/Uso indebido del celular/).click(); await boton('Resolver la reconsideración').click(); await campo('rc-t', 'El comité acepta el compromiso de la familia'); await boton('Dejar sin efecto').click(); await ve('Sin efecto')
    await saltar(p, '2027-05-18'); await entrar(a.apoderado); await ir('asistencia'); await ve('Suspensión'); await ir('convivencia'); await boton(/Uso indebido del celular/).click(); await ve('La decisión quedó sin efecto.')
  },
  async 'asistencia: aviso anticipado, ingreso tarde, recojo validado y salida antes de hora'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const busca = async (n, r) => { await dlg.getByPlaceholder(/Nombre, apellido/).fill(n); await dlg.getByRole('button', { name: r }).click() }
    await entrar('98100001'); await ir('asistencia'); await boton('Avisar una ausencia').click(); await campo('av-d', '2027-05-18'); await campo('av-h', '2027-05-18'); await campo('av-m', 'Campeonato de natación'); await foto('aviso'); await boton('Enviar aviso').click(); await ve('Aviso enviado')
    await ir('ficha'); await boton('Agregar persona').click(); await campo('aut-n', 'Lucía Quispe Mamani'); await campo('aut-d', '98100009'); await campo('aut-c', '900000009'); await dlg.getByRole('button', { name: 'Agregar', exact: true }).click(); await ve(/por validar/)
    await entrar('99200001'); await ir('asistencia'); await ve('Aviso de ausencia'); await p.getByRole('button', { name: 'Aceptar', exact: true }).click(); await ve('Falta justificada')
    await p.getByRole('listitem').filter({ hasText: 'Huamán Quispe' }).getByRole('radio', { name: 'Falta' }).click(); await boton('El resto, presente').click(); await boton('Guardar asistencia').click(); await ve(/guardada/)
    await entrar('99300001'); await boton(/Personas por validar para el recojo/).click(); await boton('Validar').click(); await ve('Persona validada'); await ir('asistencia')
    await boton('Ingreso tarde').click(); await busca('mateo huaman', /Mateo Huamán/); await dlg.getByText('Hoy figura: falta.').waitFor(); await campo('ig-h', '09:10'); await boton('Registrar ingreso').click(); await ve('Ingreso registrado')
    await boton('Salida').click(); await busca('mateo huaman', /Mateo Huamán/); await dlg.getByRole('button', { name: /Quién lo recoge/ }).click(); await p.getByRole('option', { name: /Lucía Quispe Mamani/ }).click(); await campo('sa-m', 'Cita con el dentista'); await foto('salida'); await boton('Registrar salida').click(); await ve(/con Lucía Quispe Mamani · Cita con el dentista/)
    await entrar('98100001'); await ir('avisos'); await ve('Mateo salió antes de hora'); await ir('asistencia'); await ve('Ingresó a las 9:10')
    await saltar(p, '2027-05-18'); await entrar('99200001'); await ir('asistencia'); await p.getByRole('listitem').filter({ hasText: 'Huamán Quispe' }).getByText('Justificada').waitFor()
  },
  async 'asistencia: ausencias seguidas, DEMUNA, retorno y registro mensual en SIAGIE'({ entrar, ir, boton, ve, campo, p, foto }) {
    const tarjeta = (n) => p.locator('div.shadow-sm').filter({ hasText: n }).last(); const dlg = p.getByRole('dialog')
    await entrar('99300001'); await ir('asistencia'); await p.getByRole('radio', { name: /Ausencias/ }).click(); await ve('Informar a la DEMUNA')
    await tarjeta('Franco Mamani').getByRole('button', { name: 'Registrar gestión' }).click(); await p.getByRole('radio', { name: 'Aviso a la DEMUNA' }).click(); await campo('au-t', 'No responden'); await dlg.getByRole('button', { name: 'Guardar' }).click(); await ve(/desde los 15 días sin respuesta; van 7/); await p.getByRole('radio', { name: 'Vuelve a clases' }).click(); await campo('au-t', 'Estuvo de viaje por una emergencia familiar'); await foto('gestion'); await dlg.getByRole('button', { name: 'Guardar' }).click(); await ve(/Vuelve el mar 18 may/)
    await tarjeta('Kiara Flores').getByRole('button', { name: 'Registrar gestión' }).click(); await campo('au-t', 'Oficio 014-2027'); await dlg.getByRole('button', { name: 'Guardar' }).click(); await ve('Esperar respuesta de la DEMUNA')
    await saltar(p, '2027-06-01'); await entrar('99300001'); await ve('Asistencia de mayo'); await ir('asistencia'); await p.getByRole('radio', { name: 'Registro mensual' }).click(); await ve(/Mayo: \d+ secciones/); const baja = p.waitForEvent('download'); await boton('Descargar').click(); await baja; await foto('mes'); await boton('Marcar mayo como registrado').click(); await ve('Mes registrado en SIAGIE'); await ve('Registrado el 1 jun')
  },
  async 'salud: ficha del año, medicina con receta y cuidados para el docente'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const sale = () => p.waitForFunction(() => !document.querySelector('[role=dialog]'))
    await entrar('98100001'); await boton(/3 fichas de salud/).click(); await boton('Revisar y confirmar').click(); await boton('Está correcta').click(); await ve('Ficha confirmada'); await sale()
    await boton(/Mateo/).or(p.getByRole('radio', { name: /Mateo/ })).first().click(); await p.getByRole('radio', { name: /^Salud/ }).click(); await boton('Revisar y confirmar').click(); await dlg.getByText('Puede poner en riesgo su vida').click(); await boton('Está correcta').click(); await ve(/qué debemos hacer en una crisis/); await campo('s-pl', 'Llamar al 106 y a su mamá.'); await foto('ficha-salud'); await boton('Está correcta').click(); await sale()
    await boton('Pedir que le den una medicina').click(); await campo('me-n', 'Amoxicilina 500 mg'); await dlg.getByText(/familia de la penicilina/).waitFor(); await foto('medicina-alergia'); await campo('me-n', 'Cetirizina 10 mg'); await campo('me-d', '1 tableta'); await campo('me-m', 'Alergia al polvo'); await campo('me-h', '2027-05-21'); await campo('me-v', '2028-01-31'); await boton('Firmar y enviar').click(); await ve(/Sin receta/)
    await dlg.locator('input[type=file]').setInputFiles({ name: 'receta.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }); await boton('Firmar y enviar').click(); await ve('Autorización firmada'); await ve('Llévala a tópico')
    await entrar('99300003'); await p.getByRole('radio', { name: /^Medicinas/ }).click(); await p.locator('.rounded-\\[22px\\]').filter({ hasText: 'Cetirizina' }).getByRole('button', { name: 'Revisar' }).click(); await campo('md-n', '3'); await foto('recibir'); await boton('Recibir').click(); await ve('Medicina recibida'); await sale()
    await p.locator('.rounded-\\[22px\\]').filter({ hasText: 'Mateo' }).getByRole('button', { name: 'Dar', exact: true }).click(); await p.getByRole('button', { name: 'Se dio', exact: true }).click(); await ve('Dosis registrada'); await sale(); await foto('medicinas')
    await p.getByRole('radio', { name: /^Fichas/ }).click(); await boton(/Mateo Huamán/).click(); await campo('hi-e', 'Alergia a la penicilina, confirmada por su pediatra.'); await campo('hi-d', 'No darle ninguna medicina. Avisar a tópico.'); await foto('historia'); await p.getByRole('dialog').getByRole('button', { name: 'Guardar', exact: true }).click(); await ve('Historia guardada')
    await entrar('99200001'); await boton(/Alumnos con cuidados de salud/).click(); await dlg.getByText('No darle ninguna medicina. Avisar a tópico.').waitFor(); await foto('cuidados'); if (await dlg.getByText('pediatra').count()) throw new Error('el docente ve la historia'); await p.keyboard.press('Escape'); await sale()
    await entrar('98100001'); await ir('avisos'); await ve('Mateo recibió Cetirizina 10 mg'); await ve(/Queda poco/)
  },
  async 'salud: golpe en la cabeza, traslado acompañado, informe y cierre con dirección'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const sale = () => p.waitForFunction(() => !document.querySelector('[role=dialog]'))
    await entrar('99300003'); await boton('Registrar atención').click(); await dlg.getByPlaceholder(/Nombre, apellido/).fill('mateo huaman'); await dlg.getByRole('button', { name: /Mateo Huamán/ }).click(); await dlg.getByText('Alergia: Penicilina').waitFor()
    await dlg.getByRole('button', { name: /Motivo/ }).click(); await p.getByRole('option', { name: 'Golpe en la cabeza' }).click(); await campo('to-a', 'Hielo y reposo. Vomitó una vez.'); await dlg.getByRole('radio', { name: /centro de salud/i }).click(); await campo('to-l', 'Patio'); await foto('atencion'); await dlg.getByRole('button', { name: 'Registrar', exact: true }).click(); await ve('Se abrió el registro de emergencia.'); await sale(); await foto('topico-hoy')
    await p.getByRole('radio', { name: /^Accidentes/ }).click(); await boton(/ACC-2027-0004/).click(); await foto('accidente'); await campo('ac-l', 'Contestó su mamá, va al hospital'); await boton('Guardar llamada').click(); await ve('Llamada registrada'); await boton('Registrar traslado').click(); await ve(/Nunca va solo/); await campo('ac-c', 'Rocío Valdivia'); await boton('Registrar traslado').click(); await ve('Traslado registrado')
    await entrar('98100001'); await ve('Mateo va a un centro de salud'); await foto('familia-emergencia')
    await entrar('99300003'); await p.getByRole('radio', { name: /^Accidentes/ }).click(); await boton(/ACC-2027-0004/).click(); await dlg.locator('input[type=file]').setInputFiles({ name: 'informe.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }); await ve('Informe adjuntado'); await dlg.getByText('Lo decide dirección.').waitFor()
    await entrar('99300002'); await boton(/2 accidentes sin cerrar/).click(); await boton(/ACC-2027-0004/).click(); await campo('ac-m', 'Se puso cinta en el escalón del patio'); await dlg.getByRole('button', { name: 'Guardar', exact: true }).click(); await ve('Medida registrada'); await boton('Cerrar el registro').click(); await ve('Accidente cerrado'); await sale(); await boton(/ACC-2027-0004/).click(); await boton('Ver el registro').click(); await dlg.getByText('Registro de accidente ACC-2027-0004').first().waitFor(); await foto('registro-accidente')
    await entrar('98100001'); await ir('ficha', 'salud'); await p.getByRole('radio', { name: /^Salud/ }).click(); await boton('Qué vigilar en casa').click(); await dlg.getByText('Qué vigilar durante las próximas 24 horas').waitFor(); await foto('golpe')
  },
  async 'salud: contagio sin dar nombres, alta médica y vacuna con consentimiento'({ entrar, ir, boton, ve, campo, p, foto, noVe }) {
    const dlg = p.getByRole('dialog'); const sale = () => p.waitForFunction(() => !document.querySelector('[role=dialog]')); const tarde = (n) => p.getByRole('radio', { name: n }).click()
    await entrar('99300003'); await boton('Registrar atención').click(); await dlg.getByPlaceholder(/Nombre, apellido/).fill('valentina huaman'); await dlg.getByRole('button', { name: /Valentina Huamán/ }).click(); await dlg.getByRole('button', { name: /Motivo/ }).click(); await p.getByRole('option', { name: 'Signos de contagio' }).click(); await dlg.getByRole('button', { name: /Posible enfermedad/ }).click(); await p.getByRole('option', { name: 'Varicela' }).click()
    await campo('to-t', '38.2'); await campo('to-a', 'Ampollas en la espalda. Espera en tópico.'); await dlg.getByRole('button', { name: 'Registrar', exact: true }).click(); await ve('Atención registrada'); await sale()
    await entrar('98100001'); await ve('Valentina está en tópico'); await boton('Decir quién va').click(); await dlg.getByRole('radio', { name: /Julio Huamán/ }).click(); await foto('quien-va'); await boton('Voy en camino').click(); await ve(/Portería espera a Julio/)
    await entrar('99300002'); await ir('topico'); await tarde(/^Contagios/); await boton(/Varicela/).click(); await boton('Registrar').first().click(); await ve('Aviso registrado'); await boton('Registrar').first().click(); await ve('Comunicación registrada'); await boton('Enviar').click(); await ve('Familias orientadas'); await foto('contagio'); await p.keyboard.press('Escape'); await sale()
    await entrar('99200002'); await ir('comunicados'); await boton(/varicela/i).first().click(); await foto('orientacion'); if (await dlg.getByText('Valentina').count()) throw new Error('el comunicado dice quién enfermó'); await p.keyboard.press('Escape'); await sale()
    await saltar(p, '2027-05-20'); await entrar('99200002'); await ir('asistencia'); await p.getByRole('listitem').filter({ hasText: 'Huamán Quispe' }).getByText('Justificada').waitFor()
    await entrar('99300003'); await tarde(/^Contagios/); await boton(/Varicela/).click(); await boton('Registrar el alta').click(); await ve(/Adjunta el alta/); await dlg.locator('input[type=file]').setInputFiles({ name: 'alta.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }); await boton('Registrar el alta').click(); await ve('Alta registrada'); await sale()
    await entrar('98100001'); await ir('comunicados'); await boton(/Vacuna contra el VPH/).click(); await p.getByRole('button', { name: 'Autorizo', exact: true }).click(); await ve('autorizaste')
    await saltar(p, '2027-06-03'); await entrar('99300003'); await tarde('Campañas'); await boton(/Vacuna contra el VPH/).click(); await foto('campana'); await boton('Registrar a quienes autorizaron').click(); await ve(/\d+ registrados/); await p.keyboard.press('Escape'); await sale()
    await boton('Nueva campaña').click(); await campo('cm-t', 'Despistaje de anemia'); await campo('cm-q', 'Un pinchazo en el dedo mide la hemoglobina. Molesta un momento.'); await campo('cm-f', '2027-06-17'); await boton('Crear y pedir consentimiento').click(); await ve('Campaña creada'); await tarde('Botiquín'); await foto('botiquin')
    await entrar('98100001'); await ir('avisos'); await ve(/Vacuna contra el VPH: listo/); await noVe('undefined')
  },
  async 'recojo: código del día, otra persona solo por hoy y salida en portería'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const sale = () => p.waitForFunction(() => !document.querySelector('[role=dialog]'))
    await entrar('98100001'); await ir('ficha'); await boton('Hoy viene otra persona').click(); await campo('aut-n', 'lucía ramos paz'); await campo('aut-d', '97000011'); await campo('aut-c', '900000111'); await boton('Autorizar por hoy').click(); await ve('Código de hoy'); await dlg.getByText('Lucía Ramos Paz').waitFor(); await foto('codigo'); const cod = (await dlg.getByText(/^\d{3} \d{3}$/).innerText()).replace(' ', '')
    await entrar('99300004'); await foto('porteria-antes'); await campo('pt-c', cod); await dlg.getByText('Hoy recoge, solo por hoy').waitFor(); await campo('pt-d', '97000011'); await dlg.getByText('Compara la foto de su DNI', { exact: false }).waitFor(); await boton('Entregar').click(); await ve(/Todavía no es la salida/); await p.keyboard.press('Escape'); await sale()
    await boton('Empezar la salida').click(); await ve(/alumnos ya salieron/); await foto('porteria'); await campo('pt-c', '111111'); await ve('Ese código no es de hoy'); await campo('pt-c', cod); await campo('pt-d', '12345678'); await dlg.getByText(/No está en la lista/).waitFor(); await campo('pt-d', '97000011'); await foto('entrega'); await boton('Entregar').click(); await ve('Mateo salió'); await sale()
    await p.getByRole('radio', { name: 'Registro' }).click(); await ve(/Lucía Ramos Paz/)
    await entrar('98100001'); await ir('ficha'); await ve(/Salió a las/); await boton(/Sofía/).or(p.getByRole('radio', { name: /Sofía/ })).first().click(); await p.getByText('Sofía puede salir sin compañía').click(); await ve('Permiso registrado'); await foto('sofia-sola')
    await entrar('99300004'); await p.locator('.rounded-\\[22px\\]').filter({ hasText: 'Sofía Huamán' }).getByRole('button', { name: 'Salió' }).click(); await ve('Su familia recibió el aviso.')
  },
  async 'recojo: retiro aprobado, orden judicial, movilidad vencida y alumno que espera'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const sale = () => p.waitForFunction(() => !document.querySelector('[role=dialog]')); const tarjeta = (n) => p.locator('.rounded-\\[24px\\]').filter({ hasText: n })
    await entrar('98100001'); await ir('ficha'); await boton('Pedir que salga antes').click(); await campo('re-m', 'Cita con el dentista'); await foto('retiro'); await dlg.getByRole('button', { name: 'Enviar', exact: true }).click(); await ve('Pedido enviado'); await sale()
    await boton('Registrar una orden judicial').click(); await campo('aut-n', 'Julio Huamán Torres'); await campo('aut-d', '98100002'); await boton('Enviar a dirección').click(); await ve(/Adjunta la resolución judicial/); await dlg.locator('input[type=file]').setInputFiles({ name: 'resolucion.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }); await foto('orden'); await boton('Enviar a dirección').click(); await ve('Enviado a dirección')
    await entrar('99300002'); await boton(/Restricciones de recojo por validar/).click(); await foto('validar-orden'); await tarjeta('Mateo Huamán').getByRole('button', { name: 'Validar' }).click(); await ve('Restricción vigente')
    await entrar('99300001'); await boton(/Retiros antes de hora por aprobar/).click(); await tarjeta('Mateo Huamán').getByRole('button', { name: 'Aprobar' }).click(); await ve('Retiro aprobado')
    await entrar('99300004'); await ve('Salen antes de hora'); await boton(/Mateo Huamán/).click(); await campo('pt-d', '98100002'); await dlg.getByText(/Detente/).waitFor(); await foto('detente'); await boton('Avisar a dirección').click(); await ve('Dirección y la familia recibieron el aviso'); await sale(); await boton(/Mateo Huamán/).click(); await campo('pt-d', '98100001'); await boton('Entregar').click(); await ve('Mateo salió'); await sale()
    await entrar('99300002'); await ve('Portería necesita ayuda')
    await entrar('99300004'); await boton('Empezar la salida').click(); await p.getByRole('radio', { name: 'Movilidad' }).click(); await boton('Avisar a las familias').click(); await ve('Familias avisadas'); await boton('Registrar salida').click(); await dlg.getByRole('button', { name: 'Registrar salida' }).click(); await ve(/no es del conductor/); await campo('mv-d', '98900071'); await foto('movilidad'); await dlg.getByRole('button', { name: 'Registrar salida' }).click(); await ve(/Salieron \d alumnos/); await sale()
    await p.getByRole('radio', { name: /^Salida/ }).click(); await boton(/Sofía Huamán/).click(); await boton('Registrar llamada').click(); await campo('pt-l', 'No contesta su mamá'); await dlg.getByRole('button', { name: 'Guardar' }).click(); await ve('Llamada registrada'); await dlg.getByRole('button', { name: 'Avisar a dirección' }).click(); await ve('Dirección ya lo sabe')
    await entrar('99300002'); await ve('Alumnos sin recoger'); await foto('direccion-recojo')
    await entrar('98100001'); await ir('avisos'); await ve('Intentaron recoger a Mateo')
  },
  async 'personal: hoy falta un docente; lo ven quien reemplaza, la familia y la alumna'({ entrar, ir, boton, ve, p, foto, noVe }) {
    const dlg = p.getByRole('dialog'); const sale = () => p.waitForFunction(() => !document.querySelector('[role=dialog]')); const fila = (t) => p.locator('#pantalla li').filter({ hasText: t })
    await entrar('99300002'); await boton(/Hoy falta Raúl Benites/).click(); await fila('4.° A · Personal Social').getByRole('button', { name: 'Elegir' }).click(); await foto('candidatos'); await dlg.getByRole('button', { name: /Carlos Mendoza/ }).click(); await ve('Reemplazo asignado'); await sale()
    await boton('Proponer y asignar').click(); await ve('3 reemplazos asignados'); await ve('Todo cubierto'); await foto('cubierto'); await boton('Cubrir todos los días de su licencia').click(); await ve(/reemplazos asignados/); await noVe('sin docente')
    await entrar('99200001'); await ve('Reemplazas a Raúl Benites'); await ir('horario'); await ve(/Reemplazas a Raúl Benites/); await foto('horario-reemplazo'); await ir('mi-trabajo'); await p.getByRole('radio', { name: 'Reemplazos' }).click(); await ve('4.° A · Personal Social')
    await entrar('98100001'); await ir('horario'); await ve('Carlos Mendoza'); await ve('Ese día no está Raúl Benites'); await foto('familia-reemplazo')
  },
  async 'personal: Carlos avisa que está enfermo, entrega el certificado y deja la actividad'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const sale = () => p.waitForFunction(() => !document.querySelector('[role=dialog]')); const ver = (n) => p.getByRole('radio', { name: n }).click()
    await entrar('99200001'); await ir('mi-trabajo'); await ver('Licencias'); await boton('Pedir licencia o permiso').click(); await dlg.getByRole('button', { name: /^Tipo/ }).or(dlg.locator('button[aria-haspopup=listbox]')).first().click(); await foto('tipos'); await p.getByRole('option', { name: 'Motivo personal' }).click(); await boton('Enviar pedido').click(); await ve('Explica el motivo')
    await dlg.locator('button[aria-haspopup=listbox]').first().click(); await p.getByRole('option', { name: 'Descanso médico' }).click(); await campo('lc-m', 'Faringitis'); await foto('aviso-medico'); await boton('Avisar').click(); await ve(/Dirección ya sabe que no vienes/); await sale(); await ve(/Entrega el documento hasta el/)
    await ir('inicio'); await ve('Hoy no tienes clases.'); await ir('mi-trabajo'); await ve('Hoy tienes licencia'); await ver('Reemplazos'); await boton(/4.° A · Matemática|5.° A · Matemática|4.° B · Matemática|2.° B · Matemática/).first().click(); await campo('ac-r', 'Página 48 del libro, ejercicios 1 al 6, en parejas'); await boton('Guardar').click(); await ve('Actividad guardada')
    await entrar('99300002'); await ve('Hoy faltan 2 docentes'); await ir('personal'); await ve('Actividad: Página 48 del libro, ejercicios 1 al 6, en parejas'); await foto('dos-ausentes'); await ver(/^Licencias/); await boton(/Carlos Mendoza.*Descanso médico/).click(); await dlg.getByText('Es un derecho: puedes pedir el documento, pero no negarlo.').waitFor(); await boton('Falta algo').click(); await campo('li-t', 'Falta el certificado médico'); await foto('observar'); await dlg.getByRole('button', { name: 'Enviar', exact: true }).click(); await ve('Respuesta enviada')
    await entrar('99200001'); await ir('mi-trabajo'); await ver('Licencias'); await boton(/Descanso médico/).click(); await dlg.locator('input[type=file]').setInputFiles({ name: 'certificado.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }); await boton('Entregar').click(); await ve('Documento entregado')
    await entrar('99300002'); await ir('personal'); await ver(/^Licencias/); await boton(/Carlos Mendoza.*Descanso médico/).click(); await dlg.getByText(/Lleva 1 de 20 días/).waitFor(); await dlg.getByRole('button', { name: 'Aprobar', exact: true }).click(); await ve('Aprobada')
    await entrar('98100001'); await ir('asistencia'); await ve('11 de 11 días')
  },
  async 'personal: licencia por maternidad, suplente con contrato y nueva tutora'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const sale = () => p.waitForFunction(() => !document.querySelector('[role=dialog]')); const ver = (n) => p.getByRole('radio', { name: n }).click()
    await entrar('99200002'); await ir('mi-trabajo'); await ver('Licencias'); await boton('Pedir licencia o permiso').click(); await dlg.locator('button[aria-haspopup=listbox]').first().click(); await p.getByRole('option', { name: 'Maternidad' }).click(); await campo('lc-d', '2027-06-01'); await campo('lc-h', '2027-09-06'); await boton('Enviar pedido').click(); await ve(/Adjunta el CITT/); await dlg.locator('input[type=file]').setInputFiles({ name: 'citt.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }); await foto('maternidad'); await boton('Enviar pedido').click(); await ve('Pedido enviado')
    await entrar('99300002'); await ir('personal'); await ver(/^Licencias/); await ve('Necesitan suplente'); await boton('Contratar suplente').first().click(); await boton('Llenar con un ejemplo').click(); await campo('su-d', '97000666'); await boton('Consultar impedimentos').click(); await dlg.getByText(/Tiene un impedimento por la Ley 29988/).waitFor(); await foto('impedido')
    await campo('su-d', '97000021'); await boton('Consultar impedimentos').click(); await dlg.getByText('Sin impedimento para trabajar en un colegio.').waitFor(); await dlg.getByRole('button', { name: 'Contratar', exact: true }).click(); await ve(/Confirma que revisaste/); await dlg.getByRole('checkbox').nth(0).click(); await dlg.getByRole('checkbox').nth(1).click(); await dlg.getByRole('button', { name: 'Contratar', exact: true }).click(); await ve('Contrato de suplencia registrado'); await sale(); await boton('Ver contrato').click(); await dlg.getByText('a quien se le reserva el puesto', { exact: false }).waitFor(); await foto('contrato')
    await entrar('98100001'); await ir('avisos'); await ve(/Reemplazo en 5 años Girasoles/); await ir('inicio')
    await saltar(p, '2027-06-08'); await entrar('98100001'); await ir('horario'); await boton(/Valentina/).or(p.getByRole('radio', { name: /Valentina/ })).first().click(); await ve('Karla Vera'); await foto('nueva-tutora')
    await entrar('99200002'); await ir('mi-trabajo'); await ve('Hoy tienes licencia')
  },
  async 'personal: marcación, legajo, asistencia del mes y contratos por vencer'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const sale = () => p.waitForFunction(() => !document.querySelector('[role=dialog]')); const ver = (n) => p.getByRole('radio', { name: n }).click()
    await entrar('99200001'); await boton('Marca tu entrada').click(); await boton('Marcar entrada').click(); await campo('ma-h', '07:41'); await foto('marcar'); await dlg.getByRole('button', { name: 'Marcar', exact: true }).click(); await ve('Tardanza de 11 minutos'); await sale()
    await boton('Falta una marca').click(); await campo('rg-m', 'Salí con mi sección y olvidé marcar'); await dlg.getByRole('button', { name: 'Enviar', exact: true }).click(); await ve('Pedido enviado'); await sale(); await foto('marcacion')
    await ver('Mi legajo'); await p.locator('#pantalla input[type=file]').nth(1).setInputFiles({ name: 'antecedentes-2027.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }); await ve('Documento enviado'); await boton('Constancia de trabajo').click(); await dlg.getByText(/trabaja en esta institución/).waitFor(); await foto('constancia')
    await entrar('99300002'); await ir('personal'); await ver(/^Licencias/); await ve('Marcas por regularizar'); await boton('Aceptar').click(); await ve('Marca regularizada')
    await entrar('99300001'); await boton(/2 documentos del personal por revisar/).click(); await boton(/Mendoza Rojas, Carlos/).click(); await foto('legajo'); await boton('Conforme').click(); await ve('Documento conforme')
    await saltar(p, '2027-06-01'); await entrar('99300001'); await boton(/Asistencia del personal: mayo/).click(); await foto('mes'); const baja = p.waitForEvent('download'); await boton('Descargar').click(); await baja; await boton(/Mendoza Rojas, Carlos/).click(); await dlg.getByText(/Regularizada: salida/).waitFor(); await foto('mes-persona'); await p.keyboard.press('Escape'); await sale(); await boton('Enviar').click(); await ve('Ya no se puede corregir.')
    await saltar(p, '2027-12-01'); await entrar('99300002'); await boton(/Contratos por vencer/).click(); await foto('contratos'); await p.locator('#pantalla button').filter({ hasText: 'Contrato hasta el' }).first().click(); await campo('ct-h', '2028-12-31'); await dlg.getByRole('button', { name: 'Renovar', exact: true }).click(); await ve(/son hasta tres años/); await foto('contrato-vence'); await boton('Pasar a plazo indeterminado').click(); await ve('Contrato a plazo indeterminado')
  },
  async 'personal en el colegio público: la UGEL resuelve la licencia'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const ver = (n) => p.getByRole('radio', { name: n }).click()
    await entrar('99300002'); await ir('configuracion'); await p.getByText('Pública (nacional)').click()
    await entrar('99200001'); await ir('mi-trabajo'); await ver('Licencias'); await boton('Pedir licencia o permiso').click(); await dlg.locator('button[aria-haspopup=listbox]').first().click(); await p.getByRole('option', { name: 'Capacitación' }).click(); await campo('lc-d', '2027-05-26'); await campo('lc-h', '2027-05-27'); await campo('lc-m', 'Curso del Minedu'); await foto('publico-licencia'); await boton('Enviar pedido').click(); await ve('Pedido enviado')
    await entrar('99300002'); await ir('personal'); await ver(/^Licencias/); await boton(/Carlos Mendoza.*Capacitación/).click(); await boton('Enviar a la UGEL').click(); await ve('Enviada a la UGEL')
    await saltar(p, '2027-05-20'); await saltar(p, '2027-05-24'); await entrar('99200001'); await ir('mi-trabajo'); await ver('Licencias'); await boton(/Capacitación.*Aprobada/).click(); await dlg.getByText(/^RD-2027-/).waitFor(); await foto('resolucion')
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
    await boton('Generar horario').click(); await ve('Armando el horario'); await foto('horario-generando'); await p.getByText('Horario válido, sin cruces').waitFor({ timeout: 25000 }); await foto('horario-resultado')
    // Mueve un bloque que choca: se fija ahí y se reacomoda el resto
    await p.getByRole('button', { name: /^Mar .*Matemática|^Mié .*Matemática|^Jue .*Matemática/ }).first().click(); await ve('Mover a'); await foto('horario-mover'); await p.getByRole('dialog').getByRole('button', { name: /se reacomoda el resto/ }).first().click()
    await p.getByText('Bloque movido y fijado').first().waitFor({ timeout: 25000 }); await ve('Horario válido, sin cruces'); await foto('horario-movido')
    await boton('Publicar').click(); await ve('Empieza a regir el'); await foto('horario-publicar'); await p.getByRole('dialog').getByRole('button', { name: 'Publicar' }).click(); await ve('Horario publicado desde el lun 24 may'); await ve('Cambio publicado.')
    await entrar('99200001'); await ve('Hoy tienes'); await ir('avisos'); await ve(/Tu horario cambia desde el lun 24 may/); await ir('horario'); await ve('El horario cambia el lun 24 may'); await boton('Ver el nuevo').click(); await ve('No tienes clases este día'); await p.getByRole('radio', { name: 'Semana completa' }).click(); await foto('horario-docente-nuevo')
    await entrar('98100001'); await ir('avisos'); await ve(/Nuevo horario desde el lun 24 may/); await ir('horario'); await boton('Ver el nuevo').click(); await p.getByRole('radio', { name: 'Semana completa' }).click(); await foto('horario-familia'); await boton('Copiar o imprimir').click(); await ve('Horario semanal'); await foto('horario-imprimir')
    await saltar(p, '2027-05-24'); await entrar('99200001'); await ve(/Hoy solo tienes tutoría|Hoy no tienes clases/); await entrar('98100001'); await ir('horario'); await noVe('Ver el nuevo')
  },
  async 'plan 2028: secciones, docentes, horario, costos e información; la familia y la admisión lo ven'({ entrar, ir, boton, ve, campo, p, foto, noVe }) {
    const D = (t) => p.getByRole('dialog').getByRole('button', { name: t })
    await saltar(p, '2027-10-18'); await entrar('99300002'); await ve('Costos 2028 por informar'); await ir('plan'); await ve('0 de 5 pasos'); await foto('plan-resumen')
    // 1. Secciones: el cuello de botella de la Sede Norte
    await boton(/Secciones y vacantes/).click(); await ve('Secciones 2028'); await foto('plan-secciones'); await p.getByRole('button', { name: 'Sede', exact: false }).first().click(); await p.getByRole('option', { name: 'Sede Norte' }).click()
    await ve('Faltan 23 lugares para quienes ya estudian aquí'); if (await boton('Confirmar secciones').isEnabled()) throw new Error('no debía dejar confirmar'); await boton('Agregar una sección a 1.° de secundaria').click(); await p.getByText(/Faltan 23 lugares/).first().waitFor({ state: 'detached' }); await foto('plan-secciones-norte')
    await p.getByRole('button', { name: /^3.° de primaria/ }).click(); await ve('Alumnos por aula'); await foto('plan-grado'); await boton('Listo').click(); await boton('Confirmar secciones').click(); await ve('3 de 5 pasos')
    // 2. Alumnos
    await boton(/Alumnos por sección/).click(); await p.getByRole('radio', { name: 'Mezclar y equilibrar' }).click(); await ve('Grupos mezclados'); await foto('plan-alumnos'); await p.getByRole('button', { name: /Sección 2028/ }).click(); await p.getByRole('option', { name: /1.° A · Secundaria/ }).click(); await foto('plan-alumnos-s1'); await p.locator('#pantalla').getByRole('listitem').first().getByRole('button').click(); await ve('Cambiar de sección'); await D(/Pasa a/).first().click(); await ve(/ pasa a |ya tiene/)
    // 3. Docentes: Carlos no sigue y se contrata a alguien
    await ir('inicio'); await ir('plan'); await boton(/^3?\s*Docentes|Docentes/).click(); await ve('Docentes 2028'); await p.getByRole('button', { name: 'Sede', exact: false }).first().click(); await p.getByRole('option', { name: 'Sede Central' }).click(); await p.getByRole('switch', { name: 'Carlos Mendoza sigue en 2028' }).click({ force: true }); await ve('Por contratar'); await foto('plan-docentes')
    await boton('Contratar').click(); await campo('ct-n', 'elena'); await campo('ct-a', 'quiroz paz'); await campo('ct-d', '97000001'); await campo('ct-c', '912345678'); await campo('ct-m', 'elena@correo.example'); await D('Contratar').click(); await ve(/título y sus antecedentes/); await p.getByRole('dialog').getByText('Título y antecedentes revisados').click(); await foto('plan-contratar'); await D('Contratar').click(); await ve('Docente contratado'); await ve('Elena Quiroz Paz')
    // 4. Horario de las tres sedes
    for (const s of ['Sede Central', 'Sede Norte', 'Sede Sur']) { await ir('inicio'); await ir('plan'); await boton(/Falta armarlo|Falta en/).click(); await ve('Horario 2028'); if (s === 'Sede Central') await foto('plan-horario'); await p.locator('div.shadow-sm').filter({ hasText: s }).getByRole('button', { name: 'Armar horario' }).click(); await boton('Generar horario').click(); await p.getByText('Horario válido, sin cruces').waitFor({ timeout: 25000 }); if (s === 'Sede Norte') await foto('plan-horario-norte'); await boton('Guardar en el plan').click(); await ve('Horario 2028 guardado') }
    // 5. Costos e información
    await ir('inicio'); await ir('plan'); await ve('4 de 5 pasos'); await boton(/Costos e información/).click(); await campo('c-p-primaria', '510'); await campo('c-m-primaria', '520'); await ve('Máximo, una pensión'); if (await boton('Informar costos').isEnabled()) throw new Error('no debía dejar informar'); await campo('c-m-primaria', '510'); await foto('plan-costos'); await boton('Informar costos').click(); await D('Informar').click(); await ve('Costos informados')
    await ve('Adjunta el reglamento 2028'); await p.getByLabel('Reglamento interno 2028').setInputFiles({ name: 'reglamento-2028.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }); await boton('Ver el documento').click(); await ve('Información del año 2028'); await foto('plan-documento'); await p.getByRole('dialog').getByRole('button', { name: /Close|Cerrar/ }).first().click(); await boton('Entregar a las familias').click(); await ve('Información entregada'); await foto('plan-entregado')
    // La familia confirma con costos, sección y horario
    await entrar('98100001'); await ir('avisos'); await ve('Costos 2028'); await ve('Información del año 2028'); await ir('matricula'); await boton('Continuar').click().catch(() => {}); await foto('familia-ratifica'); await noVe('Preparar un cambio')
    await ir('horario'); await p.getByRole('radio', { name: '2028' }).click(); await ve(/estará en 5.°/); await p.getByRole('radio', { name: 'Semana completa' }).click(); await foto('familia-horario-2028')
  },
  async 'plan 2028: la matrícula no se cobra antes de abrir y luego usa los costos nuevos'({ entrar, ir, boton, ve, p, foto }) {
    const { datosIniciales } = await import('../src/dominio/inicio.ts'); const Q = await import('../src/dominio/plan.ts'); const A = await import('../src/dominio/acciones.ts'); const H = await import('../src/dominio/horario.ts')
    await entrar('99300001'); await ir('admision'); await boton(/Abrir postulación de Amaru/).click(); await boton('Conforme').click(); await boton('Conforme').click(); await boton('Admitir sin cita').click(); await ve(/30 días después de que el colegio entregue/); if (await boton('Registrar pago en caja').isEnabled()) throw new Error('no debía cobrar'); await foto('espera-matricula')
    let d = { ...datosIniciales(), hoy: '2027-11-08' }; d = Q.confirmarSecciones(Q.medirGrado(d, 'norte', 'S1', { n: 2 })); for (const s of d.config.sedes) { d = Q.prepararHorario2028(d, s.id); const k = Q.clave2028(s.id); d = Q.guardarHorario2028(A.editarBorrador(d, k, { celdas: H.generar(Q.problema2028(d, s.id, d.borradores[k]), 400000) }), s.id, '99300002') }
    const costos = structuredClone(d.plan.costos); costos.pension.primaria = 510; costos.matricula.primaria = 500; d = Q.informarTodo(Q.editarPlan(Q.informarCostos(d, costos), { reglamento: 'r.pdf' })); const c = 'ADM-2028-0003'; for (const x of d.postulaciones.find((y) => y.codigo === c).docs) d = A.documento(d, c, x.id, 'validado', 'Nelly'); d = A.admitir(d, c, 'Nelly')
    await p.evaluate((x) => localStorage.setItem('colegio-prueba-datos', x), JSON.stringify(A.irADia(d, '2028-01-10'))); await entrar('99300001'); await ir('admision'); await p.getByRole('radio', { name: /En espera/ }).click(); await boton(/Abrir postulación de Amaru/).click(); await boton('Registrar pago en caja').click(); await ve(/1,500.00 \+ matrícula S\/ 500.00/); await boton('Abrir con S/ 200.00').click(); await p.getByRole('dialog').getByRole('button', { name: /^Registrar/ }).click(); await boton('Registrar matrícula').click(); await foto('matricula-2028'); await p.getByRole('button', { name: 'Matricular', exact: true }).click(); await ve(/MAT-2028-1700/)
  },
  async 'horario: reasignar una sección y detectar lo imposible'({ entrar, ir, boton, ve, p, foto }) {
    await entrar('99300002'); await ir('horarios'); await boton('Preparar un cambio').click(); await boton(/^22h Carlos Mendoza/).click()
    const fila = p.getByRole('dialog').getByRole('listitem').filter({ hasText: '4.° B' }); await fila.getByRole('button', { name: 'Cambiar' }).click(); await p.getByRole('dialog').getByRole('button', { name: /Pasa a/ }).click(); await p.getByRole('option').first().click(); await ve('Sección reasignada'); await boton('Listo').click()
    await ve(/tiene 27 horas: el máximo es 26/); await foto('horario-imposible'); if (await boton('Generar horario').isEnabled()) throw new Error('no debía dejar generar')
    await p.getByRole('tab', { name: 'Reglas' }).click(); await boton('Más: Máximo de horas por docente').click(); await p.getByText(/tiene 27 horas/).waitFor({ state: 'detached' }); await boton('Generar horario').click(); await p.getByText('Horario válido, sin cruces').waitFor({ timeout: 25000 })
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
  async 'pagos: factura, depósito con voucher y confirmación con el extracto'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog')
    await entrar('98100001'); await ir('pagos'); await boton('Pagar ahora').click(); await p.getByRole('radio', { name: 'Factura', exact: true }).click(); await campo('pg-ruc', '20000000002'); await ve(/último dígito no coincide/); await campo('pg-ruc', '20000000001'); await campo('pg-razon', 'Empresa de Prueba S.A.C.'); await foto('factura-hoja')
    await dlg.getByRole('button', { name: /^Pagar/ }).click(); await ve('Factura F001-000121'); await boton('Ver boleta de Pensión de mayo').click(); await ve('CUATROCIENTOS OCHENTA CON 00/100 SOLES'); await foto('factura')
    await p.keyboard.press('Escape'); await boton('Ya deposité').click(); await dlg.getByRole('button', { name: /Banco/ }).click(); await p.getByRole('option', { name: 'BBVA' }).click(); await campo('dp-op', '77001122'); await boton('Enviar').click(); await ve('Adjunta la foto del voucher')
    await dlg.locator('input[type=file]').setInputFiles({ name: 'voucher.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') }); await foto('deposito'); await boton('Enviar').click(); await ve('Depósito en revisión'); await ve('Secretaría está revisando tu depósito.')
    await entrar('99300001'); await ve('Depósitos por confirmar'); await ir('cobranza'); await p.getByRole('radio', { name: /Depósitos \(3\)/ }).click(); await ve('Llega al día siguiente')
    await saltar(p, '2027-05-18'); await entrar('99300001'); await ve('Falta cerrar la caja del lun 17 may'); await ir('cobranza'); await p.getByRole('radio', { name: /Depósitos/ }).click()
    const mio = p.locator('div.shadow-sm').filter({ hasText: 'Mateo Huamán' }); await mio.getByRole('button', { name: 'Confirmar' }).click(); await ve('Depósito confirmado')
    await p.locator('div.shadow-sm').filter({ hasText: 'No figura' }).getByRole('button', { name: 'Observar' }).click(); await campo('dp-r', 'El número de operación no figura en el banco'); await boton('Enviar a la familia').click(); await ve('Observación enviada')
    await entrar('98100001'); await ir('pagos'); await boton('Ver boleta de Pensión de junio').click(); await ve(/Depósito BBVA · op\. 77001122/)
  },
  async 'caja: cobrar, anular, devolver y cerrar con una diferencia'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const esperado = (t) => p.locator('#pantalla').getByText(t, { exact: true }).first().waitFor()
    await entrar('99300001'); await ir('cobranza'); await esperado('S/ 620.00'); await p.getByPlaceholder(/Nombre, apellido/).fill('mateo huaman'); await p.getByRole('button', { name: /Mateo Huamán/ }).click()
    await boton('Cobrar S/ 480.00').click(); await dlg.getByRole('button', { name: /^Registrar/ }).click(); await ve('Boleta B001-009001'); await ve(/Emisión simulada/); await foto('boleta'); await p.keyboard.press('Escape')
    await boton('Ver boleta de Pensión de mayo').click(); await dlg.getByRole('button', { name: /Motivo/ }).click(); await p.getByRole('option', { name: 'Se cobró a otro alumno' }).click(); await foto('anular'); await boton('Anular cobro').click(); await ve('Nota de crédito BC01-000032')
    await boton('Volver').click(); await ir('cobranza'); await esperado('S/ 620.00'); await ve(/Anulación: pensión de mayo/)
    await boton('En efectivo').click(); await ve('Salió de la caja de hoy.'); await esperado('S/ 100.00')
    await boton('Cerrar caja').click(); await campo('cj-c', '95.50'); await ve('S/ 4.50'); await dlg.getByRole('button', { name: 'Cerrar', exact: true }).click(); await ve(/Faltan S\/ 4\.50/); await campo('cj-m', 'Vuelto mal contado'); await foto('arqueo'); await dlg.getByRole('button', { name: 'Cerrar', exact: true }).click(); await ve('La caja está cerrada')
    await p.getByPlaceholder(/Nombre, apellido/).fill('mateo huaman'); await p.getByRole('button', { name: /Mateo Huamán/ }).click(); await boton('Cobrar S/ 480.00').click(); await dlg.getByText('La caja está cerrada').waitFor(); await boton('Abrir con S/ 200.00').click(); await dlg.getByRole('button', { name: /^Registrar/ }).click(); await ve('Boleta B001-009002')
    await entrar('99300002'); await ir('avisos'); await ve(/Caja con faltante de S\/ 4\.50/)
  },
  async 'acuerdo de pago: la familia lo pide, dirección aprueba y puede reservar 2028'({ entrar, ir, boton, ve, campo, p, foto }) {
    await saltar(p, '2027-08-02'); await entrar('98100001'); await ir('pagos'); await ve('Tienes 3 pagos vencidos'); await boton(/Pedir un acuerdo de pago/).click(); await p.getByRole('dialog').getByRole('radio', { name: '4', exact: true }).click(); await boton('Enviar a dirección').click(); await ve('Cuéntanos por qué lo necesitas'); await campo('ac-m', 'Me redujeron las horas de trabajo'); await foto('acuerdo-pedir'); await boton('Enviar a dirección').click(); await ve('ACU-2027-0004. Dirección te responderá.')
    await entrar('99300002'); await ve('Becas y acuerdos por responder'); await ir('cobranza'); await p.getByRole('radio', { name: /Solicitudes/ }).click(); await p.locator('div.shadow-sm').filter({ hasText: 'Mateo Huamán' }).getByRole('button', { name: 'Aprobar', exact: true }).click(); await ve('Acuerdo aprobado')
    await entrar('98100001'); await ir('pagos'); await ve('Al día'); await ve('Acuerdo, cuota 1 de 4'); await boton(/Acuerdo de pago/).click(); await ve('ACU-2027-0004'); await foto('acuerdo-doc'); await p.keyboard.press('Escape'); await boton('Pagar ahora').click(); await p.getByRole('dialog').getByRole('button', { name: /^Pagar/ }).click(); await ve('Pago realizado')
    // Mateo ya puede reservar 2028; sus hermanas todavía deben
    await ir('matricula'); await boton('Continuar').click(); await ve(/Valentina y Sofía tienen pensiones vencidas/); await boton('Ir a Pagos').click(); await ve('Tienes 3 pagos vencidos')
  },
  async 'beca por orfandad: dirección pide un documento, aprueba y se devuelve lo pagado'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const archivo = (n) => ({ name: n, mimeType: 'application/pdf', buffer: Buffer.from('x') })
    await entrar('98100001'); await ir('pagos'); await boton(/Pedir una beca/).click(); await campo('bc-f', '2027-04-10'); await campo('bc-m', 'Falleció el papá, que pagaba los estudios'); await dlg.locator('input[type=file]').setInputFiles(archivo('acta.pdf')); await boton('Enviar solicitud').click(); await ve('Falta la declaración jurada'); await dlg.getByText('Declaración jurada').click(); await foto('beca-pedir'); await boton('Enviar solicitud').click(); await ve(/BEC-2027-0005/)
    await entrar('99300002'); await ir('cobranza'); await p.getByRole('radio', { name: /Solicitudes/ }).click(); await boton(/Mateo Huamán/).click(); await foto('beca-revisar'); await boton('Pedir documento').click(); await campo('so-r', 'El acta no se lee: envía una copia clara'); await boton('Enviar a la familia').click(); await ve('Pedido enviado')
    await entrar('98100001'); await ir('pagos'); await ve('El acta no se lee: envía una copia clara'); await p.locator('#pantalla input[type=file]').setInputFiles(archivo('acta-clara.pdf')); await ve('Documento enviado')
    await entrar('99300002'); await ir('cobranza'); await p.getByRole('radio', { name: /Solicitudes/ }).click(); await boton(/Mateo Huamán/).click(); await dlg.getByRole('button', { name: 'Aprobar', exact: true }).click(); await ve(/Resolución directoral RD-2027-042/); await foto('beca-resolucion')
    await entrar('98100001'); await ir('pagos'); await ve('La beca cubre todo el año.'); await ve('Te devolveremos S/ 480.00'); await foto('beca-familia')
    await entrar('99300001'); await ir('cobranza'); await p.locator('div.shadow-sm').filter({ hasText: 'Mateo Huamán' }).getByRole('button', { name: 'Por transferencia' }).click(); await ve('Devolución pagada'); await entrar('98100001'); await ir('pagos'); await ve('Te devolvimos S/ 480.00')
  },
  async 'seguimiento de la deuda, certificado retenido y traslado con liquidación'({ entrar, ir, boton, ve, campo, p, foto }) {
    const tarjeta = p.locator('.rounded-\\[22px\\]').filter({ hasText: 'Mateo' })
    await saltar(p, '2027-07-19'); await entrar('98100001'); await ir('tramites'); await boton(/Certificado de estudios/).click(); await ve(/se emite cuando pagues/); await campo('tr-m', 'Postulación a otro colegio'); await boton('Solicitar').click(); await ve(/TR-2027-0415/)
    await entrar('99300001'); await ir('tramites'); await ve(/se puede retener este certificado/); await tarjeta.getByRole('button', { name: 'Emitir' }).click(); await ve(/retiene el certificado de los periodos no pagados/)
    await ir('alumnos'); await p.getByPlaceholder(/Nombre, apellido/).fill('mateo huaman'); await boton(/Huamán Quispe, Mateo/).click(); await p.getByRole('tab', { name: 'Matrícula' }).click(); await boton('Ver cuenta y pagos').click(); await ve('Vencido hace 49 días'); await boton('Enviar carta').click(); await boton('Ver carta').click(); await ve(/no dependen de este pago/); await foto('carta'); await p.keyboard.press('Escape')
    await boton('Enviar carta').click(); await p.getByRole('dialog').getByRole('button', { name: 'Enviar', exact: true }).click(); await ve('Carta enviada'); await boton('Anotar llamada').click(); await campo('ge-t', 'Pagará el viernes 23'); await boton('Guardar').click(); await ve('Pagará el viernes 23'); await foto('cuenta')
    await entrar('98100001'); await ir('tramites'); await boton(/Traslado a otro colegio/).click(); await ve('Liquidación si sale hoy'); await campo('tr-m', 'I.E. Los Cedros'); await foto('traslado'); await boton('Solicitar').click(); await ve(/TR-2027-0416/)
    await entrar('99300001'); await ir('tramites'); await tarjeta.getByRole('button', { name: 'Registrar salida' }).click(); await ve('Queda por pagar'); await foto('liquidacion'); await p.getByRole('dialog').getByRole('button', { name: 'Registrar salida' }).click(); await ve('Traslado registrado')
    await entrar('98100001'); await ir('pagos'); await ve('Liquidación por traslado'); await boton(/Liquidación por traslado/).click(); await ve(/No impide el traslado/); await foto('liquidacion-familia')
  },
  async 'apertura 2028 paso a paso: recuperación, informes, matrícula, carpeta, local y nómina'({ entrar, ir, boton, ve, campo, p, foto, noVe }) {
    // 2027 cerrado y el plan 2028 listo; lo demás se hace aquí
    const d = structuredClone(await en2028()).previo
    await poner(p, { ...d, hoy: '2028-02-18', recuperacion: {}, informes: {}, ratificaciones: {}, apertura: { carpeta: {}, local: {} }, pagos: Object.fromEntries(Object.entries(d.pagos).filter(([k]) => !k.endsWith('|m28'))) })
    await entrar('99300002'); await boton(/Apertura 2028/).click(); await ve('1 de 5 pasos'); await foto('ap-pasos'); if (await boton('Abrir el año 2028').isEnabled()) throw new Error('no debía dejar abrir')
    await boton(/^Registrar los \d+ que faltan/).click(); await ve(/resultados registrados/); await ve(/Falta la información de/); await boton('Recordar a los docentes').click(); await ve(/Aviso enviado a/)
    await entrar('99200001'); await boton(/^Informe para 2028/).click(); await foto('informe'); await p.locator('#pantalla button').filter({ hasText: 'Huamán Quispe, Mateo' }).click(); await campo('inf-t', 'Corto'); await foto('informe-alumno'); await boton('Listo').click(); await boton('Entregar a dirección').click(); await ve('Escribe una recomendación para Mateo Huamán')
    await p.locator('#pantalla button').filter({ hasText: 'Huamán Quispe, Mateo' }).click(); await campo('inf-t', 'Le motiva explicar sus soluciones a sus compañeros.'); await boton('Listo').click(); await boton('Entregar a dirección').click(); await ve(/^Entregado el/)
    await entrar('99200002'); await boton(/^Informe para 2028/).click(); await boton('Entregar a dirección').click(); await ve(/^Entregado el/); await entrar('99300002'); await ir('apertura'); await ve('2 de 5 pasos')
    await boton(/Matrícula/).click(); await ve('Familias de la prueba por resolver'); await foto('ap-matricula'); await boton('Cerrar la matrícula').click(); await ve(/tienen hasta el jue 24 feb/)
    await entrar('98100001'); await ir('matricula'); await boton('Continuar').click(); await boton('Continuar').click(); await p.getByText(/^(Confirmo|Acepto|Leí)/).first().click(); await boton(/^Confirmar/).click(); await ve('Decisión registrada')
    for (const n of ['Mateo', 'Valentina', 'Sofía']) { await ir('pagos'); await p.getByRole('button', { name: new RegExp(n) }).or(p.getByRole('radio', { name: new RegExp(n) })).first().click(); await ve(/Matrícula 2028/); await boton('Pagar ahora').click(); await p.getByRole('dialog').getByRole('button', { name: /^(Pagar|Ya pagué|Simular)/ }).last().click(); await p.getByRole('dialog').getByText(/Pago recibido|Listo|Pagado/).first().waitFor().catch(() => {}); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('[role=dialog]')) }
    await saltar(p, '2028-03-01'); await entrar('99300002'); await ir('apertura'); await boton(/Matrícula/).click(); await noVe('Familias de la prueba por resolver'); await boton('Cerrar la matrícula').click(); await ve('3 de 5 pasos')
    await boton(/Carpeta para las familias/).click(); await boton('Enviar a las familias').click(); await ve(/Falta adjuntar/); await foto('ap-carpeta')
    for (const n of ['guia.pdf', 'cartillas.pdf', 'formatos.pdf']) { await p.locator('#pantalla input[type=file]').nth(['guia.pdf', 'cartillas.pdf', 'formatos.pdf'].indexOf(n)).setInputFiles({ name: n, mimeType: 'application/pdf', buffer: Buffer.from('x') }); await ve(n) }
    await p.getByRole('button', { name: 'Ver', exact: true }).first().click(); await p.getByRole('dialog').getByText('Fechas provisionales', { exact: false }).waitFor(); await foto('ap-calendario'); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('[role=dialog]'))
    await boton('Enviar a las familias').click(); await ve('4 de 5 pasos')
    await boton(/Preparar el local/).click(); for (const c of await p.getByRole('checkbox').all()) await c.click(); await foto('ap-local'); await boton('Volver').click(); await ve('5 de 5 pasos'); await foto('ap-listo')
    await boton('Abrir el año 2028').click(); await foto('ap-confirmar'); await p.getByRole('dialog').getByRole('button', { name: 'Abrir', exact: true }).click(); await ve('Año 2028 abierto', { exact: false }); await foto('ap-abierto')
    await boton(/^Aprobar \d+ nóminas/).click(); await ve('Todas aprobadas'); await entrar('99300001'); await boton(/Inicio de clases/).click(); await ve('Todas aprobadas')
    await entrar('98100001'); await ve(/empieza el lun 13 mar/); await ve('Carpeta 2028')
  },
  async 'salto al primer día de clases 2028 desde el panel, y lo que ve cada perfil'({ entrar, ir, boton, ve, p, foto, noVe }) {
    const dlg = p.getByRole('dialog'); const cerrar = async () => { await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('[role=dialog]')) }
    await entrar('99300002'); await boton('Abrir menú').click(); await boton('Opciones de la prueba').click(); await dlg.getByRole('button', { name: /Primer día de clases 2028/ }).click(); await dlg.getByText(/Armando el horario|Cerrando el año|Definiendo/).first().waitFor(); await foto('salto')
    await p.getByText('Hoy es el primer día de clases de 2028').first().waitFor({ timeout: 40000 }); await p.waitForFunction(() => !document.querySelector('[role=dialog]')); await p.locator('#pantalla').getByText('Lunes 13 de marzo').waitFor(); await noVe('Planificación 2028')
    // Docente: conoce a su aula, toma asistencia y registra el diagnóstico
    await entrar('99200001'); await boton(/Mi aula 2028/).click(); await ve(/con algo que atender/); await p.locator('#pantalla button').filter({ hasText: /Promedio/ }).first().click(); await dlg.getByText('Información para el docente de 2028').waitFor(); await dlg.getByText('Asistencia y conducta').waitFor(); await foto('trayectoria'); await cerrar(); await boton('Ya revisé a mis alumnos').click(); await ve(/Revisaste la información/)
    await p.getByRole('radio', { name: 'Diagnóstico' }).click(); await foto('diagnostico'); await boton(/4.° A · Matemática/).click(); await p.getByRole('radiogroup', { name: /^Diagnóstico de/ }).first().waitFor(); const g = await p.getByRole('radiogroup', { name: /^Diagnóstico de/ }).all(); for (const [i, x] of g.entries()) await x.getByRole('radio').nth(i % 3).click(); await foto('diagnostico-aula'); await boton('Guardar').click(); await ve('Diagnóstico guardado')
    await ir('asistencia'); await boton('El resto, presente').click(); await boton('Guardar asistencia').click(); await ve(/Asistencia guardada|guardada/)
    // Familia: carpeta, notas y cuenta de 2027
    await entrar('98100001'); await ve('Hoy asistió'); await boton(/Carpeta 2028/).click(); await foto('carpeta'); await boton('La recibí').click(); await ve('Gracias por confirmar')
    await ir('notas'); await ve('Aún no hay notas publicadas.'); await p.getByRole('radio', { name: '2027', exact: true }).click(); await ve('Pasa a 5.° de primaria'); await foto('notas-2027'); await noVe('Ya la revisé'); await boton('Ver libreta').click(); await dlg.getByText(/4.° de primaria A/).first().waitFor(); await foto('libreta-2027'); await cerrar()
    await ir('pagos'); await ve('Pensión de marzo'); await boton(/Estado de cuenta 2027/).click(); await dlg.getByText('Matrícula 2028').first().waitFor(); await foto('cuenta-2027'); await cerrar(); await ir('horario'); await p.locator('#pantalla').getByText(/Raúl|Lucía/).first().waitFor(); await foto('horario-2028')
    // Dirección y secretaría
    await entrar('99300002'); await ir('apertura'); await ve('1 familia confirmó', { exact: false }); await ve('1 de 64 tutores conocen a su grupo'); await ve(/29 de 1,4/); await ir('alumnos'); await p.getByPlaceholder(/Nombre, apellido/).fill('99400001'); await boton(/Huamán Quispe, Mateo/).click(); await boton('Cómo le fue en 2027').click(); await dlg.getByText('4.° de primaria A, con Carlos Mendoza').waitFor()
    await entrar('99300001'); await ir('alumnos'); await p.getByPlaceholder(/Nombre, apellido/).fill('99400003'); await boton(/Sofía/).click(); await p.getByRole('tab', { name: 'Matrícula' }).click(); await boton('Certificado').click(); await dlg.getByText(/cursó/).waitFor(); await foto('certificado-2027')
    await entrar('99400003'); await ve(/3.° de secundaria|Hola, Sofía/); await ir('carne'); await ve('Carné de estudiante 2028')
  },
  async 'quien no continúa en 2028 conserva sus documentos de 2027'({ entrar, ir, boton, ve, p, foto, noVe }) {
    const { cerrarMatricula, abrirAnio } = await import('../src/dominio/apertura.ts')
    const d = structuredClone(await en2028()).previo
    const r = { ...d.ratificaciones }; for (const k of ['99400001', '99400002', '99400003']) r[k] = { ...r[k], continua: false }
    await poner(p, { ...abrirAnio(cerrarMatricula({ ...d, ratificaciones: r, apertura: { ...d.apertura, matricula: undefined } }), 'Patricia Salazar'), hoy: '2028-03-13' })
    await entrar('98100001'); await ve('Estudiaron aquí en 2027'); await foto('sin-hijos'); await boton('Certificado').click(); await p.getByRole('dialog').getByText(/calificaciones finales/).waitFor(); await foto('certificado'); await noVe('Carpeta 2028')
    await p.goto(URL + '#ingreso'); await p.evaluate(() => sessionStorage.clear()); await p.reload(); await p.locator('#usuario input, input#usuario').first().fill('99400003'); await p.locator('#codigo-acceso input, input#codigo-acceso').first().fill(CLAVE); await p.getByRole('button', { name: 'Ingresar', exact: true }).click(); await noVe('Carné digital')
  },
  async 'tareas: tope por día, devolver, corregir, revisar en grupo y orientar la nota'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const cerrar = async () => { for (let n = 0; n < 6 && await dlg.count(); n++) { await p.keyboard.press('Escape'); await p.waitForTimeout(350) } }
    await entrar('99200001'); await ir('tareas'); await boton('Nueva').click(); await foto('tarea-nueva'); await campo('nt-tit', 'Fracciones en la cocina'); await campo('nt-det', 'Mide los ingredientes de una receta y escribe las fracciones.'); await campo('nt-cri', 'Usa fracciones homogéneas\nExplica sus pasos'); await boton('Publicar tarea').click(); await ve('Tarea publicada')
    await boton(/Fracciones en la cocina/).click(); await dlg.getByText('Pendiente').first().waitFor(); await foto('tarea-detalle'); await boton('Más plazo').click(); await foto('tarea-plazo'); await cerrar()
    // La familia entrega y el docente la devuelve
    await entrar('98100001'); await ir('tareas'); await boton(/Fracciones homogéneas/).click(); await dlg.getByText('Qué se valora').waitFor(); await campo('t-com', 'Aquí está'); await boton('Entregar').click(); await ve('Tarea entregada'); await p.getByRole('radio', { name: 'Agenda' }).click(); await ve('Materiales para el mural'); await foto('agenda')
    await entrar('99200001'); await ir('tareas'); await p.getByRole('radio', { name: /Por revisar/ }).click(); await boton(/4.° A · Matemática.*Fracciones homogéneas/).click(); await dlg.getByRole('button', { name: /Huamán Quispe, Mateo/ }).click(); await boton('Devolver').click(); await ve('Escribe qué debe corregir'); await campo('cal-retro', 'Falta el dibujo del ejercicio 12.'); await foto('tarea-revisar'); await boton('Devolver').click(); await ve('Devuelta para corregir'); await cerrar()
    await entrar('98100001'); await ir('tareas'); await boton(/Fracciones homogéneas/).click(); await dlg.getByText('Falta el dibujo del ejercicio 12.').waitFor(); await foto('tarea-devuelta'); await dlg.locator('input[type=file]').setInputFiles({ name: 'dibujo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') }); await boton('Entregar corregida').click(); await ve('Tarea entregada')
    // Revisa a Mateo, luego al resto en grupo, y usa las tareas para sugerir la nota
    await entrar('99200001'); await ir('tareas'); await boton(/4.° A · Matemática.*Fracciones homogéneas/).click(); await dlg.getByRole('button', { name: /Huamán Quispe, Mateo/ }).click(); await dlg.getByText('2.ª versión').waitFor(); await campo('cal-nota', '18'); await campo('cal-retro', 'Ahora sí se entiende muy bien.'); await boton('Enviar revisión').click(); await ve('Revisión enviada'); await cerrar()
    await boton(/4.° A · Matemática.*Fracciones homogéneas/).click(); await boton('Revisar en grupo').click(); await dlg.getByRole('button', { name: 'Todas' }).click(); await campo('cal-nota', '15'); await foto('tarea-grupo'); await dlg.getByRole('button', { name: /^Enviar a \d+/ }).click(); await ve(/\d+ revisadas/); await cerrar()
    await ir('registro'); await ve(/Orientan la nota/); await boton('Sugerir notas').click(); const m = p.getByLabel('Nota de Mateo Huamán'); if (await m.inputValue() !== '18') throw new Error(`sugirió ${await m.inputValue()}`); await foto('notas-sugeridas')
    await ir('tareas'); await p.getByRole('radio', { name: /Tutoría/ }).click(); await ve(/Agenda de 4/); await foto('tutoria')
    await entrar('98100001'); await ir('tareas'); await boton(/Sofía/).or(p.getByRole('radio', { name: /Sofía/ })).first().click(); await boton(/Ecuaciones lineales/).click(); await dlg.getByText('Sofía la entrega desde su cuenta', { exact: false }).waitFor(); await foto('tarea-secundaria')
    await entrar('99200002'); await ir('tareas'); await boton('Nueva').click(); await dlg.getByText('En inicial no hay tareas para la casa.', { exact: false }).waitFor(); await foto('inicial'); await campo('nt-tit', 'Cocinamos juntos'); await campo('nt-det', 'Preparen algo sencillo y cuenten los ingredientes.'); await boton('Avisar a las familias').click(); await ve('Actividad en familia: aviso enviado')
    await entrar('99300002'); await ir('tareas'); await ve('Tareas entregadas'); await p.getByRole('radio', { name: 'Menos entregas' }).click(); await p.locator('#pantalla button').filter({ hasText: /esta semana/ }).first().click(); await dlg.getByText('Cumplimiento, últimas 2 semanas').waitFor()
  },
  async 'comunicados: consulta, programado, corregido, reunión con acuerdos y papel'({ entrar, ir, boton, ve, campo, p, foto, noVe }) {
    const dlg = p.getByRole('dialog'); const cerrar = async () => { await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('[role=dialog]')) }
    await entrar('98100001'); await ir('comunicados'); await p.getByRole('radio', { name: /Por responder \(5\)/ }).click(); await boton(/Escuela de familias/).click(); await dlg.getByRole('radio', { name: 'Sábado, 9:00 a. m.' }).click(); await ve('Respuesta registrada'); await foto('consulta'); await cerrar(); await boton(/Simulacro de sismo/).click(); await boton('Enterado').click(); await ve('Gracias por confirmar')
    await boton(/Reunión de padres/).click(); await boton('Asistiré').click(); await ve('Te esperamos'); await foto('reunion'); await cerrar(); await p.getByRole('radio', { name: /Por responder \(2\)/ }).waitFor()
    // Dirección programa, y hasta ese día la familia no lo ve
    await entrar('99300002'); await ir('comunicados'); await boton('Nuevo comunicado').click(); await campo('c-tit', 'Feria de ciencias'); await campo('c-cue', 'El sábado 5 de junio abrimos las puertas a las familias.'); await dlg.getByRole('button', { name: /^Para/ }).or(dlg.locator('button[aria-haspopup=listbox]')).first().click(); await p.getByRole('option', { name: 'Familias de primaria', exact: true }).click(); await dlg.getByRole('radio', { name: 'Programar' }).click(); await foto('nuevo-comunicado'); await dlg.getByRole('button', { name: 'Programar', exact: true }).click(); await ve('Envío programado'); await p.getByRole('radio', { name: 'Programados (1)' }).click(); await ve('Feria de ciencias')
    await entrar('98100001'); await ir('comunicados'); await noVe('Feria de ciencias'); await saltar(p, '2027-05-18'); await entrar('98100001'); await ir('comunicados'); await boton(/Feria de ciencias/).click(); await cerrar()
    await entrar('99300002'); await ir('comunicados'); await boton(/Feria de ciencias/).click(); await boton('Corregir').click(); await campo('cc-c', 'El sábado 12 de junio abrimos las puertas a las familias.'); await dlg.getByRole('button', { name: 'Enviar corrección' }).click(); await ve('Escribe qué corriges'); await campo('cc-m', 'Cambió la fecha'); await dlg.getByRole('button', { name: 'Enviar corrección' }).click(); await ve('Corrección enviada')
    await entrar('98100001'); await ir('comunicados'); await ve('Corregido'); await boton(/Feria de ciencias/).click(); await dlg.getByText('Cambió la fecha').waitFor(); await foto('corregido')
    // La reunión: asistencia y acuerdos; el permiso en papel
    await saltar(p, '2027-05-21'); await entrar('99200001'); await ir('comunicados'); await boton(/Reunión de padres/).click(); await boton('Registrar la reunión').click(); await campo('ac-t', 'Los viernes habrá grupos de lectura con las familias.'); await foto('acta'); await boton('Guardar y enviar acuerdos').click(); await ve('Reunión registrada'); await cerrar()
    await boton(/museo de sitio/).click(); await dlg.getByText(/no usan? la aplicación/).waitFor(); await foto('permisos'); await dlg.getByRole('button', { name: 'Firmó en papel' }).first().click(); await ve('Permiso en papel registrado'); await boton('Recordar').click(); await ve('Recordatorio enviado')
    await entrar('98100001'); await ir('avisos'); await ve(/Acuerdos: Reunión de padres/); await ve(/Pendiente: Permiso: museo de sitio/)
  },
  async 'visita de estudio: pedir, observar, corregir, firmar, verificar y regresar'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog'); const adjuntar = async (n, f) => { await dlg.locator('input[type=file]').nth(n).setInputFiles({ name: f, mimeType: 'application/pdf', buffer: Buffer.from('x') }) }
    await entrar('99200001'); await ir('visitas'); await boton('Pedir').click(); await campo('v-des', 'Parque de las Leyendas'); await campo('v-lug', 'San Miguel'); await campo('v-obj', 'Observar animales de las tres regiones y comparar datos en Matemática.'); await campo('v-act', 'Recorrido guiado\nTaller de huellas'); await campo('v-fec', '2027-06-10'); await campo('v-pro', 'Transportes de Prueba S.A.C.'); await adjuntar(0, 'ruc.pdf'); await foto('visita-pedir'); await boton('Enviar a dirección').click(); await ve('Visita pedida')
    await entrar('99300002'); await ve('Visita por aprobar'); await ir('visitas'); await boton(/Parque de las Leyendas/).click(); await foto('visita-revisar'); await boton('Aprobar').click(); await ve(/Falta: Autorización vigente/); await boton('Observar').click(); await dlg.getByRole('button', { name: 'Enviar', exact: true }).click(); await ve('Observación enviada')
    await entrar('99200001'); await boton(/Visita observada/).click(); await boton('Corregir y enviar otra vez').click(); await adjuntar(1, 'mtc.pdf'); await boton('Enviar a dirección').click(); await ve('Enviada otra vez')
    await entrar('99300002'); await boton(/Visita por aprobar.*Parque/).click(); await boton('Aprobar').click(); await ve('Visita aprobada')
    await entrar('98100001'); await boton(/Permiso: Parque de las Leyendas/).click(); await dlg.getByRole('checkbox', { name: 'Taller de huellas' }).click(); await foto('permiso-firmar'); await p.getByRole('button', { name: 'Autorizo', exact: true }).click(); await ve('Permiso firmado'); await boton('Ver el permiso').click(); await dlg.getByText('No participa en:').waitFor(); await foto('permiso-doc')
    await saltar(p, '2027-06-10'); await entrar('99200001'); await boton(/Hoy sale la visita/).click(); await boton('Verificar y salir').click(); await foto('visita-verificar'); await boton('Registrar salida').click(); await ve(/sin verificar: SOAT/); for (const x of [/^SOAT/, /^Inspección/, /^Tarjeta única/, /^Licencia/]) await dlg.getByRole('checkbox', { name: x }).click(); await boton('Registrar salida').click(); await ve('Salida registrada')
    await boton('Relación de participantes').click(); await dlg.getByText('Estudiantes con permiso firmado', { exact: false }).waitFor(); await foto('visita-relacion'); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('[role=dialog]')); await boton('Registrar el regreso').click(); await boton('Guardar').click(); await ve('Regreso registrado'); await ve('Realizada'); await foto('visita-fin')
  },
  async 'mensajes entre familia y docente, y permiso de fotos'({ entrar, ir, boton, ve, campo, p, foto }) {
    const dlg = p.getByRole('dialog')
    await entrar('98100001'); await ir('tareas'); await boton(/Fracciones homogéneas/).click(); await boton('Preguntar al docente').click(); await dlg.getByText('Carlos Mendoza').first().waitFor(); await campo('m-tx', '¿El dibujo puede ser con hojas de colores?'); await foto('mensaje-nuevo'); await boton('Enviar').click(); await ve('Mensaje enviado')
    await entrar('99200001'); await boton(/Mensajes de familias por responder/).click(); await boton(/Familia de Mateo Huamán/).click(); await campo('m-re', 'Sí, con lo que tengan en casa.'); await dlg.getByRole('button', { name: 'Enviar' }).click(); await ve('Mensaje enviado'); await foto('conversacion')
    await entrar('98100001'); await boton(/Mensajes de docentes/).click(); await boton(/Carlos Mendoza/).click(); await dlg.getByText('Sí, con lo que tengan en casa.').waitFor()
    await ir('ficha'); await p.getByRole('radio', { name: 'Datos y fotos' }).click(); await ve('Fotos de Mateo'); await p.getByRole('switch', { name: 'Página web del colegio' }).click({ force: true }); await ve('Permiso registrado'); await foto('fotos')
    await entrar('99200001'); await ir('comunicados'); await boton('Nuevo comunicado').click(); await dlg.getByRole('switch', { name: /Lleva fotos/ }).click({ force: true }); await dlg.getByText(/sin permiso para la web/).waitFor(); await foto('sin-permiso-fotos')
  },
}
/** Cambia la fecha de la prueba, como lo hace el panel. */
let listo
/** 2028 recién abierto, calculado una sola vez. */
const en2028 = () => (listo ??= Promise.all([import('../src/dominio/apertura.ts'), import('../src/dominio/inicio.ts')]).then(([a, i]) => a.completarHasta2028(i.datosIniciales())))
async function poner(p, d) {
  if (p.url() === 'about:blank') await p.goto(URL)
  await p.evaluate((x) => localStorage.setItem('colegio-prueba-datos', x), JSON.stringify(d))
}
async function saltar(p, hoy) {
  const { datosIniciales } = await import('../src/dominio/inicio.ts')
  if (p.url() === 'about:blank') await p.goto(URL)
  const { irADia } = await import('../src/dominio/acciones.ts')
  const antes = await p.evaluate(() => localStorage.getItem('colegio-prueba-datos'))
  await p.evaluate((x) => localStorage.setItem('colegio-prueba-datos', x), JSON.stringify(irADia(antes ? JSON.parse(antes) : datosIniciales(), hoy)))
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
    const entrar = async (dni) => { await p.goto(`${URL}#ingreso`); await p.evaluate(() => sessionStorage.clear()); await p.reload(); await campo('usuario', dni); await campo('codigo-acceso', CLAVE); await p.getByRole('button', { name: 'Ingresar', exact: true }).click(); await p.locator('#pantalla').getByText(/^Hola, /).or(p.getByRole('heading', { name: /^(Tópico|Portería)$/ })).first().waitFor() }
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
  // Armar 2028 ocupa a este programa unos segundos: se hace antes para no gastar la espera de los demás
  if (lista.some(([, f]) => /en2028/.test(String(f)))) await en2028()
  // Cinco a la vez: cuando uno termina, empieza el siguiente
  const cola = [...lista]
  await Promise.all(Array.from({ length: 5 }, async () => { while (cola.length) await probar(cola.shift()) }))
  await b.close()
  process.exit(mal ? 1 : 0)
})()
