import { Engine, buildUniforms } from './engine.js';
import { learnStyle } from './learn.js';
import {
  BUILTIN, HSL_COLORS, HSL_LABELS, HSL_SWATCH, ZONES, ZONE_LABELS,
  clonePreset, parsePresetText, CHATGPT_PROMPT,
} from './presets.js';

const $ = id => document.getElementById(id);
const PREVIEW_MAX = 1600;
const LS_PRESETS = 'revelado.presets.v1';
const LS_LAST = 'revelado.last.v1';

// ------------------------------------------------------------------ Estado
const state = {
  photos: [],          // { id, file, thumb, adj: {exp,temp,tint} }
  cur: -1,
  custom: loadCustom(),
  presetId: lsGet(LS_LAST) || 'warm-editorial',
  working: null,
  dirty: false,
  intensity: 100,
  hslColor: 'naranja',
  zone: 'sombras',
  showOriginal: false,
};

function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }
function loadCustom() {
  try { return JSON.parse(localStorage.getItem(LS_PRESETS) || '[]'); } catch { return []; }
}
function saveCustom() { lsSet(LS_PRESETS, JSON.stringify(state.custom)); }

const allPresets = () => [...BUILTIN, ...state.custom];
const findPreset = id => allPresets().find(p => p.id === id);

// ------------------------------------------------------------------ Motor
let engine;
try { engine = new Engine($('view')); } catch (e) { alert('No se pudo iniciar el editor: ' + e.message); }

let rafPending = false;
function draw() {
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(() => {
    rafPending = false;
    const p = state.photos[state.cur];
    if (!engine || !engine.ready || !p) return;
    engine.render(state.showOriginal
      ? buildUniforms(state.working, 0, null)
      : buildUniforms(state.working, state.intensity / 100, p.adj));
  });
}

// ------------------------------------------------------------------ Imágenes
function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No se pudo leer ' + (file.name || 'la imagen'))); };
    img.src = url;
  });
}

function toCanvas(img, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, w, h);
  return c;
}

function fitLong(w, h, max) {
  const s = Math.min(1, max / Math.max(w, h));
  return [Math.round(w * s), Math.round(h * s)];
}

function exportDims(w, h, mode) {
  const maxTex = engine ? Math.min(engine.maxSize, 4096) : 4096;
  let s = 1;
  if (mode !== 'max') s = Math.min(1, Number(mode) / Math.min(w, h));
  s = Math.min(s, maxTex / Math.max(w, h), Math.sqrt(16e6 / (w * h)));
  return [Math.round(w * s), Math.round(h * s)];
}

async function addFiles(files) {
  const list = [...files].filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name));
  if (!list.length) return;
  const first = state.photos.length;
  for (const file of list) {
    const p = { id: Math.random().toString(36).slice(2), file, thumb: '', adj: { exp: 0, temp: 0, tint: 0 } };
    state.photos.push(p);
  }
  renderStrip();
  selectPhoto(first);
  // Miniaturas en segundo plano
  for (const p of state.photos.slice(first)) {
    try {
      const img = await loadImage(p.file);
      const [w, h] = fitLong(img.naturalWidth, img.naturalHeight, 160);
      const c = toCanvas(img, w, h);
      p.thumb = c.toDataURL('image/jpeg', 0.7);
      c.width = 0; c.height = 0;
      renderStrip();
    } catch { /* se muestra sin miniatura */ }
  }
}

let loadToken = 0;
async function selectPhoto(i) {
  if (i < 0 || i >= state.photos.length) {
    state.cur = -1;
    $('view').hidden = true; $('empty').hidden = false; $('hint').hidden = true;
    renderStrip(); syncAll();
    return;
  }
  state.cur = i;
  renderStrip(); syncAll();
  const token = ++loadToken;
  $('busy').hidden = false;
  try {
    const img = await loadImage(state.photos[i].file);
    if (token !== loadToken) return;
    const [w, h] = fitLong(img.naturalWidth, img.naturalHeight, PREVIEW_MAX);
    const c = toCanvas(img, w, h);
    engine.setSource(c);
    c.width = 0; c.height = 0;
    $('view').hidden = false; $('empty').hidden = true; $('hint').hidden = false;
    draw();
  } catch (e) {
    toast(e.message);
  } finally {
    if (token === loadToken) $('busy').hidden = true;
  }
}

