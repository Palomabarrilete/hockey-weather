import type { HourPoint, OfficialAlert } from "./types";
import type { LocationId } from "./locations";

// ---------------------------------------------------------------------------
// Motor de estimaciones propias de HOCKEY WEATHER.
// Todo lo calculado acá es una ESTIMACIÓN PROPIA a partir de datos de modelos
// numéricos (Open-Meteo). Nunca se expresa como porcentaje de probabilidad de
// granizo y nunca reemplaza a una alerta oficial del SMN.
// ---------------------------------------------------------------------------

export type RiskLevel = 0 | 1 | 2 | 3; // bajo, moderado, elevado, muy elevado
export const RISK_LABEL: Record<RiskLevel, string> = { 0: "Bajo", 1: "Moderado", 2: "Elevado", 3: "Muy elevado" };
export const RISK_COLOR: Record<RiskLevel, string> = { 0: "green", 1: "yellow", 2: "orange", 3: "red" };

export interface Risk {
  level: RiskLevel | null; // null = sin datos suficientes
  reasons: string[];
}

const STORM_CODES = new Set([95, 96, 99]);
const HAIL_CODES = new Set([96, 99]);

// ----- Lluvia ---------------------------------------------------------------
export type RainIntensity = "sin" | "debil" | "moderada" | "fuerte" | "muy-fuerte";
export const RAIN_LABEL: Record<RainIntensity, string> = {
  sin: "Sin lluvia",
  debil: "Débil",
  moderada: "Moderada",
  fuerte: "Fuerte",
  "muy-fuerte": "Muy fuerte",
};
/** Intensidad según mm/h (umbrales habituales de la OMM/AMS). */
export function rainIntensity(mm: number | null): RainIntensity | null {
  if (mm == null) return null;
  if (mm < 0.1) return "sin";
  if (mm < 2.5) return "debil";
  if (mm < 7.6) return "moderada";
  if (mm < 30) return "fuerte";
  return "muy-fuerte";
}

// ----- Tormentas ------------------------------------------------------------
export function stormRisk(h: HourPoint): Risk {
  const reasons: string[] = [];
  const { cape, liftedIndex: li, precipProb: pp, weatherCode: wc } = h;
  const modelStorm = wc != null && STORM_CODES.has(wc);

  if (modelStorm) {
    reasons.push("El modelo pronostica tormenta en este horario");
    let level: RiskLevel = 2;
    if ((cape != null && cape >= 2000) || (li != null && li <= -6)) {
      level = 3;
      reasons.push(`Atmósfera muy inestable (CAPE ${fmt(cape)} J/kg, índice de levantamiento ${fmt(li)})`);
    }
    return { level, reasons };
  }

  if (cape == null && li == null) {
    if (pp != null && pp < 20) return { level: 0, reasons: ["Baja probabilidad de precipitación"] };
    return { level: null, reasons: ["Sin datos de inestabilidad atmosférica (CAPE)"] };
  }

  const c = cape ?? 0;
  const p = pp ?? 0;
  const l = li ?? 0;
  let level: RiskLevel = 0;
  if (c >= 2500 && l <= -6 && p >= 50) level = 3;
  else if (c >= 1500 && l <= -4 && p >= 40) level = 2;
  else if ((c >= 800 && p >= 30) || (c >= 500 && l <= -2 && p >= 20)) level = 1;

  if (level === 0) {
    reasons.push(c < 500 ? "Atmósfera estable (CAPE bajo)" : "Hay inestabilidad pero baja probabilidad de precipitación");
  } else {
    reasons.push(`Energía convectiva disponible: CAPE ${fmt(c)} J/kg`);
    if (li != null) reasons.push(`Índice de levantamiento ${fmt(li)} (${li <= -6 ? "muy inestable" : li <= -3 ? "inestable" : "levemente inestable"})`);
    reasons.push(`Probabilidad de precipitación ${p}%`);
  }
  return { level, reasons };
}

