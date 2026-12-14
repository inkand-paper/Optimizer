import { describe, it, expect } from 'vitest';
import { resolveSeasonContext } from '@/lib/season';

describe('resolveSeasonContext', () => {
  it('shows snow only when Open-Meteo reports snow weather code', () => {
    const clearWinter = resolveSeasonContext(new Date('2026-12-14T12:00:00Z'), 0, 22, 'Dhaka', 'Asia/Dhaka', 23.8);
    expect(clearWinter.effect).toBe('none');

    const snowyDay = resolveSeasonContext(new Date('2026-12-14T12:00:00Z'), 73, -2, 'Toronto', 'America/Toronto', 43.6);
    expect(snowyDay.effect).toBe('snow');
    expect(snowyDay.label).toBe('Snow in Toronto');
  });

  it('uses visitor local timezone for holiday boundaries', () => {
    // 2026-12-31T18:30:00Z is already 2027-01-01 00:30 in Asia/Dhaka (+6)
    const dhakaNewYear = resolveSeasonContext(new Date('2026-12-31T18:30:00Z'), null, null, 'Dhaka', 'Asia/Dhaka', 23.8);
    expect(dhakaNewYear.event).toBe('new-year');
    expect(dhakaNewYear.effect).toBe('confetti');
  });

  it('respects hemisphere for spring and autumn', () => {
    const northSpring = resolveSeasonContext(new Date('2026-04-02T12:00:00Z'), null, null, 'Tokyo', 'Asia/Tokyo', 35.6);
    expect(northSpring.event).toBe('spring');
    expect(northSpring.effect).toBe('petals');

    const southAutumn = resolveSeasonContext(new Date('2026-04-02T12:00:00Z'), null, null, 'Sydney', 'Australia/Sydney', -33.8);
    expect(southAutumn.event).toBe('autumn');
    expect(southAutumn.effect).toBe('leaves');
  });

  it('shows rain when Open-Meteo reports rain code', () => {
    const rainy = resolveSeasonContext(new Date('2026-06-15T12:00:00Z'), 63, 24, 'London', 'Europe/London', 51.5);
    expect(rainy.effect).toBe('rain');
  });

  it('shows Halloween embers without bats', () => {
    const res = resolveSeasonContext(new Date('2026-10-31T12:00:00Z'), null, null, null);
    expect(res.event).toBe('halloween');
    expect(res.effect).toBe('embers');
  });
});
