// Presets: formato, presets incluidos e importador tolerante (JSON / XMP de Lightroom).

export const HSL_COLORS = ['rojo', 'naranja', 'amarillo', 'verde', 'aguamarina', 'azul', 'purpura', 'magenta'];
export const HSL_LABELS = ['Rojo', 'Naranja', 'Amarillo', 'Verde', 'Aguamarina', 'Azul', 'Púrpura', 'Magenta'];
export const HSL_SWATCH = ['#d9534f', '#e8935a', '#e2c34f', '#5f9a4e', '#4fb3b0', '#4a6fd1', '#8e5cc7', '#cf4f9a'];
export const HSL_CENTERS = [0, 30, 60, 120, 180, 240, 270, 300];
export const ZONES = ['sombras', 'medios', 'iluminaciones', 'global'];
export const ZONE_LABELS = ['Sombras', 'Medios', 'Iluminaciones', 'Global'];

export function emptyPreset(nombre = 'Sin título') {
  const zone = () => ({ tono: 0, saturacion: 0, luminancia: 0 });
  return {
    nombre,
    luz: { exposicion: 0, contraste: 0, iluminaciones: 0, sombras: 0, blancos: 0, negros: 0 },
    color: { temperatura: 0, matiz: 0, intensidad: 0, saturacion: 0 },
    efectos: { textura: 0, claridad: 0, neblina: 0, nitidez: 0, vineta: 0, grano: 0 },
    curva: { sombras: 0, oscuros: 0, claros: 0, iluminaciones: 0 },
    hsl: Object.fromEntries(HSL_COLORS.map(c => [c, { tono: 0, saturacion: 0, luminancia: 0 }])),
    gradacion: { sombras: zone(), medios: zone(), iluminaciones: zone(), global: zone(), equilibrio: 0, fusion: 50 },
  };
}

export function clonePreset(p) {
  // Completa con ceros cualquier campo faltante.
  const base = emptyPreset(p.nombre);
  for (const sec of ['luz', 'color', 'efectos', 'curva']) Object.assign(base[sec], p[sec] || {});
  for (const c of HSL_COLORS) Object.assign(base.hsl[c], (p.hsl || {})[c] || {});
  const g = p.gradacion || {};
  for (const z of ZONES) Object.assign(base.gradacion[z], g[z] || {});
  if (g.equilibrio != null) base.gradacion.equilibrio = g.equilibrio;
  if (g.fusion != null) base.gradacion.fusion = g.fusion;
  return base;
}

function build(nombre, f) {
  const p = emptyPreset(nombre);
  f(p);
  return p;
}

