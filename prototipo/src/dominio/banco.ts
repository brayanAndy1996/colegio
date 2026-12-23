// Tareas que envían los docentes simulados: clase, competencia, título e indicaciones.
import type { ClaseTarea } from './tipos.ts'
type Item = [ClaseTarea, number, string, string]
export const BANCO: Record<string, Item[]> = {
  Matemática: [
    ['tarea', 0, 'Problemas de dos pasos', 'Resolver los ejercicios 1 al 8 de la ficha y explicar el último con un dibujo.'], ['tarea', 1, 'Patrones numéricos', 'Completar las secuencias de la página 34 y crear una propia.'],
    ['tarea', 2, 'Midiendo mi casa', 'Medir tres ambientes de la casa y calcular el perímetro de cada uno.'], ['tarea', 3, 'Encuesta en familia', 'Preguntar a ocho personas por su fruta favorita y hacer un gráfico de barras.'], ['evaluacion', 0, 'Práctica calificada', 'Entra lo trabajado en las dos últimas semanas.'],
  ],
  Comunicación: [
    ['tarea', 1, 'Comprensión lectora', 'Leer el texto de la página 52 y responder las cinco preguntas con oraciones completas.'], ['tarea', 2, 'Carta a un amigo', 'Escribir una carta de una página y revisarla con la lista de la clase.'], ['tarea', 0, 'Exposición corta', 'Preparar una exposición de tres minutos sobre una noticia.'],
    ['tarea', 1, 'Bitácora de lectura', 'Leer 20 minutos en casa y anotar el título, las páginas y lo que más te gustó.'], ['evaluacion', 1, 'Control de lectura', 'Capítulos 1 al 4 del libro del mes.'],
  ],
  'Personal Social': [['tarea', 2, 'Entrevista a un familiar', 'Preguntar a un familiar mayor cómo era su barrio y escribir cinco respuestas.'], ['tarea', 3, 'Croquis de mi barrio', 'Dibujar el camino de la casa al colegio con sus puntos seguros.'], ['tarea', 1, 'Acuerdos en casa', 'Conversar en familia y escribir tres acuerdos de convivencia.']],
  'Ciencia y Tecnología': [['tarea', 0, 'Observo y registro', 'Observar una planta durante tres días y anotar los cambios en la tabla.'], ['tarea', 1, 'El ciclo del agua', 'Hacer un esquema con sus partes y explicarlo con tus palabras.'], ['materiales', 2, 'Traer para el experimento', 'Una botella de plástico, un globo y dos cucharadas de bicarbonato.']],
  Inglés: [['tarea', 2, 'My daily routine', 'Escribir seis oraciones sobre tu rutina y marcar los verbos.'], ['tarea', 1, 'Reading: At the market', 'Leer el texto y unir las preguntas con sus respuestas.'], ['evaluacion', 0, 'Oral test', 'Presentarse y responder tres preguntas.']],
  'Arte y Cultura': [['materiales', 1, 'Materiales para el mural', 'Témperas, un pincel grueso y papel reciclado.'], ['tarea', 0, 'Una obra peruana', 'Elegir una obra de un artista peruano y contar qué te hace sentir.']],
  'Educación Física': [['materiales', 0, 'Ropa para el circuito', 'Zapatillas, botella con agua y bloqueador.'], ['tarea', 1, 'Mi semana activa', 'Anotar cada día qué actividad física hiciste y cuánto tiempo.']],
  'Educación Religiosa': [['tarea', 0, 'Una buena acción', 'Hacer una buena acción en casa y contarla en cinco líneas.'], ['tarea', 1, 'Leer una parábola', 'Leer el texto de clase y dibujar su enseñanza.']],
}
export const BANCO_SECUNDARIA: Record<string, Item[]> = {
  Matemática: [
    ['tarea', 1, 'Funciones lineales', 'Resolver los problemas 1 al 10 y graficar los dos últimos.'], ['tarea', 0, 'Interés simple', 'Comparar dos préstamos y explicar cuál conviene.'], ['tarea', 2, 'Áreas y volúmenes', 'Calcular el volumen de tres objetos de casa.'],
    ['tarea', 3, 'Datos de mi comunidad', 'Reunir 20 datos, hacer una tabla y sacar la media y la mediana.'], ['evaluacion', 1, 'Práctica calificada', 'Entra lo trabajado en las dos últimas semanas.'],
  ],
  Comunicación: [['tarea', 2, 'Texto argumentativo', 'Escribir dos páginas a favor o en contra de un tema, con dos fuentes.'], ['tarea', 1, 'Análisis de un cuento', 'Identificar el narrador, el conflicto y el tema, con citas.'], ['tarea', 0, 'Preparar el debate', 'Reunir tres argumentos y una respuesta para cada uno.'], ['evaluacion', 1, 'Control de lectura', 'Capítulos 1 al 6 de la novela del bimestre.']],
  'Ciencias Sociales': [['tarea', 0, 'Línea de tiempo', 'Ordenar ocho hechos del periodo y explicar dos causas.'], ['tarea', 1, 'Problema ambiental', 'Describir un problema de tu distrito y proponer dos soluciones.'], ['tarea', 2, 'Presupuesto familiar', 'Armar un presupuesto mensual y señalar en qué se puede ahorrar.']],
  'Desarrollo Personal, Ciudadanía y Cívica': [['tarea', 1, 'Caso de convivencia', 'Leer el caso y proponer una solución justa para todos.'], ['tarea', 0, 'Mi proyecto personal', 'Escribir una meta del año y tres pasos para lograrla.']],
  'Ciencia y Tecnología': [['tarea', 0, 'Informe de laboratorio', 'Redactar el informe con pregunta, datos y conclusión.'], ['tarea', 1, 'Mapa conceptual', 'Organizar las ideas de la unidad en un mapa.'], ['materiales', 2, 'Materiales del proyecto', 'Cartón, pegamento y cables reciclados.']],
  Inglés: [['tarea', 2, 'My opinion', 'Escribir 120 palabras sobre un tema de clase.'], ['tarea', 1, 'Reading log', 'Leer el artículo y resumirlo en cinco oraciones.'], ['evaluacion', 0, 'Speaking test', 'Conversación en parejas de dos minutos.']],
  'Educación para el Trabajo': [['tarea', 0, 'Entrevista a clientes', 'Entrevistar a tres posibles clientes y anotar qué necesitan.'], ['materiales', 0, 'Materiales del prototipo', 'Lo que acordó tu equipo para armar el prototipo.']],
}
