/**
 * @fileoverview Core lazy bridge for the #today view.
 */
import { getChunk } from '../../core/chunks.js';
import { renderStudySlot } from '../../core/loader.js';

export function resetTodayStateLazy() {
  getChunk('study')?.resetTodayState?.();
}

export function renderTodayShellView(ctx) {
  return renderStudySlot((s) => s.renderToday?.(ctx), ctx, 'Today');
}
