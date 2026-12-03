`table[lgDataGrid]` makes a native table interactive (WAI-ARIA grid): it is one Tab stop, and the arrow keys move between its cells. Use it when users work in the table, selecting rows or using controls in cells; a table people only read stays a plain [table](components/table), where the Tab key reaches every link and button directly.

{{ NgDocActions.demo("DataGridDemo") }}

Add it next to `lgTable` (and `lgSortHeader`, which keeps working: Enter moves into the sort button, Enter again sorts). Controls in cells, like the buttons above or form fields for editing, are left out of the Tab order; Enter or F2 moves into the focused cell's control, and Escape or F2 returns to the cell, so arrow keys and typing work inside the control meanwhile.

## Row selection

Set `rowSelection` to `single` or `multiple`, mark the rows with `tr[lgDataGridRow][value]` and bind `[(selection)]` (the selected rows' values). Selected rows have `aria-selected` and a tinted background. Space or a click selects; with `multiple`, Shift+Space selects from the last selected row and Ctrl/⌘+A selects all or none.

## Keyboard

| Key                       | Action                                               |
| ------------------------- | ---------------------------------------------------- |
| ← / → / ↑ / ↓             | Move to the next cell (← / → mirrored right to left) |
| Home / End                | First or last cell of the row                        |
| Ctrl/⌘ + Home / End       | First or last cell of the grid                       |
| Page Up / Page Down       | Five rows up or down                                 |
| Enter, F2                 | Move into the cell's control                         |
| Escape, F2 (in a control) | Back to the cell                                     |
| Space                     | Select the row (with `rowSelection`)                 |
| Shift + Space             | Select from the last selected row (`multiple`)       |
| Ctrl/⌘ + A                | Select all rows, or none (`multiple`)                |

Not included (yet): virtual scrolling, resizing or reordering columns, tree grids and selecting ranges of cells.
