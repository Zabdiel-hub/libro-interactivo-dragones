/* Todo el sonido se genera aquí, sin archivos: música de 8 bits y efectos.
   La melodía es original, de aire nórdico (compás de 6/8, La menor); no copia la de la película.
   El navegador solo permite sonar después del primer clic. */
const Sonido = (() => {
  // TODO(referencias): fuerza de cada parte (0 a 1) y velocidad de la música
  const MUSICA_MAX = .5, EFECTOS = .3;
  const CORCHEA = .235;                       // segundos por corchea; más alto = más lenta

  const guardado = (clave, si) => { try { return localStorage.getItem(clave) ?? si; } catch { return si; } };
  const guardar = (clave, v) => { try { localStorage.setItem(clave, v); } catch { /* sin memoria: no importa */ } };
  let volumen = Math.min(1, Math.max(0, Number(guardado('volumen-musica', .35)) || 0)), mudo = guardado('mudo', '0') === '1';
  let ctx, maestro, musica, efectos, pulso;

  function encender() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const canal = (v, salida) => { const g = ctx.createGain(); g.gain.value = v; g.connect(salida); return g; };
    const limite = ctx.createDynamicsCompressor(); limite.connect(ctx.destination);
    maestro = canal(mudo ? 0 : 1, limite);
    efectos = canal(EFECTOS, maestro);
    musica = canal(0, maestro); musica.gain.setTargetAtTime(volumen * MUSICA_MAX, ctx.currentTime, 1.2);   // entra poco a poco
    // Onda de pulso al 25 %, el timbre clásico de las consolas de 8 bits
    const N = 24, re = new Float32Array(N), im = new Float32Array(N);
    for (let n = 1; n < N; n++) re[n] = 2 / (n * Math.PI) * Math.sin(Math.PI * n * .25);
    pulso = ctx.createPeriodicWave(re, im);
    componer();
  }

  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function nota(destino, onda, f, t, dura, fuerza, ataque = .008) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    if (onda === 'pulso') o.setPeriodicWave(pulso); else o.type = onda;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(fuerza, t + ataque);
    g.gain.setTargetAtTime(fuerza * .55, t + ataque, dura * .3);
    g.gain.setTargetAtTime(0, t + dura * .82, .03);
    o.connect(g).connect(destino); o.start(t); o.stop(t + dura + .2);
    return o;
  }

  /* ---------- Música ---------- */
  // Cada compás: [acorde, melodía]. Melodía = pares nota MIDI : corcheas (suman 6)
  const A = [
    ['Am', '69:2 71:1 72:3'], ['Am', '76:2 74:1 72:2 71:1'], ['G', '71:2 74:1 79:3'], ['G', '74:3 71:2 69:1'],
    ['F', '72:2 69:1 77:3'], ['C', '76:2 74:1 72:3'], ['G', '74:2 72:1 71:2 67:1'], ['Am', '69:6']];
  const B = [
    ['C', '79:3 76:2 72:1'], ['G', '74:2 76:1 74:3'], ['Am', '81:3 79:2 76:1'], ['Em', '71:2 74:1 76:3'],
    ['F', '77:2 76:1 72:3'], ['C', '79:2 76:1 74:2 72:1'], ['G', '71:3 74:3'], ['Am', '69:6']];
  const PUENTE = ['Am', 'F', 'C', 'G'].map(a => [a, '']);      // respiro sin melodía
  const CANCION = [...PUENTE, ...A, ...A, ...B, ...A];
  const ACORDES = { Am: [45, 57, 60, 64], G: [43, 55, 59, 62], F: [41, 53, 57, 60], C: [48, 55, 60, 64], Em: [40, 55, 59, 64] };

  function componer() {
    const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 2600; filtro.connect(musica);
    const eco = ctx.createDelay(1), vuelve = ctx.createGain(), sale = ctx.createGain();
    eco.delayTime.value = CORCHEA * 1.5; vuelve.gain.value = .32; sale.gain.value = .3;
    eco.connect(vuelve).connect(eco); eco.connect(sale).connect(filtro);
    const solista = ctx.createGain(); solista.connect(filtro); solista.connect(eco);
    let compas = 0, t = ctx.currentTime + .15;
    const llenar = () => {
      if (ctx.state !== 'running') return;
      if (t < ctx.currentTime) t = ctx.currentTime + .1;       // tras una pausa, retoma sin amontonar notas
      while (t < ctx.currentTime + .7) {
        const [acorde, melodia] = CANCION[compas % CANCION.length], [bajo, a, b, c] = ACORDES[acorde];
        nota(filtro, 'triangle', hz(bajo), t, CORCHEA * 2.8, .34);
        nota(filtro, 'triangle', hz(bajo + 12), t + CORCHEA * 3, CORCHEA * 2.6, .2);
        [a, b, c, b + 12, c, b].forEach((m, i) => nota(filtro, 'pulso', hz(m), t + i * CORCHEA, CORCHEA * .8, .055));
        let x = t;
        for (const par of melodia.split(' ').filter(Boolean)) {
          const [m, largo] = par.split(':').map(Number), dura = largo * CORCHEA;
          const o = nota(solista, 'pulso', hz(m), x, dura * .96, .15, .02);
          if (largo > 2) {                                     // vibrato en las notas largas
            const v = ctx.createOscillator(), g = ctx.createGain(); v.frequency.value = 5; g.gain.value = hz(m) * .005;
            v.connect(g).connect(o.frequency); v.start(x + .2); v.stop(x + dura + .1);
          }
          x += dura;
        }
        tambor(filtro, t, .3); tambor(filtro, t + CORCHEA * 3, .15);
        t += CORCHEA * 6; compas++;
      }
    };
    llenar(); setInterval(llenar, 150);
    ctx.addEventListener('statechange', llenar);
  }
  function tambor(destino, t, fuerza) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(48, t + .16);
    g.gain.setValueAtTime(fuerza, t); g.gain.exponentialRampToValueAtTime(.001, t + .28);
    o.connect(g).connect(destino); o.start(t); o.stop(t + .3);
  }

  /* ---------- Efectos ---------- */
  function efecto(tipo) {
    encender();
    if (!ctx) return;
    const t = ctx.currentTime + .01;
    if (tipo === 'elegir') nota(efectos, 'pulso', hz(76), t, .07, .4);
    if (tipo === 'bien') [72, 76, 79, 84].forEach((m, i) => nota(efectos, 'pulso', hz(m), t + i * .075, i === 3 ? .3 : .08, .55));
    if (tipo === 'final') [67, 72, 76, 79, 76, 79, 84].forEach((m, i) => { nota(efectos, 'pulso', hz(m), t + i * .1, i === 6 ? .6 : .1, .5); if (i === 6) nota(efectos, 'triangle', hz(m - 12), t + i * .1, .6, .6); });
    if (tipo === 'error') [[52, 0], [46, .13]].forEach(([m, s]) => nota(efectos, 'pulso', hz(m), t + s, .16, .6));
  }

  /* ---------- Controles ---------- */
  const boton = document.querySelector('#mudo'), barra = document.querySelector('#volumen');
  const pintar = () => { boton.setAttribute('aria-pressed', mudo); boton.title = mudo ? 'Activar el sonido' : 'Silenciar todo'; };
  barra.value = Math.round(volumen * 100); pintar();
  barra.addEventListener('input', () => {
    volumen = barra.value / 100; guardar('volumen-musica', volumen); encender();
    if (ctx) { musica.gain.cancelScheduledValues(ctx.currentTime); musica.gain.setTargetAtTime(volumen * MUSICA_MAX, ctx.currentTime, .05); }
  });
  boton.addEventListener('click', () => {
    mudo = !mudo; guardar('mudo', mudo ? '1' : '0'); pintar(); encender();
    if (ctx) maestro.gain.setTargetAtTime(mudo ? 0 : 1, ctx.currentTime, .03);
  });
  document.querySelector('#abrir').addEventListener('click', encender);
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

  // nivel(): para comprobar el volumen real que sale (pruebas)
  function nivel(cual = 'maestro') {
    if (!ctx) return null;
    const nodo = { maestro, musica, efectos }[cual], a = ctx.createAnalyser(); a.fftSize = 2048; nodo.connect(a);
    return { leer() { const d = new Float32Array(2048); a.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, x) => s + x * x, 0) / 2048); }, estado: ctx.state };
  }
  return { efecto, nivel };
})();
