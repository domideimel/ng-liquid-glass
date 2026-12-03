/**
 * Calendar dates as ISO strings (`YYYY-MM-DD`): no time of day and no time zone, so a date never shifts by
 * one when the user's offset changes. ISO strings also compare correctly as plain strings.
 */
export type LgIsoDate = string;

interface Parts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

function utc({ year, month, day }: Parts): Date {
  // Date.UTC treats years 0–99 as 1900–1999. The Gregorian calendar repeats every 400 years, so compute
  // 400 years later and shift back: leap years and any overflow of month or day stay right.
  const date = new Date(Date.UTC(year + 400, month - 1, day));
  date.setUTCFullYear(date.getUTCFullYear() - 400);
  return date;
}

function fromUtc(date: Date): LgIsoDate {
  return `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

/** The parts of a valid ISO date, or `null`. */
export function lgParseIso(value: string | null | undefined): Parts | null {
  const match = value ? ISO.exec(value) : null;
  if (!match) return null;
  const parts = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  return fromUtc(utc(parts)) === value ? parts : null;
}

export function lgToIso(year: number, month: number, day: number): LgIsoDate {
  return fromUtc(utc({ year, month, day }));
}

export function lgAddDays(date: LgIsoDate, days: number): LgIsoDate {
  const parts = lgParseIso(date);
  if (!parts) return date;
  return lgToIso(parts.year, parts.month, parts.day + days);
}

/** Adds months, keeping the day where it exists (31 January + 1 month = 28 or 29 February). */
export function lgAddMonths(date: LgIsoDate, months: number): LgIsoDate {
  const parts = lgParseIso(date);
  if (!parts) return date;
  const first = utc({ year: parts.year, month: parts.month + months, day: 1 });
  const year = first.getUTCFullYear();
  const month = first.getUTCMonth() + 1;
  return lgToIso(year, month, Math.min(parts.day, lgDaysInMonth(year, month)));
}

export function lgDaysInMonth(year: number, month: number): number {
  return utc({ year, month: month + 1, day: 0 }).getUTCDate();
}

/** 0 = Sunday … 6 = Saturday. */
export function lgWeekday(date: LgIsoDate): number {
  const parts = lgParseIso(date);
  return parts ? utc(parts).getUTCDay() : 0;
}

/** Today in the user's time zone. */
export function lgToday(): LgIsoDate {
  const now = new Date();
  return lgToIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** The first day of the week for a locale (0 = Sunday, 1 = Monday), where the browser knows it. */
export function lgFirstDayOfWeek(locale: string): number {
  try {
    const info = (new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number } }).getWeekInfo?.();
    // Intl numbers the days 1 (Monday) … 7 (Sunday).
    if (info) return info.firstDay % 7;
  } catch {
    // Unknown locale: fall through.
  }
  return /^en-(US|CA)|^(ja|ko|zh|he|pt-BR)/.test(locale) ? 0 : 1;
}

/** How a locale writes a numeric date: the order of day, month and year, and the separators. */
export interface LgDateFormat {
  readonly order: readonly ('day' | 'month' | 'year')[];
  /** The text before each part and after the last one, e.g. `['', '.', '.', '']`. */
  readonly separators: readonly string[];
}

export function lgDateFormat(locale: string): LgDateFormat {
  const parts = new Intl.DateTimeFormat(locale, { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC' }).formatToParts(
    new Date(Date.UTC(2033, 10, 22)),
  );
  const order: ('day' | 'month' | 'year')[] = [];
  const separators = [''];
  for (const part of parts) {
    if (part.type === 'day' || part.type === 'month' || part.type === 'year') {
      order.push(part.type);
      separators.push('');
    } else {
      separators[separators.length - 1] = (separators.at(-1) ?? '') + part.value;
    }
  }
  return { order, separators };
}

/** Formats an ISO date the way the locale writes it numerically, e.g. `22.11.2033`. */
export function lgFormatDate(date: LgIsoDate, format: LgDateFormat): string {
  const parts = lgParseIso(date);
  if (!parts) return '';
  const text = { day: String(parts.day).padStart(2, '0'), month: String(parts.month).padStart(2, '0'), year: String(parts.year) };
  return format.order.reduce(
    (result, part, index) => result + text[part] + (format.separators[index + 1] ?? ''),
    format.separators[0] ?? '',
  );
}

/**
 * Reads a date typed in the locale's order, with any separators (`22.11.2033`, `22/11/2033`, `22 11 2033`).
 * Two-digit years mean 2000–2099. Returns `null` for anything that isn't a real date.
 */
export function lgParseDate(text: string, format: LgDateFormat): LgIsoDate | null {
  const numbers = text.match(/\d+/g);
  if (numbers?.length !== 3) return null;
  const values: Record<'day' | 'month' | 'year', number> = { day: 0, month: 0, year: 0 };
  format.order.forEach((part, index) => {
    values[part] = Number(numbers[index]);
  });
  const yearDigits = numbers[format.order.indexOf('year')]?.length ?? 0;
  if (yearDigits === 2) values.year += 2000;
  else if (yearDigits !== 4) return null;
  const iso = `${String(values.year).padStart(4, '0')}-${String(values.month).padStart(2, '0')}-${String(values.day).padStart(2, '0')}`;
  return lgParseIso(iso) ? iso : null;
}
