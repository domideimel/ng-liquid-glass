import { InjectionToken } from '@angular/core';

/**
 * The validation state of a forms library's field, bound to a native control (`lgInput`, `lgCheckbox`, …).
 * Provided on the control's element, e.g. by `LgSignalField` from `@domideimel/ng-liquid-glass/forms/signals`,
 * so the `forms` entry point itself doesn't depend on `@angular/forms`.
 */
export interface LgControlState {
  readonly invalid: () => boolean;
  readonly touched: () => boolean;
  readonly required: () => boolean;
  /** The messages of the current validation errors. */
  readonly errorMessages: () => readonly string[];
}

export const LG_CONTROL_STATE = new InjectionToken<LgControlState>('LG_CONTROL_STATE');
