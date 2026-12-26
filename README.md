# Libro interactivo de dragones

*La semejanza de triángulos dentro de una gran historia.* Matemática, 8.º año.

Prototipo web en HTML, CSS y JavaScript, sin dependencias. Para verlo, abra
`index.html` en Chrome o Edge; no necesita internet.

## Escenas

1. **En la forja:** Bocón le muestra a Hipo piezas de taller y sus figuras geométricas.
2. **Ampliación:** el △ABC se amplía con *k* = 2 y se comparan sus lados.
3. **Las parejas:** se emparejan los lados proporcionales de dos triángulos con *k* = 3.

## Qué cambiar y dónde

| Para cambiar | Archivo |
| --- | --- |
| Medidas, razones y textos de las piezas | `js/datos.js` |
| Textos de las páginas | `index.html` |
| Colores, fondos, marcos y oscuridad | `css/estilo-referencia.css` |
| Duración de la apertura (`DURA`) | `js/apertura.js` |
| Fuerza de la vela (`PARPADEO`) | `js/luz.js` |
| Movimiento de los dragones (`VIVEZA`) | `js/dragones.js` |
| Música y efectos | `js/sonido.js` |

Lo pendiente está marcado con `TODO` en el código. En `referencias/` están las
imágenes originales que sirvieron de base; el libro no las usa al funcionar.

## Derechos

Bocón e Hipo pertenecen a *Cómo entrenar a tu dragón* (DreamWorks). Revise los
permisos antes de publicar el libro fuera del aula.
