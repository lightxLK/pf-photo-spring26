/**
 * Transition « film burn » entre deux photos — WebGL brut, sans dépendance.
 * La pellicule se consume : bord incandescent cinabre/orangé, image charbonnée,
 * grain et vignette de projection. Rendu en niveaux de gris (le site est N&B).
 */

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform vec2 uFitA;
uniform vec2 uFitB;
uniform float uT;
uniform float uTime;
uniform vec2 uRes;
uniform float uColA; /* 1.0 = garder la couleur d'origine */
uniform float uColB;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int k = 0; k < 5; k++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

vec3 gray(vec3 c) {
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  l = mix(l, l * l * (3.0 - 2.0 * l), 0.35); /* légère courbe en S */
  return vec3(l);
}

void main() {
  vec2 uvA = (vUv - 0.5) * uFitA + 0.5;
  vec2 uvB = (vUv - 0.5) * uFitB + 0.5;
  vec3 rawA = texture2D(uTexA, uvA).rgb;
  vec3 rawB = texture2D(uTexB, uvB).rgb;
  vec3 A = mix(gray(rawA), rawA, uColA);
  vec3 B = mix(gray(rawB), rawB, uColB);

  float n = fbm(vUv * 3.2 + vec2(uTime * 0.015, 0.0));
  float E = 0.14;
  float t = uT * (1.0 + 2.0 * E) - E;
  float d = n - t; /* d > 0 : l'ancienne image est encore là */

  float burning = step(0.001, uT) * step(uT, 0.999);

  vec3 col;
  if (d > 0.0) {
    /* charbonne près du front de flamme */
    col = A * mix(0.06, 1.0, smoothstep(0.0, 0.30, d));
  } else {
    col = B;
  }

  /* front incandescent */
  float edge = 1.0 - smoothstep(0.0, 0.07, abs(d));
  vec3 ember = mix(vec3(1.0, 0.55, 0.12), vec3(0.62, 0.05, 0.01), smoothstep(-0.03, 0.03, d));
  float flick = 0.75 + 0.25 * sin(uTime * 26.0 + n * 50.0);
  col += ember * edge * edge * flick * burning;
  col += vec3(1.0, 0.85, 0.6) * pow(max(0.0, 1.0 - abs(d) / 0.02), 2.0) * 0.9 * burning;

  /* grain de projection + vignette */
  float g = hash(vUv * uRes + vec2(mod(uTime, 10.0)));
  col += (g - 0.5) * 0.055;
  float vg = smoothstep(1.25, 0.45, length(vUv - 0.5) * 1.6);
  col *= mix(0.72, 1.0, vg);

  gl_FragColor = vec4(col, 1.0);
}
`;

export class BurnRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { antialias: false, depth: false, stencil: false });
    this.textures = [];
    this.aspects = [];
    this.iA = 0;
    this.iB = 1;
    this.t = 0;
    this.raf = null;
    this.ready = false;
  }

  async init(urls, colorFlags = []) {
    this.colorFlags = colorFlags;
    const gl = this.gl;
    if (!gl) throw new Error('WebGL indisponible');

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(sh));
      }
      return sh;
    };

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog));
    }
    gl.useProgram(prog);
    this.prog = prog;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.u = {};
    for (const name of ['uTexA', 'uTexB', 'uFitA', 'uFitB', 'uT', 'uTime', 'uRes', 'uColA', 'uColB']) {
      this.u[name] = gl.getUniformLocation(prog, name);
    }
    gl.uniform1i(this.u.uTexA, 0);
    gl.uniform1i(this.u.uTexB, 1);

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    /* une photo illisible ne casse pas la pellicule : photogramme noir + erreur console */
    const images = await Promise.all(
      urls.map(async (src) => {
        try {
          const img = new Image();
          img.src = src;
          await img.decode();
          return img;
        } catch {
          console.error(`[pellicule] Photo introuvable ou illisible : ${src} — photogramme noir à la place.`);
          return null;
        } finally {
          this.onAsset?.();
        }
      })
    );

    for (const img of images) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (img) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        this.aspects.push(img.naturalWidth / img.naturalHeight);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([10, 10, 10]));
        this.aspects.push(1.5);
      }
      this.textures.push(tex);
    }

    this.resize();
    this.ready = true;
    this.render(performance.now());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  fit(aspect) {
    const ca = this.canvas.width / this.canvas.height;
    return aspect > ca ? [ca / aspect, 1] : [1, aspect / ca];
  }

  setPair(iA, iB) {
    this.iA = iA;
    this.iB = iB;
  }

  setT(t) {
    this.t = t;
  }

  render(now) {
    if (!this.ready) return;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[this.iA]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[this.iB]);
    gl.uniform2fv(this.u.uFitA, this.fit(this.aspects[this.iA]));
    gl.uniform2fv(this.u.uFitB, this.fit(this.aspects[this.iB]));
    gl.uniform1f(this.u.uColA, this.colorFlags[this.iA] ? 1 : 0);
    gl.uniform1f(this.u.uColB, this.colorFlags[this.iB] ? 1 : 0);
    gl.uniform1f(this.u.uT, this.t);
    gl.uniform1f(this.u.uTime, now * 0.001);
    gl.uniform2f(this.u.uRes, this.canvas.width, this.canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  start() {
    if (this.raf) return;
    const loop = (now) => {
      this.render(now);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
  }
}
