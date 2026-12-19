/**
 * @fileoverview Notes Workspace — Fast List Mode (default on phones <= 760px, <50ms)
 * + 1-Tap On-Demand 3D Galaxy Mode (#folio-stage) with Store sync bridge.
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { createPixelIcon } from '../../ui/pixel-icons.js';
import { isZh, t } from '../../core/i18n.js';
import { st } from '../study/study-i18n.js';
import { getFolioHost, getStore, getSync } from '../../core/env.js';
import { getChunk } from '../../core/chunks.js';
import { ensureFolioLoaded, ensureNotesDeskLoaded } from '../../core/loader.js';
import { openDialog } from '../../ui/dialog.js';
import { showToast } from '../../ui/toast.js';
import { getNotesModePref, setNotesModePref } from './notes-shell.js';
import { downloadAttachment, formatFileSize, openAttachment } from '../../core/attachments.js';
import { resolveSubjectMeta } from '../../core/subject-meta.js';
import { recordFeatureInteraction, renderContextualTipBanner } from '../../ui/contextual-tips.js';

export { getNotesModePref, setNotesModePref };

let filterQ = '';
let filterSubject = 'all';
let notesSubTab = 'memories';
let notesLayout = 'list';
let lastForgottenNotice = '';

export function getUnspokenPages(storeOverride) {
  const store = storeOverride || getStore();
  const raw = store?.settings?.()?.unspokenPages;
  return Array.isArray(raw) ? raw.filter((p) => p && !p._del) : [];
}

export function addUnspokenPage(entry, storeOverride) {
  const store = storeOverride || getStore();
  if (!store?.setSettings) return null;
  const body = String(entry?.body || '').trim();
  const rawTitle = String(entry?.title || '').trim();
  if (!body && !rawTitle) return null;
  const title = rawTitle || 'Unsent';
  const page = { id: `unsp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`, title, body, updated: Date.now() };
  store.setSettings({ unspokenPages: [page, ...getUnspokenPages(store)] });
  return page;
}

export function forgetUnspokenPage(id, storeOverride) {
  const store = storeOverride || getStore();
  if (!store?.setSettings) return false;
  const next = getUnspokenPages(store).filter((p) => p.id !== id);
  store.setSettings({ unspokenPages: next });
  return true;
}

export function resetNotesFilterState() {
  filterQ = '';
  filterSubject = 'all';
  notesSubTab = 'memories';
  notesLayout = 'list';
  lastForgottenNotice = '';
}

function openNoteFallback(store, existing, defaultSubjectId, onSaved) {
  const isNew = !existing;
  const titleInp = el('input', { type: 'text', className: 'input', autofocus: true, value: existing?.title || '', placeholder: t('title_label') });
  const bodyArea = el('textarea', { className: 'textarea', value: existing?.body || '', placeholder: st('notes_body') });
  openDialog({
    title: isNew ? st('notes_new') : (existing.title || t('nav_notes')),
    body: el('div', 'formgrid', titleInp, bodyArea),
    size: 'md',
    actions: [
      { label: t('cancel') },
      {
        label: t('save'),
        kind: 'primary',
        submit: true,
        onClick: () => {
          const title = titleInp.value.trim();
          const bodyTxt = bodyArea.value;
          if (!title && !bodyTxt.trim()) return false;
          const now = Date.now();
          if (isNew) store.add('folio_note', { id: `fn_${now.toString(36)}`, title: title || 'Untitled', body: bodyTxt, subjectId: defaultSubjectId || '', tags: [], starred: false, created: now, updated: now });
          else store.put('folio_note', { ...existing, title: title || existing.title, body: bodyTxt, updated: now });
          onSaved?.();
          return true;
        }
      }
    ]
  });
}

function openWithNotesDesk(opts, fallbackArgs) {
  const loaded = getChunk('notes');
  if (loaded?.openOfficialEditor) {
    loaded.openOfficialEditor(opts);
    return;
  }
  ensureNotesDeskLoaded().then((ok) => {
    const desk = ok ? getChunk('notes') : null;
    if (desk?.openOfficialEditor) desk.openOfficialEditor(opts);
    else openNoteFallback(...fallbackArgs);
  });
}

export function openNoteModalById(noteId, onSaved) {
  const store = getStore();
  const existing = store?.get?.('folio_note', noteId);
  if (!existing || existing._del) return false;
  openWithNotesDesk({ existing, onSaved }, [store, existing, '', onSaved]);
  return true;
}

export function renderFastNotesList(onToggleGalaxy) {
  const store = getStore();
  ensureNotesDeskLoaded();
  const root = el('div', { className: 'stack', 'data-testid': 'fast-notes-list' });
  const chipsSlot = el('div', 'chips chips--scroll');
  const listSlot = el('div', 'notes-list');
  const subTitle = el('div', { className: 'mac-infobar mono', 'data-testid': 'notes-info-strip' });

  const openNoteModal = (existing) => {
    const defaultSubjectId = (filterSubject !== 'all' && filterSubject !== 'starred') ? filterSubject : '';
    const refreshList = () => { drawChips(); drawCards(); };
    openWithNotesDesk({ existing: existing || null, defaultSubjectId, onSaved: refreshList }, [store, existing, defaultSubjectId, refreshList]);
  };

  function drawChips() {
    clear(chipsSlot);
    const notes = store.all('folio_note').filter((n) => n && !n._del && !n.unspoken);
    const starredNum = notes.filter((n) => n.starred).length;
    subTitle.textContent = isZh()
      ? `${notes.length} 篇笔记 · 极速列表${starredNum ? ` · ★ ${starredNum}` : ''}`
      : `${notes.length} notes · Fast List${starredNum ? ` · ★ ${starredNum}` : ''}`;

    const mk = (key, label) => el('button', {
      type: 'button',
      className: `chip${filterSubject === key ? ' is-active' : ''}`,
      text: label,
      onClick: () => { filterSubject = key; drawChips(); drawCards(); }
    });
    chipsSlot.appendChild(mk('all', `${t('all')} (${notes.length})`));
    const starredCount = notes.filter((n) => n.starred).length;
    if (starredCount) chipsSlot.appendChild(mk('starred', `★ ${st('notes_starred')} (${starredCount})`));

    for (const s of store.activeSubjects()) {
      const sid = `ps_${s.id}`;
      const cnt = notes.filter((n) => n.subjectId === sid || n.subjectId === s.id).length;
      if (cnt) chipsSlot.appendChild(mk(sid, `${store.subjectName(s.id)} (${cnt})`));
    }
  }

  function drawCards() {
    clear(listSlot);
    const q = filterQ.trim().toLowerCase();
    const notes = store.all('folio_note')
      .filter((n) => n && !n._del && !n.unspoken)
      .slice()
      .sort((a, b) => {
        if (Boolean(a.starred) !== Boolean(b.starred)) return a.starred ? -1 : 1;
        return (b.updated || 0) - (a.updated || 0);
      })
      .filter((n) => {
        if (filterSubject === 'starred' && !n.starred) return false;
        if (filterSubject !== 'all' && filterSubject !== 'starred') {
          if (n.subjectId !== filterSubject && `ps_${n.subjectId}` !== filterSubject) return false;
        }
        if (!q) return true;
        const sm = resolveSubjectMeta(store, n.subjectId);
        return `${n.title || ''} ${n.body || ''} ${(n.tags || []).join(' ')} ${sm ? sm.name : ''}`.toLowerCase().includes(q);
      });

    if (!notes.length) {
      listSlot.appendChild(el('div', 'card empty', icon('notes', 24), el('span', { text: st('notes_empty') })));
      return;
    }

    for (const n of notes) {
      const sm = resolveSubjectMeta(n.subjectId);
      const excerpt = String(n.body || '').replace(/\s+/g, ' ').trim();
      const starBtn = el('button', {
        type: 'button',
        className: 'iconbtn',
        style: { flexShrink: '0' },
        'aria-label': st('notes_starred'),
        onClick: (e) => {
          e.stopPropagation();
          store.put('folio_note', { ...n, starred: !n.starred, updated: Date.now() });
          getSync()?.now?.();
          drawChips();
          drawCards();
        }
      }, icon(n.starred ? 'starFilled' : 'star', 16));

      const popBtn = el('button', {
        type: 'button',
        className: 'btn btn--xs btn--ghost',
        'data-testid': 'note-card-popout',
        'aria-label': isZh() ? '在新窗口打开' : 'Open in New Window',
        title: isZh() ? '在新窗口打开' : 'Open in New Window',
        style: { flexShrink: '0', maxWidth: '100%' },
        onClick: (e) => {
          e.stopPropagation();
          const loaded = getChunk('notes') || globalThis.__LANDSCAPE_NOTES_DESK__;
          if (loaded?.openNoteWindow) {
            loaded.openNoteWindow(n.id, n.title);
            return;
          }
          ensureNotesDeskLoaded().then((ok) => {
            if (ok) (getChunk('notes') || globalThis.__LANDSCAPE_NOTES_DESK__)?.openNoteWindow?.(n.id, n.title);
          });
        }
      }, createPixelIcon('popout', 10), el('span', { text: isZh() ? '新窗口' : 'New Window' }));

      listSlot.appendChild(el('div', {
        className: 'note-card',
        role: 'button',
        tabIndex: 0,
        style: { minWidth: 0, maxWidth: '100%', overflow: 'hidden', boxSizing: 'border-box' },
        onClick: () => openNoteModal(n),
        onKeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openNoteModal(n); } }
      },
      el('div', {
        'data-testid': 'note-card-header',
        style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', width: '100%', minWidth: 0, overflow: 'hidden' }
      },
      el('div', {
        style: { display: 'flex', alignItems: 'center', gap: '6px', flex: '1 1 0', minWidth: 0, overflow: 'hidden' }
      },
      sm ? el('span', { className: 'taskrow__dot', style: { background: sm.color, flexShrink: '0' } }) : null,
      el('strong', {
        'data-testid': 'note-card-title',
        title: n.title || 'Untitled',
        text: n.title || 'Untitled',
        style: { display: 'block', flex: '1 1 0', minWidth: 0, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
      })
      ),
      starBtn
      ),
      el('div', {
        'data-testid': 'note-card-actions',
        style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', width: '100%', minWidth: 0, maxWidth: '100%' }
      }, popBtn),
      excerpt ? el('div', {
        className: 'cmdk__meta note-card__excerpt',
        style: { overflow: 'hidden', overflowWrap: 'anywhere', wordBreak: 'break-word', maxWidth: '100%' },
        text: excerpt.length > 120 ? excerpt.slice(0, 120) + '…' : excerpt
      }) : null,
      n.attachment?.id ? el('div', { className: 'row row--wrap', style: { minWidth: 0, width: '100%' } },
        el('span', {
          className: 'chip mono',
          style: { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
          text: `${n.attachment.name || 'File'} · ${formatFileSize(n.attachment.size)}`
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--primary',
          'data-testid': 'note-attachment-show',
          text: isZh() ? '查看文件' : 'Show File',
          onClick: (e) => {
            e.stopPropagation();
            openAttachment(n.attachment, store);
          }
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--soft',
          'data-testid': 'note-attachment-download',
          text: isZh() ? '下载附件' : 'Download',
          onClick: (e) => {
            e.stopPropagation();
            downloadAttachment(n.attachment, store);
          }
        })
      ) : null,
      el('div', { className: 'row row--between', style: { gap: '6px', flexWrap: 'wrap', minWidth: 0, width: '100%' } },
        sm ? el('span', {
          className: 'chip',
          style: { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
          text: sm.name
        }) : el('span'),
        n.updated ? el('span', { className: 'mono cmdk__meta', style: { flexShrink: '0' }, text: new Date(n.updated).toLocaleDateString() }) : null
      )));
    }
  }

  const searchInp = el('input', {
    type: 'search',
    className: 'input',
    value: filterQ,
    placeholder: st('notes_search_ph'),
    'aria-label': st('notes_search_ph')
  });
  searchInp.addEventListener('input', () => { filterQ = searchInp.value; drawCards(); });

  const subTabs = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'memories-mode-seg' },
    el('button', {
      type: 'button',
      role: 'tab',
      'aria-selected': String(notesSubTab === 'memories'),
      className: `seg__btn${notesSubTab === 'memories' ? ' is-active' : ''}`,
      text: t('nav_notes'),
      onClick: () => { notesSubTab = 'memories'; renderUnspokenOrMemories(); }
    }),
    el('button', {
      type: 'button',
      role: 'tab',
      'aria-selected': String(notesSubTab === 'unspoken'),
      className: `seg__btn${notesSubTab === 'unspoken' ? ' is-active' : ''}`,
      'data-testid': 'memories-unspoken-tab',
      text: isZh() ? '私密随笔' : 'Private Notes',
      onClick: () => { notesSubTab = 'unspoken'; renderUnspokenOrMemories(); }
    })
  );

  const bodyHost = el('div', 'stack');
  const dotIndexSlot = el('div', { className: 'notes-dot-index', 'data-testid': 'notes-dot-index' });

  function drawDotIndex() {
    clear(dotIndexSlot);
    const zh = isZh();
    const notes = store.all('folio_note')
      .filter((n) => n && !n._del && !n.unspoken)
      .slice()
      .sort((a, b) => (b.updated || 0) - (a.updated || 0));
    if (!notes.length) {
      dotIndexSlot.appendChild(el('div', 'card empty', icon('notes', 24), el('span', { text: st('notes_empty') })));
      return;
    }

    // Continue Writing hero glass pill
    const latest = notes[0];
    const latestSm = resolveSubjectMeta(store, latest.subjectId);
    dotIndexSlot.appendChild(el('button', {
      type: 'button',
      className: 'notes-continue-pill',
      'data-testid': 'notes-continue-writing',
      onClick: () => openNoteModal(latest)
    },
    el('div', { className: 'stack', style: { gap: '2px', minWidth: '0', textAlign: 'left', flex: '1 1 auto' } },
      el('span', { className: 'eyebrow', text: zh ? '继续写作' : 'Continue Writing' }),
      el('strong', { className: 'display-num truncate', style: { fontSize: '20px' }, text: latest.title || (zh ? '无标题笔记' : 'Untitled') }),
      el('span', { className: 'cmdk__meta truncate', text: latestSm ? latestSm.name : (zh ? '通用笔记' : 'General') })
    ),
    icon('chevronRight', 18)));

    // Group by subject constellation cards
    const groups = new Map();
    for (const n of notes) {
      const key = n.subjectId || '__general__';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(n);
    }
    const grid = el('div', 'dotindex-grid');
    for (const [sid, list] of groups.entries()) {
      const sm = sid === '__general__' ? null : resolveSubjectMeta(store, sid);
      const col = sm?.color || 'var(--accent)';
      const dots = el('div', 'dotindex-dots');
      for (const item of list) {
        dots.appendChild(el('button', {
          type: 'button',
          className: 'dotindex-dot-btn',
          'aria-label': item.title || 'Untitled',
          'data-tip': item.title || 'Untitled',
          onClick: () => openNoteModal(item)
        }, el('span', { className: 'dotindex-dot', style: { background: col } })));
      }
      grid.appendChild(el('div', 'card dotindex-card',
        el('span', { className: 'taskrow__rail', 'aria-hidden': 'true', style: { background: col } }),
        el('div', { className: 'row row--between', style: { paddingLeft: '8px' } },
          el('strong', { className: 'truncate', text: sm?.name || (zh ? '通用' : 'General') }),
          el('span', { className: 'chip mono', text: String(list.length) })
        ),
        dots
      ));
    }
    dotIndexSlot.appendChild(grid);
  }

  function renderUnspokenOrMemories() {
    clear(bodyHost);
    Array.from(subTabs.children).forEach((b, i) => {
      const act = (i === 0 && notesSubTab === 'memories') || (i === 1 && notesSubTab === 'unspoken');
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-selected', String(act));
    });

    if (notesSubTab === 'unspoken') {
      const zh = isZh();
      const pages = getUnspokenPages(store);
      const tInp = el('input', { type: 'text', className: 'input', 'data-testid': 'unspoken-title-input', placeholder: zh ? '未寄之题…' : 'Unsent title (optional)…' });
      const bInp = el('textarea', { className: 'textarea', rows: 4, 'data-testid': 'unspoken-body-input', placeholder: zh ? '仅属于你的私密笔记：不被检索，不计入学科进度，可随时删除。' : 'Private note: excluded from search, links, and Subject Progress. Delete anytime.' });
      const ashCanvas = el('canvas', { width: 220, height: 72, className: 'unspoken-canvas', hidden: true });
      const notice = el('div', { className: 'chip', hidden: !lastForgottenNotice, text: lastForgottenNotice || '' });

      const burnEntry = (pageId) => {
        forgetUnspokenPage(pageId, store);
        lastForgottenNotice = zh ? '已删除。' : 'Deleted.';
        ashCanvas.hidden = false;
        const ctx = ashCanvas.getContext?.('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.fillStyle = '#090d16';
          ctx.fillRect(0, 0, 220, 72);
          ctx.fillStyle = '#cbd5e1';
          for (let k = 0; k < 40; k++) ctx.fillRect((k * 17) % 218, (k * 23) % 68, 2, 2);
        }
        notice.hidden = false;
        notice.textContent = lastForgottenNotice;
        const reduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
        if (reduced || typeof globalThis.setTimeout !== 'function') {
          renderUnspokenOrMemories();
        } else {
          setTimeout(() => renderUnspokenOrMemories(), 180);
        }
      };

      const compCard = el('div', { className: 'card card--pad stack unspoken-card', 'data-testid': 'unspoken-composer' },
        el('div', 'row row--between',
          el('strong', { text: zh ? '私密随笔' : 'Private Notes' }),
          el('span', { className: 'cmdk__meta', text: zh ? '不索引 · 不进全局检索 · 可随时彻底清除' : 'Unindexed · Excluded from search & @refs · Delete anytime' })
        ),
        tInp,
        bInp,
        ashCanvas,
        notice,
        el('div', 'row row--between row--wrap',
          el('button', {
            type: 'button',
            className: 'btn btn--sm btn--primary',
            'data-testid': 'unspoken-preserve-btn',
            text: t('save'),
            onClick: () => {
              const added = addUnspokenPage({ title: tInp.value, body: bInp.value }, store);
              if (added) { lastForgottenNotice = ''; renderUnspokenOrMemories(); }
            }
          }),
          pages[0]
            ? el('button', {
                type: 'button',
                className: 'btn btn--sm btn--ghost',
                'data-testid': 'unspoken-forget-btn',
                text: zh ? '永久删除' : 'Delete Permanently',
                onClick: () => burnEntry(pages[0].id)
              })
            : null
        )
      );
      bodyHost.appendChild(compCard);

      for (const pg of pages) {
        bodyHost.appendChild(el('div', { className: 'card card--quiet card--pad stack unspoken-card-item', 'data-unspoken-id': pg.id, style: { minWidth: 0, overflow: 'hidden' } },
          el('div', { className: 'row row--between', style: { flexWrap: 'wrap', gap: '6px', minWidth: 0 } },
            el('strong', { style: { minWidth: 0, overflowWrap: 'anywhere' }, text: pg.title }),
            el('button', {
              type: 'button',
              className: 'btn btn--xs btn--ghost',
              'data-testid': 'unspoken-forget-btn',
              style: { flexShrink: '0' },
              text: zh ? '永久删除' : 'Delete Permanently',
              onClick: () => burnEntry(pg.id)
            })
          ),
          pg.body ? el('p', { className: 'cmdk__meta', style: { margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }, text: pg.body }) : null
        ));
      }
      return;
    }

    const layoutSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'notes-layout-seg' },
      ...[['list', isZh() ? '列表' : 'Fast List'], ['dots', isZh() ? '点阵索引' : 'Dot Index']].map(([mode, lbl]) => el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(notesLayout === mode),
        className: `seg__btn${notesLayout === mode ? ' is-active' : ''}`,
        text: lbl,
        onClick: () => {
          notesLayout = mode;
          renderUnspokenOrMemories();
        }
      })),
      el('button', {
        type: 'button',
        role: 'tab',
        'data-testid': 'notes-layout-galaxy-btn',
        'aria-selected': 'false',
        className: 'seg__btn',
        text: t('notes_to_galaxy'),
        onClick: () => {
          recordFeatureInteraction('galaxy_fly_or_at');
          onToggleGalaxy?.();
        }
      })
    );

    const headerCard = el('div', 'card card--pad stack',
      el('div', 'row row--between row--wrap',
        el('strong', { text: notesLayout === 'dots' ? (isZh() ? '学科点阵索引' : 'Dot Index') : st('notes_fast_list') }),
        el('div', 'row row--wrap',
          layoutSeg,
          el('button', { type: 'button', className: 'btn btn--sm btn--primary', text: st('notes_new'), onClick: () => openNoteModal(null) }),
          el('button', {
            type: 'button',
            className: 'btn btn--sm btn--soft',
            text: t('notes_to_galaxy'),
            onClick: () => {
              recordFeatureInteraction('galaxy_fly_or_at');
              onToggleGalaxy?.();
            }
          })
        )
      ),
      subTitle,
      notesLayout === 'list' ? searchInp : null,
      notesLayout === 'list' ? chipsSlot : null
    );
    bodyHost.appendChild(headerCard);
    if (notesLayout === 'dots') {
      bodyHost.appendChild(dotIndexSlot);
      drawDotIndex();
    } else {
      bodyHost.appendChild(listSlot);
      drawChips();
      drawCards();
    }
  }

  root.appendChild(renderContextualTipBanner('notes', {
    onAction: () => {
      recordFeatureInteraction('galaxy_fly_or_at');
      onToggleGalaxy?.();
    }
  }));
  root.appendChild(subTabs);
  root.appendChild(bodyHost);
  renderUnspokenOrMemories();
  return root;
}

/**
 * Mount / resume the 3D Galaxy shadow host inside folioStage cleanly.
 * @param {HTMLElement} folioStage
 */
export async function activateGalaxyStage(folioStage) {
  ensureNotesDeskLoaded();
  await ensureFolioLoaded();
  const fh = getFolioHost();
  if (!fh?.mount) return;
  if (!folioStage.querySelector('#folio-host') || fh.isHibernated?.()) {
    const mounted = fh.mount();
    if (mounted && !folioStage.querySelector('#folio-host')) folioStage.appendChild(mounted);
  }
  folioStage.classList.remove('folio-stage--hidden');
  folioStage.setAttribute('aria-hidden', 'false');
  folioStage.inert = false;
  fh.syncTheme?.();
  fh.syncRail?.();
  fh.resume?.();
}
