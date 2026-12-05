"use client";

import Link from "next/link";
import type { LocationView } from "@/lib/derive";
import { describe, iconKind } from "@/lib/weather";
import { WeatherIcon, IconChevron, IconDrop, IconWind } from "./Icons";
import { RiskBadge, VerdictPill, fmtNum, LEVEL_CLS } from "./ui";

export function nowValues(v: LocationView) {
  if (v.currentIsFresh && v.fc.current) {
    const c = v.fc.current;
    return { temp: c.temp, code: c.weatherCode, wind: c.wind, gusts: c.gusts, isDay: c.isDay, label: "Ahora" };
  }
  const h = v.nowHour;
  if (h) return { temp: h.temp, code: h.weatherCode, wind: h.wind, gusts: h.gusts, isDay: h.isDay, label: "Esta hora" };
  return null;
}

export function LocationCard({ v, i }: { v: LocationView; i: number }) {
  const now = nowValues(v);
  const d = v.day;
  const topAlert = d.alerts[0];
  return (
    <Link href={`/zona/${v.loc.id}`} className="card rise block p-4 active:scale-[0.99]" style={{ animationDelay: `${i * 70}ms` }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-extrabold tracking-tight">{v.loc.name}</h3>
          <p className="truncate text-xs text-mist">{v.loc.description}</p>
        </div>
        <IconChevron className="mt-1 h-5 w-5 shrink-0 text-mist" />
      </div>

      <div className="mt-2 flex items-center gap-3">
        <WeatherIcon kind={iconKind(now?.code ?? d.weatherCode)} night={now ? !now.isDay : false} className="h-16 w-16 shrink-0" />
        <div className="flex-1">
          <div className="flex items-baseline gap-1">
            <span className="tabular text-[56px] font-light leading-none tracking-tighter">{fmtNum(now?.temp)}</span>
            <span className="text-2xl font-light text-mist">°</span>
          </div>
          <p className="text-[13px] text-white/85">{describe(now?.code ?? d.weatherCode)}</p>
        </div>
        <div className="text-right text-[13px] tabular">
          <p>
            <span className="text-mist">Máx </span>
            <span className="font-bold">{fmtNum(d.tMax)}°</span>
          </p>
          <p>
            <span className="text-mist">Mín </span>
            <span className="font-bold">{fmtNum(d.tMin)}°</span>
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
        <div className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
          <IconDrop className="h-4 w-4 text-sky-400" />
          <span className="text-mist">Lluvia</span>
          <span className="ml-auto font-bold tabular">{fmtNum(d.precipProbMax, 0, "%")}</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
          <IconWind className="h-4 w-4 text-mist" />
          <span className="text-mist">Ráfagas</span>
          <span className="ml-auto font-bold tabular">{fmtNum(d.gustsMax)} km/h</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <RiskBadge risk={d.storm} label="Tormenta" />
        <RiskBadge risk={d.hail} label="Granizo" compact />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-3">
        {topAlert ? (
          <span className={`truncate rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${LEVEL_CLS[topAlert.level]}`}>
            Alerta {topAlert.level} · {topAlert.event}
          </span>
        ) : (
          <span className="text-[11px] font-semibold text-mist">Sin alertas oficiales para hoy</span>
        )}
        <VerdictPill verdict={d.play.verdict} small />
      </div>
    </Link>
  );
}
