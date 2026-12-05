import type { IconKind } from "@/lib/weather";

type P = { className?: string };

export function WeatherIcon({ kind, night = false, className = "w-10 h-10" }: { kind: IconKind; night?: boolean; className?: string }) {
  const sun = (
    <g>
      <circle cx="24" cy="24" r="8" fill="#fcd34d" />
      {Array.from({ length: 8 }).map((_, i) => (
        <rect key={i} x="23" y="7" width="2" height="6" rx="1" fill="#fcd34d" transform={`rotate(${i * 45} 24 24)`} />
      ))}
    </g>
  );
  const moon = <path d="M28 12a12 12 0 1 0 9 19 10 10 0 0 1-9-19z" fill="#cbd5f5" />;
  const cloud = (fill = "#dbe4f7", dx = 0, dy = 0) => (
    <path
      transform={`translate(${dx} ${dy})`}
      d="M15 36h20a8 8 0 0 0 0-16 11 11 0 0 0-21 3 6.5 6.5 0 0 0 1 13z"
      fill={fill}
    />
  );
  const drops = (n: number, color = "#60a5fa") => (
    <g fill={color}>
      {Array.from({ length: n }).map((_, i) => (
        <path key={i} d={`M${16 + i * 7} 40 l-2 5 a2 2 0 0 0 4 0z`} />
      ))}
    </g>
  );
  let body: React.ReactNode;
  switch (kind) {
    case "clear":
      body = night ? moon : sun;
      break;
    case "partly":
      body = (
        <>
          <g transform="translate(-6 -6) scale(0.85)">{night ? moon : sun}</g>
          {cloud("#dbe4f7", 2, 2)}
        </>
      );
      break;
    case "cloudy":
      body = (
        <>
          {cloud("#7d8db3", -5, -4)}
          {cloud("#dbe4f7", 2, 2)}
        </>
      );
      break;
    case "fog":
      body = (
        <g stroke="#b6c3df" strokeWidth="3" strokeLinecap="round">
          <line x1="10" y1="18" x2="38" y2="18" />
          <line x1="6" y1="26" x2="34" y2="26" />
          <line x1="12" y1="34" x2="40" y2="34" />
        </g>
      );
      break;
    case "drizzle":
      body = (
        <>
          {cloud("#c3cfe8", 0, -4)}
          {drops(3, "#93c5fd")}
        </>
      );
      break;
    case "rain":
      body = (
        <>
          {cloud("#b3c1e0", 0, -4)}
          {drops(4)}
        </>
      );
      break;
    case "heavy-rain":
      body = (
        <>
          {cloud("#8193bd", 0, -4)}
          {drops(4, "#3b82f6")}
        </>
      );
      break;
    case "storm":
      body = (
        <>
          {cloud("#7383ab", 0, -5)}
          <path d="M25 30l-6 9h5l-3 8 9-11h-5l3-6z" fill="#facc15" />
        </>
      );
      break;
    case "snow":
      body = (
        <>
          {cloud("#dbe4f7", 0, -4)}
          <g fill="#fff">
            <circle cx="17" cy="41" r="2" />
            <circle cx="24" cy="44" r="2" />
            <circle cx="31" cy="41" r="2" />
          </g>
        </>
      );
      break;
    default:
      body = <text x="24" y="30" textAnchor="middle" fontSize="16" fill="#94a3c4">?</text>;
  }
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      {body}
    </svg>
  );
}

const S = (d: React.ReactNode, { className = "w-5 h-5" }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    {d}
  </svg>
);

export const IconRefresh = (p: P) => S(<><path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" /></>, p);
export const IconBack = (p: P) => S(<path d="M15 18l-6-6 6-6" />, p);
export const IconChevron = (p: P) => S(<path d="M9 18l6-6-6-6" />, p);
export const IconDrop = (p: P) => S(<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" />, p);
export const IconWind = (p: P) => S(<><path d="M3 8h11a3 3 0 1 0-3-3" /><path d="M3 12h16a3 3 0 1 1-3 3" /><path d="M3 16h8" /></>, p);
export const IconBolt = (p: P) => S(<path d="M13 2L4 14h7l-1 8 9-12h-7z" />, p);
export const IconHail = (p: P) => S(<><path d="M6 14a5 5 0 1 1 3-9 6 6 0 0 1 11 3 4 4 0 0 1-2 6" /><circle cx="8" cy="19" r="1.2" /><circle cx="12" cy="21" r="1.2" /><circle cx="16" cy="18" r="1.2" /></>, p);
export const IconAlert = (p: P) => S(<><path d="M12 3l10 18H2z" /><path d="M12 10v4" /><path d="M12 17.5v.5" /></>, p);
export const IconHome = (p: P) => S(<><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>, p);
export const IconCompare = (p: P) => S(<><rect x="3" y="4" width="5" height="16" rx="1.5" /><rect x="10" y="8" width="5" height="12" rx="1.5" /><rect x="17" y="12" width="4" height="8" rx="1.5" /></>, p);
export const IconInfo = (p: P) => S(<><circle cx="12" cy="12" r="9" /><path d="M12 11v6" /><path d="M12 7.5v.5" /></>, p);
export const IconStick = (p: P) => S(<><path d="M14 3l-6 14a3 3 0 0 1-5 0" /><circle cx="18" cy="18" r="2.5" /></>, p);
export const IconCalendar = (p: P) => S(<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>, p);
export const IconRadar = (p: P) => S(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><path d="M12 12l6-6" /><circle cx="12" cy="12" r="1" /></>, p);
