/**
 * @fileoverview Zero-eval Calculator Expression Evaluator for Notes `@calculator:`.
 * Delegates to the strict TypeScript Symbolic, Rational, Matrix & SI-Unit CAS (`src/cas/index.ts`)
 * while preserving 100% Gate O backward compatibility (`1+1 -> =2`, `1x34 -> =34`).
 */
import { evaluateCasExpression } from '../cas/index.ts';

export function evaluateCalcExpression(raw) {
  const res = evaluateCasExpression(String(raw || ''), { requireOperator: true });
  if (!res || !res.ok) {
    return {
      ok: false,
      value: null,
      formatted: res?.dimensionError ? res.formatted : '',
      dimensionError: res?.dimensionError || '',
      errorCode: res?.errorCode || '',
      kind: res?.kind || 'error'
    };
  }
  return {
    ok: true,
    value: typeof res.numeric === 'number' ? res.numeric : (typeof res.value === 'number' ? res.value : res.formatted),
    formatted: res.formatted,
    exact: res.exact,
    unit: res.unit,
    kind: res.kind
  };
}
