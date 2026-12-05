import { XMLParser } from "fast-xml-parser";
import { LOCATIONS, type LocationId } from "./locations";
import type { AlertLevel, AlertsResponse, OfficialAlert, Phenomenon, SourceStatus } from "./types";

// Fuentes oficiales del Servicio Meteorológico Nacional (SMN) en formato CAP
// (Common Alerting Protocol, estándar OASIS registrado ante la OMM):
//  - Alertas: feed RSS oficial registrado en el WMO Register of Alerting
//    Authorities (https://alertingauthority.wmo.int/authorities.php?recId=4)
//  - Avisos a corto plazo (tormentas observadas, próximas horas).
export const SMN_ALERTS_FEED = "https://ssl.smn.gob.ar/CAP/AR.php";
export const SMN_ACP_FEED = "https://ssl.smn.gob.ar/feeds/CAP/avisocortoplazo/rss_acpCAP.xml";
export const SMN_WEB = "https://www.smn.gob.ar/alertas";

const parser = new XMLParser({
  ignoreAttributes: true,
  removeNSPrefix: true,
  trimValues: true,
  parseTagValue: false,
});

const arr = <T,>(v: T | T[] | undefined | null): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
/* eslint-disable @typescript-eslint/no-explicit-any */
const str = (v: any): string => (v == null ? "" : typeof v === "object" ? String(v["#text"] ?? "") : String(v)).trim();

export interface RssItem {
  title: string;
  link: string;
  pubDate: string | null;
}

export function parseRss(xml: string): RssItem[] {
  const doc = parser.parse(xml);
  const items = arr(doc?.rss?.channel?.item);
  return items
    .map((it: any) => ({ title: str(it.title), link: str(it.link), pubDate: str(it.pubDate) || null }))
    .filter((i) => i.link);
}

/** Polígono CAP: "lat,lon lat,lon ..." */
export function parsePolygon(s: string): [number, number][] {
  return s
    .trim()
    .split(/\s+/)
    .map((pair) => pair.split(",").map(Number) as [number, number])
    .filter((p) => p.length === 2 && p.every(Number.isFinite));
}

/** Ray casting. Punto y polígono en (lat, lon). */
export function pointInPolygon(lat: number, lon: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function detectLevel(headline: string, title: string, severity: string): AlertLevel {
  const t = `${headline} ${title}`.toUpperCase();
  if (/\bROJ[AO]\b/.test(t)) return "rojo";
  if (/\bNARANJA\b/.test(t)) return "naranja";
  if (/\bAMARILL[AO]\b/.test(t)) return "amarillo";
  if (severity === "Extreme") return "rojo";
  if (severity === "Severe") return "naranja";
  return "amarillo";
}

export function detectPhenomena(text: string): Phenomenon[] {
  const t = text
    .toUpperCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  const out: Phenomenon[] = [];
  if (/TORMENT/.test(t)) out.push("tormenta");
  if (/GRANIZ/.test(t)) out.push("granizo");
  if (/LLUVI|PRECIPITAC/.test(t)) out.push("lluvia");
  if (/VIENTO|RAFAGA|ZONDA/.test(t)) out.push("viento");
  if (/CALOR|TEMPERATURAS EXTREMAS.*CALOR/.test(t)) out.push("calor");
  if (/FRIO\b|FRIO EXTREMO|HELADA/.test(t)) out.push("frio");
  if (/NIEBLA/.test(t)) out.push("niebla");
  if (/NEVAD|NIEVE/.test(t)) out.push("nieve");
  if (!out.length) out.push("otro");
  return out;
}

export function parseCap(
  xml: string,
  capUrl: string,
  kind: OfficialAlert["kind"],
  rssTitle = "",
): OfficialAlert[] {
  const doc = parser.parse(xml);
  const alert = doc?.alert;
  if (!alert) return [];
  const msgType = str(alert.msgType);
  const status = str(alert.status);
  if (msgType === "Cancel" || (status && status !== "Actual")) return [];
  const identifier = str(alert.identifier) || capUrl;
  const sent = str(alert.sent) || null;
  const infos = arr(alert.info);
  const info = infos.find((i: any) => str(i.language).startsWith("es")) ?? infos[0];
  if (!info) return [];

  const event = str(info.event);
  const headline = str(info.headline);
  const description = str(info.description);
  const severity = str(info.severity);
  const areas = arr(info.area);

  const affects = new Set<LocationId>();
  const areaDescs: string[] = [];
  for (const area of areas) {
    const desc = str(area.areaDesc);
    if (desc) areaDescs.push(desc);
    const polys = arr(area.polygon).map((p: any) => parsePolygon(str(p)));
    if (polys.length) {
      for (const loc of LOCATIONS) {
        if (polys.some((poly) => poly.length >= 3 && pointInPolygon(loc.lat, loc.lon, poly))) affects.add(loc.id);
      }
    } else if (/ROSARIO/i.test(desc)) {
      // Sin polígono: si el área nombra al departamento Rosario, afecta a las tres zonas.
      for (const loc of LOCATIONS) affects.add(loc.id);
    }
  }

  return [
    {
      id: identifier,
      kind,
      event: event || rssTitle,
      headline: headline || event || rssTitle,
      level: detectLevel(headline, rssTitle, severity),
      severity,
      description,
      instruction: str(info.instruction),
      areaDesc: areaDescs.join(" · "),
      onset: str(info.onset) || str(info.effective) || sent,
      expires: str(info.expires) || null,
      sent,
      web: SMN_WEB,
      capUrl,
      phenomena: detectPhenomena(`${event} ${headline} ${description} ${rssTitle}`),
      affects: [...affects],
    },
  ];
}

async function getText(url: string, revalidate: number): Promise<string> {
  const res = await fetch(url, {
    next: { revalidate },
    headers: { "User-Agent": "HockeyWeather/1.0 (lector CAP)" },
    signal: AbortSignal.timeout(12000),
  } as RequestInit);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    }),
  );
  return out;
}

