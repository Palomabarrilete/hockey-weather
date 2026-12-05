"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { AlertsResponse, ForecastResponse } from "@/lib/types";

const REFRESH_MS = 30 * 60 * 1000;
const STORE_KEY = "hw:v1";

interface Slot<T> {
  data: T | null;
  error: string | null;
  fromCache: boolean; // dato recuperado del dispositivo, todavía no confirmado con la red
}

interface Ctx {
  forecast: Slot<ForecastResponse>;
  alerts: Slot<AlertsResponse>;
  loading: boolean;
  lastCheck: number | null; // último intento (epoch ms)
  now: number;
  refresh: () => void;
  online: boolean;
}

const DataCtx = createContext<Ctx | null>(null);

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" }).catch(() => {
    throw new Error("Sin conexión");
  });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {}
  if (!res.ok) {
    const msg = (body as { error?: string } | null)?.error ?? `Error ${res.status}`;
    const err = new Error(msg) as Error & { body?: unknown };
    err.body = body;
    throw err;
  }
  return body as T;
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [forecast, setForecast] = useState<Slot<ForecastResponse>>({ data: null, error: null, fromCache: false });
  const [alerts, setAlerts] = useState<Slot<AlertsResponse>>({ data: null, error: null, fromCache: false });
  const [loading, setLoading] = useState(false);
  const [lastCheck, setLastCheck] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [online, setOnline] = useState(true);
  const inflight = useRef(false);
  const lastSuccess = useRef(0);

  const persist = useCallback((f: ForecastResponse | null, a: AlertsResponse | null) => {
    try {
      const prev = JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}");
      localStorage.setItem(STORE_KEY, JSON.stringify({ forecast: f ?? prev.forecast ?? null, alerts: a ?? prev.alerts ?? null }));
    } catch {}
  }, []);

  const refresh = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    setLoading(true);
    const [f, a] = await Promise.allSettled([
      getJson<ForecastResponse>("/api/forecast"),
      getJson<AlertsResponse>("/api/alerts"),
    ]);
    if (f.status === "fulfilled") {
      setForecast({ data: f.value, error: null, fromCache: false });
      lastSuccess.current = Date.now();
    } else {
      setForecast((s) => ({ ...s, error: f.reason?.message ?? "Open-Meteo no responde" }));
    }
    if (a.status === "fulfilled") {
      setAlerts({ data: a.value, error: null, fromCache: false });
    } else {
      // Si el SMN falló, el servidor igual devuelve el estado de cada fuente.
      const body = (a.reason as { body?: AlertsResponse }).body;
      setAlerts((s) => ({
        data: s.data,
        fromCache: s.fromCache || !!s.data,
        error: body?.error ?? a.reason?.message ?? "El SMN no responde",
      }));
    }
    persist(f.status === "fulfilled" ? f.value : null, a.status === "fulfilled" ? a.value : null);
    setLastCheck(Date.now());
    setNow(Date.now());
    setLoading(false);
    inflight.current = false;
  }, [persist]);

  // Carga inicial: primero lo guardado (marcado como tal), luego la red.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null");
      if (saved?.forecast) setForecast({ data: saved.forecast, error: null, fromCache: true });
      if (saved?.alerts) setAlerts({ data: saved.alerts, error: null, fromCache: true });
    } catch {}
    setOnline(navigator.onLine);
    refresh();
  }, [refresh]);

  // Actualización automática cada 30 min y al volver a abrir la app.
  useEffect(() => {
    const due = () => Date.now() - lastSuccess.current >= REFRESH_MS;
    const tick = setInterval(() => {
      setNow(Date.now());
      if (due() && document.visibilityState === "visible") refresh();
    }, 30_000);
    const onVisible = () => {
      setNow(Date.now());
      if (document.visibilityState === "visible" && due()) refresh();
    };
    const onOnline = () => {
      setOnline(true);
      refresh();
    };
    const onOffline = () => setOnline(false);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [refresh]);

  const value = useMemo(
    () => ({ forecast, alerts, loading, lastCheck, now, refresh, online }),
    [forecast, alerts, loading, lastCheck, now, refresh, online],
  );
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

export function useData(): Ctx {
  const c = useContext(DataCtx);
  if (!c) throw new Error("useData fuera de DataProvider");
  return c;
}
