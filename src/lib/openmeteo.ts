import { LOCATIONS } from "./locations";
import type { ForecastResponse, HourPoint, DayPoint, LocationForecast, CurrentPoint } from "./types";
import { AR_TZ } from "./time";

// Documentación: https://open-meteo.com/en/docs
const ENDPOINT = "https://api.open-meteo.com/v1/forecast";

const HOURLY_BASE = [
  "temperature_2m",
  "apparent_temperature",
  "relative_humidity_2m",
  "precipitation_probability",
  "precipitation",
  "weather_code",
  "cloud_cover",
  "wind_speed_10m",
  "wind_gusts_10m",
  "wind_direction_10m",
  "is_day",
];
// Variables de actividad convectiva. Si el proveedor las rechaza se
// reintenta sin ellas y la app muestra "Sin datos suficientes" para granizo.
const HOURLY_CONVECTIVE = ["cape", "lifted_index", "convective_inhibition", "freezing_level_height"];

const DAILY = [
  "weather_code",
  "temperature_2m_max",
  "temperature_2m_min",
  "precipitation_sum",
  "precipitation_probability_max",
  "wind_speed_10m_max",
  "wind_gusts_10m_max",
  "sunrise",
  "sunset",
];
const CURRENT = [
  "temperature_2m",
  "apparent_temperature",
  "relative_humidity_2m",
  "weather_code",
  "wind_speed_10m",
  "wind_gusts_10m",
  "wind_direction_10m",
  "precipitation",
  "is_day",
];

export const FORECAST_DAYS = 14;

export function buildUrl(convective: boolean): string {
  const p = new URLSearchParams({
    latitude: LOCATIONS.map((l) => l.lat).join(","),
    longitude: LOCATIONS.map((l) => l.lon).join(","),
    hourly: [...HOURLY_BASE, ...(convective ? HOURLY_CONVECTIVE : [])].join(","),
    daily: DAILY.join(","),
    current: CURRENT.join(","),
    timezone: AR_TZ,
    forecast_days: String(FORECAST_DAYS),
    wind_speed_unit: "kmh",
  });
  return `${ENDPOINT}?${p.toString()}`;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const num = (v: any): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const at = (arr: any, i: number): number | null => (Array.isArray(arr) ? num(arr[i]) : null);

export function normalizeLocation(raw: any, index: number): LocationForecast {
  const h = raw.hourly ?? {};
  const times: string[] = h.time ?? [];
  const hourly: HourPoint[] = times.map((time, i) => ({
    time,
    temp: at(h.temperature_2m, i),
    feels: at(h.apparent_temperature, i),
    humidity: at(h.relative_humidity_2m, i),
    precipProb: at(h.precipitation_probability, i),
    precip: at(h.precipitation, i),
    weatherCode: at(h.weather_code, i),
    cloudCover: at(h.cloud_cover, i),
    wind: at(h.wind_speed_10m, i),
    gusts: at(h.wind_gusts_10m, i),
    windDir: at(h.wind_direction_10m, i),
    cape: at(h.cape, i),
    liftedIndex: at(h.lifted_index, i),
    cin: at(h.convective_inhibition, i),
    freezingLevel: at(h.freezing_level_height, i),
    isDay: at(h.is_day, i) !== 0,
  }));
  const d = raw.daily ?? {};
  const daily: DayPoint[] = (d.time ?? []).map((date: string, i: number) => ({
    date,
    weatherCode: at(d.weather_code, i),
    tMax: at(d.temperature_2m_max, i),
    tMin: at(d.temperature_2m_min, i),
    precipSum: at(d.precipitation_sum, i),
    precipProbMax: at(d.precipitation_probability_max, i),
    windMax: at(d.wind_speed_10m_max, i),
    gustsMax: at(d.wind_gusts_10m_max, i),
    sunrise: d.sunrise?.[i] ?? null,
    sunset: d.sunset?.[i] ?? null,
  }));
  const c = raw.current;
  const current: CurrentPoint | null = c
    ? {
        time: c.time,
        temp: num(c.temperature_2m),
        feels: num(c.apparent_temperature),
        humidity: num(c.relative_humidity_2m),
        weatherCode: num(c.weather_code),
        wind: num(c.wind_speed_10m),
        gusts: num(c.wind_gusts_10m),
        windDir: num(c.wind_direction_10m),
        precip: num(c.precipitation),
        isDay: c.is_day !== 0,
      }
    : null;
  return {
    id: LOCATIONS[index].id,
    gridLat: raw.latitude,
    gridLon: raw.longitude,
    elevation: num(raw.elevation),
    current,
    hourly,
    daily,
  };
}

async function call(convective: boolean): Promise<any[]> {
  const res = await fetch(buildUrl(convective), {
    cache: "no-store",
    headers: { "User-Agent": "HockeyWeather/1.0 (+https://open-meteo.com usage, non-commercial)" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    let reason = "";
    try {
      reason = (await res.json())?.reason ?? "";
    } catch {}
    const err = new Error(`Open-Meteo respondió ${res.status}${reason ? `: ${reason}` : ""}`);
    (err as any).status = res.status;
    throw err;
  }
  const json = await res.json();
  return Array.isArray(json) ? json : [json];
}

export async function fetchForecast(): Promise<ForecastResponse> {
  const fetchedAt = new Date().toISOString();
  let raw: any[];
  let convectiveData = true;
  try {
    raw = await call(true);
  } catch (e: any) {
    if (e?.status === 400) {
      // Variable convectiva no soportada: reintentar sin ellas.
      raw = await call(false);
      convectiveData = false;
    } else throw e;
  }
  const locations = raw.map((r, i) => normalizeLocation(r, i));
  // Si todas las series convectivas vinieron vacías, no hay datos para estimar granizo.
  if (convectiveData) {
    convectiveData = locations.some((l) => l.hourly.some((h) => h.cape !== null));
  }
  return { ok: true, source: "open-meteo", fetchedAt, convectiveData, locations };
}
