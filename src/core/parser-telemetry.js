/**
 * @fileoverview Dev-only parser telemetry collector (strictly excluded from src/nlp/*).
 * Dead-code eliminated in public release builds via IS_RELEASE_BUILD === true.
 */
const TELEMETRY_KEY = 'vanir.parser_telemetry.v1';
const MAX_SAMPLES = 50;

function isEnabled() {
  if (typeof IS_RELEASE_BUILD !== 'undefined' && IS_RELEASE_BUILD) return false;
  return true;
}

/**
 * Scrub PII from homework-paste strings using ES2017-safe regexes (zero lookbehinds).
 */
export function scrubHomeworkPaste(text) {
  let out = String(text || '');
  // Emails
  out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]');
  // URLs with potential tokens/query params
  out = out.replace(/https?:\/\/[^\s"'<>]+/gi, '[url]');
  // Student IDs / long numeric identifiers (6+ contiguous digits)
  out = out.replace(/\b\d{6,}\b/g, '[id]');
  // Phone numbers (international or grouped local)
  out = out.replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, '[phone]');
  return out.slice(0, 600);
}

function readQueue() {
  if (!isEnabled()) return [];
  try {
    const raw = globalThis.localStorage ? globalThis.localStorage.getItem(TELEMETRY_KEY) : '';
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(list) {
  if (!isEnabled()) return;
  try {
    if (!globalThis.localStorage) return;
    if (list.length) globalThis.localStorage.setItem(TELEMETRY_KEY, JSON.stringify(list.slice(-MAX_SAMPLES)));
    else globalThis.localStorage.removeItem(TELEMETRY_KEY);
  } catch {
    // ignore quota errors for dev telemetry
  }
}

export function enqueueParserSample(sample) {
  if (!isEnabled() || !sample || typeof sample !== 'object') return null;
  const entry = {
    at: new Date().toISOString(),
    raw: scrubHomeworkPaste(sample.raw || ''),
    parsed: sample.parsed && typeof sample.parsed === 'object' ? {
      kind: String(sample.parsed.kind || ''),
      subject: String(sample.parsed.subject || ''),
      hasDue: !!sample.parsed.hasDue,
      hasDuration: !!sample.parsed.hasDuration,
      lang: String(sample.parsed.lang || 'en')
    } : null,
    corrected: !!sample.corrected
  };
  const q = readQueue();
  q.push(entry);
  writeQueue(q);
  return entry;
}

export async function flushParserTelemetry(baseUrl) {
  if (typeof IS_RELEASE_BUILD !== 'undefined' && IS_RELEASE_BUILD) return { ok: false, disabled: true, sent: 0 };
  if (!isEnabled()) return { ok: false, disabled: true, sent: 0 };
  const q = readQueue();
  if (!q.length) return { ok: true, sent: 0 };
  const url = String(baseUrl || '').replace(/\/+$/, '') + '/api/telemetry/parser';
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ samples: q.slice(-MAX_SAMPLES) })
    });
    if (!res.ok) return { ok: false, status: res.status, sent: 0 };
    writeQueue([]);
    return { ok: true, sent: Math.min(q.length, MAX_SAMPLES) };
  } catch {
    return { ok: false, offline: true, sent: 0 };
  }
}

export function getTelemetryNotice(zh) {
  if (!isEnabled()) return '';
  return zh
    ? '开发测试版会匿名记录脱敏后的作业粘贴解析样本（不含邮箱、电话、链接或学号），以改进解析准确率。'
    : 'Dev builds log scrubbed homework-paste parser samples (emails, phones, URLs & IDs removed) to improve parsing.';
}
