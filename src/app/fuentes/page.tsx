import { AppHeader } from "@/components/AppHeader";
import { SectionTitle, SourceTag } from "@/components/ui";
import { LOCATIONS } from "@/lib/locations";

const Box = ({ children }: { children: React.ReactNode }) => (
  <div className="card space-y-2 p-4 text-[13px] leading-relaxed text-white/85">{children}</div>
);

export default function SourcesPage() {
  return (
    <>
      <AppHeader title="Fuentes y método" subtitle="Cómo se calcula cada dato" />

      <SectionTitle>Tipos de información</SectionTitle>
      <Box>
        <p>
          <SourceTag kind="modelo" /> Pronóstico de modelos numéricos (Open-Meteo, que combina los mejores modelos disponibles para la región). El valor
          &quot;Ahora&quot; también es de modelo: la app no muestra observaciones de estaciones.
        </p>
        <p>
          <SourceTag kind="estimacion" /> Indicadores calculados por HOCKEY WEATHER (riesgo de tormenta, riesgo de granizo, ¿se puede jugar?). Nunca se
          expresan como porcentaje.
        </p>
        <p>
          <SourceTag kind="oficial" /> Alertas y avisos del Servicio Meteorológico Nacional. Siempre prevalecen.
        </p>
      </Box>

      <SectionTitle>Fuentes</SectionTitle>
      <Box>
        <p>
          <b>Open-Meteo Forecast API</b> ·{" "}
          <a className="underline" href="https://open-meteo.com/en/docs" target="_blank" rel="noreferrer">
            open-meteo.com/en/docs
          </a>
          . Temperatura, sensación térmica, probabilidad y milímetros de precipitación, código de tiempo, viento, ráfagas, CAPE, índice de
          levantamiento e isoterma de 0 °C. Datos bajo licencia CC BY 4.0.
        </p>
        <p>
          <b>SMN Argentina · Alertas CAP</b> · feed oficial registrado ante la Organización Meteorológica Mundial (
          <a className="underline" href="https://alertingauthority.wmo.int/authorities.php?recId=4" target="_blank" rel="noreferrer">
            WMO Register of Alerting Authorities
          </a>
          ): ssl.smn.gob.ar/CAP/AR.php, y feed de avisos a corto plazo. Ver también{" "}
          <a className="underline" href="https://www.smn.gob.ar/alertas" target="_blank" rel="noreferrer">
            smn.gob.ar/alertas
          </a>
          .
        </p>
      </Box>

      <SectionTitle>Zonas y coordenadas</SectionTitle>
      <Box>
        {LOCATIONS.map((l) => (
          <p key={l.id}>
            <b>{l.name}</b>: {l.lat.toFixed(3)}, {l.lon.toFixed(3)} · {l.description}
          </p>
        ))}
        <p className="text-mist">
          Cada zona se consulta con sus propias coordenadas. Los modelos trabajan con celdas de varios kilómetros, por lo que zonas cercanas pueden
          mostrar valores parecidos; la diferencia real depende de la resolución del modelo.
        </p>
      </Box>

      <SectionTitle>Riesgo de tormenta (por hora)</SectionTitle>
      <Box>
        <p>
          <b className="text-risk-red">Muy elevado</b>: el modelo pronostica tormenta con atmósfera muy inestable (CAPE ≥ 2000 J/kg o índice de
          levantamiento ≤ −6), o CAPE ≥ 2500, índice ≤ −6 y lluvia ≥ 50%.
        </p>
        <p>
          <b className="text-risk-orange">Elevado</b>: el modelo pronostica tormenta (código 95–99), o CAPE ≥ 1500, índice ≤ −4 y lluvia ≥ 40%.
        </p>
        <p>
          <b className="text-risk-yellow">Moderado</b>: CAPE ≥ 800 y lluvia ≥ 30%, o CAPE ≥ 500, índice ≤ −2 y lluvia ≥ 20%.
        </p>
        <p>
          <b className="text-risk-green">Bajo</b>: atmósfera estable o sin precipitación probable. Sin CAPE ni índice y con lluvia probable:{" "}
          <i>Sin datos suficientes</i>.
        </p>
        <p className="text-mist">
          Open-Meteo no publica un porcentaje de probabilidad de tormenta eléctrica para esta región, por eso se muestra un indicador por niveles.
        </p>
      </Box>

      <SectionTitle>Riesgo de granizo (estimación)</SectionTitle>
      <Box>
        <p>Sólo se estima si hay CAPE e índice de levantamiento. Si faltan: &quot;Sin datos suficientes&quot;. Nunca se muestra un porcentaje.</p>
        <p>
          Requiere señal de tormenta (riesgo de tormenta ≥ moderado o lluvia ≥ 40%). <b className="text-risk-yellow">Moderado</b>: CAPE ≥ 800 e índice ≤
          −3 · <b className="text-risk-orange">Elevado</b>: CAPE ≥ 1500 e índice ≤ −5 · <b className="text-risk-red">Muy elevado</b>: CAPE ≥ 2500 e
          índice ≤ −7. Con isoterma de 0 °C por debajo de 3500 m se sube un nivel.
        </p>
        <p>Las alertas oficiales del SMN que mencionan granizo se muestran aparte y siempre prevalecen.</p>
      </Box>

      <SectionTitle>¿Se puede jugar?</SectionTitle>
      <Box>
        <p>Se evalúa cada hora de 06 a 23 h (hoy: desde la hora actual) y se toma la peor condición:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Tormenta o granizo: moderado → Precaución · elevado → Desfavorable · muy elevado → Riesgo alto.</li>
          <li>Lluvia: moderada (≥ 2,5 mm/h) o probabilidad ≥ 60% → Precaución · fuerte (≥ 7,6 mm/h) → Desfavorable · muy fuerte (≥ 30 mm/h) → Riesgo alto.</li>
          <li>Viento: ráfagas ≥ 45 km/h → Precaución · ≥ 60 → Desfavorable · ≥ 75 → Riesgo alto.</li>
          <li>Calor: sensación ≥ 33 °C → Precaución · ≥ 38 °C → Desfavorable.</li>
          <li>Alerta oficial del SMN de tormentas o granizo: amarilla → al menos Desfavorable · naranja o roja → Riesgo alto. Otras alertas: amarilla → al menos Precaución, naranja o roja → al menos Desfavorable.</li>
        </ul>
        <p className="text-mist">
          Es una evaluación orientativa. No autoriza a jugar ni reemplaza la decisión del club, los árbitros o las autoridades.
        </p>
      </Box>

      <SectionTitle>Actualización</SectionTitle>
      <Box>
        <p>
          Al abrir la app, cada 30 minutos mientras está abierta y al volver a ella después de un rato. El botón ↻ fuerza la consulta. El servidor
          comparte las respuestas durante 15 min (pronóstico) y 10 min (alertas) para no gastar cuotas gratuitas.
        </p>
        <p>
          Si una fuente no responde se indica en la barra de estado. Los datos con más de 2 horas se marcan como <b>desactualizados</b>.
        </p>
      </Box>
    </>
  );
}
