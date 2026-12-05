"use client";

import { useData } from "@/components/DataProvider";
import { AppHeader } from "@/components/AppHeader";
import { AlertCard, AlertsSection } from "@/components/AlertsSection";
import { SectionTitle } from "@/components/ui";
import { fmtDateTime } from "@/lib/time";

export default function AlertsPage() {
  const { alerts } = useData();
  const list = alerts.data?.alerts ?? [];
  return (
    <>
      <AppHeader title="Alertas oficiales" subtitle="Servicio Meteorológico Nacional (SMN)" />
      {list.length === 0 ? (
        <AlertsSection />
      ) : (
        <>
          <SectionTitle>Vigentes y próximas · {list.length}</SectionTitle>
          <div className="space-y-3">
            {list.map((a) => (
              <AlertCard key={a.id + a.expires} a={a} full />
            ))}
          </div>
        </>
      )}

      <SectionTitle>Alerta oficial ≠ pronóstico</SectionTitle>
      <div className="card space-y-2 p-4 text-[13px] leading-relaxed text-white/85">
        <p>
          Esta pantalla muestra únicamente <b>alertas y avisos emitidos por el SMN</b>. Un pronóstico de lluvia o un indicador de riesgo calculado por
          la app <b>no es una alerta oficial</b>.
        </p>
        <p>
          Se consultan las <b>alertas</b> (amarilla, naranja, roja) y los <b>avisos a corto plazo</b> por tormentas, publicados por el SMN en formato
          CAP. La app verifica si las coordenadas de cada zona quedan dentro del polígono oficial de cada alerta.
        </p>
        <p>
          Niveles: <b className="text-risk-yellow">Amarillo</b> fenómenos potencialmente peligrosos · <b className="text-risk-orange">Naranja</b>{" "}
          fenómenos peligrosos · <b className="text-risk-red">Rojo</b> fenómenos excepcionales.
        </p>
      </div>

      <SectionTitle>Estado de las fuentes</SectionTitle>
      <div className="card divide-y divide-line/60 text-[13px]">
        {(alerts.data?.sources ?? []).map((s) => (
          <div key={s.url} className="flex items-start gap-3 p-3">
            <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${s.ok ? "bg-risk-green" : "bg-risk-red"}`} />
            <div className="min-w-0">
              <p className="font-semibold">{s.name}</p>
              <p className="truncate text-[11px] text-mist">{s.url}</p>
              <p className="text-[12px] text-mist">
                {s.ok ? `Respondió · ${s.totalItems ?? 0} publicados, ${s.items ?? 0} revisados para la región` : `No responde: ${s.error}`}
                {s.ok && s.error ? ` · ${s.error}` : ""}
              </p>
            </div>
          </div>
        ))}
        {alerts.data && <p className="p-3 text-[11px] text-mist">Última consulta: {fmtDateTime(alerts.data.fetchedAt)}</p>}
        {!alerts.data && <p className="p-3 text-mist">{alerts.error ?? "Consultando…"}</p>}
      </div>
    </>
  );
}
