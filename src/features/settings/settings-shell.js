/**
 * @fileoverview Core lazy bridge for Settings View & Subjects Manager.
 */
import { renderStudySlot, withStudy } from '../../core/loader.js';

export function renderSettingsShellView(onGlobalRefresh, ctx = {}) {
  return renderStudySlot((s) => s.renderSettings?.(onGlobalRefresh, ctx), ctx, 'Settings');
}

export function openSubjectsManagerLazy(onDone) {
  withStudy((s) => s.openSubjectsManager?.(onDone));
}
