`lg-listbox` shows a list of options that stays visible (WAI-ARIA listbox), for one or several selections: filter panels, transfer lists, settings. To pick one option in a closed popup, use the [select](components/select) or the native `<select lgInput>`; for a handful of options, radio buttons or checkboxes are simpler still.

The listbox itself takes focus; the focused option has an outline, and the selected ones a check mark. Inside `lg-form-field`, the label names it and Signal Forms bind with `[formField]`. Outside one, name it with `label`. With a single selection, the selection follows focus.

{{ NgDocActions.demo("ListboxDemo") }}

## Multiple selection

Add `multiple`; `value` is then an array of the selected options, in the order of `options`. `groupBy` puts consecutive options under a heading, and options for which `disableWith` returns `true` can be focused but not selected.

{{ NgDocActions.demo("ListboxMultipleDemo") }}

## Keyboard

| Key                        | Action                                                             |
| -------------------------- | ------------------------------------------------------------------ |
| ↓ / ↑, Home / End          | Move through the options (single selection: also select)           |
| Typing                     | Jump to the next option starting with the text                     |
| Space                      | Select (single) or toggle the focused option (multiple)            |
| Shift + ↓ / ↑              | Move and toggle the next option (multiple)                         |
| Shift + Space, Shift+click | Select from the last selected option to the focused one (multiple) |
| Ctrl/⌘ + A                 | Select all options, or none if all are selected (multiple)         |
| Ctrl/⌘ + Shift + Home/End  | Select from the focused option to the first or last one (multiple) |
