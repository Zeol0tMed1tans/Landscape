/**
 * @fileoverview Omnibar Disambiguation, Step 2 Review & Post-Commit Action UI Builders.
 * Bundled inside `dist/nlp.js` so `dist/core.js` stays ultra-lean under budget.
 * Zero core imports; receives DOM helpers and Store adapters via arguments.
 */

const QUICK_S2_TAGS = ['exam', 'quiz', 'lab', 'essay', 'reading', 'project', 'review'];

/**
 * Render interactive 1-tap disambiguation prompt (`duration` vs `N min later`).
 */
export function renderOmnibarDisambigBanner(boxEl, opts = {}) {
  const { el, clear, t, activeTarget, cls, disambigChoice, onChoose } = opts;
  clear(boxEl);
  const amb = cls?.ambiguity;
  if (!amb || amb.kind !== 'duration_or_later') {
    boxEl.hidden = true;
    return;
  }
  boxEl.hidden = false;
  const durSelected = disambigChoice !== 'later';
  boxEl.appendChild(el('span', {
    className: 'cmdk__meta',
    text: t('omni_disambig_q', {
      phrase: amb.rawPhrase,
      item: amb.itemLabel || t(`omni_${activeTarget}`),
      mins: amb.minutes,
      time: amb.resolvedLaterTime
    })
  }));
  boxEl.appendChild(el('div', { className: 'chips' },
    el('button', {
      type: 'button',
      className: `chip${durSelected ? ' is-active' : ''}`,
      'data-testid': 'omni-disambig-duration',
      text: t('omni_disambig_dur', { mins: amb.minutes }),
      onClick: () => onChoose?.('duration')
    }),
    el('button', {
      type: 'button',
      className: `chip${!durSelected ? ' is-active' : ''}`,
      'data-testid': 'omni-disambig-later',
      text: t('omni_disambig_later', { mins: amb.minutes, time: amb.resolvedLaterTime }),
      onClick: () => onChoose?.('later')
    })
  ));
}

/**
 * Render Step 2 Review & Categorized Tags panel inside Omnibar card.
 */
