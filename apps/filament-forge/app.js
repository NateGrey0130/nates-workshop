// ─── STATE ───
let ofdBrands = [];
let ofdFilaments = [];
let selectedFilament = null;
let currentIntent = 'quality';
let modelData = null;

// ─── PRINTER SPECS DATABASE ───
const PRINTER_SPECS = {
  // `chamber` is a description, not a boolean, because the distinction the
  // prompt needs is three-way: open frame, passively enclosed (fine for ABS/
  // ASA, no control), actively heated (a temperature Claude can reason from).
  // The old hasChamber flag also mislabelled the P2S as open - it is enclosed
  // with flap-regulated passive heat, per Bambu's own spec page.
  'bambu-p2s': { name: 'Bambu Lab P2S', maxSpeed: 500, maxAccel: 20000, maxVolFlow: 32, chamber: 'enclosed, passively heated (no active heater; ~40-50°C in practice)', bedType: 'textured PEI' },
  'bambu-p1s': { name: 'Bambu Lab P1S', maxSpeed: 500, maxAccel: 20000, maxVolFlow: 32, chamber: 'enclosed, unheated', bedType: 'textured PEI' },
  'bambu-p1p': { name: 'Bambu Lab P1P', maxSpeed: 500, maxAccel: 20000, maxVolFlow: 32, chamber: 'none (open frame)', bedType: 'cool plate' },
  'bambu-x1c': { name: 'Bambu Lab X1C', maxSpeed: 500, maxAccel: 20000, maxVolFlow: 32, chamber: 'enclosed, unheated', bedType: 'textured PEI' },
  'bambu-a1': { name: 'Bambu Lab A1', maxSpeed: 500, maxAccel: 10000, maxVolFlow: 28, chamber: 'none (open frame)', bedType: 'textured PEI' },
  'bambu-a1-mini': { name: 'Bambu Lab A1 Mini', maxSpeed: 500, maxAccel: 10000, maxVolFlow: 28, chamber: 'none (open frame)', bedType: 'textured PEI' },
  // Dual-nozzle Vortek tool changer, not modelled; the specs feed the prompt
  // as machine limits, nothing more.
  'bambu-h2c': { name: 'Bambu Lab H2C', maxSpeed: 1000, maxAccel: 20000, maxVolFlow: 40, chamber: 'actively heated, up to 65°C', bedType: 'textured PEI' },
};

// ─── INIT ───
document.addEventListener('DOMContentLoaded', () => {
  loadCatalog();
  loadUserData();

  // Drag and drop
  const uz = document.getElementById('uploadZone');
  uz.addEventListener('dragover', e => { e.preventDefault(); uz.style.borderColor = 'var(--accent)'; });
  uz.addEventListener('dragleave', () => { uz.style.borderColor = ''; });
  uz.addEventListener('drop', e => {
    e.preventDefault();
    uz.style.borderColor = '';
    if (e.dataTransfer.files.length) {
      document.getElementById('fileInput').files = e.dataTransfer.files;
      handleFileUpload({ target: { files: e.dataTransfer.files }});
    }
  });
});

// ─── CATALOG LOADING ───
// The brand/filament catalog is a D1 snapshot of the Open Filament Database,
// served by /api/filament-forge/catalog. The browser used to fetch OFD's CSVs
// directly, which made a third-party site a runtime dependency; now only
// scripts/ofd-refresh.mjs talks to OFD. Rows keep the CSV's column names, so
// everything downstream of here reads them the same as before.
async function loadCatalog() {
  const dot = document.getElementById('ofdDot');
  const txt = document.getElementById('ofdText');
  try {
    const data = await fetchJson('/api/filament-forge/catalog');
    // fetchJson answers {} for JSON it cannot parse.
    if (!data.brands || !data.filaments) throw new Error('The catalog was cut short');

    ofdBrands = data.brands;
    ofdFilaments = data.filaments;

    if (ofdFilaments.length === 0) {
      dot.className = 'dot error';
      txt.textContent = 'Catalog empty — refresh the OFD snapshot, or use manual entry';
      return;
    }

    // Enrich filaments with brand name
    const brandMap = {};
    ofdBrands.forEach(b => { brandMap[b.id] = b.name; });
    ofdFilaments.forEach(f => {
      f._brandName = brandMap[f.brand_id] || 'Unknown';
    });

    dot.className = 'dot loaded';
    txt.textContent = `${ofdFilaments.length} filaments loaded`;
    populateBrandDropdown();
  } catch (err) {
    console.error('Catalog load error:', err);
    dot.className = 'dot error';
    txt.textContent = 'Catalog unavailable — use manual entry';
  }
}

// ─── SEARCH ───
// (replaced by cascading dropdowns)

function populateBrandDropdown() {
  const sel = document.getElementById('ofdBrandSelect');
  // Sort brands alphabetically, filter to those with filaments
  const brandsWithFilaments = ofdBrands
    .filter(b => ofdFilaments.some(f => f.brand_id === b.id))
    .sort((a, b) => a.name.localeCompare(b.name));

  sel.innerHTML = '<option value="">— Select Brand —</option>';
  brandsWithFilaments.forEach(b => {
    const count = ofdFilaments.filter(f => f.brand_id === b.id).length;
    const opt = document.createElement('option');
    opt.value = b.id;
    opt.textContent = `${b.name} (${count})`;
    sel.appendChild(opt);
  });
}

