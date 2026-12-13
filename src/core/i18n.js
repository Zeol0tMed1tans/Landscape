/**
 * @fileoverview Clean bilingual EN / ZH dictionary for Landscape.
 */
import { getStore } from './env.js';

export const DICT = {
  en: {
    app_name: 'Landscape',
    app_tag: 'Winter Solstice Folio',
    nav_today: 'Decisions',
    nav_tasks: 'Burdens',
    nav_timetable: 'Hours',
    nav_notes: 'Memories',
    nav_study: 'Atelier',
    nav_settings: 'Settings',
    menu: 'Menu',
    close: 'Close',
    save: 'Preserve',
    cancel: 'Leave As Is',
    delete: 'Forget',
    edit: 'Edit',
    add: 'Add',
    undo: 'Undo',
    done: 'Done',
    search: 'Search',
    all: 'All',
    today: 'Today',
    tomorrow: 'Tomorrow',
    overdue: 'Overdue',
    cmd_placeholder: 'Jump to tasks, notes, subjects, or studios…',
    cmd_empty: 'No matching results.',
    cmd_hint: 'Type to search or press Esc to close',

    /* Today Command Center */
    now_eyebrow: 'Right now',
    up_next_eyebrow: 'Up next',
    after_school_title: 'Classes done for today',
    after_school_sub: 'Pick a manageable evening block and take breaks cleanly.',
    no_classes_today: 'No classes scheduled today',
    ends_in: 'Ends in {m}m · {room}',
    starts_in: 'Starts in {m}m · {room}',
    budget_title: 'Weight of Tonight',
    budget_title_today: 'Weight of Today',
    budget_calm: 'Light weight. Keep your stillness.',
    budget_steady: 'Measured weight. Hold to three decisions.',
    budget_steady_today: 'Measured weight. Hold to three decisions.',
    budget_heavy: 'Heavy weight. Defer or let one burden be forgotten.',
    budget_clear: 'Nothing weighs on tonight.',
    budget_clear_today: 'Nothing weighs on today.',
    budget_custom: 'Custom',
    budget_custom_ph: 'e.g. 6h',
    budget_custom_err: 'Enter 15m–12h (e.g. 6h, 1.5h, 45m).',
    forgive_title: '{n} Unresolved Burdens Remain',
    forgive_sub: 'Make a decision: carry into tonight, defer to tomorrow, or let them be forgotten.',
    forgive_sub_today: 'Make a decision: carry into today, defer to tomorrow, or let them be forgotten.',
    forgive_tonight: 'Carry Into Tonight',
    forgive_today: 'Carry Into Today',
    forgive_tomorrow: 'Defer to Tomorrow',
    forgive_moved: 'Redecided {n} item(s).',
    top3_title: 'Three Decisions',
    top3_title_today: 'Three Decisions',
    see_all_tasks: 'See all ({n})',
    month_toggle: 'Month view',
    hide_month: 'Hide month',
    add_event: '+ Event',
    digest_title: 'Preserved Hours',
    digest_val: '{mins}m preserved · {done} resolved',

    /* Tasks Workspace */
    quick_ph: 'Quick capture: e.g. Phy ws3 tmw 40m !! #exam',
    qc_show_hint: 'Show Hint',
    qc_hide_hint: 'Hide Hint',
    qc_try_example: 'Try Example',
    quick_todo: 'To-Do',
    quick_hw: 'Homework',
    task_open: 'Open',
    task_soon: 'Due Soon',
    task_exams: 'Exams & Tests',
    task_done: 'Completed',
    task_all_subj: 'All subjects',
    task_tab_list: 'List',
    task_tab_forecast: 'Forecast',
    task_tab_matrix: 'Matrix',
    task_empty: 'Nothing remains here. Silence holds.',
    task_defer: 'Tomorrow',
    task_new: 'New task',
    task_title_req: 'Please enter a title.',
    title_label: 'Title',
    subject_label: 'Subject',
    unfiled: 'General / No subject',
    due_label: 'Due date',
    est_label: 'Estimate (min)',
    cat_label: 'Category',
    pri_label: 'Priority',
    cat_homework: 'Homework',
    cat_test: 'Quiz / Test',
    cat_project: 'Project',
    cat_exam: 'Midterm / Final',
    pri_ui: 'Urgent + Imp',
    pri_i: 'Important',
    pri_u: 'Urgent',
    pri_high: 'High priority',
    pri_normal: 'Normal',
    pri_low: 'Low priority',
    forecast_due: 'Due date',
    forecast_spread: 'Spread pacing',
    forecast_busiest: 'Busiest day',
    matrix_q1: 'Q1 · Do First',
    matrix_q2: 'Q2 · Schedule',
    matrix_q3: 'Q3 · Quick / Delegate',
    matrix_q4: 'Q4 · Later / Light',

    /* Focus Dock & Studio */
    focus_btn: 'Focus',
    focus_pause: 'Pause',
    focus_resume: 'Resume',
    focus_done: '✓ Done',
    focus_logged: 'Logged {m}m & completed: {title}',
    breath_title: 'Take one calm breath before starting',
    breath_inhale: 'Inhale slowly…',
    breath_hold: 'Hold gently…',
    breath_exhale: 'Exhale & begin',
    breath_skip: 'Skip → Start now',

    /* Timetable */

    /* Notes */
    notes_fast_list: 'Memories · Fast List',
    notes_to_galaxy: 'The Hollow',
    notes_to_list: 'Fast List',
    notes_new: '+ New memory',
    notes_search_ph: 'Search preserved titles, text or tags…',
    notes_starred: 'Starred',
    notes_empty: 'Nothing preserved here yet. Tap "+ New memory" to keep a trace.',
    notes_body: 'Memories',

    /* Study Hub & Studios */
    study_hub_sub: 'Quiet instruments arranged into six chambers — Trace to Opus.',
    studio_utils: 'Remnants & Constants',

    /* Settings */
    set_theme: 'Theme',
    theme_auto: 'Auto',
    theme_light: 'Light',
    theme_dark: 'Dark',
    theme_oled: 'OLED Black',
    density_comfortable: 'Comfortable',
    density_compact: 'Compact',
    seasonal_on: 'On',
    seasonal_off: 'Off',
    snow_hide: 'Hide snow',
    snow_show: 'Show snow',
    santa_hint: 'Winter Vigil',
    valley_title: 'The Hollow',
    valley_lush: 'Lush Pines',
    valley_spring: 'Spring Thaw',
    valley_summer: 'Summer Solstice',
    valley_autumn: 'Autumn Ash',
    valley_winter: 'Winter Stillness',
    replay_guide_btn: 'Begin Anew (Forget the Past)',
    set_sync: 'Sync & Backup',
    set_pair_confirm_title: 'Connect Sync Room?',
    set_pair_confirm_msg: 'Pair this device with room "{code}" on {host}? Local data will merge with this room.',
    storage_full: 'Browser storage is full. Export a JSON backup to prevent data loss.',
    storage_full_fix: 'Open Settings',
    focus_finished: 'Focus session complete: {title}',
    set_connect: 'Connect',
    toast_saved: 'Preserved.',
    toast_deleted: 'Left to be forgotten.',
    toast_restored: 'Recalled from memory.',
    toast_error: 'Action failed — try again.',
    dev_default_phone: 'Phone',
    dev_default_tablet: 'Tablet',
    dev_default_computer: 'Computer',
    dev_default_device: 'Device',
    alarm_title: 'Alarms & Study Bell',
    alarm_time_label: 'Time',
    nav_home: 'Threshold',
    nav_valley: 'The Hollow',
    home_sub: 'Inscribe a thought — burden, exam, memory, or bell (Tab to complete)',
    home_ph: 'Inscribe anything… (e.g. Phy ws3 tmw 30m, note: Lab notes, alarm 07:30)',
    omni_homework: 'Homework',
    omni_todo: 'Task',
    omni_note: 'Note',
    omni_alarm: 'Alarm',
    omni_event: 'Event',
    omni_next_step: 'Next ->',
    omni_back: '<- Edit text',
    omni_review_title: 'Step 2 · Weigh & Decide',
    omni_ai_local: 'Local AI',
    omni_save_focus: 'Preserve & Keep Vigil',
    omni_save_open: 'Preserve & Open',
    omni_step_hint: 'Enter preserves now · Shift+Enter or Next inspects tags',
    omni_tags_label: 'Tags',
    omni_disambig_q: 'Do you mean "{phrase}" as duration for your {item}, or {mins}m later ({time})?',
    omni_disambig_dur: '{mins}m duration',
    omni_disambig_later: 'Later ({time})',
    note_popout: 'Pop Out',
    instant_btn_tip: 'Instant Note (Auto-saved)',
    valley_almanac: 'Hollow Chronicle',
    valley_enable_btn: 'Unveil The Hollow',
    valley_disabled_msg: 'The Hollow rests unseen. Unveil it anytime to keep the winter quiet and structures you preserved.',
    valley_clock: 'Clocktower',
    valley_hearth: 'Hearth',
    valley_prosperity: 'Stewardship',
    valley_open_village: 'Enter The Hollow →',
    sw_update_ready: 'A new Landscape update is ready.',
    sw_reload_now: 'Reload Now'
  },

  zh: {
    app_name: 'Landscape',
    app_tag: '冬至静录',
    nav_today: '抉择',
    nav_tasks: '负重',
    nav_timetable: '时序',
    nav_notes: '记忆',
    nav_study: '研习斋',
    nav_settings: '设置',
    menu: '菜单',
    close: '关闭',
    save: '留存',
    cancel: '作罢',
    delete: '遗忘',
    edit: '编辑',
    add: '添加',
    undo: '撤销',
    done: '完成',
    search: '搜索',
    all: '全部',
    today: '今天',
    tomorrow: '明天',
    overdue: '已逾期',
    cmd_placeholder: '快速跳转任务、笔记、科目或研习工具…',
    cmd_empty: '没有匹配结果。',
    cmd_hint: '输入关键词搜索，按 Esc 关闭',

    /* Today Command Center */
    now_eyebrow: '正在进行',
    up_next_eyebrow: '下一节',
    after_school_title: '今日课程已结束',
    after_school_sub: '安排可控的晚间专注时段，保持节奏与休息。',
    no_classes_today: '今日暂无排课',
    ends_in: '距下课 {m} 分钟 · {room}',
    starts_in: '{m} 分钟后上课 · {room}',
    budget_title: '今夜之重',
    budget_title_today: '今日之重',
    budget_calm: '负重尚轻，守住静默。',
    budget_steady: '负重可控，守此三项抉择。',
    budget_steady_today: '负重可控，守此三项抉择。',
    budget_heavy: '负重过沉，延后或遗忘一事。',
    budget_clear: '今夜无事相迫。',
    budget_clear_today: '今日无事相迫。',
    budget_custom: '自定义',
    budget_custom_ph: '如 6h',
    budget_custom_err: '请输入 15m–12h（如 6h、1.5h、45m）。',
    forgive_title: '{n} 项旧日未决之重',
    forgive_sub: '作出抉择：纳入今夜、延至明日，或任其遗忘。',
    forgive_sub_today: '作出抉择：纳入今日、延至明日，或任其遗忘。',
    forgive_tonight: '纳入今夜',
    forgive_today: '纳入今日',
    forgive_tomorrow: '延至明日',
    forgive_moved: '已重决 {n} 项。',
    top3_title: '三项抉择',
    top3_title_today: '三项抉择',
    see_all_tasks: '查看全部 ({n})',
    month_toggle: '月视图',
    hide_month: '收起月视图',
    add_event: '+ 日程',
    digest_title: '已留存时辰',
    digest_val: '已留存 {mins} 分钟 · 了结 {done} 项',

    /* Tasks Workspace */
    quick_ph: '一行快记：例如 物理练习 明天 40分钟 !! #exam',
    qc_show_hint: '显示提示',
    qc_hide_hint: '隐藏提示',
    qc_try_example: '填入示例',
    quick_todo: '待办',
    quick_hw: '作业',
    task_open: '待完成',
    task_soon: '近期截止',
    task_exams: '测验/大考',
    task_done: '已完成',
    task_all_subj: '全部科目',
    task_tab_list: '列表',
    task_tab_forecast: '工作量预测',
    task_tab_matrix: '四象限',
    task_empty: '此处已空，唯有静默。',
    task_defer: '明天再做',
    task_new: '新建任务',
    task_title_req: '请输入任务名称。',
    title_label: '标题',
    subject_label: '科目',
    unfiled: '通用 / 未分类',
    due_label: '截止日期',
    est_label: '预计耗时 (分钟)',
    cat_label: '类别',
    pri_label: '优先级',
    cat_homework: '作业',
    cat_test: '测验',
    cat_project: '项目',
    cat_exam: '期中/期末',
    pri_ui: '重要且紧急',
    pri_i: '重要',
    pri_u: '紧急',
    pri_high: '高优先级',
    pri_normal: '普通',
    pri_low: '低优先级',
    forecast_due: '按截止日',
    forecast_spread: '均匀分摊',
    forecast_busiest: '最忙一天',
    matrix_q1: 'Q1 · 立即完成',
    matrix_q2: 'Q2 · 计划安排',
    matrix_q3: 'Q3 · 快速处理',
    matrix_q4: 'Q4 · 稍后轻任务',

    /* Focus Dock & Studio */
    focus_btn: '专注',
    focus_pause: '暂停',
    focus_resume: '继续',
    focus_done: '✓ 完成',
    focus_logged: '已记录 {m} 分钟并完成：{title}',
    breath_title: '开始前先做一次深呼吸',
    breath_inhale: '缓缓吸气…',
    breath_hold: '轻停片刻…',
    breath_exhale: '慢慢呼气，开始专注',
    breath_skip: '跳过 → 立即开始',

    /* Timetable */

    /* Notes */
    notes_fast_list: '记忆 · 静录列表',
    notes_to_galaxy: '寂谷',
    notes_to_list: '静录列表',
    notes_new: '+ 新建记忆',
    notes_search_ph: '搜索已留存的标题、正文或标签…',
    notes_starred: '星标',
    notes_empty: '此处尚无留存之物。点击“+ 新建记忆”记下一痕。',
    notes_body: '记忆',

    /* Study Hub & Studios */
    study_hub_sub: '静默器物陈列于六室之间 —— 由微痕而成典册。',
    studio_utils: '常数与遗物',

    /* Settings */
    set_theme: '主题模式',
    theme_auto: '跟随系统',
    theme_light: '浅色纸感',
    theme_dark: '深色护眼',
    theme_oled: '纯黑 OLED',
    density_comfortable: '舒适',
    density_compact: '紧凑',
    seasonal_on: '开启',
    seasonal_off: '关闭',
    snow_hide: '关闭飘雪',
    snow_show: '开启飘雪',
    santa_hint: '冬夜守灯',
    valley_title: '寂谷',
    valley_lush: '常青深松',
    valley_spring: '初融春雪',
    valley_summer: '夏至夜灯',
    valley_autumn: '秋尽灰烬',
    valley_winter: '冬至寂雪',
    replay_guide_btn: '重启此门（遗忘旧日）',
    set_sync: '同步与备份',
    set_pair_confirm_title: '加入同步房间？',
    set_pair_confirm_msg: '确定将本机与 {host} 上的房间“{code}”配对吗？本机数据将与该房间合并同步。',
    storage_full: '浏览器存储空间已满，请先导出 JSON 备份以免数据丢失。',
    storage_full_fix: '前往设置',
    focus_finished: '专注时段已完成：{title}',
    set_connect: '连接同步',
    toast_saved: '已留存。',
    toast_deleted: '已付诸遗忘。',
    toast_restored: '已自记忆召回。',
    toast_error: '操作失败，请重试。',
    dev_default_phone: '手机',
    dev_default_tablet: '平板',
    dev_default_computer: '电脑',
    dev_default_device: '设备',
    alarm_title: '学习闹钟与提醒',
    alarm_time_label: '时间',
    nav_home: '静阈',
    nav_valley: '寂谷',
    home_sub: '落笔任何念头 —— 负重、大考、记忆或响铃（Tab 补全）',
    home_ph: '记下任何事…（例：物理练习3 明天 30m / 笔记: 错题总结 / 闹钟 07:30）',
    omni_homework: '作业',
    omni_todo: '待办',
    omni_note: '笔记',
    omni_alarm: '闹钟',
    omni_event: '日程',
    omni_next_step: '下一步 ->',
    omni_back: '<- 返回修改',
    omni_review_title: '第二步 · 权衡与抉择',
    omni_ai_local: '本地AI',
    omni_save_focus: '留存并守夜',
    omni_save_open: '留存并打开',
    omni_step_hint: 'Enter 直接留存 · Shift+Enter 或“下一步”核对标签',
    omni_tags_label: '智能标签',
    omni_disambig_q: '你说的“{phrase}”是指这个{item}的预计耗时，还是 {mins} 分钟后 ({time})？',
    omni_disambig_dur: '预计耗时 {mins}m',
    omni_disambig_later: '{mins} 分钟后 ({time})',
    note_popout: '独立窗口',
    instant_btn_tip: '随手悬浮记（自动保存）',
    valley_almanac: '寂谷纪略',
    valley_enable_btn: '开启寂谷',
    valley_disabled_msg: '寂谷现已隐去。随时可重开此境，守住冬夜与所留存之筑。',
    valley_clock: '钟楼',
    valley_hearth: '壁炉',
    valley_prosperity: '营建',
    valley_open_village: '步入寂谷 →',
    sw_update_ready: 'Landscape 有新版本可用。',
    sw_reload_now: '立即更新'
  }
};

