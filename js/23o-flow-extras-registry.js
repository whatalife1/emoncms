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

  // WEATHER_POPUP_V2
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
        flex: 0 0 68px; background: rgba(255,255,255,0.03);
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

  function _buildWeatherSceneSvg(opts) {
    const {
      isDay, wCode, cloudPct, rainProb, precipMm,
      aqi, pm25, visM, wmoLabel, wmoIcon, tempC, feelsC
    } = opts;

    const isStorm = wCode >= 95;
    const isSnow = wCode >= 71 && wCode <= 77;
    const isRain = !isSnow && ((wCode >= 51 && wCode <= 67) || (wCode >= 80 && wCode <= 82) || isStorm || (precipMm != null && precipMm > 0.1));
    const isFog = wCode === 45 || wCode === 48 || (visM != null && visM < 1500);
    const hasSmog = (aqi != null && aqi >= 150) || (pm25 != null && pm25 >= 55);
    const hasHaze = !hasSmog && ((aqi != null && aqi >= 100) || (visM != null && visM < 5000));
    const isCloudy = cloudPct >= 65 || isRain || isStorm;

    // Sky palette
    let skyTop = '#0c4a6e', skyBot = '#0284c7';
    if (isStorm) {
      skyTop = '#090d16'; skyBot = '#1e293b';
    } else if (hasSmog && isFog) {
      skyTop = '#291c22'; skyBot = '#47363b';
    } else if (hasSmog) {
      skyTop = isDay === 0 ? '#1c1218' : '#3b2416';
      skyBot = isDay === 0 ? '#311d28' : '#6b4226';
    } else if (isRain) {
      skyTop = '#0f172a'; skyBot = '#334155';
    } else if (isFog) {
      skyTop = '#1e293b'; skyBot = '#475569';
    } else if (isDay === 0) {
      skyTop = '#050814'; skyBot = '#172554';
    } else if (isCloudy) {
      skyTop = '#1e3a5f'; skyBot = '#475569';
    } else if (hasHaze) {
      skyTop = '#2b4560'; skyBot = '#78716c';
    }

    let scene = `<svg viewBox="0 0 420 165" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;border-radius:10px;border:1px solid var(--border);">`;
    scene += `<defs>
      <linearGradient id="fdWxSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skyTop}"/>
        <stop offset="100%" stop-color="${skyBot}"/>
      </linearGradient>
      <linearGradient id="fdWxSmog" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${hasSmog ? '#a16207' : '#94a3b8'}" stop-opacity="0"/>
        <stop offset="65%" stop-color="${hasSmog ? '#9a3412' : '#94a3b8'}" stop-opacity="${hasSmog ? '0.45' : '0.25'}"/>
        <stop offset="100%" stop-color="${hasSmog ? '#451a03' : '#64748b'}" stop-opacity="${hasSmog ? '0.72' : '0.45'}"/>
      </linearGradient>
    </defs>`;

    scene += `<rect width="420" height="165" fill="url(#fdWxSky)"/>`;

    // Celestial body (sun or moon/stars)
    if (isDay === 0) {
      const stars = [[42,24],[85,18],[132,34],[260,20],[310,32],[380,16],[395,46]];
      stars.forEach(([sx, sy]) => {
        scene += `<circle cx="${sx}" cy="${sy}" r="1.2" fill="#e2e8f0" opacity="0.7"/>`;
      });
      if (!isStorm) {
        scene += `<circle cx="345" cy="40" r="14" fill="#fde68a" opacity="${hasSmog || isFog ? 0.35 : 0.9}"/>`;
        scene += `<circle cx="351" cy="36" r="12" fill="${skyTop}"/>`;
      }
    } else if (!isStorm) {
      const sunOpacity = (isRain || isFog) ? 0.25 : (hasSmog ? 0.55 : 0.95);
      const sunColor = hasSmog ? '#fb923c' : '#facc15';
      scene += `<circle class="fd-wx-sun-halo" cx="345" cy="42" r="28" fill="${sunColor}" opacity="${sunOpacity * 0.45}"/>`;
      scene += `<circle cx="345" cy="42" r="15" fill="${sunColor}" opacity="${sunOpacity}"/>`;
    }

    // Skyline silhouettes (fades out at low visibility)
    const skyVisOpacity = visM == null ? 0.45 : Math.max(0.12, Math.min(0.65, visM / 8000));
    scene += `<g fill="#09090b" opacity="${skyVisOpacity.toFixed(2)}">
      <rect x="12" y="128" width="18" height="37"/>
      <rect x="34" y="116" width="22" height="49"/>
      <rect x="60" y="134" width="16" height="31"/>
      <rect x="92" y="122" width="26" height="43"/>
      <rect x="124" y="132" width="18" height="33"/>
      <rect x="275" y="126" width="20" height="39"/>
      <rect x="300" y="114" width="24" height="51"/>
      <rect x="330" y="130" width="18" height="35"/>
      <rect x="355" y="120" width="22" height="45"/>
      <rect x="384" y="134" width="24" height="31"/>
    </g>`;

    // Clouds
    if (cloudPct >= 20 || isRain || isStorm) {
      const cColor = (isRain || isStorm) ? '#475569' : (hasSmog ? '#a8a29e' : '#cbd5e1');
      const cOpacity = isStorm ? 0.9 : Math.max(0.35, Math.min(0.88, (cloudPct || 60) / 100));
      scene += `<g class="fd-wx-drift-slow" fill="${cColor}" opacity="${cOpacity.toFixed(2)}">
        <ellipse cx="110" cy="46" rx="44" ry="16"/>
        <ellipse cx="90" cy="39" rx="24" ry="15"/>
        <ellipse cx="128" cy="38" rx="22" ry="14"/>
      </g>`;
      scene += `<g class="fd-wx-drift-fast" fill="${cColor}" opacity="${(cOpacity * 0.85).toFixed(2)}">
        <ellipse cx="295" cy="52" rx="48" ry="16"/>
        <ellipse cx="275" cy="44" rx="24" ry="14"/>
        <ellipse cx="315" cy="44" rx="22" ry="13"/>
      </g>`;
      if (cloudPct >= 75 || isRain) {
        scene += `<g class="fd-wx-drift-slow" fill="${isRain ? '#334155' : cColor}" opacity="0.82">
          <ellipse cx="205" cy="40" rx="58" ry="18"/>
          <ellipse cx="184" cy="31" rx="28" ry="16"/>
          <ellipse cx="225" cy="32" rx="26" ry="15"/>
        </g>`;
      }
    }

    // Smoke / Smog haze + floating PM2.5 particles
    if (hasSmog || hasHaze) {
      scene += `<rect x="0" y="55" width="420" height="110" fill="url(#fdWxSmog)"/>`;
      scene += `<g class="fd-wx-drift-slow" opacity="${hasSmog ? 0.45 : 0.25}">
        <ellipse cx="140" cy="128" rx="135" ry="20" fill="${hasSmog ? '#b45309' : '#94a3b8'}"/>
        <ellipse cx="300" cy="142" rx="145" ry="22" fill="${hasSmog ? '#7c2d12' : '#cbd5e1'}"/>
      </g>`;
      const pCount = hasSmog ? 22 : 10;
      for (let i = 0; i < pCount; i++) {
        const px = (i * 37 + 19) % 405 + 8;
        const py = (i * 29 + 45) % 105 + 45;
        const pr = (i % 3 === 0) ? 2.1 : 1.3;
        const dur = (3.2 + (i % 5) * 0.7).toFixed(1);
        const del = (-0.5 * (i % 6)).toFixed(1);
        scene += `<circle class="fd-wx-particle" cx="${px}" cy="${py}" r="${pr}" fill="${hasSmog ? '#fdba74' : '#e2e8f0'}" style="animation-duration:${dur}s;animation-delay:${del}s;"/>`;
      }
    }

    // Fog / Mist banks
    if (isFog) {
      scene += `<g class="fd-wx-drift-fast" opacity="0.58">
        <ellipse cx="115" cy="138" rx="145" ry="22" fill="#cbd5e1"/>
        <ellipse cx="315" cy="146" rx="150" ry="24" fill="#e2e8f0"/>
      </g>`;
      scene += `<g class="fd-wx-drift-slow" opacity="0.45">
        <ellipse cx="215" cy="154" rx="190" ry="20" fill="#f1f5f9"/>
      </g>`;
    }

    // Rain streaks + ground ripples
    if (isRain) {
      const drops = isStorm || wCode === 65 || wCode === 82 ? 32 : 20;
      for (let i = 0; i < drops; i++) {
        const rx = (i * 23 + 12) % 415;
        const ry = (i * 19) % 50;
        const len = isStorm ? 16 : 11;
        const dur = (isStorm ? 0.55 : 0.85) + (i % 4) * 0.12;
        const del = -((i * 0.19) % 1.2);
        scene += `<line class="fd-wx-rain-drop" x1="${rx}" y1="${ry}" x2="${rx - 3}" y2="${ry + len}" stroke="#7dd3fc" stroke-width="1.6" stroke-linecap="round" style="animation-duration:${dur.toFixed(2)}s;animation-delay:${del.toFixed(2)}s;"/>`;
      }
      [70, 165, 255, 345].forEach((gx, idx) => {
        scene += `<ellipse class="fd-wx-ripple" cx="${gx}" cy="157" rx="8" ry="2.2" fill="none" stroke="#93c5fd" stroke-width="1" style="animation-delay:${(idx * 0.4).toFixed(1)}s;"/>`;
      });
    }

    // Snowflakes
    if (isSnow) {
      for (let i = 0; i < 20; i++) {
        const sx = (i * 29 + 10) % 410;
        const sy = (i * 17) % 40;
        const dur = 2.4 + (i % 4) * 0.4;
        const del = -((i * 0.35) % 2.4);
        scene += `<circle class="fd-wx-snow-flake" cx="${sx}" cy="${sy}" r="2.2" fill="#f8fafc" style="animation-duration:${dur.toFixed(1)}s;animation-delay:${del.toFixed(1)}s;"/>`;
      }
    }

    // Lightning flash overlay
    if (isStorm) {
      scene += `<rect class="fd-wx-flash" width="420" height="165" fill="#fef08a"/>`;
      scene += `<polygon class="fd-wx-flash" points="215,44 202,78 214,78 205,112 228,70 215,70" fill="#fde047"/>`;
    }

    // Bottom dark gradient scrim for crisp foreground text
    scene += `<rect x="0" y="0" width="420" height="165" fill="rgba(0,0,0,0.22)"/>`;

    // Condition badge + Hero temp + AQI pill inside visual
    const aqiMeta = _wxAqiMeta(aqi);
    const condBadge = `${wmoIcon} ${wmoLabel}` + (hasSmog ? ' · 💨 Smoke/Smog' : (isFog ? ' · 🌫 Fog' : ''));

    scene += `<rect x="12" y="12" width="${Math.min(396, condBadge.length * 7.2 + 24)}" height="24" rx="12" fill="rgba(9,9,11,0.68)" stroke="rgba(255,255,255,0.16)"/>`;
    scene += `<text x="24" y="27" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc">${_wxEscape(condBadge)}</text>`;

    scene += `<text x="14" y="128" font-family="system-ui,sans-serif" font-size="40" font-weight="900" fill="#ffffff" style="text-shadow:0 2px 8px rgba(0,0,0,0.8)">${tempC != null ? Math.round(tempC) + '°C' : '--'}</text>`;
    scene += `<text x="16" y="149" font-family="system-ui,sans-serif" font-size="12.5" font-weight="700" fill="#fde68a">Feels like ${feelsC != null ? Math.round(feelsC) + '°C' : '--'}${rainProb != null ? '  ·  Rain ' + Math.round(rainProb) + '%' : ''}</text>`;

    // Right-bottom AQI pill
    if (aqi != null) {
      const pillTxt = `AQI ${Math.round(aqi)} · ${aqiMeta.cat}`;
      const pillW = Math.max(126, pillTxt.length * 6.8 + 20);
      scene += `<rect x="${408 - pillW}" y="120" width="${pillW}" height="32" rx="9" fill="rgba(9,9,11,0.78)" stroke="${aqiMeta.color}" stroke-width="1.5"/>`;
      scene += `<text x="${408 - pillW / 2}" y="140" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11.5" font-weight="800" fill="${aqiMeta.color}">${_wxEscape(pillTxt)}</text>`;
    }

    scene += `</svg>`;
    return scene;
  }

  // WEATHER_HORIZONS_V3
  function _wxShortDate(isoDateStr) {
    if (!isoDateStr) return '';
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
      const hIsDay = (pk.hour >= 6 && pk.hour < 18) ? 1 : 0;
      const hWmo = _wxWmoInfo(hCode, hIsDay);

      let hAqi = null;
      if (d.airQualityHourly && Array.isArray(d.airQualityHourly.time)) {
        const aqIdx = d.airQualityHourly.time.indexOf(isoKey);
        if (aqIdx !== -1) hAqi = d.airQualityHourly.us_aqi?.[aqIdx];
      }
      const hAqiClr = _wxAqiMeta(hAqi).color;
      const hr12 = (pk.hour % 12 || 12) + (pk.hour >= 12 ? 'pm' : 'am');
      const visStr = hVis != null ? (hVis >= 1000 ? `${(hVis / 1000).toFixed(1)}km` : `${Math.round(hVis)}m`) : '';

      items.push(`
        <div class="fd-wx-hour-item">
          <span style="font-size:10px;font-weight:700;color:${i === 0 ? '#facc15' : 'var(--text-muted)'};">${i === 0 ? 'Now' : hr12}</span>
          <span style="font-size:17px;line-height:1.1;">${hWmo.icon}</span>
          <span style="font-size:12.5px;font-weight:800;color:var(--text-main);">${hTemp != null ? Math.round(hTemp) + '°' : '--'}</span>
          <span style="font-size:10px;font-weight:700;color:#60a5fa;">💧${hRain != null ? Math.round(hRain) + '%' : '--'}</span>
          ${hAqi != null ? `<span style="font-size:9.5px;font-weight:800;color:${hAqiClr};">AQI ${Math.round(hAqi)}</span>` : ''}
          ${visStr ? `<span style="font-size:9px;color:var(--text-muted);">👁 ${visStr}</span>` : ''}
        </div>`);
    }
    return items.length ? `<div class="fd-wx-hourly-strip">${items.join('')}</div>` : '<div style="font-size:11px;color:var(--text-muted);">Hourly data unavailable.</div>';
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
      const windMax = daily.wind_speed_10m_max?.[i];

      const aq = aqMap[iso];
      const maxAqi = aq?.maxAqi;
      const avgPm  = aq?.cntPm ? aq.sumPm / aq.cntPm : null;
      const aqiMeta = _wxAqiMeta(maxAqi);

      rows += `
        <div style="display:grid;grid-template-columns:64px 26px 1fr auto;align-items:center;gap:6px;padding:6px 4px;border-bottom:1px solid rgba(255,255,255,0.06);font-size:11.5px;">
          <div>
            <div style="font-weight:800;color:${isToday ? '#facc15' : 'var(--text-main)'};">${isToday ? 'Today' : dow}</div>
            <div style="font-size:9.5px;color:var(--text-muted);">${label}</div>
          </div>
          <div style="font-size:17px;text-align:center;">${wmo.icon}</div>
          <div style="display:flex;flex-direction:column;gap:1px;">
            <div style="font-weight:700;color:var(--text-main);font-size:11.5px;">${wmo.label}</div>
            <div style="font-size:10px;color:var(--text-muted);display:flex;gap:8px;flex-wrap:wrap;">
              ${rainProb != null ? `<span style="color:#60a5fa;font-weight:700;">💧${Math.round(rainProb)}%${rainMm > 0.2 ? ` (${rainMm.toFixed(1)}mm)` : ''}</span>` : ''}
              ${windMax != null ? `<span>💨${Math.round(windMax)}km/h</span>` : ''}
              ${maxAqi != null ? `<span style="color:${aqiMeta.color};font-weight:800;">AQI ${Math.round(maxAqi)}${avgPm != null ? ` · PM ${Math.round(avgPm)}` : ''}</span>` : ''}
            </div>
          </div>
          <div style="text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;">
            <span style="font-weight:800;color:#fbbf24;">${tMax != null ? Math.round(tMax) + '°' : '--'}</span>
            <span style="color:var(--text-muted);margin:0 2px;">/</span>
            <span style="font-weight:700;color:#38bdf8;">${tMin != null ? Math.round(tMin) + '°' : '--'}</span>
          </div>
        </div>`;
    }

    const note = numDays > 7
      ? '<div style="font-size:10px;color:var(--text-muted);margin-top:6px;">ℹ️ AQI / Smoke forecasts cover the next 7 days (API max); days 8–16 show weather only.</div>'
      : '';
    return `<div>${rows}${note}</div>`;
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
    const CACHE_KEY = 'lhr_weather_30d_v1';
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
        `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code` +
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
    let rows = '';
    for (let i = 0; i < total; i++) {
      const iso = daily.time[i];
      const { dow, label } = _wxShortDate(iso);
      const tMax = _wxEnsembleMean(daily, 'temperature_2m_max', i);
      const tMin = _wxEnsembleMean(daily, 'temperature_2m_min', i);
      const pSum = _wxEnsembleMean(daily, 'precipitation_sum', i);
      const wCode = _wxEnsembleMode(daily, 'weather_code', i);
      const wmo = _wxWmoInfo(wCode, 1);

      rows += `
        <div style="display:grid;grid-template-columns:64px 26px 1fr auto;align-items:center;gap:6px;padding:5px 4px;border-bottom:1px solid rgba(255,255,255,0.06);font-size:11.5px;">
          <div>
            <div style="font-weight:800;color:${i === 0 ? '#facc15' : 'var(--text-main)'};">${i === 0 ? 'Today' : dow}</div>
            <div style="font-size:9.5px;color:var(--text-muted);">${label}</div>
          </div>
          <div style="font-size:17px;text-align:center;">${wmo.icon}</div>
          <div style="font-size:11px;color:var(--text-muted);">
            <span style="color:var(--text-main);font-weight:700;">${wmo.label}</span>
            ${pSum != null && pSum >= 0.3 ? ` · <span style="color:#60a5fa;font-weight:700;">💧~${pSum.toFixed(1)}mm</span>` : ''}
          </div>
          <div style="text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;">
            <span style="font-weight:800;color:#fbbf24;">${tMax != null ? Math.round(tMax) + '°' : '--'}</span>
            <span style="color:var(--text-muted);margin:0 2px;">/</span>
            <span style="font-weight:700;color:#38bdf8;">${tMin != null ? Math.round(tMin) + '°' : '--'}</span>
          </div>
        </div>`;
    }
    return `
      <div style="font-size:10px;color:var(--text-muted);margin-bottom:6px;">
        GFS Ensemble 30-day trend (model mean; AQI/smoke cannot be forecast beyond 7 days).
      </div>
      <div style="max-height:280px;overflow-y:auto;padding-right:2px;">${rows}</div>`;
  }

  async function buildWeatherExtras() {
    _injectWeatherPopupStyles();
    try {
      let raw = localStorage.getItem('lhr_weather_v2');
      let parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || !parsed.data || parsed.data.airQualityHourly === undefined) {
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

      // 1. Visual Scene
      const sceneSvg = _buildWeatherSceneSvg({
        isDay, wCode, cloudPct, rainProb, precipMm: c.precipitation,
        aqi, pm25, visM, wmoLabel: wmo.label, wmoIcon: wmo.icon,
        tempC: c.temperature_2m, feelsC: c.apparent_temperature
      });

      // 2. "How It Feels" narrative
      const t = c.temperature_2m;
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
          : ` · Calm/light breeze (${Math.round(wind)} km/h ${windDir})`)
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

      // 4. Metrics Grid
      const metric = (lbl, val, sub, clr) => `
        <div class="fd-wx-metric">
          <div class="lbl">${lbl}</div>
          <div class="val" style="color:${clr || 'var(--text-main)'};">${val}</div>
          ${sub ? `<div class="sub">${sub}</div>` : ''}
        </div>`;

      const sr = d.daily?.sunrise?.[0] ? String(d.daily.sunrise[0]).split('T')[1] : '--';
      const ss = d.daily?.sunset?.[0]  ? String(d.daily.sunset[0]).split('T')[1]  : '--';

      const gridHtml = `
        <div class="fd-wx-grid">
          ${metric('US AQI', aqi != null ? Math.round(aqi) : '--', aqiMeta.cat, aqiMeta.color)}
          ${metric('PM2.5 (Smoke/Smog)', pm25 != null ? `${pm25.toFixed(1)} µg/m³` : '--', 'Fine smoke particles', '#fb923c')}
          ${metric('PM10 (Coarse/Dust)', pm10 != null ? `${pm10.toFixed(1)} µg/m³` : '--', aq.european_aqi != null ? `EU AQI: ${Math.round(aq.european_aqi)}` : '', '#facc15')}
          ${metric('Dust / Gases', dust != null ? `${Math.round(dust)} µg/m³` : '--', aq.ozone != null ? `O₃:${Math.round(aq.ozone)} · NO₂:${Math.round(aq.nitrogen_dioxide || 0)}` : '')}
          ${metric('Wind', wind != null ? `${Math.round(wind)} km/h ${windDir}` : '--', c.surface_pressure != null ? `${Math.round(c.surface_pressure)} hPa` : '', '#38bdf8')}
          ${metric('Sun Cycle', `${sr} ↑`, `${ss} ↓`, '#facc15')}
        </div>`;

      // 5. Forecast Horizon Tabs (24h · 7d · 16d · 30d)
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
          body.innerHTML = '<div style="font-size:11.5px;color:var(--text-muted);padding:12px 0;text-align:center;">⏳ Loading 30-day ensemble trend…</div>';
          body.innerHTML = await _wxLoad30DayHtml();
        } else {
          body.innerHTML = (window._fdWxTabData && window._fdWxTabData[tabKey]) || '';
        }
      };

      const horizonCard = `
        <div class="fd-wx-card" style="text-align:left;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
            <span style="font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted);">
              📅 Weather &amp; AQI Forecast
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

      return `<div style="display:flex;flex-direction:column;gap:10px;">${sceneSvg}${feelCard}${visHtml}${gridHtml}${horizonCard}</div>`;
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
