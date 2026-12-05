# HOCKEY WEATHER

App meteorológica (PWA) para entrenamientos y partidos de hockey en tres zonas de Rosario: **Alberdi**, **Rosario (general)** y **Tío Rolo**.

- Pronóstico horario y de 14 días por zona (Open-Meteo, coordenadas propias de cada zona).
- Alertas oficiales y avisos a corto plazo del **SMN** (feeds CAP oficiales, con verificación por polígono).
- Indicadores de riesgo de tormenta y granizo (estimación propia, por niveles, nunca en %).
- **¿SE PUEDE JUGAR?**: evaluación orientativa; las alertas oficiales siempre prevalecen.
- **¿Cae granizo?** por zona (SÍ sólo con alerta oficial; si no, estimación por niveles) y granizo hora por hora.
- Mapa de radar en vivo (RainViewer, últimas 2 h) con las áreas de alerta del SMN.
- Comparación entre zonas, gráficos horarios, actualización automática cada 30 min.

## Stack
Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · Recharts · funciones serverless en Vercel (`/api/forecast`, `/api/alerts`).
No requiere claves ni variables de entorno.

## Desarrollo
```bash
npm install
npm run dev      # http://localhost:3000
npm test         # pruebas del motor de riesgo y del lector CAP
npm run build
```

## Fuentes
- Open-Meteo Forecast API — https://open-meteo.com/en/docs (CC BY 4.0, uso no comercial gratuito)
- RainViewer Weather Maps API — https://www.rainviewer.com/api/weather-maps-api.html (radar, uso personal)
- SMN Argentina, alertas CAP — https://ssl.smn.gob.ar/CAP/AR.php (registrado en el WMO Register of Alerting Authorities) y avisos a corto plazo — https://ssl.smn.gob.ar/feeds/CAP/avisocortoplazo/rss_acpCAP.xml

## Ajustar coordenadas
Editar `src/lib/locations.ts`.