function onBrandChange() {
  const brandId = document.getElementById('ofdBrandSelect').value;
  const filSel = document.getElementById('ofdFilamentSelect');

  if (!brandId) {
    filSel.innerHTML = '<option value="">Select a brand first</option>';
    filSel.disabled = true;
    clearFilament();
    return;
  }

  // Get filaments for this brand, sorted by material then name
  const brandFilaments = ofdFilaments
    .filter(f => f.brand_id === brandId)
    .sort((a, b) => {
      if (a.material !== b.material) return a.material.localeCompare(b.material);
      return a.name.localeCompare(b.name);
    });

  filSel.innerHTML = '<option value="">— Select Filament —</option>';

  // Group by material type for cleaner display
  const grouped = {};
  brandFilaments.forEach(f => {
    const mat = f.material || 'Other';
    if (!grouped[mat]) grouped[mat] = [];
    grouped[mat].push(f);
  });

  Object.keys(grouped).sort().forEach(mat => {
    const optgroup = document.createElement('optgroup');
    optgroup.label = mat;
    grouped[mat].forEach(f => {
      const opt = document.createElement('option');
      opt.value = f.id;
      const temps = (f.min_print_temperature && f.max_print_temperature)
        ? ` — ${f.min_print_temperature}–${f.max_print_temperature}°C`
        : '';
      opt.textContent = `${f.name}${temps}`;
      optgroup.appendChild(opt);
    });
    filSel.appendChild(optgroup);
  });

  filSel.disabled = false;
  clearFilament();
}

function onFilamentChange() {
  const filId = document.getElementById('ofdFilamentSelect').value;
  if (!filId) {
    clearFilament();
    return;
  }
  const f = ofdFilaments.find(x => x.id === filId);
  if (f) selectOFDFilament(f);
}

function selectOFDFilament(f) {
  selectedFilament = {
    source: 'ofd',
    brand: f._brandName,
    name: f.name,
    material: f.material,
    density: f.density,
    diameter_tolerance: f.diameter_tolerance,
    min_print_temp: f.min_print_temperature,
    max_print_temp: f.max_print_temperature,
    min_bed_temp: f.min_bed_temperature,
    max_bed_temp: f.max_bed_temperature,
    max_dry_temp: f.max_dry_temperature,
    slicer_settings: f.slicer_settings,
  };
  showSelectedFilament();
}

function useManualFilament() {
  const brand = document.getElementById('manualBrand').value.trim();
  const name = document.getElementById('manualName').value.trim();
  const material = document.getElementById('manualMaterial').value;
  if (!brand && !name) return;
  selectedFilament = {
    source: 'manual',
    brand: brand || 'Unknown',
    name: name || material,
    material,
    min_print_temp: document.getElementById('manualTempMin').value || '',
    max_print_temp: document.getElementById('manualTempMax').value || '',
    min_bed_temp: document.getElementById('manualBedMin').value || '',
    max_bed_temp: document.getElementById('manualBedMax').value || '',
  };
  showSelectedFilament();
}

function showSelectedFilament() {
  const el = document.getElementById('selectedFilament');
  document.getElementById('sfName').textContent = `${selectedFilament.brand} ${selectedFilament.name}`;
  const temps = [];
  if (selectedFilament.min_print_temp && selectedFilament.max_print_temp) {
    temps.push(`nozzle: ${selectedFilament.min_print_temp}–${selectedFilament.max_print_temp}°C`);
  }
  if (selectedFilament.min_bed_temp && selectedFilament.max_bed_temp) {
    temps.push(`bed: ${selectedFilament.min_bed_temp}–${selectedFilament.max_bed_temp}°C`);
  }
  document.getElementById('sfDetail').textContent = `${selectedFilament.material} · ${temps.join(' · ') || 'no temp data'}`;
  el.classList.add('active');
}

function clearFilament() {
  selectedFilament = null;
  document.getElementById('selectedFilament').classList.remove('active');
}

// ─── TABS ───
function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.toggle('active', c.id === `tab-${tab}`));
}

// ─── INTENT ───
function setIntent(btn) {
  document.querySelectorAll('.intent-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentIntent = btn.dataset.intent;
}

// ─── FILE UPLOAD (3MF / STL) ───
async function handleFileUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const zone = document.getElementById('uploadZone');
  const info = document.getElementById('modelInfo');

  zone.classList.add('has-file');
  zone.innerHTML = `<div class="upload-icon">✅</div><div class="upload-text">${escHtml(file.name)}</div><div class="upload-hint">${(file.size / 1024).toFixed(0)} KB — click to change</div>`;

  try {
    if (file.name.toLowerCase().endsWith('.3mf')) {
      modelData = await parse3MF(file);
    } else if (file.name.toLowerCase().endsWith('.stl')) {
      modelData = await parseSTL(file);
    }

    if (modelData) {
      info.classList.add('active');
      info.innerHTML = `
        <strong>${escHtml(modelData.filename)}</strong><br>
        Dimensions: ${modelData.width.toFixed(1)} × ${modelData.depth.toFixed(1)} × ${modelData.height.toFixed(1)} mm<br>
        Triangles: ${modelData.triangles.toLocaleString()}<br>
        Volume est: ~${modelData.volumeEst ? modelData.volumeEst.toFixed(1) + ' cm³' : 'N/A'}
      `;
    }
  } catch (err) {
    console.error('File parse error:', err);
    info.classList.add('active');
    info.innerHTML = `⚠️ Could not parse geometry — file will still be mentioned in settings context.`;
    modelData = { filename: file.name, error: true };
  }
}

