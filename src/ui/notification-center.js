/**
 * @fileoverview Apple-Clean Unified Topbar Notification Center (`notification-center.js`).
 * Shows overdue reminders (1..2d, Mark Done / Ignore), due study alarms, inline Details
 * expansion, single-item Dismiss, and Clear All with Undo. Bundled inside `dist/study.js`.
 */
import { clear, el } from './dom.js';
import { createPixelIcon } from './pixel-icons.js';
import { showToast } from './toast.js';
import { isZh, t } from '../core/i18n.js';
import { st } from '../features/study/study-i18n.js';
import { getChunk } from '../core/chunks.js';
import {
  clearAllNotifications,
  completeNotificationTask,
  dismissNotification,
  getNotifications,
  ignoreAlarm,
  snoozeAlarm,
  syncOverdueNotifications
} from '../core/alarms.js';
import { openAlarmPanel } from './alarm-ui.js';

let panelEl = null;
let outsideCleanup = null;
let filterKind = 'all';
const expandedIds = new Set();

function refreshAllBadges() {
  getChunk('core')?.updateAlarmBadge?.();
  getChunk('core')?.updateNotifBadge?.();
}

export function isNotificationCenterOpen() {
  return Boolean(panelEl?.isConnected);
}

export function closeNotificationCenter() {
  if (typeof outsideCleanup === 'function') {
    outsideCleanup();
    outsideCleanup = null;
  }
  if (panelEl) {
    panelEl.remove?.();
    panelEl = null;
  }
}

