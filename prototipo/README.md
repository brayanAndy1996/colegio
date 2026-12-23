# Veinte · versión de prueba

Sistema escolar que se usa como si fuera el real, sin servidor ni base de datos: todo es HTML, CSS y JavaScript en el navegador.
Lo que hace un perfil se ve en los demás. Las reglas están en [`docs/requerimientos.md`](../docs/requerimientos.md).

## Usarlo

```bash
npm install
npm run dev
```

`npm run archivo` genera `dist/colegio-prueba.html`: un solo archivo que se abre con doble clic, sin internet.

## Cuentas de prueba

Contraseña de todas: `colegio2027`. Las familias admitidas durante la prueba reciben su propia clave temporal.

| DNI | Persona | Perfil |
| --- | --- | --- |
| 98100001 | Rosa Quispe | Familia de Mateo, Valentina y Sofía |
| 99400003 | Sofía Huamán | Alumna de 2.° de secundaria |
| 99200001 | Carlos Mendoza | Docente de Matemática y tutor de 4.° A |
| 99200002 | Milagros Soto | Docente de inicial |
| 99300001 | Nelly Cáceres | Secretaría |
| 99300002 | Patricia Salazar | Dirección |
| 99300003 | Rocío Valdivia | Tópico |
| 99300004 | Óscar Pumacahua | Portería de la Sede Central |
| 98900076 | Lidia Arce | Comedor y kiosko |
| 98900073 | Gladys Torres | Acompañante de la movilidad BXR-482 |

Para probar dos perfiles a la vez, abre dos pestañas: comparten los datos, pero cada una tiene su sesión.

## Probar el cierre de notas

1. En el panel de la prueba, toca **Cierre del II bimestre** para ir al lunes 19 de julio.
2. Entra como Carlos y abre **Cierre de notas**: completa lo que falta y entrega.
3. Pasa al 27 de julio, entra como Patricia, recuerda a quienes faltan y cierra las secciones listas.
4. Rosa recibe la libreta y Nelly ve las secciones por registrar en SIAGIE.

La rectificación se puede probar desde el primer día, con el I bimestre ya cerrado.

## Probar el generador de horarios

1. Entra como Patricia, abre **Horarios** y toca **Preparar un cambio**.
2. Abre a Carlos y marca **Lun**: no podrá dictar los lunes.
3. Toca **Generar horario**. Con "Cambiar lo menos posible" se mueven unos pocos bloques.
4. Toca un bloque para moverlo o fijarlo, y publica desde el lunes 24 de mayo.
5. Rosa y Carlos reciben el aviso y ven el horario nuevo; hasta ese lunes sigue el anterior.

`npm run horario` recalcula el horario con que empieza el año. Solo hace falta si cambian el plan de estudios, las secciones o el reparto de docentes.

## Probar la planificación 2028

1. En el panel de la prueba, toca **Planificación 2028** para ir al 18 de octubre y entra como Patricia.
2. Abre **Planificación 2028** en el menú. En la Sede Norte pasan 55 alumnos a 1.° de secundaria y solo hay una sección: agrega otra y confirma.
3. Marca que un docente no sigue y contrata a su reemplazo.
4. Arma el horario de cada sede, informa los costos y entrega la información completa.
5. Rosa ve los costos, la sección y el horario 2028 de sus hijos. La matrícula abre 30 días después.

## Probar pagos y cobranza

1. **Rosa → Pagos:** paga con boleta o factura, registra un depósito o pide una beca.
2. **Nelly → Caja y pensiones:** cobra en caja, anula un cobro, confirma depósitos y cierra la caja. Un depósito de hoy recién figura en el extracto de mañana.
3. **Patricia → Cobranza:** revisa la deuda por antigüedad y responde becas y acuerdos en **Solicitudes**.
4. En el panel, toca **Vencida la pensión de mayo**: Rosa ya puede pedir un acuerdo de pago.
5. En **Trámites**, pide un traslado para ver la liquidación: cuota de ingreso, comedor y deuda.

## Probar asistencia y convivencia

1. **Rosa → Asistencia:** avisa una ausencia o justifica una falta. **Convivencia:** ve los registros de sus hijos y da su versión.
2. **Carlos → Convivencia:** registra una falta leve o un reconocimiento. Para decidir la medida, primero hay que escuchar al alumno.
3. **Patricia → Convivencia:** clasifica un reporte, decide una suspensión y sigue un protocolo con sus plazos.
4. **Sofía → Convivencia:** reporta un hecho a dirección.
5. **Nelly → Asistencia:** registra un ingreso tarde, una salida antes de hora y las ausencias seguidas. En junio aparece mayo por registrar en SIAGIE.

