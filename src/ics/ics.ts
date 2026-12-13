/**
 * @fileoverview RFC 5545 iCalendar (`.ics`) Bridge (`src/ics/ics.ts`).
 * Pure TypeScript 75-octet UTF-8 line folding, text escaping, A/B-resolved timetable + VALARM +
 * plan block export, and idempotent transactional import with 1-tap Undo.
 */

const textEnc = typeof TextEncoder === 'function' ? new TextEncoder() : null;

function utf8ByteLen(s: string): number {
  if (textEnc) return textEnc.encode(s).length;
  return unescape(encodeURIComponent(s)).length;
}

/**
 * Fold a single RFC 5545 content line cleanly to `<= 75` UTF-8 octets per line
 * without splitting multi-byte UTF-8 characters. Continuation lines use `\r\n `.
 */
export function foldIcsLine(line: string): string {
  const s = String(line || '').replace(/\r?\n/g, ' ');
  if (utf8ByteLen(s) <= 75) return s;

  const chunks: string[] = [];
  let cur = '';
  let curBytes = 0;
  let limit = 75;

  for (const ch of s) {
    const chBytes = utf8ByteLen(ch);
    if (curBytes + chBytes > limit && cur.length > 0) {
      chunks.push(cur);
      cur = ' ' + ch;
      curBytes = 1 + chBytes;
      limit = 75;
    } else {
      cur += ch;
      curBytes += chBytes;
    }
  }
  if (cur.length > 0) chunks.push(cur);
  return chunks.join('\r\n');
}

export function unfoldIcsLines(raw: string): string[] {
  const normalized = String(raw || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = normalized.split('\n');
  const out: string[] = [];
  for (const ln of rawLines) {
    if ((ln.startsWith(' ') || ln.startsWith('\t')) && out.length > 0) {
      out[out.length - 1] += ln.slice(1);
    } else {
      out.push(ln);
    }
  }
  return out;
}

export function escapeIcsText(raw: string): string {
  return String(raw || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function unescapeIcsText(raw: string): string {
  let out = '';
  const s = String(raw || '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (c === '\\' && i + 1 < s.length) {
      const nx = s[++i]!;
      if (nx === 'n' || nx === 'N') out += '\n';
      else if (nx === '\\') out += '\\';
      else if (nx === ';') out += ';';
      else if (nx === ',') out += ',';
      else out += nx;
    } else {
      out += c;
    }
  }
  return out;
}

function pad2(n: number): string {
  const v = Math.floor(Math.max(0, n));
  return v < 10 ? `0${v}` : String(v);
}

function formatIcsDateTime(dayKey: string, hm: string | undefined): { prop: string; val: string } {
  const compactDate = String(dayKey || '2026-12-12').replace(/-/g, '').slice(0, 8);
  const m = String(hm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return { prop: ';VALUE=DATE', val: compactDate };
  return { prop: '', val: `${compactDate}T${pad2(Number(m[1]))}${pad2(Number(m[2]))}00` };
}

function parseIcsDateTime(rawVal: string): { date: string; time?: string; allDay?: boolean } | null {
  const v = String(rawVal || '').trim();
  const dtM = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})Z?)?$/);
  if (!dtM) return null;
  const date = `${dtM[1]}-${dtM[2]}-${dtM[3]}`;
  if (!dtM[4] || !dtM[5]) return { date, allDay: true };
  return { date, time: `${dtM[4]}:${dtM[5]}`, allDay: false };
}

