import { clock, longDay } from './bookings';

/** Somewhere shoppers can go, from Blendy. */
export interface Branch {
  id: string;
  name: string;
  address: string;
  phone: string;
  /** Monday is 1. Two on one day make a break. Empty if they were never set. */
  hours: { weekday: number; starts: string; ends: string }[];
  /** Days soon with other hours than usual, or none when closed. */
  other_hours: {
    first_day: string;
    last_day: string;
    starts: string | null;
    ends: string | null;
  }[];
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** From "09:00:00", as Blendy writes it. The day does not matter. */
const said = (time: string) => clock(`2026-01-05T${time}+03:00`);
const between = (starts: string, ends: string) =>
  `${said(starts)} to ${ends.startsWith('00:00') ? 'midnight' : said(ends)}`;

/** The week, with days that are alike together: "Monday to Friday", "9:00 am to 5:00 pm". */
export function weekOf({ hours }: Pick<Branch, 'hours'>): { days: string; times: string }[] {
  if (!hours.length) return [];
  const rows: { first: string; last: string; times: string }[] = [];
  DAYS.forEach((day, index) => {
    const times =
      hours
        .filter(({ weekday }) => weekday === index + 1)
        .map(({ starts, ends }) => between(starts, ends))
        .join(', ') || 'Closed';
    const before = rows.at(-1);
    if (before?.times === times) before.last = day;
    else rows.push({ first: day, last: day, times });
  });
  return rows.map(({ first, last, times }) => ({
    days: first === last ? first : `${first} to ${last}`,
    times,
  }));
}

/** "Friday 1 January: closed", for the days that are not as usual. A day can have two times. */
export function otherDaysOf({ other_hours }: Pick<Branch, 'other_hours'>): string[] {
  const days = new Map<string, string[]>();
  for (const { first_day, last_day, starts, ends } of other_hours) {
    const day =
      first_day === last_day ? longDay(first_day) : `${longDay(first_day)} to ${longDay(last_day)}`;
    days.set(day, [...(days.get(day) ?? []), starts && ends ? between(starts, ends) : 'closed']);
  }
  // Closed wins over any hours, as it does when booking.
  return [...days].map(
    ([day, times]) => `${day}: ${times.includes('closed') ? 'closed' : times.join(', ')}`,
  );
}
