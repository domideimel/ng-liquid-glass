import {
  lgAddDays,
  lgAddMonths,
  lgDateFormat,
  lgDaysInMonth,
  lgFirstDayOfWeek,
  lgFormatDate,
  lgParseDate,
  lgParseIso,
  lgToday,
  lgToIso,
  lgWeekday,
} from './dates';

describe('date helpers', () => {
  it('parses only real ISO dates', () => {
    expect(lgParseIso('2033-11-22')).toEqual({ year: 2033, month: 11, day: 22 });
    expect(lgParseIso('2032-02-29')).not.toBeNull();
    expect(lgParseIso('2033-02-29')).toBeNull();
    expect(lgParseIso('2033-13-01')).toBeNull();
    expect(lgParseIso('22.11.2033')).toBeNull();
    expect(lgParseIso(null)).toBeNull();
    expect(lgParseIso('0099-05-01')).toEqual({ year: 99, month: 5, day: 1 });
  });

  it('adds days and months across boundaries', () => {
    expect(lgAddDays('2033-12-31', 1)).toBe('2034-01-01');
    expect(lgAddDays('2033-03-01', -1)).toBe('2033-02-28');
    expect(lgAddMonths('2033-01-31', 1)).toBe('2033-02-28');
    expect(lgAddMonths('2032-01-31', 1)).toBe('2032-02-29');
    expect(lgAddMonths('2033-11-22', -12)).toBe('2032-11-22');
    expect(lgAddDays('nonsense', 1)).toBe('nonsense');
    expect(lgAddMonths('nonsense', 1)).toBe('nonsense');
    expect(lgToIso(2033, 13, 1)).toBe('2034-01-01');
  });

  it('knows month lengths, weekdays and today', () => {
    expect(lgDaysInMonth(2033, 2)).toBe(28);
    expect(lgDaysInMonth(2032, 2)).toBe(29);
    expect(lgDaysInMonth(2033, 12)).toBe(31);
    expect(lgWeekday('2033-11-20')).toBe(0);
    expect(lgWeekday('nonsense')).toBe(0);
    expect(lgParseIso(lgToday())).not.toBeNull();
  });

  it('finds the first day of the week for a locale', () => {
    expect(lgFirstDayOfWeek('de-DE')).toBe(1);
    expect(lgFirstDayOfWeek('en-US')).toBe(0);
    expect(lgFirstDayOfWeek('not a locale!')).toBe(1);
  });

  it('formats and parses the way a locale writes dates', () => {
    const de = lgDateFormat('de-DE');
    const us = lgDateFormat('en-US');
    expect(de.order).toEqual(['day', 'month', 'year']);
    expect(us.order).toEqual(['month', 'day', 'year']);
    expect(lgFormatDate('2033-11-02', de)).toBe('02.11.2033');
    expect(lgFormatDate('2033-11-02', us)).toBe('11/02/2033');
    expect(lgFormatDate('nonsense', us)).toBe('');

    expect(lgParseDate('2.11.2033', de)).toBe('2033-11-02');
    expect(lgParseDate('02/11/33', de)).toBe('2033-11-02');
    expect(lgParseDate('11 2 2033', us)).toBe('2033-11-02');
    expect(lgParseDate('31.02.2033', de)).toBeNull();
    expect(lgParseDate('2.11.203', de)).toBeNull();
    expect(lgParseDate('2.11', de)).toBeNull();
    expect(lgParseDate('tomorrow', de)).toBeNull();
  });
});