// Valores tomados de las capturas "GUERIN · Signature Warm Editorial".
export const BUILTIN = [
  {
    id: 'warm-editorial',
    builtin: true,
    preset: build('Warm Editorial', p => {
      Object.assign(p.luz, { contraste: 12, iluminaciones: -30, sombras: 20, blancos: 8, negros: -18 });
      Object.assign(p.color, { temperatura: 5, matiz: 2, intensidad: 8, saturacion: -7 });
      Object.assign(p.efectos, { textura: -3, claridad: -4, neblina: 2 });
      // [tono, saturación, luminancia]
      const hsl = {
        rojo: [3, -5, 3], naranja: [-3, -8, 10], amarillo: [-15, -25, 5], verde: [-10, -30, -10],
        aguamarina: [0, -30, 0], azul: [-5, -25, -5], purpura: [0, -30, 0], magenta: [0, -20, 0],
      };
      for (const [c, [h, s, l]] of Object.entries(hsl)) Object.assign(p.hsl[c], { tono: h, saturacion: s, luminancia: l });
      Object.assign(p.gradacion.sombras, { tono: 35, saturacion: 5 });
      Object.assign(p.gradacion.medios, { tono: 38, saturacion: 6 });
      Object.assign(p.gradacion.iluminaciones, { tono: 45, saturacion: 8 });
    }),
  },
  {
    // Calibrado midiendo la foto real que devolvió ChatGPT (evento nocturno), no sus números escritos.
    id: 'warm-noche',
    builtin: true,
    preset: build('Warm Editorial · Noche', p => {
      Object.assign(p.luz, { exposicion: -0.69, contraste: 21, iluminaciones: 8, sombras: 0, blancos: 9, negros: 3 });
      Object.assign(p.color, { temperatura: 52, matiz: -12, intensidad: -56, saturacion: -9 });
      Object.assign(p.efectos, { neblina: -7, nitidez: 20, vineta: -25 });
      Object.assign(p.curva, { sombras: 1, oscuros: 26, claros: 13, iluminaciones: 6 });
      const hsl = {
        rojo: [35, 44, 18], naranja: [-22, 0, 9], amarillo: [-20, -6, -42], verde: [0, 0, 0],
        aguamarina: [0, 0, 6], azul: [-2, -19, -34], purpura: [4, -29, -8], magenta: [8, -8, -1],
      };
      for (const [c, [h, s, l]] of Object.entries(hsl)) Object.assign(p.hsl[c], { tono: h, saturacion: s, luminancia: l });
      Object.assign(p.gradacion.medios, { tono: 1, saturacion: 8 });
      p.gradacion.equilibrio = -8;
    }),
  },
  {
    id: 'warm-interior',
    builtin: true,
    preset: build('Warm Editorial · Interior', p => {
      Object.assign(p.luz, { exposicion: 0.1, contraste: 10, iluminaciones: -45, sombras: 15, blancos: -15, negros: -18 });
      Object.assign(p.color, { temperatura: -7, matiz: 4, intensidad: -5, saturacion: -8 });
      Object.assign(p.efectos, { textura: -5, claridad: -3 });
      Object.assign(p.hsl.rojo, { tono: 0, saturacion: -25, luminancia: 0 });
      Object.assign(p.hsl.naranja, { tono: 0, saturacion: -8, luminancia: 8 });
      Object.assign(p.hsl.amarillo, { tono: -10, saturacion: -30, luminancia: 5 });
      Object.assign(p.hsl.azul, { tono: -5, saturacion: -25, luminancia: -8 });
      Object.assign(p.gradacion.sombras, { tono: 35, saturacion: 5 });
      Object.assign(p.gradacion.medios, { tono: 38, saturacion: 6 });
      Object.assign(p.gradacion.iluminaciones, { tono: 45, saturacion: 8 });
    }),
  },
];

// ---------------------------------------------------------------- Importador

const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

function num(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const m = v.replace(',', '.').match(/[-+]?\d*\.?\d+/);
    return m ? parseFloat(m[0]) : NaN;
  }
  return NaN;
}

const aliases = (obj) => {
  const out = {};
  for (const [target, list] of Object.entries(obj)) for (const a of list) out[a] = target;
  return out;
};

const BASIC = aliases({
  'luz.exposicion': ['exposicion', 'exposure', 'exposure2012'],
  'luz.contraste': ['contraste', 'contrast', 'contrast2012'],
  'luz.iluminaciones': ['iluminaciones', 'altasluces', 'luces', 'highlights', 'highlights2012'],
  'luz.sombras': ['sombras', 'shadows', 'shadows2012'],
  'luz.blancos': ['blancos', 'whites', 'whites2012'],
  'luz.negros': ['negros', 'blacks', 'blacks2012'],
  'color.temperatura': ['temperatura', 'temperaturajpeg', 'temperature', 'temp', 'incrementaltemperature'],
  'color.matiz': ['matiz', 'tint', 'tinte', 'incrementaltint'],
  'color.intensidad': ['intensidad', 'vibrance', 'vibrancia', 'vivacidad', 'vitalidad'],
  'color.saturacion': ['saturacion', 'saturation'],
  'efectos.textura': ['textura', 'texture'],
  'efectos.claridad': ['claridad', 'clarity', 'clarity2012'],
  'efectos.neblina': ['borrarneblina', 'neblina', 'dehaze', 'eliminarneblina', 'quitarneblina'],
  'efectos.nitidez': ['nitidez', 'enfoque', 'sharpening', 'sharpness', 'sharpen', 'sharpness2012'],
  'efectos.vineta': ['vineta', 'vinetas', 'vignette', 'vignetteamount', 'postcropvignetteamount'],
  'efectos.grano': ['grano', 'grain', 'grainamount'],
});

