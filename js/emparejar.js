/* ---------- Escena 3: emparejar los lados correspondientes ----------
   Se elige un lado de un triángulo y luego su correspondiente en el otro.
   Las medidas y la razón se cambian en DATOS.parejas (js/datos.js). */
(() => {
  const { lados, k: K } = DATOS.parejas;
  const NOMBRES = ['DE', 'EF', 'FD'];
  const IMAGEN = { DE: 'MN', EF: 'NP', FD: 'PM' };        // D↔M, E↔N, F↔P
  const COLORES = ['ab', 'bc', 'ca'];                     // 1.ª pareja roja, 2.ª azul, 3.ª verde
  const num = n => n.toLocaleString('es-CR', { maximumFractionDigits: 2 });
  const espera = ms => new Promise(r => setTimeout(r, ms));

  const svg = document.querySelector('#parejas'), veredicto = document.querySelector('#veredicto');
  const filas = document.querySelector('#razones'), pista = document.querySelector('#pista-parejas');
  const final = document.querySelector('#fin-parejas');

  // Desigualdad triangular: multiplicar por K > 0 la conserva, así que basta comprobar el pequeño
  const suma = NOMBRES.reduce((s, n) => s + lados[n], 0);
  const falla = NOMBRES.find(n => !(lados[n] > 0 && lados[n] < suma - lados[n]));
  if (falla || !(K > 0)) {
    const motivo = falla ? `Con esas medidas no se forma un triángulo: ${falla} debe ser menor que la suma de los otros dos lados.` : 'La razón k debe ser mayor que 0.';
    console.error(motivo);
    svg.closest('.lienzo').innerHTML = `<p class="globo slot-marco"><strong>Revise DATOS.parejas en js/datos.js.</strong> ${motivo}</p>`;
    return;
  }

  /* Los dos triángulos a la misma escala. El grande va girado para que haya que
     fijarse en las medidas y no solo en la posición. */
  const fx = lados.EF, dx = (lados.DE ** 2 + lados.EF ** 2 - lados.FD ** 2) / (2 * lados.EF), dy = Math.sqrt(lados.DE ** 2 - dx ** 2);
  const GIRO = 162 * Math.PI / 180, ESCALA = 372 / (Math.abs(Math.cos(GIRO)) * lados.EF * K);
  const base = [[dx, -dy], [0, 0], [fx, 0]];
  const situar = (k, giro, izquierda, arriba) => {
    const p = base.map(([x, y]) => [(x * Math.cos(giro) - y * Math.sin(giro)) * k * ESCALA, (x * Math.sin(giro) + y * Math.cos(giro)) * k * ESCALA]);
    const x0 = Math.min(...p.map(q => q[0])), y0 = Math.min(...p.map(q => q[1]));
    return p.map(([x, y]) => [x - x0 + izquierda, y - y0 + arriba]);
  };
  const chico = situar(1, 0, 26, 30), bajo = Math.max(...chico.map(p => p[1]));
  const grande = situar(K, GIRO, 34, bajo + 54);
  svg.setAttribute('viewBox', `0 0 440 ${Math.max(...grande.map(p => p[1])) + 34}`);

  function triangulo(v, letras, k) {
    const G = [0, 1].map(i => (v[0][i] + v[1][i] + v[2][i]) / 3);
    const afuera = (p, d) => { const l = Math.hypot(p[0] - G[0], p[1] - G[1]); return [p[0] + (p[0] - G[0]) / l * d, p[1] + (p[1] - G[1]) / l * d]; };
    let s = `<polygon class="relleno" points="${v.join(' ')}"/>`;
    // 1, 2 y 3 arcos: ángulos congruentes. Son la pista para reconocer los lados
    v.forEach((o, i) => {
      const dir = q => { const l = Math.hypot(q[0] - o[0], q[1] - o[1]); return [(q[0] - o[0]) / l, (q[1] - o[1]) / l]; };
      const a = dir(v[(i + 1) % 3]), b = dir(v[(i + 2) % 3]);
      for (let n = 0; n <= i; n++) {
        const r = 13 + n * 4;
        s += `<path class="angulo" d="M${o[0] + a[0] * r} ${o[1] + a[1] * r}A${r} ${r} 0 0 ${a[0] * b[1] - a[1] * b[0] > 0 ? 1 : 0} ${o[0] + b[0] * r} ${o[1] + b[1] * r}"/>`;
      }
    });
    NOMBRES.forEach((n, i) => {
      const p = v[i], q = v[(i + 1) % 3], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      let nor = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
      if ((m[0] - G[0]) * nor[0] + (m[1] - G[1]) * nor[1] < 0) nor = nor.map(c => -c);
      const nombre = k === 1 ? n : IMAGEN[n], largo = lados[n] * k, linea = `x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"`;
      s += `<g class="lado" role="button" tabindex="0" aria-pressed="false" data-par="${n}" data-grande="${k === 1 ? '' : 1}" data-nombre="${nombre}" data-largo="${largo}"
          aria-label="Lado ${nombre}, ${num(largo)} centímetros">
        <line class="toque" ${linea}/><line ${linea}/>
        <text class="medida" x="${m[0] + nor[0] * 17}" y="${m[1] + nor[1] * 17 + 6}">${num(largo)}</text></g>`;
    });
    v.forEach((p, i) => { const [x, y] = afuera(p, 15); s += `<text class="vertice" x="${x}" y="${y + 6}">${letras[i]}</text>`; });
    return s;
  }

  let elegido = null, listas = 0, ocupado = false;

  function decir(tipo, html) { veredicto.className = `veredicto slot-marco ${tipo}`; veredicto.innerHTML = html; }

  function reiniciar() {
    elegido = null; listas = 0; ocupado = false;
    svg.innerHTML = triangulo(chico, 'DEF', 1) + triangulo(grande, 'MNP', K);
    filas.innerHTML = '';
    for (let i = 0; i < 3; i++) filas.insertAdjacentHTML('beforeend', `<li class="division vacia"><div class="barra"><span>?</span></div><div class="cuenta"><span class="cociente">?</span></div></li>`);
    final.hidden = true; pista.hidden = false;
    decir('', 'Elija un lado.');
  }

  const marcar = (g, i) => { g.classList.add('marcado', `lado-${COLORES[i]}`); g.setAttribute('aria-pressed', 'true'); };
  const soltar = g => { g.classList.remove('marcado', ...COLORES.map(c => `lado-${c}`)); g.setAttribute('aria-pressed', 'false'); };

  function anotar(par, i) {
    const chica = lados[par], gran = chica * K, copias = Number.isInteger(K) ? K : 1;
    filas.children[i].outerHTML = `<li class="division lado-${COLORES[i]} resuelta">
      <div aria-hidden="true">
        <div class="barra" style="--cm:${chica}"><span>${num(chica)}</span></div>
        <div class="barra imagen" style="--cm:${gran}">${`<span>${num(gran / copias)}</span>`.repeat(copias)}</div>
      </div>
      <div class="cuenta"><span class="solo-lector">${IMAGEN[par]} entre ${par} es igual a ${num(K)}</span>
        <span class="frac" aria-hidden="true"><i>${IMAGEN[par]}</i><i>${par}</i></span><span aria-hidden="true">=</span>
        <span class="frac" aria-hidden="true"><span>${num(gran)}</span><span>${num(chica)}</span></span><span aria-hidden="true">=</span>
        <span class="cociente" aria-hidden="true">${num(K)}</span></div></li>`;
  }

  async function tocar(g) {
    if (ocupado || g.classList.contains('listo')) return;
    // Primer clic, o cambio de idea dentro del mismo triángulo
    if (!elegido || elegido.dataset.grande === g.dataset.grande) {
      const mismo = elegido === g;
      if (elegido) soltar(elegido);
      elegido = mismo ? null : g;
      Sonido.efecto('elegir');
      if (mismo) return decir('', 'Elija un lado.');
      marcar(g, listas);
      return decir('', `<i>${g.dataset.nombre}</i> = ${num(+g.dataset.largo)}. ¿Con cuál se corresponde?`);
    }
    const [peq, gra] = g.dataset.grande ? [elegido, g] : [g, elegido];
    const cuenta = `${num(+gra.dataset.largo)} ÷ ${num(+peq.dataset.largo)} = ${num(gra.dataset.largo / peq.dataset.largo)}`;
    const exacta = Math.abs(gra.dataset.largo / peq.dataset.largo * 100 % 1) < 1e-9;
    if (peq.dataset.par === gra.dataset.par) {
      marcar(g, listas);
      [peq, gra].forEach(l => { l.classList.add('listo'); l.setAttribute('aria-disabled', 'true'); });
      anotar(peq.dataset.par, listas++);
      elegido = null;
      decir('bien', `<b>✓ ¡Aprobado!</b> ${cuenta}`);
      Sonido.efecto(listas === 3 ? 'final' : 'bien');
      if (listas === 3) {
        ocupado = true;
        await espera(900);
        pista.hidden = true; final.hidden = false; ocupado = false;
      }
    } else {
      ocupado = true;
      g.classList.add('error');
      decir('mal', `<b>✗ Error.</b> ${exacta ? cuenta : cuenta.replace('=', '≈')}, no ${num(K)}.`);
      Sonido.efecto('error');
      await espera(1100);
      g.classList.remove('error');
      ocupado = false;                                    // el primer lado sigue elegido
    }
  }

  svg.addEventListener('click', e => { const g = e.target.closest('.lado'); if (g) tocar(g); });
  svg.addEventListener('keydown', e => {
    const g = e.target.closest('.lado');
    if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tocar(g); }
  });
  document.querySelector('#otra-vez').addEventListener('click', reiniciar);
  reiniciar();
})();