function removePhoto(i) {
  state.photos.splice(i, 1);
  selectPhoto(Math.min(i, state.photos.length - 1));
}

function renderStrip() {
  const strip = $('strip');
  strip.querySelectorAll('.thumb').forEach(n => n.remove());
  state.photos.forEach((p, i) => {
    const b = document.createElement('button');
    b.className = 'thumb' + (i === state.cur ? ' on' : '');
    if (p.thumb) b.style.backgroundImage = `url(${p.thumb})`;
    b.setAttribute('aria-label', 'Foto ' + (i + 1));
    b.onclick = () => { if (i !== state.cur) selectPhoto(i); };
    if (i === state.cur) {
      const x = document.createElement('button');
      x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'Quitar foto');
      x.onclick = e => { e.stopPropagation(); removePhoto(i); };
      b.appendChild(x);
    }
    strip.appendChild(b);
  });
  $('btnExportAll').textContent = state.photos.length > 1 ? `Exportar todas (${state.photos.length})` : 'Exportar';
  $('btnExportAll').disabled = $('btnExportOne').disabled = !state.photos.length;
}

for (const id of ['fileInput', 'fileInput0']) {
  $(id).addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
}

// Mantener apretado = ver original
const stage = $('stage');
const showOrig = on => {
  if (state.cur < 0) return;
  state.showOriginal = on; $('badge').hidden = !on; draw();
};
stage.addEventListener('pointerdown', e => { if (state.cur >= 0 && e.target.id === 'view') showOrig(true); });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) stage.addEventListener(ev, () => { if (state.showOriginal) showOrig(false); });
stage.addEventListener('contextmenu', e => e.preventDefault());

// ------------------------------------------------------------------ Presets
function selectPreset(id) {
  const p = findPreset(id) || BUILTIN[0];
  state.presetId = p.id;
  state.working = clonePreset(p.preset);
  state.dirty = false;
  lsSet(LS_LAST, p.id);
  renderChips(); syncAll(); draw();
}

function renderChips() {
  const box = $('chips');
  box.innerHTML = '';
  for (const p of allPresets()) {
    const b = document.createElement('button');
    b.className = 'chip' + (p.id === state.presetId ? ' on' : '');
    b.textContent = p.preset.nombre;
    b.onclick = () => selectPreset(p.id);
    box.appendChild(b);
  }
  const cur = findPreset(state.presetId);
  $('btnDelete').hidden = !cur || cur.builtin;
}

function markDirty() {
  state.dirty = true;
  $('dirty').hidden = false;
}

function addCustom(preset) {
  const id = 'c_' + Date.now().toString(36);
  state.custom.push({ id, preset: clonePreset(preset) });
  saveCustom();
  selectPreset(id);
  return id;
}

$('btnSaveAs').onclick = () => {
  const name = prompt('Nombre del estilo nuevo:', state.working.nombre + ' (mío)');
  if (!name) return;
  const p = clonePreset(state.working);
  p.nombre = name.trim();
  addCustom(p);
  toast('Estilo guardado');
};
$('btnReset').onclick = () => selectPreset(state.presetId);
$('btnDelete').onclick = () => {
  const cur = findPreset(state.presetId);
  if (!cur || cur.builtin) return;
  if (!confirm(`¿Eliminar el estilo "${cur.preset.nombre}"?`)) return;
  state.custom = state.custom.filter(p => p.id !== cur.id);
  saveCustom();
  selectPreset(BUILTIN[0].id);
};
$('btnJson').onclick = () => {
  $('jsonTitle').textContent = 'JSON · ' + state.working.nombre;
  $('jsonText').value = JSON.stringify(state.working, null, 2);
  $('dlgJson').showModal();
};
$('btnCopyJson').onclick = () => copy($('jsonText').value, 'JSON copiado');

// ------------------------------------------------------------------ Sliders
const syncers = [];
function syncAll() {
  syncers.forEach(s => s());
  $('dirty').hidden = !state.dirty;
}

const fmt = (v, step) => {
  const d = step < 1 ? (step < 0.1 ? 2 : 1) : 0;
  const s = Number(v).toFixed(d).replace('.', ',');
  return v > 0 ? '+' + s : s;
};

