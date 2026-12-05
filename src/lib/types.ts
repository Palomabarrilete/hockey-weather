import type { LocationId } from "./locations";

export interface HourPoint {
  time: string; // "YYYY-MM-DDTHH:00" hora local Argentina
  temp: number | null;
  feels: number | null;
  humidity: number | null;
  precipProb: number | null; // %
  precip: number | null; // mm
  weatherCode: number | null;
  cloudCover: number | null;
  wind: number | null; // km/h
  gusts: number | null; // km/h
  windDir: number | null;
  cape: number | null; // J/kg
  liftedIndex: number | null;
  cin: number | null;
  freezingLevel: number | null; // m
  isDay: boolean;
}

export interface DayPoint {
  date: string; // YYYY-MM-DD
  weatherCode: number | null;
  tMax: number | null;
  tMin: number | null;
  precipSum: number | null;
  precipProbMax: number | null;
  windMax: number | null;
  gustsMax: number | null;
  sunrise: string | null;
  sunset: string | null;
}

export interface CurrentPoint {
  time: string;
  temp: number | null;
  feels: number | null;
  humidity: number | null;
  weatherCode: number | null;
  wind: number | null;
  gusts: number | null;
  windDir: number | null;
  precip: number | null;
  isDay: boolean;
}

export interface LocationForecast {
  id: LocationId;
  gridLat: number;
  gridLon: number;
  elevation: number | null;
  current: CurrentPoint | null;
  hourly: HourPoint[];
  daily: DayPoint[];
}

export interface ForecastResponse {
  ok: boolean;
  source: "open-meteo";
  fetchedAt: string; // ISO UTC
  convectiveData: boolean; // si se obtuvieron CAPE / lifted index
  locations: LocationForecast[];
  error?: string;
}

export type AlertLevel = "amarillo" | "naranja" | "rojo";

export interface OfficialAlert {
  id: string;
  kind: "alerta" | "aviso-corto-plazo";
  event: string;
  headline: string;
  level: AlertLevel;
  severity: string;
  description: string;
  instruction: string;
  areaDesc: string;
  onset: string | null;
  expires: string | null;
  sent: string | null;
  web: string;
  capUrl: string;
  phenomena: Phenomenon[];
  affects: LocationId[];
  polygons: [number, number][][]; // (lat, lon)
  distanceKm: number | null; // distancia del área de la alerta al centro de Rosario (0 = la incluye)
}

export type Phenomenon =
  | "tormenta"
  | "granizo"
  | "lluvia"
  | "viento"
  | "calor"
  | "frio"
  | "niebla"
  | "nieve"
  | "otro";

export interface SourceStatus {
  name: string;
  url: string;
  ok: boolean;
  items?: number; // documentos CAP revisados
  totalItems?: number; // ítems publicados en el feed
  error?: string;
}

export interface AlertsResponse {
  ok: boolean; // true si al menos el feed principal respondió
  fetchedAt: string;
  alerts: OfficialAlert[]; // sólo las que afectan alguna de las tres zonas y siguen vigentes
  nearby: OfficialAlert[]; // vigentes a menos de NEARBY_KM de Rosario que no tocan las zonas
  sources: SourceStatus[];
  error?: string;
}
