import { otherDaysOf, weekOf } from './hours';

const on = (weekday: number, starts = '09:00:00', ends = '17:00:00') => ({
  ...{ weekday, starts, ends },
});

describe('opening hours', () => {
  it('puts days that are alike together', () => {
    const hours = [1, 2, 3, 4, 5].map((day) => on(day));
    hours.push(on(6, '10:00:00', '13:00:00'), on(6, '14:00:00', '00:00:00'));
    expect(weekOf({ hours })).toEqual([
      { days: 'Monday to Friday', times: '9:00 am to 5:00 pm' },
      { days: 'Saturday', times: '10:00 am to 1:00 pm, 2:00 pm to midnight' },
      { days: 'Sunday', times: 'Closed' },
    ]);
  });

  it('says nothing when they were never set', () => {
    expect(weekOf({ hours: [] })).toEqual([]);
  });

  it('says which days are different', () => {
    const day = { first_day: '2027-01-01', last_day: '2027-01-01' };
    const none = { starts: null, ends: null };
    expect(
      otherDaysOf({
        other_hours: [
          { ...day, ...none },
          { first_day: '2027-01-04', last_day: '2027-01-05', ...none },
          {
            ...{ first_day: '2027-01-10', last_day: '2027-01-10' },
            starts: '09:00',
            ends: '12:00',
          },
        ],
      }),
    ).toEqual([
      'Friday 1 January: closed',
      'Monday 4 January to Tuesday 5 January: closed',
      'Sunday 10 January: 9:00 am to 12:00 pm',
    ]);
  });
});
