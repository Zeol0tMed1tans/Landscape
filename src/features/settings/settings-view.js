/**
 * @fileoverview Streamlined 3-Card V10 Settings View + Subjects Manager.
 */
import { clear, el } from '../../ui/dom.js';
import { isZh, setLang, t } from '../../core/i18n.js';
import { getStore, getSync, getU } from '../../core/env.js';
import {
  ACCENTS, PIXEL_STYLES, THEMES, getAccentPref, getDensityPref, getPixelPref, getScoreVeilPref, getSeasonalPref, getSnowPref, getThemePref,
  setAccent, setDensity, setPixel, setScoreVeilPref, setSeasonal, setSnow, setTheme
} from '../../core/theme.js';
import { openDialog, confirmDialog } from '../../ui/dialog.js';
import { showToast } from '../../ui/toast.js';
import { getValleyPref, setValleyPref } from '../../core/valley-pref.js';
import { startOnboardingLazy } from '../../ui/onboarding-shell.js';
import { getSoundPref, playUiTick, setSoundPref } from '../../core/audio.js';
import { getChunk } from '../../core/chunks.js';
import { ensureStudyLoaded } from '../../core/loader.js';
import { clearCrashSeals, formatDiagnosticSeal, getCrashSeals } from '../../core/crash-seal.js';
import { exportLandscapeIcs, importIcsTransactional } from '../../ics/ics.ts';
import { st as stTr } from '../study/study-i18n.js';
import {
  clearAllAttachmentBlobs,
  formatFileSize,
  getAttachmentStorageQuota,
  requestPersistentAttachmentQuota
} from '../../core/attachments.js';
import { resetHomeDeskDismissState } from '../home/home-desk.js';
import { resetAlarmRuntime } from '../../core/alarms.js';

const RESET_LS_KEYS = [
  'landscape.home_desk_dismiss.v1',
  'landscape.login_count.v1',
  'sp.v10.alarms',
  'sp.v10.alarmPrefs',
  'sp.v10.notifs',
  'sp.v10.notifDismissed',
  'sp.v10.valley_season',
  'sp.v10.quest_bonus',
  'sp.v10.valley_salt',
  'sp.v10.instant_notes.v1',
  'sp.v10.quickcap_learned',
  'sp.v10.onboarded',
  'sp.v10.identity_done',
  'sp_notes_mode',
  'sp.v10.usage_log.v1',
  'sp.v10.usage_outbox.v1',
  'sp.v10.crash_seal.v1'
];

/**
 * Wipe Store records, all feature/preference localStorage keys, runtime alarm/dismiss state,
 * and IndexedDB attachment blobs (`Reset All Data`).
 * @param {any} [storeOverride]
 */
export async function resetAllLocalData(storeOverride) {
  const store = storeOverride || getStore();
  store?.snapshot?.('pre-reset');
  store?.wipe?.();
  for (const k of RESET_LS_KEYS) {
    try { globalThis.localStorage?.removeItem?.(k); } catch (_) {}
  }
  resetHomeDeskDismissState(true);
  resetAlarmRuntime();
  clearCrashSeals();
  getChunk('notes')?.resetInstantNotes?.();
  await clearAllAttachmentBlobs().catch(() => {});
  return true;
}

export function openSubjectsManager(onDone) {
  const store = getStore();
  const u = getU();
  const wrap = el('div', 'stack');

  const draw = () => {
    clear(wrap);
    const nameInp = el('input', { type: 'text', className: 'input', placeholder: isZh() ? '新增科目名称…' : 'New subject name…' });
    wrap.appendChild(el('div', 'row',
      nameInp,
      el('button', {
        type: 'button',
        className: 'btn btn--sm btn--primary',
        text: t('add'),
        onClick: () => {
          const n = nameInp.value.trim();
          if (!n) return;
          store.addSubject({ name: n, color: u.colorFor(n) });
          draw();
        }
      })
    ));

    for (const s of store.all('subjects')) {
      if (s._del) continue;
      const colIn = el('input', {
        type: 'color',
        'data-testid': 'subj-mgr-color-input',
        value: /^#[0-9a-f]{6}$/i.test(s.color || '') ? s.color : '#2563eb',
        'aria-label': `${store.subjectName(s.id)} color`,
        style: { width: '24px', height: '20px', padding: '0', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }
      });
      colIn.addEventListener('change', () => {
        store.patch('subjects', s.id, { color: colIn.value });
        getSync()?.now?.();
        onDone?.();
      });
      wrap.appendChild(el('div', 'kv-row',
        el('div', 'row',
          colIn,
          el('span', { text: store.subjectName(s.id) }),
          s.archived ? el('span', { className: 'chip', text: isZh() ? '已归档' : 'Archived' }) : null
        ),
        el('div', 'row',
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--ghost',
            text: s.archived ? (isZh() ? '恢复' : 'Restore') : (isZh() ? '归档' : 'Archive'),
            onClick: () => { store.patch('subjects', s.id, { archived: !s.archived }); draw(); }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--danger',
            text: t('delete'),
            onClick: () => { store.deleteSubject(s.id); draw(); }
          })
        )
      ));
    }
  };
  draw();

  openDialog({
    title: stTr('set_subjects'),
    body: wrap,
    size: 'md',
    actions: [{ label: t('done'), kind: 'primary', onClick: () => onDone?.() }]
  });
}

