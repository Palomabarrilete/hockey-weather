"use client";

import Link from "next/link";
import { useData } from "./DataProvider";
import { IconRefresh, IconBack } from "./Icons";
import { AR_TZ, fmtTime, minutesSince } from "@/lib/time";
import { FORECAST_STALE_MIN, ALERTS_STALE_MIN } from "@/lib/derive";

function Clock({ now }: { now: number }) {
  const d = new Date(now);
  const date = new Intl.DateTimeFormat("es-AR", { timeZone: AR_TZ, weekday: "long", day: "numeric", month: "long" }).format(d);
  return (
    <div className="text-[13px] text-mist">
      <span suppressHydrationWarning>{date.charAt(0).toUpperCase() + date.slice(1)}</span> · <span suppressHydrationWarning className="tabular font-semibold text-white">{fmtTime(d)}</span>{" "}
      <span className="opacity-70">Rosario</span>
    </div>
  );
}

export function StatusLine() {
  const { forecast, alerts, loading, now, online } = useData();
  const fAge = minutesSince(forecast.data?.fetchedAt, now);
  const aAge = minutesSince(alerts.data?.fetchedAt, now);
  const fStale = fAge == null || fAge > FORECAST_STALE_MIN;
  const items: { label: string; ok: boolean; warn?: boolean; text: string }[] = [
    {
      label: "Pronóstico",
      ok: !!forecast.data && !forecast.error && !fStale,
      warn: !!forecast.data && (!!forecast.error || fStale),
      text: forecast.data
        ? `${fmtTime(forecast.data.fetchedAt)}${forecast.error ? " · Open-Meteo no responde" : fStale ? " · desactualizado" : ""}`
        : forecast.error ?? "cargando…",
    },
    {
      label: "Alertas SMN",
      ok: !!alerts.data && !alerts.error && (aAge ?? 999) <= ALERTS_STALE_MIN,
      warn: !!alerts.data && (!!alerts.error || (aAge ?? 999) > ALERTS_STALE_MIN),
      text: alerts.error ? "SMN no responde" : alerts.data ? fmtTime(alerts.data.fetchedAt) : "cargando…",
    },
  ];
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-mist">
      {!online && <span className="font-semibold text-risk-orange">Sin conexión</span>}
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          <span
            className={`h-2 w-2 rounded-full ${loading ? "bg-sky-400 pulse-dot" : it.ok ? "bg-risk-green" : it.warn ? "bg-risk-orange" : "bg-risk-red"}`}
          />
          {it.label}: <span className="tabular text-white/85">{it.text}</span>
        </span>
      ))}
    </div>
  );
}

export function AppHeader({ title, back, subtitle }: { title?: string; back?: string; subtitle?: string }) {
  const { refresh, loading, now } = useData();
  return (
    <header className="safe-top sticky top-0 z-30 -mx-4 border-b border-line/60 bg-navy-950/80 px-4 pb-3 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        {back && (
          <Link href={back} aria-label="Volver" className="-ml-1 grid h-10 w-10 place-items-center rounded-full bg-white/5 active:bg-white/10">
            <IconBack className="h-5 w-5" />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          {title ? (
            <>
              <h1 className="truncate text-xl font-extrabold tracking-tight">{title}</h1>
              {subtitle && <p className="truncate text-xs text-mist">{subtitle}</p>}
            </>
          ) : (
            <>
              <h1 className="flex items-center gap-2 text-[22px] font-black tracking-tight">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-turf text-navy-950">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                    <path d="M14 3l-6 14a3 3 0 0 1-5 0" />
                    <circle cx="18.5" cy="18" r="2.2" fill="currentColor" />
                  </svg>
                </span>
                HOCKEY <span className="text-turf">WEATHER</span>
              </h1>
              <Clock now={now} />
            </>
          )}
        </div>
        <button
          onClick={() => refresh()}
          disabled={loading}
          aria-label="Actualizar datos"
          className="grid h-10 w-10 place-items-center rounded-full bg-turf/15 text-turf ring-1 ring-turf/30 active:scale-95 disabled:opacity-70"
        >
          <IconRefresh className={`h-5 w-5 ${loading ? "spin" : ""}`} />
        </button>
      </div>
      <div className="mt-2">
        <StatusLine />
      </div>
    </header>
  );
}