## Probar el inicio de 2028

**Directo:** en el panel de la prueba, toca **Primer día de clases 2028**. Completa solo lo que falte de 2027 y del plan; tarda unos segundos porque arma los horarios de verdad.

1. **Rosa:** sus hijos ya están en su nuevo grado. Confirma la **Carpeta 2028** y, en **Notas**, cambia a 2027.
2. **Carlos → Mi aula 2028:** ve lo que dejó el docente anterior de cada alumno y registra el diagnóstico.
3. **Patricia → Inicio de clases:** aprueba las nóminas y sigue el diagnóstico.

**Paso a paso:** desde diciembre de 2027, Carlos y Milagros preparan el **Informe para 2028** de sus alumnos. Con el plan 2028 listo, Patricia completa **Apertura 2028** en febrero y abre el año desde el 1 de marzo. Rosa tiene que confirmar y pagar antes, o pierde las vacantes.

## Probar tareas y comunicados

1. **Carlos → Tareas:** publica una tarea. Las fechas muestran cuántas entregas ya tiene la sección ese día.
2. **Rosa → Tareas:** entrega la de Mateo y mira la **Agenda**. Carlos la revisa, o la devuelve para que la corrija.
3. **Carlos → Registro de notas:** **Sugerir notas** usa las tareas de esa competencia.
4. **Rosa → Comunicados:** responde una consulta, confirma una reunión y firma el permiso del museo. En **Mensajes** le escribe a un docente.
5. **Carlos → Visitas de estudio:** pide una salida. Patricia la aprueba u observa, y el día de la visita Carlos verifica el bus y la lista.
6. **Milagros → Tareas:** en inicial solo hay actividades en familia, sin nota.

## Probar salud y recojo

1. **Rosa → Ficha del alumno → Salud:** confirma la ficha y pide que le den una medicina a Mateo. Con «Amoxicilina» avisa que choca con su alergia.
2. **Rocío (tópico):** recibe la medicina, da la dosis y registra una atención. Si Mateo va a un centro de salud, se abre el registro de accidente, que cierra Patricia.
3. **Patricia → Tópico → Contagios:** avisa al centro de salud y a la UGEL, y orienta a la sección sin decir quién enfermó.
4. **Rosa → Ficha del alumno → Recojo:** autoriza a alguien solo por hoy y copia el código de seis dígitos.
5. **Óscar (portería):** toca **Empezar la salida**, escribe el código y el DNI, y entrega. En **Movilidad**, un vehículo no puede salir porque venció su SOAT.
6. **Retiro antes de hora:** Rosa lo pide, Nelly lo aprueba en **Recojo** y Óscar entrega aunque no haya empezado la salida.

La hora también es simulada: siempre cae entre las 7 a. m. y las 5 p. m.

## Probar el personal docente

1. **Patricia → Panel:** hoy falta Raúl Benites. Elige quién lo cubre en 4.° A, o toca **Proponer y asignar**.
2. **Rosa → Horario** y **Carlos → Mi horario** muestran el reemplazo.
3. **Carlos → Mi trabajo:** marca su entrada, avisa que está enfermo o pide un permiso, y deja la actividad de las clases que perderá.
4. **Milagros → Mi trabajo → Licencias:** pide maternidad. Patricia contrata a una suplente, que pasa a ser la tutora de Valentina mientras dura la licencia. Un DNI terminado en 666 sale con impedimento.
5. **Nelly → Personal:** revisa los documentos de los legajos y, en junio, envía la asistencia de mayo.
6. En diciembre, Patricia decide qué hacer con los contratos de la Sede Sur que vencen.
7. Cambia a **Pública** en Configuración: las licencias van a la UGEL y vuelven con su resolución a los cinco días hábiles.

## Probar el acompañamiento docente

1. **Patricia → Panel:** hoy visita a Carlos en 4.° A. Anota lo que ve; si escribe una conclusión, el sistema pide el hecho. Al terminar, valora con las rúbricas del Minedu.
2. **Carlos → Inicio:** mira su clase con las mismas rúbricas, sin ver aún la valoración.
3. **Patricia → Conversar con Carlos:** compara las dos miradas y registra una fortaleza y hasta tres compromisos. Carlos da su conformidad.
4. **Carlos → Acompañamiento:** cuenta qué hizo en cada compromiso y, en **Entre colegas**, elige una clase para aprender.
5. **Patricia → Plan:** toca **Proponer la semana**. En **Mirada** ve el reparto de niveles, sin nombres, y convoca trabajo colegiado.

