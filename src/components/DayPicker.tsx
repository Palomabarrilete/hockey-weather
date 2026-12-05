"use client";

import { dayLabel } from "@/lib/time";
import { IconCalendar } from "./Icons";

export function DayPicker({ dates, value, today, onChange }: { dates: string[]; value: string; today: string; onChange: (d: string) => void }) {
  const chips = dates.slice(0, 7);
  return (
    <div className="flex items-center gap-2">
      <div className="no-scrollbar -mx-1 flex flex-1 gap-1.5 overflow-x-auto px-1 py-1">
        {chips.map((d) => (
          <button
            key={d}
            onClick={() => onChange(d)}
            className={`shrink-0 rounded-full px-3.5 py-2 text-[13px] font-semibold first-letter:uppercase ring-1 transition ${
              d === value ? "bg-turf text-navy-950 ring-turf" : "bg-white/5 text-white/85 ring-white/10"
            }`}
          >
            {dayLabel(d, today)}
          </button>
        ))}
      </div>
      <label className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/5 ring-1 ring-white/10" aria-label="Elegir fecha">
        <IconCalendar className="h-5 w-5" />
        <input
          type="date"
          className="absolute inset-0 opacity-0"
          min={dates[0]}
          max={dates[dates.length - 1]}
          value={value}
          onChange={(e) => e.target.value && dates.includes(e.target.value) && onChange(e.target.value)}
        />
      </label>
    </div>
  );
}