async function parse3MF(file) {
  const JSZip = await loadJSZip();
  const zip = await JSZip.loadAsync(file);
  const modelFile = zip.file(/3D\/3dmodel\.model/i)?.[0] || zip.file(/\.model$/i)?.[0];
  if (!modelFile) throw new Error('No model file found in 3MF');

  const xml = await modelFile.async('text');
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');

  const vertices = doc.querySelectorAll('vertex') || [];
  const triangles = doc.querySelectorAll('triangle') || [];

  let xs = [], ys = [], zs = [];
  vertices.forEach(v => {
    xs.push(parseFloat(v.getAttribute('x')));
    ys.push(parseFloat(v.getAttribute('y')));
    zs.push(parseFloat(v.getAttribute('z')));
  });

  const width = Math.max(...xs) - Math.min(...xs);
  const depth = Math.max(...ys) - Math.min(...ys);
  const height = Math.max(...zs) - Math.min(...zs);

  return {
    filename: file.name,
    format: '3MF',
    width, depth, height,
    triangles: triangles.length,
    vertices: vertices.length,
    volumeEst: (width * depth * height) / 1000, // rough bounding box vol in cm³
  };
}

async function parseSTL(file) {
  const buffer = await file.arrayBuffer();
  const view = new DataView(buffer);

  // Check if binary STL (80 byte header + 4 byte triangle count)
  if (buffer.byteLength > 84) {
    const triCount = view.getUint32(80, true);
    const expectedSize = 80 + 4 + triCount * 50;

    if (Math.abs(expectedSize - buffer.byteLength) < 100) {
      // Binary STL
      let xs = [], ys = [], zs = [];
      for (let i = 0; i < triCount; i++) {
        const offset = 84 + i * 50 + 12; // skip normal (12 bytes)
        for (let v = 0; v < 3; v++) {
          const voff = offset + v * 12;
          xs.push(view.getFloat32(voff, true));
          ys.push(view.getFloat32(voff + 4, true));
          zs.push(view.getFloat32(voff + 8, true));
        }
      }
      const width = Math.max(...xs) - Math.min(...xs);
      const depth = Math.max(...ys) - Math.min(...ys);
      const height = Math.max(...zs) - Math.min(...zs);
      return {
        filename: file.name,
        format: 'STL (binary)',
        width, depth, height,
        triangles: triCount,
        vertices: triCount * 3,
        volumeEst: (width * depth * height) / 1000,
      };
    }
  }

  // ASCII STL fallback
  const text = new TextDecoder().decode(buffer);
  const vertexMatches = [...text.matchAll(/vertex\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+([\d.eE+-]+)/gi)];
  let xs = [], ys = [], zs = [];
  vertexMatches.forEach(m => {
    xs.push(parseFloat(m[1]));
    ys.push(parseFloat(m[2]));
    zs.push(parseFloat(m[3]));
  });

  const width = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
  const depth = ys.length ? Math.max(...ys) - Math.min(...ys) : 0;
  const height = zs.length ? Math.max(...zs) - Math.min(...zs) : 0;

  return {
    filename: file.name,
    format: 'STL (ASCII)',
    width, depth, height,
    triangles: Math.floor(vertexMatches.length / 3),
    vertices: vertexMatches.length,
    volumeEst: (width * depth * height) / 1000,
  };
}

// JSZip is vendored (apps/filament-forge/vendor/, byte-exact against cdnjs's
// published SRI for 3.10.1) and still loaded lazily — a 3MF is a zip, and
// most sessions never upload one, so the 95 KB stays off the boot path.
let jsZipLoaded = null;
async function loadJSZip() {
  if (jsZipLoaded) return jsZipLoaded;
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'vendor/jszip.min.js';
    s.onload = () => { jsZipLoaded = window.JSZip; resolve(window.JSZip); };
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

// ─── PERSISTENCE ───
// Everything the user keeps — printer config, history, presets, custom
// filaments — lives in D1 behind /api/filament-forge/data, keyed to the
// Cloudflare Access email. The in-memory arrays are the source of truth and
// every save PUTs the whole collection it changed (MediaVault's pattern).
// localStorage keeps only ff_onboarding_done, which is per-device by nature;
// the four ff_ keys it used to hold are imported once and removed.

let saveErrorShown = false;

// True once the arrays hold what the server sent. A PUT replaces a whole
// collection, so saving before then would leave this session's rows as the
// only ones stored.
let userDataLoaded = false;
let notLoadedShown = false;

// Resolves to whether the server stored it.
async function saveData(partial) {
  if (!userDataLoaded) {
    if (!notLoadedShown) {
      notLoadedShown = true;
      alert('Your saved data has not loaded, so this change was not saved, and nothing will be until it loads. Reload the page to try again.');
    }
    return false;
  }
  try {
    await fetchJson('/api/filament-forge/data', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(partial),
    });
    return true;
  } catch (err) {
    console.error('Save failed:', err);
    if (!saveErrorShown) {
      saveErrorShown = true;
      alert(`Saving to the server failed (${err.message}). Changes made this session may not survive a reload.`);
    }
    return false;
  }
}