export function renderSettingsView(onGlobalRefresh, ctx = {}) {
  const store = getStore();
  const s = store.settings();
  const root = el('div', 'stack');

  // 1. Appearance & Language
  const themeCur = getThemePref();
  const themeSeg = el('div', { className: 'seg', role: 'tablist' }, ...THEMES.map((th) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String(themeCur === th),
    className: `seg__btn${themeCur === th ? ' is-active' : ''}`,
    text: t(`theme_${th}`),
    onClick: () => {
      setTheme(th);
      onGlobalRefresh?.();
    }
  })));

  const accCur = getAccentPref();
  const accRow = el('div', 'chips', ...ACCENTS.map((a) => el('button', {
    type: 'button',
    className: `chip${accCur === a.id ? ' is-active' : ''}`,
    onClick: () => { setAccent(a.id); onGlobalRefresh?.(); }
  },
  el('span', { className: 'taskrow__dot', style: { background: a.hex } }),
  el('span', { text: isZh() ? a.zh : a.en }))));

  const pixelCur = getPixelPref();
  const pixelSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'pixel-style-seg' }, ...PIXEL_STYLES.map((p) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String(pixelCur === p.id),
    className: `seg__btn${pixelCur === p.id ? ' is-active' : ''}`,
    text: isZh() ? p.zh : p.en,
    onClick: () => { setPixel(p.id); onGlobalRefresh?.(); }
  })));

  const denCur = getDensityPref();
  const denSeg = el('div', { className: 'seg', role: 'tablist' }, ...['comfortable', 'compact'].map((d) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String(denCur === d),
    className: `seg__btn${denCur === d ? ' is-active' : ''}`,
    text: t(`density_${d}`),
    onClick: () => { setDensity(d); onGlobalRefresh?.(); }
  })));

  const seaCur = getSeasonalPref();
  const seasonalSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'seasonal-toggle' }, ...[[true, t('seasonal_on')], [false, t('seasonal_off')]].map(([flag, label]) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String(seaCur === flag),
    className: `seg__btn${seaCur === flag ? ' is-active' : ''}`,
    text: label,
    onClick: () => { setSeasonal(flag); onGlobalRefresh?.(); }
  })));

  const snowCur = getSnowPref();
  const snowSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'snow-toggle' }, ...[[true, t('seasonal_on')], [false, t('seasonal_off')]].map(([flag, label]) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String(snowCur === flag),
    className: `seg__btn${snowCur === flag ? ' is-active' : ''}`,
    text: label,
    onClick: () => { setSnow(flag); onGlobalRefresh?.(); }
  })));

  const valleyCur = getValleyPref();
  const valleySeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'valley-toggle' }, ...[[true, t('seasonal_on')], [false, t('seasonal_off')]].map(([flag, label]) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String(valleyCur === flag),
    className: `seg__btn${valleyCur === flag ? ' is-active' : ''}`,
    text: label,
    onClick: () => { setValleyPref(flag); onGlobalRefresh?.(); }
  })));

  const sfxCur = getSoundPref();
  const sfxSeg = el('div', { className: 'seg', role: 'tablist', 'data-testid': 'sfx-toggle' }, ...[[true, t('seasonal_on')], [false, t('seasonal_off')]].map(([flag, label]) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String(sfxCur === flag),
    className: `seg__btn${sfxCur === flag ? ' is-active' : ''}`,
    text: label,
    onClick: () => {
      setSoundPref(flag);
      if (flag) playUiTick();
      onGlobalRefresh?.();
    }
  })));

  const langSeg = el('div', { className: 'seg', role: 'tablist' }, ...[['en', 'English'], ['zh', '中文']].map(([code, label]) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String((s.lang || 'en') === code),
    className: `seg__btn${(s.lang || 'en') === code ? ' is-active' : ''}`,
    text: label,
    onClick: () => {
      store.setSettings({ lang: code });
      setLang(code);
      onGlobalRefresh?.();
    }
  })));

  const nameInp = el('input', {
    type: 'text',
    className: 'input',
    'data-testid': 'settings-display-name',
    value: s.displayName || '',
    placeholder: isZh() ? '你的称呼…' : 'Your name…'
  });
  nameInp.style.maxWidth = '170px';
  nameInp.addEventListener('change', () => {
    store.setSettings({ displayName: nameInp.value.trim().slice(0, 40) });
    onGlobalRefresh?.();
  });

  root.appendChild(el('div', 'card',
    el('div', 'card__head', el('div', 'card__title', el('span', { text: stTr('set_appearance') }))),
    el('div', 'card__body',
      el('div', 'kv-row',
        el('span', { text: stTr('set_display_name') }),
        el('div', 'row row--wrap',
          nameInp,
          el('button', {
            type: 'button',
            className: 'btn btn--xs btn--ghost',
            'data-testid': 'settings-forget-name-btn',
            text: isZh() ? '遗忘吾名' : 'Let My Name Be Forgotten',
            onClick: () => {
              store.setSettings({ displayName: '', anonymousAgency: true });
              nameInp.value = '';
              showToast(isZh() ? '已将你的名字付诸遗忘。' : 'Your name has been forgotten.', 'ok');
              onGlobalRefresh?.();
            }
          })
        )
      ),
      el('div', 'kv-row', el('span', { text: t('set_theme') }), themeSeg),
      el('div', 'kv-row', el('span', { text: stTr('set_accent') }), accRow),
      el('div', 'kv-row', el('span', { text: stTr('set_pixel') }), pixelSeg),
      el('div', 'kv-row', el('span', { text: stTr('set_density') }), denSeg),
      el('div', 'kv-row', el('span', { text: stTr('set_seasonal') }), seasonalSeg),
      el('div', 'kv-row', el('span', { text: stTr('set_snow') }), snowSeg),
      el('div', 'kv-row', el('span', { text: stTr('set_sfx') }), sfxSeg),
      el('div', 'kv-row', el('span', { text: stTr('set_valley') }), valleySeg),
      (() => {
        const isMac = /Mac/i.test(String(globalThis.navigator?.platform || globalThis.navigator?.userAgent || ''));
        const defAcc = isMac ? 'Alt+Space' : 'CmdOrCtrl+Shift+Space';
        const scSel = el('select', {
          className: 'select',
          'data-testid': 'quickcap-shortcut-select',
          value: s.quickCaptureShortcut !== undefined ? s.quickCaptureShortcut : defAcc
        },
          el('option', { value: 'CmdOrCtrl+Shift+Space', text: isMac ? '⌘⇧Space (Cmd+Shift+Space)' : (isZh() ? 'Ctrl+Shift+Space (Windows 默认)' : 'Ctrl+Shift+Space (Default)') }),
          el('option', { value: 'Alt+Space', text: isMac ? (isZh() ? '⌥Space (默认 · macOS 推荐)' : '⌥Space (Alt+Space Default)') : 'Alt+Space' }),
          el('option', { value: 'Ctrl+Space', text: isMac ? '⌃Space (Ctrl+Space)' : 'Ctrl+Space' }),
          el('option', { value: '', text: isZh() ? '已禁用' : 'Disabled' })
        );
        const scMsg = el('span', { className: 'chip', text: isZh() ? '快捷键已被占用，请更换' : 'Shortcut conflict detected' });
        scMsg.hidden = true;
        if (globalThis.__TAURI_INTERNALS__?.invoke) {
          globalThis.__TAURI_INTERNALS__.invoke('get_quick_capture_shortcut_status', {}).then((stSc) => {
            if (stSc?.conflict) scMsg.hidden = false;
          }).catch(() => {});
        }
        scSel.addEventListener('change', async () => {
          const acc = scSel.value;
          store.setSettings({ quickCaptureShortcut: acc });
          if (globalThis.__TAURI_INTERNALS__?.invoke) {
            try {
              const stSc = await globalThis.__TAURI_INTERNALS__.invoke('configure_quick_capture_shortcut', {
                accelerator: acc || null
              });
              scMsg.hidden = !stSc?.conflict;
              if (stSc?.conflict) showToast(scMsg.textContent, 'warn');
              else showToast(t('toast_saved'), 'ok');
            } catch (_) {}
          }
        });
        return el('div', 'kv-row',
          el('span', { text: isZh() ? '全局速记快捷键' : 'Global Quick-Capture Hotkey' }),
          el('div', 'row row--wrap', scSel, scMsg)
        );
      })(),
      el('div', 'kv-row',
        el('span', { text: stTr('set_replay_guide') }),
        el('button', {
          type: 'button',
          className: 'btn btn--sm btn--soft',
          'data-testid': 'replay-onboarding-btn',
          text: stTr('replay_guide_btn'),
          onClick: () => startOnboardingLazy({
            force: true,
            navigate: (v) => { globalThis.location.hash = `#${v}`; },
            refresh: onGlobalRefresh
          })
        })
      ),
      el('div', 'kv-row', el('span', { text: stTr('set_lang') }), langSeg)
    )
  ));

  // 2. Academic Preferences
  const capInp = el('input', { type: 'number', className: 'input', min: 30, max: 360, step: 15, value: s.dailyCapMins || 90 });
  capInp.style.maxWidth = '110px';
  capInp.addEventListener('change', () => store.setSettings({ dailyCapMins: Number(capInp.value) || 90 }));

  const estInp = el('input', { type: 'number', className: 'input', min: 5, max: 240, step: 5, value: s.defaultEstimate || 30 });
  estInp.style.maxWidth = '110px';
  estInp.addEventListener('change', () => store.setSettings({ defaultEstimate: Number(estInp.value) || 30 }));

  const cutInp = el('input', { type: 'date', className: 'input', value: s.cutoff || '' });
  cutInp.style.maxWidth = '160px';
  cutInp.addEventListener('change', () => store.setSettings({ cutoff: cutInp.value }));

  const methodSeg = el('div', { className: 'seg', role: 'tablist' }, ...[['mean', isZh() ? '算术平均' : 'Mean'], ['weighted', isZh() ? '加权平均' : 'Weighted']].map(([m, label]) => el('button', {
    type: 'button',
    role: 'tab',
    'aria-selected': String((s.method || 'mean') === m),
    className: `seg__btn${(s.method || 'mean') === m ? ' is-active' : ''}`,
    text: label,
    onClick: () => { store.setSettings({ method: m }); onGlobalRefresh?.(); }
  })));

  root.appendChild(el('div', 'card',
    el('div', 'card__head', el('div', 'card__title', el('span', { text: stTr('set_academic') }))),
    el('div', 'card__body',
      el('div', 'kv-row', el('span', { text: stTr('set_daily_cap') }), capInp),
      el('div', 'kv-row', el('span', { text: stTr('set_def_est') }), estInp),
      el('div', 'kv-row', el('span', { text: stTr('set_cutoff') }), cutInp),
      el('div', 'kv-row', el('span', { text: stTr('set_method') }), methodSeg),
      el('div', 'kv-row',
        el('span', { text: isZh() ? '分数与绩点缄默幕' : 'Institutional Score Veil' }),
        el('div', { className: 'seg', role: 'tablist', 'data-testid': 'settings-score-veil-seg' },
          ...[['visible', isZh() ? '显现' : 'Visible'], ['veiled', isZh() ? '缄默遮蔽' : 'Veiled']].map(([mode, lbl]) => {
            const veiled = getScoreVeilPref();
            const act = (mode === 'veiled') === veiled;
            return el('button', {
              type: 'button',
              role: 'tab',
              'aria-selected': String(act),
              className: `seg__btn${act ? ' is-active' : ''}`,
              text: lbl,
              onClick: () => { setScoreVeilPref(mode); onGlobalRefresh?.(); }
            });
          })
        )
      ),
      el('div', 'kv-row',
        el('span', { text: isZh() ? '远期推演视窗' : 'Predicted Long-Horizon Window' }),
        el('div', { className: 'seg', role: 'tablist', 'data-testid': 'settings-foresight-seg' },
          ...[7, 14, 30].map((d) => {
            const curH = Number(s.foresightHorizonDays) || 14;
            const act = curH === d;
            return el('button', {
              type: 'button',
              role: 'tab',
              'aria-selected': String(act),
              className: `seg__btn${act ? ' is-active' : ''}`,
              text: `${d}d`,
              onClick: () => { store.setSettings({ foresightHorizonDays: d }); onGlobalRefresh?.(); }
            });
          })
        )
      ),
      el('div', 'kv-row',
        el('span', { text: stTr('set_subjects') }),
        el('button', { type: 'button', className: 'btn btn--sm', text: stTr('set_subjects'), onClick: () => openSubjectsManager(onGlobalRefresh) })
      )
    )
  ));

  // 3. Sync & Backup
  const sync = getSync();
  const st = sync?.state?.() || {};
  const health = store.dataHealth?.() || {};
  const codeInp = el('input', { type: 'text', className: 'input mono', value: st.code || '', placeholder: stTr('set_pair_ph') });
  codeInp.style.maxWidth = '235px';

  const fileInp = el('input', { type: 'file', accept: '.json,application/json', className: 'sr-only' });
  fileInp.addEventListener('change', async () => {
    const f = fileInp.files?.[0];
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      const doImport = (mode) => {
        store.importEnvelope(parsed, mode);
        sync?.now?.();
        showToast(t('toast_saved'), 'ok');
        onGlobalRefresh?.();
      };
      openDialog({
        title: stTr('set_import'),
        body: stTr('set_import_mode'),
        size: 'sm',
        actions: [
          { label: t('cancel') },
          { label: stTr('set_import_merge'), onClick: () => doImport('merge') },
          { label: stTr('set_import_replace'), kind: 'danger', submit: true, onClick: () => doImport('replace') }
        ]
      });
    } catch (_) {
      showToast(t('toast_error'), 'error');
    } finally {
      fileInp.value = '';
    }
  });

  const syncStatusChip = st.code
    ? el('span', {
      className: `chip${st.phase === 'quarantined' || st.phase === 'error' ? ' chip--danger' : st.online ? ' chip--ok' : ''}`,
      text: `${st.phase || 'idle'} · ${stTr('set_sync_devices', { n: st.deviceCount || 1 })}`
    })
    : null;
  const e2eeChip = st.code
    ? el('span', {
      className: `chip${st.e2ee ? ' is-active' : ''}`,
      'data-testid': 'sync-e2ee-badge',
      text: st.e2ee ? (isZh() ? '零知识 E2EE' : 'Zero-Knowledge E2EE') : (isZh() ? '旧版未加密房间' : 'Legacy Unencrypted Room')
    })
    : null;

  const qState = sync?.quarantineState?.() || st.quarantine || {};
  const isQuarantined = st.phase === 'quarantined' || Boolean(qState.active) || Boolean(health.syncBlocked);
  const qReason = health.syncBlocked ? 'sqlite_corrupt' : (qState.reason || 'sync_quarantined');
  const qBanner = isQuarantined
    ? el('div', { className: 'card card--pad stack', 'data-testid': 'sync-quarantine-banner', style: { borderColor: 'var(--accent)', marginBottom: '8px' } },
      el('div', 'row row--between',
        el('strong', { text: isZh() ? '同步保护已暂停（Safe Desync）' : 'Sync Protection Paused (Safe Desync)' }),
        el('span', { className: 'chip mono', text: qReason })
      ),
      el('p', {
        className: 'cmdk__meta',
        text: qReason === 'sqlite_corrupt'
          ? (isZh() ? '检测到本地数据库异常，已从安全备份恢复并暂停上传以防覆盖其他设备。可先导出 JSON 备份，再确认恢复或断开连接。' : 'Local storage integrity check tripped. Records were rescued locally and outgoing sync is paused to protect paired devices.')
          : qReason === 'e2ee_downgrade'
            ? (isZh() ? '中继服务器返回了未经端到端加密的异常明文行，应用已拒绝应用并冻结同步游标，你的本地数据完整无损。' : 'Relay returned an unencrypted or mismatched row in a pinned E2EE room. Sync halted cleanly before modifying local records.')
            : (isZh() ? '部分远端记录校验失败或密钥不匹配，已冻结游标以防损坏本地数据。请重试校验、断开房间或确认跳过该坏记录。' : 'Remote ciphertext verification failed (AES-256-GCM/AAD mismatch). Cursor frozen cleanly to protect local data.')
      }),
      el('div', 'row row--wrap',
        el('button', {
          type: 'button',
          className: 'btn btn--sm btn--primary',
          'data-testid': 'quarantine-retry-btn',
          text: health.syncBlocked ? (isZh() ? '确认已核查并恢复同步' : 'Confirm Recovery & Retry') : (isZh() ? '重新校验同步' : 'Retry Verify'),
          onClick: async () => {
            if (health.syncBlocked) store.acknowledgeRecovery?.();
            await sync?.resumeFromQuarantine?.('retry');
            onGlobalRefresh?.();
          }
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--sm',
          'data-testid': 'quarantine-disconnect-btn',
          text: isZh() ? '断开并留存本机账册' : 'Sever Link & Preserve Local Ledger',
          onClick: () => {
            if (health.syncBlocked) store.acknowledgeRecovery?.();
            sync?.disable?.();
            showToast(t('toast_saved'), 'ok');
            onGlobalRefresh?.();
          }
        }),
        qReason === 'e2ee_tamper_or_wrong_key'
          ? el('button', {
            type: 'button',
            className: 'btn btn--sm btn--danger',
            'data-testid': 'quarantine-skip-btn',
            text: isZh() ? '令此坏片段归于遗忘' : 'Let Unreadable Fragment Be Forgotten',
            onClick: async () => {
              const ok = await confirmDialog({
                title: isZh() ? '令不可读片段归于遗忘' : 'Let Unreadable Fragment Be Forgotten',
                message: isZh() ? `确认永久遗忘序号 #${qState.seq || 0} 的无法解密片段并恢复同步吗？` : `Let unreadable remote fragment #${qState.seq || 0} be forgotten permanently and resume?`,
                confirmLabel: isZh() ? '任其遗忘' : 'Let It Be Forgotten',
                kind: 'danger'
              });
              if (!ok) return;
              await sync?.resumeFromQuarantine?.('skip_one');
              onGlobalRefresh?.();
            }
          })
          : null
      )
    )
    : null;

  const syncCard = el('div', { id: 'settings-sync-card', className: 'card', 'data-testid': 'settings-sync-card' },
    el('div', 'card__head',
      el('div', 'card__title', el('span', { text: t('set_sync') })),
      el('div', 'row row--wrap',
        syncStatusChip,
        e2eeChip,
        el('span', { className: 'chip mono', text: `${globalThis.APP_VERSION || 'V10.1.0'} · ${globalThis.APP_BUILD || ''}` })
      )
    ),
    el('div', 'card__body',
      qBanner,
      el('div', 'kv-row',
        el('span', { text: stTr('set_pair_code') }),
        el('div', 'row row--wrap',
          codeInp,
          el('button', {
            type: 'button',
            className: 'btn btn--sm btn--primary',
            text: t('set_connect'),
            onClick: async () => {
              const code = codeInp.value.trim();
              if (code.length < 8) { showToast(stTr('set_code_short'), 'warn'); return; }
              try {
                await sync.pair(code);
                showToast(t('toast_saved'), 'ok');
                onGlobalRefresh?.();
              } catch (err) {
                showToast(err?.message || t('toast_error'), 'error');
              }
            }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--sm',
            text: stTr('set_gen_code'),
            onClick: async () => {
              const fresh = sync?.newPairCode?.();
              if (!fresh) return;
              codeInp.value = fresh;
              try {
                await sync.pair(fresh);
                showToast(t('toast_saved'), 'ok');
                onGlobalRefresh?.();
              } catch (err) {
                showToast(err?.message || t('toast_error'), 'error');
              }
            }
          }),
          st.code ? el('button', { type: 'button', className: 'btn btn--sm', text: stTr('set_sync_now'), onClick: () => sync?.now?.() }) : null,
          st.code ? el('button', {
            type: 'button',
            className: 'btn btn--sm',
            text: stTr('set_copy_link'),
            onClick: async () => {
              const link = `${globalThis.location.origin}${globalThis.location.pathname}?pair=${encodeURIComponent(st.code)}`;
              try {
                await globalThis.navigator?.clipboard?.writeText(link);
                showToast(stTr('set_link_copied'), 'ok');
              } catch (_) {
                codeInp.value = link;
                codeInp.select();
                showToast(stTr('set_link_copied'), 'ok');
              }
            }
          }) : null,
          st.code && !st.e2ee ? el('button', {
            type: 'button',
            className: 'btn btn--sm btn--primary',
            'data-testid': 'upgrade-e2ee-btn',
            text: isZh() ? '升级为零知识 E2EE' : 'Upgrade to Zero-Knowledge E2EE',
            onClick: async () => {
              try {
                await sync?.upgradeToE2ee?.();
                showToast(t('toast_saved'), 'ok');
                onGlobalRefresh?.();
              } catch (err) {
                showToast(err?.message || t('toast_error'), 'error');
              }
            }
          }) : null,
          st.code ? el('button', { type: 'button', className: 'btn btn--sm btn--danger', text: stTr('set_unpair'), onClick: () => { sync?.unpair?.(); onGlobalRefresh?.(); } }) : null
        )
      ),
      (() => {
        const quotaLbl = el('span', {
          'data-testid': 'settings-quota-label',
          text: isZh() ? '附件存储库: 检测中…' : 'Attachment Vault: checking…'
        });
        const refreshQuota = () => {
          getAttachmentStorageQuota().then((q) => {
            const zh = isZh();
            const usedStr = formatFileSize(q.usage || 0);
            const quotaStr = q.quota > 0 ? formatFileSize(q.quota) : (zh ? '不限' : 'Unlimited');
            const persStr = q.persisted ? (zh ? '已开启' : 'On') : (zh ? '未开启' : 'Off');
            quotaLbl.textContent = zh
              ? `附件存储库: ${usedStr} / ${quotaStr} · 持久存储: ${persStr}`
              : `Attachment Vault: ${usedStr} / ${quotaStr} · Persistent: ${persStr}`;
          }).catch(() => {});
        };
        refreshQuota();
        return el('div', { className: 'kv-row', 'data-testid': 'settings-attachment-quota' },
          quotaLbl,
          el('button', {
            type: 'button',
            className: 'btn btn--sm btn--soft',
            'data-testid': 'settings-request-persist-btn',
            text: isZh() ? '启用持久存储配额' : 'Request Persistent Storage',
            onClick: async () => {
              const res = await requestPersistentAttachmentQuota();
              refreshQuota();
              showToast(
                res.persisted
                  ? (isZh() ? '已获浏览器持久存储权限。' : 'Persistent attachment storage granted.')
                  : (isZh() ? '当前浏览器环境不支持或未授予持久存储。' : 'Persistent storage unavailable or declined by browser.'),
                res.persisted ? 'ok' : 'warn'
              );
            }
          })
        );
      })(),
      el('div', 'kv-row',
        el('span', { text: `${isZh() ? '记录总数' : 'Stored records'}: ${store.countRecords?.() || 0}` }),
        el('div', 'row row--wrap',
          fileInp,
          (() => {
            const icsInp = el('input', {
              type: 'file',
              accept: '.ics,text/calendar',
              hidden: true,
              onChange: async () => {
                const f = icsInp.files?.[0];
                if (!f) return;
                const txt = await f.text();
                icsInp.value = '';
                const res = importIcsTransactional(store, txt);
                onGlobalRefresh?.();
                showToast(isZh() ? `已导入 ${res.added} 条 / 更新 ${res.updated} 条日程` : `ICS: ${res.added} added, ${res.updated} updated`, 'ok', {
                  label: t('undo'),
                  onClick: () => { res.undo(); onGlobalRefresh?.(); }
                });
              }
            });
            return el('span', 'row row--wrap',
              icsInp,
              el('button', {
                type: 'button',
                className: 'btn btn--sm btn--soft',
                'data-testid': 'set-export-ics-btn',
                text: isZh() ? '导出 .ics' : 'Export .ics',
                onClick: () => {
                  getU().download(`landscape-schedule-${getU().today()}.ics`, exportLandscapeIcs(store, getU()), 'text/calendar');
                  showToast(t('toast_saved'), 'ok');
                }
              }),
              el('button', {
                type: 'button',
                className: 'btn btn--sm btn--soft',
                'data-testid': 'set-import-ics-btn',
                text: isZh() ? '导入 .ics' : 'Import .ics',
                onClick: () => icsInp.click()
              })
            );
          })(),
          el('button', {
            type: 'button',
            className: 'btn btn--sm',
            text: stTr('set_export'),
            onClick: () => getU().download(`landscape-backup-${getU().today()}.json`, store.exportText(), 'application/json')
          }),
          el('button', { type: 'button', className: 'btn btn--sm', text: stTr('set_import'), onClick: () => fileInp.click() }),
          el('button', {
            type: 'button',
            className: 'btn btn--sm',
            'data-testid': 'settings-forget-traces-btn',
            text: isZh() ? '遗忘行为与诊断痕迹' : 'Forget Usage & Diagnostic Traces',
            onClick: () => {
              try {
                globalThis.localStorage?.removeItem?.('sp.v10.usage_log.v1');
                globalThis.localStorage?.removeItem?.('sp.v10.usage_outbox.v1');
                globalThis.localStorage?.removeItem?.('sp.v10.crash_seal.v1');
              } catch (_) {}
              clearCrashSeals();
              showToast(isZh() ? '行为与诊断痕迹已归于遗忘。' : 'Behavioral and diagnostic traces forgotten.', 'ok');
              onGlobalRefresh?.();
            }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn--sm btn--danger',
            text: stTr('set_reset_data'),
            onClick: async () => {
              const ok = await confirmDialog({
                title: stTr('set_reset_data'),
                message: stTr('set_reset_confirm'),
                confirmLabel: stTr('set_reset_data'),
                kind: 'danger'
              });
              if (!ok) return;
              await resetAllLocalData(store);
              showToast(t('toast_deleted'), 'ok');
              onGlobalRefresh?.();
            }
          })
        )
      ),
      (() => {
        const seals = getCrashSeals();
        const labelBase = isZh() ? '复制诊断封签' : 'Copy Diagnostic Seal';
        return el('div', 'kv-row',
          el('span', { text: isZh() ? `本地诊断记录: ${seals.length} 条` : `Diagnostic seal entries: ${seals.length}` }),
          el('div', 'row row--wrap',
            el('button', {
              type: 'button',
              className: 'btn btn--sm',
              'data-testid': 'copy-diagnostic-seal-btn',
              text: seals.length ? `${labelBase} (${seals.length})` : labelBase,
              onClick: async () => {
                const payload = formatDiagnosticSeal();
                try {
                  await globalThis.navigator?.clipboard?.writeText?.(payload);
                  showToast(isZh() ? '已复制诊断封签' : 'Diagnostic seal copied', 'ok');
                } catch (_) {
                  showToast(payload.slice(0, 120), 'ok');
                }
              }
            }),
            seals.length ? el('button', {
              type: 'button',
              className: 'btn btn--sm btn--ghost',
              text: isZh() ? '清空' : 'Clear',
              onClick: () => { clearCrashSeals(); onGlobalRefresh?.(); }
            }) : null
          )
        );
      })()
    )
  );
  root.appendChild(syncCard);

  const studyChunk = getChunk('study');
  // 4. Data & Privacy Act Charter (strictly children[length - 2]) + 5. About Big K at very bottom (children[length - 1])
  if (studyChunk?.renderPrivacyCard) {
    root.appendChild(studyChunk.renderPrivacyCard());
  } else {
    const privSlot = el('div', { 'data-testid': 'settings-privacy-slot' });
    root.appendChild(privSlot);
    ensureStudyLoaded().then((ok) => {
      const pCard = ok ? getChunk('study')?.renderPrivacyCard?.() : null;
      if (pCard && privSlot.parentNode) privSlot.parentNode.replaceChild(pCard, privSlot);
    });
  }

  if (studyChunk?.renderKairiosAboutCard) {
    root.appendChild(studyChunk.renderKairiosAboutCard());
  } else {
    const aboutSlot = el('div', { 'data-testid': 'settings-about-slot' });
    root.appendChild(aboutSlot);
    ensureStudyLoaded().then((ok) => {
      const card = ok ? getChunk('study')?.renderKairiosAboutCard?.() : null;
      if (card && aboutSlot.parentNode) aboutSlot.parentNode.replaceChild(card, aboutSlot);
    });
  }

  if (ctx?.sub === 'sync') {
    syncCard.style.borderColor = 'var(--accent)';
    const scrollToSync = () => {
      try {
        syncCard.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      } catch (_) {
        syncCard.scrollIntoView?.();
      }
    };
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (syncCard.isConnected !== false) scrollToSync();
      }));
    } else {
      scrollToSync();
    }
  }

  return root;
}