function addDaysKey(dayKey: string, delta: number): string {
  const m = String(dayKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dayKey;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

interface StoreLikeForIcs {
  all(col: string): Array<Record<string, unknown>>;
  lessonsFor?(dk: string): Array<Record<string, unknown>>;
  add?(col: string, obj: Record<string, unknown>): Record<string, unknown>;
  patch?(col: string, id: string, patch: Record<string, unknown>): void;
  remove?(col: string, id: string): void;
}

interface UtilLikeForIcs {
  today(): string;
  addDays?(dk: string, d: number): string;
}

export function exportLandscapeIcs(
  store: StoreLikeForIcs,
  u: UtilLikeForIcs,
  opts: { horizonDays?: number } = {}
): string {
  const today = u?.today?.() || '2026-12-12';
  const horizon = Math.max(1, Math.min(28, Number(opts.horizonDays || 7)));
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Landscape//Pixel Academic Flow V10//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Landscape Schedule'
  ];

  const pushEvent = (ev: {
    uid: string;
    summary: string;
    dayKey: string;
    startTime?: string;
    endTime?: string;
    location?: string;
    description?: string;
    alarmMins?: number;
  }) => {
    const dtStart = formatIcsDateTime(ev.dayKey, ev.startTime);
    const dtEnd = ev.endTime ? formatIcsDateTime(ev.dayKey, ev.endTime) : null;
    lines.push('BEGIN:VEVENT');
    lines.push(foldIcsLine(`UID:${ev.uid}`));
    lines.push(foldIcsLine(`SUMMARY:${escapeIcsText(ev.summary)}`));
    lines.push(`DTSTART${dtStart.prop}:${dtStart.val}`);
    if (dtEnd) lines.push(`DTEND${dtEnd.prop}:${dtEnd.val}`);
    if (ev.location) lines.push(foldIcsLine(`LOCATION:${escapeIcsText(ev.location)}`));
    if (ev.description) lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(ev.description)}`));
    if (ev.alarmMins && ev.alarmMins > 0 && ev.startTime) {
      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push(`TRIGGER:-PT${Math.round(ev.alarmMins)}M`);
      lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(ev.summary)}`));
      lines.push('END:VALARM');
    }
    lines.push('END:VEVENT');
  };

  // 1. A/B-resolved Timetable lessons
  for (let d = 0; d < horizon; d++) {
    const dk = u?.addDays ? u.addDays(today, d) : addDaysKey(today, d);
    const lessons = typeof store?.lessonsFor === 'function' ? store.lessonsFor(dk) : [];
    for (const ls of lessons) {
      if (!ls || !ls.start) continue;
      const pid = String(ls.id || ls.periodId || ls.period || ls.start).replace(/[^A-Za-z0-9_-]/g, '');
      pushEvent({
        uid: `landscape-lesson-${dk}-${pid}@landscape.local`,
        summary: String(ls.subject || ls.title || 'Class'),
        dayKey: dk,
        startTime: String(ls.start),
        endTime: ls.end ? String(ls.end) : undefined,
        location: ls.room ? String(ls.room) : undefined,
        description: ls.teacher ? `Teacher: ${String(ls.teacher)}` : undefined,
        alarmMins: 10
      });
    }
  }

  // 2. Adaptive Plan blocks
  for (const pb of store?.all?.('plans') || []) {
    if (!pb || pb._del || !pb.dayKey || !pb.startTime) continue;
    pushEvent({
      uid: `landscape-plan-${String(pb.id || pb.dayKey + '_' + pb.startTime)}@landscape.local`,
      summary: `Study: ${String(pb.title || 'Focus')}`,
      dayKey: String(pb.dayKey),
      startTime: String(pb.startTime),
      endTime: pb.endTime ? String(pb.endTime) : undefined,
      description: `Adaptive Focus Block (${Number(pb.minutes || 30)}m)`,
      alarmMins: 5
    });
  }

  // 3. Calendar Events & Open Homework
  for (const ev of store?.all?.('events') || []) {
    if (!ev || ev._del || !ev.date) continue;
    pushEvent({
      uid: String(ev.icsUid || `landscape-event-${String(ev.id)}@landscape.local`),
      summary: String(ev.title || 'Event'),
      dayKey: String(ev.date),
      startTime: ev.time ? String(ev.time) : undefined,
      endTime: ev.endTime ? String(ev.endTime) : undefined,
      location: ev.location ? String(ev.location) : undefined,
      description: ev.notes ? String(ev.notes) : undefined
    });
  }

  for (const hw of store?.all?.('homework') || []) {
    if (!hw || hw._del || hw.done) continue;
    const due = String(hw.dueDate || hw.due || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) continue;
    pushEvent({
      uid: `landscape-hw-${String(hw.id)}@landscape.local`,
      summary: `[HW] ${String(hw.title || '')}`,
      dayKey: due,
      description: hw.estMinutes ? `Est ${hw.estMinutes}m` : undefined
    });
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

export function parseIcsCalendar(raw: string): IcsEvent[] {
  const lines = unfoldIcsLines(raw);
  const events: IcsEvent[] = [];
  let cur: Partial<IcsEvent> | null = null;
  let inAlarm = false;

  for (const rawLine of lines) {
    const ln = rawLine.trim();
    if (!ln) continue;
    const upper = ln.toUpperCase();
    if (upper === 'BEGIN:VEVENT') {
      cur = {};
      inAlarm = false;
      continue;
    }
    if (upper === 'END:VEVENT') {
      if (cur && cur.date && cur.summary) {
        events.push({
          uid: String(cur.uid || `ics_${cur.date}_${cur.summary.slice(0, 24)}`),
          summary: String(cur.summary),
          date: String(cur.date),
          time: cur.time,
          endDate: cur.endDate,
          endTime: cur.endTime,
          location: cur.location,
          description: cur.description,
          allDay: cur.allDay
        });
      }
      cur = null;
      inAlarm = false;
      continue;
    }
    if (upper === 'BEGIN:VALARM') { inAlarm = true; continue; }
    if (upper === 'END:VALARM') { inAlarm = false; continue; }
    if (!cur || inAlarm) continue;

    const colon = ln.indexOf(':');
    if (colon <= 0) continue;
    const keyPart = ln.slice(0, colon);
    const valPart = ln.slice(colon + 1);
    const propName = keyPart.split(';')[0]!.toUpperCase();

    if (propName === 'UID') cur.uid = valPart.trim();
    else if (propName === 'SUMMARY') cur.summary = unescapeIcsText(valPart);
    else if (propName === 'DESCRIPTION') cur.description = unescapeIcsText(valPart);
    else if (propName === 'LOCATION') cur.location = unescapeIcsText(valPart);
    else if (propName === 'DTSTART') {
      const parsed = parseIcsDateTime(valPart);
      if (parsed) {
        cur.date = parsed.date;
        if (parsed.time) cur.time = parsed.time;
        cur.allDay = parsed.allDay;
      }
    } else if (propName === 'DTEND') {
      const parsed = parseIcsDateTime(valPart);
      if (parsed) {
        cur.endDate = parsed.date;
        if (parsed.time) cur.endTime = parsed.time;
      }
    }
  }

  return events;
}

export function importIcsTransactional(
  store: StoreLikeForIcs,
  raw: string
): IcsImportResult {
  const parsed = parseIcsCalendar(raw);
  const existing = (store.all('events') || []).filter((e) => e && !e._del);
  const byUid = new Map<string, Record<string, unknown>>();
  for (const e of existing) {
    if (typeof e.icsUid === 'string' && e.icsUid) byUid.set(e.icsUid, e);
  }

  const addedIds: string[] = [];
  const snapshots: Array<{ id: string; prev: Record<string, unknown> }> = [];
  let added = 0;
  let updated = 0;

  for (const ev of parsed) {
    const hit = byUid.get(ev.uid);
    const payload = {
      title: ev.summary,
      date: ev.date,
      time: ev.time || '',
      endTime: ev.endTime || '',
      location: ev.location || '',
      notes: ev.description || '',
      icsUid: ev.uid
    };
    if (hit && typeof hit.id === 'string') {
      snapshots.push({ id: hit.id, prev: { ...hit } });
      store.patch?.('events', hit.id, payload);
      updated++;
    } else {
      const rec = store.add?.('events', payload);
      if (rec && typeof rec.id === 'string') {
        addedIds.push(rec.id);
        byUid.set(ev.uid, rec);
      }
      added++;
    }
  }

  return {
    added,
    updated,
    undo: () => {
      for (const id of addedIds) store.remove?.('events', id);
      for (const snap of snapshots) store.patch?.('events', snap.id, snap.prev);
    }
  };
}
