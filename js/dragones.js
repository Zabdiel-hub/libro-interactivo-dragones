/* Los dibujos cobran vida: la tarjeta gráfica deforma suavemente la lámina
   alrededor de unas "articulaciones" (alas, cuellos, colas, respiración).
   Uso: <canvas data-lamina="guardaIzq"></canvas>
   Si no hay WebGL se ve el dibujo quieto. */
(() => {
  // TODO(referencias): 1 = movimiento sutil; subir o bajar a gusto
  const VIVEZA = 1;

  /* Cada articulación, en píxeles de la lámina:
     [pivote x, y,  centro x, y,  radio x, y,  giro (rad), estirón vertical,  ritmo, desfase] */
  const LAMINAS = {
    guardaIzq: { ancho: 532, alto: 634, huesos: [
      [382, 216, 445, 244, 95, 112,  .050, 0,    1.1, 0.0],   // cabeza grande
      [190, 304, 290, 304, 112, 60,  .055, 0,     .9, 1.2],   // cola grande
      [250, 200, 250, 169, 125, 90,  0,    .022, 1.5, 0.4],   // respiración
      [330, 424, 275, 384, 112, 72,  .080, 0,    2.1, 0.0],   // ala izquierda
      [365, 464, 435, 484, 88, 112, -.080, 0,    2.1, 0.0],   // ala derecha
      [330, 454, 328, 439, 58, 58,   .045, 0,    1.3, 2.0],   // cabeza pequeña
      [285, 514, 235, 474, 58, 72,   .075, 0,    1.6, 0.8]    // cola pequeña
    ] },
    guardaDer: { ancho: 532, alto: 634, huesos: [
      [128, 154,  90, 139, 62, 60,   .055, 0,    1.2, 0.0],
      [168, 149, 193, 134, 52, 48,   .090, 0,    1.7, 0.6],
      [348, 139, 293, 144, 68, 88,   .100, 0,    2.2, 1.0],
      [393, 139, 438, 144, 62, 92,  -.100, 0,    2.2, 1.0],
      [373, 179, 378, 144, 46, 55,   .045, 0,    1.1, 2.1],
      [ 70, 359,  68, 324, 66, 55,   0,    .050, 1.9, 0.3],
      [268, 324, 233, 309, 76, 86,   .050, 0,    1.0, 1.5],
      [348, 334, 398, 299, 72, 60,   .085, 0,    1.5, 0.2],
      [113, 534, 113, 464, 102, 96,  0,    .032, 1.4, 1.1],
      [ 78, 434,  63, 409, 46, 46,   .110, 0,    2.4, 0.0],
      [143, 434, 173, 409, 46, 46,  -.110, 0,    2.4, 0.0],
      [328, 464, 253, 499, 98, 84,   .050, 0,    1.8, 0.5],
      [398, 464, 433, 474, 52, 62,   .070, 0,    1.2, 0.9],
      [208, 554, 178, 554, 72, 46,   .070, 0,    1.4, 2.4]
    ] }
  };
  const MAX = 14;

  const VERTICES = `attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
  const FRAGMENTOS = `precision highp float;
    varying vec2 v; uniform sampler2D lamina; uniform vec2 tam;
    uniform vec4 pc[${MAX}]; uniform vec4 rg[${MAX}];       // pivote+centro, radio+giro+estirón (ya con el tiempo aplicado)
    void main(){
      vec2 q = v * tam, d = vec2(0.);
      for (int i = 0; i < ${MAX}; i++) {
        vec2 r = rg[i].xy; if (r.x < 1.) break;
        float peso = 1. - smoothstep(.2, 1., length((q - pc[i].zw) / r));
        vec2 u = q - pc[i].xy;
        d += peso * (vec2(-u.y, u.x) * rg[i].z + vec2(0., u.y * rg[i].w));
      }
      gl_FragColor = texture2D(lamina, (q + d) / tam);
    }`;

  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const libro = document.querySelector('.libro');

  function preparar(lienzo) {
    const datos = LAMINAS[lienzo.dataset.lamina];
    const gl = lienzo.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
    const imagen = new Image();
    const estado = { visible: false, listo: false, nuevo: true, dibujar() {} };
    imagen.src = TEXTURAS[lienzo.dataset.lamina];

    if (!gl) {                                 // respaldo sin movimiento
      lienzo.width = datos.ancho; lienzo.height = datos.alto;
      imagen.decode().then(() => lienzo.getContext('2d').drawImage(imagen, 0, 0));
      return estado;
    }

    const programa = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, FRAGMENTOS]].forEach(([tipo, codigo]) => {
      const s = gl.createShader(tipo); gl.shaderSource(s, codigo); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(programa, s);
    });
    gl.linkProgram(programa); gl.useProgram(programa);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(programa, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(gl.getUniformLocation(programa, 'tam'), datos.ancho, datos.alto);
    const uPC = gl.getUniformLocation(programa, 'pc'), uRG = gl.getUniformLocation(programa, 'rg');
    const pc = new Float32Array(MAX * 4), rg = new Float32Array(MAX * 4);
    datos.huesos.forEach((h, i) => { pc.set(h.slice(0, 4), i * 4); rg.set(h.slice(4, 6), i * 4); });
    gl.uniform4fv(uPC, pc);

    imagen.decode().then(() => {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      estado.listo = true;
    });

    estado.dibujar = t => {
      datos.huesos.forEach((h, i) => {
        // Dos ondas de distinto ritmo: el vaivén nunca se repite igual
        const onda = (Math.sin(t * h[8] + h[9]) * .75 + Math.sin(t * h[8] * .43 + h[9] * 2.7) * .35) * VIVEZA;
        rg[i * 4 + 2] = h[6] * onda; rg[i * 4 + 3] = h[7] * onda;
      });
      gl.uniform4fv(uRG, rg);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      estado.nuevo = false;
    };

    new ResizeObserver(([e]) => {
      if (!e.contentRect.width) return;
      const escala = Math.min(devicePixelRatio || 1, 2);
      lienzo.width = Math.round(e.contentRect.width * escala);
      lienzo.height = Math.round(e.contentRect.height * escala);
      gl.viewport(0, 0, lienzo.width, lienzo.height);
      estado.nuevo = true;
    }).observe(lienzo);
    new IntersectionObserver(([e]) => { estado.visible = e.isIntersecting; }).observe(lienzo);
    return estado;
  }

  const laminas = [...document.querySelectorAll('canvas[data-lamina]')].map(preparar);

  (function cuadro(ms) {
    const mover = !quieto.matches && libro.dataset.estado !== 'cerrado';
    laminas.forEach(l => { if (l.listo && l.visible && (mover || l.nuevo)) l.dibujar(quieto.matches ? 0 : ms / 1000); });
    requestAnimationFrame(cuadro);
  })(performance.now());
})();