function slider(parent, { label, min, max, step = 1, get, set, def = 0, note, unsigned, onChange }) {
  const wrap = document.createElement('div');
  wrap.className = 'slider';
  const id = 's' + Math.random().toString(36).slice(2);
  wrap.innerHTML = `<label for="${id}">${label}${note ? `<span class="note">${note}</span>` : ''}</label><output></output>
    <input id="${id}" type="range" min="${min}" max="${max}" step="${step}">`;
  const input = wrap.querySelector('input');
  const out = wrap.querySelector('output');
  const show = v => { out.textContent = unsigned ? String(Math.round(v)) + (unsigned === true ? '' : unsigned) : fmt(v, step); };
  const sync = () => { const v = get(); input.value = v; show(v); input.disabled = get() === undefined; };
  input.addEventListener('input', () => {
    const v = parseFloat(input.value);
    set(v); show(v); (onChange || (() => {}))(); draw();
  });
  // Doble toque en el nombre: vuelve al valor por defecto
  wrap.querySelector('label').addEventListener('dblclick', () => {
    set(def); sync(); (onChange || (() => {}))(); draw();
  });
  parent.appendChild(wrap);
  syncers.push(sync);
  return sync;
}

function title(parent, text) {
  const h = document.createElement('div');
  h.className = 'group-title';
  h.textContent = text;
  parent.appendChild(h);
}

function buildMainSliders() {
  const box = $('mainSliders');
  const photo = () => state.photos[state.cur];
  slider(box, { label: 'Intensidad del estilo', min: 0, max: 150, step: 1, def: 100, unsigned: '%',
    get: () => state.intensity, set: v => { state.intensity = v; } });
  title(box, 'Solo esta foto');
  const adj = (key, label, min, max, step) => slider(box, {
    label, min, max, step,
    get: () => photo() ? photo().adj[key] : 0,
    set: v => { if (photo()) photo().adj[key] = v; },
  });
  adj('exp', 'Exposición', -2, 2, 0.05);
  adj('temp', 'Temperatura', -50, 50, 1);
  adj('tint', 'Matiz', -50, 50, 1);
}