export function renderOmnibarStep2Panel(panelEl, opts = {}) {
  const {
    el, clear, t, zh, storeRef, dateUtil,
    categories, hwPriorities, tdPriorities, catLabel, normalizePriority,
    targets, cls, overrideTarget, rawInput, dismissedAiTags,
    existingDraft, onDraftMutate,
    onOverrideTarget, onBack, onCommit
  } = opts;

  clear(panelEl);
  if (!cls || !String(rawInput || '').trim()) {
    panelEl.hidden = true;
    return;
  }
  panelEl.hidden = false;
  const activeTarget = existingDraft?.target || overrideTarget || cls.target;
  const draft = existingDraft ? {
    ...existingDraft,
    target: activeTarget
  } : {
    target: activeTarget,
    title: cls.cleanTitle || String(rawInput || '').trim(),
    body: String(rawInput || '').trim(),
    subjectId: cls.subjectId || '',
    dueDate: cls.dueDate || (activeTarget === 'event' ? (dateUtil?.today?.() || '') : ''),
    timeStr: cls.timeStr || (activeTarget === 'alarm' ? '08:00' : ''),
    estMinutes: cls.estMinutes || Number(storeRef?.settings?.()?.defaultEstimate) || 30,
    priority: cls.priority || 'normal',
    category: cls.category || 'homework',
    repeat: cls.repeat || 'none',
    repeatDays: Array.isArray(cls.repeatDays) ? cls.repeatDays.slice() : [],
    tags: (cls.tags || []).filter((tg) => !dismissedAiTags?.has?.(tg))
  };
  const notifyMutate = () => onDraftMutate?.(draft);
  notifyMutate();

  const titleInp = el('input', {
    type: 'text',
    className: 'input',
    'data-testid': 'omni-s2-title'
  });
  titleInp.value = draft.title;
  titleInp.addEventListener('input', () => { draft.title = titleInp.value; notifyMutate(); });
  titleInp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      onCommit?.(draft, Boolean(e.metaKey || e.ctrlKey));
    }
  });

  const bodyInp = el('textarea', {
    className: 'textarea',
    rows: 3,
    'data-testid': 'omni-s2-body',
    style: { resize: 'vertical', minHeight: '64px', width: '100%', boxSizing: 'border-box' }
  });
  bodyInp.value = draft.body || '';
  bodyInp.addEventListener('input', () => { draft.body = bodyInp.value; notifyMutate(); });

  const subjSel = el('select', { className: 'select', 'data-testid': 'omni-s2-subject' },
    el('option', { value: '', text: t('unfiled') }),
    ...(storeRef?.activeSubjects?.() || []).map((s) => el('option', { value: s.id, text: storeRef.subjectName(s.id) }))
  );
  subjSel.value = draft.subjectId;
  subjSel.addEventListener('change', () => { draft.subjectId = subjSel.value; notifyMutate(); });

  const dateInp = el('input', { type: 'date', className: 'input', 'data-testid': 'omni-s2-date' });
  dateInp.value = draft.dueDate;
  dateInp.addEventListener('input', () => { draft.dueDate = dateInp.value; notifyMutate(); });

  const timeInp = el('input', { type: 'time', className: 'input', 'data-testid': 'omni-s2-time' });
  timeInp.value = draft.timeStr;
  timeInp.addEventListener('input', () => { draft.timeStr = timeInp.value; notifyMutate(); });

  const estInp = el('input', { type: 'number', className: 'input', 'data-testid': 'omni-s2-est', min: 5, max: 480, step: 5 });
  estInp.value = String(draft.estMinutes);
  estInp.addEventListener('input', () => { draft.estMinutes = Number(estInp.value) || 30; notifyMutate(); });

  const priSel = el('select', { className: 'select', 'data-testid': 'omni-s2-priority' });
  const refreshPri = () => {
    clear(priSel);
    const list = draft.target === 'todo' ? tdPriorities : hwPriorities;
    for (const p of list) priSel.appendChild(el('option', { value: p, text: t(`pri_${p}`) || p }));
    draft.priority = normalizePriority(draft.priority, draft.target === 'todo' ? 'todo' : 'homework');
    priSel.value = draft.priority;
  };
  refreshPri();
  priSel.addEventListener('change', () => { draft.priority = priSel.value; notifyMutate(); });

  const catSel = el('select', { className: 'select', 'data-testid': 'omni-s2-category' },
    ...categories.map((c) => el('option', { value: c, text: catLabel(c, zh) }))
  );
  catSel.value = draft.category;
  catSel.addEventListener('change', () => { draft.category = catSel.value; notifyMutate(); });

  const mkField = (lbl, ctrl, wide = false) => el('label', { className: wide ? 'field field--wide' : 'field' },
    el('span', { className: 'field__label', text: lbl }),
    ctrl
  );
  const bodyField = mkField(zh ? '内容' : 'Body', bodyInp, true);
  const subjField = mkField(t('subject_label'), subjSel);
  const dateField = mkField(t('due_label'), dateInp);
  const timeField = mkField(t('alarm_time_label'), timeInp);
  const estField = mkField(t('est_label'), estInp);
  const priField = mkField(t('pri_label'), priSel);
  const catField = mkField(t('cat_label'), catSel);

  const syncVis = () => {
    const tgt = draft.target;
    bodyField.hidden = tgt !== 'note';
    subjField.hidden = tgt === 'event';
    dateField.hidden = tgt === 'note' || tgt === 'alarm';
    timeField.hidden = !(tgt === 'alarm' || tgt === 'event' || Boolean(draft.timeStr));
    estField.hidden = !(tgt === 'homework' || tgt === 'todo');
    priField.hidden = !(tgt === 'homework' || tgt === 'todo');
    catField.hidden = tgt !== 'homework';
  };
  syncVis();

  const targetRow = el('div', { className: 'chips' });
  const renderTargets = () => {
    clear(targetRow);
    for (const tgt of targets) {
      targetRow.appendChild(el('button', {
        type: 'button',
        className: `chip${draft.target === tgt ? ' is-active' : ''}`,
        text: t(`omni_${tgt}`),
        onClick: () => {
          draft.target = tgt;
          notifyMutate();
          onOverrideTarget?.(tgt);
          refreshPri();
          syncVis();
          renderTargets();
        }
      }));
    }
  };
  renderTargets();

  const tagRow = el('div', { className: 'chips', 'data-testid': 'omni-s2-tags' });
  const renderTags = () => {
    clear(tagRow);
    for (const tg of Array.from(new Set([...draft.tags, ...QUICK_S2_TAGS]))) {
      const active = draft.tags.includes(tg);
      tagRow.appendChild(el('button', {
        type: 'button',
        className: `chip${active ? ' is-active' : ''}`,
        'aria-pressed': String(active),
        text: `#${tg}`,
        onClick: () => {
          draft.tags = active ? draft.tags.filter((x) => x !== tg) : [...draft.tags, tg];
          notifyMutate();
          renderTags();
        }
      }));
    }
  };
  renderTags();

  const goBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--primary',
    'data-testid': 'omni-s2-go',
    text: (draft.target === 'homework' || draft.target === 'todo') ? t('omni_save_focus') : t('omni_save_open'),
    onClick: () => onCommit?.(draft, true)
  });
  const saveBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--soft',
    'data-testid': 'omni-s2-save',
    text: t('save'),
    onClick: () => onCommit?.(draft, false)
  });
  const backBtn = el('button', {
    type: 'button',
    className: 'btn btn--xs btn--ghost',
    'data-testid': 'omni-s2-back',
    text: t('omni_back'),
    onClick: () => onBack?.()
  });

  panelEl.appendChild(el('div', { className: 'row row--between row--wrap' },
    el('strong', { text: t('omni_review_title') }),
    el('span', { className: 'cmdk__meta', text: `${t('omni_ai_local')} · ${Math.round((cls.confidence || 1) * 100)}%` })
  ));
  panelEl.appendChild(targetRow);
  panelEl.appendChild(el('div', { className: 'formgrid' }, mkField(t('title_label'), titleInp, true), bodyField, subjField, dateField, timeField, estField, priField, catField));
  panelEl.appendChild(el('div', { className: 'stack' }, el('span', { className: 'field__label', text: t('omni_tags_label') }), tagRow));
  panelEl.appendChild(el('div', { className: 'row row--between row--wrap' }, backBtn, el('div', { className: 'row' }, saveBtn, goBtn)));
}