// ----- Granizo (estimación propia, sin porcentajes) --------------------------
export function hailRisk(h: HourPoint, storm: Risk = stormRisk(h)): Risk {
  const { cape, liftedIndex: li, freezingLevel: fz, weatherCode: wc, precipProb: pp } = h;
  if (wc != null && HAIL_CODES.has(wc)) {
    return { level: 2, reasons: ["El modelo indica tormenta con granizo"] };
  }
  if (cape == null) return { level: null, reasons: ["Sin datos suficientes de inestabilidad para estimar granizo"] };
  if (cape < 500 && (storm.level ?? 0) === 0) return { level: 0, reasons: ["Sin condiciones para tormentas severas"] };
  if (li == null) {
    return { level: null, reasons: ["Falta el índice de levantamiento: sin datos suficientes"] };
  }
  const stormish = (storm.level ?? 0) >= 1 || (pp ?? 0) >= 40;
  let level: RiskLevel = 0;
  if (stormish && cape >= 2500 && li <= -7) level = 3;
  else if (stormish && cape >= 1500 && li <= -5) level = 2;
  else if (stormish && cape >= 800 && li <= -3) level = 1;
  // Isoterma 0 °C baja favorece que el granizo llegue al suelo.
  if (level >= 1 && level < 3 && fz != null && fz < 3500) level = (level + 1) as RiskLevel;

  const reasons: string[] = [];
  if (level === 0) reasons.push("Inestabilidad insuficiente para granizo");
  else {
    reasons.push(`CAPE ${fmt(cape)} J/kg e índice de levantamiento ${fmt(li)}`);
    if (fz != null) reasons.push(`Isoterma de 0 °C a ${Math.round(fz)} m`);
    reasons.push("Estimación propia: no es una alerta oficial");
  }
  return { level, reasons };
}

export function maxRisk(risks: Risk[]): Risk {
  const known = risks.filter((r) => r.level != null);
  if (!known.length) return { level: null, reasons: risks[0]?.reasons ?? ["Sin datos suficientes"] };
  return known.reduce((a, b) => ((b.level as number) > (a.level as number) ? b : a));
}

// ----- Alertas oficiales por zona y franja ----------------------------------
export function alertsFor(alerts: OfficialAlert[], loc: LocationId, from?: number, to?: number): OfficialAlert[] {
  return alerts.filter((a) => {
    if (!a.affects.includes(loc)) return false;
    if (from == null || to == null) return true;
    const s = a.onset ? Date.parse(a.onset) : -Infinity;
    const e = a.expires ? Date.parse(a.expires) : Infinity;
    return s <= to && e >= from;
  });
}

// ----- ¿SE PUEDE JUGAR? ------------------------------------------------------
export type Verdict = 0 | 1 | 2 | 3;
export const VERDICT_LABEL: Record<Verdict, string> = {
  0: "Condiciones favorables",
  1: "Precaución",
  2: "Condiciones desfavorables",
  3: "Riesgo meteorológico alto",
};

export interface PlayAssessment {
  verdict: Verdict;
  reasons: string[];
  officialOverride: boolean;
  bestHours: string[];
  hoursEvaluated: number;
  dataGaps: string[];
}

