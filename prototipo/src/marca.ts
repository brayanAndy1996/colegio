// La marca de nuestro software. Aparece como marca de agua en lo que las familias comparten.
// Para cambiarla: el nombre, y el dibujo en un cuadro de 32 por 32 (cada trazo con su color).
export const MARCA = {
  nombre: 'Colegio app',
  color: '#6C5CE7',
  /** Fondo redondeado y trazos del logo. Es el mismo dibujo de public/favicon.svg. */
  radio: 9,
  trazos: [
    { d: 'M16 7 6 12l10 5 10-5-10-5Z', color: '#ffffff', opacidad: 1 },
    { d: 'M10 15v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5l-6 3-6-3Z', color: '#ffffff', opacidad: 0.85 },
  ],
}
