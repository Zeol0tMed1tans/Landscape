/**
 * @fileoverview Bilingual EN / ZH dictionary for Vanir.
 */
import { getStore } from './env.js';

export const DICT = {
  en: {
    app_name: 'Bridgewater',
    app_tag: '',
    nav_home: 'Home',
    nav_today: 'Today',
    nav_tasks: 'Tasks',
    nav_timetable: 'Timetable',
    nav_notes: 'Notes',
    nav_study: 'Tools',
    nav_settings: 'Settings',
    nav_customize: 'Customize Sidebar',
    menu: 'Menu',
    close: 'Close',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    undo: 'Undo',
    done: 'Done',
    search: 'Search',
    all: 'All',
    today: 'Today',
    tomorrow: 'Tomorrow',
    overdue: 'Overdue',
    cmd_placeholder: 'Jump to tasks, notes, subjects, or tools…',
    cmd_empty: 'No matching results.',
    cmd_hint: 'Type to search or press Esc to close',

    /* Tasks Workspace */
    quick_ph: 'Quick add: e.g. Phy ws3 tmw 40m !! #exam',
    quick_todo: 'To-Do',
    quick_hw: 'Homework',
    task_empty: 'No open items in this view.',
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

    /* Focus Dock & Studio */
    focus_btn: 'Focus',
    focus_pause: 'Pause',
    focus_resume: 'Resume',
    focus_done: 'Done',
    focus_logged: 'Logged {m}m & completed: {title}',
    breath_inhale: 'Inhale slowly…',
    breath_hold: 'Hold gently…',
    breath_exhale: 'Exhale & begin',
    breath_skip: 'Skip',

    /* Notes */
    notes_to_galaxy: '3D Galaxy',
    notes_to_list: 'Fast List',

    /* Study Hub */
    study_hub_sub: 'Utilities for grades, math, focus, flashcards, and reference.',

    /* Settings */
    set_theme: 'Theme',
    set_glass: 'Glass Effect',
    glass_auto: 'Auto',
    glass_full: 'Full',
    glass_lite: 'Lite',
    glass_solid: 'Solid',
    theme_auto: 'Auto',
    theme_light: 'Light',
    theme_dark: 'Dark',
    theme_midnight: 'Midnight',
    theme_oled: 'OLED Black',
    density_comfortable: 'Comfortable',
    density_compact: 'Compact',
    set_sync: 'Sync & Backup',
    set_pair_confirm_title: 'Connect Sync Room?',
    set_pair_confirm_msg: 'Pair this device with room "{code}" on {host}? Local data will merge with this room.',
    storage_full: 'Browser storage is full. Export a JSON backup to prevent data loss.',
    storage_full_fix: 'Open Settings',
    focus_finished: 'Focus session complete: {title}',
    set_connect: 'Connect',
    toast_saved: 'Saved.',
    toast_deleted: 'Deleted.',
    toast_restored: 'Restored.',
    toast_error: 'Action failed — try again.',
    dev_default_phone: 'Phone',
    dev_default_tablet: 'Tablet',
    dev_default_computer: 'Computer',
    dev_default_device: 'Device',
    alarm_title: 'Alarms',
    alarm_time_label: 'Time',
    home_sub: 'Capture homework, tasks, notes, alarms, or events from one input.',
    home_ph: 'Add anything… (e.g. Phy ws3 tmw 30m, note: Lab notes, alarm 07:30)',
    home_widgets_title: 'Widgets',
    home_customize: 'Customize',
    omni_homework: 'Homework',
    omni_todo: 'Task',
    omni_note: 'Note',
    omni_alarm: 'Alarm',
    omni_event: 'Event',
    omni_next_step: 'Next ->',
    omni_back: '<- Edit text',
    omni_review_title: 'Step 2 · Review Tags',
    omni_ai_local: 'Local Parser',
    omni_save_focus: 'Save & Focus',
    omni_save_open: 'Save & Open',
    omni_step_hint: 'Enter saves now · Shift+Enter or Next reviews tags',
    omni_tags_label: 'Tags',
    omni_disambig_q: 'Do you mean "{phrase}" as duration for your {item}, or {mins}m later ({time})?',
    omni_disambig_dur: '{mins}m duration',
    omni_disambig_later: 'Later ({time})',
    note_popout: 'Pop Out',
    instant_btn_tip: 'Quick Note (Auto-saved)',
    sw_update_ready: 'A new Bridgewater update is ready.',
    sw_reload_now: 'Reload Now'
  },

  zh: {
    app_name: 'Bridgewater',
    app_tag: '',
    nav_home: '首页',
    nav_today: '今日',
    nav_tasks: '任务',
    nav_timetable: '课表',
    nav_notes: '笔记',
    nav_study: '工具',
    nav_settings: '设置',
    nav_customize: '自定义侧边栏',
    menu: '菜单',
    close: '关闭',
    save: '保存',
    cancel: '取消',
    delete: '删除',
    edit: '编辑',
    add: '添加',
    undo: '撤销',
    done: '完成',
    search: '搜索',
    all: '全部',
    today: '今天',
    tomorrow: '明天',
    overdue: '逾期',
    cmd_placeholder: '跳转任务、笔记、学科或工具…',
    cmd_empty: '没有找到匹配项。',
    cmd_hint: '输入关键词搜索，或按 Esc 关闭',

    quick_ph: '快速添加：例如 物理 卷3 明天 40m !! #考试',
    quick_todo: '待办',
    quick_hw: '作业',
    task_empty: '当前视图无待处理项。',
    task_defer: '明天',
    task_new: '新建任务',
    task_title_req: '请输入标题。',
    title_label: '标题',
    subject_label: '学科',
    unfiled: '通用 / 未分类',
    due_label: '截止日期',
    est_label: '预计耗时（分钟）',
    cat_label: '分类',
    pri_label: '优先级',
    cat_homework: '作业',
    cat_test: '测验 / 考试',
    cat_project: '项目',
    cat_exam: '期中 / 期末',
    pri_ui: '紧急且重要',
    pri_i: '重要',
    pri_u: '紧急',
    pri_high: '高优先级',
    pri_normal: '普通',
    pri_low: '低优先级',

    focus_btn: '专注',
    focus_pause: '暂停',
    focus_resume: '继续',
    focus_done: '完成',
    focus_logged: '已记录 {m} 分钟并完成：{title}',
    breath_inhale: '缓慢吸气…',
    breath_hold: '轻柔屏息…',
    breath_exhale: '呼气并开始',
    breath_skip: '跳过',

    notes_to_galaxy: '3D 星系',
    notes_to_list: '列表',

    study_hub_sub: '常用学习工具合集。',

    set_theme: '主题',
    set_glass: '毛玻璃效果',
    glass_auto: '自动',
    glass_full: '完整',
    glass_lite: '轻量',
    glass_solid: '纯色',
    theme_auto: '跟随系统',
    theme_light: '浅色',
    theme_dark: '深色',
    theme_midnight: '星夜深蓝',
    theme_oled: 'OLED 纯黑',
    density_comfortable: '舒适',
    density_compact: '紧凑',
    set_sync: '同步与备份',
    set_pair_confirm_title: '连接同步房间？',
    set_pair_confirm_msg: '将本设备连接到 {host} 上的房间 “{code}”？本地数据将与房间合并。',
    storage_full: '浏览器存储空间已满，请导出 JSON 备份以防数据丢失。',
    storage_full_fix: '打开设置',
    focus_finished: '专注结束：{title}',
    set_connect: '连接',
    toast_saved: '已保存。',
    toast_deleted: '已删除。',
    toast_restored: '已恢复。',
    toast_error: '操作失败，请重试。',
    dev_default_phone: '手机',
    dev_default_tablet: '平板',
    dev_default_computer: '电脑',
    dev_default_device: '设备',
    alarm_title: '闹钟提醒',
    alarm_time_label: '时间',
    home_sub: '快速记录作业、任务、笔记、闹钟或日程',
    home_ph: '输入任意内容…（如 物理 卷3 明天 30m、笔记: 实验要点、闹钟 07:30）',
    home_widgets_title: '小组件',
    home_customize: '自定义',
    omni_homework: '作业',
    omni_todo: '任务',
    omni_note: '笔记',
    omni_alarm: '闹钟',
    omni_event: '日程',
    omni_next_step: '下一步 ->',
    omni_back: '<- 编辑原文',
    omni_review_title: '第二步 · 检查标签',
    omni_ai_local: '本地解析',
    omni_save_focus: '保存并专注',
    omni_save_open: '保存并打开',
    omni_step_hint: 'Enter 直接保存 · Shift+Enter 或“下一步”检查标签',
    omni_tags_label: '标签',
    omni_disambig_q: '“{phrase}”是指{item}的耗时，还是 {mins} 分钟后（{time}）？',
    omni_disambig_dur: '耗时 {mins} 分钟',
    omni_disambig_later: '{time} 提醒',
    note_popout: '新窗口打开',
    instant_btn_tip: '随手记（自动保存）',
    sw_update_ready: 'Bridgewater 有新版本可用。',
    sw_reload_now: '立即更新'
  }
};

