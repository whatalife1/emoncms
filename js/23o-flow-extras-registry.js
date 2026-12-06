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

  // WEATHER_FOG_SOLAR_V4
  function _injectWeatherPopupStyles() {
    if (document.getElementById('fd-weather-popup-styles')) return;
    const st = document.createElement('style');
    st.id = 'fd-weather-popup-styles';
    st.textContent = `
      @keyframes fdWxRainFall {
        0%   { transform: translate(0, -18px); opacity: 0; }
        15%  { opacity: 0.85; }
        85%  { opacity: 0.85; }
        100% { transform: translate(-18px, 165px); opacity: 0; }
      }
      @keyframes fdWxSnowFall {
        0%   { transform: translate(0, -10px); opacity: 0; }
        20%  { opacity: 0.9; }
        100% { transform: translate(12px, 165px); opacity: 0; }
      }
      @keyframes fdWxDriftSlow {
        0%, 100% { transform: translateX(-10px); }
        50%      { transform: translateX(14px); }
      }
      @keyframes fdWxDriftFast {
        0%, 100% { transform: translateX(12px); }
        50%      { transform: translateX(-16px); }
      }
      @keyframes fdWxFloatParticle {
        0%   { transform: translate(0px, 0px); opacity: 0.25; }
        50%  { transform: translate(14px, -9px); opacity: 0.85; }
        100% { transform: translate(0px, 0px); opacity: 0.25; }
      }
      @keyframes fdWxSunPulse {
        0%, 100% { transform: scale(1); opacity: 0.35; }
        50%      { transform: scale(1.12); opacity: 0.55; }
      }
      @keyframes fdWxFlash {
        0%, 88%, 92%, 100% { opacity: 0; }
        89%, 91% { opacity: 0.55; }
      }
      @keyframes fdWxRipple {
        0%   { transform: scale(0.4); opacity: 0.7; }
        100% { transform: scale(1.8); opacity: 0; }
      }
      .fd-wx-rain-drop { animation: fdWxRainFall linear infinite; }
      .fd-wx-snow-flake { animation: fdWxSnowFall linear infinite; }
      .fd-wx-drift-slow { animation: fdWxDriftSlow 9s ease-in-out infinite; }
      .fd-wx-drift-fast { animation: fdWxDriftFast 6s ease-in-out infinite; }
      .fd-wx-particle { animation: fdWxFloatParticle ease-in-out infinite; }
      .fd-wx-sun-halo { transform-origin: center; animation: fdWxSunPulse 4s ease-in-out infinite; }
      .fd-wx-flash { animation: fdWxFlash 4.5s infinite; }
      .fd-wx-ripple { transform-origin: center; animation: fdWxRipple 1.6s ease-out infinite; }
      .fd-wx-card {
        background: var(--bg-card); border: 1px solid var(--border);
        border-radius: 10px; padding: 10px 12px;
      }
      .fd-wx-grid {
        display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;
      }
      @media (min-width: 520px) {
        .fd-wx-grid { grid-template-columns: repeat(3, 1fr); }
      }
      .fd-wx-metric {
        background: rgba(255,255,255,0.03); border: 1px solid var(--border);
        border-radius: 8px; padding: 7px 9px; text-align: left;
      }
      .fd-wx-metric .lbl {
        font-size: 9.5px; font-weight: 800; text-transform: uppercase;
        letter-spacing: .04em; color: var(--text-muted);
      }
      .fd-wx-metric .val {
        font-size: 14px; font-weight: 800; margin-top: 2px;
        font-variant-numeric: tabular-nums;
      }
      .fd-wx-metric .sub {
        font-size: 10px; color: var(--text-muted); margin-top: 1px;
      }
      .fd-wx-hourly-strip {
        display: flex; gap: 6px; overflow-x: auto; padding: 4px 0 6px;
        -webkit-overflow-scrolling: touch; scrollbar-width: thin;
      }
      .fd-wx-hour-item {
        flex: 0 0 72px; background: rgba(255,255,255,0.03);
        border: 1px solid var(--border); border-radius: 8px;
        padding: 7px 4px; text-align: center;
        display: flex; flex-direction: column; gap: 2px; align-items: center;
      }
    `;
    document.head.appendChild(st);
  }

  function _wxEscape(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function _wxWmoInfo(code, isDay) {
    if (code === 0) return { icon: isDay === 0 ? '🌙' : '☀', label: 'Clear Sky' };
    if (code === 1) return { icon: isDay === 0 ? '🌙' : '🌤', label: 'Mainly Clear' };
    if (code === 2) return { icon: '⛅', label: 'Partly Cloudy' };
    if (code === 3) return { icon: '☁', label: 'Overcast' };
    if (code === 45) return { icon: '🌫', label: 'Fog' };
    if (code === 48) return { icon: '🌫', label: 'Depositing Rime Fog' };
    if (code >= 51 && code <= 55) return { icon: '🌦', label: 'Drizzle' };
    if (code >= 56 && code <= 57) return { icon: '🌧', label: 'Freezing Drizzle' };
    if (code === 61 || code === 80) return { icon: '🌧', label: 'Light Rain' };
    if (code === 63 || code === 81) return { icon: '🌧', label: 'Moderate Rain' };
    if (code === 65 || code === 82) return { icon: '🌧', label: 'Heavy Rain' };
    if (code >= 71 && code <= 77) return { icon: '❄', label: 'Snow' };
    if (code >= 95) return { icon: '⛈', label: 'Thunderstorm' };
    return { icon: '🌤', label: 'Fair' };
  }

  function _wxWindCompass(deg) {
    if (deg == null || isNaN(deg)) return '';
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return dirs[Math.round(((deg % 360) / 45)) % 8];
  }

  function _wxAqiMeta(aqi) {
    if (aqi == null || isNaN(aqi)) {
      return { cat: 'Unknown', color: '#94a3b8', bg: 'rgba(148,163,184,0.16)', advice: 'Air quality data unavailable.' };
    }
    const v = Math.round(aqi);
    if (v <= 50) return {
      cat: 'Good', color: '#4ade80', bg: 'rgba(74,222,128,0.16)',
      advice: 'Clean, crisp air. Safe for outdoor activities and natural ventilation.'
    };
    if (v <= 100) return {
      cat: 'Moderate', color: '#facc15', bg: 'rgba(250,204,21,0.16)',
      advice: 'Acceptable air quality; unusually sensitive people may feel mild irritation.'
    };
    if (v <= 150) return {
      cat: 'Unhealthy (Sensitive)', color: '#fb923c', bg: 'rgba(251,146,60,0.18)',
      advice: 'Light haze/smoke present. Sensitive groups should limit prolonged outdoor exertion.'
    };
    if (v <= 200) return {
      cat: 'Unhealthy', color: '#f87171', bg: 'rgba(248,113,113,0.18)',
      advice: 'Noticeable smoke/smog smell & haze. Reduce heavy outdoor activity; consider wearing a mask.'
    };
    if (v <= 300) return {
      cat: 'Very Unhealthy', color: '#c084fc', bg: 'rgba(192,132,252,0.20)',
      advice: 'Heavy smoke/smog blanket. Throat & eye irritation likely — keep windows closed, run purifier, and wear an N95 mask outside.'
    };
    return {
      cat: 'Hazardous', color: '#ef4444', bg: 'rgba(239,68,68,0.22)',
      advice: 'Severe toxic smog. Avoid going outdoors; seal windows and use air filtration indoors.'
    };
  }

  // WEATHER_24H_SOLAR_V7
  function _wxEstSolarKwh(radMj) {
    if (radMj == null || isNaN(radMj)) return null;
    const kwp = (typeof solarCfg !== 'undefined' && solarCfg) ? (solarCfg.panelWatts * solarCfg.panelCount) / 1000 : 5.22;
    const eff = (typeof solarCfg !== 'undefined' && solarCfg?.sysEff) ? solarCfg.sysEff : 0.82;
    return (radMj * 0.27778) * kwp * eff * 1.05;
  }

  function _wxHourlyPanelWatts(isoHourKey, ghiWm2) {
    if (ghiWm2 == null || isNaN(ghiWm2) || ghiWm2 <= 2) return 0;
    const peakW = (typeof solarCfg !== 'undefined' && solarCfg)
      ? (solarCfg.panelWatts * solarCfg.panelCount)
      : 5220;
    const eff = (typeof solarCfg !== 'undefined' && solarCfg?.sysEff) ? solarCfg.sysEff : 0.82;
    const tilt = (typeof solarCfg !== 'undefined' && solarCfg?.tiltDeg != null) ? solarCfg.tiltDeg : 10;
    const az = (typeof solarCfg !== 'undefined' && solarCfg?.azimuthDeg != null) ? solarCfg.azimuthDeg : 200;

    if (typeof _solarPos === 'function' && typeof _poa === 'function' && typeof _doy === 'function' && typeof _R === 'function') {
      const [datePart, timePart] = String(isoHourKey).split('T');
      const [y, mo, d] = datePart.split('-').map(Number);
      const h = parseInt(timePart, 10);
      const pos = _solarPos(y, mo, d, h + 0.5);
      let dni = 0, dhi = 0;
      if (pos.elev > 3 && ghiWm2 > 5) {
        const elevR = _R(pos.elev);
        const sinElev = Math.sin(elevR);
        const doy2 = _doy(y, mo, d);
        const Iext = 1367 * (1 + 0.033 * Math.cos(_R(360 * doy2 / 365)));
        const kt = Math.min(1.0, ghiWm2 / (Iext * sinElev));
        const df = kt <= 0.22 ? 1.0 - 0.09 * kt
                 : kt <= 0.80 ? 0.9511 - 0.1604*kt + 4.388*kt*kt - 16.638*kt*kt*kt + 12.336*kt*kt*kt*kt
                 : 0.165;
        dhi = df * ghiWm2;
        dni = sinElev > 0.01 ? Math.max(0, (ghiWm2 - dhi) / sinElev) : 0;
      } else {
        dhi = ghiWm2 * 0.15;
      }
      const poa = _poa(pos.elev, pos.az, tilt, az, { ghi: ghiWm2, dni, dhi });
      return Math.max(0, (poa / 1000) * peakW * eff);
    }
    return Math.max(0, (ghiWm2 / 1000) * peakW * eff);
  }

  function _wxEstDaySolarKwh(d, isoDate, fallbackRadMj) {
    const h = d?.hourly;
    if (h && Array.isArray(h.time) && Array.isArray(h.shortwave_radiation) && isoDate) {
      let sumWh = 0, found = 0;
      for (let hr = 0; hr < 24; hr++) {
        const key = `${isoDate}T${String(hr).padStart(2, '0')}:00`;
        const idx = h.time.indexOf(key);
        if (idx !== -1 && h.shortwave_radiation[idx] != null) {
          sumWh += _wxHourlyPanelWatts(key, h.shortwave_radiation[idx]);
          found++;
        }
      }
      if (found > 0) return sumWh / 1000;
    }
    return _wxEstSolarKwh(fallbackRadMj);
  }

  function _wxVisStr(visM) {
    if (visM == null || isNaN(visM)) return '--';
    return visM >= 1000 ? `${(visM / 1000).toFixed(1)}km` : `${Math.round(visM)}m`;
  }

  function _wxAnalyzeDayFog(d, isoDate) {
    const h = d.hourly;
    if (!h || !Array.isArray(h.time)) return null;
    let minVis = null, minVisHour = null;
    let solarVisSum = 0, solarVisCnt = 0;
    let fogHrs = 0;
    let minSpread = null;
    let windSum = 0, windCnt = 0;
    let clearsHour = null;
    let hadMorningLowVis = false;

    for (let hr = 0; hr < 24; hr++) {
      const key = `${isoDate}T${String(hr).padStart(2, '0')}:00`;
      const idx = h.time.indexOf(key);
      if (idx === -1) continue;

      const vis = h.visibility?.[idx];
      const code = h.weather_code?.[idx];
      const t = h.temperature_2m?.[idx];
      const td = h.dew_point_2m?.[idx];
      const wind = h.wind_speed_10m?.[idx];

      if (hr >= 4 && hr <= 13 && vis != null) {
        if (minVis == null || vis < minVis) { minVis = vis; minVisHour = hr; }
        if (vis < 3000 || code === 45 || code === 48) hadMorningLowVis = true;
      }
      if (hr >= 8 && hr <= 16 && vis != null) {
        solarVisSum += vis;
        solarVisCnt++;
      }
      if (code === 45 || code === 48) fogHrs++;
      if (hr <= 10 && t != null && td != null) {
        const sp = t - td;
        if (minSpread == null || sp < minSpread) minSpread = sp;
      }
      if (hr <= 10 && wind != null) {
        windSum += wind;
        windCnt++;
      }
      if (hadMorningLowVis && clearsHour == null && hr >= 8 && hr <= 17) {
        if ((vis == null || vis >= 3000) && code !== 45 && code !== 48) {
          clearsHour = hr;
        }
      }
    }

    const solarAvgVis = solarVisCnt > 0 ? solarVisSum / solarVisCnt : null;
    const calmWind = windCnt > 0 ? windSum / windCnt : 99;

    let level = 0, badge = '🟢 Clear', color = '#4ade80';
    if ((minVis != null && minVis < 1000) || fogHrs >= 3 || (minSpread != null && minSpread <= 1.0 && calmWind < 8 && (minVis == null || minVis < 2500))) {
      level = 3; badge = '🔴 Heavy Fog'; color = '#ef4444';
    } else if ((minVis != null && minVis < 2500) || fogHrs >= 1 || (minSpread != null && minSpread <= 1.8 && calmWind < 10 && (minVis == null || minVis < 5000))) {
      level = 2; badge = '🟠 Mod Fog'; color = '#fb923c';
    } else if ((minVis != null && minVis < 5000) || (solarAvgVis != null && solarAvgVis < 6000) || (minSpread != null && minSpread <= 2.5 && calmWind < 10)) {
      level = 1; badge = '🟡 Mist/Haze'; color = '#facc15';
    }

    let clearText = '';
    if (level >= 1 && hadMorningLowVis) {
      if (clearsHour != null) {
        const h12 = (clearsHour % 12 || 12) + (clearsHour >= 12 ? 'pm' : 'am');
        clearText = `Clears ~${h12}`;
      } else {
        clearText = 'Persists all day';
      }
    }

    return { level, badge, color, minVis, minVisHour, solarAvgVis, fogHrs, minSpread, clearText };
  }

  // WEATHER_REALISTIC_CANVAS_V6 (with live Visibility Simulator Slider)
  function _startWeatherSceneCanvas(params) {
    const canvas = document.getElementById('fd-wx-scene-canvas');
    if (!canvas) return;
    if (window._fdWxRafId) {
      cancelAnimationFrame(window._fdWxRafId);
      window._fdWxRafId = null;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const {
      isDay, wCode, cloudPct, precipMm, aqi, pm25, visM, windSpeed
    } = params;

    const isStorm = wCode >= 95;
    const isSnow = wCode >= 71 && wCode <= 77;
    const isDrizzle = (wCode >= 51 && wCode <= 57);
    const isRain = !isSnow && ((wCode >= 51 && wCode <= 67) || (wCode >= 80 && wCode <= 82) || isStorm || (precipMm != null && precipMm > 0.1));
    const isHeavyRain = isStorm || wCode === 65 || wCode === 82;
    const liveIsFog = wCode === 45 || wCode === 48 || (visM != null && visM < 1500);
    const liveHasSmog = (aqi != null && aqi >= 150) || (pm25 != null && pm25 >= 55);
    const liveHasHaze = !liveHasSmog && ((aqi != null && aqi >= 100) || (visM != null && visM < 5000));
    const liveVisKm = Math.max(0.2, (visM != null && !isNaN(visM) ? visM : 10000) / 1000);
    const windKmh = windSpeed != null && !isNaN(windSpeed) ? windSpeed : 8;
    const nightMode = (isDay === 0);

    // Live interactive state updated by the visibility slider
    const simState = {
      visKm: liveVisKm,
      isSimulated: false
    };
    window._fdWxSimState = simState;

    // Deterministic seeded PRNG
    let seed = 42197;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Crescent moon scratch canvas
    const moonCanvas = document.createElement('canvas');
    moonCanvas.width = 64;
    moonCanvas.height = 64;
    const mctx = moonCanvas.getContext('2d');
    mctx.fillStyle = '#fef3c7';
    mctx.beginPath();
    mctx.arc(32, 32, 14, 0, Math.PI * 2);
    mctx.fill();
    mctx.globalCompositeOperation = 'destination-out';
    mctx.beginPath();
    mctx.arc(38, 27, 12.5, 0, Math.PI * 2);
    mctx.fill();

    const stars = Array.from({ length: 42 }, () => ({
      x: rand(), y: rand() * 0.58,
      r: 0.6 + rand() * 1.1,
      phase: rand() * Math.PI * 2,
      speed: 0.8 + rand() * 1.6
    }));

    const makeBuildings = (count, minH, maxH, minW, maxW) => {
      const arr = [];
      let cur = -0.02;
      for (let i = 0; i < count; i++) {
        const w = minW + rand() * (maxW - minW);
        const h = minH + rand() * (maxH - minH);
        const dome = rand() > 0.84;
        const spire = !dome && rand() > 0.86;
        const winRows = Math.floor(h / 9);
        const winCols = Math.max(1, Math.floor((w * 420) / 10));
        const litWins = [];
        for (let r = 0; r < winRows; r++) {
          for (let c = 0; c < winCols; c++) {
            if (rand() > 0.62) litWins.push([r, c]);
          }
        }
        arr.push({ x: cur, w, h, dome, spire, winRows, winCols, litWins });
        cur += w * (0.72 + rand() * 0.45);
      }
      return arr;
    };
    const farBuildings = makeBuildings(26, 26, 68, 0.032, 0.068);
    const midBuildings = makeBuildings(18, 18, 50, 0.042, 0.085);

    const cloudFactor = Math.max(0, Math.min(1, (cloudPct || 0) / 100));
    const numClouds = (isRain || isStorm) ? 9 : Math.max(4, Math.round(cloudFactor * 8));
    const clouds = Array.from({ length: numClouds }, (_, idx) => {
      const puffs = Array.from({ length: 7 }, () => ({
        ox: (rand() - 0.5) * 110,
        oy: (rand() - 0.5) * 16,
        r: 26 + rand() * 32
      }));
      return {
        x: rand() * 520 - 50,
        y: 18 + (idx % 3) * 16 + rand() * 10,
        speed: (3 + rand() * 4.5) * (0.6 + windKmh / 25),
        scale: 0.8 + rand() * 0.65,
        baseAlpha: (isRain || isStorm) ? (0.36 + rand() * 0.2) : (0.14 + cloudFactor * 0.28),
        puffs
      };
    });

    // Always pre-allocate smog/fog layers & motes so sliding down to 0.5km creates fog smoothly!
    const smogBands = Array.from({ length: 12 }, (_, idx) => ({
      x: rand() * 500 - 40,
      y: 78 + (idx % 4) * 20 + rand() * 10,
      rx: 105 + rand() * 115,
      ry: 15 + rand() * 15,
      speed: (idx % 2 === 0 ? 1 : -1) * (4 + rand() * 6),
      baseAlpha: 0.14 + rand() * 0.12
    }));

    const motes = Array.from({ length: 50 }, () => ({
      x: rand(),
      y: 0.12 + rand() * 0.82,
      r: 0.6 + rand() * 1.1,
      vx: (0.008 + rand() * 0.016) * (windKmh > 12 ? 1.4 : 0.8),
      vy: (rand() - 0.5) * 0.005,
      baseAlpha: 0.12 + rand() * 0.26,
      phase: rand() * Math.PI * 2
    }));

    const dropCount = isHeavyRain ? 135 : (isDrizzle ? 48 : (isRain ? 90 : 0));
    const rainDrops = Array.from({ length: dropCount }, () => {
      const z = 0.35 + rand() * 0.65;
      return {
        x: rand() * 1.2 - 0.1,
        y: rand(),
        z,
        len: (isDrizzle ? 7 : 12) + z * (isHeavyRain ? 14 : 9),
        speed: (isDrizzle ? 1.4 : 2.1) + z * 1.8
      };
    });
    const splashes = [];

    const snowFlakes = isSnow ? Array.from({ length: 65 }, () => ({
      x: rand(), y: rand(),
      r: 1.0 + rand() * 2.1,
      speed: 0.16 + rand() * 0.25,
      sway: rand() * Math.PI * 2
    })) : [];

    let flashAlpha = 0;
    let nextFlashAt = 1.8 + rand() * 3.5;
    let boltPts = [];

    const lerpRgb = (a, b, t) => [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
    const rgbStr = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

    let lastTs = performance.now();
    let elapsed = 0;

    function drawFrame(now) {
      const modal = document.getElementById('flow-detail-modal');
      if (!canvas.isConnected || (modal && !modal.classList.contains('open'))) {
        window._fdWxRafId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      const rect = canvas.getBoundingClientRect();
      const W = rect.width;
      const H = rect.height;
      if (W < 20 || H < 20) {
        window._fdWxRafId = requestAnimationFrame(drawFrame);
        return;
      }

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(W * dpr);
      const targetH = Math.round(H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Compute dynamic atmospheric parameters from current simState.visKm
      const visKm = Math.max(0.2, simState.visKm);
      // Clarity 0 (dense 0.2km) -> 1 (clear 10+ km)
      const clarity = Math.max(0, Math.min(1, (visKm - 0.5) / 9.5));
      const hazeAmount = 1 - clarity;

      // Blend smog vs cool fog: if live is smoggy, keep smog tint when visKm < 8km; below 1.2km add dense white fog
      const effSmog = liveHasSmog
        ? Math.max(0, Math.min(0.85, (1 - Math.max(0, (visKm - 1.5) / 7.5)) * (0.42 + ((aqi || 180) - 120) / 360)))
        : (visKm < 6 ? Math.max(0, (6 - visKm) / 10) * 0.35 : 0);
      const effFog = (liveIsFog || visKm < 2.2)
        ? Math.max(0, Math.min(0.95, (2.4 - visKm) / 2.2))
        : 0;

      // Dynamic Sky Colors
      let skyTop = [14, 72, 128], skyMid = [38, 118, 178], skyHor = [132, 178, 212];
      if (isStorm) {
        skyTop = [10, 14, 24]; skyMid = [22, 30, 46]; skyHor = [48, 56, 72];
      } else if (nightMode) {
        skyTop = [5, 8, 20]; skyMid = [14, 24, 52]; skyHor = [28, 42, 74];
      } else if (isRain) {
        skyTop = [22, 34, 52]; skyMid = [48, 64, 84]; skyHor = [82, 94, 108];
      } else if (cloudPct >= 65 && visKm >= 5) {
        skyTop = [32, 54, 82]; skyMid = [68, 92, 118]; skyHor = [124, 140, 156];
      }

      if (effSmog > 0.02) {
        const smogTop = nightMode ? [32, 22, 24] : [74, 48, 30];
        const smogMid = nightMode ? [48, 34, 32] : [118, 78, 46];
        const smogHor = nightMode ? [66, 48, 42] : [164, 112, 68];
        skyTop = lerpRgb(skyTop, smogTop, effSmog);
        skyMid = lerpRgb(skyMid, smogMid, effSmog);
        skyHor = lerpRgb(skyHor, smogHor, effSmog);
      }

      if (effFog > 0.02) {
        const fogTop = nightMode ? [28, 34, 44] : [88, 100, 114];
        const fogMid = nightMode ? [44, 52, 64] : [136, 148, 160];
        const fogHor = nightMode ? [64, 74, 86] : [188, 198, 206];
        skyTop = lerpRgb(skyTop, fogTop, effFog * 0.78);
        skyMid = lerpRgb(skyMid, fogMid, effFog * 0.85);
        skyHor = lerpRgb(skyHor, fogHor, effFog * 0.92);
      }

      // 1. Sky Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
      skyGrad.addColorStop(0, rgbStr(skyTop));
      skyGrad.addColorStop(0.58, rgbStr(skyMid));
      skyGrad.addColorStop(1, rgbStr(skyHor));
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // 2. Celestial Body
      const sunX = W * 0.78;
      const sunY = H * 0.25;
      if (nightMode) {
        stars.forEach(s => {
          const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * s.speed + s.phase));
          const starOp = tw * Math.max(0, 1 - cloudFactor * 0.65 - effSmog * 0.8 - effFog * 0.9);
          if (starOp > 0.04) {
            ctx.fillStyle = `rgba(241, 245, 249, ${starOp.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
            ctx.fill();
          }
        });
        if (!isStorm) {
          const moonOp = Math.max(0.08, 0.94 - cloudFactor * 0.45 - effSmog * 0.45 - effFog * 0.7);
          const mHalo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 46);
          mHalo.addColorStop(0, `rgba(254, 243, 199, ${(moonOp * 0.35).toFixed(2)})`);
          mHalo.addColorStop(1, 'rgba(254, 243, 199, 0)');
          ctx.fillStyle = mHalo;
          ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2); ctx.fill();
          ctx.save();
          ctx.globalAlpha = moonOp;
          ctx.drawImage(moonCanvas, sunX - 24, sunY - 24, 48, 48);
          ctx.restore();
        }
      } else if (!isStorm) {
        const sunVis = Math.max(0.12, (1 - cloudFactor * 0.45) * (0.3 + clarity * 0.7) * (1 - effFog * 0.65));
        const sunCore = effSmog > 0.25 ? [255, 168, 86] : [255, 244, 196];
        const sunGlow = effSmog > 0.25 ? [245, 130, 56] : [253, 224, 108];

        const outerR = effSmog > 0.2 ? 105 : 88;
        const gOut = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, outerR);
        gOut.addColorStop(0, rgbStr(sunCore, sunVis * 0.65));
        gOut.addColorStop(0.32, rgbStr(sunGlow, sunVis * 0.28));
        gOut.addColorStop(1, rgbStr(sunGlow, 0));
        ctx.fillStyle = gOut;
        ctx.beginPath(); ctx.arc(sunX, sunY, outerR, 0, Math.PI * 2); ctx.fill();

        const discR = (effSmog > 0.25 || effFog > 0.25) ? 16 : 13;
        const gDisc = ctx.createRadialGradient(sunX, sunY, 1, sunX, sunY, discR);
        gDisc.addColorStop(0, rgbStr([255, 252, 235], Math.min(1, sunVis * 1.15)));
        gDisc.addColorStop(0.75, rgbStr(sunCore, sunVis * 0.9));
        gDisc.addColorStop(1, rgbStr(sunGlow, 0));
        ctx.fillStyle = gDisc;
        ctx.beginPath(); ctx.arc(sunX, sunY, discR, 0, Math.PI * 2); ctx.fill();
      }

      // 3. Far City Skyline — TRUE Beer-Lambert extinction: 1 - exp(-d / visKm)
      const groundY = H - 14;
      const farFogBlend = Math.min(0.98, 1 - Math.exp(-3.4 / visKm));
      const farBaseRgb = lerpRgb([18, 26, 40], skyHor, farFogBlend);
      ctx.fillStyle = rgbStr(farBaseRgb);
      farBuildings.forEach(b => {
        const bx = b.x * W;
        const bw = b.w * W;
        const bh = b.h * (H / 185);
        const by = groundY - bh;
        ctx.fillRect(bx, by, bw, bh + 14);
        if (b.dome) {
          ctx.beginPath();
          ctx.arc(bx + bw / 2, by, bw * 0.32, Math.PI, 0);
          ctx.fill();
        } else if (b.spire) {
          ctx.fillRect(bx + bw * 0.45, by - 9, Math.max(1.5, bw * 0.1), 9);
        }
      });

      // 4. Midground Skyline — closer distance (~1.2 km)
      const midFogBlend = Math.min(0.95, 1 - Math.exp(-1.2 / visKm));
      const midBaseRgb = lerpRgb([10, 14, 24], skyHor, midFogBlend);
      midBuildings.forEach(b => {
        const bx = b.x * W;
        const bw = b.w * W;
        const bh = b.h * (H / 185);
        const by = groundY - bh;
        ctx.fillStyle = rgbStr(midBaseRgb);
        ctx.fillRect(bx, by, bw, bh + 14);
        if ((nightMode || isStorm || isRain) && midFogBlend < 0.85) {
          const winOp = (1 - midFogBlend) * (nightMode ? 0.58 : 0.25);
          ctx.fillStyle = `rgba(253, 224, 130, ${winOp.toFixed(2)})`;
          b.litWins.forEach(([r, c]) => {
            const wx = bx + 3 + c * 7;
            const wy = by + 4 + r * 8;
            if (wx + 3 < bx + bw - 2 && wy + 4 < groundY - 2) {
              ctx.fillRect(wx, wy, 3, 4);
            }
          });
        }
      });

      // 5. Soft Layered Stratus/Cumulus Clouds (horizontally flattened puffs)
      const cloudTopRgb = isStorm ? [64, 74, 92] : (isRain ? [92, 104, 120] : (effSmog > 0.25 ? [178, 146, 118] : [226, 232, 240]));
      const cloudBotRgb = isStorm ? [24, 30, 42] : (isRain ? [44, 52, 66] : (effSmog > 0.25 ? [110, 84, 62] : [148, 163, 184]));
      clouds.forEach(cl => {
        cl.x += cl.speed * dt;
        if (cl.x > W + 130) cl.x = -130;
        const visCloudAlpha = cl.baseAlpha * (0.65 + clarity * 0.35);
        cl.puffs.forEach(p => {
          const px = cl.x + p.ox * cl.scale;
          const py = cl.y + p.oy * cl.scale * 0.5;
          const pr = p.r * cl.scale;
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1.45, 0.46);
          const cg = ctx.createRadialGradient(0, -pr * 0.2, pr * 0.08, 0, pr * 0.1, pr);
          cg.addColorStop(0, rgbStr(cloudTopRgb, visCloudAlpha));
          cg.addColorStop(0.55, rgbStr(cloudBotRgb, visCloudAlpha * 0.65));
          cg.addColorStop(1, rgbStr(cloudBotRgb, 0));
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
      });

      // 6. Low-lying Fog / Smog Haze Bands & PM2.5 Motes (fade out smoothly at high visKm)
      const bandStrength = Math.max(effFog, effSmog, hazeAmount * 0.5);
      if (bandStrength > 0.03) {
        const bandRgb = effFog > effSmog ? [208, 218, 226] : (effSmog > 0.15 ? [176, 112, 58] : [180, 188, 198]);
        smogBands.forEach(b => {
          b.x += b.speed * dt;
          if (b.x > W + b.rx) b.x = -b.rx;
          if (b.x < -b.rx) b.x = W + b.rx;
          ctx.save();
          ctx.translate(b.x, b.y * (H / 185));
          ctx.scale(1, b.ry / b.rx);
          const bg = ctx.createRadialGradient(0, 0, 2, 0, 0, b.rx);
          bg.addColorStop(0, rgbStr(bandRgb, b.baseAlpha * Math.min(1.4, bandStrength * 1.45)));
          bg.addColorStop(1, rgbStr(bandRgb, 0));
          ctx.fillStyle = bg;
          ctx.beginPath(); ctx.arc(0, 0, b.rx, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
      }

      const moteStrength = Math.max(effSmog, hazeAmount * 0.4);
      if (moteStrength > 0.05) {
        const moteColor = effSmog > 0.15 ? '253, 186, 116' : '226, 232, 240';
        motes.forEach(m => {
          m.x += m.vx * dt;
          m.y += m.vy * dt + Math.sin(elapsed * 1.4 + m.phase) * 0.0004;
          if (m.x > 1.03) m.x = -0.03;
          if (m.y < 0.08) m.y = 0.92;
          if (m.y > 0.94) m.y = 0.1;
          const mx = m.x * W;
          const my = m.y * H;
          const ma = m.baseAlpha * Math.min(1.2, moteStrength * 1.3);
          const mg = ctx.createRadialGradient(mx, my, 0, mx, my, m.r * 2.1);
          mg.addColorStop(0, `rgba(${moteColor}, ${ma.toFixed(2)})`);
          mg.addColorStop(1, `rgba(${moteColor}, 0)`);
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(mx, my, m.r * 2.1, 0, Math.PI * 2); ctx.fill();
        });
      }

      // 7. Foreground Rooftop + Tilted Solar Panels
      ctx.fillStyle = isRain ? '#090d14' : '#0a0a0d';
      ctx.fillRect(0, groundY, W, H - groundY);
      ctx.save();
      ctx.fillStyle = isRain ? '#162436' : '#0f172a';
      ctx.strokeStyle = isRain ? 'rgba(147, 197, 253, 0.35)' : (clarity > 0.7 ? 'rgba(250, 204, 21, 0.32)' : 'rgba(148, 163, 184, 0.22)');
      ctx.lineWidth = 1;
      [0.44, 0.51, 0.58].forEach(pxFrac => {
        const px = W * pxFrac;
        ctx.beginPath();
        ctx.moveTo(px, groundY);
        ctx.lineTo(px + 12, groundY - 12);
        ctx.lineTo(px + 30, groundY - 12);
        ctx.lineTo(px + 18, groundY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();

      if (isRain) {
        const wetG = ctx.createLinearGradient(0, groundY, 0, H);
        wetG.addColorStop(0, 'rgba(147, 197, 253, 0.16)');
        wetG.addColorStop(1, 'rgba(147, 197, 253, 0.02)');
        ctx.fillStyle = wetG;
        ctx.fillRect(0, groundY, W, H - groundY);
      }

      // 8. Raindrops & Splashes
      if (rainDrops.length) {
        const tilt = -(0.04 + Math.min(0.22, windKmh / 95));
        rainDrops.forEach(d => {
          d.y += d.speed * dt;
          d.x += tilt * d.speed * dt;
          if (d.y > 0.93) {
            if (splashes.length < 24 && Math.random() < 0.45) {
              splashes.push({ x: d.x * W, y: groundY + 1 + rand() * 6, r: 1, maxR: 4 + d.z * 5, a: 0.55 });
            }
            d.y = -0.08;
            d.x = rand() * 1.2 - 0.05;
          }
          const rx = d.x * W;
          const ry = d.y * H;
          const dx = tilt * d.len * 1.4;
          const dy = d.len;
          ctx.strokeStyle = `rgba(186, 230, 253, ${(0.18 + d.z * 0.45).toFixed(2)})`;
          ctx.lineWidth = 0.7 + d.z * 0.9;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + dx, ry + dy);
          ctx.stroke();
        });

        for (let i = splashes.length - 1; i >= 0; i--) {
          const sp = splashes[i];
          sp.r += 22 * dt;
          sp.a -= 1.5 * dt;
          if (sp.a <= 0 || sp.r >= sp.maxR) {
            splashes.splice(i, 1);
          } else {
            ctx.strokeStyle = `rgba(186, 230, 253, ${sp.a.toFixed(2)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.ellipse(sp.x, sp.y, sp.r, sp.r * 0.32, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // 9. Snowflakes
      if (snowFlakes.length) {
        snowFlakes.forEach(sf => {
          sf.y += sf.speed * dt;
          sf.x += Math.sin(elapsed * 1.6 + sf.sway) * 0.03 * dt;
          if (sf.y > 0.96) { sf.y = -0.04; sf.x = rand(); }
          ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
          ctx.beginPath();
          ctx.arc(sf.x * W, sf.y * H, sf.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 10. Lightning
      if (isStorm) {
        if (elapsed >= nextFlashAt) {
          flashAlpha = 0.75;
          nextFlashAt = elapsed + 2.8 + rand() * 4.5;
          const bx = W * (0.25 + rand() * 0.5);
          boltPts = [[bx, 18]];
          let cx = bx, cy = 18;
          while (cy < groundY - 12) {
            cx += (rand() - 0.5) * 24;
            cy += 14 + rand() * 14;
            boltPts.push([cx, Math.min(groundY, cy)]);
          }
        }
        if (flashAlpha > 0.02) {
          ctx.fillStyle = `rgba(226, 232, 255, ${(flashAlpha * 0.35).toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
          if (boltPts.length > 1) {
            ctx.save();
            ctx.strokeStyle = `rgba(254, 249, 195, ${flashAlpha.toFixed(2)})`;
            ctx.shadowColor = '#93c5fd';
            ctx.shadowBlur = 12;
            ctx.lineWidth = 2;
            ctx.beginPath();
            boltPts.forEach(([px, py], i) => i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py));
            ctx.stroke();
            ctx.restore();
          }
          flashAlpha *= Math.pow(0.04, dt);
        }
      }

      // Bottom readability vignette
      const vig = ctx.createLinearGradient(0, H * 0.45, 0, H);
      vig.addColorStop(0, 'rgba(6, 8, 12, 0)');
      vig.addColorStop(1, 'rgba(6, 8, 12, 0.74)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, H * 0.45, W, H * 0.55);

      window._fdWxRafId = requestAnimationFrame(drawFrame);
    }

    window._fdWxRafId = requestAnimationFrame(drawFrame);
  }

  function _buildRealisticWeatherSceneHtml(opts) {
    const {
      wCode, aqi, pm25, visM, wmoLabel, wmoIcon, tempC, feelsC, rainProb
    } = opts;
    const isFog = wCode === 45 || wCode === 48 || (visM != null && visM < 1500);
    const hasSmog = (aqi != null && aqi >= 150) || (pm25 != null && pm25 >= 55);
    const aqiMeta = _wxAqiMeta(aqi);
    const condBadge = `${wmoIcon} ${wmoLabel}` + (hasSmog ? ' · 💨 Smoke/Smog' : (isFog ? ' · 🌫 Fog' : ''));
    const liveVisKm = Math.max(0.2, (visM != null && !isNaN(visM) ? visM : 10000) / 1000);
    const sliderMax = Math.max(15, Math.ceil(liveVisKm / 5) * 5);

    const visDescForKm = (km, isSim) => {
      const prefix = isSim ? 'Preview' : 'Live';
      if (km < 1.0) return `${prefix} ${km.toFixed(1)} km · 🔴 Dense Fog/Smog — skyline hidden < 1 km, heavy solar loss`;
      if (km < 2.5) return `${prefix} ${km.toFixed(1)} km · 🟠 Heavy Fog/Smog — far skyline vanished, weak diffuse sun`;
      if (km < 5.5) return `${prefix} ${km.toFixed(1)} km · 🟡 Smoke/Haze — distant buildings faded, reduced direct sun`;
      if (km < 8.5) return `${prefix} ${km.toFixed(1)} km · 🌤 Light Haze — skyline mostly visible, good solar`;
      return `${prefix} ${km.toFixed(1)} km · 🟢 Clear Air — sharp distant skyline, maximum direct sunlight`;
    };

    window._fdWxSetVisSlider = function (valKm, updateSliderEl) {
      const km = Math.max(0.2, Math.min(sliderMax, parseFloat(valKm) || liveVisKm));
      const isSim = Math.abs(km - liveVisKm) > 0.15;
      if (window._fdWxSimState) {
        window._fdWxSimState.visKm = km;
        window._fdWxSimState.isSimulated = isSim;
      }
      const pill = document.getElementById('fd-wx-vis-pill');
      if (pill) {
        pill.textContent = `👁 ${km.toFixed(1)}km${isSim ? ' (Preview)' : ''}`;
        pill.style.borderColor = isSim ? '#38bdf8' : 'rgba(255,255,255,0.16)';
        pill.style.color = isSim ? '#38bdf8' : '#e2e8f0';
      }
      const badge = document.getElementById('fd-wx-sim-note');
      if (badge) badge.textContent = visDescForKm(km, isSim);
      const resetBtn = document.getElementById('fd-wx-vis-reset');
      if (resetBtn) {
        resetBtn.style.opacity = isSim ? '1' : '0.45';
        resetBtn.style.borderColor = isSim ? '#facc15' : 'var(--border)';
        resetBtn.style.color = isSim ? '#facc15' : 'var(--text-muted)';
      }
      if (updateSliderEl) {
        const sl = document.getElementById('fd-wx-vis-slider');
        if (sl) sl.value = km.toFixed(1);
      }
    };

    setTimeout(() => _startWeatherSceneCanvas(opts), 20);

    return `
      <div style="display:flex;flex-direction:column;gap:6px;">
        <div style="position:relative;width:100%;height:190px;border-radius:12px;overflow:hidden;border:1px solid var(--border);background:#090d16;">
          <canvas id="fd-wx-scene-canvas" style="width:100%;height:100%;display:block;"></canvas>
          <div style="position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center;gap:6px;pointer-events:none;">
            <span style="padding:4px 10px;border-radius:18px;background:rgba(9,9,11,0.55);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.16);color:#f8fafc;font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${_wxEscape(condBadge)}
            </span>
            <span id="fd-wx-vis-pill" style="padding:4px 9px;border-radius:18px;background:rgba(9,9,11,0.55);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.16);color:#e2e8f0;font-size:11px;font-weight:800;flex-shrink:0;">👁 ${liveVisKm.toFixed(1)}km</span>
          </div>
          <div style="position:absolute;bottom:10px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-end;gap:8px;pointer-events:none;">
            <div>
              <div style="font-size:38px;font-weight:900;line-height:1;color:#ffffff;text-shadow:0 2px 10px rgba(0,0,0,0.85);font-variant-numeric:tabular-nums;">
                ${tempC != null ? Math.round(tempC) + '°C' : '--'}
              </div>
              <div style="font-size:12px;font-weight:700;color:#fde68a;margin-top:3px;text-shadow:0 1px 4px rgba(0,0,0,0.9);">
                Feels like ${feelsC != null ? Math.round(feelsC) + '°C' : '--'}${rainProb != null ? ' · Rain ' + Math.round(rainProb) + '%' : ''}
              </div>
            </div>
            ${aqi != null ? `<div style="padding:6px 11px;border-radius:9px;background:rgba(9,9,11,0.66);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1.5px solid ${aqiMeta.color};color:${aqiMeta.color};font-size:11.5px;font-weight:800;white-space:nowrap;box-shadow:0 2px 10px rgba(0,0,0,0.45);">AQI ${Math.round(aqi)} · ${_wxEscape(aqiMeta.cat)}</div>` : ''}
          </div>
        </div>

        <div class="fd-wx-card" style="padding:8px 10px;text-align:left;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;flex-wrap:wrap;">
            <span style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted);">
              🔭 Visibility Simulator (Preview Scene)
            </span>
            <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">
              <button type="button" onclick="window._fdWxSetVisSlider(0.5,true)" style="padding:2px 6px;border-radius:6px;font-size:10px;font-weight:700;cursor:pointer;background:rgba(255,255,255,0.04);border:1px solid var(--border);color:#ef4444;">0.5km</button>
              <button type="button" onclick="window._fdWxSetVisSlider(2,true)" style="padding:2px 6px;border-radius:6px;font-size:10px;font-weight:700;cursor:pointer;background:rgba(255,255,255,0.04);border:1px solid var(--border);color:#fb923c;">2km</button>
              <button type="button" onclick="window._fdWxSetVisSlider(8,true)" style="padding:2px 6px;border-radius:6px;font-size:10px;font-weight:700;cursor:pointer;background:rgba(255,255,255,0.04);border:1px solid var(--border);color:#38bdf8;">8km</button>
              <button type="button" onclick="window._fdWxSetVisSlider(12,true)" style="padding:2px 6px;border-radius:6px;font-size:10px;font-weight:700;cursor:pointer;background:rgba(255,255,255,0.04);border:1px solid var(--border);color:#4ade80;">12km</button>
              <button type="button" id="fd-wx-vis-reset" onclick="window._fdWxSetVisSlider(${liveVisKm.toFixed(1)},true)" style="padding:2px 7px;border-radius:6px;font-size:10px;font-weight:800;cursor:pointer;background:rgba(255,255,255,0.04);border:1px solid var(--border);color:var(--text-muted);opacity:0.45;">↺ Live (${liveVisKm.toFixed(1)}km)</button>
            </div>
          </div>
          <input type="range" id="fd-wx-vis-slider" min="0.2" max="${sliderMax}" step="0.2" value="${liveVisKm.toFixed(1)}"
            oninput="window._fdWxSetVisSlider(this.value,false)"
            style="width:100%;height:6px;accent-color:#38bdf8;cursor:pointer;">
          <div id="fd-wx-sim-note" style="font-size:10.5px;font-weight:700;color:var(--text-main);margin-top:4px;">
            ${_wxEscape(visDescForKm(liveVisKm, false))}
          </div>
        </div>
      </div>`;
  }
  function _wxShortDate(isoDateStr) {
    if (!isoDateStr) return { dow: '', label: '' };
    const [y, m, d] = isoDateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const dow = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dt.getUTCDay()];
    const mon = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m - 1];
    return { dow, label: `${d} ${mon}` };
  }

  function _wxBuild24hHtml(d) {
    if (!d.hourly || !Array.isArray(d.hourly.time)) return '';
    const items = [];
    const nowMs = Date.now();
    let total24hKwh = 0;

    for (let i = 0; i < 24; i++) {
      const pk = (typeof getKarachiDate === 'function') ? getKarachiDate(nowMs + i * 3600000) : null;
      if (!pk) break;
      const isoKey = `${pk.year}-${String(pk.month).padStart(2, '0')}-${String(pk.day).padStart(2, '0')}T${String(pk.hour).padStart(2, '0')}:00`;
      const idx = d.hourly.time.indexOf(isoKey);
      if (idx === -1) continue;

      const hTemp = d.hourly.temperature_2m?.[idx];
      const hRain = d.hourly.precipitation_probability?.[idx];
      const hCode = d.hourly.weather_code?.[idx];
      const hVis  = d.hourly.visibility?.[idx];
      const hRad  = d.hourly.shortwave_radiation?.[idx];
      const estW  = _wxHourlyPanelWatts(isoKey, hRad);
      total24hKwh += estW / 1000;

      const hIsDay = (pk.hour >= 6 && pk.hour < 18) ? 1 : 0;
      const hWmo = _wxWmoInfo(hCode, hIsDay);

      let hAqi = null;
      if (d.airQualityHourly && Array.isArray(d.airQualityHourly.time)) {
        const aqIdx = d.airQualityHourly.time.indexOf(isoKey);
        if (aqIdx !== -1) hAqi = d.airQualityHourly.us_aqi?.[aqIdx];
      }
      const hAqiClr = _wxAqiMeta(hAqi).color;
      const hr12 = (pk.hour % 12 || 12) + (pk.hour >= 12 ? 'pm' : 'am');
      const visClr = hVis == null ? 'var(--text-muted)' : (hVis < 1500 ? '#ef4444' : hVis < 3500 ? '#fb923c' : '#94a3b8');

      const estLabel = estW >= 1000
        ? `${(estW / 1000).toFixed(1)}kW`
        : `${Math.round(estW)}W`;

      const solarBlock = estW >= 15
        ? `<span style="font-size:10.5px;font-weight:800;color:#4ade80;" title="Expected panel output (${Math.round(hRad || 0)} W/m² irradiance)">⚡${estLabel}</span>` +
          `<span style="font-size:8.5px;color:#facc15;opacity:0.85;">${Math.round(hRad || 0)} W/m²</span>` +
          (hRain != null && hRain >= 20 ? `<span style="font-size:9px;font-weight:700;color:#60a5fa;">💧${Math.round(hRain)}%</span>` : '')
        : `<span style="font-size:9.5px;font-weight:700;color:#60a5fa;">💧${hRain != null ? Math.round(hRain) + '%' : '--'}</span>`;

      items.push(`
        <div class="fd-wx-hour-item">
          <span style="font-size:10px;font-weight:700;color:${i === 0 ? '#facc15' : 'var(--text-muted)'};">${i === 0 ? 'Now' : hr12}</span>
          <span style="font-size:17px;line-height:1.1;">${hWmo.icon}</span>
          <span style="font-size:12.5px;font-weight:800;color:var(--text-main);">${hTemp != null ? Math.round(hTemp) + '°' : '--'}</span>
          ${hVis != null ? `<span style="font-size:9.5px;font-weight:800;color:${visClr};">👁 ${_wxVisStr(hVis)}</span>` : ''}
          ${solarBlock}
          ${hAqi != null ? `<span style="font-size:9.5px;font-weight:800;color:${hAqiClr};">AQI ${Math.round(hAqi)}</span>` : ''}
        </div>`);
    }

    if (!items.length) return '<div style="font-size:11px;color:var(--text-muted);">Hourly data unavailable.</div>';
    const kwp = (typeof solarCfg !== 'undefined' && solarCfg) ? ((solarCfg.panelWatts * solarCfg.panelCount) / 1000).toFixed(1) : '5.2';
    const hdr = `<div style="display:flex;justify-content:space-between;align-items:center;font-size:10.5px;font-weight:700;color:var(--text-muted);margin-bottom:4px;padding:0 2px;">
      <span>⚡ Next 24h Solar Est (${kwp}kW): <b style="color:#4ade80;">~${total24hKwh.toFixed(1)} kWh</b></span>
      <span style="font-size:9.5px;">Scroll →</span>
    </div>`;
    return `${hdr}<div class="fd-wx-hourly-strip">${items.join('')}</div>`;
  }

  function _wxDailyAqiMap(d) {
    const byDate = {};
    const aqH = d.airQualityHourly;
    if (!aqH || !Array.isArray(aqH.time)) return byDate;
    for (let i = 0; i < aqH.time.length; i++) {
      const dateKey = String(aqH.time[i]).split('T')[0];
      const aqi = aqH.us_aqi?.[i];
      const pm  = aqH.pm2_5?.[i];
      if (!byDate[dateKey]) byDate[dateKey] = { maxAqi: null, sumPm: 0, cntPm: 0 };
      if (aqi != null && (byDate[dateKey].maxAqi == null || aqi > byDate[dateKey].maxAqi)) {
        byDate[dateKey].maxAqi = aqi;
      }
      if (pm != null) {
        byDate[dateKey].sumPm += pm;
        byDate[dateKey].cntPm++;
      }
    }
    return byDate;
  }

  function _wxBuildDailyHtml(d, numDays) {
    const daily = d.daily;
    if (!daily || !Array.isArray(daily.time)) {
      return '<div style="font-size:11px;color:var(--text-muted);">Daily forecast unavailable.</div>';
    }
    const pkToday = (typeof getKarachiDate === 'function') ? getKarachiDate(Date.now()) : null;
    const todayIso = pkToday
      ? `${pkToday.year}-${String(pkToday.month).padStart(2, '0')}-${String(pkToday.day).padStart(2, '0')}`
      : daily.time[0];

    const startIdx = Math.max(0, daily.time.indexOf(todayIso));
    const endIdx = Math.min(daily.time.length, startIdx + numDays);
    const aqMap = _wxDailyAqiMap(d);

    const fogDays = [];
    const clearDays = [];
    let rows = '';

    for (let i = startIdx; i < endIdx; i++) {
      const iso = daily.time[i];
      const { dow, label } = _wxShortDate(iso);
      const isToday = (iso === todayIso);
      const code = daily.weather_code?.[i];
      const wmo = _wxWmoInfo(code, 1);
      const tMax = daily.temperature_2m_max?.[i];
      const tMin = daily.temperature_2m_min?.[i];
      const rainProb = daily.precipitation_probability_max?.[i];
      const rainMm = daily.precipitation_sum?.[i];
      const sunHrs = daily.sunshine_duration?.[i] != null ? (daily.sunshine_duration[i] / 3600) : null;
      const radMj = daily.shortwave_radiation_sum?.[i];
      const estSolar = _wxEstDaySolarKwh(d, iso, radMj);

      const fog = _wxAnalyzeDayFog(d, iso);
      if (fog) {
        if (fog.level >= 2) fogDays.push(isToday ? 'Today' : `${dow} ${label.split(' ')[0]}`);
        else if (fog.level === 0) clearDays.push(isToday ? 'Today' : `${dow} ${label.split(' ')[0]}`);
      }

      const aq = aqMap[iso];
      const maxAqi = aq?.maxAqi;
      const aqiMeta = _wxAqiMeta(maxAqi);

      const visSummary = fog && fog.minVis != null
        ? `👁 ${_wxVisStr(fog.minVis)}${fog.solarAvgVis != null ? '→' + _wxVisStr(fog.solarAvgVis) : ''}`
        : '';

      rows += `
        <div style="display:grid;grid-template-columns:56px 24px 1fr auto;align-items:center;gap:6px;padding:7px 4px;border-bottom:1px solid rgba(255,255,255,0.06);font-size:11.5px;">
          <div>
            <div style="font-weight:800;color:${isToday ? '#facc15' : 'var(--text-main)'};">${isToday ? 'Today' : dow}</div>
            <div style="font-size:9.5px;color:var(--text-muted);">${label}</div>
          </div>
          <div style="font-size:17px;text-align:center;">${wmo.icon}</div>
          <div style="display:flex;flex-direction:column;gap:2px;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              ${fog ? `<span style="font-size:10px;font-weight:800;color:${fog.color};">${fog.badge}</span>` : `<span style="font-weight:700;color:var(--text-main);">${wmo.label}</span>`}
              ${fog?.clearText ? `<span style="font-size:9.5px;color:var(--text-muted);font-weight:700;">(${fog.clearText})</span>` : ''}
            </div>
            <div style="font-size:10px;color:var(--text-muted);display:flex;gap:7px;flex-wrap:wrap;">
              ${visSummary ? `<span style="color:#cbd5e1;font-weight:700;">${visSummary}</span>` : ''}
              ${sunHrs != null ? `<span style="color:#facc15;font-weight:700;">☀${sunHrs.toFixed(1)}h</span>` : ''}
              ${estSolar != null ? `<span style="color:#4ade80;font-weight:800;">⚡~${estSolar.toFixed(1)}kWh</span>` : ''}
              ${rainProb != null && rainProb >= 15 ? `<span style="color:#60a5fa;font-weight:700;">💧${Math.round(rainProb)}%${rainMm > 0.2 ? ` (${rainMm.toFixed(1)}mm)` : ''}</span>` : ''}
              ${maxAqi != null ? `<span style="color:${aqiMeta.color};font-weight:800;">AQI ${Math.round(maxAqi)}</span>` : ''}
            </div>
          </div>
          <div style="text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;">
            <span style="font-weight:800;color:#fbbf24;">${tMax != null ? Math.round(tMax) + '°' : '--'}</span>
            <span style="color:var(--text-muted);margin:0 2px;">/</span>
            <span style="font-weight:700;color:#38bdf8;">${tMin != null ? Math.round(tMin) + '°' : '--'}</span>
          </div>
        </div>`;
    }

    const summaryBanner = `
      <div style="background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:8px;padding:6px 8px;margin-bottom:6px;font-size:10.5px;line-height:1.45;">
        <div><b style="color:#fb923c;">🌫 Heavy/Mod Fog Days:</b> ${fogDays.length ? fogDays.join(', ') : '<span style="color:#4ade80;">None expected</span>'}</div>
        <div><b style="color:#4ade80;">☀ Clear Solar Days:</b> ${clearDays.length ? clearDays.join(', ') : '<span style="color:var(--text-muted);">Mixed / hazy</span>'}</div>
      </div>`;

    const note = numDays > 7
      ? '<div style="font-size:10px;color:var(--text-muted);margin-top:6px;">ℹ️ AQI covers 7 days (API limit); Visibility, Fog Risk &amp; Solar kWh cover all 16 days.</div>'
      : '';
    return `<div>${summaryBanner}${rows}${note}</div>`;
  }

  function _wxEnsembleMean(dailyObj, baseKey, idx) {
    if (!dailyObj) return null;
    const vals = [];
    if (Array.isArray(dailyObj[baseKey]) && dailyObj[baseKey][idx] != null) {
      vals.push(dailyObj[baseKey][idx]);
    }
    const prefix = baseKey + '_member';
    for (const k of Object.keys(dailyObj)) {
      if (k.startsWith(prefix) && Array.isArray(dailyObj[k]) && dailyObj[k][idx] != null) {
        vals.push(dailyObj[k][idx]);
      }
    }
    if (!vals.length) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }

  function _wxEnsembleMode(dailyObj, baseKey, idx) {
    if (!dailyObj) return null;
    const counts = {};
    const prefix = baseKey + '_member';
    for (const k of Object.keys(dailyObj)) {
      if ((k === baseKey || k.startsWith(prefix)) && Array.isArray(dailyObj[k]) && dailyObj[k][idx] != null) {
        const v = dailyObj[k][idx];
        counts[v] = (counts[v] || 0) + 1;
      }
    }
    let best = null, bestC = -1;
    for (const [k, c] of Object.entries(counts)) {
      if (c > bestC) { bestC = c; best = Number(k); }
    }
    return best;
  }

  async function _wxLoad30DayHtml() {
    const CACHE_KEY = 'lhr_weather_30d_v2';
    let data = null;
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const obj = JSON.parse(raw);
        if (Date.now() - obj.ts < 60 * 60 * 1000 && obj.data?.daily?.time) {
          data = obj.data;
        }
      }
    } catch (e) {}

    if (!data) {
      const url =
        `https://ensemble-api.open-meteo.com/v1/ensemble?latitude=${SOL_LAT}&longitude=${SOL_LON}` +
        `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code,relative_humidity_2m_max,dew_point_2m_mean,wind_speed_10m_mean,shortwave_radiation_sum` +
        `&models=gfs_seamless&forecast_days=35&timezone=auto`;
      const txt = await nativeFetch(url);
      if (!txt || txt.startsWith('ERROR')) {
        return '<div style="font-size:11.5px;color:#f87171;padding:8px 0;">30-day extended forecast unavailable right now.</div>';
      }
      data = JSON.parse(txt);
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data })); } catch (e) {}
    }

    const daily = data.daily;
    if (!daily || !Array.isArray(daily.time)) {
      return '<div style="font-size:11.5px;color:var(--text-muted);">No 30-day data returned.</div>';
    }

    const total = Math.min(30, daily.time.length);
    const fogDays30 = [];
    let rows = '';
    for (let i = 0; i < total; i++) {
      const iso = daily.time[i];
      const { dow, label } = _wxShortDate(iso);
      const tMax = _wxEnsembleMean(daily, 'temperature_2m_max', i);
      const tMin = _wxEnsembleMean(daily, 'temperature_2m_min', i);
      const pSum = _wxEnsembleMean(daily, 'precipitation_sum', i);
      const rhMax = _wxEnsembleMean(daily, 'relative_humidity_2m_max', i);
      const tdMean = _wxEnsembleMean(daily, 'dew_point_2m_mean', i);
      const windMean = _wxEnsembleMean(daily, 'wind_speed_10m_mean', i);
      const radSum = _wxEnsembleMean(daily, 'shortwave_radiation_sum', i);
      const estSolar = _wxEstSolarKwh(radSum);
      const wCode = _wxEnsembleMode(daily, 'weather_code', i);
      const wmo = _wxWmoInfo(wCode, 1);

      const spread = (tMin != null && tdMean != null) ? (tMin - tdMean) : null;
      let fBadge = '🟢 Clear', fColor = '#4ade80';
      if ((rhMax >= 92 && windMean < 9 && (radSum == null || radSum < 11)) || (spread != null && spread <= 0.8 && rhMax >= 90 && windMean < 10)) {
        fBadge = '🔴 High Fog'; fColor = '#ef4444';
        fogDays30.push(`${dow} ${label}`);
      } else if ((rhMax >= 84 && windMean < 11 && (radSum == null || radSum < 12.5)) || (spread != null && spread <= 2.0 && windMean < 11)) {
        fBadge = '🟠 Mod Fog'; fColor = '#fb923c';
        fogDays30.push(`${dow} ${label}`);
      } else if (rhMax >= 76 && (radSum == null || radSum < 13.5)) {
        fBadge = '🟡 Possible Haze'; fColor = '#facc15';
      }

      rows += `
        <div style="display:grid;grid-template-columns:56px 24px 1fr auto;align-items:center;gap:6px;padding:5px 4px;border-bottom:1px solid rgba(255,255,255,0.06);font-size:11.5px;">
          <div>
            <div style="font-weight:800;color:${i === 0 ? '#facc15' : 'var(--text-main)'};">${i === 0 ? 'Today' : dow}</div>
            <div style="font-size:9.5px;color:var(--text-muted);">${label}</div>
          </div>
          <div style="font-size:17px;text-align:center;">${wmo.icon}</div>
          <div style="display:flex;flex-direction:column;gap:1px;">
            <span style="font-size:10px;font-weight:800;color:${fColor};">${fBadge}</span>
            <div style="font-size:9.5px;color:var(--text-muted);display:flex;gap:7px;flex-wrap:wrap;">
              ${rhMax != null ? `<span>💧RH ${Math.round(rhMax)}%</span>` : ''}
              ${windMean != null ? `<span>💨${Math.round(windMean)}km/h</span>` : ''}
              ${estSolar != null ? `<span style="color:#4ade80;font-weight:800;">⚡~${estSolar.toFixed(1)}kWh</span>` : ''}
              ${pSum != null && pSum >= 0.3 ? `<span style="color:#60a5fa;font-weight:700;">🌧${pSum.toFixed(1)}mm</span>` : ''}
            </div>
          </div>
          <div style="text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;">
            <span style="font-weight:800;color:#fbbf24;">${tMax != null ? Math.round(tMax) + '°' : '--'}</span>
            <span style="color:var(--text-muted);margin:0 2px;">/</span>
            <span style="font-weight:700;color:#38bdf8;">${tMin != null ? Math.round(tMin) + '°' : '--'}</span>
          </div>
        </div>`;
    }
    return `
      <div style="background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:8px;padding:6px 8px;margin-bottom:6px;font-size:10.5px;line-height:1.4;">
        <div><b style="color:#fb923c;">🌫 Fog-Risk Days (30d trend):</b> ${fogDays30.length ? fogDays30.slice(0, 8).join(', ') + (fogDays30.length > 8 ? ` (+${fogDays30.length - 8} more)` : '') : '<span style="color:#4ade80;">Low fog risk</span>'}</div>
        <div style="font-size:9.5px;color:var(--text-muted);margin-top:2px;">Based on GFS Ensemble RH, dew-point spread, calm wind &amp; solar radiation (AQI stops at 7d).</div>
      </div>
      <div style="max-height:290px;overflow-y:auto;padding-right:2px;">${rows}</div>`;
  }

  async function buildWeatherExtras() {
    _injectWeatherPopupStyles();
    try {
      let raw = localStorage.getItem('lhr_weather_v2');
      let parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || !parsed.data || !parsed.data.daily?.sunshine_duration || !parsed.data.hourly?.dew_point_2m) {
        if (typeof fetchLahoreWeather === 'function') {
          await fetchLahoreWeather(true);
          raw = localStorage.getItem('lhr_weather_v2');
          parsed = raw ? JSON.parse(raw) : null;
        }
      }
      if (!parsed || !parsed.data) {
        return '<div style="color:var(--text-muted);font-size:12px;">Weather data not loaded yet.</div>';
      }

      const d = parsed.data;
      const c = d.current || {};
      const aq = d.airQuality || {};
      const aqi = aq.us_aqi;
      const pm25 = aq.pm2_5;
      const pm10 = aq.pm10;
      const dust = aq.dust;
      const visM = c.visibility ?? null;
      const wCode = c.weather_code ?? -1;
      const isDay = c.is_day ?? 1;
      const cloudPct = c.cloud_cover ?? window.currentCloud ?? 0;
      const rainProb = window.currentRain ?? null;
      const wmo = _wxWmoInfo(wCode, isDay);
      const aqiMeta = _wxAqiMeta(aqi);

      // 1. Realistic Live Canvas Scene
      const sceneSvg = _buildRealisticWeatherSceneHtml({
        isDay, wCode, cloudPct, rainProb, precipMm: c.precipitation,
        aqi, pm25, visM, wmoLabel: wmo.label, wmoIcon: wmo.icon,
        tempC: c.temperature_2m, feelsC: c.apparent_temperature,
        windSpeed: c.wind_speed_10m
      });

      // 2. "How It Feels" narrative
      const t = c.temperature_2m;
      const td = c.dew_point_2m;
      const spread = (t != null && td != null) ? (t - td) : null;
      const f = c.apparent_temperature;
      const hum = c.relative_humidity_2m;
      const wind = c.wind_speed_10m;
      const windDir = _wxWindCompass(c.wind_direction_10m);

      let thermalDesc = '';
      if (t != null) {
        if (t <= 10) thermalDesc = 'Cold';
        else if (t <= 18) thermalDesc = 'Cool';
        else if (t <= 26) thermalDesc = 'Comfortable';
        else if (t <= 33) thermalDesc = 'Warm';
        else if (t <= 40) thermalDesc = 'Hot';
        else thermalDesc = 'Extreme Heat';

        if (hum >= 80 && t < 24) thermalDesc += ' & damp';
        else if (hum >= 70 && t >= 26) thermalDesc += ' & muggy / humid';
        else if (hum <= 30) thermalDesc += ' & dry';
      }

      const windNote = wind != null
        ? (wind >= 25 ? ` · Windy (${Math.round(wind)} km/h ${windDir})`
          : wind >= 12 ? ` · Breezy (${Math.round(wind)} km/h ${windDir})`
          : ` · Calm/light (${Math.round(wind)} km/h ${windDir})`)
        : '';

      const rainNote = (wCode >= 51 && wCode <= 82) || wCode >= 95
        ? 'Active rain/precipitation outside — carry an umbrella.'
        : (rainProb >= 40 ? `${Math.round(rainProb)}% chance of rain soon.` : '');

      const feelCard = `
        <div class="fd-wx-card" style="border-left:3px solid ${aqiMeta.color}; text-align:left;">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--text-muted);margin-bottom:5px;">
            🧠 How It Feels Outside
          </div>
          <div style="font-size:12.5px;font-weight:700;color:var(--text-main);line-height:1.45;">
            🌡 <b>${thermalDesc || 'Mild'}</b> (${t != null ? Math.round(t) : '--'}°C, feels like ${f != null ? Math.round(f) : '--'}°C, ${hum != null ? Math.round(hum) : '--'}% humidity${windNote}).
          </div>
          <div style="font-size:12px;color:${aqiMeta.color};font-weight:700;margin-top:5px;line-height:1.45;">
            😷 <b>Air (${aqiMeta.cat}):</b> ${aqiMeta.advice}
          </div>
          ${rainNote ? `<div style="font-size:12px;color:#38bdf8;font-weight:700;margin-top:4px;">☔ ${rainNote}</div>` : ''}
        </div>`;

      // 3. Visibility Sightline Gauge
      let visHtml = '';
      if (visM != null && !isNaN(visM)) {
        const visKm = visM / 1000;
        const pct = Math.max(4, Math.min(100, (visKm / 12) * 100));
        const visClr = visKm < 1 ? '#ef4444' : visKm < 3 ? '#fb923c' : visKm < 6 ? '#facc15' : '#4ade80';
        const visLabel = visKm < 1 ? 'Dense Fog / Very Low' : visKm < 3 ? 'Poor (Fog / Heavy Smog)' : visKm < 6 ? 'Reduced (Smog / Haze)' : 'Good / Clear';
        visHtml = `
          <div class="fd-wx-card" style="text-align:left;">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:800;margin-bottom:5px;">
              <span style="color:var(--text-muted);text-transform:uppercase;letter-spacing:.05em;">👁 Visibility Distance</span>
              <span style="color:${visClr};">${visKm >= 1 ? visKm.toFixed(1) + ' km' : Math.round(visM) + ' m'} · ${visLabel}</span>
            </div>
            <div style="height:8px;border-radius:5px;background:rgba(255,255,255,0.08);overflow:hidden;border:1px solid var(--border);">
              <div style="width:${pct.toFixed(0)}%;height:100%;background:linear-gradient(90deg,#ef4444,#facc15,${visClr});border-radius:5px;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:9.5px;color:var(--text-muted);margin-top:3px;">
              <span>0 km (Blind)</span><span>3 km (Haze/Smog)</span><span>6 km</span><span>12+ km (Clear)</span>
            </div>
          </div>`;
      }

      // 4. Fog Physics & Solar Radiation Impact Card (Today)
      const pkNow = (typeof getKarachiDate === 'function') ? getKarachiDate(Date.now()) : null;
      const todayIso = pkNow ? `${pkNow.year}-${String(pkNow.month).padStart(2,'0')}-${String(pkNow.day).padStart(2,'0')}` : d.daily?.time?.[0];
      const todayDailyIdx = (d.daily && todayIso) ? d.daily.time.indexOf(todayIso) : -1;
      const todaySunHrs = (todayDailyIdx >= 0 && d.daily.sunshine_duration?.[todayDailyIdx] != null) ? (d.daily.sunshine_duration[todayDailyIdx] / 3600) : null;
      const todayEstKwh = (todayDailyIdx >= 0) ? _wxEstDaySolarKwh(d, todayIso, d.daily.shortwave_radiation_sum?.[todayDailyIdx]) : null;
      const todayFog = todayIso ? _wxAnalyzeDayFog(d, todayIso) : null;

      let spreadText = '--', spreadClr = 'var(--text-muted)';
      if (spread != null) {
        if (spread <= 1.5)      { spreadText = `${spread.toFixed(1)}°C (Saturated · Fog likely)`; spreadClr = '#ef4444'; }
        else if (spread <= 3.0) { spreadText = `${spread.toFixed(1)}°C (Mist / Fog risk)`; spreadClr = '#fb923c'; }
        else                    { spreadText = `${spread.toFixed(1)}°C (Dry enough to clear)`; spreadClr = '#4ade80'; }
      }

      const dirRad = c.direct_radiation;
      const difRad = c.diffuse_radiation;
      const lowCloud = c.cloud_cover_low;

      const fogSolarCard = `
        <div class="fd-wx-card" style="border-left:3px solid #38bdf8; text-align:left;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:4px;">
            <span style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:#38bdf8;">🌫 Fog &amp; Solar Impact (Today)</span>
            ${todayFog ? `<span style="font-size:11px;font-weight:800;color:${todayFog.color};">${todayFog.badge}${todayFog.clearText ? ' · ' + todayFog.clearText : ''}</span>` : ''}
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:11px;">
            <div><span style="color:var(--text-muted);">Dew Point Spread:</span><br><b style="color:${spreadClr};">${spreadText}</b></div>
            <div><span style="color:var(--text-muted);">Low Cloud / Mist:</span><br><b style="color:var(--text-main);">${lowCloud != null ? Math.round(lowCloud) + '%' : '--'}</b> <span style="color:var(--text-muted);">(Td: ${td != null ? Math.round(td) + '°C' : '--'})</span></div>
            <div><span style="color:var(--text-muted);">Sunlight (Direct/Diffuse):</span><br><b style="color:#facc15;">${dirRad != null ? Math.round(dirRad) : '--'}</b> / <b style="color:#94a3b8;">${difRad != null ? Math.round(difRad) : '--'} W/m²</b></div>
            <div><span style="color:var(--text-muted);">Bright Sun &amp; Solar Est:</span><br><b style="color:#facc15;">${todaySunHrs != null ? todaySunHrs.toFixed(1) + 'h' : '--'}</b> · <b style="color:#4ade80;">${todayEstKwh != null ? '~' + todayEstKwh.toFixed(1) + ' kWh' : '--'}</b></div>
          </div>
        </div>`;

      // 5. Metrics Grid
      const metric = (lbl, val, sub, clr) => `
        <div class="fd-wx-metric">
          <div class="lbl">${lbl}</div>
          <div class="val" style="color:${clr || 'var(--text-main)'};">${val}</div>
          ${sub ? `<div class="sub">${sub}</div>` : ''}
        </div>`;

      const sr = (todayDailyIdx >= 0 && d.daily?.sunrise?.[todayDailyIdx]) ? String(d.daily.sunrise[todayDailyIdx]).split('T')[1] : '--';
      const ss = (todayDailyIdx >= 0 && d.daily?.sunset?.[todayDailyIdx])  ? String(d.daily.sunset[todayDailyIdx]).split('T')[1]  : '--';

      const gridHtml = `
        <div class="fd-wx-grid">
          ${metric('US AQI', aqi != null ? Math.round(aqi) : '--', aqiMeta.cat, aqiMeta.color)}
          ${metric('PM2.5 (Smoke/Smog)', pm25 != null ? `${pm25.toFixed(1)} µg/m³` : '--', 'Fine smoke particles', '#fb923c')}
          ${metric('PM10 (Coarse/Dust)', pm10 != null ? `${pm10.toFixed(1)} µg/m³` : '--', aq.european_aqi != null ? `EU AQI: ${Math.round(aq.european_aqi)}` : '', '#facc15')}
          ${metric('Dust / Gases', dust != null ? `${Math.round(dust)} µg/m³` : '--', aq.ozone != null ? `O₃:${Math.round(aq.ozone)} · NO₂:${Math.round(aq.nitrogen_dioxide || 0)}` : '')}
          ${metric('Wind', wind != null ? `${Math.round(wind)} km/h ${windDir}` : '--', c.surface_pressure != null ? `${Math.round(c.surface_pressure)} hPa` : '', '#38bdf8')}
          ${metric('Sun Cycle', `${sr} ↑`, `${ss} ↓`, '#facc15')}
        </div>`;

      // 6. Forecast Horizon Tabs (24h · 7d · 16d · 30d)
      const html24h = _wxBuild24hHtml(d);
      const html7d  = _wxBuildDailyHtml(d, 7);
      const html16d = _wxBuildDailyHtml(d, 16);

      window._fdWxTabData = { '24h': html24h, '7d': html7d, '16d': html16d };
      window._fdWxSwitchTab = async function (btn, tabKey) {
        const card = btn.closest('.fd-wx-card');
        if (!card) return;
        card.querySelectorAll('.fd-wx-htab').forEach(b => {
          const active = b.dataset.wtab === tabKey;
          b.style.background = active ? 'var(--bg-panel)' : 'transparent';
          b.style.color = active ? '#38bdf8' : 'var(--text-muted)';
          b.style.borderColor = active ? '#38bdf8' : 'transparent';
        });
        const body = card.querySelector('#fd-wx-horizon-body');
        if (!body) return;
        if (tabKey === '30d') {
          body.innerHTML = '<div style="font-size:11.5px;color:var(--text-muted);padding:12px 0;text-align:center;">⏳ Loading 30-day fog &amp; solar trend…</div>';
          body.innerHTML = await _wxLoad30DayHtml();
        } else {
          body.innerHTML = (window._fdWxTabData && window._fdWxTabData[tabKey]) || '';
        }
      };

      const horizonCard = `
        <div class="fd-wx-card" style="text-align:left;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
            <span style="font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted);">
              🌫 Fog, Visibility &amp; Solar Outlook
            </span>
            <div style="display:flex;gap:3px;background:rgba(0,0,0,0.25);padding:2px;border-radius:8px;border:1px solid var(--border);">
              <button type="button" class="fd-wx-htab" data-wtab="24h" onclick="window._fdWxSwitchTab(this,'24h')" style="padding:3px 8px;border-radius:6px;font-size:10.5px;font-weight:800;cursor:pointer;border:1px solid #38bdf8;background:var(--bg-panel);color:#38bdf8;">24h</button>
              <button type="button" class="fd-wx-htab" data-wtab="7d"  onclick="window._fdWxSwitchTab(this,'7d')"  style="padding:3px 8px;border-radius:6px;font-size:10.5px;font-weight:800;cursor:pointer;border:1px solid transparent;background:transparent;color:var(--text-muted);">7 Days</button>
              <button type="button" class="fd-wx-htab" data-wtab="16d" onclick="window._fdWxSwitchTab(this,'16d')" style="padding:3px 8px;border-radius:6px;font-size:10.5px;font-weight:800;cursor:pointer;border:1px solid transparent;background:transparent;color:var(--text-muted);">16 Days</button>
              <button type="button" class="fd-wx-htab" data-wtab="30d" onclick="window._fdWxSwitchTab(this,'30d')" style="padding:3px 8px;border-radius:6px;font-size:10.5px;font-weight:800;cursor:pointer;border:1px solid transparent;background:transparent;color:var(--text-muted);">30 Days</button>
            </div>
          </div>
          <div id="fd-wx-horizon-body">${html24h}</div>
        </div>`;

      return `<div style="display:flex;flex-direction:column;gap:10px;">${sceneSvg}${feelCard}${visHtml}${fogSolarCard}${gridHtml}${horizonCard}</div>`;
    } catch (e) {
      console.warn('buildWeatherExtras error', e);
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

