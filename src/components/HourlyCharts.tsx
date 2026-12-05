"use client";

import { Area, AreaChart, Bar, CartesianGrid, Cell, ComposedChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { HourPoint } from "@/lib/types";
import { hailRisk, stormRisk, RISK_LABEL } from "@/lib/risk";
import { RISK_HEX } from "./ui";

const axis = { stroke: "#94a3c4", fontSize: 11, tickLine: false, axisLine: false } as const;
const grid = <CartesianGrid stroke="#1d2c52" strokeDasharray="3 3" vertical={false} />;
const tip = {
  contentStyle: { background: "#0b1733", border: "1px solid #1d2c52", borderRadius: 12, fontSize: 12 },
  labelStyle: { color: "#94a3c4" },
  cursor: { fill: "rgba(255,255,255,0.04)" },
};

function Frame({ title, sub, children, height = 170 }: { title: string; sub?: string; children: React.ReactElement; height?: number }) {
  return (
    <div className="card p-4 pb-2">
      <div className="mb-2">
        <h3 className="text-sm font-bold">{title}</h3>
        {sub && <p className="text-[11px] text-mist">{sub}</p>}
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function HourlyCharts({ hours }: { hours: HourPoint[] }) {
  const data = hours.map((h) => {
    const s = stormRisk(h);
    const g = hailRisk(h, s);
    return {
      t: h.time.slice(11, 13),
      temp: h.temp,
      pp: h.precipProb,
      mm: h.precip,
      wind: h.wind,
      gusts: h.gusts,
      storm: s.level,
      hail: g.level,
    };
  });
  if (!data.length) return null;
  return (
    <div className="space-y-3">
      <Frame title="Lluvia y tormentas por hora" sub="Barras: prob. de lluvia (color = riesgo de tormenta) · línea: mm">
        <ComposedChart data={data} margin={{ top: 6, right: 0, left: 0, bottom: 0 }}>
          {grid}
          <XAxis dataKey="t" {...axis} interval="preserveStartEnd" />
          <YAxis yAxisId="p" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} {...axis} tickFormatter={(v) => `${v}%`} width={40} />
          <YAxis yAxisId="mm" orientation="right" {...axis} width={30} allowDecimals />
          <Tooltip
            {...tip}
            labelFormatter={(l) => `${l}:00 h`}
            formatter={(val, name) => {
              if (name === "pp") return [`${val ?? "–"}%`, "Prob. lluvia"];
              if (name === "mm") return [`${val ?? "–"} mm`, "Precipitación"];
              return [String(val), String(name)];
            }}
          />
          <Bar yAxisId="p" dataKey="pp" radius={[4, 4, 0, 0]} maxBarSize={18}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.storm != null && d.storm > 0 ? RISK_HEX[d.storm] : "#3b82f6"} fillOpacity={0.85} />
            ))}
          </Bar>
          <Line yAxisId="mm" dataKey="mm" stroke="#e2e8f0" strokeWidth={2} dot={false} type="monotone" />
        </ComposedChart>
      </Frame>

      <div className="card p-4">
        <h3 className="mb-2 text-sm font-bold">Riesgo por hora</h3>
        {(["storm", "hail"] as const).map((k) => (
          <div key={k} className="mb-2 flex items-center gap-2">
            <span className="w-16 shrink-0 text-[11px] text-mist">{k === "storm" ? "Tormenta" : "Granizo*"}</span>
            <div className="flex flex-1 gap-[2px]">
              {data.map((d) => {
                const lv = d[k];
                return (
                  <div
                    key={d.t}
                    title={`${d.t}:00 · ${lv == null ? "Sin datos suficientes" : RISK_LABEL[lv]}`}
                    className="h-5 flex-1 rounded-[3px]"
                    style={{ background: lv == null ? "rgba(255,255,255,0.08)" : RISK_HEX[lv], opacity: lv === 0 ? 0.45 : 1 }}
                  />
                );
              })}
            </div>
          </div>
        ))}
        <div className="flex justify-between pl-[72px] text-[10px] text-mist tabular">
          <span>{data[0].t}h</span>
          <span>{data[Math.floor(data.length / 2)].t}h</span>
          <span>{data[data.length - 1].t}h</span>
        </div>
        <p className="mt-2 text-[10px] text-mist">* Estimación propia basada en indicadores del modelo. Gris: sin datos suficientes.</p>
      </div>

      <Frame title="Temperatura" sub="°C">
        <AreaChart data={data} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="gT" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2bd67b" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#2bd67b" stopOpacity={0} />
            </linearGradient>
          </defs>
          {grid}
          <XAxis dataKey="t" {...axis} interval="preserveStartEnd" />
          <YAxis {...axis} domain={[(m: number) => Math.floor(m - 2), (m: number) => Math.ceil(m + 2)]} allowDecimals={false} tickFormatter={(v) => String(Math.round(v))} width={32} />
          <Tooltip {...tip} labelFormatter={(l) => `${l}:00 h`} formatter={(v) => [`${Math.round(Number(v))} °C`, "Temperatura"]} />
          <Area dataKey="temp" stroke="#2bd67b" strokeWidth={2.5} fill="url(#gT)" type="monotone" />
        </AreaChart>
      </Frame>

      <Frame title="Viento y ráfagas" sub="km/h" height={150}>
        <LineChart data={data} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
          {grid}
          <XAxis dataKey="t" {...axis} interval="preserveStartEnd" />
          <YAxis {...axis} width={32} />
          <Tooltip
            {...tip}
            labelFormatter={(l) => `${l}:00 h`}
            formatter={(v, n) => [`${v} km/h`, n === "wind" ? "Viento" : "Ráfagas"]}
          />
          <Line dataKey="wind" stroke="#cbd5f5" strokeWidth={2} dot={false} type="monotone" />
          <Line dataKey="gusts" stroke="#fb923c" strokeWidth={2} strokeDasharray="4 3" dot={false} type="monotone" />
        </LineChart>
      </Frame>
    </div>
  );
}
