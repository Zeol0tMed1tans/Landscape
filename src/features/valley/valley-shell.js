/**
 * @fileoverview Core lazy bridge for the top-level Study Valley view.
 */
import { renderStudySlot } from '../../core/loader.js';

export function renderValleyShellView(ctx) {
  return renderStudySlot((s) => s.renderValley?.(ctx), ctx, 'Study Valley');
}