function readLegacyLocal() {
  const parse = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
  const legacy = {
    config: parse('ff_config'),
    history: parse('ff_history') || [],
    presets: parse('ff_presets') || [],
    customFilaments: parse('ff_custom_filaments') || [],
  };
  if (!legacy.config && !legacy.history.length && !legacy.presets.length && !legacy.customFilaments.length) return null;
  return legacy;
}

async function loadUserData() {
  let data = null;
  try {
    const answer = await fetchJson('/api/filament-forge/data');
    // fetchJson answers {} for JSON it cannot parse. That is a failed load, not
    // an empty library, so it falls to the local copy below.
    if (!answer.history || !answer.presets || !answer.customFilaments) throw new Error('The answer was cut short');
    data = answer;
  } catch (err) {
    console.error('Load error:', err);
  }

  const legacy = readLegacyLocal();
  if (data) {
    const serverEmpty = !data.config && !data.history.length && !data.presets.length && !data.customFilaments.length;
    if (serverEmpty && legacy) {
      // One-time import of what this browser held before the server side
      // existed. The old keys are removed only after the PUT succeeds —
      // until then localStorage is still the only copy. A page sent in
      // answer is not a success: fetchJson throws on it.
      let imported = false;
      try {
        await fetchJson('/api/filament-forge/data', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            config: legacy.config || undefined,
            history: legacy.history,
            presets: legacy.presets,
            customFilaments: legacy.customFilaments,
          }),
        });
        imported = true;
      } catch {}
      history = legacy.history;
      presets = legacy.presets;
      customFilaments = legacy.customFilaments;
      if (legacy.config) applyConfig(legacy.config);
      if (imported) {
        ['ff_config', 'ff_history', 'ff_presets', 'ff_custom_filaments'].forEach(k => localStorage.removeItem(k));
      }
    } else {
      history = data.history;
      presets = data.presets;
      customFilaments = data.customFilaments;
      if (data.config) applyConfig(data.config);
    }
    userDataLoaded = true;
  } else if (legacy) {
    // Server unreachable: run on the local copy so the session still works,
    // save nothing, and leave the keys in place for the import to retry next
    // load.
    history = legacy.history;
    presets = legacy.presets;
    customFilaments = legacy.customFilaments;
    if (legacy.config) applyConfig(legacy.config);
  }

  renderHistory();
  renderPresets();
  renderCustomFilaments();
  updateHistoryCount();
}

function applyConfig(cfg) {
  if (cfg.printer) document.getElementById('printerModel').value = cfg.printer;
  if (cfg.nozzle) document.getElementById('nozzleSize').value = cfg.nozzle;
  if (cfg.ams) document.getElementById('hasAms').value = cfg.ams;
}

function saveConfig() {
  saveData({ config: {
    printer: document.getElementById('printerModel').value,
    nozzle: document.getElementById('nozzleSize').value,
    ams: document.getElementById('hasAms').value,
  }});
}

// Save config on change
['printerModel', 'nozzleSize', 'hasAms'].forEach(id => {
  document.getElementById(id).addEventListener('change', saveConfig);
});

// ─── GENERATE SETTINGS ───
// The shape of the answer, sent as output_config.format, so the reply is this
// JSON and nothing around it. The API wants every object closed. Every key is
// required, because an optional one can be left out of the answer, and every
// value is text, because that is what history and presets hold.
const closedObject = (properties) => ({
  type: 'object', properties, required: Object.keys(properties), additionalProperties: false,
});
const textFields = (hints) => closedObject(Object.fromEntries(
  Object.entries(hints).map(([key, description]) => [key, { type: 'string', description }])));
const textList = (description) => ({ type: 'array', description, items: { type: 'string' } });

const SETTINGS_SCHEMA = closedObject({
  temperature: textFields({
    nozzle: 'NUMBER°C',
    nozzle_first_layer: 'NUMBER°C',
    bed: 'NUMBER°C',
    bed_first_layer: 'NUMBER°C',
  }),
  speed: textFields({
    outer_wall: 'NUMBERmm/s',
    inner_wall: 'NUMBERmm/s',
    infill: 'NUMBERmm/s',
    top_surface: 'NUMBERmm/s',
    travel: 'NUMBERmm/s',
    first_layer: 'NUMBERmm/s',
  }),
  layers: textFields({
    layer_height: 'NUMBERmm',
    first_layer_height: 'NUMBERmm',
    walls: 'NUMBER',
    top_layers: 'NUMBER',
    bottom_layers: 'NUMBER',
  }),
  infill: textFields({
    density: 'NUMBER%',
    pattern: 'PATTERN_NAME',
  }),
  cooling: textFields({
    fan_speed: 'NUMBER%',
    fan_first_layers: 'NUMBER layers off',
    min_layer_time: 'NUMBERs',
    aux_fan: 'on/off',
  }),
  support: textFields({
    enabled: 'yes/no/depends on model',
    type: 'TYPE or N/A',
    threshold: 'NUMBER° or N/A',
  }),
  adhesion: textFields({
    brim: 'yes/no/recommended',
    brim_width: 'NUMBERmm or N/A',
  }),
  advanced: textFields({
    pressure_advance: 'NUMBER',
    retraction_length: 'NUMBERmm',
    retraction_speed: 'NUMBERmm/s',
    z_hop: 'NUMBERmm or off',
  }),
  bambu_studio_profile: { type: 'string', description: 'PROFILE_NAME to start from' },
  notes: textList('Important tips and warnings'),
  model_specific_notes: textList('Notes about the uploaded model; empty when there is none'),
});

