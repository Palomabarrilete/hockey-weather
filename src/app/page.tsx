"use client";

import { useMemo } from "react";
import { useData } from "@/components/DataProvider";
import { AppHeader } from "@/components/AppHeader";
import { AlertsSection } from "@/components/AlertsSection";
import { DataGate } from "@/components/DataGate";
import { LocationCard } from "@/components/LocationCard";
import { PlaySection } from "@/components/PlaySection";
import { HailSection } from "@/components/HailSection";
import { SectionTitle, SourceTag } from "@/components/ui";
import { buildViews } from "@/lib/derive";

export default function Home() {
  const { forecast, alerts, now } = useData();
  const views = useMemo(() => buildViews(forecast.data, alerts.data, null, now), [forecast.data, alerts.data, now]);
  return (
    <>
      <AppHeader />
      <AlertsSection />
      <DataGate>
        <HailSection views={views} alertsError={!!alerts.error} />
        <PlaySection views={views} />
        <SectionTitle right={<SourceTag kind="modelo" />}>Zonas</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {views.map((v, i) => (
            <LocationCard key={v.loc.id} v={v} i={i} />
          ))}
        </div>
        <p className="mt-4 px-1 text-[11px] leading-snug text-mist">
          Temperaturas y lluvia: pronóstico del modelo para hoy. Riesgo de tormenta y granizo: estimación propia para las horas que quedan del
          día. Tocá una zona para ver el pronóstico por hora y los próximos días.
        </p>
      </DataGate>
    </>
  );
}
