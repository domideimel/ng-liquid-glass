The form controls support **Signal Forms** (`@angular/forms/signals`), Angular's current forms API. Reactive and template-driven forms are not supported.

- **Native controls** (`lgInput`, `lgCheckbox`, `lgRadio`, `lgSwitch`, `lgSlider`) are plain HTML elements, so `[formField]` binds them directly. Import `LgSignalField` from `@domideimel/ng-liquid-glass/forms/signals` next to `FormField`: it passes the field state to the control, which then shows it (see below).
- **The custom controls** (`lg-combobox`, `lg-select`, `lg-tag-input`, `lg-number-field`, `lg-file-input`) implement `FormValueControl` and don't need `LgSignalField`.
- **`lg-form-field`** marks the control `aria-invalid` once it is touched and invalid, shows the validators' `message`s, adds the label's `*` for required fields, and links label, hint and errors.

```typescript
import { FormField } from '@angular/forms/signals';
import { LgFormField, LgInput, LgLabel } from '@domideimel/ng-liquid-glass/forms';
import { LgSignalField } from '@domideimel/ng-liquid-glass/forms/signals';

@Component({
  imports: [FormField, LgSignalField, LgFormField, LgInput, LgLabel],
  // …
})
```

`@domideimel/ng-liquid-glass/forms` doesn't import `@angular/forms`, so a search field or a quick-add input doesn't load it on pages without a form; only `forms/signals` does. Without `LgSignalField`, `[formField]` still binds the value, but errors and the required `*` don't show. Another forms library can do the same as `LgSignalField` by providing `LG_CONTROL_STATE` on the control.

Signal Forms owns attributes such as `required`, `min`, `max` and `name`. Declare them in the schema rather than in the template.

{{ NgDocActions.demo("SignUpFormDemo", { expanded: false }) }}

## Errors that don't come from validators

A parse error ("Line 3, column 7: unexpected comma") or a failed lookup isn't a validator result. Pass it to `lg-form-field`'s `error` input: the message shows at once, in place of the validator messages, and the control gets `aria-invalid` and is described by it. Set it to `null` or `''` to clear it.

{{ NgDocActions.demo("CustomErrorDemo") }}
