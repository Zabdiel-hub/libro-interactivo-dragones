/* Luz de vela: un solo fuego decide todo. Cuando la llama crece, el cuarto se
   aclara; cuando se encoge, la noche avanza y la sombra del libro se alarga. */
(() => {
  // TODO(referencias): fuerza del fuego (0 = quieto, 1 = normal, 1.5 = con viento)
  const PARPADEO = 1;
  const SOBRA = 100;          // px que penumbra y resplandor sobresalen de la pantalla

  const $ = s => document.querySelector(s);
  const libro = $('.libro'), vela = $('.vela'), brillo = $('.vela-brillo'), llama = $('#llama');
  const mesa = $('.mesa'), penumbra = $('.penumbra'), resplandor = $('.resplandor'), sombra = $('.sombra');
  const tapas = document.querySelectorAll('.tomo-brillo');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const apilado = matchMedia('(max-width: 820px), (max-height: 520px)');
  let cabe = false;

  /* ---------- Fuego (WebGL) ----------
     Lienzo de 130 x 170 unidades; la base de la llama está en (65, 22) desde abajo. */
  const fuego = (() => {
    const gl = llama.getContext('webgl', { antialias: false, premultipliedAlpha: true });
    if (!gl) {                                 // respaldo: llama fija que se estira con CSS
      llama.width = 130; llama.height = 170;
      const c = llama.getContext('2d'), g = c.createLinearGradient(0, 78, 0, 148);
      g.addColorStop(0, '#ff9a2e'); g.addColorStop(.5, '#fff0b8'); g.addColorStop(1, '#ffb347');
      c.fillStyle = g; c.beginPath(); c.moveTo(65, 74); c.quadraticCurveTo(86, 128, 65, 148); c.quadraticCurveTo(44, 128, 65, 74); c.fill();
      llama.style.transformOrigin = '50% 87%';
      return (t, alto, inclina) => { llama.style.transform = `skewX(${-inclina}deg) scaleY(${alto})`; };
    }
    const codigo = `precision highp float;
      varying vec2 v; uniform float t, alto, viento;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec2 q = vec2(v.x * 130. - 65., v.y * 170. - 22.);
        float H = 74. * alto, s = q.y / H, sube = clamp(s, 0., 1.4);
        // El aire caliente sube: ondas que nacen en la base y crecen hacia la punta
        float onda = (n(vec2(q.y * .035 - t * 2.6, t * .5)) - .5) * 15. + (n(vec2(q.y * .085 - t * 5.2, 7. + t)) - .5) * 6.;
        float x = q.x - 1. - onda * sube * sube - viento * sube * sube * 30.;
        // Silueta: panza baja y punta larga; se adelgaza al estirarse
        float w = 25. * pow(clamp(s + .05, 0., 1.), .52) * pow(clamp(1. - s, 0., 1.), .86) / sqrt(mix(1., alto, .7));
        w *= .93 + .16 * n(vec2(q.y * .06 - t * 4., 3.));
        float d = abs(x) / max(w, .001);
        float cuerpo = (1. - smoothstep(.62, 1.12, d)) * step(0., s + .05) * (1. - smoothstep(.93, 1., s));
        float nucleo = (1. - smoothstep(.0, .86, d)) * smoothstep(.10, .34, s) * (1. - smoothstep(.55, .95, s));
        vec3 color = mix(vec3(1., .46, .07), vec3(1., .80, .33), smoothstep(1.05, .35, d) * (1. - .45 * s));
        color = mix(color, vec3(1., .97, .80), nucleo);
        // Cerca de la mecha el fuego es casi transparente y azulado
        float base = 1. - smoothstep(.02, .26, s);
        float alfa = cuerpo * mix(1., .34, base);
        color = mix(color, vec3(.32, .42, 1.), base * .72 * smoothstep(.1, .8, d));
        // Halo del aire encendido
        vec2 r = vec2(x * 1.25, (q.y - H * .46) * .62);
        float halo = exp(-dot(r, r) / (330. * alto)) * .5 * alto;
        vec2 b = (v - .5) * 2.; halo *= (1. - smoothstep(.55, 1., abs(b.x))) * (1. - smoothstep(.7, 1., abs(b.y)));
        gl_FragColor = vec4(color * alfa + vec3(1., .52, .16) * halo * (1. - alfa), alfa + halo * .25 * (1. - alfa));
      }`;
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 v; void main(){ v = a*.5+.5; gl_Position = vec4(a,0.,1.); }'], [gl.FRAGMENT_SHADER, codigo]].forEach(([tipo, src]) => {
      const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const u = ['t', 'alto', 'viento'].map(x => gl.getUniformLocation(p, x));
    return (t, alto, inclina) => {
      gl.viewport(0, 0, llama.width, llama.height);
      gl.uniform1f(u[0], t % 1000); gl.uniform1f(u[1], alto); gl.uniform1f(u[2], inclina / 20);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  })();

  /* Coloca la vela en el margen izquierdo y orienta la luz desde la llama */
  function colocar() {
    const W = innerWidth, H = innerHeight, margen = libro.offsetLeft;
    cabe = !apilado.matches && margen >= 84;
    let x, y;
    vela.classList.toggle('fuera', !cabe);
    llama.classList.toggle('fuera', !cabe);
    if (cabe) {
      const ancho = Math.min(300, margen * 1.45), alto = ancho * 1.5, u = ancho / 200;
      const izquierda = margen * .47 - ancho / 2, arriba = H * .74 - alto;
      vela.style.cssText = `width:${ancho}px;left:${izquierda}px;top:${arriba}px`;
      x = izquierda + ancho * .505;
      const mecha = arriba + alto * .497;
      const lw = 130 * u, lh = 170 * u, dpr = Math.min(devicePixelRatio || 1, 2);
      llama.style.cssText = `width:${lw}px;height:${lh}px;left:${x - lw / 2}px;top:${mecha - lh + 22 * u}px`;
      if (llama.getContext('webgl')) { llama.width = Math.round(lw * dpr); llama.height = Math.round(lh * dpr); }
      y = mecha - 34 * u;
    } else {
      x = -10; y = H * .22;                    // la vela queda fuera de cuadro
    }
    // El borde derecho del libro cae al 78 % del radio: aún legible, ya en penumbra
    const alcance = (libro.offsetLeft + libro.offsetWidth - x) / (apilado.matches ? .66 : .78);
    for (const el of [mesa, penumbra, resplandor]) {
      const sobra = el === mesa ? 0 : SOBRA;
      el.style.setProperty('--x', x + sobra + 'px');
      el.style.setProperty('--y', y + sobra + 'px');
      el.style.setProperty('--rx', alcance + 'px');
      el.style.setProperty('--ry', Math.max(H * (apilado.matches ? 1.5 : .95), alcance * .55) + 'px');
      el.style.transformOrigin = `${x + sobra}px ${y + sobra}px`;
    }
    if (quieto.matches) pintar(1);
  }

  // Ruido suave entre 0 y 1
  const azar = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const ruido = t => { const i = Math.floor(t), f = t - i; return azar(i) + (azar(i + 1) - azar(i)) * f * f * (3 - 2 * f); };

  function pintar(t) {
    const fuerza = quieto.matches ? 0 : PARPADEO;
    // Respira despacio, tiembla rápido y, cada pocos segundos, una corriente la tumba
    const respira = ruido(t * .85) - .5, temblor = ruido(t * 3.4 + 30) - .5, chispa = ruido(t * 8.5 + 9) - .5;
    const aire = Math.max(0, ruido(t * .42 + 50) - .62) / .38;
    const alto = Math.max(.45, 1 + (respira * .62 + temblor * .30 + chispa * .12 - aire * .38) * fuerza);   // aprox. 0,5 a 1,45
    const inclina = ((ruido(t * 1.1 + 20) - .5) * 14 + aire * 22 + temblor * 7) * fuerza;
    // La luz sigue a la llama, pero sin el temblor más rápido, que cansaría la vista
    const luz = 1 + (respira * .36 + temblor * .14 - aire * .30) * fuerza;

    if (cabe) fuego(t, alto, inclina);
    brillo.style.opacity = Math.max(.3, Math.min(1, .78 + (luz - 1) * 1.3));
    // El cuero de la tapa se enciende y se apaga con la llama
    tapas.forEach(b => { b.style.opacity = Math.max(.12, Math.min(1, .74 + (luz - 1) * 1.7)); });
    penumbra.style.opacity = Math.min(1, .9 + (1 - luz) * .55);
    penumbra.style.transform = `translate(${inclina * .5}px, ${(1 - luz) * 14}px) scale(${1 + (luz - 1) * .13})`;
    resplandor.style.opacity = Math.max(0, Math.min(1, .72 + (luz - 1) * 1.1));
    resplandor.style.transform = `translate(${inclina * .6}px, 0) scale(${1 + (luz - 1) * .22})`;
    // La sombra se alarga hacia el lado contrario de la vela cuando la llama baja
    sombra.style.transform = `translate(${26 + (1 - luz) * 30 - inclina * .25}px, ${20 + (1 - luz) * 16}px)`;
  }

  addEventListener('resize', colocar);
  colocar();
  (function cuadro(ms) {
    pintar(quieto.matches ? 1 : ms / 1000);
    if (!quieto.matches) requestAnimationFrame(cuadro);
  })(performance.now());
})();