const COLORS = aliases({
  rojo: ['rojo', 'rojos', 'red', 'reds'],
  naranja: ['naranja', 'naranjas', 'orange', 'oranges'],
  amarillo: ['amarillo', 'amarillos', 'yellow', 'yellows'],
  verde: ['verde', 'verdes', 'green', 'greens'],
  aguamarina: ['aguamarina', 'aguamarinas', 'aqua', 'aquas', 'cian', 'cyan', 'turquesa'],
  azul: ['azul', 'azules', 'blue', 'blues'],
  purpura: ['purpura', 'purpuras', 'morado', 'violeta', 'purple', 'purples'],
  magenta: ['magenta', 'magentas'],
});

const PROPS = aliases({
  tono: ['tono', 'hue', 'matiz', 'h'],
  saturacion: ['saturacion', 'saturation', 'sat', 's'],
  luminancia: ['luminancia', 'luminance', 'luminosidad', 'lum', 'l'],
});

const ZONE_ALIAS = aliases({
  sombras: ['sombras', 'shadows', 'shadow'],
  medios: ['medios', 'mediostonos', 'tonosmedios', 'midtones', 'midtone', 'medio'],
  iluminaciones: ['iluminaciones', 'luces', 'altasluces', 'highlights', 'highlight'],
  global: ['global'],
});

const GRADE_CTX = new Set(['gradacion', 'gradaciondecolor', 'gradaciondelcolor', 'colorgrading', 'grading', 'colorgrade',
  'splittoning', 'virado', 'viradoparcial', 'etalonaje']);
const GRADE_GLOBAL = aliases({ equilibrio: ['equilibrio', 'balance'], fusion: ['fusion', 'blending', 'mezcla'] });
const CURVE_CTX = new Set(['curva', 'curvadetonos', 'curvadetono', 'curvas', 'tonecurve', 'curve', 'parametriccurve', 'curvaparametrica']);
const CURVE_ZONE = aliases({
  sombras: ['sombras', 'shadows'], oscuros: ['oscuros', 'darks', 'tonososcuros'],
  claros: ['claros', 'lights', 'tonosclaros'], iluminaciones: ['iluminaciones', 'luces', 'highlights'],
});
const GENERIC = new Set(['valor', 'value', 'val', 'cantidad', 'amount', 'ajustes', 'settings', 'preset', 'valores']);
const LABEL_KEYS = new Set(['color', 'canal', 'name', 'nombre', 'zona', 'zone', 'channel', 'ajuste', 'parametro', 'setting']);

const XMP_COLOR = { red: 'rojo', orange: 'naranja', yellow: 'amarillo', green: 'verde', aqua: 'aguamarina', blue: 'azul', purple: 'purpura', magenta: 'magenta' };
const XMP_PROP = { hue: 'tono', saturation: 'saturacion', luminance: 'luminancia', sat: 'saturacion', lum: 'luminancia' };
const XMP_ZONE = { shadow: 'sombras', midtone: 'medios', highlight: 'iluminaciones', global: 'global' };

function flatten(obj, path, out) {
  if (Array.isArray(obj)) { obj.forEach(o => flatten(o, path, out)); return; }
  if (obj && typeof obj === 'object') {
    let p = path;
    for (const [k, v] of Object.entries(obj)) if (typeof v === 'string' && LABEL_KEYS.has(norm(k)) && isNaN(num(v))) p = p.concat(norm(v));
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'string' && LABEL_KEYS.has(norm(k)) && isNaN(num(v))) continue;
      flatten(v, p.concat(norm(k)), out);
    }
    return;
  }
  out.push([path, obj]);
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function setPath(p, path, v) {
  const [sec, key] = path.split('.');
  const lim = key === 'exposicion' ? [-5, 5] : key === 'grano' ? [0, 100] : key === 'nitidez' ? [0, 150] : [-100, 100];
  p[sec][key] = clamp(v, ...lim);
}
function setGrade(p, zone, prop, v) {
  const lim = prop === 'tono' ? [0, 360] : prop === 'saturacion' ? [0, 100] : [-100, 100];
  p.gradacion[zone][prop] = clamp(prop === 'tono' ? ((v % 360) + 360) % 360 : v, ...lim);
}