let currentLang = 'en';

export function lang() {
  return currentLang;
}

export function isZh() {
  return currentLang === 'zh';
}

export function setLang(next) {
  currentLang = next === 'zh' ? 'zh' : 'en';
  try {
    if (globalThis.document?.documentElement) {
      globalThis.document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
    }
  } catch (_) {}
}

export function initLang() {
  const s = getStore()?.settings?.();
  if (s?.lang === 'zh' || s?.lang === 'en') {
    setLang(s.lang);
    return;
  }
  const nav = (globalThis.navigator?.language || '').toLowerCase();
  setLang(nav.startsWith('zh') ? 'zh' : 'en');
}

/**
 * Translate a key with optional {token} interpolation.
 * @param {string} key
 * @param {Record<string, string|number>} [vars]
 * @returns {string}
 */
export function t(key, vars) {
  const table = DICT[currentLang] || DICT.en;
  let str = Object.prototype.hasOwnProperty.call(table, key)
    ? table[key]
    : (Object.prototype.hasOwnProperty.call(DICT.en, key) ? DICT.en[key] : key);
  if (vars) {
    for (const k of Object.keys(vars)) {
      str = str.split('{' + k + '}').join(String(vars[k]));
    }
  }
  return str;
}

/** Install compatibility shims for legacy store.js / timetable-import.js */
export function installLegacyI18nBridge() {
  globalThis.T = t;
  globalThis.I18N = {
    t,
    g: (a) => a,
    sep: (a) => a,
    colon: (a) => a,
    getLang: () => currentLang,
    setLang,
    skin: () => false
  };
}
