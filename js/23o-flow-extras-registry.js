// js/23o-flow-extras-registry.js
// ─── EXTRAS_REGISTRY + renderFlowExtras dispatcher ─────────────────────
// Auto-extracted from js/23-flow-extras.js by patch_23_flow_extras.py

(function () {
  'use strict';

  const FX = window.FX;

  const {
    buildSolarExtras, buildGridExtras, buildBatteryExtras,
    buildBattery2Extras, buildFridgeExtras, buildAcExtras,
    buildWaterTankExtras, buildMotorExtras, buildWmExtras, buildPcExtras,
    BAT2_IDS
  } = FX;

  async function buildWeatherExtras() {
      try {
        const raw = localStorage.getItem('lhr_weather_v2');
        if (!raw) return '<div style="color:var(--text-muted);font-size:12px;">Weather data not loaded yet.</div>';
        const d = JSON.parse(raw).data || {};
        const c = d.current || {};
        const aq = d.airQuality || {};
        const aqi = aq.us_aqi;
        const cat = aqi == null ? '—'
          : aqi <= 50 ? 'Good'
          : aqi <= 100 ? 'Moderate'
          : aqi <= 150 ? 'Unhealthy (Sensitive)'
          : aqi <= 200 ? 'Unhealthy'
          : aqi <= 300 ? 'Very Unhealthy'
          : 'Hazardous';
        const clr = aqi == null ? 'var(--text-muted)'
          : aqi <= 50 ? '#4ade80'
          : aqi <= 100 ? '#facc15'
          : aqi <= 150 ? '#fb923c'
          : aqi <= 200 ? '#f87171'
          : aqi <= 300 ? '#c084fc' : '#ef4444';
        const vis = c.visibility != null
          ? (c.visibility >= 1000 ? `${(c.visibility / 1000).toFixed(1)} km` : `${Math.round(c.visibility)} m`)
          : '—';
        const isFog = (c.weather_code === 45 || c.weather_code === 48);
        const condNote = isFog && aqi >= 150
          ? 'Smog / Fog (WMO ' + c.weather_code + ')'
          : isFog
          ? 'Fog / Mist (WMO ' + c.weather_code + ')'
          : (aqi >= 150 || (aq.pm2_5 != null && aq.pm2_5 >= 55))
          ? 'Heavy Smoke / Smog particulates'
          : (c.visibility != null && c.visibility < 5000 ? 'Haze / Reduced visibility' : 'Normal visibility');

        let html = '';
        html += FX.row('US AQI', aqi != null ? `${Math.round(aqi)} (${cat})` : '—', { color: clr });
        html += FX.row('PM2.5 (Smoke/Smog)', aq.pm2_5 != null ? `${aq.pm2_5.toFixed(1)} µg/m³` : '—', { color: '#fb923c' });
        html += FX.row('PM10 (Coarse/Dust)', aq.pm10 != null ? `${aq.pm10.toFixed(1)} µg/m³` : '—');
        html += FX.row('Dust', aq.dust != null ? `${aq.dust.toFixed(1)} µg/m³` : '—');
        html += FX.row('Visibility & Fog/Smoke', vis, { sub: condNote });
        if (d.daily && d.daily.sunrise && d.daily.sunset) {
          const sr = String(d.daily.sunrise[0] || '').split('T')[1] || '';
          const ss = String(d.daily.sunset[0] || '').split('T')[1] || '';
          if (sr && ss) html += FX.row('Sunrise / Sunset', `${sr} / ${ss}`);
        }
        return html;
      } catch (e) {
        return '<div style="color:var(--text-muted);font-size:12px;">Weather extra info unavailable.</div>';
      }
    }

  const EXTRAS_REGISTRY = {
      weather: { build: () => buildWeatherExtras() },
      solar:   { build: () => buildSolarExtras() },
      grid:    { build: () => buildGridExtras() },
      battery: { build: () => buildBatteryExtras() },
      fridge:  { build: () => buildFridgeExtras() },
      fridge1: { build: () => (typeof FX.buildFridge1Extras === 'function' ? FX.buildFridge1Extras() : FX.buildFridgeExtras()) },
      fridge2: { build: () => (typeof FX.buildFridge2Extras === 'function' ? FX.buildFridge2Extras() : FX.buildFridgeExtras()) },
      k15:     { build: () => buildAcExtras('k15') },
      k1:      { build: () => buildAcExtras('k1') },
      haier:   { build: () => buildAcExtras('haier') },
      water:   { build: () => buildWaterTankExtras() },
      motor:   { build: () => buildMotorExtras() },
      wm:      { build: () => buildWmExtras() },
      pc:      { build: () => buildPcExtras() },
      battery2:{ build: () => buildBattery2Extras() }
    };

  async function renderFlowExtras(boxKey, containerEl) {
      const entry = EXTRAS_REGISTRY[boxKey];
      if (!entry || !containerEl) {
        if (containerEl) containerEl.style.display = 'none';
        return;
      }
      containerEl.style.display = '';
      containerEl.innerHTML = '<div style="color:var(--text-muted);font-size:12px;">Loading extra info…</div>';
      try {
        const html = await entry.build();
        containerEl.innerHTML = html || '<div style="color:var(--text-muted);font-size:12px;">Nothing extra to show.</div>';
      } catch (e) {
        console.warn('flow-extras error for ' + boxKey, e);
        containerEl.innerHTML = '<div style="color:var(--text-muted);font-size:12px;">Extra info unavailable.</div>';
      }
    }


  // ── Attach shared symbols to FX ──
  FX.renderFlowExtras = renderFlowExtras;
  FX.EXTRAS_REGISTRY = EXTRAS_REGISTRY;

  // ── Backwards-compatible window aliases ──
  window.renderFlowExtras = renderFlowExtras;
  window.FLOW_EXTRAS_REGISTRY = EXTRAS_REGISTRY;
  window.BATTERY2_FEED_IDS = BAT2_IDS;
})();