export function hourVerdict(h: HourPoint): { verdict: Verdict; reasons: string[] } {
  let v: Verdict = 0;
  const reasons: string[] = [];
  const bump = (n: Verdict, r: string) => {
    if (n > v) v = n;
    if (n > 0) reasons.push(r);
  };
  const s = stormRisk(h);
  const g = hailRisk(h, s);
  if (s.level === 3) bump(3, "Riesgo de tormenta muy elevado");
  else if (s.level === 2) bump(2, "Riesgo de tormenta elevado");
  else if (s.level === 1) bump(1, "Riesgo de tormenta moderado");
  if (g.level === 3) bump(3, "Riesgo de granizo muy elevado (estimación)");
  else if (g.level === 2) bump(2, "Riesgo de granizo elevado (estimación)");
  else if (g.level === 1) bump(1, "Riesgo de granizo moderado (estimación)");
  const ri = rainIntensity(h.precip);
  if (ri === "muy-fuerte") bump(3, `Lluvia muy fuerte (${fmt(h.precip)} mm/h)`);
  else if (ri === "fuerte") bump(2, `Lluvia fuerte (${fmt(h.precip)} mm/h)`);
  else if (ri === "moderada") bump(1, `Lluvia moderada (${fmt(h.precip)} mm/h)`);
  else if ((h.precipProb ?? 0) >= 60) bump(1, `Probabilidad de lluvia ${h.precipProb}%`);
  if ((h.gusts ?? 0) >= 75) bump(3, `Ráfagas de ${Math.round(h.gusts!)} km/h`);
  else if ((h.gusts ?? 0) >= 60 || (h.wind ?? 0) >= 40) bump(2, `Viento fuerte (ráfagas ${Math.round(h.gusts ?? 0)} km/h)`);
  else if ((h.gusts ?? 0) >= 45 || (h.wind ?? 0) >= 30) bump(1, `Viento moderado a fuerte (ráfagas ${Math.round(h.gusts ?? 0)} km/h)`);
  if ((h.feels ?? h.temp ?? 0) >= 38) bump(2, `Calor extremo (sensación ${Math.round(h.feels ?? h.temp!)} °C)`);
  else if ((h.feels ?? h.temp ?? 0) >= 33) bump(1, `Calor intenso (sensación ${Math.round(h.feels ?? h.temp!)} °C)`);
  return { verdict: v, reasons };
}

/** Convierte "YYYY-MM-DDTHH:00" (hora Argentina, UTC-3) en epoch ms. */
export function localHourToEpoch(t: string): number {
  return Date.parse(`${t}:00-03:00`);
}

export function assessPlay(hours: HourPoint[], alerts: OfficialAlert[], loc: LocationId): PlayAssessment {
  const dataGaps: string[] = [];
  if (!hours.length) {
    return { verdict: 0, reasons: ["No hay horas para evaluar"], officialOverride: false, bestHours: [], hoursEvaluated: 0, dataGaps: ["Sin datos de pronóstico"] };
  }
  const per = hours.map((h) => ({ h, ...hourVerdict(h) }));
  let verdict = Math.max(...per.map((p) => p.verdict)) as Verdict;
  // Motivos ordenados por gravedad y sin repetir.
  const reasonCount = new Map<string, { n: number; v: Verdict; first: string }>();
  for (const p of per) {
    for (const r of p.reasons) {
      const key = r.replace(/\(.*\)/, "").trim();
      const prev = reasonCount.get(key);
      if (!prev) reasonCount.set(key, { n: 1, v: p.verdict, first: p.h.time.slice(11, 16) });
      else prev.n++;
    }
  }
  const reasons = [...reasonCount.entries()]
    .sort((a, b) => b[1].v - a[1].v || b[1].n - a[1].n)
    .slice(0, 4)
    .map(([k, info]) => `${k} desde las ${info.first}${info.n > 1 ? ` (${info.n} h)` : ""}`);

  if (hours.every((h) => h.cape == null)) dataGaps.push("Sin datos de inestabilidad (CAPE): el riesgo de granizo no se puede estimar");

  // Alertas oficiales: prevalecen sobre cualquier indicador favorable.
  const from = localHourToEpoch(hours[0].time);
  const to = localHourToEpoch(hours[hours.length - 1].time) + 3600_000;
  const official = alertsFor(alerts, loc, from, to);
  for (const a of official) {
    const severeStorm = a.phenomena.includes("tormenta") || a.phenomena.includes("granizo");
    let min: Verdict = 1;
    if (severeStorm) min = a.level === "amarillo" ? 2 : 3;
    else if (a.level !== "amarillo") min = 2;
    if (min > verdict) verdict = min;
    reasons.unshift(`ALERTA OFICIAL SMN ${a.level.toUpperCase()}: ${a.headline || a.event}`);
  }

  if (verdict === 0 && reasons.length === 0) reasons.push("Sin lluvia significativa, tormentas ni viento fuerte previstos");

  const bestHours = per.filter((p) => p.verdict === 0).map((p) => p.h.time.slice(11, 16));
  return { verdict, reasons, officialOverride: official.length > 0, bestHours, hoursEvaluated: hours.length, dataGaps };
}

