"use client";

import { useState } from "react";
import type { HourPoint } from "@/lib/types";
import { hailRisk, hourVerdict, rainIntensity, RAIN_LABEL, stormRisk, RISK_LABEL } from "@/lib/risk";
import { iconKind, describe, windDirLabel } from "@/lib/weather";
import { WeatherIcon } from "./Icons";
import { RISK_DOT, fmtNum, VerdictPill, RiskBadge, SourceTag } from "./ui";

export function HourlyList({ hours, nowKey }: { hours: HourPoint[]; nowKey: string }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-[44px_30px_1fr_1fr_1fr_1.2fr_20px_20px] items-center gap-1 border-b border-line/70 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-mist">
        <span>Hora</span>
        <span />
        <span className="text-right">Temp</span>
        <span className="text-right">Lluvia</span>
        <span className="text-right">mm</span>
        <span className="text-right">Viento/ráf.</span>
        <span className="text-center" title="Tormenta">⚡</span>
        <span className="text-center" title="Granizo (estimación)">◆</span>
      </div>
      {hours.map((h) => {
        const s = stormRisk(h);
        const g = hailRisk(h, s);
        const isNow = h.time === nowKey;
        const isPast = h.time < nowKey;
        const expanded = open === h.time;
        const ri = rainIntensity(h.precip);
        return (
          <div key={h.time} className={`border-b border-line/40 last:border-0 ${isNow ? "bg-turf/10" : ""} ${isPast ? "opacity-50" : ""}`}>
            <button
              onClick={() => setOpen(expanded ? null : h.time)}
              className="grid w-full grid-cols-[44px_30px_1fr_1fr_1fr_1.2fr_20px_20px] items-center gap-1 px-3 py-2 text-left text-[13px] tabular active:bg-white/5"
            >
              <span className={`font-semibold ${isNow ? "text-turf" : ""}`}>{h.time.slice(11, 16)}</span>
              <WeatherIcon kind={iconKind(h.weatherCode)} night={!h.isDay} className="h-6 w-6" />
              <span className="text-right font-bold">{fmtNum(h.temp)}°</span>
              <span className={`text-right ${(h.precipProb ?? 0) >= 50 ? "font-bold text-sky-300" : ""}`}>{fmtNum(h.precipProb, 0, "%")}</span>
              <span className="text-right">{h.precip == null ? "–" : h.precip === 0 ? "0" : fmtNum(h.precip, 1)}</span>
              <span className="text-right">
                {fmtNum(h.wind)}/<span className={(h.gusts ?? 0) >= 45 ? "font-bold text-risk-orange" : ""}>{fmtNum(h.gusts)}</span>
              </span>
              <Dot level={s.level} />
              <Dot level={g.level} />
            </button>
            {expanded && <HourDetail h={h} storm={s} hail={g} rain={ri} />}
          </div>
        );
      })}
    </div>
  );
}

function Dot({ level }: { level: 0 | 1 | 2 | 3 | null }) {
  return (
    <span className="flex justify-center">
      <span className={`h-2.5 w-2.5 rounded-full ${level == null ? "bg-white/15" : RISK_DOT[level]} ${level === 0 ? "opacity-50" : ""}`} />
    </span>
  );
}

function HourDetail({ h, storm, hail, rain }: { h: HourPoint; storm: ReturnType<typeof stormRisk>; hail: ReturnType<typeof hailRisk>; rain: ReturnType<typeof rainIntensity> }) {
  const v = hourVerdict(h);
  return (
    <div className="space-y-2 bg-navy-950/50 px-4 pb-4 pt-2 text-[13px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{describe(h.weatherCode)}</span>
        <VerdictPill verdict={v.verdict} small />
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-mist">
        <span>Sensación: <b className="text-white">{fmtNum(h.feels)}°</b></span>
        <span>Humedad: <b className="text-white">{fmtNum(h.humidity, 0, "%")}</b></span>
        <span>Intensidad: <b className="text-white">{rain ? RAIN_LABEL[rain] : "–"}</b></span>
        <span>Viento: <b className="text-white">{fmtNum(h.wind)} km/h {windDirLabel(h.windDir)}</b></span>
        <span>CAPE: <b className="text-white">{h.cape == null ? "s/d" : `${Math.round(h.cape)} J/kg`}</b></span>
        <span>Índ. levant.: <b className="text-white">{h.liftedIndex == null ? "s/d" : fmtNum(h.liftedIndex, 1)}</b></span>
      </div>
      <div>
        <div className="flex items-center gap-2">
          <RiskBadge risk={storm} label="Tormenta" /> <SourceTag kind="estimacion" />
        </div>
        <p className="mt-1 text-[12px] text-mist">{storm.reasons.join(" · ")}</p>
      </div>
      <div>
        <div className="flex items-center gap-2">
          <RiskBadge risk={hail} label="Granizo" /> <SourceTag kind="estimacion" />
        </div>
        <p className="mt-1 text-[12px] text-mist">{hail.reasons.join(" · ")}</p>
      </div>
      <p className="text-[11px] text-mist">
        Probabilidad de tormenta eléctrica en %: Open-Meteo no la publica para esta región; se muestra un indicador estimado ({storm.level == null ? "sin datos" : RISK_LABEL[storm.level]}).
      </p>
    </div>
  );
}
