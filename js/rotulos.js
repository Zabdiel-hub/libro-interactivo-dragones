/* Rótulos de trazo recto, inspirados en los títulos rúnicos de la referencia
   pero legibles. Uso: <span data-rotulo="Texto"></span>
   TODO(referencias): si se elige una tipografía definitiva, borrar este archivo. */
(() => {
  // Cada letra: líneas separadas por "|", en una caja de 14 de alto.
  const LETRAS = {
    A: '0,14 4,0 8,14|2,9 6,9', B: '0,0 0,14 7,11 1,7 6,3 0,0', C: '7,1 0,7 7,13',
    D: '0,0 0,14 8,7 0,0', E: '7,0 0,1 0,13 7,14|0,7 5,7', F: '0,14 0,1 7,0|0,7 5,6',
    G: '7,1 0,7 7,13 7,8 4,8', H: '0,0 0,14|8,0 8,14|0,6 8,8', I: '0,0 0,14',
    J: '6,0 6,14 0,10', K: '0,0 0,14|7,0 0,7 7,14', L: '0,0 0,14 6,12',
    M: '0,14 0,0 4.5,7 9,0 9,14', N: '0,14 0,0 8,14 8,0', O: '4,0 8,7 4,14 0,7 4,0',
    P: '0,14 0,0 7,4 0,8', Q: '4,0 8,7 4,14 0,7 4,0|4,9 8,14', R: '0,14 0,0 7,4 0,8 7,14',
    S: '7,0 0,4 7,9 0,14', T: '0,1 8,0|4,1 4,14', U: '0,0 0,12 4,14 8,12 8,0',
    V: '0,0 4,14 8,0', W: '0,0 2,14 5,5 8,14 10,0', X: '0,0 8,14|8,0 0,14',
    Y: '0,0 4,6 8,0|4,6 4,14', Z: '0,1 7,0 0,14 7,13'
  };

  document.querySelectorAll('[data-rotulo]').forEach(el => {
    let x = 0, d = '';
    for (const original of el.dataset.rotulo.toUpperCase()) {
      if (original === ' ') { x += 6; continue; }
      const [base, marca] = original.normalize('NFD');
      const lineas = LETRAS[base].split('|').map(l => l.split(' ').map(p => p.split(',').map(Number)));
      const ancho = Math.max(...lineas.flat().map(p => p[0]));
      if (marca) lineas.push(marca === '\u0303' ? [[1, -3], [7, -4]] : [[ancho / 2, -2.5], [ancho / 2 + 3, -5]]);
      d += lineas.map(l => 'M' + l.map(([a, b]) => `${a + x} ${b}`).join('L')).join('');
      x += ancho + 4;
    }
    el.innerHTML = `<span class="solo-lector">${el.dataset.rotulo}</span>
      <svg class="rotulo" viewBox="-1.5 -1.5 ${x - 1} 17" aria-hidden="true"><path d="${d}"/></svg>`;
  });
})();
