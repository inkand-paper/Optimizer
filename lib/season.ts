export type SeasonalEvent =
  | 'eid-fitr'
  | 'eid-adha'
  | 'christmas'
  | 'new-year'
  | 'halloween'
  | 'winter'
  | 'spring'
  | 'autumn'
  | 'none';

export type AmbientEffect =
  | 'snow'
  | 'rain'
  | 'crescent-stars'
  | 'confetti'
  | 'embers'
  | 'petals'
  | 'leaves'
  | 'none';

export interface SeasonContext {
  event: SeasonalEvent;
  effect: AmbientEffect;
  label: string | null;
  weatherCode: number | null;
  temperatureC: number | null;
  city: string | null;
}

const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);
const RAIN_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]);

function getHijriMonthDay(date: Date): { month: number; day: number } | null {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(date);
    const monthStr = parts.find((p) => p.type === 'month')?.value;
    const dayStr = parts.find((p) => p.type === 'day')?.value;
    const month = monthStr ? parseInt(monthStr, 10) : NaN;
    const day = dayStr ? parseInt(dayStr, 10) : NaN;
    if (!Number.isNaN(month) && !Number.isNaN(day)) {
      return { month, day };
    }
  } catch {
    // Intl islamic calendar unavailable in environment
  }
  return null;
}

export function resolveSeasonContext(
  date: Date = new Date(),
  weatherCode: number | null = null,
  temperatureC: number | null = null,
  city: string | null = null
): SeasonContext {
  const month = date.getUTCMonth() + 1; // 1..12
  const day = date.getUTCDate(); // 1..31

  // 1. Lunar / Cultural holidays (Hijri)
  const hijri = getHijriMonthDay(date);
  if (hijri) {
    if (hijri.month === 10 && hijri.day >= 1 && hijri.day <= 3) {
      return { event: 'eid-fitr', effect: 'crescent-stars', label: 'Eid al-Fitr', weatherCode, temperatureC, city };
    }
    if (hijri.month === 12 && hijri.day >= 10 && hijri.day <= 12) {
      return { event: 'eid-adha', effect: 'crescent-stars', label: 'Eid al-Adha', weatherCode, temperatureC, city };
    }
  }

  // 2. Fixed calendar events
  if (month === 12 && day >= 20 && day <= 26) {
    return { event: 'christmas', effect: 'snow', label: 'Christmas', weatherCode, temperatureC, city };
  }
  if ((month === 12 && day === 31) || (month === 1 && day <= 2)) {
    return { event: 'new-year', effect: 'confetti', label: 'New Year', weatherCode, temperatureC, city };
  }
  if (month === 10 && day >= 29 && day <= 31) {
    return { event: 'halloween', effect: 'embers', label: 'Halloween', weatherCode, temperatureC, city };
  }

  // 3. Real local weather overrides (snow only when actually snowing; rain when raining)
  if (weatherCode !== null && SNOW_CODES.has(weatherCode)) {
    return { event: 'none', effect: 'snow', label: city ? `Snow in ${city}` : 'Snowing', weatherCode, temperatureC, city };
  }
  if (weatherCode !== null && RAIN_CODES.has(weatherCode)) {
    return { event: 'none', effect: 'rain', label: city ? `Rain in ${city}` : 'Rain', weatherCode, temperatureC, city };
  }

  // 4. Seasonal windows (winter shows subtle snow; spring/autumn show petals/leaves)
  if (month === 12 || month === 1 || month === 2) {
    return { event: 'winter', effect: 'snow', label: 'Winter', weatherCode, temperatureC, city };
  }
  if ((month === 3 && day >= 25) || (month === 4 && day <= 10)) {
    return { event: 'spring', effect: 'petals', label: 'Spring', weatherCode, temperatureC, city };
  }
  if ((month === 10 && day < 29) || (month === 11 && day <= 20)) {
    return { event: 'autumn', effect: 'leaves', label: 'Autumn', weatherCode, temperatureC, city };
  }

  return { event: 'none', effect: 'none', label: null, weatherCode, temperatureC, city };
}