let currentLang = 'en';

export function getLang() {
  return currentLang;
}

export function isZh() {
  return currentLang === 'zh';
}

export function initLang() {
  try {
    const saved = getStore()?.settings?.()?.lang;
    if (saved === 'zh' || saved === 'en') {
      currentLang = saved;
      return currentLang;
    }
    const nav = String(globalThis.navigator?.language || '').toLowerCase();
    currentLang = nav.startsWith('zh') ? 'zh' : 'en';
  } catch {
    currentLang = 'en';
  }
  return currentLang;
}

export function setLang(lang, persist = true) {
  currentLang = lang === 'zh' ? 'zh' : 'en';
  if (globalThis.document?.documentElement) {
    globalThis.document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
  }
  if (persist) {
    try {
      const store = getStore();
      if (store?.settings?.()?.lang !== currentLang) store?.setSettings?.({ lang: currentLang });
    } catch (_) {}
  }
  return currentLang;
}

export function t(key, vars = null) {
  const dict = DICT[currentLang] || DICT.en;
  let str = dict[key] !== undefined ? dict[key] : (DICT.en[key] !== undefined ? DICT.en[key] : key);
  if (vars && typeof vars === 'object') {
    Object.keys(vars).forEach((k) => {
      str = str.replaceAll(`{${k}}`, String(vars[k]));
    });
  }
  return str;
}

export function installLegacyI18nBridge() {
  globalThis.I18N = { t, getLang, setLang, isZh };
  globalThis.T = t;
}