## Probar los reportes de dirección

1. Entra como Patricia y abre **Reportes**. El tablero compara 15 resultados con su meta, ordenados por los compromisos de gestión escolar.
2. Toca **Logro esperado o destacado**: está lejos de la meta. Ábrelo por área, grado o sección y agrega una acción a cargo de Carlos.
3. Entra como Carlos: en **Informes del colegio** ve la acción y la marca como hecha.
4. Vuelve como Patricia a **Informe**, elige Familias, escribe el mensaje y envíalo. Prueba a nombrar a un alumno: no se puede.
5. Entra como Rosa y ábrelo desde **Comunicados**. No aparecen cobranza ni datos de pocos alumnos.
6. **Presentar** muestra el informe en láminas, a pantalla completa. Se avanza con las flechas o deslizando.
7. En **Metas** se cambian con su motivo, y en **Censo** están las tablas para ESCALE. La de fin de año sale desde diciembre.

## Probar biblioteca e inventario

1. Entra como Rosa y abre **Biblioteca y textos**. Reserva un libro para Mateo y toca **Avísame** en Matilda: se guarda para él cuando alguien la devuelve.
2. Entra como Nelly: en **Mostrador** entrega la reserva, presta con el carné y recibe libros en buen estado o con daño.
3. En **Textos**, Rosa pide uno del banco, da los del año pasado o reporta uno perdido. Nelly los atiende y Patricia firma el reporte.
4. Cambia el colegio a público en Configuración: ahora el Minedu presta los textos a todos. Hay faltantes por reportar a la UGEL y secciones por registrar en SIAGIE.
5. Salta al 9 de diciembre y entra como Carlos: recibe los textos de 4.° A y marca en qué estado vuelve cada uno.
6. Como Carlos, en **Bienes de mi aula**, reporta una avería. Nelly la manda a reparar o pide la baja, y Patricia la aprueba.
7. Como Patricia, en **Inventario › Toma**, empieza una toma. Carlos cuenta su aula, Nelly los ambientes comunes, y al cerrarla sale el acta.

## Probar comedor y movilidad

1. **Rosa → Comedor y kiosko → Sofía:** es alérgica al maní, así que el lunes le toca la otra opción. Pide los almuerzos de la semana, pon un tope al kiosko y apaga un producto.
2. **Lidia (comedor):** escribe el código del carné de Sofía. Ve su alergia, sirve su plato y no puede venderle maní.
3. **Rosa** cuenta un problema con la comida. **Patricia → Comedor y kiosko** registra la supervisión con un plazo, Lidia responde y Patricia la cierra.
4. **Gladys (movilidad):** empieza la ida, marca quién sube en cada paradero y llega al colegio. En otra pestaña, Rosa sigue a Mateo.
5. **Óscar → Movilidad:** cuenta a quienes bajan. Con otro número no se reciben. Carlos los ve en su lista de asistencia.
6. **Rosa → Movilidad → Cambiar lugar:** pide también la vuelta y Gladys acepta. En la salida, Óscar registra quién sube y Gladys entrega a cada uno, o marca que nadie espera.
7. Cambia el colegio a público: Lidia recibe las raciones con un acta. Prueba con menos raciones, con una hora de retraso o con un lote vencido.

## Probar trámites y constancias

1. **Rosa → Trámites:** pide una constancia de estudios. **Nelly** la envía a firmar y **Patricia** la firma junto con las demás.
2. Rosa la abre y copia el código. En **Verificar un documento**, desde la bienvenida, escribe ese código y el DNI de Mateo. Con otro DNI no dice nada.
3. **Cambiar datos de la ficha:** Rosa corrige el nombre de Mateo con su DNI. Nelly puede pedir una foto mejor o aplicar el cambio. La constancia anterior deja de valer.
4. **Certificado de estudios:** muestra los grados terminados y se paga en el privado. Quien se trasladó o egresó también lo pide desde su cuenta.
5. **Exoneración:** pide la de Educación Física con un informe médico. Patricia la aprueba, sale la resolución y ese bimestre no se evalúa.
6. **Postergar evaluaciones:** lo que vencía en esas fechas pasa al día en que vuelve.
7. **Traslado:** Mateo sigue matriculado hasta que Rosa o Nelly suben la resolución del colegio nuevo.
8. Cambia el colegio a público: el certificado es gratis y los reclamos tienen 30 días hábiles.

