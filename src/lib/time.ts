export const AR_TZ = "America/Argentina/Buenos_Aires";

function parts(d: Date) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: AR_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const o: Record<string, string> = {};
  for (const p of f.formatToParts(d)) o[p.type] = p.value;
  return o;
}

/** Fecha local de Argentina en formato YYYY-MM-DD */
export function arDate(d: Date = new Date()): string {
  const p = parts(d);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Hora local de Argentina en formato YYYY-MM-DDTHH:00 (formato de Open-Meteo) */
export function arHourKey(d: Date = new Date()): string {
  const p = parts(d);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:00`;
}

export function fmtTime(iso: string | number | Date): string {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: AR_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

export function fmtDateTime(iso: string | number | Date): string {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: AR_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

/** "2026-12-05" -> "sáb 5 dic" (la fecha se interpreta como fecha civil, sin zona) */
export function fmtDay(ymd: string, opts: { long?: boolean } = {}): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "UTC",
    weekday: opts.long ? "long" : "short",
    day: "numeric",
    month: opts.long ? "long" : "short",
  }).format(date);
}

export function dayLabel(ymd: string, today: string): string {
  if (ymd === today) return "Hoy";
  const [y, m, d] = today.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + 1));
  const tomorrow = t.toISOString().slice(0, 10);
  if (ymd === tomorrow) return "Mañana";
  return fmtDay(ymd);
}

/** Minutos transcurridos desde un ISO timestamp */
export function minutesSince(iso: string | null | undefined, now = Date.now()): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return Math.round((now - t) / 60000);
}
