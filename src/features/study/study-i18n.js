/**
 * @fileoverview Study / Settings / Timetable localized strings split into `dist/study.js`
 * so `dist/core.js` stays comfortably within both Node 22 & Node 26 gzip budgets.
 */
import { isZh, t } from '../../core/i18n.js';

export const STUDY_DICT = {
  en: {
    set_appearance: 'Appearance & Language',
    set_accent: 'Accent',
    set_pixel: 'Pixel Palette',
    set_density: 'Density',
    set_seasonal: 'Winter Solstice Decor',
    set_snow: 'Pixel Snow',
    set_valley: 'The Hollow',
    set_sfx: 'Sound Effects',
    set_about: 'About',
    set_replay_guide: 'Let My Past Be Forgotten',
    set_lang: 'Language',
    set_academic: 'Academic Preferences',
    set_daily_cap: 'Evening Effort Cap (min)',
    set_def_est: 'Default Task Estimate (min)',
    set_cutoff: 'Semester Cutoff Date',
    set_method: 'Grade Averaging',
    set_subjects: 'Manage Subjects',
    set_pair_code: 'Relay / Pairing Code',
    set_pair_ph: 'Enter 8+ char code…',
    set_gen_code: 'Generate code',
    set_copy_link: 'Copy pair link',
    set_link_copied: 'Pairing link copied',
    set_code_short: 'Pairing code must be at least 8 characters.',
    set_sync_devices: '{n} devices',
    set_import_mode: 'Choose how to fold this JSON archive into local memory:',
    set_import_merge: 'Weave Into Memory',
    set_import_replace: 'Overwrite & Forget Old',
    set_reset_data: 'Let All Local Records Be Forgotten',
    set_reset_confirm: 'Create a silent local snapshot and let all Landscape records on this device be forgotten? Paired sync rooms stay untouched.',
    set_sync_now: 'Sync now',
    set_unpair: 'Disconnect',
    set_export: 'Export JSON',
    set_import: 'Import JSON',
    set_display_name: 'Name in Ledger',
    tt_week_a: 'Week A',
    tt_week_b: 'Week B',
    tt_import: 'Import OCR/PDF',
    tt_periods: 'Edit periods',
    tt_clear: 'Clear slot',
    tt_room: 'Room',
    tt_teacher: 'Teacher',
    tt_week_scope: 'Rotation',
    tt_both: 'Every week',
    tt_err_rolled_back: 'Import failed and changes were safely rolled back: {msg}',
    tt_err_pdf_engine: 'Offline PDF engine could not be loaded.',
    tt_err_ocr_engine: 'Offline OCR engine could not be loaded.',
    tt_err_image: 'This image file could not be decoded.',
    tt_err_pdf: 'This PDF could not be read or may be password-protected.',
    tt_imp_title: 'Import Timetable (Offline PDF & OCR)',
    tt_imp_drop: 'Drop PDF / Photo / Screenshot, click to browse, or press Ctrl+V',
    tt_imp_paste_toggle: 'Paste text or Excel / Sheets table',
    tt_imp_apply: 'Import timetable',
    tt_imp_sync_periods: 'Sync detected period times',
    tt_imp_replace: 'Replace occupied slots instead of skipping',
    tt_set_week: 'Set current week',
    tt_subj_req: 'Choose a subject first (or tap Clear slot).',
    studio_focus: 'Vigil',
    studio_focus_desc: 'Keeping watch over an hour, stopwatch, log & silent cadence',
    studio_records: 'Standing',
    studio_records_desc: 'Institutional standing breakdown, SHSID GPA (Art=1) & veilable ledger',
    studio_math: 'Principia',
    studio_math_desc: '6-col scientific evaluator, equation solver, grapher & units',
    studio_recall: 'Remembrance',
    studio_recall_desc: 'FSRS spaced recall against forgetting, vocabulary & mistake scars',
    studio_writing: 'Fable & Prose',
    studio_writing_desc: 'Manuscript outline, CJK + word count & MLA/APA citations',
    studio_utils_desc: 'Countdown horizons, attendance, reading, formulas, elements & subjects'
  },
  zh: {
    set_appearance: '外观与语言',
    set_accent: '强调色',
    set_pixel: '像素配色',
    set_density: '界面密度',
    set_seasonal: '冬至像素装饰',
    set_snow: '像素飘雪',
    set_valley: '寂谷',
    set_sfx: '像素音效',
    set_about: '关于',
    set_replay_guide: '任过往归于遗忘',
    set_lang: '语言',
    set_academic: '学习与成绩偏好',
    set_daily_cap: '晚间精力上限 (分钟)',
    set_def_est: '默认任务耗时 (分钟)',
    set_cutoff: '学期统计起始日',
    set_method: '均分方式',
    set_subjects: '管理科目',
    set_pair_code: '配对码 / Relay 房间码',
    set_pair_ph: '输入 8 位以上同步码…',
    set_gen_code: '生成同步码',
    set_copy_link: '复制配对链接',
    set_link_copied: '已复制配对链接',
    set_code_short: '同步码至少需要 8 位字符。',
    set_sync_devices: '{n} 台设备',
    set_import_mode: '请选择如何将此 JSON 档案织入记忆：',
    set_import_merge: '织入现有记忆',
    set_import_replace: '覆盖并遗忘旧录',
    set_reset_data: '任本机所有记录归于遗忘',
    set_reset_confirm: '创建本地恢复点并任此设备上的全部记录归于遗忘？已配对的同步房间不受影响。',
    set_sync_now: '立即同步',
    set_unpair: '断开配对',
    set_export: '导出 JSON',
    set_import: '导入 JSON',
    set_display_name: '账册署名',
    tt_week_a: '单周 (A)',
    tt_week_b: '双周 (B)',
    tt_import: '识别导入课表',
    tt_periods: '编辑作息节次',
    tt_clear: '清空该节',
    tt_room: '教室',
    tt_teacher: '教师',
    tt_week_scope: '单双周',
    tt_both: '每周',
    tt_err_rolled_back: '导入失败，已安全回滚全部更改：{msg}',
    tt_err_pdf_engine: '离线 PDF 引擎未能加载。',
    tt_err_ocr_engine: '离线文字识别引擎未能加载。',
    tt_err_image: '无法解码此图片文件。',
    tt_err_pdf: '无法读取此 PDF（可能已损坏或受密码保护）。',
    tt_imp_title: '离线课表识别与导入',
    tt_imp_drop: '拖放 PDF / 照片 / 截图、点击选择文件，或按 Ctrl/⌘+V 粘贴图片',
    tt_imp_paste_toggle: '粘贴文本或 Excel / 表格内容',
    tt_imp_apply: '确认导入课表',
    tt_imp_sync_periods: '同步识别到的节次作息时间',
    tt_imp_replace: '覆盖已有冲突课程（默认跳过）',
    tt_set_week: '设为本周',
    tt_subj_req: '请先选择科目（或点击清除时段）。',
    studio_focus: '守夜',
    studio_focus_desc: '守望一小时、秒表、时辰录与静默节律',
    studio_records: '位阶与衡度',
    studio_records_desc: '成绩位阶、SHSID GPA (Art=1 与自定义学分) 及可缄默成绩单',
    studio_math: '公理与推演',
    studio_math_desc: '6 列科学计算器、方程求解、函数绘图与换算',
    studio_recall: '回响 · 抗遗忘',
    studio_recall_desc: 'FSRS 间隔回响、词汇本与错题伤痕',
    studio_writing: '寓言与篇章',
    studio_writing_desc: '手稿大纲、中英字数统计与引用体例',
    studio_utils_desc: '远期倒计时、考勤、阅读录、公式表、元素周期表与科目'
  }
};

/**
 * Translate a lazy-chunk Study / Settings / Timetable key, falling back cleanly to core `t()`.
 * @param {string} key
 * @param {Record<string, string|number>} [vars]
 * @returns {string}
 */
export function st(key, vars) {
  const table = isZh() ? STUDY_DICT.zh : STUDY_DICT.en;
  if (Object.prototype.hasOwnProperty.call(table, key)) {
    let str = table[key];
    if (vars) {
      for (const k of Object.keys(vars)) {
        str = str.split(`{${k}}`).join(String(vars[k]));
      }
    }
    return str;
  }
  return t(key, vars);
}
