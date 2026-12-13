/**
 * @fileoverview Shared subject metadata lookup across Memories list and Official Note Editor.
 */

/**
 * Resolve `{ id, name, color }` for either a planner subject (`ps_<id>` / `<id>`) or `folio_subject`.
 * @param {any} store
 * @param {string | null | undefined} sid
 * @returns {{ id: string, name: string, color: string } | null}
 */
export function resolveSubjectMeta(store, sid) {
  if (!sid || !store) return null;
  const raw = String(sid);
  if (raw.startsWith('ps_')) {
    const pid = raw.slice(3);
    const sub = store.subjectById?.(pid);
    if (sub) return { id: raw, name: store.subjectName(pid), color: store.subjectColor?.(pid) || '#64748b' };
  }
  const fSub = store.get?.('folio_subject', raw);
  if (fSub && !fSub._del) return { id: fSub.id, name: fSub.name, color: fSub.color || '#64748b' };
  const direct = store.subjectById?.(raw);
  if (direct) return { id: `ps_${direct.id}`, name: store.subjectName(direct.id), color: store.subjectColor?.(direct.id) || '#64748b' };
  return null;
}