// Regiones del feed que nunca incluyen a Rosario: se omiten para no descargar archivos innecesarios.
const IRRELEVANT = /PATAGONIA|CORDILLERA/i;

async function readFeed(
  name: string,
  url: string,
  kind: OfficialAlert["kind"],
  maxAgeHours: number,
): Promise<{ status: SourceStatus; alerts: OfficialAlert[] }> {
  try {
    const items = parseRss(await getText(url, 300));
    const now = Date.now();
    const relevant = items.filter((it) => {
      if (IRRELEVANT.test(it.title)) return false;
      if (it.pubDate) {
        const t = Date.parse(it.pubDate);
        if (!Number.isNaN(t) && now - t > maxAgeHours * 3600_000) return false;
      }
      return true;
    });
    let failed = 0;
    const lists = await mapLimit(relevant, 8, async (it) => {
      try {
        // Los archivos CAP tienen la fecha de emisión en el nombre: son inmutables y se cachean.
        return parseCap(await getText(it.link, 86400), it.link, kind, it.title);
      } catch {
        failed++;
        return [];
      }
    });
    const alerts = lists.flat();
    return {
      status: {
        name,
        url,
        ok: relevant.length === 0 || failed < relevant.length,
        items: relevant.length,
        error: failed ? `${failed} de ${relevant.length} archivos CAP no respondieron` : undefined,
      },
      alerts,
    };
  } catch (e: any) {
    return { status: { name, url, ok: false, error: e?.message ?? "Sin respuesta" }, alerts: [] };
  }
}

export function filterRelevant(alerts: OfficialAlert[], now = Date.now()): OfficialAlert[] {
  const seen = new Set<string>();
  return alerts
    .filter((a) => a.affects.length > 0)
    .filter((a) => !a.expires || Date.parse(a.expires) > now)
    .filter((a) => {
      const key = `${a.id}|${a.onset}|${a.expires}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => {
      const order = { rojo: 0, naranja: 1, amarillo: 2 } as const;
      return order[a.level] - order[b.level] || Date.parse(a.onset ?? "") - Date.parse(b.onset ?? "");
    });
}

export async function fetchAlerts(): Promise<AlertsResponse> {
  const fetchedAt = new Date().toISOString();
  const [main, acp] = await Promise.all([
    readFeed("SMN · Alertas (CAP)", SMN_ALERTS_FEED, "alerta", 24 * 7),
    readFeed("SMN · Avisos a corto plazo (CAP)", SMN_ACP_FEED, "aviso-corto-plazo", 24),
  ]);
  const alerts = filterRelevant([...main.alerts, ...acp.alerts]);
  return {
    ok: main.status.ok,
    fetchedAt,
    alerts,
    sources: [main.status, acp.status],
    error: main.status.ok ? undefined : `No se pudo consultar el SMN: ${main.status.error}`,
  };
}