async function generateSettings() {
  if (!selectedFilament) {
    alert('Please select a filament first.');
    return;
  }

  const btn = document.getElementById('btnGenerate');
  btn.innerHTML = '<span class="spinner"></span> Generating...';
  btn.classList.add('loading');
  btn.disabled = true;

  const printer = document.getElementById('printerModel').value;
  const nozzle = document.getElementById('nozzleSize').value;
  const ams = document.getElementById('hasAms').value;
  const printerSpec = PRINTER_SPECS[printer];

  // Build prompt
  let filamentCtx = `Brand: ${selectedFilament.brand}
Filament: ${selectedFilament.name}
Material: ${selectedFilament.material}`;

  if (selectedFilament.min_print_temp) filamentCtx += `\nManufacturer nozzle temp range: ${selectedFilament.min_print_temp}–${selectedFilament.max_print_temp}°C`;
  if (selectedFilament.min_bed_temp) filamentCtx += `\nManufacturer bed temp range: ${selectedFilament.min_bed_temp}–${selectedFilament.max_bed_temp}°C`;
  if (selectedFilament.density) filamentCtx += `\nDensity: ${selectedFilament.density} g/cm³`;
  if (selectedFilament.source === 'ofd') filamentCtx += `\nSource: Open Filament Database (verified community data)`;

  let modelCtx = '';
  if (modelData && !modelData.error) {
    modelCtx = `\n\nModel Information:
Filename: ${modelData.filename}
Format: ${modelData.format}
Dimensions: ${modelData.width.toFixed(1)} × ${modelData.depth.toFixed(1)} × ${modelData.height.toFixed(1)} mm
Triangle count: ${modelData.triangles.toLocaleString()}
Bounding box volume: ~${modelData.volumeEst?.toFixed(1) || 'unknown'} cm³`;
  }

  const systemPrompt = `You are an expert 3D printing settings engine. You provide optimized slicer settings for Bambu Studio.

Important rules:
- All values should be specific numbers, not ranges
- Optimize for the stated print intent
- Consider the printer's capabilities and limitations
- Factor in model geometry if provided
- Include practical tips in notes`;

  const userPrompt = `Generate optimized Bambu Studio slicer settings for:

Printer: ${printerSpec.name}
Nozzle: ${nozzle}mm
AMS: ${ams}
Max volumetric flow: ${printerSpec.maxVolFlow} mm³/s
Chamber: ${printerSpec.chamber}
Bed surface: ${printerSpec.bedType}

Filament:
${filamentCtx}

Print Intent: ${currentIntent.toUpperCase()}
${currentIntent === 'quality' ? '(Prioritize surface finish, accuracy, minimal artifacts)' : ''}
${currentIntent === 'balanced' ? '(Good balance of quality and speed)' : ''}
${currentIntent === 'speed' ? '(Maximize speed while maintaining structural integrity)' : ''}
${currentIntent === 'prototype' ? '(Fastest possible, minimal material, just needs to hold shape)' : ''}
${modelCtx}`;

  try {
    const data = await claudeRequest({
      model: CLAUDE_DEFAULT_MODEL,
      max_tokens: 2000,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
      output_config: { format: { type: 'json_schema', schema: SETTINGS_SCHEMA } },
    });

    const text = data.content.map(c => c.text || '').join('');

    document.getElementById('rawResponse').textContent = text;

    const settings = JSON.parse(text);
    renderSettings(settings);

    // Save to history and track for preset saving
    const printerSpec = PRINTER_SPECS[printer];
    const histEntry = addToHistory(selectedFilament, printerSpec.name, nozzle, currentIntent, settings, text);
    lastGeneratedResult = histEntry;

  } catch (err) {
    console.error('Generate error:', err);
    alert(`Error: ${err.message}`);
  } finally {
    btn.innerHTML = 'Generate Settings';
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

// ─── RENDER SETTINGS ───
function renderSettings(s) {
  document.getElementById('emptyState').style.display = 'none';
  const output = document.getElementById('settingsOutput');
  output.classList.add('active');

  // Title
  document.getElementById('outputTitle').textContent = `${selectedFilament.brand} ${selectedFilament.name} — Settings`;
  const printerSpec = PRINTER_SPECS[document.getElementById('printerModel').value];
  document.getElementById('outputMeta').textContent = `${printerSpec.name} · ${document.getElementById('nozzleSize').value}mm nozzle · ${currentIntent} mode`;

  // Specs bar
  const specsBar = document.getElementById('specsBar');
  specsBar.innerHTML = '';
  const chips = [
    { label: 'Material', val: selectedFilament.material },
    { label: 'Nozzle', val: s.temperature?.nozzle || '?' },
    { label: 'Bed', val: s.temperature?.bed || '?' },
    { label: 'Layer', val: s.layers?.layer_height || '?' },
    { label: 'Infill', val: s.infill?.density || '?' },
    { label: 'Profile', val: s.bambu_studio_profile || 'Generic' },
  ];
  chips.forEach(c => {
    specsBar.innerHTML += `<div class="spec-chip"><span class="spec-label">${escHtml(c.label)}</span><span class="spec-val">${escHtml(c.val)}</span></div>`;
  });

  // Settings grid
  const grid = document.getElementById('settingsGrid');
  grid.innerHTML = '';

  const sections = [
    { icon: '🌡️', title: 'Temperature', data: s.temperature },
    { icon: '⚡', title: 'Speed', data: s.speed },
    { icon: '📏', title: 'Layers & Walls', data: s.layers },
    { icon: '🔲', title: 'Infill', data: s.infill },
    { icon: '❄️', title: 'Cooling', data: s.cooling },
    { icon: '🏗️', title: 'Support', data: s.support },
    { icon: '📎', title: 'Adhesion', data: s.adhesion },
    { icon: '🔧', title: 'Advanced', data: s.advanced },
  ];

  sections.forEach(sec => {
    if (!sec.data) return;
    const card = document.createElement('div');
    card.className = 'setting-card';
    let rows = '';
    Object.entries(sec.data).forEach(([key, val]) => {
      const label = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      rows += `<div class="setting-row"><span class="setting-label">${escHtml(label)}</span><span class="setting-value">${escHtml(val)}</span></div>`;
    });
    card.innerHTML = `<div class="setting-card-header"><span class="setting-card-icon">${sec.icon}</span>${sec.title}</div>${rows}`;
    grid.appendChild(card);
  });

  // Notes
  const notesCard = document.getElementById('notesCard');
  const allNotes = [...(s.notes || []), ...(s.model_specific_notes || [])];
  if (allNotes.length > 0) {
    notesCard.style.display = 'block';
    notesCard.innerHTML = `<h3>💡 Notes & Tips</h3><ul>${allNotes.map(n => `<li>${escHtml(n)}</li>`).join('')}</ul>`;
  } else {
    notesCard.style.display = 'none';
  }

  // Scroll to top of output
  document.querySelector('.main-content').scrollTop = 0;
}

// ─── COPY SETTINGS ───
function copySettings() {
  const text = buildSettingsText();
  const btns = document.querySelectorAll('#settingsOutput .output-header .btn-sm');
  const copyBtn = [...btns].find(b => b.textContent.includes('Copy'));
  copyWithFeedback(text, copyBtn);
}

function toggleRaw() {
  document.getElementById('rawResponse').classList.toggle('active');
}

// ─── MAIN TABS ───
function switchMainTab(tab) {
  document.querySelectorAll('.main-tab').forEach(b => b.classList.toggle('active', b.dataset.mtab === tab));
  document.querySelectorAll('.main-tab-content').forEach(c => c.classList.toggle('active', c.id === `mtab-${tab}`));
}

// ─── HISTORY SYSTEM ───
// Filled by loadUserData() from the server; empty until it resolves.
let history = [];
let presets = [];
let customFilaments = [];
let lastGeneratedResult = null;

const newEntryId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function addToHistory(filament, printer, nozzle, intent, settings, rawJSON) {
  const entry = {
    id: newEntryId(),
    timestamp: new Date().toISOString(),
    filament: { brand: filament.brand, name: filament.name, material: filament.material },
    printer,
    nozzle,
    intent,
    settings,
    rawJSON,
  };
  history.unshift(entry);
  if (history.length > 50) history = history.slice(0, 50); // cap at 50
  saveData({ history });
  renderHistory();
  updateHistoryCount();
  return entry;
}

async function savePreset() {
  if (!lastGeneratedResult) return;
  const name = prompt('Name this preset:', `${lastGeneratedResult.filament.brand} ${lastGeneratedResult.filament.name} — ${lastGeneratedResult.intent}`);
  if (!name) return;

  // An id of its own: the result shown may be a history entry or a preset
  // already saved, and two presets with one id fail every later save.
  const preset = { ...lastGeneratedResult, id: newEntryId(), presetName: name, savedAt: new Date().toISOString() };
  presets.unshift(preset);
  renderPresets();

  // One save at a time, so a refused preset is never in a second PUT.
  const btn = document.getElementById('btnSavePreset');
  btn.disabled = true;
  const saved = await saveData({ presets });
  btn.disabled = false;
  if (!saved) {
    presets = presets.filter((p) => p !== preset);
    renderPresets();
  }
  btn.textContent = saved ? '✅ Saved!' : '❌ Not saved';
  setTimeout(() => { btn.textContent = '⭐ Save'; }, 1500);
}

function renderHistory() {
  const list = document.getElementById('historyList');
  if (history.length === 0) {
    list.innerHTML = '<div class="empty-history">No history yet. Generate some settings to see them here.</div>';
    return;
  }

  list.innerHTML = '';
  history.forEach((entry, idx) => {
    const item = document.createElement('div');
    item.className = 'history-item';
    const date = new Date(entry.timestamp);
    const timeStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    item.innerHTML = `
      <div class="hi-info" onclick="loadHistoryEntry(${idx})">
        <div class="hi-title">${escHtml(entry.filament.brand)} ${escHtml(entry.filament.name)}</div>
        <div class="hi-meta">${escHtml(entry.printer)} · ${escHtml(entry.nozzle)}mm · ${escHtml(entry.intent)} · ${escHtml(timeStr)}</div>
      </div>
      <div class="hi-actions">
        <button class="hi-action-btn" onclick="loadHistoryEntry(${idx})">Load</button>
        <button class="hi-action-btn delete" onclick="deleteHistoryEntry(${idx})">✕</button>
      </div>
    `;
    list.appendChild(item);
  });
}

function renderPresets() {
  const list = document.getElementById('presetsList');
  if (presets.length === 0) {
    list.innerHTML = '<div class="empty-history">No saved presets yet. Generate settings and click ⭐ Save.</div>';
    return;
  }

  list.innerHTML = '';
  presets.forEach((entry, idx) => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `
      <div class="hi-info" onclick="loadPreset(${idx})">
        <div class="hi-title">${escHtml(entry.presetName)}<span class="saved-badge">preset</span></div>
        <div class="hi-meta">${escHtml(entry.filament.brand)} ${escHtml(entry.filament.name)} · ${escHtml(entry.printer)} · ${escHtml(entry.nozzle)}mm · ${escHtml(entry.intent)}</div>
      </div>
      <div class="hi-actions">
        <button class="hi-action-btn" onclick="loadPreset(${idx})">Load</button>
        <button class="hi-action-btn delete" onclick="deletePreset(${idx})">✕</button>
      </div>
    `;
    list.appendChild(item);
  });
}

function loadHistoryEntry(idx) {
  const entry = history[idx];
  if (!entry) return;
  displaySavedResult(entry);
}

function loadPreset(idx) {
  const entry = presets[idx];
  if (!entry) return;
  displaySavedResult(entry);
}

function displaySavedResult(entry) {
  switchMainTab('results');
  lastGeneratedResult = entry;

  selectedFilament = {
    source: 'history',
    brand: entry.filament.brand,
    name: entry.filament.name,
    material: entry.filament.material,
  };
  showSelectedFilament();

  const settings = entry.settings;
  document.getElementById('rawResponse').textContent = entry.rawJSON || JSON.stringify(settings, null, 2);
  renderSettings(settings);
}

function deleteHistoryEntry(idx) {
  history.splice(idx, 1);
  saveData({ history });
  renderHistory();
  updateHistoryCount();
}

function deletePreset(idx) {
  presets.splice(idx, 1);
  saveData({ presets });
  renderPresets();
}

function clearAllHistory() {
  if (!confirm('Clear all history?')) return;
  history = [];
  saveData({ history });
  renderHistory();
  updateHistoryCount();
}

function clearAllPresets() {
  if (!confirm('Clear all saved presets?')) return;
  presets = [];
  saveData({ presets });
  renderPresets();
}

function updateHistoryCount() {
  const el = document.getElementById('historyCount');
  const total = history.length + presets.length;
  el.textContent = total > 0 ? `(${total})` : '';
}

// ─── CUSTOM FILAMENTS ───
function saveCustomFilament() {
  const brand = document.getElementById('manualBrand').value.trim();
  const name = document.getElementById('manualName').value.trim();
  const material = document.getElementById('manualMaterial').value;
  if (!brand || !name) {
    alert('Please enter at least a brand and filament name.');
    return;
  }

  const custom = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    source: 'custom',
    brand,
    name,
    material,
    min_print_temp: document.getElementById('manualTempMin').value || '',
    max_print_temp: document.getElementById('manualTempMax').value || '',
    min_bed_temp: document.getElementById('manualBedMin').value || '',
    max_bed_temp: document.getElementById('manualBedMax').value || '',
  };

  // Check for duplicates
  const exists = customFilaments.find(f => f.brand === brand && f.name === name);
  if (exists) {
    if (!confirm(`"${brand} ${name}" already exists. Replace it?`)) return;
    customFilaments = customFilaments.filter(f => f.id !== exists.id);
  }

  customFilaments.push(custom);
  saveData({ customFilaments });
  renderCustomFilaments();

  // Clear the manual form
  document.getElementById('manualBrand').value = '';
  document.getElementById('manualName').value = '';
  document.getElementById('manualTempMin').value = '';
  document.getElementById('manualTempMax').value = '';
  document.getElementById('manualBedMin').value = '';
  document.getElementById('manualBedMax').value = '';
}

