/**
 * @fileoverview Vanir Declarative Academic & Workspace Preset Manifest Engine (lazy chunk).
 * Supports pure-JSON parent/child inheritance (`extends`), cycle detection, max depth (4),
 * and `minSchemaVersion` gating with zero `eval` or `new Function`.
 */
export const MAX_PRESET_DEPTH = 4;

export const BUILTIN_PRESETS = Object.freeze({
  'base-gpa': {
    id: 'base-gpa',
    kind: 'gpa',
    minSchemaVersion: 1,
    labelEn: 'Standard 4.0 Scale',
    labelZh: '标准 4.0 制',
    params: {
      scale: 'percent-4.5',
      unweightedMode: 'simple',
      supportsCustomOffset: true,
      separateArtCredit: false,
      bands: [
        { id: 'f', min: 0, base: 0.0, unweighted: 0.0 },
        { id: 'cminus', min: 60, base: 2.3, unweighted: 1.7 },
        { id: 'c', min: 63, base: 2.6, unweighted: 2.0 },
        { id: 'cplus', min: 68, base: 3.0, unweighted: 2.0 },
        { id: 'bminus', min: 73, base: 3.3, unweighted: 3.0 },
        { id: 'b', min: 78, base: 3.6, unweighted: 3.0 },
        { id: 'bplus', min: 83, base: 3.9, unweighted: 3.0 },
        { id: 'aminus', min: 88, base: 4.2, unweighted: 4.0 },
        { id: 'a', min: 93, base: 4.5, unweighted: 4.0 }
      ]
    }
  },
  shsid: {
    id: 'shsid',
    kind: 'gpa',
    extends: 'base-gpa',
    minSchemaVersion: 2,
    labelEn: 'SHSID',
    labelZh: 'SHSID',
    params: {
      separateArtCredit: true,
      periodCredits: { '45m': 1.0, '60m': 1.5 },
      offsets: { S: -0.5, 'S+': -0.35, H: -0.2, 'H+': -0.1, AP: 0, AL: 0 }
    }
  },
  ib: {
    id: 'ib',
    kind: 'gpa',
    extends: 'base-gpa',
    minSchemaVersion: 2,
    labelEn: 'IB Diploma',
    labelZh: 'IB 课程',
    params: {
      scale: 'ib-7',
      tokEeMatrix: true
    }
  },
  ap: {
    id: 'ap',
    kind: 'gpa',
    extends: 'base-gpa',
    minSchemaVersion: 2,
    labelEn: 'AP Track',
    labelZh: 'AP 课程',
    params: {
      weightedBonus: { AP: 0.5, Honors: 0.3 }
    }
  },
  'a-level': {
    id: 'a-level',
    kind: 'gpa',
    extends: 'base-gpa',
    minSchemaVersion: 2,
    labelEn: 'A-Level',
    labelZh: 'A-Level 课程',
    params: {
      scale: 'a-level',
      weightedBonus: { AL: 0.5 }
    }
  },
  'default-student': {
    id: 'default-student',
    kind: 'layout',
    minSchemaVersion: 2,
    labelEn: 'Default',
    labelZh: '默认',
    params: {
      sidebarModules: ['home', 'today', 'tasks', 'timetable', 'notes', 'study'],
      homeWidgets: ['today', 'tasks', 'timetable', 'notes', 'tool_gpa', 'tool_focus'],
      density: 'comfortable'
    }
  },
  'exam-cram': {
    id: 'exam-cram',
    kind: 'layout',
    extends: 'default-student',
    minSchemaVersion: 2,
    labelEn: 'Exam Prep',
    labelZh: '备考',
    params: {
      sidebarModules: ['home', 'today', 'tasks', 'timetable', 'notes', 'calendar', 'tool_focus', 'tool_recall', 'tool_countdown'],
      homeWidgets: ['today', 'tasks', 'tool_focus', 'tool_recall', 'tool_countdown'],
      density: 'compact'
    }
  },
  minimalist: {
    id: 'minimalist',
    kind: 'layout',
    extends: 'default-student',
    minSchemaVersion: 2,
    labelEn: 'Minimal',
    labelZh: '精简',
    params: {
      sidebarModules: ['home', 'today', 'tasks', 'notes'],
      homeWidgets: ['today', 'tasks', 'notes']
    }
  },
  'stem-lab': {
    id: 'stem-lab',
    kind: 'layout',
    extends: 'default-student',
    minSchemaVersion: 2,
    labelEn: 'STEM Lab',
    labelZh: '理工实验室',
    params: {
      sidebarModules: ['home', 'today', 'tasks', 'timetable', 'notes', 'tool_math', 'tool_elements', 'tool_formulas', 'tool_gpa'],
      homeWidgets: ['timetable', 'tasks', 'tool_math', 'tool_elements', 'tool_formulas', 'tool_gpa']
    }
  }
});

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function deepClone(v) {
  if (Array.isArray(v)) return v.map(deepClone);
  if (isPlainObject(v)) {
    const out = {};
    for (const k of Object.keys(v)) out[k] = deepClone(v[k]);
    return out;
  }
  return v;
}