## Probar los primeros puestos

1. **Rosa → Inicio:** Mateo quedó en el 3.er puesto del I bimestre, empatado con dos compañeros. Abre el aviso y mira los cinco primeros. Uno tiene el nombre reservado porque su familia no aceptó.
2. Toca **Compartir**: elige el formato, el nombre y si se ve el promedio. En el celular se abre el menú para elegir WhatsApp, Facebook o Instagram; en una computadora, guarda la imagen.
3. Cambia a **Sofía**: es quinta, se ve en la lista pero no se comparte. En **Valentina** no hay puestos, porque inicial se califica con letras.
4. Entra como Sofía y apaga **Pueden ver mi nombre**. Su nombre queda reservado aunque Rosa acepte.
5. **Carlos → Primeros puestos** ve a todos y quién no quiere aparecer.
6. **Patricia → Configuración:** sube el logo del colegio y elige qué se muestra.

## Probar tutoría e inclusión

1. **Sofía → Tutoría:** elige temas para conversar y pide hablar con su tutora o con la psicóloga.
2. **Carlos → Tutoría:** adelanta un tema que pide su sección. En **Conversar**, acuerda una con Mateo y regístrala al día siguiente. Rosa lee el acuerdo, no la nota reservada.
3. **Carlos → Tutoría › Psicología:** deriva a Mateo. Si escribe un diagnóstico, no se envía. **Rosa** da su permiso.
4. **Teresa (psicología):** acuerda una cita, guarda su nota, recomienda al aula y a la casa, y deriva a un centro de salud. Entra como Carlos, Patricia y Rosa: nadie ve la nota.
5. **Sofía → Necesito ayuda hoy:** el aviso llega a Teresa y a Patricia. Teresa marca el riesgo y se siguen los pasos, con hora y persona.
6. **Carlos → Apoyos e inclusión:** haz el informe pedagógico de Mateo con el ejemplo. Los apoyos empiezan hoy: su tarea del 18 pasa al 19.
7. **Rosa**, **Patricia** y **Teresa** firman. Carlos prepara el plan y, cuando lo firman, queda vigente.
8. Salta al 19 de julio: Carlos revisa el plan de Joaquín y lo que escribe sale en su libreta.
9. **Patricia → Inclusión › Equipo de apoyo:** cambia el equipo, emite la resolución y envíala a la UGEL.

El nombre y el logo del software, **Veinte**, están en `src/marca.ts` y `public/favicon.svg`.

## Cómo está hecho

React, HeroUI y Tailwind, compilados a HTML, CSS y JavaScript.

```
src/dominio/     reglas, sin pantallas
  base.ts        calendario 2027 y 2028, fechas y validaciones
  catalogo.ts    grados, áreas, plan de estudios, secciones y reparto de docentes
  plan.ts        planificación 2028: secciones, nómina, docentes, horario y costos
  apertura.ts    informes, cierre de matrícula, carpeta, apertura de 2028, archivo de 2027 y diagnóstico
  faltas.ts      catálogo de faltas, medidas y protocolos de violencia
  disciplina.ts  Libro de Incidencias: versiones, medidas, reconsideración y protocolos
  asistencia.ts  ausencias seguidas, ingresos y salidas, registro mensual
  pagos.ts       caja, depósitos, becas, acuerdos, notas de crédito, devoluciones y cobranza
  tareas.ts      tope por día, plazos, entregas, revisión y lo que aportan a las notas
  comunicados.ts audiencias, lectura, respuestas, reuniones y permiso de fotos
  visitas.ts     visitas de estudio: expediente, permisos, verificación y regreso
  salud.ts       ficha, historia, medicinas, atenciones, accidentes, contagios, campañas y botiquín
  acompana.ts    rúbricas, visitas al aula, conversación, compromisos, colegas y mirada del colegio
  reportes.ts    indicadores, metas, acciones de mejora, informes por público y Censo Educativo
  biblioteca.ts  préstamos, lista de espera, devoluciones y lecturas
  textos.ts      Banco del Libro: textos por alumno, condición, reposición y devolución
  bienes.ts      inventario, averías, bajas, extintores y toma de inventario
  personal.ts    licencias, reemplazos, suplencias, legajo, contratos, marcación y asistencia mensual
  recojo.ts      quién recoge, código del día, portería, retiros, restricciones y movilidad
  comedor.ts     menú, alergias, almuerzos, kiosko, supervisión y raciones del PAE
  movilidad.ts   rutas, cupos, pedidos, quién sube y quién baja, y retrasos
  puestos.ts     cinco primeros por salón, empates, permisos y qué se puede compartir
  tramites.ts    documentos con código, ficha, exoneraciones, evaluaciones fuera de fecha, datos personales y traslado
  tutoria.ts     hora de tutoría, conversaciones, casos de psicología y pasos ante un riesgo
  inclusion.ts   informe pedagógico, apoyos, plan personalizado y equipo de apoyo
  mensajes.ts    conversaciones entre familia y docente
  banco.ts       tareas de los docentes simulados
  horario.ts     generador y validador de horarios
  poblacion.ts   alumnos y familias ficticios (siempre los mismos)
  inicio.ts      situación inicial: lunes 17 de mayo de 2027
  reglas.ts      lo que se calcula: vacantes, asistencia, notas, cuotas, alertas
  acciones.ts    lo que se puede hacer y cuándo no se permite
  cierre.ts      entrega y cierre de notas, rectificación, SIAGIE y recuperación
src/store.tsx    guarda los datos en el navegador y la sesión en cada pestaña
src/components/  piezas comunes, documentos y pagos
src/screens/     pantallas por proceso
```