function buildFineSliders() {
  const box = $('fineSliders');
  const W = () => state.working;
  const field = (sec, key, label, min = -100, max = 100, step = 1, extra = {}) => slider(box, {
    label, min, max, step, ...extra,
    get: () => W()[sec][key], set: v => { W()[sec][key] = v; }, onChange: markDirty,
  });

  title(box, 'Luz');
  field('luz', 'exposicion', 'Exposición', -2, 2, 0.05);
  field('luz', 'contraste', 'Contraste');
  field('luz', 'iluminaciones', 'Iluminaciones');
  field('luz', 'sombras', 'Sombras');
  field('luz', 'blancos', 'Blancos');
  field('luz', 'negros', 'Negros');

  title(box, 'Color');
  field('color', 'temperatura', 'Temperatura');
  field('color', 'matiz', 'Matiz');
  field('color', 'intensidad', 'Intensidad');
  field('color', 'saturacion', 'Saturación');

  title(box, 'Efectos');
  field('efectos', 'textura', 'Textura');
  field('efectos', 'claridad', 'Claridad');
  field('efectos', 'neblina', 'Borrar neblina');
  field('efectos', 'nitidez', 'Nitidez', 0, 150, 1, { unsigned: true });
  field('efectos', 'vineta', 'Viñeta');
  field('efectos', 'grano', 'Grano', 0, 100, 1, { unsigned: true });

  title(box, 'Curva de tonos');
  field('curva', 'sombras', 'Sombras');
  field('curva', 'oscuros', 'Oscuros');
  field('curva', 'claros', 'Claros');
  field('curva', 'iluminaciones', 'Iluminaciones');

  // Mezclador HSL
  title(box, 'Mezclador de colores (HSL)');
  const seg = document.createElement('div');
  seg.className = 'seg';
  box.appendChild(seg);
  const segBtns = HSL_COLORS.map((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span class="dot" style="background:${HSL_SWATCH[i]}"></span>${HSL_LABELS[i]}`;
    b.onclick = () => { state.hslColor = c; syncAll(); };
    seg.appendChild(b);
    return b;
  });
  syncers.push(() => segBtns.forEach((b, i) => b.classList.toggle('on', HSL_COLORS[i] === state.hslColor)));
  for (const [key, label] of [['tono', 'Tono'], ['saturacion', 'Saturación'], ['luminancia', 'Luminancia']]) {
    slider(box, {
      label, min: -100, max: 100,
      get: () => W().hsl[state.hslColor][key], set: v => { W().hsl[state.hslColor][key] = v; }, onChange: markDirty,
    });
  }

  // Gradación de color
  title(box, 'Gradación de color');
  const seg2 = document.createElement('div');
  seg2.className = 'seg';
  box.appendChild(seg2);
  const zoneBtns = ZONES.map((z, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = ZONE_LABELS[i];
    b.onclick = () => { state.zone = z; syncAll(); };
    seg2.appendChild(b);
    return b;
  });
  syncers.push(() => zoneBtns.forEach((b, i) => {
    b.classList.toggle('on', ZONES[i] === state.zone);
    const z = state.working && state.working.gradacion[ZONES[i]];
    const dot = z && z.saturacion > 0 ? `<span class="dot" style="background:hsl(${z.tono} 60% 55%)"></span>` : '';
    b.innerHTML = dot + ZONE_LABELS[i];
  }));
  const zf = (key, label, min, max, extra = {}) => slider(box, {
    label, min, max, ...extra,
    get: () => W().gradacion[state.zone][key], set: v => { W().gradacion[state.zone][key] = v; }, onChange: () => { markDirty(); syncAll(); },
  });
  zf('tono', 'Tono', 0, 360, { unsigned: '°' });
  zf('saturacion', 'Saturación', 0, 100, { unsigned: true });
  zf('luminancia', 'Luminancia', -100, 100);
  slider(box, { label: 'Equilibrio', min: -100, max: 100,
    get: () => W().gradacion.equilibrio, set: v => { W().gradacion.equilibrio = v; }, onChange: markDirty });
  slider(box, { label: 'Fusión', min: 0, max: 100, def: 50, unsigned: true,
    get: () => W().gradacion.fusion, set: v => { W().gradacion.fusion = v; }, onChange: markDirty });
}

// ------------------------------------------------------------------ Importar
const importMsg = (text, cls = '') => { const m = $('importMsg'); m.textContent = text; m.className = 'msg ' + cls; };

$('btnImport').onclick = () => {
  importMsg('');
  $('dlgImport').showModal();
};

// Pestañas del diálogo
const showTab = learn => {
  $('tabLearn').classList.toggle('on', learn); $('tabJson').classList.toggle('on', !learn);
  $('paneLearn').hidden = !learn; $('paneJson').hidden = learn;
};
$('tabLearn').onclick = () => showTab(true);
$('tabJson').onclick = () => showTab(false);

// Copiar estilo de un par original / editada
const learnFiles = { orig: null, edit: null };
const learnMsg = (text, cls = '') => { const m = $('learnMsg'); m.textContent = text; m.className = 'msg ' + cls; };
for (const [key, inputId, boxId] of [['orig', 'learnOrig', 'pickOrig'], ['edit', 'learnEdit', 'pickEdit']]) {
  $(inputId).addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    learnFiles[key] = f;
    const box = $(boxId), im = box.querySelector('img');
    if (im.src) URL.revokeObjectURL(im.src);
    im.src = URL.createObjectURL(f); im.hidden = false; box.classList.add('has');
    $('btnLearn').disabled = !(learnFiles.orig && learnFiles.edit);
    learnMsg('');
  });
}
$('btnLearn').onclick = async () => {
  const btn = $('btnLearn'), prog = $('learnProg');
  btn.disabled = true; prog.hidden = false; prog.value = 0;
  try {
    const [o, e] = await Promise.all([loadImage(learnFiles.orig), loadImage(learnFiles.edit)]);
    const r = await learnStyle(o, e, (f, text) => { prog.value = f; learnMsg(text); });
    if (r.alignQuality < 0.35) {
      learnMsg('No pude alinear las dos fotos: ¿son la misma toma? Probá con el par correcto.', 'err');
      return;
    }
    const name = $('learnName').value.trim() || 'Copiado ' + new Date().toLocaleDateString('es-AR');
    r.preset.nombre = name;
    addCustom(r.preset);
    const pct = Math.round((1 - r.after / r.before) * 100);
    $('dlgImport').close();
    toast(`"${name}" listo: diferencia reducida ${pct}%`);
  } catch (err) {
    learnMsg('Error: ' + err.message, 'err');
  } finally {
    btn.disabled = !(learnFiles.orig && learnFiles.edit);
    prog.hidden = true;
  }
};
$('btnPrompt').onclick = () => copy(CHATGPT_PROMPT, 'Pedido copiado: pegalo en ChatGPT junto con la imagen');
$('importFile').addEventListener('change', async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  $('importText').value = await f.text();
  if (!$('importName').value) $('importName').value = f.name.replace(/\.(json|xmp|txt)$/i, '');
  tryParse();
});
$('importText').addEventListener('input', () => importMsg(''));

function tryParse() {
  try {
    const r = parsePresetText($('importText').value);
    let msg = `Reconocí ${r.count} ajustes.`;
    if (r.unknown.length) msg += `\nNo reconocí: ${r.unknown.slice(0, 6).join(', ')}${r.unknown.length > 6 ? '…' : ''}`;
    importMsg(msg, 'ok');
    return r;
  } catch (e) {
    importMsg(e.message, 'err');
    return null;
  }
}

$('btnImportApply').onclick = () => {
  const r = tryParse();
  if (!r) return;
  const name = $('importName').value.trim() || (r.preset.nombre !== 'Sin título' ? r.preset.nombre : 'Estilo importado');
  r.preset.nombre = name;
  addCustom(r.preset);
  $('dlgImport').close();
  $('importText').value = ''; $('importName').value = '';
  toast(`"${name}" guardado y aplicado`);
};

// ------------------------------------------------------------------ Exportar
let exportEngine = null;
let exported = [];

async function exportPhotos(indices) {
  if (!indices.length) return;
  const dlg = $('dlgExport');
  const prog = $('exportProg');
  $('btnShare').hidden = true; $('btnDownload').hidden = true;
  prog.hidden = false; prog.max = indices.length; prog.value = 0;
  $('exportMsg').textContent = 'Procesando…';
  dlg.showModal();
  exported = [];
  try {
    if (!exportEngine) exportEngine = new Engine(document.createElement('canvas'));
    const mode = $('exportSize').value;
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    for (const [n, i] of indices.entries()) {
      const p = state.photos[i];
      $('exportMsg').textContent = `Procesando ${n + 1} de ${indices.length}…`;
      const img = await loadImage(p.file);
      const [w, h] = exportDims(img.naturalWidth, img.naturalHeight, mode);
      const src = toCanvas(img, w, h);
      exportEngine.setSource(src);
      src.width = 0; src.height = 0;
      exportEngine.render(buildUniforms(state.working, state.intensity / 100, p.adj));
      const blob = await new Promise(r => exportEngine.canvas.toBlob(r, 'image/jpeg', 0.92));
      if (!blob) throw new Error('No se pudo generar la imagen (memoria insuficiente). Probá con un tamaño menor.');
      exported.push(new File([blob], `revelado_${stamp}_${String(i + 1).padStart(2, '0')}.jpg`, { type: 'image/jpeg' }));
      prog.value = n + 1;
      await new Promise(r => setTimeout(r, 0));
    }
    const canShare = navigator.canShare && navigator.canShare({ files: exported });
    $('exportMsg').textContent = exported.length === 1
      ? 'Lista. ' + (canShare ? 'Tocá "Guardar en Fotos" y elegí "Guardar imagen".' : 'Tocá "Descargar".')
      : `Listas ${exported.length} fotos. ` + (canShare ? 'Tocá "Guardar en Fotos" y elegí "Guardar imágenes".' : 'Tocá "Descargar".');
    prog.hidden = true;
    $('btnShare').hidden = !canShare;
    $('btnDownload').hidden = false;
  } catch (e) {
    $('exportMsg').textContent = 'Error: ' + e.message;
    prog.hidden = true;
  }
}

$('btnShare').onclick = async () => {
  try { await navigator.share({ files: exported }); } catch (e) { if (e.name !== 'AbortError') toast('No se pudo compartir: ' + e.message); }
};
$('btnDownload').onclick = () => {
  exported.forEach((f, n) => setTimeout(() => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, n * 350));
};
$('btnExportOne').onclick = () => exportPhotos(state.cur >= 0 ? [state.cur] : []);
$('btnExportAll').onclick = () => exportPhotos(state.photos.map((_, i) => i));

// ------------------------------------------------------------------ Utilidades
let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2800);
}
async function copy(text, okMsg) {
  try { await navigator.clipboard.writeText(text); toast(okMsg); }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(okMsg); } catch { toast('No se pudo copiar'); }
    ta.remove();
  }
}

// ------------------------------------------------------------------ Inicio
buildMainSliders();
buildFineSliders();
selectPreset(state.presetId);
renderStrip();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
