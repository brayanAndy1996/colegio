# Requerimientos y reglas del sistema

Lo que el sistema debe cumplir y cómo lo resuelve la versión de prueba. Última revisión: 22 de diciembre de 2026.

**De dónde sale cada regla**

- **Oficial:** leída en una página del Estado.
- **Prensa o guía:** la recogen medios o guías que citan la norma; falta contrastarla con el texto de El Peruano.
- **Colegio:** decisión de diseño que cada colegio puede cambiar.

## 1. Alcance

Un solo sistema para colegios privados y públicos, con uno o varios niveles y una o varias sedes. La configuración decide qué se muestra; no hay dos programas.

| Perfil | Qué hace |
| --- | --- |
| Familia | Postula, paga, justifica faltas, autoriza, ve notas y tareas, pide constancias, reclama |
| Alumno (cuenta propia desde 1.° de secundaria) | Entrega tareas, ve notas y horario, usa el carné, la biblioteca y el comedor |
| Docente | Toma asistencia, registra notas y tareas, envía comunicados, registra incidencias |
| Secretaría | Matricula, revisa documentos, emite constancias, cobra en caja, marca lo registrado en SIAGIE |
| Dirección | Ve indicadores, responde reclamos, cierra casos de convivencia, aprueba permisos, configura |

## 2. Matrícula de un alumno nuevo

Pasos: postulación → revisión de documentos → cita → admisión (separa vacante) → pago → matrícula en una sección → registro en SIAGIE.

| Regla | Origen |
| --- | --- |
| La edad se cuenta al 31 de marzo del año escolar | Oficial [1] |
| Hasta los 6 años la edad decide el grado; después sigue al último grado aprobado | Guía [2] |
| La prueba de ubicación es solo para postulantes de 7 años o más | Oficial [1] y guía [2] |
| En inicial y 1.° de primaria no se evalúa al niño ni se le rechaza por su desempeño | Guía del MINEDU, vista solo en el buscador [3] |
| Si falta un documento, se firma una declaración jurada y la matrícula sigue | Guía [2] |
| Quien no es padre o madre acredita que representa al alumno | Guía [2] |
| Cada aula reserva 2 vacantes para estudiantes con discapacidad | Guía [2] |
| Traslado durante el año: el colegio nuevo lo registra en SIAGIE en 72 horas | Guía [2] |
| La matrícula no cuesta más que una pensión; la cuota de ingreso se cobra una sola vez | Guía [2] |
| En el colegio público la matrícula es gratuita | Guía [2] |
| Un DNI no puede tener dos matrículas ni dos postulaciones en curso | Colegio |
| La reunión con la familia es opcional: secretaría puede admitir sin cita | Colegio |
| En traslados durante el año no se aplica la reserva para discapacidad | Colegio; falta confirmar cuánto dura la reserva |

## 3. Notas y asistencia

| Regla | Origen |
| --- | --- |
| Clases del 8 de marzo al 23 de julio y del 9 de agosto al 17 de diciembre de 2027 | Prensa [4] |
| Desde 2.° de primaria se califica de 0 a 20, con recomendaciones pedagógicas | Texto de la norma reproducido por terceros [5] |
| Inicial y 1.° de primaria siguen con AD, A, B, C | Se deduce de [5]; la norma citada no los menciona |
| Conducta de 0 a 20, aparte de las áreas, con 11 como mínimo | Guía [6] |
| Mínimo aprobatorio de las áreas: 11 | Guía [6]; falta confirmar en la norma |
| Nota del área: promedio redondeado de sus competencias | Colegio; la norma aún no define el cálculo |
| Para publicar una nota menor a 11 (o C) hay que escribir una recomendación | Colegio |
| Fechas de cada bimestre o trimestre | Colegio |
| La familia recibe un aviso al registrarse una falta o tardanza | Colegio |

## 4. Pagos y reclamos (solo gestión privada)

