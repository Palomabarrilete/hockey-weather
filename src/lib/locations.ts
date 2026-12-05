// Ubicaciones monitoreadas. Coordenadas WGS84 (lat, lon).
// Cada zona se consulta con sus propias coordenadas en Open-Meteo y se
// evalúa por separado contra los polígonos de las alertas del SMN.
export type LocationId = "alberdi" | "rosario" | "tio-rolo";

export interface Location {
  id: LocationId;
  name: string;
  short: string;
  description: string;
  lat: number;
  lon: number;
}

export const LOCATIONS: Location[] = [
  {
    id: "alberdi",
    name: "Alberdi",
    short: "Alberdi",
    description: "Barrio Alberdi, zona norte de Rosario",
    lat: -32.894,
    lon: -60.692,
  },
  {
    id: "rosario",
    name: "Rosario",
    short: "Rosario",
    description: "Pronóstico general de la ciudad (centro)",
    lat: -32.947,
    lon: -60.639,
  },
  {
    id: "tio-rolo",
    name: "Tío Rolo",
    short: "Tío Rolo",
    description: "Barrio Tío Rolo, zona sudoeste de Rosario",
    lat: -32.996,
    lon: -60.688,
  },
];

export function getLocation(id: string): Location | undefined {
  return LOCATIONS.find((l) => l.id === id);
}
