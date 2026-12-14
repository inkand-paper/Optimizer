import { NextRequest, NextResponse } from 'next/server';
import { resolveSeasonContext } from '@/lib/season';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const latStr = req.headers.get('x-vercel-ip-latitude');
  const lonStr = req.headers.get('x-vercel-ip-longitude');
  const rawCity = req.headers.get('x-vercel-ip-city');
  const timeZone = req.headers.get('x-vercel-ip-timezone');
  const city = rawCity ? decodeURIComponent(rawCity) : null;

  let weatherCode: number | null = null;
  let temperatureC: number | null = null;
  let validLat: number | null = null;

  if (latStr && lonStr) {
    const lat = Number(latStr);
    const lon = Number(lonStr);
    if (!Number.isNaN(lat) && !Number.isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      validLat = lat;
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weather_code,temperature_2m`,
          { signal: AbortSignal.timeout(2500), next: { revalidate: 900 } }
        );
        if (res.ok) {
          const data = await res.json();
          if (typeof data?.current?.weather_code === 'number') {
            weatherCode = data.current.weather_code;
          }
          if (typeof data?.current?.temperature_2m === 'number') {
            temperatureC = data.current.temperature_2m;
          }
        }
      } catch {
        // Weather lookup is best-effort; fall back cleanly to date/event calendar
      }
    }
  }

  const context = resolveSeasonContext(new Date(), weatherCode, temperatureC, city, timeZone, validLat);
  return NextResponse.json(context, {
    headers: {
      'Cache-Control': 'private, max-age=900',
    },
  });
}
