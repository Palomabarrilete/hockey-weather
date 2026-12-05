"use client";

import { useEffect, useMemo, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useData } from "@/components/DataProvider";
import { AppHeader } from "@/components/AppHeader";
import { DataGate } from "@/components/DataGate";
import { DayPicker } from "@/components/DayPicker";
import { nowValues } from "@/components/LocationCard";
import { SectionTitle, SourceTag, fmtNum, LEVEL_CLS, RISK_HEX } from "@/components/ui";
import { RISK_LABEL, type RiskLevel, type Verdict } from "@/lib/risk";
import { Disclaimer } from "@/components/PlaySection";
import { availableDates, buildViews, type LocationView } from "@/lib/derive";
import { arDate } from "@/lib/time";

const COLORS = ["#2bd67b", "#60a5fa", "#f472b6"];

export default function ComparePage() {
  const { forecast, alerts, now } = useData();
  const today = arDate(new Date(now));
  const [date, setDate] = useState(today);
  const dates = useMemo(() => availableDates(forecast.data, now), [forecast.data, now]);
  useEffect(() => {
    if (dates.length && !dates.includes(date)) setDate(dates[0]);
  }, [dates, date]);
  const views = useMemo(() => buildViews(forecast.data, alerts.data, date, now), [forecast.data, alerts.data, date, now]);
  const isToday = date === today;

  type Row = { label: string; render: (v: LocationView) => React.ReactNode; score?: (v: LocationView) => number | null };
  const rows: Row[] = [
    ...(isToday ? [{ label: "Temperatura actual", render: (v: LocationView) => `${fmtNum(nowValues(v)?.temp)}°` }] : []),
    { label: "Máx / Mín", render: (v) => `${fmtNum(v.day.tMax)}° / ${fmtNum(v.day.tMin)}°` },
    { label: "Prob. lluvia máx.", render: (v) => fmtNum(v.day.precipProbMax, 0, "%"), score: (v) => v.day.precipProbMax },
    { label: "Lluvia acumulada", render: (v) => `${fmtNum(v.day.precipSum, 1)} mm`, score: (v) => v.day.precipSum },
    { label: "Riesgo tormenta", render: (v) => <RiskCell level={v.day.storm.level} />, score: (v) => v.day.storm.level },
    { label: "Riesgo granizo*", render: (v) => <RiskCell level={v.day.hail.level} />, score: (v) => v.day.hail.level },
    { label: "Viento máx.", render: (v) => `${fmtNum(v.day.windMax)} km/h`, score: (v) => v.day.windMax },
    { label: "Ráfagas máx.", render: (v) => `${fmtNum(v.day.gustsMax)} km/h`, score: (v) => v.day.gustsMax },
    {
      label: "Alertas SMN",
      render: (v) =>
        v.day.alerts.length ? (
          <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${LEVEL_CLS[v.day.alerts[0].level]}`}>{v.day.alerts[0].level}</span>
        ) : alerts.error ? (
          <span className="text-mist">s/d</span>
        ) : (
          <span className="text-risk-green">Ninguna</span>
        ),
      score: (v) => (v.day.alerts.length ? 1 : 0),
    },
    { label: "¿Se puede jugar?", render: (v) => <VerdictShort verdict={v.day.play.verdict} />, score: (v) => v.day.play.verdict },
  ];

  const chart = useMemo(() => {
    if (!views.length) return [];
    return views[0].day.hours.map((h, i) => {
      const o: Record<string, number | string | null> = { t: h.time.slice(11, 13) };
      views.forEach((v) => (o[v.loc.id] = v.day.hours[i]?.precipProb ?? null));
      return o;
    });
  }, [views]);

  return (
    <>
      <AppHeader title="Comparar zonas" subtitle="Alberdi · Rosario · Tío Rolo" />
      <DataGate>
        <div className="mt-4">
          <DayPicker dates={dates} value={date} today={today} onChange={setDate} />
        </div>
        <div className="card mt-3 overflow-hidden">
          <div className="grid grid-cols-[1.15fr_1fr_1fr_1fr] border-b border-line/70 bg-white/[0.03] text-[13px] font-bold">
            <span className="px-3 py-3 text-[11px] font-semibold uppercase tracking-wide text-mist">{isToday ? "Hoy" : date.slice(5).split("-").reverse().join("/")}</span>
            {views.map((v, i) => (
              <span key={v.loc.id} className="px-1 py-3 text-center">
                <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: COLORS[i] }} />
                {v.loc.short}
              </span>
            ))}
          </div>
          {rows.map((r) => {
            const scores = r.score ? views.map((v) => r.score!(v)) : [];
            const valid = scores.filter((s): s is number => s != null);
            const differs = valid.length > 1 && Math.max(...valid) !== Math.min(...valid);
            return (
              <div key={r.label} className="grid grid-cols-[1.15fr_1fr_1fr_1fr] items-center border-b border-line/40 text-[13px] last:border-0">
                <span className="px-3 py-2.5 text-mist">{r.label}</span>
                {views.map((v, i) => {
                  const s = scores[i];
                  const best = differs && s === Math.min(...valid);
                  const worst = differs && s === Math.max(...valid);
                  return (
                    <span
                      key={v.loc.id}
                      className={`tabular mx-0.5 my-1 flex min-w-0 justify-center break-words rounded-lg px-1 py-1.5 text-center font-semibold ${
                        best ? "bg-risk-green/10 ring-1 ring-risk-green/30" : worst ? "bg-risk-orange/10 ring-1 ring-risk-orange/30" : ""
                      }`}
                    >
                      {r.render(v)}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
        <p className="mt-2 px-1 text-[11px] text-mist">
          Verde: zona con mejores condiciones en ese indicador · Naranja: peores. * Estimación propia. Los valores de tormenta, granizo y ¿se puede
          jugar? de hoy consideran sólo las horas que faltan.
        </p>

        <SectionTitle right={<SourceTag kind="modelo" />}>Probabilidad de lluvia por hora</SectionTitle>
        <div className="card p-4 pb-2" style={{ height: 230 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chart} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#1d2c52" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="t" stroke="#94a3c4" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} stroke="#94a3c4" fontSize={11} tickLine={false} axisLine={false} width={40} />
              <Tooltip
                contentStyle={{ background: "#0b1733", border: "1px solid #1d2c52", borderRadius: 12, fontSize: 12 }}
                labelFormatter={(l) => `${l}:00 h`}
                formatter={(val, name) => [`${val ?? "–"}%`, views.find((v) => v.loc.id === name)?.loc.name ?? String(name)]}
              />
              <Legend formatter={(n) => views.find((v) => v.loc.id === n)?.loc.name ?? n} wrapperStyle={{ fontSize: 12 }} />
              {views.map((v, i) => (
                <Line key={v.loc.id} dataKey={v.loc.id} stroke={COLORS[i]} strokeWidth={2.2} dot={false} type="monotone" />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <Disclaimer />
      </DataGate>
    </>
  );
}

function RiskCell({ level }: { level: RiskLevel | null }) {
  if (level == null) return <span className="text-[12px] font-medium text-mist">Sin datos</span>;
  return (
    <span className="text-[12px] font-bold leading-tight" style={{ color: RISK_HEX[level] }}>
      {RISK_LABEL[level]}
    </span>
  );
}

const SHORT = ["Favorable", "Precaución", "Desfavorable", "Riesgo alto"];
function VerdictShort({ verdict }: { verdict: Verdict }) {
  return (
    <span className="text-[12px] font-extrabold uppercase leading-tight" style={{ color: RISK_HEX[verdict] }}>
      {SHORT[verdict]}
    </span>
  );
}
