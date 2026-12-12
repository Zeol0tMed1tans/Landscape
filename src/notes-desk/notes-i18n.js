/**
 * @fileoverview Bilingual EN/ZH dictionary for Lazy Notes Desk & Instant Notes (`dist/notes-desk.js`).
 * Kept out of `src/core/i18n.js` so `dist/core.js` stays strictly < 100KB gz.
 */

const NOTES_DICT = {
  en: {
    note_popout: 'Pop Out',
    note_unsaved_title: 'Unsaved Changes',
    note_unsaved_msg: 'Save changes to this note before closing?',
    note_dont_save: "Don't Save",
    note_dirty: 'Unsaved',
    note_saved_badge: 'Saved',
    note_tags_ph: 'Tags (comma separated)',
    note_write: 'Write',
    note_preview: 'Read Preview',
    note_conflict_msg: 'Linked Instant Note has newer edits.',
    note_load_instant: 'Load Instant Note',
    note_keep_official: 'Keep Official Copy',
    instant_btn_tip: 'Instant Note (Auto-saved)',
    instant_title_ph: 'Instant Note…',
    instant_autosaved: 'Auto-saved',
    instant_history: 'History',
    instant_history_empty: 'No instant notes yet.',
    instant_save_official: 'Save Note',
    instant_max5_warn: 'Maximum 5 hovering Instant Notes open.',
    instant_parked_msg: '{n} Instant Note(s) safely parked · auto-saved',
    instant_restore: 'Restore',
    instant_promoted: 'Saved as Official Note',
    instant_storage_warn: 'Recovered Instant Notes cache cleanly.',
    note_popup_blocked: 'Popup blocked — opened in full-window workspace.'
  },
  zh: {
    note_popout: '独立窗口',
    note_unsaved_title: '未保存的更改',
    note_unsaved_msg: '关闭前是否保存对当前笔记的更改？',
    note_dont_save: '不保存',
    note_dirty: '未保存',
    note_saved_badge: '已保存',
    note_tags_ph: '标签（逗号分隔）',
    note_write: '编辑',
    note_preview: '阅读预览',
    note_conflict_msg: '关联的随手记存在较新修改。',
    note_load_instant: '载入随手记内容',
    note_keep_official: '保留正式版',
    instant_btn_tip: '随手悬浮记（自动保存）',
    instant_title_ph: '随手记标题…',
    instant_autosaved: '自动保存',
    instant_history: '历史记录',
    instant_history_empty: '暂无随手记历史。',
    instant_save_official: '存入正式笔记',
    instant_max5_warn: '最多同时悬浮打开 5 张随手记。',
    instant_parked_msg: '已安全暂存 {n} 张随手记 · 自动保存',
    instant_restore: '恢复显示',
    instant_promoted: '已保存为正式笔记',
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
