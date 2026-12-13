/**
 * @fileoverview The Folio of Memory & Decision — Six Constitutional Lenses (`philosophy-charter.js`).
 * Bundled inside `dist/study.js` (+0 B in `core.js`), zero innerHTML, zero Unicode emojis.
 */
import { el } from './dom.js';
import { createPixelIcon } from './pixel-icons.js';
import { isZh } from '../core/i18n.js';

const LENSES = [
  {
    id: 'memory',
    enTitle: 'I · Sovereignty Over Memory & Oblivion',
    zhTitle: '一 · 记忆与遗忘之主权',
    enBody: 'Institutions preserve every stumble against you and decide your hours for you. Dignity returns when you command both halves: Preserve what deserves to endure, and say Let It Be Forgotten to drafts, old failures, traces, or even your own name.',
    zhBody: '制度往往替你记住每一次失误，却替你决定每一小时。真正的尊严在于同时握有两半权柄：郑重留存值得经久之物，亦能对旧稿、过失、痕迹乃至自己的姓名说一声“任其遗忘”。'
  },
  {
    id: 'interiority',
    enTitle: 'II · Unredeemed Honesty & Silence',
    zhTitle: '二 · 无需粉饰的幽暗与缄默',
    enBody: 'Tiredness, resentment, and institutional pressure do not need forced positivity slogans. Landscape offers quiet winter darkness, Silence when scores cut too sharply, and The Unspoken where unshared words can rest or turn to ash.',
    zhBody: '疲惫、怨怼与制度重压从不需要虚伪的安慰口号。Landscape 只留下一片安静的冬夜：当分数刺痛时可令数字缄默；无人诉说的话语，可安放于未言之页，直至化雪消散。'
  },
  {
    id: 'decision',
    enTitle: 'III · Existence as Quiet Decision',
    zhTitle: '三 · 以抉择取代训令',
    enBody: 'Nothing in your ledger is an unquestionable command. Every unresolved burden asks for a free human Decision: carry into tonight, defer to tomorrow, or let it be forgotten without lecture or guilt.',
    zhBody: '账册里没有任何一条是不容置疑的训令。每一项未决之重，都在等待一次清醒的人类抉择：纳入今夜、延至明日，或令其归于遗忘——没有说教，也无负罪。'
  },
  {
    id: 'poiesis',
    enTitle: 'IV · Compounding Craft (Trace → Fragment → Sonnet → Opus)',
    zhTitle: '四 · 聚痕成册（微痕 → 残章 → 十四行 → 典册）',
    enBody: 'Study is not disappearing down an endless conveyor belt. What you choose to Preserve gathers tangibly from Trace to Fragment, Sonnet, and bound Opus — shaping The Hollow you keep against time.',
    zhBody: '治学并非在传送带上消失殆尽。凡你选择留存的笔记、回响与错题印记，皆自微痕而残章、而十四行、而典册，在寂谷之中筑起不被时间抹平的器物。'
  },
  {
    id: 'foresight',
    enTitle: 'V · Predicted Long-Horizon Execution',
    zhTitle: '五 · 远期推演胜于今日恐慌',
    enBody: 'Myopic 24-hour panic strips away judgment. By projecting 7, 14, and 30-day execution horizons, velocity drift, and memory decay across upcoming exams, foresight restores calm structural choice weeks ahead.',
    zhBody: '二十四小时的短视恐慌会剥夺判断力。通过推演七日、十四日与三十日的负荷碰撞、个人速率漂移与遗忘曲线，你在危机未至之前便已重掌先手。'
  },
  {
    id: 'winter',
    enTitle: 'VI · Midwinter Stillness',
    zhTitle: '六 · 冬至静夜',
    enBody: 'Even winter festivity here speaks softly: slow snow burying old footsteps, silver pine, a hooded solstice lantern, and quiet hours where nothing more is owed.',
    zhBody: '此处的冬日节令亦从不喧哗：细雪静静掩埋旧迹，寒松深翠，冬至灯火微明，漫长冬夜里再无他债相逼。'
  }
];

/**
 * Render *The Folio of Memory & Decision* manifesto card.
 */
export function renderPhilosophyCard() {
  const zh = isZh();
  return el('div', {
    className: 'card card--quiet',
    'data-testid': 'philosophy-manifesto-card'
  },
  el('div', 'card__head',
    el('div', 'card__title',
      createPixelIcon('preserve', 10),
      el('span', { text: zh ? '记忆、遗忘与抉择之册 · 六重观照' : 'The Folio of Memory & Decision · Six Lenses' })
    ),
    el('span', { className: 'chip opus-pill', text: zh ? '常驻宪章' : 'CHARTER' })
  ),
  el('div', 'card__body stack',
    ...LENSES.map((lens) => el('div', {
      className: 'kv-row',
      style: { alignItems: 'flex-start', flexDirection: 'column', gap: '4px' }
    },
    el('strong', { text: zh ? lens.zhTitle : lens.enTitle }),
    el('p', {
      className: 'cmdk__meta',
      style: { margin: 0, lineHeight: '1.5', fontFamily: 'var(--font-note, var(--font-sans))' },
      text: zh ? lens.zhBody : lens.enBody
    })))
  ));
}
