"use client";

import Link from "next/link";
import type { LocationView } from "@/lib/derive";
import { hailRisk, RISK_LABEL, type HailKind } from "@/lib/risk";
import { RISK_HEX } from "./ui";
import { SectionTitle, SourceTag } from "./ui";
import { IconHail } from "./Icons";
import { compressHours } from "./PlaySection";

export const HAIL_CLS: Record<HailKind, string> = {
  oficial: "bg-risk-red text-white",
  posible: "bg-risk-orange text-navy-950",
  "poco-probable": "bg-risk-yellow/20 text-risk-yellow ring-1 ring-risk-yellow/40",
  no: "bg-risk-green/15 text-risk-green ring-1 ring-risk-green/30",
  "sin-datos": "bg-white/10 text-mist",
};
const SHORT: Record<HailKind, string> = {
  oficial: "SÍ · ALERTA SMN",
  posible: "POSIBLE",
  "poco-probable": "POCO PROBABLE",
  no: "NO SE ESPERA",
  "sin-datos": "SIN DATOS",
};

export function HailPill({ kind }: { kind: HailKind }) {
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold tracking-wide ${HAIL_CLS[kind]}`}>{SHORT[kind]}</span>;
}

/** Bloque "¿Cae granizo?" del inicio: una línea por zona. */
export function HailSection({ views, alertsError }: { views: LocationView[]; alertsError: boolean }) {
  const near = views.map((v) => v.day.hailAnswer.nearby).find(Boolean);
  return (
    <section>
      <SectionTitle right={<Link href="/mapa" className="text-xs font-semibold text-turf">Ver en el mapa</Link>}>¿Cae granizo? · resto de hoy</SectionTitle>
      <div className="card divide-y divide-line/70">
        {views.map((v) => {
          const h = v.day.hailAnswer;
          return (
            <Link key={v.loc.id} href={`/zona/${v.loc.id}#granizo`} className="flex items-center gap-3 px-4 py-3 active:bg-white/5">
              <IconHail className={`h-5 w-5 ${h.kind === "oficial" || h.kind === "posible" ? "text-risk-orange" : "text-mist"}`} />
              <div className="min-w-0 flex-1">
                <p className="font-bold">{v.loc.name}</p>
                <p className="truncate text-xs text-mist">
                  {h.kind === "oficial"
                    ? `Alerta oficial ${h.official?.level}`
                    : h.kind === "posible" || h.kind === "poco-probable"
                      ? `Estimación · ${compressHours(h.hours)}`
                      : h.kind === "no"
                        ? "Atmósfera sin condiciones para granizo"
                        : "Faltan datos del modelo"}
                </p>
              </div>
              <HailPill kind={h.kind} />
            </Link>
          );
        })}
      </div>
      {near && (
        <Link href="/mapa" className="card mt-2 flex items-center gap-3 border-risk-orange/50 p-3 text-[13px]">
          <IconHail className="h-5 w-5 text-risk-orange" />
          <span className="flex-1">
            <b>Granizo cerca:</b> {near.kind === "aviso-corto-plazo" ? "aviso" : "alerta"} {near.level} del SMN a ~{near.distanceKm} km de Rosario, sin
            tocar tus zonas por ahora.
          </span>
          <span className="font-semibold text-turf">Mapa ›</span>
        </Link>
      )}
      <p className="mt-2 px-1 text-[11px] leading-snug text-mist">
        &quot;SÍ&quot; sólo cuando hay una alerta o aviso oficial del SMN que menciona granizo para la zona. &quot;Posible&quot; y &quot;Poco probable&quot; son
        estimaciones propias a partir del modelo, nunca porcentajes.{alertsError ? " Las alertas del SMN no se pudieron consultar." : ""}
      </p>
    </section>
  );
}

/** Tarjeta de granizo en la pantalla de una zona. */
export function HailCard({ v }: { v: LocationView }) {
  const h = v.day.hailAnswer;
  return (
    <div className="card rise p-4">
      <div className="flex flex-wrap items-center gap-2">
        <IconHail className="h-6 w-6 text-mist" />
        <p className="text-xl font-black tracking-tight">{h.title}</p>
      </div>
      <div className="mt-1">
        <SourceTag kind={h.kind === "oficial" ? "oficial" : "estimacion"} />
      </div>
      <p className="mt-2 text-[14px] text-white/90">{h.detail}</p>
      {h.hours.length > 0 && (
        <p className="mt-1 text-[13px] text-mist">
          Horarios con señal en el modelo: <b className="text-white">{compressHours(h.hours)}</b>
        </p>
      )}
      {h.nearby && h.kind !== "oficial" && (
        <p className="mt-2 text-[13px] text-risk-orange">
          Hay {h.nearby.kind === "aviso-corto-plazo" ? "un aviso" : "una alerta"} del SMN con granizo a ~{h.nearby.distanceKm} km de Rosario.
        </p>
      )}
      <HailByHour v={v} />
      <Link href="/mapa" className="mt-3 inline-block rounded-full bg-turf/15 px-4 py-2 text-[13px] font-bold text-turf ring-1 ring-turf/30">
        Ver dónde está: radar en vivo y áreas del SMN
      </Link>
    </div>
  );
}

/** Granizo hora por hora (estimación por niveles, sin porcentajes). */
function HailByHour({ v }: { v: LocationView }) {
  const rows = v.day.hours.map((h) => ({ t: h.time.slice(11, 13), r: hailRisk(h), cape: h.cape, li: h.liftedIndex }));
  if (!rows.length) return null;
  const flagged = rows.filter((x) => (x.r.level ?? 0) >= 1);
  return (
    <div className="mt-4">
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-mist">Granizo hora por hora (06–23 h)</p>
      <div className="grid grid-cols-6 gap-1">
        {rows.map((x) => (
          <div
            key={x.t}
            className="rounded-md py-1 text-center text-[11px] font-bold tabular"
            style={{
              background: x.r.level == null ? "rgba(255,255,255,0.08)" : RISK_HEX[x.r.level] + (x.r.level === 0 ? "33" : "dd"),
              color: x.r.level == null || x.r.level === 0 ? "#cbd5f5" : "#040915",
            }}
            title={x.r.level == null ? "Sin datos suficientes" : RISK_LABEL[x.r.level]}
          >
            {x.t}h
            <div className="text-[9px] font-semibold opacity-90">{x.r.level == null ? "s/d" : RISK_LABEL[x.r.level]}</div>
          </div>
        ))}
      </div>
      {flagged.length > 0 ? (
        <ul className="mt-3 space-y-1.5 text-[13px]">
          {flagged.map((x) => (
            <li key={x.t} className="flex gap-2">
              <b className="w-12 shrink-0 tabular">{x.t}:00</b>
              <span className="w-24 shrink-0 font-bold" style={{ color: RISK_HEX[x.r.level!] }}>
                {RISK_LABEL[x.r.level!]}
              </span>
              <span className="text-mist">{x.r.reasons.filter((r) => !r.startsWith("Estimación")).join(" · ")}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[12px] text-mist">Ninguna hora con señal de granizo en el modelo para este día.</p>
      )}
      <p className="mt-2 text-[11px] text-mist">
        Niveles calculados con la energía de tormenta (CAPE), el índice de levantamiento y la altura de la isoterma de 0 °C del modelo. No existe
        un pronóstico público de porcentaje de granizo para Rosario, por eso no se muestra un %. Detalle del cálculo en Fuentes.
      </p>
    </div>
  );
}
