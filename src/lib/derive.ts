import type { AlertsResponse, ForecastResponse, HourPoint, LocationForecast, OfficialAlert } from "./types";
import { LOCATIONS, type Location } from "./locations";
import { arDate, arHourKey, minutesSince } from "./time";
import { assessPlay, hailRisk, hoursForDay, maxRisk, playWindow, stormRisk, alertsFor, hailAnswer, type HailAnswer, type PlayAssessment, type Risk } from "./risk";

export const FORECAST_STALE_MIN = 120; // más de 2 h: los datos dejan de considerarse actuales
export const ALERTS_STALE_MIN = 60;

export interface DaySummary {
  date: string;
  hours: HourPoint[]; // 06–23
  tMax: number | null;
  tMin: number | null;
  weatherCode: number | null;
  precipProbMax: number | null;
  precipSum: number | null;
  gustsMax: number | null;
  windMax: number | null;
  storm: Risk;
  hail: Risk;
  peakRainHours: string[];
  play: PlayAssessment;
  hailAnswer: HailAnswer;
  alerts: OfficialAlert[];
}

export interface LocationView {
  loc: Location;
  fc: LocationForecast;
  nowHour: HourPoint | null;
  currentIsFresh: boolean;
  day: DaySummary;
}

export function summarizeDay(fc: LocationForecast, date: string, alerts: OfficialAlert[], nowKey: string, nearby: OfficialAlert[] = []): DaySummary {
  const hours = hoursForDay(fc.hourly, date);
  const d = fc.daily.find((x) => x.date === date);
  const window = playWindow(fc.hourly, date, nowKey);
  const evalHours = window.length ? window : hours;
  const storms = evalHours.map((h) => stormRisk(h));
  const hails = evalHours.map((h, i) => hailRisk(h, storms[i]));
  const withProb = hours.filter((h) => h.precipProb != null);
  const maxP = withProb.length ? Math.max(...withProb.map((h) => h.precipProb!)) : null;
  const peakRainHours =
    maxP != null && maxP >= 20 ? withProb.filter((h) => h.precipProb! >= Math.max(20, maxP - 10)).map((h) => h.time.slice(11, 16)) : [];
  const from = Date.parse(`${date}T00:00:00-03:00`);
  const to = from + 24 * 3600_000;
  return {
    date,
    hours,
    tMax: d?.tMax ?? null,
    tMin: d?.tMin ?? null,
    weatherCode: d?.weatherCode ?? null,
    precipProbMax: d?.precipProbMax ?? maxP,
    precipSum: d?.precipSum ?? null,
    gustsMax: d?.gustsMax ?? null,
    windMax: d?.windMax ?? null,
    storm: maxRisk(storms),
    hail: maxRisk(hails),
    peakRainHours,
    play: assessPlay(evalHours, alerts, fc.id),
    hailAnswer: hailAnswer(evalHours, alerts, nearby, fc.id),
    alerts: alertsFor(alerts, fc.id, from, to),
  };
}

export function buildViews(
  forecast: ForecastResponse | null,
  alertsRes: AlertsResponse | null,
  date: string | null,
  now: number,
): LocationView[] {
  if (!forecast?.locations?.length) return [];
  const nowKey = arHourKey(new Date(now));
  const day = date ?? arDate(new Date(now));
  const alerts = alertsRes?.alerts ?? [];
  return LOCATIONS.map((loc) => {
    const fc = forecast.locations.find((l) => l.id === loc.id);
    if (!fc) return null;
    const nowHour = fc.hourly.find((h) => h.time === nowKey) ?? null;
    const age = fc.current ? minutesSince(`${fc.current.time}:00-03:00`, now) : null;
    return {
      loc,
      fc,
      nowHour,
      currentIsFresh: age != null && age <= 75,
      day: summarizeDay(fc, day, alerts, nowKey, alertsRes?.nearby ?? []),
    };
  }).filter(Boolean) as LocationView[];
}

export function availableDates(forecast: ForecastResponse | null, now: number): string[] {
  const today = arDate(new Date(now));
  const first = forecast?.locations?.[0];
  if (!first) return [];
  return first.daily.map((d) => d.date).filter((d) => d >= today);
}