function renderCustomFilaments() {
  // Render in the My Filaments tab
  const selectList = document.getElementById('customFilamentSelectList');
  const noCustom = document.getElementById('noCustomFilaments');

  if (customFilaments.length === 0) {
    selectList.innerHTML = '';
    noCustom.style.display = 'block';
    return;
  }

  noCustom.style.display = 'none';
  selectList.innerHTML = '';

  customFilaments.forEach((f, idx) => {
    const item = document.createElement('div');
    item.className = 'history-item';
    const temps = [];
    if (f.min_print_temp && f.max_print_temp) temps.push(`${f.min_print_temp}–${f.max_print_temp}°C nozzle`);
    if (f.min_bed_temp && f.max_bed_temp) temps.push(`${f.min_bed_temp}–${f.max_bed_temp}°C bed`);
    item.innerHTML = `
      <div class="hi-info" onclick="useCustomFilament(${idx})">
        <div class="hi-title">${escHtml(f.brand)} ${escHtml(f.name)} <span class="material-tag ${escHtml(['PLA','PETG','ABS','TPU'].includes(f.material) ? f.material : 'other')}" style="font-size:9px;vertical-align:middle">${escHtml(f.material)}</span></div>
        <div class="hi-meta">${escHtml(temps.join(' · ') || 'no temp data')}</div>
      </div>
      <div class="hi-actions">
        <button class="hi-action-btn" onclick="useCustomFilament(${idx})">Use</button>
        <button class="hi-action-btn delete" onclick="deleteCustomFilament(${idx})">✕</button>
      </div>
    `;
    selectList.appendChild(item);
  });

  // Also render in the manual tab's list
  const manualList = document.getElementById('customFilamentsList');
  if (customFilaments.length > 0) {
    manualList.innerHTML = `<div style="font-size:11px;color:var(--text-muted);margin-top:4px;margin-bottom:4px">💾 Saved filaments (${customFilaments.length})</div>`;
    customFilaments.forEach((f, idx) => {
      const chip = document.createElement('div');
      chip.className = 'custom-fil-item';
      chip.innerHTML = `
        <div>
          <span class="cfi-name">${escHtml(f.brand)} ${escHtml(f.name)}</span>
          <span class="cfi-mat">${escHtml(f.material)}</span>
        </div>
        <button class="custom-fil-delete" onclick="deleteCustomFilament(${idx})">✕</button>
      `;
      chip.style.cursor = 'pointer';
      chip.querySelector('.cfi-name').addEventListener('click', () => useCustomFilament(idx));
      manualList.appendChild(chip);
    });
  } else {
    manualList.innerHTML = '';
  }
}

