/* Apertura del libro en un solo movimiento.
   La tapa ilustrada y tres hojas giran sobre el lomo, en 3D, mientras el libro se
   desliza al centro. Empieza calcado sobre libro-cerrado.png y termina calcado
   sobre libro-abierto.png, así que no hay saltos entre dibujos. */
const Apertura = (() => {
  // TODO(referencias): duración total en milisegundos (más alto = más lento)
  const DURA = 2500;

  const $ = s => document.querySelector(s);
  const escena = $('.apertura'), tomo = $('.volumen'), base = $('.base-cerrada'), tapa = $('.tapa');
  const hojas = [...document.querySelectorAll('.hoja')];
  const apilado = matchMedia('(max-width: 820px), (max-height: 520px)');

  /* Tapa en libro-cerrado.png (864 x 1152): esquina O y lados U (ancho) y V (alto).
     Abierta y plana ocupa, en unidades del libro, 578 x 656 desde (590, 12). */
  const O = [159, 172], U = [543.5, -25.5], V = [74.5, 762], X = 590, Y = 12, W = 578, H = 656;
  let animaciones = [], u = 1;

  // Lleva la ilustración cerrada al plano de la tapa abierta
  const det = U[0] * V[1] - U[1] * V[0];
  const aPlano = () => {
    const a = W * V[1] / det, c = -W * V[0] / det, b = -H * U[1] / det, d = H * U[0] / det;
    return `matrix(${a},${b},${c},${d},${(X - a * O[0] - c * O[1]) * u},${(Y - b * O[0] - d * O[1]) * u})`;
  };
  // Lleva ese plano a donde descansa el libro cerrado
  const enReposo = () => {
    const ancho = apilado.matches ? Math.min(escena.offsetWidth * .66, 340) / u : 520, s = ancho / 864;
    const izq = apilado.matches ? (1180 - ancho) / 2 : 621, arr = apilado.matches ? 0 : 340 - ancho * 2 / 3;
    const a = s * U[0] / W, b = s * U[1] / W, c = s * V[0] / H, d = s * V[1] / H;
    return `matrix(${a},${b},${c},${d},${(izq + s * O[0] - a * X - c * Y) * u},${(arr + s * O[1] - b * X - d * Y) * u})`;
  };

  function colocar() {
    u = escena.offsetWidth / 1180;
    if (!u) return;
    document.querySelectorAll('.cerrado-img').forEach(i => { i.style.transform = aPlano(); });
    tomo.style.transform = enReposo();
  }

  function preparar() {
    colocar();
    const anima = (el, cuadros, inicio, dura, easing) =>
      el.animate(cuadros, { delay: DURA * inicio, duration: DURA * dura, easing, fill: 'both' });
    const giro = 'cubic-bezier(.42, .02, .3, 1)';
    const gira = (el, z, inicio, dura) => anima(el, [
      { transform: `rotateY(0deg) translateZ(${z}px)` }, { transform: `rotateY(-180deg) translateZ(${z}px)` }], inicio, dura, giro);
    const luz = (el, valores, inicio, dura) => anima(el, valores.map(v => ({ filter: `brightness(${v})` })), inicio, dura, giro);

    animaciones = [
      anima(tomo, [{ transform: enReposo() }, { transform: 'matrix(1,0,0,1,0,0)' }], 0, .74, 'cubic-bezier(.5, 0, .2, 1)'),
      gira(tapa, 4, .05, .68),
      // Al levantarse, la tapa mira de frente a la vela; por dentro queda a contraluz
      luz(tapa.children[0], [1, 1.3, 1.1], .05, .68),
      luz(tapa.children[1], [.3, .34, 1], .05, .68),
      anima(base, [{ opacity: 1 }, { opacity: 0 }], .24, .24, 'ease-in-out'),
      // La tapa levantada le tapa la vela a la página derecha
      anima($('.sombra-tapa'), [{ opacity: .85 }, { opacity: .7, offset: .55 }, { opacity: 0 }], .05, .74, 'ease-in-out'),
      ...hojas.flatMap((h, i) => {
        const inicio = [.2, .27, .35][i], dura = [.6, .6, .65][i];
        return [gira(h, 3 - i, inicio, dura), luz(h.children[0], [1, .9, .5], inicio, dura), luz(h.children[1], [.4, .5, 1], inicio, dura)];
      })
    ];
    animaciones.forEach(a => a.pause());
  }

  const mover = async ritmo => {
    animaciones.forEach(a => { a.updatePlaybackRate(ritmo); a.play(); });
    await Promise.all(animaciones.map(a => a.finished));
  };

  addEventListener('resize', () => { if (!animaciones.some(a => a.playState === 'running')) { animaciones.forEach(a => a.cancel()); animaciones = []; colocar(); } });
  colocar();

  return {
    abrir: () => { animaciones.forEach(a => a.cancel()); preparar(); return mover(1); },
    async cerrar() {
      if (!animaciones.length) { preparar(); animaciones.forEach(a => a.finish()); }
      await mover(-1.35);
      animaciones.forEach(a => a.cancel());
      animaciones = [];
    }
  };
})();
