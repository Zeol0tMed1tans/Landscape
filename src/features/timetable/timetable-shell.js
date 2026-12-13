/**
 * @fileoverview Core lazy bridge for Timetable View.
 */
import { renderStudySlot } from '../../core/loader.js';

export function renderTimetableShellView(ctx = {}) {
  return renderStudySlot((s) => s.renderTimetable?.(), ctx, 'Timetable');
}
