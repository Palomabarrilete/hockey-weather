"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconHome, IconCompare, IconAlert, IconInfo, IconRadar } from "./Icons";
import { useData } from "./DataProvider";

export function BottomNav() {
  const path = usePathname();
  const { alerts } = useData();
  const n = alerts.data?.alerts.length ?? 0;
  const items = [
    { href: "/", label: "Inicio", Icon: IconHome },
    { href: "/mapa", label: "Radar", Icon: IconRadar },
    { href: "/comparar", label: "Comparar", Icon: IconCompare },
    { href: "/alertas", label: "Alertas", Icon: IconAlert, badge: n },
    { href: "/fuentes", label: "Fuentes", Icon: IconInfo },
  ];
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-navy-950/85 backdrop-blur-xl">
      <ul className="mx-auto grid max-w-3xl grid-cols-5">
        {items.map(({ href, label, Icon, badge }) => {
          const active = href === "/" ? path === "/" || path.startsWith("/zona") : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={`relative flex flex-col items-center gap-0.5 pb-1 pt-2.5 text-[11px] font-medium ${active ? "text-turf" : "text-mist"}`}
              >
                <Icon className="h-[22px] w-[22px]" />
                {label}
                {!!badge && (
                  <span className="absolute right-[calc(50%-22px)] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-risk-red px-1 text-[10px] font-bold text-white">
                    {badge}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