En el servidor real, `dominio/` se puede reutilizar: no depende del navegador.

## Pruebas

```bash
npm test
```

```bash
npm run archivo && npx vite preview --port 4173
```

```bash
npm run test:navegador
```

- `reglas.test.ts`: edades, vacantes, pagos y notas.
- `horario.test.ts`: plan de estudios, reparto de docentes, generador, validador, casos imposibles y publicación.
- `plan.test.ts`: proyección, secciones, nómina, plazas, horario 2028, plazos y apertura de la matrícula.
- `apertura.test.ts`: informes, pasos previos, nómina final, archivo de 2027, primeras semanas y el año 2028 hasta su cierre.
- `tareas.test.ts`: tope por día, plazos, revisión, comunicados, visitas de estudio, mensajes y fotos.
- `salud.test.ts`: medicinas con receta, fiebre, emergencias, contagios, consentimientos, botiquín y entrega en portería.
- `acompana.test.ts`: rúbricas, aviso, evidencias, valoración, conversación, compromisos y privacidad.
- `reportes.test.ts`: cifras contra los registros, metas, comparaciones, público, versiones y censo.
- `biblioteca.test.ts`: ejemplares, turnos, textos del público y del privado, averías, bajas y toma de inventario.
- `comedor.test.ts`: alergias, pedidos, cobro al servir, kiosko, supervisión, comité y raciones.
- `movilidad.test.ts`: cupos, pedidos, ida, conteo en portería, vuelta, nadie espera y retrasos.
- `tramites.test.ts`: firma y verificación, certificado, ficha, exoneración, prórrogas, orden de mérito y traslado.
- `puestos.test.ts`: promedio, empates, permisos de la familia y del estudiante, y qué se comparte.
- `tutoria.test.ts`: hora y temas, conversaciones, permiso, notas reservadas, quién ve qué y riesgo.
- `inclusion.test.ts`: informe, firmas, plan, apoyos en tareas y libreta, equipo y paso a 2028.
- `marca.test.ts`: el ícono y el título usan la misma marca que las pantallas.
- `personal.test.ts`: máximos de cada licencia, UGEL, reemplazos, suplente, legajo, marcación y envío del mes.
- `convivencia.test.ts`: justificaciones, tardanzas, ausencias, faltas, medidas, separación y protocolos.
- `pagos.test.ts`: interés legal, comprobantes, caja, depósitos, becas, acuerdos, traslado y certificados.
- `cierre.test.ts`: fechas, entrega, cierre, rectificación, promoción por grado y recuperación.
- `recorrido.cjs`: una familia matricula a una alumna y la ven secretaría, docente y dirección.
- `procesos.cjs`: tareas, comunicados, visitas, mensajes, asistencia, convivencia, pagos, caja y cobranza, planificación y apertura de 2028, horarios, cierre de notas, rectificación, fin de año, colegio público, lista de espera, reclamos, salud, recojo, personal, acompañamiento y otros, sobre el archivo único.
- `pantallas.cjs`: abre todas las pantallas de cada perfil, en cuatro momentos de 2027 y tres de 2028, y busca errores y desbordes. Con `SOLO=2027` o `SOLO=2028` revisa un solo año.
