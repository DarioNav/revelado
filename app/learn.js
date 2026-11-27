// "Copiar estilo": a partir de un original y su versión editada (por ejemplo, por ChatGPT),
// alinea las dos imágenes y busca los ajustes del motor que mejor reproducen el resultado.
// Todo corre en el dispositivo; el resultado es un preset común y editable.

import { Engine, buildUniforms } from './engine.js';
import { emptyPreset, clonePreset, HSL_COLORS } from './presets.js';

const FIT_W = 160;

// ------------------------------------------------------------------ Color
const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const LIN = new Float32Array(256).map((_, i) => lin(i));
function toLab(d, out) {
  const n = d.length / 4;
  out = out || new Float32Array(n * 3);
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  for (let i = 0; i < n; i++) {
    const r = LIN[d[i * 4]], g = LIN[d[i * 4 + 1]], b = LIN[d[i * 4 + 2]];
    const X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
    const Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    out[i * 3] = 116 * Y - 16; out[i * 3 + 1] = 500 * (X - Y); out[i * 3 + 2] = 200 * (Y - Z);
  }
  return out;
}

function draw(img, w, h, tf) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  if (tf) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.setTransform(...tf); x.drawImage(img, 0, 0); }
  else x.drawImage(img, 0, 0, w, h);
  return c;
}

// ------------------------------------------------------------------ Alineación
// Busca escala y desplazamiento que llevan la imagen editada sobre el original,
// comparando bordes (que no cambian con el color).
function edges(c) {
  const { width: w, height: h } = c;
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
  const E = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    E[i] = Math.abs(L[i + 1] - L[i - 1]) + Math.abs(L[i + w] - L[i - w]);
  }
  return E;
}

function score(Eo, Ee, w, h, m) {
  // Correlación normalizada en la zona central
  let so = 0, se = 0, soo = 0, see = 0, soe = 0, n = 0;
  for (let y = m; y < h - m; y++) for (let x = m; x < w - m; x++) {
    const i = y * w + x, a = Eo[i], b = Ee[i];
    so += a; se += b; soo += a * a; see += b * b; soe += a * b; n++;
  }
  const cov = soe / n - (so / n) * (se / n);
  return cov / Math.sqrt(Math.max(1e-9, (soo / n - (so / n) ** 2) * (see / n - (se / n) ** 2)));
}

// Devuelve la transformación (en píxeles del original) que ubica la editada sobre el original.
export function align(orig, edit) {
  const ow = orig.naturalWidth, oh = orig.naturalHeight, ew = edit.naturalWidth, eh = edit.naturalHeight;
  const base = Math.min(ow / ew, oh / eh); // ajuste inicial: la editada ocupa el mismo cuadro
  const search = (w, scales, offs, center) => {
    const h = Math.round(w * oh / ow), k = w / ow;
    const Eo = edges(draw(orig, w, h));
    // Copia reducida de la editada para no reescalar la imagen grande en cada intento
    const r = Math.min(1, k * base * 1.3);
    const small = draw(edit, Math.max(1, Math.round(ew * r)), Math.max(1, Math.round(eh * r)));
    let best = { s: -2 };
    for (const sc of scales) for (const dx of offs) for (const dy of offs) {
      const s = base * sc;
      const tx = (ow - ew * s) / 2 + (center ? center.tx : 0) + dx / k;
      const ty = (oh - eh * s) / 2 + (center ? center.ty : 0) + dy / k;
      const Ee = edges(draw(small, w, h, [s * k / r, 0, 0, s * k / r, tx * k, ty * k]));
      const q = score(Eo, Ee, w, h, Math.round(w * 0.08));
      if (q > best.s) best = { s: q, sc, tx: tx - (ow - ew * s) / 2, ty: ty - (oh - eh * s) / 2 };
    }
    return best;
  };
  const range = (a, b, st) => { const r = []; for (let v = a; v <= b + 1e-9; v += st) r.push(+v.toFixed(4)); return r; };
  // 1) grueso
  let b = search(48, range(0.9, 1.1, 0.02), range(-6, 6, 1));
  // 2) fino alrededor del mejor
  b = search(120, range(b.sc - 0.02, b.sc + 0.02, 0.005), range(-3, 3, 1), { tx: b.tx, ty: b.ty });
  const s = base * b.sc;
  return { s, tx: (ow - ew * s) / 2 + b.tx, ty: (oh - eh * s) / 2 + b.ty, quality: b.s };
}

// ------------------------------------------------------------------ Ajuste
const PARAMS = (() => {
  const P = [
    ['luz.exposicion', -2, 2, 0.3], ['luz.contraste', -100, 100, 20], ['luz.iluminaciones', -100, 100, 20],
    ['luz.sombras', -100, 100, 20], ['luz.blancos', -100, 100, 20], ['luz.negros', -100, 100, 20],
    ['color.temperatura', -100, 100, 15], ['color.matiz', -100, 100, 15], ['color.intensidad', -100, 100, 20],
    ['color.saturacion', -100, 100, 20], ['efectos.neblina', -100, 100, 15], ['efectos.vineta', -100, 100, 20],
    ['curva.sombras', -100, 100, 20], ['curva.oscuros', -100, 100, 20], ['curva.claros', -100, 100, 20], ['curva.iluminaciones', -100, 100, 20],
  ];
  for (const c of HSL_COLORS) for (const k of ['tono', 'saturacion', 'luminancia']) P.push([`hsl.${c}.${k}`, -100, 100, 25]);
  for (const z of ['sombras', 'medios', 'iluminaciones']) { P.push([`gradacion.${z}.tono`, 0, 360, 40]); P.push([`gradacion.${z}.saturacion`, 0, 100, 15]); }
  P.push(['gradacion.equilibrio', -100, 100, 25]);
  return P;
})();
const get = (p, path) => path.split('.').reduce((o, k) => o[k], p);
const set = (p, path, v) => { const ks = path.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], p)[last] = v; };

