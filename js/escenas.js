/* ---------- Escena 1: piezas del banco ---------- */
(() => {
  const nota = document.querySelector('#nota-pieza');
  const botones = document.querySelectorAll('.pieza');
  botones.forEach(b => b.addEventListener('click', () => {
    botones.forEach(o => o.setAttribute('aria-pressed', o === b));
    nota.innerHTML = DATOS.piezas[b.dataset.pieza];
  }));
})();

/* ---------- Escena 2: ampliación ---------- */
(() => {
  const { lados, k: K } = DATOS;
  const NOMBRES = ['AB', 'BC', 'CA'];
  const num = n => n.toLocaleString('es-CR', { maximumFractionDigits: 2 });
  const primas = s => [...s].map(c => c + '′').join('');

  const svg = document.querySelector('#dibujo');
  const boton = document.querySelector('#aplicar');
  const panel = document.querySelector('#panel-divisiones');
  const lista = document.querySelector('#divisiones');
  const aviso = document.querySelector('#aviso-k');

  // Desigualdad triangular: cada lado debe ser menor que la suma de los otros dos.
  // k > 0 la conserva, porque k·a < k·b + k·c equivale a a < b + c.
  const falla = NOMBRES.find(n => !(lados[n] > 0 && lados[n] < NOMBRES.reduce((s, m) => s + lados[m], 0) - lados[n]));
  if (falla || !(K > 0)) {
    const motivo = falla
      ? `Con ${NOMBRES.map(n => `${n} = ${num(lados[n])}`).join(', ')} no se forma un triángulo: ${falla} debe ser positivo y menor que la suma de los otros dos lados.`
      : 'La razón k debe ser mayor que 0.';
    console.error(motivo);
    svg.closest('.lienzo').innerHTML = `<p class="globo slot-marco"><strong>Revise js/datos.js.</strong> ${motivo}</p>`;
    panel.hidden = true;
    return;
  }

  // Triángulo a escala real construido con los tres lados, B en el origen
  const ax = (lados.AB ** 2 + lados.BC ** 2 - lados.CA ** 2) / (2 * lados.BC);
  const ay = Math.sqrt(lados.AB ** 2 - ax ** 2);
  const ANCHO = 440, X0 = 24, Y_A = 24;
  const ESCALA = Math.min((ANCHO - 2 * X0) / (lados.BC * K), 320 / (ay * (1 + K)));   // px por cm
  const base1 = Y_A + ay * ESCALA;                    // línea BC
  const base2 = base1 + 42 + ay * K * ESCALA;         // línea B'C'
  svg.setAttribute('viewBox', `0 0 ${ANCHO} ${base2 + 26}`);

  const vertices = (k, base) => ({
    A: [X0 + ax * k * ESCALA, base - ay * k * ESCALA], B: [X0, base], C: [X0 + lados.BC * k * ESCALA, base]
  });

  function triangulo(k, base, prima, conTexto = true) {
    const v = vertices(k, base), G = [0, 1].map(i => (v.A[i] + v.B[i] + v.C[i]) / 3);
    const dir = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; };
    let s = `<polygon class="relleno" points="${Object.values(v).join(' ')}"/>`;

    // Arcos: 1, 2 y 3 marcas identifican ángulos congruentes; no cambian con k
    [['A', 'B', 'C'], ['B', 'C', 'A'], ['C', 'A', 'B']].forEach(([o, p, q], i) => {
      const a = dir(v[o], v[p]), b = dir(v[o], v[q]);
      for (let n = 0; n <= i; n++) {
        const r = 17 + n * 4.5;
        s += `<path class="angulo" d="M${v[o][0] + a[0] * r} ${v[o][1] + a[1] * r}A${r} ${r} 0 0 ${a[0] * b[1] - a[1] * b[0] > 0 ? 1 : 0} ${v[o][0] + b[0] * r} ${v[o][1] + b[1] * r}"/>`;
      }
    });

    NOMBRES.forEach(n => {
      const p = v[n[0]], q = v[n[1]], u = dir(p, q), largo = lados[n] * k;
      let normal = [-u[1], u[0]];
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      if ((m[0] - G[0]) * normal[0] + (m[1] - G[1]) * normal[1] < 0) normal = normal.map(c => -c);
      // Una marca por centímetro, para poder contar
      let marcas = '';
      for (let c = 1; c < largo - .01; c++) {
        const x = p[0] + u[0] * c * ESCALA, y = p[1] + u[1] * c * ESCALA;
        marcas += `M${x} ${y}l${-normal[0] * 8} ${-normal[1] * 8}`;
      }
      const vertical = n === 'BC';
      const sep = vertical ? 20 : 12;
      s += `<g data-lado="${n}" class="lado-${n.toLowerCase()}"><path class="marcas" d="${marcas}"/>
        <line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`;
      if (conTexto) s += `<text class="medida" x="${m[0] + normal[0] * sep}" y="${m[1] + normal[1] * sep}"
        style="text-anchor:${vertical ? 'middle' : normal[0] < 0 ? 'end' : 'start'}">${num(Math.round(largo * 10) / 10)}</text>`;
      s += '</g>';
    });

    const t = prima ? '′' : '';
    return s + `<text class="vertice" x="${v.A[0]}" y="${v.A[1] - 8}">A${t}</text>
      <text class="vertice" x="${v.B[0] - 8}" y="${v.B[1] + 19}">B${t}</text>
      <text class="vertice" x="${v.C[0] + 6}" y="${v.C[1] + 19}">C${t}</text>`;
  }

  svg.innerHTML = `<g>${triangulo(1, base1, false)}</g><g id="copia"></g>
    <text class="lectura-k" x="${(X0 + lados.BC * ESCALA + ANCHO) / 2}" y="${base1 - 56}"><tspan font-style="italic">k</tspan> = <tspan id="valor-k">1</tspan></text>`;
  const copia = svg.querySelector('#copia'), valorK = svg.querySelector('#valor-k');

  // t va de 0 (copia encima de ABC) a 1 (A'B'C' con la razón K)
  function dibujarCopia(t) {
    const k = 1 + (K - 1) * t;
    copia.innerHTML = t ? triangulo(k, base1 + (base2 - base1) * t, true, t === 1) : '';
    valorK.textContent = num(Math.round(k * 10) / 10);
  }

  function dibujarDivisiones(aplicado) {
    panel.className = aplicado ? 'aplicado' : 'sin-aplicar';
    lista.innerHTML = NOMBRES.map((n, fila) => {
      const original = lados[n], imagen = original * K;
      // La barra de la imagen se arma con copias de la original (solo si K es entero)
      const copias = Number.isInteger(K) ? K : 1;
      return `<li class="division lado-${n.toLowerCase()}" data-lado="${n}" style="--fila:${fila}">
        <div aria-hidden="true">
          <div class="barra" style="--cm:${original}"><span>${n} = ${num(original)}</span></div>
          <div class="barra imagen" style="--cm:${imagen}">${Array.from({ length: copias },
            () => `<span>${aplicado ? num(imagen / copias) : primas(n)}</span>`).join('')}</div>
        </div>
        <div class="cuenta"><span class="solo-lector">${primas(n)} entre ${n}: ${aplicado ? `${num(imagen)} entre ${num(original)} es igual a ${num(K)}` : 'sin calcular'}</span>
          <span class="frac" aria-hidden="true"><i>${primas(n)}</i><i>${n}</i></span><span aria-hidden="true">=</span>
          <span class="frac" aria-hidden="true"><span>${aplicado ? num(imagen) : '?'}</span><span>${num(original)}</span></span><span aria-hidden="true">=</span>
          <span class="cociente" aria-hidden="true">${aplicado ? num(imagen / original) : '?'}</span></div>
      </li>`;
    }).join('');
    document.querySelector('#antes').hidden = aplicado;
    document.querySelector('#despues').hidden = !aplicado;
  }

  let aplicado = false;
  boton.addEventListener('click', () => {
    aplicado = !aplicado;
    boton.textContent = aplicado ? 'Volver a k = 1' : `Aplicar k = ${num(K)}`;
    boton.classList.toggle('discreto', aplicado);
    if (!aplicado) { dibujarCopia(0); dibujarDivisiones(false); aviso.textContent = ''; return; }

    const dura = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 1600;
    const inicio = performance.now();
    boton.disabled = true;
    (function cuadro(ahora) {
      const t = Math.min(1, Math.max(0, (ahora - inicio) / dura));
      dibujarCopia(t === 1 ? 1 : t * t * (3 - 2 * t));
      if (t < 1) return requestAnimationFrame(cuadro);
      boton.disabled = false;
      dibujarDivisiones(true);
      aviso.textContent = `Triángulo A′B′C′ creado. Sus lados miden ${NOMBRES.map(n => num(lados[n] * K)).join(', ')} centímetros.`;
    })(inicio);
  });

  // Al señalar una división se resaltan sus dos lados en el dibujo
  const enfocar = n => {
    svg.classList.toggle('con-foco', !!n);
    svg.querySelectorAll('[data-lado]').forEach(g => g.classList.toggle('foco', g.dataset.lado === n));
  };
  lista.addEventListener('pointerover', e => enfocar(e.target.closest('.division')?.dataset.lado));
  lista.addEventListener('pointerleave', () => enfocar(null));

  boton.textContent = `Aplicar k = ${num(K)}`;
  dibujarCopia(0);
  dibujarDivisiones(false);
})();
