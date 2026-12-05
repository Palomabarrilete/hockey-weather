"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Polygon, CircleMarker, Tooltip, Popup, useMap } from "react-leaflet";
import type { OfficialAlert } from "@/lib/types";
import { LOCATIONS } from "@/lib/locations";
import { fmtTime } from "@/lib/time";

// RainViewer Weather Maps API (uso personal/educativo): radar de las últimas 2 h cada 10 min.
// https://www.rainviewer.com/api/weather-maps-api.html  · zoom nativo máximo 7.
const RV_INDEX = "https://api.rainviewer.com/public/weather-maps.json";
const LEVEL_HEX = { amarillo: "#facc15", naranja: "#fb923c", rojo: "#f43f5e" } as const;

interface Frame {
  time: number;
  path: string;
}

function FitOnce() {
  const map = useMap();
  useEffect(() => {
    map.setView([-32.95, -60.66], 8);
  }, [map]);
  return null;
}

export default function RadarMap({ alerts }: { alerts: OfficialAlert[] }) {
  const [host, setHost] = useState<string | null>(null);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opacity, setOpacity] = useState(0.75);

  async function load() {
    try {
      setError(null);
      const res = await fetch(RV_INDEX, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      const past: Frame[] = j?.radar?.past ?? [];
      if (!past.length) throw new Error("sin imágenes");
      setHost(j.host);
      setFrames(past);
      setIdx(past.length - 1);
    } catch (e) {
      setError(`El radar no responde (${e instanceof Error ? e.message : "error"})`);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!playing || frames.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % frames.length), 700);
    return () => clearInterval(t);
  }, [playing, frames.length]);

  const frame = frames[idx];
  const ageMin = frame ? Math.round((Date.now() / 1000 - frame.time) / 60) : null;
  const latest = idx === frames.length - 1;

  const polys = useMemo(() => alerts.filter((a) => a.polygons.length), [alerts]);

  return (
    <div>
      <div className="card relative z-0 isolate overflow-hidden p-0">
        <div className="relative h-[58vh] min-h-[360px] w-full">
          <MapContainer center={[-32.95, -60.66]} zoom={8} minZoom={5} maxZoom={11} className="h-full w-full" style={{ background: "#040915" }} attributionControl>
            <FitOnce />
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
              subdomains="abcd"
            />
            {host && frame && (
              <TileLayer
                key={frame.path}
                url={`${host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`}
                opacity={opacity}
                maxNativeZoom={7}
                maxZoom={11}
                attribution='Radar: <a href="https://www.rainviewer.com/">RainViewer</a>'
              />
            )}
            {polys.map((a) =>
              a.polygons.map((p, i) => (
                <Polygon
                  key={`${a.id}-${i}`}
                  positions={p}
                  pathOptions={{ color: LEVEL_HEX[a.level], weight: 2, fillOpacity: 0.12, dashArray: a.kind === "aviso-corto-plazo" ? undefined : "6 4" }}
                >
                  <Popup>
                    <b>
                      {a.kind === "aviso-corto-plazo" ? "Aviso" : "Alerta"} {a.level}: {a.headline || a.event}
                    </b>
                    <br />
                    {a.phenomena.includes("granizo") ? "Menciona granizo. " : ""}
                    {a.expires ? `Hasta ${fmtTime(a.expires)}` : ""}
                    <br />
                    Fuente: SMN
                  </Popup>
                </Polygon>
              )),
            )}
            {LOCATIONS.map((l) => (
              <CircleMarker key={l.id} center={[l.lat, l.lon]} radius={7} pathOptions={{ color: "#040915", weight: 2, fillColor: "#2bd67b", fillOpacity: 1 }}>
                <Tooltip permanent direction={l.id === "rosario" ? "right" : "left"} offset={[l.id === "rosario" ? 8 : -8, 0]} className="hw-label">
                  {l.name}
                </Tooltip>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
        <div className="flex items-center gap-3 border-t border-line/70 px-4 py-3">
          <button
            onClick={() => setPlaying((p) => !p)}
            disabled={frames.length < 2}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-turf text-navy-950 disabled:opacity-40"
            aria-label={playing ? "Pausar" : "Reproducir últimas 2 horas"}
          >
            {playing ? "❚❚" : "▶"}
          </button>
          <input
            type="range"
            min={0}
            max={Math.max(frames.length - 1, 0)}
            value={idx}
            onChange={(e) => {
              setPlaying(false);
              setIdx(Number(e.target.value));
            }}
            className="flex-1 accent-[#2bd67b]"
            aria-label="Hora del radar"
          />
          <div className="w-20 text-right text-[12px] tabular">
            {frame ? (
              <>
                <b>{fmtTime(frame.time * 1000)}</b>
                <br />
                <span className={latest ? "text-turf" : "text-mist"}>{latest ? `último · hace ${ageMin}′` : `hace ${ageMin}′`}</span>
              </>
            ) : (
              <span className="text-mist">cargando…</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 px-4 pb-3 text-[12px] text-mist">
          <span>Opacidad radar</span>
          <input type="range" min={0.2} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="flex-1 accent-[#2bd67b]" />
        </div>
      </div>
      {error && <p className="mt-2 rounded-xl bg-risk-orange/15 px-3 py-2 text-[13px] text-risk-orange">{error}. Las áreas del SMN se siguen mostrando.</p>}
    </div>
  );
}
