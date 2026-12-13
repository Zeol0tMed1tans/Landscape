/**
 * @fileoverview Bilingual EN/ZH dictionary for Lazy Notes Desk & Instant Notes (`dist/notes-desk.js`).
 * Kept out of `src/core/i18n.js` so `dist/core.js` stays strictly < 100KB gz.
 */

const NOTES_DICT = {
  en: {
    note_popout: 'Pop Out',
    note_unsaved_title: 'Unpreserved Changes',
    note_unsaved_msg: 'Preserve these words before closing, or let them be forgotten?',
    note_dont_save: 'Let It Be Forgotten',
    note_dirty: 'Unpreserved',
    note_saved_badge: 'Preserved',
    note_tags_ph: 'Tags (comma separated)',
    note_write: 'Write',
    note_preview: 'Read',
    notes_starred: 'Starred',
    note_conflict_msg: 'Linked Instant Note has newer edits.',
    note_load_instant: 'Load Instant Note',
    note_keep_official: 'Keep Preserved Copy',
    instant_btn_tip: 'Instant Note (Auto-saved)',
    instant_title_ph: 'Instant Note…',
    instant_autosaved: 'Auto-saved',
    instant_history: 'History',
    instant_history_empty: 'No instant notes yet.',
    instant_save_official: 'Preserve Memory',
    instant_preserve_short: 'Preserve',
    instant_shade_tip: 'WindowShade (collapse / expand)',
    instant_ruler_tip: 'Toggle Formatting Ruler',
    instant_at_hint: '@ tools',
    instant_max5_warn: 'Maximum 5 hovering Instant Notes open.',
    instant_parked_msg: '{n} Instant Note(s) safely parked · auto-saved',
    instant_restore: 'Restore',
    instant_promoted: 'Preserved as Memory',
    instant_storage_warn: 'Recovered Instant Notes cache cleanly.',
    note_popup_blocked: 'Popup blocked — opened in full-window workspace.'
  },
  zh: {
    note_popout: '独立窗口',
    note_unsaved_title: '尚未留存的改动',
    note_unsaved_msg: '关闭前留存这些文字，还是任其遗忘？',
    note_dont_save: '任其遗忘',
    note_dirty: '未留存',
    note_saved_badge: '已留存',
    note_tags_ph: '标签（逗号分隔）',
    note_write: '编辑',
    note_preview: '预览',
    notes_starred: '星标',
    note_conflict_msg: '关联的随手记存在较新修改。',
    note_load_instant: '载入随手记内容',
    note_keep_official: '保留已留存版本',
    instant_btn_tip: '随手悬浮记（自动保存）',
    instant_title_ph: '随手记标题…',
    instant_autosaved: '自动保存',
    instant_history: '历史',
    instant_history_empty: '暂无随手记历史。',
    instant_save_official: '留存为记忆',
    instant_preserve_short: '留存',
    instant_shade_tip: '卷起 / 展开窗口',
    instant_ruler_tip: '显示 / 隐藏格式标尺',
    instant_at_hint: '@ 工具',
    instant_max5_warn: '最多同时悬浮打开 5 张随手记。',
    instant_parked_msg: '已安全暂存 {n} 张随手记 · 自动保存',
    instant_restore: '召回显示',
    instant_promoted: '已留存为记忆',
    instant_storage_warn: '已安全恢复随手记本地缓存。',
    note_popup_blocked: '弹窗被拦截，已在全屏窗口中打开。'
  }
};

export function nt(key, zhFlag, vars) {
  const table = zhFlag ? NOTES_DICT.zh : NOTES_DICT.en;
  let str = Object.prototype.hasOwnProperty.call(table, key)
    ? table[key]
    : (Object.prototype.hasOwnProperty.call(NOTES_DICT.en, key) ? NOTES_DICT.en[key] : key);
  if (vars) {
    for (const k of Object.keys(vars)) {
      str = str.split('{' + k + '}').join(String(vars[k]));
    }
  }
  return str;
}