function resolve(p, rawPath, value) {
  const v = num(value);
  if (isNaN(v)) return false;
  const T = rawPath.filter(t => t && !GENERIC.has(t));
  if (!T.length) return false;
  const leaf = T[T.length - 1];

  // 1) Nombres exactos de Lightroom (XMP o JSON con claves crs).
  let m = leaf.match(/^(hue|saturation|luminance)adjustment(red|orange|yellow|green|aqua|blue|purple|magenta)$/);
  if (m) { p.hsl[XMP_COLOR[m[2]]][XMP_PROP[m[1]]] = clamp(v, -100, 100); return true; }
  m = leaf.match(/^colorgrade(shadow|midtone|highlight|global)(hue|sat|lum)$/);
  if (m) { setGrade(p, XMP_ZONE[m[1]], XMP_PROP[m[2]], v); return true; }
  m = leaf.match(/^splittoning(shadow|highlight)(hue|saturation)$/);
  if (m) { setGrade(p, XMP_ZONE[m[1]], XMP_PROP[m[2]], v); return true; }
  if (leaf === 'colorgradeblending') { p.gradacion.fusion = clamp(v, 0, 100); return true; }
  if (leaf === 'colorgradebalance' || leaf === 'splittoningbalance') { p.gradacion.equilibrio = clamp(v, -100, 100); return true; }
  if (leaf === 'temperature' && Math.abs(v) > 200) return false; // Kelvin absolutos (RAW): no aplica a JPEG
  m = leaf.match(/^parametric(shadows|darks|lights|highlights)$/);
  if (m) { p.curva[CURVE_ZONE[m[1]]] = clamp(v, -100, 100); return true; }

  // Curva de tonos paramétrica
  if (T.some(t => CURVE_CTX.has(t)) && CURVE_ZONE[leaf]) { p.curva[CURVE_ZONE[leaf]] = clamp(v, -100, 100); return true; }

  // 2) Mezclador HSL: hay un color en la ruta.
  const colorTok = T.find(t => COLORS[t]);
  if (colorTok) {
    const propTok = [...T].reverse().find(t => t !== colorTok && PROPS[t]);
    if (!propTok) return false;
    p.hsl[COLORS[colorTok]][PROPS[propTok]] = clamp(v, -100, 100);
    return true;
  }

  // 3) Gradación de color.
  const inGrade = T.some(t => GRADE_CTX.has(t));
  const zoneTok = T.slice(0, -1).find(t => ZONE_ALIAS[t]);
  if (inGrade || (zoneTok && PROPS[leaf])) {
    if (GRADE_GLOBAL[leaf]) {
      const k = GRADE_GLOBAL[leaf];
      p.gradacion[k] = k === 'fusion' ? clamp(v, 0, 100) : clamp(v, -100, 100);
      return true;
    }
    if (zoneTok && PROPS[leaf]) { setGrade(p, ZONE_ALIAS[zoneTok], PROPS[leaf], v); return true; }
    if (inGrade) return false;
  }

  // 4) Ajustes básicos.
  const basicTok = [...T].reverse().find(t => BASIC[t]);
  if (basicTok) { setPath(p, BASIC[basicTok], v); return true; }
  return false;
}

function fromObject(obj) {
  const p = emptyPreset();
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    const n = obj.nombre || obj.name || obj.titulo || obj.title;
    if (typeof n === 'string') p.nombre = n;
  }
  const flat = [];
  flatten(obj, [], flat);
  let count = 0;
  const unknown = [];
  for (const [path, value] of flat) {
    if (typeof value === 'string' && isNaN(num(value))) continue;
    if (resolve(p, path, value)) count++;
    else unknown.push(path.join('.'));
  }
  return { preset: p, count, unknown };
}

function fromXmp(text) {
  const obj = {};
  for (const m of text.matchAll(/crs:(\w+)\s*=\s*"([^"]*)"/g)) obj[m[1]] = m[2];
  for (const m of text.matchAll(/<crs:(\w+)>([^<]*)<\/crs:\1>/g)) obj[m[1]] = m[2];
  const name = text.match(/<crs:Name>[\s\S]*?<rdf:li[^>]*>([^<]+)<\/rdf:li>/);
  const r = fromObject(obj);
  if (name) r.preset.nombre = name[1].trim();
  // En XMP aparecen muchos campos técnicos: no los mostramos como desconocidos.
  r.unknown = [];
  return r;
}

