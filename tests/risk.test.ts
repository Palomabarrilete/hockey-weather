import { describe, it, expect } from "vitest";
import { stormRisk, hailRisk, hourVerdict, assessPlay, rainIntensity, playWindow, hailAnswer } from "@/lib/risk";
import type { HourPoint, OfficialAlert } from "@/lib/types";

const H = (o: Partial<HourPoint> = {}): HourPoint => ({
  time: "2099-01-01T15:00",
  temp: 24, feels: 24, humidity: 50, precipProb: 0, precip: 0, weatherCode: 1, cloudCover: 10,
  wind: 10, gusts: 18, windDir: 90, cape: 100, liftedIndex: 2, cin: 0, freezingLevel: 4200, isDay: true, ...o,
});

describe("riesgo", () => {
  it("día tranquilo = favorable", () => {
    expect(stormRisk(H()).level).toBe(0);
    expect(hailRisk(H()).level).toBe(0);
    expect(hourVerdict(H()).verdict).toBe(0);
  });
  it("tormenta del modelo con alta inestabilidad", () => {
    const h = H({ weatherCode: 95, cape: 2600, liftedIndex: -7, precipProb: 80, precip: 12 });
    expect(stormRisk(h).level).toBe(3);
    expect(hailRisk(h).level).toBe(3);
    expect(hourVerdict(h).verdict).toBe(3);
  });
  it("granizo sin CAPE = sin datos suficientes (nunca inventa)", () => {
    const h = H({ cape: null, liftedIndex: null, precipProb: 70 });
    expect(hailRisk(h).level).toBeNull();
    expect(stormRisk(h).level).toBeNull();
  });
  it("intensidad de lluvia", () => {
    expect(rainIntensity(0)).toBe("sin");
    expect(rainIntensity(1)).toBe("debil");
    expect(rainIntensity(5)).toBe("moderada");
    expect(rainIntensity(10)).toBe("fuerte");
    expect(rainIntensity(40)).toBe("muy-fuerte");
    expect(rainIntensity(null)).toBeNull();
  });
  it("viento", () => {
    expect(hourVerdict(H({ gusts: 50 })).verdict).toBe(1);
    expect(hourVerdict(H({ gusts: 65 })).verdict).toBe(2);
    expect(hourVerdict(H({ gusts: 80 })).verdict).toBe(3);
  });
  it("la alerta oficial prevalece sobre condiciones favorables", () => {
    const alert: OfficialAlert = {
      id: "x", kind: "alerta", event: "Tormentas", headline: "Tormentas", level: "naranja", severity: "Severe",
      description: "", instruction: "", areaDesc: "", onset: "2099-01-01T12:00:00-03:00", expires: "2099-01-01T23:00:00-03:00",
      sent: null, web: "", capUrl: "", phenomena: ["tormenta", "granizo"], affects: ["rosario"], polygons: [], distanceKm: 0,
    };
    const hours = [H({ time: "2099-01-01T14:00" }), H({ time: "2099-01-01T15:00" })];
    expect(assessPlay(hours, [], "rosario").verdict).toBe(0);
    const r = assessPlay(hours, [alert], "rosario");
    expect(r.verdict).toBe(3);
    expect(r.officialOverride).toBe(true);
    expect(r.reasons[0]).toMatch(/ALERTA OFICIAL/);
    // Otra zona no afectada
    expect(assessPlay(hours, [alert], "alberdi").verdict).toBe(0);
    // Amarilla de tormenta: al menos desfavorable
    expect(assessPlay(hours, [{ ...alert, level: "amarillo" }], "rosario").verdict).toBe(2);
  });
  it("granizo: respuesta clara", () => {
    const calm = [H()];
    expect(hailAnswer(calm, [], [], "rosario").kind).toBe("no");
    expect(hailAnswer([H({ cape: null, liftedIndex: null, precipProb: 70 })], [], [], "rosario").kind).toBe("sin-datos");
    const unstable = [H({ weatherCode: 95, cape: 2600, liftedIndex: -7, precipProb: 80, precip: 12 })];
    expect(hailAnswer(unstable, [], [], "rosario").kind).toBe("posible");
  });
  it("ventana de juego de hoy empieza en la hora actual", () => {
    const hourly = Array.from({ length: 24 }, (_, i) => H({ time: `2099-01-01T${String(i).padStart(2, "0")}:00` }));
    expect(playWindow(hourly, "2099-01-01", "2099-01-01T10:00").map((h) => h.time.slice(11, 13))[0]).toBe("10");
    expect(playWindow(hourly, "2099-01-01", "2098-12-31T10:00")).toHaveLength(18);
  });
});
