import { Directive, inject } from '@angular/core';
import { FORM_FIELD } from '@angular/forms/signals';
import { LG_CONTROL_STATE, type LgControlState } from '@domideimel/ng-liquid-glass/forms';

function signalFieldState(): LgControlState {
  const field = inject(FORM_FIELD, { self: true });
  return {
    invalid: () => field.state().invalid(),
    touched: () => field.state().touched(),
    required: () => field.state().required(),
    errorMessages: () =>
      field
        .errors()
        .map((error) => error.message)
        .filter((message): message is string => !!message),
  };
}

/**
 * Shows the Signal Forms state of a `[formField]` on a native control: `aria-invalid` and the error messages
 * once the field is touched, and the label's `*` for required fields. Import it next to `FormField`; it only
 * matches native controls (`lgInput`, `lgCheckbox`, `lgRadio`, `lgSwitch`, `lgSlider`) that have `[formField]`.
 * The custom controls (combobox, select, tag input, …) don't need it.
 *
 * It lives in its own entry point so apps and pages without Signal Forms don't load `@angular/forms`.
 *
 * @example
 * imports: [FormField, LgSignalField, LgFormField, LgLabel, LgInput]
 *
 * <lg-form-field>
 *   <label lgLabel>Email</label>
 *   <input lgInput type="email" [formField]="form.email" />
 * </lg-form-field>
 */
@Directive({
  selector:
    'input[lgInput][formField], textarea[lgInput][formField], select[lgInput][formField], input[lgCheckbox][formField], input[lgRadio][formField], input[lgSwitch][formField], input[lgSlider][formField]',
  providers: [{ provide: LG_CONTROL_STATE, useFactory: signalFieldState }],
})
export class LgSignalField {}
