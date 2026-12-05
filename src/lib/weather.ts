// Códigos WMO de "weather_code" según la documentación de Open-Meteo.
export const WMO: Record<number, string> = {
  0: "Despejado",
  1: "Mayormente despejado",
  2: "Parcialmente nublado",
  3: "Nublado",
  45: "Niebla",
  48: "Niebla con escarcha",
  51: "Llovizna débil",
  53: "Llovizna",
  55: "Llovizna intensa",
  56: "Llovizna helada",
  57: "Llovizna helada intensa",
  61: "Lluvia débil",
  63: "Lluvia",
  65: "Lluvia intensa",
  66: "Lluvia helada",
  67: "Lluvia helada intensa",
  71: "Nevada débil",
  73: "Nevada",
  75: "Nevada intensa",
  77: "Granos de nieve",
  80: "Chaparrones débiles",
  81: "Chaparrones",
  82: "Chaparrones fuertes",
  85: "Chaparrones de nieve",
  86: "Chaparrones de nieve fuertes",
  95: "Tormenta",
  96: "Tormenta con granizo",
  99: "Tormenta fuerte con granizo",
};

export function describe(code: number | null | undefined): string {
  if (code == null) return "Sin datos";
  return WMO[code] ?? "Sin datos";
}

export type IconKind = "clear" | "partly" | "cloudy" | "fog" | "drizzle" | "rain" | "heavy-rain" | "storm" | "snow" | "unknown";

export function iconKind(code: number | null | undefined): IconKind {
  if (code == null) return "unknown";
  if (code === 0 || code === 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if (code === 65 || code === 67 || code === 82) return "heavy-rain";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "unknown";
}

export function windDirLabel(deg: number | null): string {
  if (deg == null) return "";
  const dirs = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  return dirs[Math.round(deg / 45) % 8];
}
