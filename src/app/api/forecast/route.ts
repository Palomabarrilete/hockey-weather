import { NextResponse } from "next/server";
import { fetchForecast } from "@/lib/openmeteo";

export const dynamic = "force-dynamic";
// Región más cercana a Argentina (São Paulo).
export const preferredRegion = "gru1";

// La respuesta se cachea 15 minutos en la CDN de Vercel: todos los usuarios
// comparten la misma consulta a Open-Meteo y no se consume cuota innecesaria.
const CACHE = "public, s-maxage=900, stale-while-revalidate=300";

export async function GET() {
  try {
    const data = await fetchForecast();
    return NextResponse.json(data, { headers: { "Cache-Control": CACHE } });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error desconocido";
    return NextResponse.json(
      { ok: false, source: "open-meteo", fetchedAt: new Date().toISOString(), convectiveData: false, locations: [], error: `Open-Meteo no responde: ${message}` },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