function useCustomFilament(idx) {
  const f = customFilaments[idx];
  if (!f) return;
  selectedFilament = { ...f, source: 'custom' };
  showSelectedFilament();
}

function deleteCustomFilament(idx) {
  customFilaments.splice(idx, 1);
  saveData({ customFilaments });
  renderCustomFilaments();
}

// ─── ONBOARDING CHECK ON LOAD ───
// History/presets/custom filaments render when loadUserData() resolves.
document.addEventListener('DOMContentLoaded', () => {
  checkOnboarding();
});

// ─── ONBOARDING ───
function checkOnboarding() {
  const seen = localStorage.getItem('ff_onboarding_done');
  if (!seen) {
    document.getElementById('onboardingModal').classList.add('active');
  }
}

function closeOnboarding() {
  localStorage.setItem('ff_onboarding_done', 'true');
  closeModal('onboardingModal');
}

// ─── SIDEBAR TOGGLE (MOBILE) ───
function toggleSidebar() {
  const content = document.getElementById('sidebarContent');
  const btn = document.getElementById('sidebarToggle');
  const expanded = content.classList.toggle('expanded');
  btn.textContent = expanded ? '▼ Configure Settings' : '▶ Configure Settings';
}

// ─── EXPORT ───
function exportSettings() {
  const text = buildSettingsText();
  document.getElementById('exportText').value = text;
  openModal('exportModal');
}