/**
 * Render post-commit 1-click next-step strip (`Focus`, `Open ->`, `Alarms`).
 */
export function renderOmnibarAfterCommit(barEl, opts = {}) {
  const { el, clear, t, zh, createPixelIcon, lastCommit, onFocusTask, onOpenAlarm, onNavigate } = opts;
  clear(barEl);
  if (!lastCommit) {
    barEl.hidden = true;
    return;
  }
  barEl.hidden = false;
  const res = lastCommit;
  const btns = [];
  if ((res.target === 'homework' || res.target === 'todo') && res.id) {
    btns.push(el('button', {
      type: 'button',
      className: 'btn btn--xs btn--primary',
      onClick: () => onFocusTask?.(res)
    }, createPixelIcon('play', 11), el('span', { text: t('focus_btn') })));
  }
  if (res.target === 'alarm') {
    btns.push(el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      onClick: () => onOpenAlarm?.()
    }, createPixelIcon('alarm', 11), el('span', { text: t('alarm_title') })));
  } else if (res.navigateTo && onNavigate) {
    btns.push(el('button', {
      type: 'button',
      className: 'btn btn--xs btn--soft',
      text: zh ? '打开页面 ->' : 'Open ->',
      onClick: () => onNavigate(res.navigateTo)
    }));
  }
  barEl.appendChild(el('span', { className: 'cmdk__meta', text: `${t(`omni_${res.target}`)} · ${res.title}` }));
  barEl.appendChild(el('div', { className: 'row' }, ...btns));
}

/**
 * Render categorized live preview chips (`sparkle AI %`, subject, resolved date, duration, `#tags`).
 */
export function renderOmnibarPreview(previewEl, opts = {}) {
  const { el, clear, t, createPixelIcon, cls, overrideTarget, activeTarget, dismissedAiTags, onToggleAiTag, onToggleSlot, hasText } = opts;
  clear(previewEl);
  if (!hasText) return;
  const pct = Math.round((cls.confidence || 1) * 100);
  previewEl.appendChild(el('span', {
    className: 'chip is-active omni-tag',
    'data-testid': 'omni-ai-badge'
  }, createPixelIcon('sparkle', 11), el('span', {
    text: overrideTarget ? t(`omni_${activeTarget}`) : `${t(`omni_${activeTarget}`)} ${pct}%`
  })));

  const catList = cls.categorizedTags?.length
    ? cls.categorizedTags
    : (cls.badges || []).map((b) => ({ slot: 'badge', value: b, label: b, icon: 'tag', removable: false }));

  for (const item of catList) {
    if (item.removable) {
      const muted = dismissedAiTags?.has?.(item.value);
      const aiBtn = el('button', {
        type: 'button',
        className: `chip omni-tag${muted ? '' : ' is-active'}`,
        'data-testid': `omni-ai-tag-${item.value}`,
        'aria-pressed': String(!muted),
        onClick: () => onToggleAiTag?.(item.value)
      }, createPixelIcon(item.icon || 'tag', 11), el('span', { text: item.label }));
      if (muted) aiBtn.style.opacity = '0.45';
      previewEl.appendChild(aiBtn);
    } else {
      const danger = item.slot === 'priority' && (item.value === 'ui' || item.value === 'high');
      const restoreBtn = item.restorable && onToggleSlot
        ? el('button', {
            type: 'button',
            'data-testid': `omni-restore-${item.slot}`,
            'aria-label': 'Keep literal text',
            text: '×',
            style: { border: 0, background: 'transparent', color: 'inherit', padding: '0 2px', marginLeft: '2px', cursor: 'pointer', fontSize: '12px', lineHeight: 1 },
            onClick: (e) => {
              e.stopPropagation?.();
              onToggleSlot(item.slot);
            }
          })
        : null;
      previewEl.appendChild(el('span', {
        className: `chip omni-tag${danger ? ' chip--danger' : ''}`,
        'data-testid': `omni-cat-${item.slot}`
      }, createPixelIcon(item.icon || 'tag', 11), el('span', { text: item.label }), restoreBtn));
    }
  }
}

