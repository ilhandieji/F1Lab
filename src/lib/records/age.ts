const DAY_MS = 86_400_000;

export type CalendarAge = { years: number; days: number };

/** Age on `on` in whole calendar years plus days since the last birthday (UTC dates). */
export function calendarAge(birth: Date, on: Date): CalendarAge {
  let years = on.getUTCFullYear() - birth.getUTCFullYear();
  const birthday = (year: number) => Date.UTC(year, birth.getUTCMonth(), birth.getUTCDate());
  if (on.getTime() < birthday(on.getUTCFullYear())) years -= 1;
  const lastBirthday = birthday(birth.getUTCFullYear() + years);
  return { years, days: Math.round((on.getTime() - lastBirthday) / DAY_MS) };
}