// ----- ¿Cae granizo? (respuesta clara) ---------------------------------------
export type HailKind = "oficial" | "posible" | "poco-probable" | "no" | "sin-datos";
export interface HailAnswer {
  kind: HailKind;
  title: string;
  detail: string;
  hours: string[];
  official: OfficialAlert | null;
  nearby: OfficialAlert | null; // alerta/aviso con granizo cerca de Rosario, sin tocar la zona
}
export const HAIL_TITLE: Record<HailKind, string> = {
  oficial: "SÍ: alerta oficial de granizo",
  posible: "POSIBLE",
  "poco-probable": "POCO PROBABLE",
  no: "NO SE ESPERA",
  "sin-datos": "SIN DATOS SUFICIENTES",
};

export function hailAnswer(hours: HourPoint[], alerts: OfficialAlert[], nearby: OfficialAlert[], loc: LocationId): HailAnswer {
  const from = hours.length ? localHourToEpoch(hours[0].time) : Date.now();
  const to = hours.length ? localHourToEpoch(hours[hours.length - 1].time) + 3600_000 : Date.now();
  const official = alertsFor(alerts, loc, from, to).find((a) => a.phenomena.includes("granizo")) ?? null;
  const near =
    nearby
      .filter((a) => a.phenomena.includes("granizo"))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))[0] ?? null;
  const per = hours.map((h) => ({ t: h.time.slice(11, 16), r: hailRisk(h) }));
  const known = per.filter((p) => p.r.level != null);
  const max = known.length ? Math.max(...known.map((p) => p.r.level as number)) : null;
  const base = { official, nearby: near };

  if (official) {
    return {
      ...base,
      kind: "oficial",
      title: HAIL_TITLE.oficial,
      detail: `El SMN emitió ${official.kind === "aviso-corto-plazo" ? "un aviso" : "una alerta"} ${official.level} que menciona granizo para esta zona.`,
      hours: per.filter((p) => (p.r.level ?? 0) >= 1).map((p) => p.t),
    };
  }
  if (max == null) {
    return { ...base, kind: "sin-datos", title: HAIL_TITLE["sin-datos"], detail: "El modelo no informó los índices de inestabilidad necesarios para estimarlo.", hours: [] };
  }
  if (max >= 2) {
    return {
      ...base,
      kind: "posible",
      title: HAIL_TITLE.posible,
      detail: "Estimación propia: el modelo muestra una atmósfera muy inestable, favorable a tormentas con granizo. No es una alerta oficial.",
      hours: per.filter((p) => (p.r.level ?? 0) >= 2).map((p) => p.t),
    };
  }
  if (max === 1) {
    return {
      ...base,
      kind: "poco-probable",
      title: HAIL_TITLE["poco-probable"],
      detail: "Estimación propia: hay algo de inestabilidad, pero no suficiente para esperar granizo.",
      hours: per.filter((p) => p.r.level === 1).map((p) => p.t),
    };
  }
  return { ...base, kind: "no", title: HAIL_TITLE.no, detail: "Sin condiciones para tormentas con granizo en el pronóstico.", hours: [] };
}

// ----- Utilidades ------------------------------------------------------------
export function hoursForDay(hourly: HourPoint[], date: string, fromHour = 6, toHour = 23): HourPoint[] {
  return hourly.filter((h) => {
    if (!h.time.startsWith(date)) return false;
    const hr = Number(h.time.slice(11, 13));
    return hr >= fromHour && hr <= toHour;
  });
}

/** Horas a evaluar: para hoy desde la hora actual, para otros días 06–23. */
export function playWindow(hourly: HourPoint[], date: string, nowKey: string): HourPoint[] {
  const day = hoursForDay(hourly, date);
  if (!nowKey.startsWith(date)) return day;
  return day.filter((h) => h.time >= nowKey);
}

function fmt(n: number | null | undefined): string {
  if (n == null) return "s/d";
  return Math.abs(n) >= 100 ? String(Math.round(n)) : String(Math.round(n * 10) / 10);
}
