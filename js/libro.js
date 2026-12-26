/* Apertura del libro y paso de página.
   Para añadir un acto: crear dos <section class="pagina izq|der" data-doble="3">
   en index.html. El resto se ajusta solo. */
(() => {
  const libro = document.querySelector('.libro');
  const paginas = [...document.querySelectorAll('.pagina')];
  const total = Math.max(...paginas.map(p => +p.dataset.doble));
  const atras = document.querySelector('#atras');
  const adelante = document.querySelector('#adelante');
  const progreso = document.querySelector('#progreso');
  const abrir = document.querySelector('#abrir');
  const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
  const apilado = matchMedia('(max-width: 820px), (max-height: 520px)');
  const espera = ms => new Promise(r => setTimeout(r, sinMovimiento.matches ? 0 : ms));

  const imagenes = Promise.allSettled([
    ...document.querySelectorAll('.tomo-abierto, .apertura img, .pagina img'),
    ...['mesa', 'pagina-izq', 'pagina-der', 'guarda-izq', 'guarda-der'].map(n => Object.assign(new Image(), { src: `img/${n}.jpg` }))
  ].map(i => i.decode()));

  let actual = 0;          // 0 = guardas ilustradas; 1..n = escenas
  let ocupado = false;

  const lado = (doble, clase) => paginas.find(p => +p.dataset.doble === doble && p.classList.contains(clase));

  // Orden de lectura: izquierda y luego derecha, de arriba abajo
  for (let d = 0; d <= total; d++) {
    document.querySelectorAll(`[data-doble="${d}"] .paso`).forEach((el, i) => el.style.setProperty('--orden', i));
  }

  function mostrar(doble) {
    paginas.forEach(p => { p.hidden = +p.dataset.doble !== doble; p.inert = false; p.style.zIndex = ''; });
    actual = doble;
    progreso.textContent = doble ? `Escena ${doble} de ${total}` : 'Guardas del libro';
    atras.textContent = doble ? '← Anterior' : '← Cerrar';
    adelante.disabled = doble === total;
    adelante.textContent = doble === total ? 'Continuará…' : 'Pasar página →';
  }

  async function girar(destino) {
    const avanza = destino > actual;
    const sale = lado(actual, avanza ? 'der' : 'izq');
    const entra = lado(destino, avanza ? 'izq' : 'der');
    const debajo = lado(destino, avanza ? 'der' : 'izq');
    [entra, debajo].forEach(p => { p.hidden = false; p.inert = true; p.classList.add('leyendo'); });
    const lectura = [entra, debajo].flatMap(p => p.getAnimations({ subtree: true }).filter(a => a.animationName === 'aparecer'));
    lectura.forEach(a => { a.pause(); a.currentTime = 0; });
    const leer = () => lectura.forEach(a => a.play());

    if (!sinMovimiento.matches && !apilado.matches) {
      sale.style.zIndex = entra.style.zIndex = 2;
      const s = avanza ? -1 : 1, opciones = { duration: 1050, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'both' };
      const sombra = (p, cuadros) => p.animate(cuadros.map(opacity => ({ opacity })), { ...opciones, pseudoElement: '::after' });
      const giros = [
        sale.animate([{ transform: 'rotateY(0)' }, { transform: `rotateY(${180 * s}deg)` }], opciones),
        entra.animate([{ transform: `rotateY(${-180 * s}deg)` }, { transform: 'rotateY(0)' }], opciones),
        sombra(sale, [0, .6]), sombra(entra, [.6, 0]), sombra(debajo, [.45, 0])
      ];
      // El texto empieza a aparecer con la hoja a medio caer, sin pausa en blanco
      await espera(520);
      leer();
      await espera(560);
      giros.forEach(g => g.cancel());
    }
    mostrar(destino);
    if (sinMovimiento.matches || apilado.matches) leer();
    if (apilado.matches) scrollTo(0, 0);
  }

  async function ir(destino) {
    if (ocupado || destino > total) return;
    ocupado = true;
    if (destino < 0) {
      libro.dataset.estado = 'abriendo';
      if (!sinMovimiento.matches) await Apertura.cerrar();
      libro.dataset.estado = 'cerrado';
      await espera(100);
      abrir.focus({ preventScroll: true });
    } else {
      await girar(destino);
    }
    ocupado = false;
  }

  abrir.addEventListener('click', async () => {
    if (ocupado) return;
    ocupado = true;
    await imagenes;          // todo decodificado antes de mover nada: evita tirones
    mostrar(0);
    libro.dataset.estado = 'abriendo';
    if (!sinMovimiento.matches) await Apertura.abrir();
    libro.dataset.estado = 'abierto';
    await espera(250);       // el libro se queda en los dragones hasta pasar la página
    ocupado = false;
    adelante.focus({ preventScroll: true });
  });

  atras.addEventListener('click', () => ir(actual - 1));
  adelante.addEventListener('click', () => ir(actual + 1));
  addEventListener('keydown', e => {
    if (libro.dataset.estado !== 'abierto') return;
    if (e.target.matches('input')) return;      // las flechas mueven el volumen, no la hoja
    if (e.key === 'ArrowRight') ir(actual + 1);
    if (e.key === 'ArrowLeft') ir(actual - 1);
  });

  mostrar(0);
})();
