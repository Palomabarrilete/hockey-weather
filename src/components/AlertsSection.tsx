"use client";

import Link from "next/link";
import { useData } from "./DataProvider";
import { LEVEL_CLS, LEVEL_BORDER, SectionTitle, SourceTag } from "./ui";
import { IconAlert } from "./Icons";
import { fmtDateTime, fmtTime } from "@/lib/time";
import { LOCATIONS } from "@/lib/locations";
import type { OfficialAlert } from "@/lib/types";

const PHEN_LABEL: Record<string, string> = {
  tormenta: "Tormentas",
  granizo: "Granizo",
  lluvia: "Lluvias",
  viento: "Viento",
  calor: "Calor extremo",
  frio: "Frío extremo",
  niebla: "Niebla",
  nieve: "Nevadas",
  otro: "Otro fenómeno",
};

export function vigencia(a: OfficialAlert): string {
  const now = Date.now();
  const on = a.onset ? Date.parse(a.onset) : null;
  const ex = a.expires ? fmtDateTime(a.expires) : "sin fecha de fin informada";
  if (on && on > now) return `Desde ${fmtDateTime(a.onset!)} hasta ${ex}`;
  return `Vigente hasta ${ex}`;
}

export function AlertCard({ a, full = false }: { a: OfficialAlert; full?: boolean }) {
  const isActive = !a.onset || Date.parse(a.onset) <= Date.now();
  return (
    <article className={`card rise border-l-4 ${LEVEL_BORDER[a.level]} p-4`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold uppercase ${LEVEL_CLS[a.level]}`}>
          {a.kind === "aviso-corto-plazo" ? "Aviso" : "Alerta"} {a.level}
        </span>
        <SourceTag kind="oficial" />
        <span className={`text-[11px] font-semibold ${isActive ? "text-risk-red" : "text-mist"}`}>{isActive ? "● EN CURSO" : "PRÓXIMA"}</span>
      </div>
      <h3 className="mt-2 text-[17px] font-bold leading-snug">{a.headline || a.event}</h3>
      <p className="mt-1 text-[13px] text-mist">
        {a.phenomena.map((p) => PHEN_LABEL[p]).join(" · ")} · {vigencia(a)}
      </p>
      <p className="mt-1 text-[13px]">
        <span className="text-mist">Zonas de la app afectadas: </span>
        <span className="font-semibold">{LOCATIONS.filter((l) => a.affects.includes(l.id)).map((l) => l.name).join(", ")}</span>
      </p>
      {full && (
        <>
          {a.areaDesc && <p className="mt-1 text-[13px] text-mist">Área oficial: {a.areaDesc}</p>}
          {a.description && a.description !== a.headline && <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-white/90">{a.description}</p>}
          {a.instruction && (
            <div className="mt-3 rounded-xl bg-white/5 p-3">
              <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-mist">Recomendaciones oficiales</p>
              <p className="whitespace-pre-line text-[13px] leading-relaxed text-white/85">{a.instruction}</p>
            </div>
          )}
          <p className="mt-3 text-[11px] text-mist">
            Emitida {a.sent ? fmtDateTime(a.sent) : "–"} ·{" "}
            <a href={a.capUrl} target="_blank" rel="noreferrer" className="underline">
              documento CAP oficial
            </a>{" "}
            ·{" "}
            <a href={a.web} target="_blank" rel="noreferrer" className="underline">
              smn.gob.ar/alertas
            </a>
          </p>
        </>
      )}
    </article>
  );
}

export function AlertsSection() {
  const { alerts } = useData();
  const list = alerts.data?.alerts ?? [];
  return (
    <section>
      <SectionTitle right={list.length > 0 ? <Link href="/alertas" className="text-xs font-semibold text-turf">Ver detalle</Link> : null}>
        Alertas activas
      </SectionTitle>
      {alerts.error && (
        <div className="card mb-3 border-risk-orange/50 p-4 text-[14px]">
          <p className="flex items-center gap-2 font-bold text-risk-orange">
            <IconAlert className="h-5 w-5" /> No se pudo consultar al SMN
          </p>
          <p className="mt-1 text-mist">
            {alerts.error}. No es posible confirmar si hay alertas vigentes.{" "}
            {alerts.data && <>Se muestra la última consulta exitosa ({fmtTime(alerts.data.fetchedAt)}). </>}
            Verificá en{" "}
            <a className="underline" href="https://www.smn.gob.ar/alertas" target="_blank" rel="noreferrer">
              smn.gob.ar/alertas
            </a>
            .
          </p>
        </div>
      )}
      {!alerts.data && !alerts.error && <div className="card h-20 animate-pulse" />}
      {alerts.data && list.length === 0 && !alerts.error && (
        <div className="card rise flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-risk-green/15 text-risk-green">✓</span>
          <div>
            <p className="text-[15px] font-extrabold tracking-wide text-risk-green">SIN ALERTAS OFICIALES ACTIVAS</p>
            <p className="text-xs text-mist">Para Alberdi, Rosario y Tío Rolo · Fuente: SMN (CAP) · {fmtTime(alerts.data.fetchedAt)}</p>
          </div>
        </div>
      )}
      <div className="space-y-3">
        {list.map((a) => (
          <AlertCard key={`${a.id}-${a.expires}`} a={a} />
        ))}
      </div>
    </section>
  );
}
