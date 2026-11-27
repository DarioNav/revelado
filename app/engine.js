// Motor de revelado en WebGL: aplica ajustes tipo Lightroom en el propio dispositivo.
// No usa IA ni servidores: es procesamiento de color clásico, píxel por píxel.

import { HSL_COLORS, HSL_CENTERS } from './presets.js';

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main(){ v_uv = a_pos * 0.5 + 0.5; gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_img, u_blurS, u_blurL;
uniform vec2 u_sTexel, u_lTexel, u_size;
uniform float u_exp, u_temp, u_tint, u_con, u_hi, u_sh, u_wh, u_bl;
uniform float u_vib, u_sat, u_tex, u_cla, u_dhz, u_vig, u_grain, u_sharp;
uniform vec4 u_curve; // curva paramétrica: sombras, oscuros, claros, iluminaciones
uniform float u_cent[9];
uniform float u_hslH[9];
uniform float u_hslS[9];
uniform float u_hslL[9];
uniform vec3 u_gSh, u_gMid, u_gHi, u_gGlob, u_gLum;
uniform float u_gBal, u_gBlend;

const vec3 W = vec3(0.2126, 0.7152, 0.0722);

vec3 s2l(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 l2s(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }

vec3 rgb2hsv(vec3 c){
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  float e = 1.0e-10;
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
}
vec3 hsv2rgb(vec3 c){
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

float lumaBlur(sampler2D t, vec2 uv, vec2 tx){
  vec3 s = texture2D(t, uv).rgb * 4.0;
  s += (texture2D(t, uv + vec2(tx.x, 0.0)).rgb + texture2D(t, uv - vec2(tx.x, 0.0)).rgb
      + texture2D(t, uv + vec2(0.0, tx.y)).rgb + texture2D(t, uv - vec2(0.0, tx.y)).rgb) * 2.0;
  s += texture2D(t, uv + tx).rgb + texture2D(t, uv - tx).rgb
     + texture2D(t, uv + vec2(tx.x, -tx.y)).rgb + texture2D(t, uv + vec2(-tx.x, tx.y)).rgb;
  return dot(s / 16.0, W);
}

float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

float bump(float x, float c){ float t = (x - c) / 0.25; return max(0.0, 1.0 - t * t); }

void main(){
  vec3 src = texture2D(u_img, v_uv).rgb;
  // Nitidez (máscara de enfoque de radio 1 píxel)
  vec2 px = 1.0 / u_size;
  vec3 nb = (texture2D(u_img, v_uv + vec2(px.x, 0.0)).rgb + texture2D(u_img, v_uv - vec2(px.x, 0.0)).rgb
           + texture2D(u_img, v_uv + vec2(0.0, px.y)).rgb + texture2D(u_img, v_uv - vec2(0.0, px.y)).rgb) * 0.25;
  src = clamp(src + (src - nb) * u_sharp * 1.5, 0.0, 1.0);
  float Lo = dot(src, W);
  float Ls = lumaBlur(u_blurS, v_uv, u_sTexel);
  float Ll = lumaBlur(u_blurL, v_uv, u_lTexel);

  // --- Exposición y balance de blancos (en lineal)
  vec3 lin = s2l(src) * exp2(u_exp);
  vec3 wb = vec3(1.0 + 0.35 * u_temp + 0.08 * u_tint, 1.0 - 0.25 * u_tint, 1.0 - 0.35 * u_temp + 0.08 * u_tint);
  wb /= dot(wb, W);
  lin *= wb;
  vec3 g = l2s(lin);

  // --- Tono (sobre luminancia)
  float L = dot(g, W);
  float N = L;
  N += u_wh * 0.15 * smoothstep(0.5, 1.0, N);
  N += (u_bl - u_dhz * 0.3) * 0.12 * (1.0 - smoothstep(0.0, 0.45, N));
  N += u_hi * 0.24 * smoothstep(0.45, 1.0, N);
  N += u_sh * 0.22 * (1.0 - smoothstep(0.08, 0.6, N)) * smoothstep(0.0, 0.1, N);
  float k = u_con + u_dhz * 0.4;
  N += k * 0.9 * (N - 0.5) * (1.0 - abs(2.0 * clamp(N, 0.0, 1.0) - 1.0));
  float mid = 1.0 - pow(abs(2.0 * clamp(L, 0.0, 1.0) - 1.0), 2.0);
  N += u_cla * 0.8 * (Lo - Ll) * mid;
  N += u_tex * 0.9 * (Lo - Ls);
  float Nc = clamp(N, 0.0, 1.0);
  float ends = smoothstep(0.0, 0.06, Nc) * (1.0 - smoothstep(0.94, 1.0, Nc));
  N += 0.18 * ends * (u_curve.x * bump(Nc, 0.125) + u_curve.y * bump(Nc, 0.375)
                    + u_curve.z * bump(Nc, 0.625) + u_curve.w * bump(Nc, 0.875));
  vec3 gA = g * (max(N, 0.0) / max(L, 1.0e-4));
  vec3 gB = g + (N - L);
  g = clamp(mix(gB, gA, 0.5), 0.0, 1.0);

  // --- Mezclador HSL
  vec3 hsv = rgb2hsv(g);
  float deg = hsv.x * 360.0;
  float dh = 0.0, ds = 0.0, dl = 0.0;
  for (int i = 0; i < 8; i++) {
    float c0 = u_cent[i];
    float c1 = u_cent[i + 1];
    if (deg >= c0 && deg < c1) {
      float t = smoothstep(0.0, 1.0, (deg - c0) / (c1 - c0));
      dh = mix(u_hslH[i], u_hslH[i + 1], t);
      ds = mix(u_hslS[i], u_hslS[i + 1], t);
      dl = mix(u_hslL[i], u_hslL[i + 1], t);
    }
  }
  float sw = smoothstep(0.02, 0.2, hsv.y);
  hsv.x = fract(hsv.x + dh * 0.3 / 360.0 * sw + 1.0);
  hsv.y = clamp(hsv.y * (1.0 + ds / 100.0), 0.0, 1.0);
  hsv.z = hsv.z * (1.0 + dl / 100.0 * 0.45 * sw);

  // --- Intensidad (vibrance, protege tonos de piel) y saturación
  float d2 = hsv.x * 360.0;
  float skin = exp(-pow((d2 - 25.0) / 20.0, 2.0));
  hsv.y *= 1.0 + u_vib * (1.0 - hsv.y) * (1.0 - 0.5 * skin);
  hsv.y = clamp(hsv.y * (1.0 + u_sat + u_dhz * 0.2), 0.0, 1.0);
  g = hsv2rgb(hsv);

  // --- Gradación de color
  float Lb = clamp(dot(g, W) - u_gBal * 0.25, 0.0, 1.0);
  float sh = 1.0 - smoothstep(0.0, 0.35 + 0.5 * u_gBlend, Lb);
  float hi = smoothstep(0.65 - 0.5 * u_gBlend, 1.0, Lb);
  float md = clamp(1.0 - sh - hi, 0.0, 1.0);
  g += u_gSh * sh + u_gMid * md + u_gHi * hi + u_gGlob;
  g += (u_gLum.x * sh + u_gLum.y * md + u_gLum.z * hi) * 0.15;

  // --- Viñeta y grano
  vec2 d = (v_uv - 0.5) * vec2(u_size.x / u_size.y, 1.0);
  d /= length(vec2(u_size.x / u_size.y, 1.0) * 0.5);
  g *= 1.0 + u_vig * smoothstep(0.35, 1.0, length(d));
  float n = hash(gl_FragCoord.xy) - 0.5;
  g += n * u_grain * 0.12 * (0.4 + mid);

  gl_FragColor = vec4(clamp(g, 0.0, 1.0), 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
  return s;
}

function downTo(src, targetW) {
  let c = src, w = src.width, h = src.height;
  const step = (nw, nh) => {
    const n = document.createElement('canvas');
    n.width = nw; n.height = nh;
    const x = n.getContext('2d');
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, 0, nw, nh);
    if (c !== src) { c.width = 0; c.height = 0; }
    c = n;
  };
  while (w / 2 >= targetW) { w = Math.max(1, Math.round(w / 2)); h = Math.max(1, Math.round(h / 2)); step(w, h); }
  if (w !== targetW) { h = Math.max(1, Math.round(h * targetW / w)); w = targetW; step(w, h); }
  return c;
}

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false, alpha: false });
    if (!gl) throw new Error('Este navegador no soporta WebGL.');
    this.gl = gl;
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('Programa: ' + gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    this.prog = prog;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.tex = [0, 1, 2].map(() => gl.createTexture());
    ['u_img', 'u_blurS', 'u_blurL'].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(prog, n), i));
    this.loc = {};
    this.maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    gl.uniform1fv(this.u('u_cent[0]'), new Float32Array([...HSL_CENTERS, 360]));
  }

  u(name) {
    if (!(name in this.loc)) this.loc[name] = this.gl.getUniformLocation(this.prog, name);
    return this.loc[name];
  }

  upload(i, src) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[i]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  setSource(src) {
    const gl = this.gl;
    this.w = src.width; this.h = src.height;
    this.canvas.width = this.w; this.canvas.height = this.h;
    gl.viewport(0, 0, this.w, this.h);
    this.upload(0, src);
    const s = downTo(src, Math.max(8, Math.round(this.w / 4)));
    this.upload(1, s);
    const l = downTo(src, Math.max(8, Math.round(this.w / 28)));
    this.upload(2, l);
    gl.uniform2f(this.u('u_sTexel'), 1 / s.width, 1 / s.height);
    gl.uniform2f(this.u('u_lTexel'), 1 / l.width, 1 / l.height);
    gl.uniform2f(this.u('u_size'), this.w, this.h);
    for (const c of [s, l]) if (c !== src) { c.width = 0; c.height = 0; }
    this.ready = true;
  }

  render(U) {
    if (!this.ready) return;
    const gl = this.gl;
    for (const [k, v] of Object.entries(U)) {
      if (Array.isArray(v) && v.length === 9) gl.uniform1fv(this.u(`u_${k}[0]`), new Float32Array(v));
      else if (Array.isArray(v) && v.length === 4) gl.uniform4fv(this.u('u_' + k), new Float32Array(v));
      else if (Array.isArray(v)) gl.uniform3fv(this.u('u_' + k), new Float32Array(v));
      else gl.uniform1f(this.u('u_' + k), v);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

function gradeVec(z, k) {
  const h = (z.tono || 0) / 360;
  const f = n => { const t = (n + h * 6) % 6; return 1 - Math.max(0, Math.min(t, 4 - t, 1)); };
  const rgb = [f(5), f(3), f(1)];
  const y = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const s = (z.saturacion || 0) / 100 * k * 0.5;
  return rgb.map(v => (v - y) * s);
}

// Convierte un preset (escala Lightroom) + intensidad + ajustes por foto en uniforms del shader.
export function buildUniforms(p, k = 1, adj = null) {
  const a = adj || { exp: 0, temp: 0, tint: 0 };
  const s = v => (v || 0) * k;
  const arr = key => { const v = HSL_COLORS.map(c => s(p.hsl[c][key])); return [...v, v[0]]; };
  return {
    exp: s(p.luz.exposicion) + a.exp,
    temp: (s(p.color.temperatura) + a.temp) / 100,
    tint: (s(p.color.matiz) + a.tint) / 100,
    con: s(p.luz.contraste) / 100,
    hi: s(p.luz.iluminaciones) / 100,
    sh: s(p.luz.sombras) / 100,
    wh: s(p.luz.blancos) / 100,
    bl: s(p.luz.negros) / 100,
    vib: s(p.color.intensidad) / 100,
    sat: s(p.color.saturacion) / 100,
    tex: s(p.efectos.textura) / 100,
    cla: s(p.efectos.claridad) / 100,
    dhz: s(p.efectos.neblina) / 100,
    vig: s(p.efectos.vineta) / 100,
    grain: s(p.efectos.grano) / 100,
    sharp: s(p.efectos.nitidez) / 100,
    curve: ['sombras', 'oscuros', 'claros', 'iluminaciones'].map(z => s((p.curva || {})[z]) / 100),
    hslH: arr('tono'),
    hslS: arr('saturacion'),
    hslL: arr('luminancia'),
    gSh: gradeVec(p.gradacion.sombras, k),
    gMid: gradeVec(p.gradacion.medios, k),
    gHi: gradeVec(p.gradacion.iluminaciones, k),
    gGlob: gradeVec(p.gradacion.global, k),
    gLum: [p.gradacion.sombras, p.gradacion.medios, p.gradacion.iluminaciones].map(z => s(z.luminancia) / 100),
    gBal: (p.gradacion.equilibrio || 0) / 100,
    gBlend: (p.gradacion.fusion ?? 50) / 100,
  };
}
