/**
 * @fileoverview Note-to-Recall Extractor (`src/fsrs/note-extractor.ts`).
 * Deterministically harvests Q:/A: blocks, `Front :: Back` term rows, and `{{cloze}}` deletions
 * outside fenced code blocks, and idempotently upserts flashcards while preserving FSRS history.
 */
import { migrateLegacyBoxToFsrs } from './fsrs.ts';

export function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  const s = String(input || '');
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function stripFencedCodeBlocks(md: string): string {
  const lines = String(md || '').split(/\r?\n/);
  const out: string[] = [];
  let inFence = false;
  for (const ln of lines) {
    if (/^\s*```/.test(ln)) {
      inFence = !inFence;
      continue;
    }
    if (!inFence) out.push(ln);
  }
  return out.join('\n');
}

export function cleanSubjectId(rawSubj: string | undefined): string {
  return String(rawSubj || '').replace(/^ps_/, '').trim();
}

export function extractCardsFromNote(note: {
  id: string;
  title?: string;
  body?: string;
  subjectId?: string;
}): ExtractedNoteCard[] {
  const noteId = String(note?.id || 'note');
  const subjectId = cleanSubjectId(note?.subjectId);
  const body = stripFencedCodeBlocks(String(note?.body || ''));
  const lines = body.split(/\r?\n/);
  const out: ExtractedNoteCard[] = [];
  const seenKeys = new Set<string>();

  const pushCard = (kind: ExtractedNoteCard['kind'], frontRaw: string, backRaw: string) => {
    const front = frontRaw.trim();
    const back = backRaw.trim();
    if (!front || !back) return;
    const sourceKey = `${noteId}:${fnv1aHex(front)}`;
    if (seenKeys.has(sourceKey)) return;
    seenKeys.add(sourceKey);
    out.push({ kind, sourceKey, noteId, subjectId, front, back });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.trim();
    if (!line) continue;

    // Pattern 1: Q: ... followed by A: ...
    const qMatch = line.match(/^(?:Q|Question|问)[:：]\s*(.+)$/i);
    if (qMatch) {
      let j = i + 1;
      while (j < lines.length && !lines[j]!.trim()) j++;
      const nextLine = j < lines.length ? lines[j]!.trim() : '';
      const aMatch = nextLine.match(/^(?:A|Answer|答)[:：]\s*(.+)$/i);
      if (aMatch) {
        pushCard('qa', qMatch[1]!, aMatch[1]!);
        i = j;
        continue;
      }
    }

    // Pattern 2: Front :: Back single-line definition
    const defIdx = line.indexOf('::');
    if (defIdx > 0) {
      const left = line.slice(0, defIdx).replace(/^[-*•]\s+/, '').trim();
      const right = line.slice(defIdx + 2).trim();
      if (left && right) {
        pushCard('term', left, right);
        continue;
      }
    }

    // Pattern 3: {{cloze}} deletion(s)
    const clozeMatches: string[] = [];
    const frontCloze = line
      .replace(/^[-*•]\s+/, '')
      .replace(/\{\{([^{}]+)\}\}/g, (_m, inner: string) => {
        const clean = String(inner || '').trim();
        if (clean) clozeMatches.push(clean);
        return '[...]';
      });
    if (clozeMatches.length > 0 && frontCloze.includes('[...]')) {
      pushCard('cloze', frontCloze, clozeMatches.join(' / '));
    }
  }

  return out;
}

interface StoreLikeForExtractor {
  all(col: string): Array<Record<string, unknown>>;
  add(col: string, item: Record<string, unknown>): Record<string, unknown>;
  patch(col: string, id: string, patch: Record<string, unknown>): void;
}

export function syncExtractedCardsToStore(
  store: StoreLikeForExtractor,
  notes: ReadonlyArray<{ id: string; title?: string; body?: string; subjectId?: string }>,
  todayKey: string
): { created: number; updated: number; total: number } {
  const existing = (store.all('flashcards') || []).filter((c) => c && !c._del);
  const bySource = new Map<string, Record<string, unknown>>();
  for (const c of existing) {
    if (typeof c.sourceKey === 'string' && c.sourceKey) {
      bySource.set(c.sourceKey, c);
    }
  }

  let created = 0;
  let updated = 0;
  let total = 0;

  for (const note of notes) {
    if (!note || !note.id) continue;
    const cards = extractCardsFromNote(note);
    for (const card of cards) {
      total++;
      const hit = bySource.get(card.sourceKey);
      if (hit && typeof hit.id === 'string') {
        if (hit.front !== card.front || hit.back !== card.back || (hit.subjectId || '') !== card.subjectId) {
          store.patch('flashcards', hit.id, {
            front: card.front,
            back: card.back,
            subjectId: card.subjectId,
            noteId: card.noteId
          });
          updated++;
        }
      } else {
        const rec = store.add('flashcards', {
          front: card.front,
          back: card.back,
          subjectId: card.subjectId,
          noteId: card.noteId,
          sourceKey: card.sourceKey,
          nextReview: todayKey,
          box: 0,
          fsrs: migrateLegacyBoxToFsrs(0, todayKey)
        });
        if (rec) bySource.set(card.sourceKey, rec);
        created++;
      }
    }
  }

  return { created, updated, total };
}
