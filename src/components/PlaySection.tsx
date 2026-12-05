"use client";

import Link from "next/link";
import type { LocationView } from "@/lib/derive";
import { SectionTitle, VerdictPill, VERDICT_CLS } from "./ui";
import { IconStick } from "./Icons";

export function Disclaimer() {
  return (
    <p className="mt-2 px-1 text-[11px] leading-snug text-mist">
      Evaluación orientativa basada en pronósticos. No es una autorización para jugar ni reemplaza las decisiones del club, los árbitros o las
      autoridades. Las alertas oficiales del SMN prevalecen sobre cualquier indicador favorable.
    </p>
  );
}

export function PlayDetail({ v, title }: { v: LocationView; title?: string }) {
  const p = v.day.play;
  return (
    <div className={`card rise overflow-hidden ring-1 ${VERDICT_CLS[p.verdict].split(" ").filter((c) => c.startsWith("ring")).join(" ")}`}>
      <div className={`bg-gradient-to-br p-4 ${VERDICT_CLS[p.verdict]}`}>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] opacity-80">{title ?? "¿Se puede jugar?"}</p>
        <p className="mt-1 text-2xl font-black uppercase leading-tight tracking-tight">
          <VerdictText verdict={p.verdict} />
        </p>
        {p.officialOverride && <p className="mt-1 text-xs font-bold text-white">Incluye alerta oficial del SMN para esta zona</p>}
      </div>
      <div className="p-4 pt-3">
        <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-mist">Motivos</p>
        <ul className="space-y-1 text-[14px]">
          {p.reasons.map((r) => (
            <li key={r} className="flex gap-2">
              <span className="text-mist">•</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
        {p.bestHours.length > 0 && p.verdict > 0 && (
          <p className="mt-3 text-[13px] text-mist">
            Horarios sin factores de riesgo: <span className="font-semibold text-white">{compressHours(p.bestHours)}</span>
          </p>
        )}
        {p.dataGaps.map((g) => (
          <p key={g} className="mt-2 text-[12px] text-mist">
            ⚠︎ {g}
          </p>
        ))}
      </div>
    </div>
  );
}

function VerdictText({ verdict }: { verdict: 0 | 1 | 2 | 3 }) {
  return <>{["Condiciones favorables", "Precaución", "Condiciones desfavorables", "Riesgo meteorológico alto"][verdict]}</>;
}

export function compressHours(hours: string[]): string {
  if (!hours.length) return "";
  const nums = hours.map((h) => Number(h.slice(0, 2)));
  const ranges: string[] = [];
  let start = nums[0];
  let prev = nums[0];
  for (let i = 1; i <= nums.length; i++) {
    if (nums[i] !== prev + 1) {
      const s = String(start).padStart(2, "0");
      const e = String(prev + 1).padStart(2, "0");
      ranges.push(start === prev ? `${s}–${e} h` : `${s}–${e} h`);
      start = nums[i];
    }
    prev = nums[i];
  }
  return ranges.join(", ");
}

export function PlaySection({ views }: { views: LocationView[] }) {
  return (
    <section>
      <SectionTitle>¿Se puede jugar? · resto de hoy</SectionTitle>
      <div className="card divide-y divide-line/70">
        {views.map((v) => (
          <Link key={v.loc.id} href={`/zona/${v.loc.id}#jugar`} className="flex items-center gap-3 px-4 py-3 active:bg-white/5">
            <IconStick className="h-5 w-5 text-turf" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{v.loc.name}</p>
              <p className="truncate text-xs text-mist">{v.day.play.reasons[0]}</p>
            </div>
            <VerdictPill verdict={v.day.play.verdict} small />
          </Link>
        ))}
      </div>
      <Disclaimer />
    </section>
  );
}