export function openNotificationCenter(navigate, opts = {}) {
  const doc = globalThis.document;
  if (!doc?.body) return null;
  closeNotificationCenter();
  const refNow = opts.now instanceof Date ? opts.now : new Date();
  syncOverdueNotifications(refNow);

  const panel = el('div', {
    className: 'card card--pad stack notif-pop',
    'data-testid': 'notif-center-panel',
    role: 'dialog',
    'aria-label': isZh() ? '通知中心' : 'Notification Center'
  });

  const draw = () => {
    clear(panel);
    const zh = isZh();
    const all = getNotifications({ now: refNow });
    const items = filterKind === 'overdue'
      ? all.filter((n) => n.category === 'overdue')
      : (filterKind === 'alarms' ? all.filter((n) => n.category !== 'overdue') : all);

    panel.appendChild(el('div', 'row row--between',
      el('div', 'row',
        createPixelIcon('notifBell', 12),
        el('strong', { text: zh ? '通知中心' : 'Notifications' }),
        el('span', { className: 'chip mono', text: String(all.length) })
      ),
      el('div', 'row',
        all.length ? el('button', {
          type: 'button',
          className: 'btn btn--xs btn--danger',
          'data-testid': 'notif-clear-all',
          text: zh ? '全部清除' : 'Clear All',
          onClick: () => {
            const res = clearAllNotifications();
            refreshAllBadges();
            draw();
            if (res.count > 0) {
              showToast(zh ? `已清除 ${res.count} 条通知` : `Cleared ${res.count} notifications`, 'ok', {
                label: t('undo'),
                onClick: () => { res.undo(); refreshAllBadges(); if (isNotificationCenterOpen()) draw(); }
              });
            }
          }
        }) : null,
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--ghost',
          text: zh ? '闹钟' : 'Alarms',
          onClick: () => { closeNotificationCenter(); openAlarmPanel(); }
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--ghost',
          'aria-label': t('close'),
          text: '×',
          onClick: closeNotificationCenter
        })
      )
    ));

    if (all.length > 0) {
      panel.appendChild(el('div', 'row row--wrap',
        ...[['all', zh ? '全部' : 'All'], ['overdue', zh ? '逾期提醒' : 'Overdue'], ['alarms', zh ? '响铃' : 'Alarms']].map(([k, lbl]) => el('button', {
          type: 'button',
          className: `chip${filterKind === k ? ' is-active' : ''}`,
          text: lbl,
          onClick: () => { filterKind = k; draw(); }
        }))
      ));
    }

    if (!items.length) {
      panel.appendChild(el('p', {
        className: 'cmdk__meta',
        text: zh ? '暂无通知 —— 一切已清净。' : 'No active notifications.'
      }));
      return;
    }

    for (const n of items) {
      const openDet = expandedIds.has(n.id);
      const isOverdue = n.category === 'overdue';
      const detailBox = el('div', {
        className: 'card card--quiet card--pad stack',
        'data-testid': 'notif-detail-panel',
        hidden: !openDet
      },
      el('span', { className: 'cmdk__meta', text: n.fullTitle || n.meta || n.title }),
      n.subjectName ? el('span', { className: 'cmdk__meta', text: `${zh ? '科目：' : 'Subject: '}${n.subjectName}` }) : null,
      n.dueDate ? el('span', { className: 'cmdk__meta mono', text: `${zh ? '原定截止：' : 'Due: '}${n.dueDate}${n.daysOverdue ? ` · ${n.daysOverdue}d` : ''}` }) : null,
      n.estMinutes ? el('span', { className: 'cmdk__meta mono', text: `${zh ? '预计耗时：' : 'Est: '}${n.estMinutes}m` }) : null,
      n.notes ? el('span', { className: 'cmdk__meta', text: n.notes }) : null,
      isOverdue ? el('span', { className: 'cmdk__meta', text: zh ? '超过 2 天后将自动停止提醒。' : 'Stops automatically after 2 days.' }) : null,
      el('div', 'row',
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--soft',
          text: zh ? '前去查看 →' : 'Open View →',
          onClick: () => {
            closeNotificationCenter();
            navigate?.(n.taskKey ? 'tasks' : 'today');
          }
        })
      ));

      panel.appendChild(el('div', {
        className: 'card card--quiet card--pad stack notif-item',
        'data-testid': 'notif-item',
        'data-kind': n.category
      },
      el('div', 'row row--between',
        el('div', 'row',
          el('span', { className: 'chip mono', text: n.badgeText || (isOverdue ? 'OVERDUE' : 'BELL') }),
          n.time ? el('span', { className: 'cmdk__meta mono', text: n.time }) : null
        ),
        el('button', {
          type: 'button',
          className: 'btn btn--xs btn--ghost',
          'data-testid': 'notif-dismiss-btn',
          'aria-label': zh ? '忽略此条通知' : 'Dismiss notification',
          text: '×',
          onClick: (e) => {
            e.stopPropagation();
            dismissNotification(n.id);
            refreshAllBadges();
            draw();
          }
        })
      ),
      el('button', {
        type: 'button',
        className: 'row row--between',
        style: { width: '100%', textAlign: 'left', background: 'transparent', border: 0, padding: 0, cursor: 'pointer', color: 'inherit' },
        'data-testid': 'notif-expand-btn',
        onClick: () => {
          if (expandedIds.has(n.id)) expandedIds.delete(n.id);
          else expandedIds.add(n.id);
          draw();
        }
      },
      el('div', { className: 'stack', style: { gap: '2px', minWidth: 0, flex: '1' } },
        el('strong', { text: n.title }),
        n.meta ? el('span', { className: 'cmdk__meta', text: n.meta }) : null
      ),
      el('span', { className: 'cmdk__meta mono', text: openDet ? '▲' : '▼' })),
      detailBox,
      el('div', 'row row--wrap',
        n.taskKey ? el('button', {
          type: 'button',
          className: 'btn btn--xs btn--primary',
          'data-testid': 'notif-done-btn',
          text: zh ? '标为已完成' : 'Mark as Done',
          onClick: () => {
            completeNotificationTask(n);
            refreshAllBadges();
            getChunk('core')?.refresh?.();
            draw();
            showToast(t('toast_saved'), 'ok');
          }
        }) : null,
        isOverdue ? el('button', {
          type: 'button',
          className: 'btn btn--xs btn--ghost',
          'data-testid': 'notif-ignore-btn',
          text: zh ? '忽略' : 'Ignore',
          onClick: () => {
            ignoreAlarm(n);
            refreshAllBadges();
            draw();
            showToast(zh ? '已忽略此提醒' : 'Reminder ignored', 'ok');
          }
        }) : null,
        !n.taskKey ? el('button', {
          type: 'button',
          className: 'btn btn--xs btn--soft',
          'data-testid': 'notif-snooze-btn',
          text: st('alarm_snooze'),
          onClick: () => {
            snoozeAlarm({ id: n.id, label: n.title, time: n.time, occurrenceKey: n.occurrenceKey }, 5);
            dismissNotification(n.id);
            refreshAllBadges();
            draw();
          }
        }) : null
      )));
    }
  };

  draw();
  doc.body.appendChild(panel);
  panelEl = panel;

  const onDown = (e) => {
    const tNode = e.target;
    if (!panel.contains(tNode) && !tNode?.closest?.('#notif-btn')) closeNotificationCenter();
  };
  const onKey = (e) => { if (e.key === 'Escape') closeNotificationCenter(); };
  doc.addEventListener?.('pointerdown', onDown, true);
  doc.addEventListener?.('keydown', onKey, true);
  outsideCleanup = () => {
    doc.removeEventListener?.('pointerdown', onDown, true);
    doc.removeEventListener?.('keydown', onKey, true);
  };
  return panel;
}

export function toggleNotificationCenter(navigate) {
  if (isNotificationCenterOpen()) {
    closeNotificationCenter();
    return false;
  }
  openNotificationCenter(navigate);
  return true;
}
