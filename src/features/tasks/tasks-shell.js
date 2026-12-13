/**
 * @fileoverview Core lazy bridge for the #tasks view.
 */
import { getChunk } from '../../core/chunks.js';
import { renderStudySlot } from '../../core/loader.js';

export function resetTasksViewStateLazy() {
  getChunk('study')?.resetTasksViewState?.();
}

export function renderTasksShellView(ctx) {
  return renderStudySlot((s) => s.renderTasks?.(ctx), ctx, 'Tasks');
}