function deepMerge(base, over) {
  const out = isPlainObject(base) ? deepClone(base) : {};
  if (!isPlainObject(over)) return out;
  for (const k of Object.keys(over)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    const bv = out[k];
    const ov = over[k];
    if (isPlainObject(bv) && isPlainObject(ov)) out[k] = deepMerge(bv, ov);
    else out[k] = deepClone(ov);
  }
  return out;
}

export function resolvePresetManifest(id, registry = null, opts = {}) {
  const currentSchemaVersion = Number.isFinite(opts.schemaVersion) ? opts.schemaVersion : 2;
  const maxDepth = Number.isFinite(opts.maxDepth) ? Math.min(opts.maxDepth, MAX_PRESET_DEPTH) : MAX_PRESET_DEPTH;
  const source = registry && typeof registry === 'object'
    ? { ...BUILTIN_PRESETS, ...registry }
    : BUILTIN_PRESETS;

  const chain = [];
  const seen = new Set();
  let curId = String(id || '').trim();
  while (curId) {
    if (seen.has(curId)) {
      throw new Error(`Preset cycle detected at "${curId}"`);
    }
    if (chain.length >= maxDepth) {
      throw new Error(`Preset inheritance depth exceeded max ${maxDepth} at "${curId}"`);
    }
    const def = Object.prototype.hasOwnProperty.call(source, curId) ? source[curId] : null;
    if (!def || !isPlainObject(def)) {
      throw new Error(`Unknown preset manifest "${curId}"`);
    }
    const minV = Number(def.minSchemaVersion || 1);
    if (currentSchemaVersion < minV) {
      throw new Error(`Preset "${curId}" requires schemaVersion >= ${minV} (got ${currentSchemaVersion})`);
    }
    seen.add(curId);
    chain.push(def);
    curId = def.extends ? String(def.extends).trim() : '';
  }

  let mergedParams = {};
  let kind = chain[0]?.kind || 'layout';
  let minSchemaVersion = 1;
  for (let i = chain.length - 1; i >= 0; i--) {
    const item = chain[i];
    if (item.kind) kind = item.kind;
    minSchemaVersion = Math.max(minSchemaVersion, Number(item.minSchemaVersion || 1));
    mergedParams = deepMerge(mergedParams, item.params || {});
  }
  const leaf = chain[0];
  return {
    id: leaf.id,
    kind,
    minSchemaVersion,
    labelEn: String(leaf.labelEn || leaf.id),
    labelZh: String(leaf.labelZh || leaf.labelEn || leaf.id),
    inheritance: chain.map((c) => c.id),
    params: mergedParams
  };
}

export function listPresets(kind = '', registry = null) {
  const source = registry && typeof registry === 'object'
    ? { ...BUILTIN_PRESETS, ...registry }
    : BUILTIN_PRESETS;
  return Object.keys(source)
    .map((k) => source[k])
    .filter((p) => isPlainObject(p) && (!kind || p.kind === kind))
    .map((p) => ({
      id: p.id,
      kind: p.kind,
      extends: p.extends || null,
      minSchemaVersion: Number(p.minSchemaVersion || 1),
      labelEn: String(p.labelEn || p.id),
      labelZh: String(p.labelZh || p.labelEn || p.id)
    }));
}