| Regla | Origen |
| --- | --- |
| Una deuda no bloquea evaluaciones ni notas | Oficial, Indecopi [7] |
| Una deuda sí puede impedir reservar la matrícula del año siguiente | Guía [8]; hay fuentes que discrepan en el detalle |
| Libro de Reclamaciones: respuesta en 15 días hábiles, sin prórroga | Guía [9] |
| Las cuotas se pagan en orden y cada una genera su boleta con número correlativo | Colegio |

## 5. Convivencia, salud y recojo

- Todo caso queda en el Libro de Registro de Incidencias y es confidencial. Un caso de violencia escolar no se puede cerrar sin anotar su reporte en el SíseVe.
- Tópico ve las alergias del alumno antes de registrar la atención y no da medicinas sin autorización escrita.
- Solo recoge al alumno una persona validada por secretaría, con el QR del día y su DNI.

## 6. Qué es real y qué es simulado en la prueba

- **Funciona:** los datos se guardan en el navegador, se comparten entre perfiles y pestañas, y las reglas de este documento se aplican de verdad.
- **Simulado:** pagos, boletas ante SUNAT, correos, códigos QR, ubicación de la movilidad y registro en SIAGIE. De los archivos adjuntos solo se guarda el nombre.
- **Fijo, sin edición:** horarios (se revisan los cruces, pero no se generan), inventario, menú y catálogo de biblioteca.

## 7. Requisitos para el sistema real

- Servidor y base de datos, con copias de seguridad y registro de quién cambió qué.
- Contraseñas cifradas, cambio obligatorio de la clave temporal y permisos por perfil revisados en el servidor.
- Datos de menores según la Ley 29733: consentimiento, acceso mínimo y eliminación a pedido.
- Boletas electrónicas con un proveedor autorizado por SUNAT y pasarela de pagos.
- Confirmar con la UGEL los formatos de carga de SIAGIE: no encontramos una conexión pública.
- Uso fluido en celulares de gama baja y con mala conexión.

## 8. Por confirmar antes de construir

1. Texto completo de la norma del año escolar 2027: cálculo de la nota del área y redondeo.
2. Reglamento de colegios privados: el DS 005-2021-MINEDU dejó de regir en marzo de 2026 y el nuevo seguía pendiente en las fuentes consultadas.
3. Fórmula de devolución de la cuota de ingreso (Ley 32562).

## Fuentes

1. [Identicole, MINEDU: proceso de matrícula](https://identicole.minedu.gob.pe/proceso-matricula)
2. [Trámites Perú: matrícula escolar 2027](https://tramitesperu.com/minedu/matricula-escolar-2027/)
3. [MINEDU: preguntas frecuentes sobre escuelas privadas](https://cdn.www.gob.pe/uploads/document/file/4182162/preguntas%20frecuentes%20escuelas%20privadas%20orientaciones.pdf.pdf) (el archivo no se pudo abrir desde aquí)
4. [Caretas: inicio y bloques del año escolar 2027](https://caretas.pe/educacion/minedu-anuncia-que-el-ano-escolar-2027-iniciara-el-8-de-marzo-que-implica-como-esta-dividido-y-cuantos-dias-de-clase-tendra-jose-antonio-chang)
5. [Recursos Minedu: norma del año escolar 2027](https://www.recursosminedu.com/2026/12/norma-que-regula-el-ano-escolar-2027.html)
6. [Califica: notas de 0 a 20 en 2027](https://califica.ai/pe/blog/notas-de-0-a-20-2027-evaluacion)
7. [Indecopi: evaluaciones y deudas de pensiones](https://www.gob.pe/institucion/indecopi/noticias/1455155-el-indecopi-informa-que-colegios-privados-no-pueden-impedir-que-estudiantes-rindan-evaluaciones-finales-por-deuda-de-pensiones)
8. [Modelo: qué puede cobrar un colegio](https://modelo.pe/blog/pensiones-escolares-que-puede-cobrar-un-colegio-ley-27665/)
9. [KOM: Libro de Reclamaciones en colegios](https://kom.pe/libro-reclamaciones-colegios-institutos-universidades-peru/)
