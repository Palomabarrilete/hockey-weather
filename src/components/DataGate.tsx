"use client";

import { useData } from "./DataProvider";
import { minutesSince, fmtDateTime } from "@/lib/time";
import { FORECAST_STALE_MIN } from "@/lib/derive";

/** Estados de carga / error / datos viejos del pronóstico. */
export function DataGate({ children }: { children: React.ReactNode }) {
  const { forecast, now, refresh, loading } = useData();
  if (!forecast.data) {
    if (forecast.error) {
      return (
        <div className="card mt-6 p-5 text-center">
          <p className="text-lg font-bold text-risk-orange">No se pudo obtener el pronóstico</p>
          <p className="mt-1 text-sm text-mist">{forecast.error}. No se muestran datos para no presentar información inexistente.</p>
          <button onClick={refresh} disabled={loading} className="mt-4 rounded-full bg-turf px-5 py-2 font-bold text-navy-950">
            Reintentar
          </button>
        </div>
      );
    }
    return (
      <div className="mt-6 space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card h-48 animate-pulse" />
        ))}
      </div>
    );
  }
  const age = minutesSince(forecast.data.fetchedAt, now) ?? 0;
  const stale = age > FORECAST_STALE_MIN;
  return (
    <>
      {(stale || forecast.fromCache) && (
        <div
          className={`mt-3 rounded-xl px-3 py-2 text-[12px] ${stale ? "bg-risk-orange/15 text-risk-orange ring-1 ring-risk-orange/30" : "bg-white/5 text-mist"}`}
        >
          {stale
            ? `DATOS DESACTUALIZADOS: pronóstico obtenido el ${fmtDateTime(forecast.data.fetchedAt)}. ${forecast.error ? `${forecast.error}.` : "Actualizando…"}`
            : `Mostrando datos guardados (${fmtDateTime(forecast.data.fetchedAt)}) mientras se actualiza…`}
        </div>
      )}
      {children}
    </>
  );
}
