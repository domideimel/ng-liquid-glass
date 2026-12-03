`lg-date-range-picker` takes a start and an end date: two labelled fields in your locale's format, plus a button that opens a range calendar. In the calendar, the first pick sets the start and the second the end, in either order; the calendar then closes and focus returns to the button. Every day of the range is selected, so screen readers announce it as you move through it.

{{ NgDocActions.demo("DateRangePickerDemo") }}

The value is a pair of ISO dates, start first (`['2033-11-20', '2033-11-24']`), or `null` while a field is empty. Text that isn't a date, and an end date before the start date, are marked invalid and explained (the fields aren't swapped, so nothing moves while the user edits them), as in the [date picker](components/date-picker), which this shares its format, keyboard and options with (`minDate`, `maxDate`, `dateFilter`, `firstDayOfWeek`). Inside `lg-form-field` the label names the pair; outside one, give it a `label`. The field names come from `LG_I18N` (`startDate`, `endDate`, `chooseDates`).

## Inline range calendar

`lg-range-calendar` is the grid on its own; a third pick starts a new range.

{{ NgDocActions.demo("RangeCalendarDemo") }}
