import { NextResponse } from "next/server";
import { fetchAlerts } from "@/lib/smn";

export const dynamic = "force-dynamic";
export const preferredRegion = "gru1";
export const maxDuration = 30;

// Alertas: caché de 10 minutos en la CDN. Si el SMN no responde no se cachea.
export async function GET() {
  const data = await fetchAlerts();
  return NextResponse.json(data, {
    status: data.ok ? 200 : 502,
    headers: { "Cache-Control": data.ok ? "public, s-maxage=600, stale-while-revalidate=120" : "no-store" },
  });
}
