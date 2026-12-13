/**
 * @fileoverview Consolidated Study Hub & Studio Router (lazy-loaded in dist/study.js).
 */
import { clear, el } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { t } from '../../core/i18n.js';
import { st } from './study-i18n.js';
import { renderFocusStudio } from './focus-studio.js';
import { renderRecordsStudio } from './records-studio.js';
import { renderMathLabStudio } from './math-studio.js';
import { renderRecallStudio } from './recall-studio.js';
import { renderWritingStudio } from './writing-studio.js';
import { renderUtilitiesStudio } from './utilities-studio.js';
import { renderAtelierTopSection } from './atelier-builder.js';

const STUDIOS = [
  { id: 'records', icon: 'chart', titleKey: 'studio_records', descKey: 'studio_records_desc' },
  { id: 'focus', icon: 'clock', titleKey: 'studio_focus', descKey: 'studio_focus_desc' },
  { id: 'math', icon: 'calc', titleKey: 'studio_math', descKey: 'studio_math_desc' },
  { id: 'recall', icon: 'cards', titleKey: 'studio_recall', descKey: 'studio_recall_desc' },
  { id: 'writing', icon: 'pen', titleKey: 'studio_writing', descKey: 'studio_writing_desc' },
  { id: 'utilities', icon: 'grid', titleKey: 'studio_utils', descKey: 'studio_utils_desc' }
];

/**
 * Render either the Builder Atelier Hub (Active Arrangement -> Opus Shelf -> Six Chambers)
 * or a selected Studio chamber view.
 * @param {{ sub?: string, scope: any, navigate: (view: string, sub?: string) => void }} ctx
 */
export function renderStudyFeature(ctx) {
  const parts = String(ctx.sub || '').split(':');
  const studioId = parts[0];
  const utilSub = parts[1] || '';

  if (studioId) {
    const backBar = el('div', 'row row--between',
      el('button', {
        type: 'button',
        className: 'btn btn--sm btn--ghost',
        text: st('back_to_study'),
        onClick: () => ctx.navigate('study', '')
      })
    );

    let panel;
    if (studioId === 'focus') panel = renderFocusStudio(ctx);
    else if (studioId === 'records') panel = renderRecordsStudio();
    else if (studioId === 'math') panel = renderMathLabStudio();
    else if (studioId === 'recall') panel = renderRecallStudio(ctx);
    else if (studioId === 'writing') panel = renderWritingStudio();
    else if (studioId === 'utilities') panel = renderUtilitiesStudio(utilSub);
    else return renderStudyFeature({ ...ctx, sub: '' });

    return el('div', 'stack', backBar, panel);
  }

  const root = el('div', 'stack');
  const drawHub = () => {
    clear(root);
    root.appendChild(renderAtelierTopSection(ctx, drawHub));
    root.appendChild(el('p', { className: 'cmdk__meta', text: t('study_hub_sub') }));
    root.appendChild(el('div', 'studio-grid', ...STUDIOS.map((sd) => el('button', {
      type: 'button',
      className: 'studio-card',
      'data-studio': sd.id,
      onClick: () => ctx.navigate('study', sd.id)
    },
    el('div', 'row', icon(sd.icon, 20), el('strong', { text: st(sd.titleKey) })),
    el('span', { className: 'cmdk__meta', text: st(sd.descKey) })))));
  };
  drawHub();
  return root;
}
