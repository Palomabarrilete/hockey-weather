import { describe, it, expect } from "vitest";
import { parseCap, parseRss, pointInPolygon, parsePolygon, detectLevel, filterRelevant, filterNearby, distanceToPolygonKm } from "@/lib/smn";

// Documentos de prueba con la estructura CAP 1.2 que publica el SMN (sólo para tests).
const cap = (poly: string, extra = "") => `<?xml version="1.0" encoding="UTF-8"?>
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
  <identifier>urn:oid:2.49.0.1.32.0.test.${Math.random()}</identifier>
  <sender>smn@smn.gob.ar</sender><sent>2026-12-04T21:46:49-03:00</sent>
  <status>Actual</status><msgType>Alert</msgType><scope>Public</scope>
  <info>
    <language>es-AR</language><category>Met</category><event>Tormentas</event>
    <urgency>Future</urgency><severity>Moderate</severity><certainty>Likely</certainty>
    <onset>2026-12-06T21:00:00-03:00</onset><expires>2099-12-07T08:59:59-03:00</expires>
    <headline>Tormentas</headline>
    <description>Tormentas de variada intensidad con ocasional caída de granizo.</description>
    <instruction>Permanecé en lugares cerrados.</instruction>
    ${extra}
    <area><areaDesc></areaDesc><polygon>${poly}</polygon></area>
  </info>
</alert>`;

// Polígono que cubre Rosario completo.
const ROSARIO_POLY = "-32.7,-60.9 -32.7,-60.5 -33.2,-60.5 -33.2,-60.9 -32.7,-60.9";
// Polígono en Neuquén.
const NEUQUEN_POLY = "-37.74,-70.52 -38.31,-69.89 -37.84,-69.03 -37.42,-69.16 -37.74,-70.52";
// Polígono que sólo cubre el norte (Alberdi) y no el sur.
const NORTH_POLY = "-32.85,-60.75 -32.85,-60.6 -32.92,-60.6 -32.92,-60.75 -32.85,-60.75";

describe("SMN CAP", () => {
  it("parsea el polígono y detecta zonas afectadas", () => {
    const [a] = parseCap(cap(ROSARIO_POLY), "u", "alerta");
    expect(a.affects.sort()).toEqual(["alberdi", "rosario", "tio-rolo"]);
    expect(a.level).toBe("amarillo");
    expect(a.phenomena).toContain("tormenta");
    expect(a.phenomena).toContain("granizo");
  });
  it("no afecta zonas fuera del polígono", () => {
    const [a] = parseCap(cap(NEUQUEN_POLY), "u", "alerta");
    expect(a.affects).toEqual([]);
    expect(filterRelevant([a])).toHaveLength(0);
  });
  it("distingue zonas dentro de la ciudad", () => {
    const [a] = parseCap(cap(NORTH_POLY), "u", "alerta");
    expect(a.affects).toEqual(["alberdi"]);
  });
  it("niveles por titular y severidad", () => {
    expect(detectLevel("AVISO NARANJA POR TORMENTAS FUERTES", "", "Severe")).toBe("naranja");
    expect(detectLevel("Tormentas", "", "Severe")).toBe("naranja");
    expect(detectLevel("Tormentas", "", "Extreme")).toBe("rojo");
    expect(detectLevel("ALERTA ROJA", "", "Moderate")).toBe("rojo");
    expect(detectLevel("Tormentas", "ALERTA AMARILLA (Temperaturas Extremas)", "Severe")).toBe("amarillo");
  });
  it("descarta alertas vencidas y canceladas", () => {
    const expired = cap(ROSARIO_POLY).replace("2099-12-07", "2000-12-07");
    const [a] = parseCap(expired, "u", "alerta");
    expect(filterRelevant([a])).toHaveLength(0);
    expect(parseCap(cap(ROSARIO_POLY).replace("<msgType>Alert", "<msgType>Cancel"), "u", "alerta")).toHaveLength(0);
  });
  it("usa areaDesc con Rosario si no hay polígono", () => {
    const xml = cap("").replace("<areaDesc></areaDesc><polygon></polygon>", "<areaDesc>SANTA FE: ROSARIO - SAN LORENZO</areaDesc>");
    const [a] = parseCap(xml, "u", "aviso-corto-plazo");
    expect(a.affects).toHaveLength(3);
  });
  it("lee el RSS", () => {
    const rss = `<?xml version="1.0"?><rss version="2.0"><channel><title>SMN</title>
      <item><title>Tormentas (Llanura)</title><link>https://ssl.smn.gob.ar/feeds/CAP/x.xml</link><pubDate>Sat, 05 Dec 2026 03:00:04 GMT</pubDate></item>
      <item><title>Viento (Patagonia)</title><link>https://ssl.smn.gob.ar/feeds/CAP/y.xml</link></item></channel></rss>`;
    const items = parseRss(rss);
    expect(items).toHaveLength(2);
    expect(items[0].link).toContain("x.xml");
  });
  it("una respuesta que no es RSS es un error, no 'sin alertas'", () => {
    expect(() => parseRss("<html><body>Error</body></html>")).toThrow();
  });
  it("alertas cercanas que no tocan las zonas", () => {
    // Polígono a ~50 km al sur de Rosario
    const [a] = parseCap(cap("-33.35,-60.9 -33.35,-60.4 -33.6,-60.4 -33.6,-60.9 -33.35,-60.9"), "u", "aviso-corto-plazo");
    expect(a.affects).toEqual([]);
    expect(a.distanceKm).toBeGreaterThan(35);
    expect(a.distanceKm).toBeLessThan(60);
    expect(filterNearby([a])).toHaveLength(1);
    const [far] = parseCap(cap(NEUQUEN_POLY), "u", "alerta");
    expect(filterNearby([far])).toHaveLength(0);
    expect(distanceToPolygonKm(-32.95, -60.64, parsePolygon(ROSARIO_POLY))).toBe(0);
  });
  it("point in polygon", () => {
    expect(pointInPolygon(-32.95, -60.64, parsePolygon(ROSARIO_POLY))).toBe(true);
    expect(pointInPolygon(-34.6, -58.4, parsePolygon(ROSARIO_POLY))).toBe(false);
  });
});
