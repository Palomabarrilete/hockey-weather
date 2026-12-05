import type { Risk, RiskLevel, Verdict } from "@/lib/risk";
import { RISK_LABEL, VERDICT_LABEL } from "@/lib/risk";
import type { AlertLevel } from "@/lib/types";

export const RISK_CLS: Record<RiskLevel, string> = {
  0: "bg-risk-green/15 text-risk-green ring-risk-green/30",
  1: "bg-risk-yellow/15 text-risk-yellow ring-risk-yellow/30",
  2: "bg-risk-orange/15 text-risk-orange ring-risk-orange/30",
  3: "bg-risk-red/15 text-risk-red ring-risk-red/40",
};
export const RISK_DOT: Record<RiskLevel, string> = {
  0: "bg-risk-green",
  1: "bg-risk-yellow",
  2: "bg-risk-orange",
  3: "bg-risk-red",
};
export const RISK_HEX: Record<RiskLevel, string> = { 0: "#2bd67b", 1: "#facc15", 2: "#fb923c", 3: "#f43f5e" };

export const LEVEL_CLS: Record<AlertLevel, string> = {
  amarillo: "bg-risk-yellow text-navy-950",
  naranja: "bg-risk-orange text-navy-950",
  rojo: "bg-risk-red text-white",
};
export const LEVEL_BORDER: Record<AlertLevel, string> = {
  amarillo: "border-risk-yellow/60",
  naranja: "border-risk-orange/70",
  rojo: "border-risk-red/80",
};

export function RiskBadge({ risk, label, compact = false }: { risk: Risk; label?: string; compact?: boolean }) {
  if (risk.level == null) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 text-xs text-mist ring-1 ring-white/10">
        {label && <span className="opacity-80">{label}</span>}
        <span>{compact ? "s/d" : "Sin datos suficientes"}</span>
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${RISK_CLS[risk.level]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${RISK_DOT[risk.level]}`} />
      {label && <span className="font-medium opacity-80">{label}</span>}
      {RISK_LABEL[risk.level]}
    </span>
  );
}

export const VERDICT_CLS: Record<Verdict, string> = {
  0: "from-risk-green/25 to-risk-green/5 text-risk-green ring-risk-green/40",
  1: "from-risk-yellow/25 to-risk-yellow/5 text-risk-yellow ring-risk-yellow/40",
  2: "from-risk-orange/25 to-risk-orange/5 text-risk-orange ring-risk-orange/40",
  3: "from-risk-red/30 to-risk-red/5 text-risk-red ring-risk-red/50",
};

export function VerdictPill({ verdict, small = false }: { verdict: Verdict; small?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-gradient-to-r ring-1 font-bold uppercase tracking-wide ${VERDICT_CLS[verdict]} ${
        small ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-xs"
      }`}
    >
      {VERDICT_LABEL[verdict]}
    </span>
  );
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-2.5 mt-7 flex items-end justify-between px-1">
      <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] text-mist">{children}</h2>
      {right}
    </div>
  );
}

export function SourceTag({ kind }: { kind: "modelo" | "estimacion" | "oficial" }) {
  const map = {
    modelo: ["Pronóstico de modelo · Open-Meteo", "text-sky-300/80 bg-sky-400/10"],
    estimacion: ["Estimación propia", "text-violet-300/90 bg-violet-400/10"],
    oficial: ["Oficial · SMN", "text-amber-200 bg-amber-400/10"],
  } as const;
  const [txt, cls] = map[kind];
  return <span className={`inline-block rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${cls}`}>{txt}</span>;
}

export function fmtNum(n: number | null | undefined, digits = 0, unit = ""): string {
  if (n == null) return "–";
  const v = digits ? n.toFixed(digits) : String(Math.round(n));
  return `${v.replace(".", ",")}${unit}`;
}
