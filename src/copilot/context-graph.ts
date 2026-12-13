/**
 * @fileoverview Study Copilot Context Graph (`src/copilot/context-graph.ts`).
 * Pure TypeScript BM25 + link/subject graph ranking for active focus sessions:
 * links relevant notes, `@[...]` / `[[...]]` citations, inline formulas & `@calculator:` outputs,
 * related mistakes, and due flashcards with zero DOM dependencies.
 */

function cleanSubj(s: string | undefined): string {
  return String(s || '').replace(/^ps_/, '').trim().toLowerCase();
}

function tokenizeTerms(s: string): string[] {
  return [...new Set(
    String(s || '')
      .toLowerCase()
      .split(/[\s,.;:!?/\\()[\]{}"'`@#$%^&*+=<>|~—–-]+/)
      .filter((w) => w.length >= 2)
  )];
}

function extractFormulas(body: string): string[] {
  const formulas: string[] = [];
  const seen = new Set<string>();
  const lines = String(body || '').split(/\r?\n/);
  for (const raw of lines) {
    const ln = raw.trim();
    if (!ln || ln.length > 140) continue;
    const calcM = ln.match(/@calculator:\s*(.+)$/i);
    if (calcM) {
      const item = calcM[1]!.trim();
      if (item && !seen.has(item)) {
        seen.add(item);
        formulas.push(item);
      }
      continue;
    }
    if (/^[A-Za-z0-9_()\s+\-*/^.=]+=.+$/.test(ln) && (/[+\-*/^]/.test(ln) || /\d/.test(ln))) {
      if (!seen.has(ln)) {
        seen.add(ln);
        formulas.push(ln);
      }
    }
  }
  return formulas.slice(0, 4);
}

export function buildCopilotContext(req: CopilotContextRequest): CopilotContextResponse {
  const title = String(req?.title || '').trim();
  const titleLow = title.toLowerCase();
  const reqSub = cleanSubj(req?.subjectId);
  const taskIdLow = String(req?.taskId || '').trim().toLowerCase();
  const terms = tokenizeTerms(title);
  const notes = Array.isArray(req?.notes) ? req.notes : [];
  const mistakes = Array.isArray(req?.mistakes) ? req.mistakes : [];
  const flashcards = Array.isArray(req?.flashcards) ? req.flashcards : [];
  const todayKey = String(req?.todayKey || '2026-12-12');

  const nDocs = notes.length;
  const df = new Map<string, number>();
  for (const t of terms) df.set(t, 0);
  for (const n of notes) {
    const hay = `${n?.title || ''}\n${(n?.tags || []).join(' ')}\n${n?.body || ''}`.toLowerCase();
    for (const t of terms) {
      if (hay.includes(t)) df.set(t, (df.get(t) || 0) + 1);
    }
  }

  const noteHits: CopilotNoteHit[] = [];
  for (const n of notes) {
    if (!n || !n.id) continue;
    const nTitle = String(n.title || '');
    const nBody = String(n.body || '');
    const tLow = nTitle.toLowerCase();
    const bLow = nBody.toLowerCase();
    const tagLow = (n.tags || []).join(' ').toLowerCase();
    let score = 0;
    let firstPos = -1;

    if (titleLow && tLow.includes(titleLow)) score += 5.0;
    if (titleLow && bLow.includes(titleLow)) score += 2.5;

    for (const term of terms) {
      const docFreq = df.get(term) || 0;
      if (docFreq === 0) continue;
      const idf = Math.log(1 + (nDocs - docFreq + 0.5) / (docFreq + 0.5));
      let tf = 0;
      if (tLow.includes(term)) tf += 2.5;
      if (tagLow.includes(term)) tf += 1.8;
      const idx = bLow.indexOf(term);
      if (idx >= 0) {
        tf += 1.0;
        if (firstPos < 0 || idx < firstPos) firstPos = idx;
      }
      if (tf > 0) score += idf * ((tf * 2.2) / (tf + 1.2));
    }

    // Explicit link boost: @[TaskTitle] or [[TaskTitle]] or taskId reference
    const hasWikiLink = Boolean(
      (titleLow && (bLow.includes(`[[${titleLow}]]`) || bLow.includes(`@[${titleLow}]`))) ||
      (taskIdLow && (bLow.includes(taskIdLow) || bLow.includes(`|${taskIdLow}]`)))
    );
    if (hasWikiLink) score += 4.0;

    // Matching subjectId boost
    const nSub = cleanSubj(n.subjectId);
    if (reqSub && nSub && reqSub === nSub) {
      score += 1.5;
    }

    if (score > 0.2) {
      const start = firstPos > 24 ? firstPos - 20 : 0;
      const snippet = nBody.slice(start, start + 110).replace(/\s+/g, ' ').trim();
      noteHits.push({
        id: String(n.id),
        title: nTitle || 'Untitled',
        snippet,
        score: Number(score.toFixed(4)),
        formulas: extractFormulas(nBody)
      });
    }
  }

  noteHits.sort((a, b) => (b.score - a.score) || a.id.localeCompare(b.id));

  const matchedMistakes: Array<{ id: string; topic: string; fix: string }> = [];
  for (const m of mistakes) {
    if (!m || !m.id || m.reviewed) continue;
    const mSub = cleanSubj(m.subjectId);
    const hay = `${m.topic || ''} ${m.fix || ''}`.toLowerCase();
    const subMatch = Boolean(reqSub && mSub && reqSub === mSub);
    const kwMatch = terms.some((t) => hay.includes(t));
    if (subMatch || kwMatch) {
      matchedMistakes.push({
        id: String(m.id),
        topic: String(m.topic || ''),
        fix: String(m.fix || '')
      });
    }
  }

  let dueFlashcardsCount = 0;
  for (const f of flashcards) {
    if (!f || f._del) continue;
    if (reqSub && cleanSubj(f.subjectId) !== reqSub) continue;
    const due = String(f.nextReview || f.due || '');
    if (!due || due <= todayKey) dueFlashcardsCount++;
  }

  return {
    notes: noteHits.slice(0, 5),
    mistakes: matchedMistakes.slice(0, 5),
    dueFlashcardsCount
  };
}