function closeExportModal() {
  closeModal('exportModal');
}

function copyExport() {
  const textarea = document.getElementById('exportText');
  textarea.select();
  const btn = document.querySelector('#exportModal .btn-primary');
  copyWithFeedback(textarea.value, btn, '✅ Copied!');
}

function buildSettingsText() {
  let text = '═══════════════════════════════════════\n';
  text += '  FILAMENTFORGE — PRINT SETTINGS\n';
  text += '═══════════════════════════════════════\n\n';

  text += document.getElementById('outputTitle').textContent + '\n';
  text += document.getElementById('outputMeta').textContent + '\n\n';

  // Specs line
  const chips = document.querySelectorAll('#specsBar .spec-chip');
  if (chips.length) {
    chips.forEach(c => {
      const label = c.querySelector('.spec-label').textContent;
      const val = c.querySelector('.spec-val').textContent;
      text += `${label}: ${val}  `;
    });
    text += '\n\n';
  }

  text += '───────────────────────────────────────\n';

  const grid = document.getElementById('settingsGrid');
  grid.querySelectorAll('.setting-card').forEach(card => {
    const title = card.querySelector('.setting-card-header').textContent.trim();
    text += `\n${title}\n`;
    card.querySelectorAll('.setting-row').forEach(row => {
      const label = row.querySelector('.setting-label').textContent;
      const val = row.querySelector('.setting-value').textContent;
      text += `  ${label.padEnd(24)} ${val}\n`;
    });
  });

  const notes = document.getElementById('notesCard');
  if (notes.style.display !== 'none') {
    text += '\n───────────────────────────────────────\n';
    text += '\nNotes & Tips\n';
    notes.querySelectorAll('li').forEach(li => {
      text += `  • ${li.textContent}\n`;
    });
  }

  text += '\n═══════════════════════════════════════\n';
  text += '  Generated by FilamentForge\n';
  text += '  Filament data: Open Filament Database\n';
  text += '  AI: Claude by Anthropic\n';
  text += '═══════════════════════════════════════\n';

  return text;
}
