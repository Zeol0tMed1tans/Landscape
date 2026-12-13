/**
 * @fileoverview Capability-Safe 4-Tier Notes `@` Kernel Types (`src/at-kernel/types.ts`).
 */

export type AtTier = 1 | 2 | 3 | 4;

export type AtCategory = 'TOOLS' | 'LINKS' | 'ACTIONS' | 'WORKFLOWS';

export interface AtCandidate {
  readonly id: string;
  readonly tier: AtTier;
  readonly category: AtCategory;
  readonly kind: string;
  readonly title: string;
  readonly badge: string;
  readonly meta: string;
  readonly insertText: string;
  readonly aliases?: readonly string[];
  readonly testId?: string;
}

export interface AtGhostPrediction {
  readonly kind: 'inline' | 'action' | 'workflow';
  readonly tier: AtTier;
  readonly cmd: string;
  readonly arg: string;
  readonly lineKey: string;
  readonly lineStart: number;
  readonly cmdStart: number;
  readonly ghostText: string;
  readonly pillLabel: string;
  readonly previewSummary: string;
  readonly hasEquals?: boolean;
  readonly pure: true;
}

export interface AtCommitResult {
  readonly ok: boolean;
  readonly replacement: string;
  readonly replaceStart: number;
  readonly replaceEnd: number;
  readonly toastMsg: string;
  readonly undo?: () => void;
  readonly createdIds?: readonly string[];
}

export type AtChipKind =
  | 'HW'
  | 'Task'
  | 'Note'
  | 'Subject'
  | 'Exam'
  | 'Book'
  | 'Reading'
  | 'Mistake'
  | 'Card'
  | 'Alarm'
  | 'Focus'
  | 'Illuminate';

export interface AtChipToken {
  readonly raw: string;
  readonly kind: AtChipKind;
  readonly title: string;
  readonly id: string;
}

export interface AtRuntimeContext {
  readonly storeRef?: Record<string, any> | null;
  readonly syncRef?: Record<string, any> | null;
  readonly u?: Record<string, any> | null;
  readonly isZh?: () => boolean;
  readonly noteId?: string;
  readonly subjectId?: string;
  readonly getNoteBody?: () => string;
  readonly getNoteTitle?: () => string;
  readonly setNoteBody?: (next: string, caretPos?: number) => void;
  readonly todayKey?: string;
  readonly nowDate?: Date;
}
