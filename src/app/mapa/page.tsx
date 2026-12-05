"use client";

import dynamic from "next/dynamic";
import { useData } from "@/components/DataProvider";
import { AppHeader } from "@/components/AppHeader";
import { SectionTitle, LEVEL_CLS } from "@/components/ui";
import { vigencia } from "@/components/AlertsSection";

const RadarMap = dynamic(() => import("@/components/RadarMap"), {
  ssr: false,
  loading: () => <div className="card h-[58vh] min-h-[360px] animate-pulse" />,
});

export default function MapPage() {
  const { alerts } = useData();
  const all = [...(alerts.data?.alerts ?? []), ...(alerts.data?.nearby ?? [])];
  const hail = all.filter((a) => a.phenomena.includes("granizo"));
  return (
    <>
      <AppHeader title="Radar y alertas" subtitle="Dónde está la tormenta ahora" />
      <div className="mt-4">
        <RadarMap alerts={all} />
      </div>

      <SectionTitle>Granizo informado por el SMN</SectionTitle>
      {alerts.error ? (
        <div className="card p-4 text-[13px] text-risk-orange">No se pudo consultar al SMN: no es posible confirmar alertas ni avisos de granizo.</div>
      ) : hail.length === 0 ? (
        <div className="card p-4 text-[14px]">
          <p className="font-bold text-risk-green">Ninguna alerta ni aviso oficial con granizo cerca de Rosario</p>
          <p className="mt-1 text-[12px] text-mist">Se revisan las alertas del SMN que tocan tus zonas o están a menos de 200 km.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {hail.map((a) => (
            <div key={a.id + a.expires} className="card p-3 text-[13px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${LEVEL_CLS[a.level]}`}>
                  {a.kind === "aviso-corto-plazo" ? "Aviso" : "Alerta"} {a.level}
                </span>
                <b>{a.affects.length ? "Afecta tus zonas" : `A ~${a.distanceKm} km de Rosario`}</b>
              </div>
              <p className="mt-1">{a.headline || a.event}</p>
              <p className="text-[12px] text-mist">{vigencia(a)}</p>
            </div>
          ))}
        </div>
      )}

      <SectionTitle>Cómo leer el mapa</SectionTitle>
      <div className="card space-y-2 p-4 text-[13px] leading-relaxed text-white/85">
        <p>
          <b>Radar:</b> muestra dónde está lloviendo ahora (imágenes de las últimas 2 horas, cada 10 minutos). Los colores más intensos son los núcleos
          de tormenta más fuertes, que son donde puede caer granizo. Tocá ▶ para ver hacia dónde se mueven.
        </p>
        <p>
          <b>Áreas de colores:</b> zonas oficiales del SMN. Línea continua: aviso a corto plazo (tormenta en curso, próximas horas). Línea punteada:
          alerta. Tocá un área para ver el detalle.
        </p>
        <p className="text-mist">
          El radar no puede confirmar por sí solo que esté cayendo granizo. La confirmación oficial son los avisos y alertas del SMN. Radar:
          RainViewer (uso personal), con datos de las redes de radares disponibles para la región.
        </p>
      </div>
    </>
  );
}
