`lg-date-picker` is a date field (WAI-ARIA date picker dialog). Type the date in your locale's format, shown as the placeholder and below the field (e.g. `mm/dd/yyyy` in US English, `TT.MM.JJJJ` with the German texts), or pick it in the calendar that the button opens. The calendar opens on the selected date, Enter or a click picks a day and closes it, and Escape closes it without a change; focus goes back to the button either way.

{{ NgDocActions.demo("DatePickerDemo") }}

The value is an ISO date string such as `2033-11-22`, or `null`: no time of day and no time zone, so a date never shifts by one for users in another time zone, and it compares as a plain string. Typed text is read when the user leaves the field; text that isn't a real date (`31.02.2033`) is marked invalid and explained, and the value stays as it was. Two-digit years mean 20xx.

`minDate` and `maxDate` limit the calendar, and `dateFilter` rules out further days (return `false` for them); those days can still be focused, so the grid stays navigable, but not picked. They aren't called `min` and `max` because Signal Forms reserves those names; validate typed dates with your form schema. The locale (`LOCALE_ID`) names the months and days and sets the first day of the week, unless you pass `firstDayOfWeek` (0 = Sunday, 1 = Monday). The built-in texts come from `LG_I18N` (`chooseDate`, `previousMonth`, the placeholders …); `LG_I18N_DE`, `_FR` and `_ES` include them.

## Inline calendar

`lg-calendar` (from `@domideimel/ng-liquid-glass/calendar`, which the date picker builds on) is the grid on its own, for a date that is always visible, e.g. delivery days (weekdays only here):

{{ NgDocActions.demo("CalendarDemo") }}

## Keyboard

In the calendar:

| Key                    | Action                                      |
| ---------------------- | ------------------------------------------- |
| ← / →                  | Previous or next day                        |
| ↑ / ↓                  | Same day of the previous or next week       |
| Home / End             | First or last day of the week               |
| Page Up / Page Down    | Same day of the previous or next month      |
| Shift + Page Up / Down | Same day of the previous or next year       |
| Enter, Space           | Pick the focused day                        |
| Escape                 | Close the calendar (date picker)            |
| Tab                    | Move between the month buttons and the grid |