export function parsePresetText(text) {
  text = String(text || '').trim();
  if (!text) throw new Error('Pegá el JSON (o el contenido del .xmp) en el cuadro.');
  if (/crs:|<x:xmpmeta/i.test(text)) return fromXmp(text);
  const t = text.replace(/```[a-z]*/gi, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('No encontré un bloque JSON (tiene que empezar con { y terminar con }).');
  let js = t.slice(a, b + 1);
  let obj;
  try { obj = JSON.parse(js); } catch {
    js = js
      .replace(/[“”]/g, '"')
      .replace(/\/\/[^\n]*/g, '')
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/:\s*\+(\d)/g, ':$1')
      .replace(/(\d),(\d)/g, '$1.$2');
    try { obj = JSON.parse(js); } catch (e) { throw new Error('El JSON tiene un error de formato: ' + e.message); }
  }
  const r = fromObject(obj);
  if (!r.count) throw new Error('Leí el JSON pero no reconocí ningún ajuste.');
  return r;
}

export const CHATGPT_PROMPT = `Analizá el estilo de edición de color de esta imagen (si te paso también la original, basate en la diferencia entre las dos) y traducilo a ajustes de Lightroom.

Respondé SOLO con un bloque JSON con esta estructura exacta, sin texto adicional:

{
  "nombre": "Nombre del estilo",
  "luz": { "exposicion": 0, "contraste": 0, "iluminaciones": 0, "sombras": 0, "blancos": 0, "negros": 0 },
  "color": { "temperatura": 0, "matiz": 0, "intensidad": 0, "saturacion": 0 },
  "efectos": { "textura": 0, "claridad": 0, "neblina": 0, "nitidez": 0, "vineta": 0, "grano": 0 },
  "curva": { "sombras": 0, "oscuros": 0, "claros": 0, "iluminaciones": 0 },
  "hsl": {
    "rojo": { "tono": 0, "saturacion": 0, "luminancia": 0 },
    "naranja": { "tono": 0, "saturacion": 0, "luminancia": 0 },
    "amarillo": { "tono": 0, "saturacion": 0, "luminancia": 0 },
    "verde": { "tono": 0, "saturacion": 0, "luminancia": 0 },
    "aguamarina": { "tono": 0, "saturacion": 0, "luminancia": 0 },
    "azul": { "tono": 0, "saturacion": 0, "luminancia": 0 },
    "purpura": { "tono": 0, "saturacion": 0, "luminancia": 0 },
    "magenta": { "tono": 0, "saturacion": 0, "luminancia": 0 }
  },
  "gradacion": {
    "sombras": { "tono": 0, "saturacion": 0, "luminancia": 0 },
    "medios": { "tono": 0, "saturacion": 0, "luminancia": 0 },
    "iluminaciones": { "tono": 0, "saturacion": 0, "luminancia": 0 },
    "global": { "tono": 0, "saturacion": 0, "luminancia": 0 },
    "equilibrio": 0,
    "fusion": 50
  }
}

Reglas:
- "curva" es la curva de tonos paramétrica de Lightroom (regiones Sombras, Oscuros, Claros e Iluminaciones).
- Estimá los valores mirando el resultado real (cuánto se oscureció o aclaró cada zona), no valores "típicos" de un estilo.
- Escala de Lightroom: -100 a 100, salvo exposición (-2 a 2, en pasos), nitidez y grano (0 a 150 y 0 a 100), tono de la gradación (0 a 360 grados), saturación de la gradación (0 a 100) y fusión (0 a 100).
- "temperatura" y "matiz" son relativos (escala JPEG), no en Kelvin.
- "intensidad" es Vibrance; "neblina" es Borrar neblina; "vineta" negativa oscurece los bordes.
- Solo ajustes globales de tono y color reproducibles con estos controles: no describas cambios de fondo, desenfoque ni retoque de rostros.`;
