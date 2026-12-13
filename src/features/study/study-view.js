/**
 * @fileoverview Core lazy bridge for Study Hub & Studios.
 */
import { renderStudySlot } from '../../core/loader.js';

export function renderStudyShellView(ctx) {
  return renderStudySlot((s) => s.renderStudy?.(ctx), ctx, 'Study Studios');
}