function penalty(p) {
  let r = 0;
  for (const [k] of PARAMS) {
    if (k.startsWith('gradacion') && k.endsWith('.tono')) continue;
    r += (get(p, k) / (k === 'luz.exposicion' ? 2 : 100)) ** 2;
  }
  return 0.15 * r;
}

/**
 * Aprende un estilo. onProgress(fracción, texto) informa el avance.
 * Devuelve { preset, before, after, alignQuality }.
 */
export async function learnStyle(orig, edit, onProgress = () => {}) {
  const tick = () => new Promise(r => setTimeout(r, 0));
  onProgress(0.02, 'Alineando las fotos…');
  await tick();
  const A = align(orig, edit);
  const W = FIT_W, H = Math.round(W * orig.naturalHeight / orig.naturalWidth), k = W / orig.naturalWidth;
  const oc = draw(orig, W, H);
  const tc = draw(edit, W, H, [A.s * k, 0, 0, A.s * k, A.tx * k, A.ty * k]);
  // Zona válida: donde la editada cubre al original (márgenes de seguridad)
  const ex0 = A.tx * k + 2, ey0 = A.ty * k + 2, ex1 = (A.tx + edit.naturalWidth * A.s) * k - 2, ey1 = (A.ty + edit.naturalHeight * A.s) * k - 2;

  const oLab = toLab(oc.getContext('2d').getImageData(0, 0, W, H).data);
  const tLab = toLab(tc.getContext('2d').getImageData(0, 0, W, H).data);
  const weight = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (x < ex0 || x > ex1 || y < ey0 || y > ey1) continue;
    const dx = x / W - 0.5, dy = y / H - 0.5;
    let w = 1 + 1.5 * Math.exp(-(dx * dx / 0.09 + dy * dy / 0.12));
    const a = oLab[i * 3 + 1], b = oLab[i * 3 + 2], C = Math.hypot(a, b), h = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
    if (C > 15 && C < 50 && h > 25 && h < 75 && oLab[i * 3] > 30) w *= 3; // tonos de piel
    weight[i] = w;
  }

  const eng = new Engine(document.createElement('canvas'));
  eng.setSource(oc);
  const gl = eng.gl, buf = new Uint8Array(W * H * 4), lab = new Float32Array(W * H * 3);
  const flipped = new Uint8Array(W * H * 4), row = W * 4;
  const err = p => {
    eng.render(buildUniforms(p, 1, null));
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    for (let y = 0; y < H; y++) flipped.set(buf.subarray((H - 1 - y) * row, (H - y) * row), y * row);
    toLab(flipped, lab);
    let e = 0, n = 0;
    for (let i = 0; i < W * H; i++) {
      const w = weight[i];
      if (!w) continue;
      const dL = lab[i * 3] - tLab[i * 3], da = lab[i * 3 + 1] - tLab[i * 3 + 1], db = lab[i * 3 + 2] - tLab[i * 3 + 2];
      e += w * Math.sqrt(dL * dL + da * da + db * db); n += w;
    }
    return e / n;
  };

  const p = emptyPreset('Estilo copiado');
  const before = err(p);
  let best = before + penalty(p);
  const steps = Object.fromEntries(PARAMS.map(([key, , , s]) => [key, s]));
  const PASSES = 6;
  for (let pass = 0; pass < PASSES; pass++) {
    for (const [pi, [key, mn, mx]] of PARAMS.entries()) {
      for (let tries = 0; tries < 6; tries++) {
        const v0 = get(p, key), s = steps[key];
        let improved = false;
        for (const dir of [1, -1]) {
          let v = v0 + dir * s;
          v = key.startsWith('gradacion') && key.endsWith('.tono') ? (v + 360) % 360 : Math.min(mx, Math.max(mn, v));
          set(p, key, v);
          const l = err(p) + penalty(p);
          if (l < best - 1e-4) { best = l; improved = true; break; }
          set(p, key, v0);
        }
        if (!improved) break;
      }
      if (pi % 6 === 0) {
        onProgress(0.05 + 0.95 * (pass + pi / PARAMS.length) / PASSES, 'Calculando ajustes…');
        await tick();
      }
    }
    for (const key in steps) steps[key] *= 0.55;
  }
  for (const [key] of PARAMS) { const v = get(p, key); set(p, key, key === 'luz.exposicion' ? Math.round(v * 100) / 100 : Math.round(v)); }
  const after = err(p);
  eng.gl.getExtension('WEBGL_lose_context')?.loseContext();
  onProgress(1, 'Listo');
  return { preset: clonePreset(p), before, after, alignQuality: A.quality };
}
