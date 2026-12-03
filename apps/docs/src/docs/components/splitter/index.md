`lg-splitter` puts two panes next to each other, or one above the other, with a separator users can move (WAI-ARIA window splitter). Put the content in elements with the `lgSplitterStart` and `lgSplitterEnd` attributes, and name the start pane with `label`: the separator announces it, its position in percent, and controls it.

{{ NgDocActions.demo("SplitterDemo") }}

`position` is the start pane's share in percent, kept between `min` and `max`. The separator is a 1 px line with a 44 × 44 px pointer target and the focus ring when focused. The layout is a CSS grid, so it renders on the server too and needs no measuring.

## Stacked, and keeping the size

With `orientation="vertical"`, the panes are stacked and the up and down arrow keys move the separator. Bind `[(position)]` to store the size, here in `localStorage`:

{{ NgDocActions.demo("SplitterPersistedDemo") }}

## Keyboard

| Key                        | Action                                                             |
| -------------------------- | ------------------------------------------------------------------ |
| ← / → (↑ / ↓ when stacked) | Move the separator by `step` (default 5 %); mirrored right to left |
| Home / End                 | Move it to `min` or `max`                                          |
| Enter                      | Collapse the start pane to `min`; Enter again restores it          |
