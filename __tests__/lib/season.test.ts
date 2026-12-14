import { describe, it, expect } from 'vitest';
import { resolveSeasonContext } from '@/lib/season';

describe('resolveSeasonContext', () => {
  it('shows snow during Christmas window', () => {
    const res = resolveSeasonContext(new Date('2026-12-24T12:00:00Z'), null, null, null);
    expect(res.event).toBe('christmas');
    expect(res.effect).toBe('snow');
  });

  it('shows winter snow in December and weather-specific label when snowing', () => {
    const winterDay = resolveSeasonContext(new Date('2026-12-14T12:00:00Z'), 0, 18, 'Dhaka');
    expect(winterDay.event).toBe('winter');
    expect(winterDay.effect).toBe('snow');

    const snowyDay = resolveSeasonContext(new Date('2026-12-14T12:00:00Z'), 73, -2, 'Toronto');
    expect(snowyDay.effect).toBe('snow');
    expect(snowyDay.label).toBe('Snow in Toronto');
  });

  it('shows rain when Open-Meteo reports rain code', () => {
    const rainy = resolveSeasonContext(new Date('2026-06-15T12:00:00Z'), 63, 24, 'London');
    expect(rainy.effect).toBe('rain');
  });

  it('shows Halloween embers without bats', () => {
    const res = resolveSeasonContext(new Date('2026-10-31T12:00:00Z'), null, null, null);
    expect(res.event).toBe('halloween');
    expect(res.effect).toBe('embers');
  });

  it('shows New Year confetti on Jan 1', () => {
    const res = resolveSeasonContext(new Date('2027-01-01T12:00:00Z'), null, null, null);
    expect(res.event).toBe('new-year');
    expect(res.effect).toBe('confetti');
  });
});
