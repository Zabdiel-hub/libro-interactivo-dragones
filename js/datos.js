/* Contenido editable del libro. Aquí se cambian números y textos de las piezas. */
const DATOS = {
  // TODO(números): medidas provisionales en cm. Al cambiarlas, el dibujo, las
  // barras y las divisiones se recalculan solos.
  // Desigualdad triangular, comprobada al cargar la página:
  //   4 + 5 > 6, 4 + 6 > 5, 5 + 6 > 4   y con k = 2:   8 + 10 > 12, 8 + 12 > 10, 10 + 12 > 8
  lados: { AB: 4, BC: 6, CA: 5 },

  // TODO(números): razón definitiva. El título, la introducción y el cierre de
  // la escena 2 mencionan k = 2 por escrito en index.html.
  k: 2,

  // Escena 3: △MNP = △DEF ampliado. Cumplen la desigualdad triangular:
  //   2 + 3 > 4, 2 + 4 > 3, 3 + 4 > 2   y con k = 3:   6 + 9 > 12, 6 + 12 > 9, 9 + 12 > 6
  // index.html menciona k = 3 por escrito.
  parejas: { lados: { DE: 2, EF: 4, FD: 3 }, k: 3 },

  // Piezas del banco de trabajo (escena 1). Ninguna es bélica.
  piezas: {
    bisagra:   '<b>Bisagra.</b> Deja que una puerta abra y cierre. Cada hoja es un <b>rectángulo</b>.',
    cantonera: '<b>Cantonera.</b> Protege la esquina de un libro. Su borde forma un <b>triángulo</b>.',
    aldaba:    '<b>Aldaba.</b> Sirve para llamar a la puerta. El aro es una <b>circunferencia</b>.',
    tuerca:    '<b>Tuerca.</b> Aprieta las patas de una mesa. Su contorno es un <b>hexágono</b>.'
  }
};
