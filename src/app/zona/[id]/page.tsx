"use client";

import { use, useMemo, useState, useEffect } from "react";
import { notFound } from "next/navigation";
import { useData } from "@/components/DataProvider";
import { AppHeader } from "@/components/AppHeader";
import { DataGate } from "@/components/DataGate";
import { DayPicker } from "@/components/DayPicker";
import { HourlyCharts } from "@/components/HourlyCharts";
import { HourlyList } from "@/components/HourlyList";
import { PlayDetail, Disclaimer, compressHours } from "@/components/PlaySection";
import { AlertCard } from "@/components/AlertsSection";
import { HailCard } from "@/components/HailSection";
import { nowValues } from "@/components/LocationCard";
import { WeatherIcon, IconDrop, IconWind } from "@/components/Icons";
import { RiskBadge, SectionTitle, SourceTag, fmtNum } from "@/components/ui";
import { getLocation } from "@/lib/locations";
import { availableDates, buildViews } from "@/lib/derive";
import { arDate, arHourKey, fmtDay } from "@/lib/time";
import { describe, iconKind, windDirLabel } from "@/lib/weather";

export default function ZonePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const loc = getLocation(id);
  if (!loc) notFound();
  const { forecast, alerts, now } = useData();
  const today = arDate(new Date(now));
  const [date, setDate] = useState(today);
  const dates = useMemo(() => availableDates(forecast.data, now), [forecast.data, now]);
  useEffect(() => {
    if (dates.length && !dates.includes(date)) setDate(dates[0]);
  }, [dates, date]);
  const view = useMemo(() => buildViews(forecast.data, alerts.data, date, now).find((v) => v.loc.id === id), [forecast.data, alerts.data, date, now, id]);
  const nowKey = arHourKey(new Date(now));
  const isToday = date === today;
  const cur = view && isToday ? nowValues(view) : null;

  return (
    <>
      <AppHeader title={loc!.name} subtitle={`${loc!.description} · ${loc!.lat.toFixed(3)}, ${loc!.lon.toFixed(3)}`} back="/" />
      <DataGate>
        {view && (
          <>
            <div className="mt-4">
              <DayPicker dates={dates} value={date} today={today} onChange={setDate} />
            </div>

            <section className="card rise mt-3 p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-mist first-letter:uppercase">{fmtDay(date, { long: true })}</p>
                <SourceTag kind="modelo" />
              </div>
              <div className="mt-2 flex items-center gap-4">
                <WeatherIcon kind={iconKind(cur?.code ?? view.day.weatherCode)} night={cur ? !cur.isDay : false} className="h-20 w-20" />
                <div className="flex-1">
                  {cur ? (
                    <>
                      <p className="text-[11px] uppercase tracking-wider text-mist">{cur.label}</p>
                      <p className="tabular text-[64px] font-extralight leading-none tracking-tighter">{fmtNum(cur.temp)}°</p>
                    </>
                  ) : (
                    <p className="tabular text-[44px] font-light leading-none">
                      {fmtNum(view.day.tMax)}° <span className="text-mist">/ {fmtNum(view.day.tMin)}°</span>
                    </p>
                  )}
                  <p className="mt-1 text-[15px]">{describe(cur?.code ?? view.day.weatherCode)}</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[12px]">
                <Stat label="Máx / Mín" value={`${fmtNum(view.day.tMax)}° / ${fmtNum(view.day.tMin)}°`} />
                <Stat label="Lluvia máx." value={fmtNum(view.day.precipProbMax, 0, "%")} icon={<IconDrop className="h-3.5 w-3.5 text-sky-400" />} />
                <Stat label="Acumulado" value={`${fmtNum(view.day.precipSum, 1)} mm`} />
                <Stat label="Viento máx." value={`${fmtNum(view.day.windMax)} km/h`} icon={<IconWind className="h-3.5 w-3.5" />} />
                <Stat label="Ráfagas máx." value={`${fmtNum(view.day.gustsMax)} km/h`} />
                <Stat label="Dirección" value={cur ? windDirLabel(view.nowHour?.windDir ?? null) || "–" : "–"} />
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <RiskBadge risk={view.day.storm} label="Tormenta" />
                <RiskBadge risk={view.day.hail} label="Granizo" />
              </div>
              {view.day.peakRainHours.length > 0 && (
                <p className="mt-3 text-[13px] text-mist">
                  Mayor probabilidad de lluvia: <b className="text-white">{compressHours(view.day.peakRainHours)}</b>
                </p>
              )}
            </section>

            {view.day.alerts.length > 0 && (
              <>
                <SectionTitle>Alertas oficiales para esta zona</SectionTitle>
                <div className="space-y-3">
                  {view.day.alerts.map((a) => (
                    <AlertCard key={a.id + a.expires} a={a} full />
                  ))}
                </div>
              </>
            )}

            <div id="granizo" className="scroll-mt-40">
              <SectionTitle>¿Cae granizo? · {isToday ? "resto de hoy" : fmtDay(date)}</SectionTitle>
              <HailCard v={view} />
            </div>

            <div id="jugar" className="scroll-mt-40">
              <SectionTitle>¿Se puede jugar? · {isToday ? "resto de hoy" : fmtDay(date)}</SectionTitle>
              <PlayDetail v={view} />
              <Disclaimer />
            </div>

            <SectionTitle right={<SourceTag kind="modelo" />}>Evolución horaria 06–23 h</SectionTitle>
            {view.day.hours.length ? <HourlyCharts hours={view.day.hours} /> : <p className="text-sm text-mist">Sin datos horarios para esta fecha.</p>}

            <SectionTitle>Pronóstico por hora</SectionTitle>
            <HourlyList hours={view.day.hours} nowKey={nowKey} />
            <p className="mt-2 px-1 text-[11px] text-mist">Tocá una hora para ver el detalle y por qué se asigna cada nivel de riesgo.</p>
            <p className="mt-1 px-1 text-[11px] text-mist">
              Celda del modelo: {view.fc.gridLat.toFixed(3)}, {view.fc.gridLon.toFixed(3)}
              {view.fc.elevation != null ? ` · ${Math.round(view.fc.elevation)} m s.n.m.` : ""}
            </p>
          </>
        )}
      </DataGate>
    </>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-white/5 px-2 py-2">
      <p className="flex items-center justify-center gap-1 text-mist">
        {icon}
        {label}
      </p>
      <p className="tabular mt-0.5 text-[14px] font-bold">{value}</p>
    </div>
  );
}
