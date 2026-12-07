// js/02b-flow-render.js
// ─── Flow Diagram: SVG renderer (renderFlowDiagram) ──────────────────
// Auto-split from js/02-flow.js by split_02_flow.py

function renderFlowDiagram(byName) {
  if (!byName) return;

  const titleEl = document.getElementById('flow-title');
  if (titleEl && typeof solarCfg !== 'undefined') {
    const pCount = solarCfg.panelCount || 9;
    const pWatts = solarCfg.panelWatts || 580;
    const totalKw = ((pCount * pWatts) / 1000).toFixed(1);
    const battKw = (solarCfg.batteryKwh && solarCfg.batteryKwh > 0) ? solarCfg.batteryKwh.toFixed(1) : '5.1';
    titleEl.innerHTML = `⚡6kW Inverter &bull; ☀ Solar ${totalKw}kW (${pCount}×${pWatts}) &bull; 🔋${battKw}kWh Battery`;
  }

  const getV = (n) => byName.get(n)?.value ?? 0;
  
  const offlineList = window.applianceOfflineDetected || [];
  const getStatus = (name) => offlineList.find(a => a.name === name);

  const s = getV('Solar');
  const b = getV('Breaker');
  const l = getV('Tot Load');
  const v = getV('AC Volts');
  const sv = getV('Solar Volts') || getV('Solar V');
  const sa = getV('Solar Amps');
  const invT = getV('Inverter Temp');
  const tk = getV('Water Tank');
  const tp = getV('Temperature');
  const hm = getV('Humidity');
  const tp2 = getV('Temperature 2');
  const hm2 = getV('Humidity 2');
  const solar_t = getV('Solar Today');
  const grid_t = getV('Breaker Today');
  const motW = getV('Water Motor');

  const mU = window.monthlyUnits || {};
  const rate = window.pkrRate || 60;
  const L = LAYOUT;
  const cx = o => o.x + o.w / 2;

  const nF = x => Math.round(x).toLocaleString('en-US');
  const pF = x => Math.round(x) + ' w';
  
  const predF = x => {
    if (x >= 1000) return (x / 1000).toFixed(1) + ' kW';
    return Math.round(x) + ' W';
  };

  const kF = x => {
    const val = Math.round(x);
    if (val >= 1000) return (val / 1000).toFixed(1) + 'k';
    return val.toLocaleString('en-US');
  };
  const tpProps = 'font-family="system-ui, -apple-system, sans-serif" dominant-baseline="central" text-anchor="middle" font-weight="700"';
  
  const autoH = Object.values(LAYOUT).reduce((max, d) => Math.max(max, d.y + d.h), 0) + 15;
  const maxH = _resolveFlowHeight(autoH);
  
  let svg = `<svg viewBox="0 0 730 ${maxH}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%" preserveAspectRatio="xMidYMid meet">`;

  // 0. WEATHER (WEATHER_2LINE_V2: 2 lines + em <tspan> scaling, no clipping)
  let o = L.weather;
  const weatherStr = localStorage.getItem('lhr_weather_v2');
  let tW = '--', feels = '--', humW = '--', wCode = -1, visM = null;
  let aqi = null, pm25 = null;
  if (weatherStr) {
    try {
      const parsedW = JSON.parse(weatherStr).data;
      const currentWea = parsedW.current;
      tW = Math.round(currentWea.temperature_2m);
      feels = Math.round(currentWea.apparent_temperature);
      humW = Math.round(currentWea.relative_humidity_2m);
      wCode = currentWea.weather_code;
      visM = currentWea.visibility ?? null;
      if (parsedW.airQuality) {
        aqi = parsedW.airQuality.us_aqi ?? null;
        pm25 = parsedW.airQuality.pm2_5 ?? null;
      }
    } catch(e){}
  }
  if (tW === '--') {
    const wt = byName.get('Weather Temp')?.value;
    if (wt != null && !isNaN(wt)) tW = Math.round(wt);
  }
  if (humW === '--') {
    const wh = byName.get('Weather Humidity')?.value;
    if (wh != null && !isNaN(wh)) humW = Math.round(wh);
  }
  if (aqi == null) {
    const wa = byName.get('Weather AQI')?.value;
    if (wa != null && !isNaN(wa)) aqi = Math.round(wa);
  }
  const cl = window.currentCloud !== undefined ? window.currentCloud : '--';
  const rn = window.currentRain !== undefined ? window.currentRain : '--';
  const clearSky = cl !== '--' ? Math.max(0, 100 - cl) : '--';

  let wIcon = '🌤';
  if (wCode === 0) wIcon = '☀';
  else if (wCode >= 1 && wCode <= 3) wIcon = '⛅';
  else if (wCode >= 45 && wCode <= 48) wIcon = '🌫';
  else if (wCode >= 51 && wCode <= 67) wIcon = '🌧';
  else if (wCode >= 71 && wCode <= 77) wIcon = '❄';
  else if (wCode >= 80 && wCode <= 82) wIcon = '🌧';
  else if (wCode >= 95) wIcon = '⛈';

  let aqiTxt = 'AQI --', aqiClr = '#a1a1aa';
  if (aqi != null && !isNaN(aqi)) {
    const aqiVal = Math.round(aqi);
    const aqiCat = aqiVal <= 50 ? 'Good'
      : aqiVal <= 100 ? 'Moderate'
      : aqiVal <= 150 ? 'Sensitive'
      : aqiVal <= 200 ? 'Unhealthy'
      : aqiVal <= 300 ? 'Very Unhealthy'
      : 'Hazardous';
    aqiTxt = `AQI ${aqiVal} (${aqiCat})`;
    if (aqiVal <= 50)       aqiClr = '#4ade80';
    else if (aqiVal <= 100) aqiClr = '#facc15';
    else if (aqiVal <= 150) aqiClr = '#fb923c';
    else if (aqiVal <= 200) aqiClr = '#f87171';
    else if (aqiVal <= 300) aqiClr = '#c084fc';
    else                    aqiClr = '#ef4444';
  }

  const isFogCode = (wCode === 45 || wCode === 48);
  const visKmStr = (visM != null && !isNaN(visM))
    ? (visM >= 1000 ? `${(visM / 1000).toFixed(1)}km` : `${Math.round(visM)}m`)
    : '';
  let airCondTxt = '', airCondClr = '#cbd5e1';
  if (isFogCode && aqi != null && aqi >= 150) {
    airCondTxt = `🌫 Smog/Fog${visKmStr ? ' ' + visKmStr : ''}`;
    airCondClr = '#f87171';
  } else if (isFogCode || (visM != null && visM < 1500)) {
    airCondTxt = `🌫 Fog${visKmStr ? ' ' + visKmStr : ''}`;
    airCondClr = '#e2e8f0';
  } else if ((aqi != null && aqi >= 150) || (pm25 != null && pm25 >= 55)) {
    airCondTxt = `💨 Smoke/Smog${visKmStr ? ' ' + visKmStr : ''}`;
    airCondClr = '#fb923c';
  } else if (visM != null && visM < 5000) {
    airCondTxt = `🌫 Haze ${visKmStr}`;
    airCondClr = '#facc15';
  } else if (visKmStr) {
    airCondTxt = `👁 ${visKmStr}`;
    airCondClr = '#94a3b8';
  }
  const pmTxt = (pm25 != null && !isNaN(pm25)) ? `PM2.5: ${Math.round(pm25)}` : '';

  if (o) {
    const timeNow = getPktNow().toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase().replace(' ', '');
    const sep = `<tspan fill="#334155" font-size="0.82em">|</tspan>`;
    const fs1 = o.fs || 21;
    const fs2 = o.fs2 || 20;
    const ly1 = o.ly1 || 20;
    const ly2 = o.ly2 || 47;
    const maxW = Math.max(100, o.w - 20);

    svg += `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="10" fill="#0f172a" stroke="${o.color}" stroke-width="2"/>`;
    svg += `<text x="${cx(o)}" y="${o.y+ly1}" ${tpProps} font-size="${fs1}" fill="${o.c1}" data-maxw="${maxW}">` +
      `<tspan fill="#a1a1aa" font-size="0.88em">${timeNow}</tspan> ${sep} ` +
      `${wIcon} ${tW}°C ${sep} ` +
      `<tspan fill="#f59e0b" font-size="0.88em">Feels: ${feels}°C</tspan> ${sep} ` +
      `<tspan fill="#38bdf8" font-size="0.88em">Hum: ${humW}%</tspan> ${sep} ` +
      `<tspan fill="#cbd5e1" font-size="0.88em">☁ ${cl}%</tspan> ${sep} ` +
      `<tspan fill="#60a5fa" font-size="0.88em">🌧 ${rn}%</tspan> ${sep} ` +
      `<tspan fill="#facc15" font-size="0.88em">☀️ ${clearSky}%</tspan>` +
      `</text>`;

    svg += `<text x="${cx(o)}" y="${o.y+ly2}" ${tpProps} font-size="${fs2}" fill="${o.c2 || '#e2e8f0'}" data-maxw="${maxW}">` +
      `<tspan fill="${aqiClr}" font-size="0.9em">${aqiTxt}</tspan>` +
      (pmTxt ? ` ${sep} <tspan fill="#cbd5e1" font-size="0.9em">${pmTxt}</tspan>` : '') +
      (airCondTxt ? ` ${sep} <tspan fill="${airCondClr}" font-size="0.9em">${airCondTxt}</tspan>` : '') +
      `</text>`;
  }
  // 1. SOLAR
  o = L.solar;
  const predW = window.currentPredW || 0; 
  const pred2W = window.currentPred2W || 0;
  const cloud = window.currentCloud || 0;
  const rain = window.currentRain || 0;
  const solAct = s > 20;
  const lTime = byName.get('Tot Load')?.time;
  const lTimeStr = lTime ? new Date(lTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';

  svg += `<rect class="${solAct ? 'pulse-animation' : ''}" style="--pulse-clr:${o.color}" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="10" fill="#1a1508" stroke="${o.color}" stroke-width="2"/>`;
  svg += `<text x="${cx(o)}" y="${o.y+o.ly1}" ${tpProps} font-size="${o.fs}" fill="${o.c1}" data-maxw="${o.w-12}">${o.label}: ${pF(s)}</text>`;
  svg += `<text x="${cx(o)}" y="${o.y+o.ly2}" ${tpProps} font-size="${o.fs2}" fill="${o.c2}" data-maxw="${o.w-12}">Load: ${pF(l)}</text>`;
  if (o.ly7) svg += `<text x="${cx(o)}" y="${o.y+o.ly7}" ${tpProps} font-size="${o.fs7}" fill="${o.c7}">${lTimeStr}</text>`;
  svg += `<text x="${cx(o)}" y="${o.y+o.ly3}" ${tpProps} font-size="${o.fs3}" fill="${o.c3}">${Math.round(sv)}V | ${sa.toFixed(1)}A | ${invT.toFixed(1)}°C</text>`;
  const rainStr = rain > 0 ? ` 🌧 ${rain}%` : '';
  svg += `<text x="${cx(o)}" y="${o.y+o.ly4}" ${tpProps} font-size="${o.fs4}" fill="${o.c4}">Pred: ${predF(predW)} | ☁ ${cloud}%${rainStr}</text>`;
  if (o.ly8) svg += `<text x="${cx(o)}" y="${o.y+o.ly8}" ${tpProps} font-size="${o.fs8}" fill="${o.c8}">Pred2: ${predF(pred2W)} | ☀️ ${window.currentPred2SunPct != null ? window.currentPred2SunPct : Math.max(0, 100 - cloud)}%</text>`;
  const sol_t = (mU.solar_t != null && mU.solar_t > 0) ? mU.solar_t : solar_t;
  const sol_m = (mU.solar != null && mU.solar > 0) ? mU.solar : ((mU.solar_y || 0) + sol_t);
  svg += `<text x="${cx(o)}" y="${o.y+o.ly5}" ${tpProps} font-size="${o.fs5}" fill="${o.c5}">Today: ${sol_t.toFixed(1)} kWh | ${kF(sol_t*rate)} PKR</text>`;
  svg += `<text x="${cx(o)}" y="${o.y+o.ly6}" ${tpProps} font-size="${o.fs6}" fill="${o.c6}">Month: ${nF(sol_m)} kWh | ${kF(sol_m*rate)} PKR</text>`;

  // 2. GRID 
  o = L.grid; 
  const grdAct = Math.abs(b) > 20;
  const gridOff = v < 10;

  const breakerStatus = getStatus('Breaker') || getStatus('Grid Power');
  const isBreakerZero = breakerStatus && breakerStatus.type === 'zeroW';

  const nowSec = Math.floor(Date.now() / 1000);
  let breaker0WLocal = false;
  let bLastActiveStr = localStorage.getItem('Breaker_last_active');
  if (b <= 5 && !gridOff) {
    if (bLastActiveStr) {
      const bLastActive = parseInt(bLastActiveStr, 10);
      if ((nowSec - bLastActive) >= 10 * 60) {
        breaker0WLocal = true;
      }
    }
  } else {
    localStorage.setItem('Breaker_last_active', nowSec.toString());
  }

  const showBreakerZeroWarn = (isBreakerZero || breaker0WLocal) && !gridOff;

  let gClass = '';
  let gFill = gridOff ? '#2a0a0a' : (grdAct ? '#2a0a0a' : '#1f1f23');
  let gStroke = gridOff ? '#ef4444' : (grdAct ? o.color : '#666');

  if (gridOff) {
    gClass = 'grid-off-anim';
    gFill = '#2a0a0a';
    gStroke = '#ef4444';
  } else if (showBreakerZeroWarn) {
    gClass = 'zeroW-anim';
    gStroke = '#f59e0b';
    gFill = '#1f1f23';
  } else if (grdAct) {
    gClass = 'pulse-animation';
  }

  let gridBadge = '';
  if (gridOff) {
    gridBadge = ' <tspan fill="#ef4444" font-weight="900">⚠ OFF</tspan>';
  } else if (showBreakerZeroWarn) {
    gridBadge = ' <tspan fill="#f59e0b" font-weight="900">⚠ 0 W</tspan>';
  }

  const vTime = byName.get('AC Volts')?.time;
  const vTimeStr = vTime ? new Date(vTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';

  const gTime = byName.get('Breaker')?.time;
  const gTimeStr = gTime ? new Date(gTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';

  svg += `<rect class="${gClass}" style="--pulse-clr:${o.color}" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="10" fill="${gFill}" stroke="${gStroke}" stroke-width="2"/>`;
  if (gridOff) {
    svg += `<text x="${cx(o)}" y="${o.y+o.ly1}" ${tpProps} font-size="${o.fs}" fill="#ef4444" data-maxw="${o.w-12}">GRID OFF${gridBadge}</text>`;
  } else {
    svg += `<text x="${cx(o)}" y="${o.y+o.ly1}" ${tpProps} font-size="${o.fs}" fill="${grdAct ? o.c1 : (showBreakerZeroWarn ? '#f59e0b' : '#777')}" data-maxw="${o.w-12}">${o.label}${gridBadge}</text>`;
  }
  svg += `<text x="${cx(o)}" y="${o.y+o.ly2}" ${tpProps} font-size="${o.fs2}" fill="${gridOff ? '#ef4444' : (grdAct ? o.c2 : (showBreakerZeroWarn ? '#f59e0b' : '#777'))}" data-maxw="${o.w-12}">${pF(b)}</text>`;
  if (o.ly3) svg += `<text x="${cx(o)}" y="${o.y+o.ly3}" ${tpProps} font-size="${o.fs3}" fill="${gridOff ? '#ef4444' : o.c3}">${gTimeStr}</text>`;
  if (o.ly4) svg += `<text x="${cx(o)}" y="${o.y+o.ly4}" ${tpProps} font-size="${o.fs4}" fill="${gridOff ? '#ef4444' : o.c4}" data-maxw="${o.w-12}">AC Input</text>`;
  if (o.ly5) svg += `<text x="${cx(o)}" y="${o.y+o.ly5}" ${tpProps} font-size="${o.fs5}" fill="${gridOff ? '#ef4444' : o.c5}">${Math.round(v)}V</text>`;
  if (o.ly6) svg += `<text x="${cx(o)}" y="${o.y+o.ly6}" ${tpProps} font-size="${o.fs6}" fill="${gridOff ? '#ef4444' : o.c6}">${vTimeStr}</text>`;
  const g_t = (mU.gridT != null) ? mU.gridT : grid_t;
  const g_y = (mU.gridY != null) ? mU.gridY : 0;
  const g_m = (mU.grid != null && mU.grid > 0) ? mU.grid : (g_y + g_t);
  if (o.ly7) svg += `<text x="${cx(o)}" y="${o.y+o.ly7}" ${tpProps} font-size="${o.fs7}" fill="${o.c7}" data-maxw="${o.w-12}">T: ${g_t.toFixed(1)} kWh</text>`;
  if (o.ly8) svg += `<text x="${cx(o)}" y="${o.y+o.ly8}" ${tpProps} font-size="${o.fs8}" fill="${o.c8}" data-maxw="${o.w-12}">${kF(g_t*rate)} PKR</text>`;
  if (o.ly11) svg += `<text x="${cx(o)}" y="${o.y+o.ly11}" ${tpProps} font-size="${o.fs11}" fill="${o.c11 || '#3de3e4'}" data-maxw="${o.w-12}">Y: ${g_y.toFixed(1)} kwh</text>`;
  if (o.ly9) svg += `<text x="${cx(o)}" y="${o.y+o.ly9}" ${tpProps} font-size="${o.fs9}" fill="${o.c9}" data-maxw="${o.w-12}">M: ${nF(g_m)} kWh</text>`;
  if (o.ly10) svg += `<text x="${cx(o)}" y="${o.y+o.ly10}" ${tpProps} font-size="${o.fs10}" fill="${o.c10}" data-maxw="${o.w-12}">${kF(g_m*rate)} PKR</text>`;

  const formatBatEnergy = (wh) => {
    const val = Math.max(0, wh || 0);
    if (val >= 500) return (val / 1000).toFixed(1) + ' kwh';
    return Math.round(val) + 'w';
  };

  // 2.5 BATTERY
  o = L.battery;
  if (o) {
    const batV = getV('Bat V') || 52.8;
    const chgA = getV('bt_battery_charging_current') || getV('Chg A');
    const disA = getV('bt_battery_discharge_current') || getV('Dis A');
    const socFeed = byName.get('SOC %');
    const socVal = socFeed?.value != null ? Math.round(socFeed.value) : Math.round(getV('SOC %'));

    const isCharging = chgA > 0.5;
    const isDischarging = disA > 0.5;
    const isBatActive = isCharging || isDischarging;
    const netA = (chgA > 0.1 ? chgA : 0) - (disA > 0.1 ? disA : 0);
    const batW = Math.round(batV * netA);

    const prioVal = byName.get('Inverter Priority')?.value ?? byName.get('547151')?.value ?? window.lastInverterPriority;
    if (prioVal != null) window.lastInverterPriority = prioVal;
    const prioMode = (typeof getInverterPriorityMode === 'function')
      ? getInverterPriorityMode(prioVal)
      : (Math.round(Number(prioVal)) === 1 ? 'SUB' : (Math.round(Number(prioVal)) === 2 ? 'SBU' : null));

    let useGrid = (typeof BATTERY_EST_USE_GRID !== 'undefined') ? BATTERY_EST_USE_GRID : true;
    if (prioMode === 'SUB') useGrid = true;
    else if (prioMode === 'SBU') useGrid = false;

    const effGrid = (useGrid && b > 25 && !gridOff) ? b : 0;
    const netSurplus = (s + effGrid) - l;
    let estBatW = Math.round(netSurplus);

    const estSign = estBatW > 0 ? `+${estBatW}` : `${estBatW}`;
    const estColor = estBatW > 0 ? '#4ade80' : (estBatW < 0 ? '#f59e0b' : '#a1a1aa');

    const cutoffSoc = (typeof BATTERY_HEAVY_LOAD_CUTOFF_SOC !== 'undefined') ? BATTERY_HEAVY_LOAD_CUTOFF_SOC : 20;
    const packKwh = (typeof solarCfg !== 'undefined' && solarCfg?.batteryKwh > 0) ? solarCfg.batteryKwh : 5.12;
    const packWh = packKwh * 1000;
    let estLine12 = '';
    let estColor12 = o.c12 || '#facc15';

    const liveDisWatts = Math.abs(estBatW) > 15 ? Math.abs(estBatW) : (Math.abs(batW) || (batV * disA));
    const liveChgWatts = estBatW > 15 ? estBatW : (Math.abs(batW) || (batV * chgA));

    // Suppress rate and estimate lines when battery is at 100% and discharging at idle <= 1.0A
    const isDischargingAt100 = isDischarging && socVal >= 100 && (disA <= 1.05 || liveDisWatts <= 65);

    if ((isDischarging || estBatW < -15) && !isDischargingAt100) {
      if (liveDisWatts > 15 && socVal > 0) {
        if (socVal > cutoffSoc) {
          const usable20Wh = packWh * ((socVal - cutoffSoc) / 100);
          const hrs20 = usable20Wh / liveDisWatts;
          const h20 = Math.floor(hrs20);
          const m20 = Math.round((hrs20 - h20) * 60);
          estLine12 = h20 > 0 ? `(~${h20}h ${m20}m left: ${cutoffSoc}%)` : `(~${m20}m left: ${cutoffSoc}%)`;
          estColor12 = o.c12 || '#facc15';
        } else {
          estLine12 = `(${cutoffSoc}% cutoff reached)`;
          estColor12 = '#ef4444';
        }
      }
    } else if (isCharging || estBatW > 15) {
      if (liveChgWatts > 15) {
        if (socVal < 100) {
          if (socVal < cutoffSoc) {
            const needed20Wh = packWh * ((cutoffSoc - socVal) / 100);
            const hrs20 = needed20Wh / liveChgWatts;
            const h20 = Math.floor(hrs20);
            const m20 = Math.round((hrs20 - h20) * 60);
            estLine12 = h20 > 0 ? `(~${h20}h ${m20}m to ${cutoffSoc}%)` : `(~${m20}m to ${cutoffSoc}%)`;
            estColor12 = o.c12 || '#facc15';
          } else {
            const neededWh = packWh * ((100 - socVal) / 100);
            const hrs = neededWh / liveChgWatts;
            const h = Math.floor(hrs);
            const m = Math.round((hrs - h) * 60);
            estLine12 = h > 0 ? `(~${h}h ${m}m to 100%)` : `(~${m}m to 100%)`;
            estColor12 = '#4ade80';
          }
        } else {
          estLine12 = `(100% full reached)`;
          estColor12 = '#4ade80';
        }
      }
    }

    let actionLine = 'Standby';
    let actionColor = '#38bdf8';

    if (isCharging) {
      actionLine = `Charging: ${chgA.toFixed(1)}A`;
      actionColor = '#25f447';
    } else if (isDischarging) {
      actionLine = `Discharging: ${disA.toFixed(1)}A`;
      actionColor = o.c3 || '#facc15';
    }

    if (actionLine === 'Standby' || (!isCharging && !isDischarging)) {
      estLine12 = '';
    }

    const bTime = byName.get('SOC %')?.time || 
                  byName.get('Bat V')?.time || 
                  byName.get('Status')?.time || 
                  byName.get('bt_battery_charging_current')?.time;
    const bTimeStr = bTime ? new Date(bTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';

    let bClass = isBatActive ? 'pulse-animation' : '';
    let bFill = '#0e1f18';
    let bStroke = o.color;
    let pulseClr = isCharging ? '#10b981' : (isDischarging ? '#f59e0b' : o.color);

    if (socVal <= 20 && socVal > 0) {
      bStroke = '#ef4444';
      bFill = '#2a0a0a';
      pulseClr = '#ef4444';
    }

    const pwrSign = batW > 0 ? `+${batW}` : `${batW}`;
    const pwrColor = batW > 0 ? o.c6 : (batW < 0 ? '#f59e0b' : '#a1a1aa');

    const batStats = window.monthlyUnits || {};
    const chgTStr = formatBatEnergy(batStats.batChgT || 0);
    const chgYStr = formatBatEnergy(batStats.batChgY || 0);
    const chgMStr = formatBatEnergy(batStats.batChgM || 0);
    const disTStr = formatBatEnergy(batStats.batDisT || 0);
    const disYStr = formatBatEnergy(batStats.batDisY || 0);
    const disMStr = formatBatEnergy(batStats.batDisM || 0);

    svg += `<rect class="${bClass}" style="--pulse-clr:${pulseClr}" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="10" fill="${bFill}" stroke="${bStroke}" stroke-width="2"/>`;
    svg += `<text x="${cx(o)}" y="${o.y+o.ly1}" ${tpProps} font-size="${o.fs}" fill="${o.c1}" data-maxw="${o.w-12}">${o.label}</text>`;
    svg += `<text x="${cx(o)}" y="${o.y+o.ly2}" ${tpProps} font-size="${o.fs2}" fill="${o.c2}">${socVal}%</text>`;
    svg += `<text x="${cx(o)}" y="${o.y+o.ly4}" ${tpProps} font-size="${o.fs4}" fill="${o.c4}" data-maxw="${o.w-12}">${batV.toFixed(1)}V</text>`;
    if (o.ly7) svg += `<text x="${cx(o)}" y="${o.y+o.ly7}" ${tpProps} font-size="${o.fs7}" fill="${o.c7}">${bTimeStr}</text>`;
    svg += `<text x="${cx(o)}" y="${o.y+o.ly3}" ${tpProps} font-size="${o.fs3}" fill="${actionColor}" data-maxw="${o.w-10}">${actionLine}</text>`;

    const isStandbyZero = (!isBatActive || batW === 0);
    const estTag = (!isStandbyZero && Math.abs(estBatW) > 10) ? ` <tspan fill="${estColor}">(${estSign}w)</tspan>` : '';

    if (o.ly6 && actionLine !== 'Standby') {
      svg += `<text x="${cx(o)}" y="${o.y+o.ly6}" ${tpProps} font-size="${o.fs6}" fill="${pwrColor}" data-maxw="${o.w-10}">${pwrSign} w${estTag}</text>`;
    }

    // ── Continuous Charge/Discharge Rate ──
    const activeWatts = isCharging ? liveChgWatts : (isDischarging ? liveDisWatts : 0);
    const batRate = getBatteryContinuousRate(isCharging, (isDischarging && !isDischargingAt100), activeWatts, packWh);
    window.lastBatRate = batRate;

    if (batRate && actionLine !== 'Standby' && !isDischargingAt100) {
      const rateY = o.ly13 ? (o.y + o.ly13) : (o.y + 208);
      const rateFs = o.fs13 || 19;
      const rateColor = isCharging ? '#4ade80' : '#facc15';
      svg += `<text x="${cx(o)}" y="${rateY}" ${tpProps} font-size="${rateFs}" fill="${rateColor}" data-maxw="${o.w-12}">${batRate.text}</text>`;
    }
    if (estLine12 && o.ly12) {
      svg += `<text x="${cx(o)}" y="${o.y+o.ly12}" ${tpProps} font-size="${o.fs12 || 19}" fill="${estColor12}" data-maxw="${o.w-12}">${estLine12}</text>`;
    }
    if (o.ly8)  svg += `<text x="${cx(o)}" y="${o.y+o.ly8}"  ${tpProps} font-size="${o.fs8}"  fill="${o.c8  || '#10b981'}" data-maxw="${o.w-8}">Chg: M: ${chgMStr}</text>`;
    if (o.ly9)  svg += `<text x="${cx(o)}" y="${o.y+o.ly9}"  ${tpProps} font-size="${o.fs9}"  fill="${o.c9  || '#10b981'}" data-maxw="${o.w-8}">T: ${chgTStr} Y: ${chgYStr}</text>`;
    if (o.ly10) svg += `<text x="${cx(o)}" y="${o.y+o.ly10}" ${tpProps} font-size="${o.fs10}" fill="${o.c10 || '#10b981'}" data-maxw="${o.w-8}">Disch: M: ${disMStr}</text>`;
    if (o.ly11) svg += `<text x="${cx(o)}" y="${o.y+o.ly11}" ${tpProps} font-size="${o.fs11}" fill="${o.c11 || '#10b981'}" data-maxw="${o.w-8}">T: ${disTStr} Y: ${disYStr}</text>`;
  }

  // 3. WATER 
  o = L.water;
  const tkFeed = byName.get('Water Tank');
  const tkTime = tkFeed?.time;
  const isWasting = window.waterWasteDetected?.active;

  let wS = "CRITICAL", wC = "#f87171";
  if (isWasting) {
    wS = "🚨 VALVE OPEN";
    wC = "#ef4444";
  } else if (tk > 95) { wS = "FULL"; wC = "#38bdf8"; }
  else if (tk > 70) { wS = "GOOD"; wC = "#4ade80"; }
  else if (tk > 40) { wS = "MODERATE"; wC = "#facc15"; }
  else if (tk > 20) { wS = "LOW"; wC = "#f59e0b"; }

  const boxClass = isWasting ? "pulse-animation" : "";
  svg += `<rect class="${boxClass}" style="--pulse-clr:#ef4444" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="10" fill="${isWasting?'#2a0a0a':'#0f1a20'}" stroke="${wC}" stroke-width="2"/>`;
  const wLblParts = String(o.label).split('|');
  const isMultiW  = wLblParts.length > 1;
  const wLblHtml  = isMultiW ? wLblParts.map((pp, i) => `<tspan x="${cx(o)}" dy="${i === 0 ? 0 : o.fs + 2}">${pp}</tspan>`).join('') : o.label;
  svg += `<text x="${cx(o)}" y="${o.y+o.ly1}" ${tpProps} font-size="${o.fs}" fill="${isWasting?'#ef4444':o.c1}"${isMultiW ? '' : ` data-maxw="${o.w-12}"`}>${wLblHtml}</text>`;
  svg += `<text x="${cx(o)}" y="${o.y+o.ly2}" ${tpProps} font-size="${o.fs2}" fill="${isWasting?'#fca5a5':o.c2}">${Math.round(tk)}%</text>`;
  svg += `<text x="${cx(o)}" y="${o.y+o.ly3}" ${tpProps} font-size="${o.fs3}" fill="${wC}" data-maxw="${o.w-8}">${wS}</text>`;
  if (tkTime) {
    const timeStr = new Date(tkTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    svg += `<text x="${cx(o)}" y="${o.y+o.ly4}" ${tpProps} font-size="${o.fs4}" fill="${o.c4}">${timeStr}</text>`;
  }

  const flowRate = window.waterFlowRate || 0;
  const lastFlow = window.lastFlowRate || 0;
  const lastOnTime = window.lastMotorOnTime || 0;
  const showFlow = flowRate > 0.1 || (lastOnTime > 0 && (Date.now() - lastOnTime < 15 * 60 * 1000) && lastFlow > 0.1);
  const avgFlow = window.waterAvgFlowRate || 0;

  if (isWasting && o.ly5) {
    const rateHr = window.waterWasteDetected.ratePerHour || 0;
    svg += `<text x="${cx(o)}" y="${o.y+o.ly5}" ${tpProps} font-size="${o.fs5}" fill="#ef4444">▼ -${rateHr.toFixed(1)}%/hr</text>`;
  } else if (showFlow && o.ly5) {
    const displayFlow = flowRate > 0.1 ? flowRate : lastFlow;
    const prefix = flowRate > 0.1 ? '▲ ' : 'Last: ';
    svg += `<text x="${cx(o)}" y="${o.y+o.ly5}" ${tpProps} font-size="${o.fs5}" fill="${o.c5}">${prefix}${displayFlow.toFixed(1)} L/min</text>`;
  }

  if (showFlow && avgFlow > 0.1 && o.ly6 && !isWasting) {
    svg += `<text x="${cx(o)}" y="${o.y+o.ly6}" ${tpProps} font-size="${o.fs6}" fill="${o.c6 || '#a1a1aa'}">Ø ${avgFlow.toFixed(1)} L/min</text>`;
  }

  // 4. APPLIANCES
  const drawApp = (k, name, suffix="Today") => {
    if (!L[k]) return;
    const oA = L[k]; const val = getV(name); const act = val > 6;
    const t = (mU[k + '_t'] != null) ? mU[k + '_t'] : getV(name + " " + suffix);
    const mon = (mU[k] != null && mU[k] > 0) ? mU[k] : ((mU[k + '_y'] || 0) + t);
    const aTime = byName.get(name)?.time;
    const aTimeStr = aTime ? new Date(aTime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';
    
    svg += `<rect class="${act ? 'pulse-animation' : ''}" style="--pulse-clr:${oA.color}" x="${oA.x}" y="${oA.y}" width="${oA.w}" height="${oA.h}" rx="10" fill="${act?'#141416':'#1a1a1c'}" stroke="${act?oA.color:'#333'}" stroke-width="2"/>`;
    const lblParts = String(oA.label).split('|');
    const isMulti  = lblParts.length > 1;
    const lblHtml  = isMulti ? lblParts.map((pp, i) => `<tspan x="${cx(oA)}" dy="${i === 0 ? 0 : oA.fs + 2}">${pp}</tspan>`).join('') : oA.label;
    svg += `<text x="${cx(oA)}" y="${oA.y+oA.ly1}" ${tpProps} font-size="${oA.fs}" fill="${act?oA.c1:'#777'}"${isMulti ? '' : ` data-maxw="${oA.w-12}"`}>${lblHtml}</text>`;
    svg += `<text x="${cx(oA)}" y="${oA.y+oA.ly2}" ${tpProps} font-size="${oA.fs2}" fill="${act?oA.c2:'#555'}">${pF(val)}</text>`;
    if (oA.ly5) svg += `<text x="${cx(oA)}" y="${oA.y+oA.ly5}" ${tpProps} font-size="${oA.fs5}" fill="${oA.c5}">${aTimeStr}</text>`;
    
    svg += `<text x="${cx(oA)}" y="${oA.y+oA.ly3}" ${tpProps} font-size="${oA.fs3}" fill="${oA.c3}">T: ${t.toFixed(k === 'wm' ? 2 : 1)} kWh</text>`;
    svg += `<text x="${cx(oA)}" y="${oA.y+oA.ly4}" ${tpProps} font-size="${oA.fs4}" fill="${oA.c4}">M: ${mon.toFixed(1)} kWh</text>`;

    // ── Haier 1Ton smart sensors ──
    if (k === 'haier') {
      const hTarget  = getV('Haier Target Temp');
      const hCurrent = getV('Haier Current Temp');
      const hPower   = getV('Haier Power');
      const hMode    = getV('Haier Mode');
      const hFan     = getV('Haier Fan Speed');
      if (oA.ly6) {
        const setStr = hTarget  != null ? `${Math.round(hTarget)}°C`  : '--';
        const nowStr = hCurrent != null ? `${Math.round(hCurrent)}°C` : '--';
        svg += `<text x="${cx(oA)}" y="${oA.y+oA.ly6}" ${tpProps} font-size="${oA.fs6 || 16}" fill="#a5f3fc" data-maxw="${oA.w-8}">❄ Set ${setStr} → ${nowStr}</text>`;
      }
      if (oA.ly7) {
        const powerOn  = (hPower == 1);
        const powerStr = powerOn ? 'ON' : 'OFF';
        const powerClr = powerOn ? '#4ade80' : '#a1a1aa';
        const modeStr  = hMode != null ? `${Math.round(hMode)}` : '--';
        const fanStr   = hFan  != null ? `${Math.round(hFan)}`  : '--';
        svg += `<text x="${cx(oA)}" y="${oA.y+oA.ly7}" ${tpProps} font-size="${oA.fs7 || 14}" fill="${powerClr}" data-maxw="${oA.w-8}">${powerStr} · Mode ${modeStr} · Fan ${fanStr}</text>`;
      }
    }
  };
  drawApp('haier', 'Haier 1Ton'); drawApp('k15', 'Kenwood 1.5Ton'); drawApp('k1', 'Kenwood 1Ton'); drawApp('pc', 'PC'); drawApp('motor', 'Water Motor');
  drawApp('wm', 'Washing Machine');
  
  // ── Fridge 1 ──
  const f1W = getV('Fridge');
  const f1T = getV('Fridge Today');
  const f1Act = f1W > 6;
  const f1Status = getStatus('Fridge');
  const isFridge1Stale = f1Status && f1Status.type === 'stale';
  const isFridge1Zero = f1Status && f1Status.type === 'zeroW';

  const oF1 = L.fridge1 || L.fridge;
  if (oF1) {
    let r1Class = f1Act ? 'pulse-animation' : '';
    let r1Stroke = oF1.color;
    let r1Fill = f1Act ? '#141416' : '#1a1a1c';

    if (isFridge1Stale) {
      r1Class = 'offline-anim';
      r1Stroke = '#ef4444';
      r1Fill = '#2a0a0a';
    } else if (isFridge1Zero) {
      r1Class = 'zeroW-anim';
      r1Stroke = '#f59e0b';
      r1Fill = '#1a1a1c';
    }

    svg += `<rect class="${r1Class}" style="--pulse-clr:${oF1.color}" x="${oF1.x}" y="${oF1.y}" width="${oF1.w}" height="${oF1.h}" rx="10" fill="${r1Fill}" stroke="${r1Stroke}" stroke-width="2"/>`;
    const f1Time = byName.get('Fridge')?.time;
    const f1TimeStr = f1Time ? new Date(f1Time * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';

    let badge1 = '';
    if (isFridge1Stale) badge1 = ' <tspan fill="#ef4444" font-weight="900">⚠ OFF</tspan>';
    else if (isFridge1Zero) badge1 = ' <tspan fill="#f59e0b" font-weight="900">⚠ Low (' + Math.round(f1W) + 'W)</tspan>';

    svg += `<text x="${cx(oF1)}" y="${oF1.y+oF1.ly1}" ${tpProps} font-size="${oF1.fs}" fill="${f1W>6?oF1.c1:'#777'}" data-maxw="${oF1.w-12}">${oF1.label || 'Fridge 1'}${badge1}</text>`;
    svg += `<text x="${cx(oF1)}" y="${oF1.y+oF1.ly2}" ${tpProps} font-size="${oF1.fs2}" fill="${f1W>6?oF1.c2:'#555'}">${pF(f1W)}</text>`;
    if (oF1.ly5 || oF1.ly7) svg += `<text x="${cx(oF1)}" y="${oF1.y+(oF1.ly5 || oF1.ly7)}" ${tpProps} font-size="${oF1.fs5 || oF1.fs7 || 14}" fill="${oF1.c5 || oF1.c7 || '#a1a1aa'}">${f1TimeStr}</text>`;
    const f1_t = (mU.f1_t != null) ? mU.f1_t : f1T;
    const f1_m = (mU.f1 != null && mU.f1 > 0) ? mU.f1 : ((mU.f1_y || 0) + f1_t);
    svg += `<text x="${cx(oF1)}" y="${oF1.y+oF1.ly3}" ${tpProps} font-size="${oF1.fs3}" fill="${oF1.c3}">T: ${f1_t.toFixed(2)} kWh M: ${f1_m.toFixed(1)} kWh</text>`;
  }

  // ── Fridge 2 ──
  const f2W = getV('Fridge2');
  const f2T = getV('Fridge2 Today');
  const f2Act = f2W > 6;
  const f2Status = getStatus('Fridge2');
  const isFridge2Stale = f2Status && f2Status.type === 'stale';
  const isFridge2Zero = f2Status && f2Status.type === 'zeroW';

  const oF2 = L.fridge2;
  if (oF2) {
    let r2Class = f2Act ? 'pulse-animation' : '';
    let r2Stroke = oF2.color;
    let r2Fill = f2Act ? '#141416' : '#1a1a1c';

    if (isFridge2Stale) {
      r2Class = 'offline-anim';
      r2Stroke = '#ef4444';
      r2Fill = '#2a0a0a';
    } else if (isFridge2Zero) {
      r2Class = 'zeroW-anim';
      r2Stroke = '#f59e0b';
      r2Fill = '#1a1a1c';
    }

    svg += `<rect class="${r2Class}" style="--pulse-clr:${oF2.color}" x="${oF2.x}" y="${oF2.y}" width="${oF2.w}" height="${oF2.h}" rx="10" fill="${r2Fill}" stroke="${r2Stroke}" stroke-width="2"/>`;
    const f2Time = byName.get('Fridge2')?.time;
    const f2TimeStr = (f2Time && !isNaN(f2Time)) ? new Date(f2Time * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';

    let badge2 = '';
    if (isFridge2Stale) badge2 = ' <tspan fill="#ef4444" font-weight="900">⚠ OFF</tspan>';
    else if (isFridge2Zero) badge2 = ' <tspan fill="#f59e0b" font-weight="900">⚠ Low (' + Math.round(f2W) + 'W)</tspan>';

    svg += `<text x="${cx(oF2)}" y="${oF2.y+oF2.ly1}" ${tpProps} font-size="${oF2.fs}" fill="${f2W>6?oF2.c1:'#777'}" data-maxw="${oF2.w-12}">${oF2.label || 'Fridge 2'}${badge2}</text>`;
    svg += `<text x="${cx(oF2)}" y="${oF2.y+oF2.ly2}" ${tpProps} font-size="${oF2.fs2}" fill="${f2W>6?oF2.c2:'#555'}">${pF(f2W)}</text>`;

    if (oF2.ly6) {
      const f2FridgeT  = getV('Fridge2 Fridge Temp');
      const f2FreezerT = getV('Fridge2 Freezer Temp');
      const frStr = f2FridgeT  != null ? `${Math.round(f2FridgeT)}°C`  : '--';
      const fzStr = f2FreezerT != null ? `${Math.round(f2FreezerT)}°C` : '--';
      svg += `<text x="${cx(oF2)}" y="${oF2.y+oF2.ly6}" ${tpProps} font-size="${oF2.fs6 || 19}" fill="${oF2.c6 || '#38bdf8'}" data-maxw="${oF2.w-8}">🧊 ${frStr} / ❄ ${fzStr}</text>`;
    }
    if (oF2.ly7) {
      const f2EnvT   = getV('Fridge2 Env Temp');
      const f2Target = getV('Fridge2 Target Temp');
      const envStr = f2EnvT   != null ? `${Math.round(f2EnvT)}°C`  : '--';
      const tgtStr = f2Target != null ? `L${Math.round(f2Target)}` : '--';
      svg += `<text x="${cx(oF2)}" y="${oF2.y+oF2.ly7}" ${tpProps} font-size="${oF2.fs7 || 15}" fill="${oF2.c7 || '#a1a1aa'}" data-maxw="${oF2.w-8}">🌡 Env ${envStr} · Target ${tgtStr}</text>`;
    }
    if (oF2.ly8) {
      const f2Eco  = getV('Fridge2 Eco Mode');
      const ecoOn  = (f2Eco == 1);
      const ecoStr = ecoOn ? '💚 Eco Mode ON' : '⚙ Eco Mode OFF';
      const ecoClr = ecoOn ? '#4ade80' : '#a1a1aa';
      svg += `<text x="${cx(oF2)}" y="${oF2.y+oF2.ly8}" ${tpProps} font-size="${oF2.fs8 || 15}" fill="${oF2.c8 || ecoClr}" data-maxw="${oF2.w-8}">${ecoStr}</text>`;
    }
    if (oF2.ly5) {
      svg += `<text x="${cx(oF2)}" y="${oF2.y+oF2.ly5}" ${tpProps} font-size="${oF2.fs5 || 14}" fill="${oF2.c5 || '#a1a1aa'}">${f2TimeStr}</text>`;
    }
    const f2_t = (mU.f2_t != null) ? mU.f2_t : f2T;
    const f2_m = (mU.f2 != null && mU.f2 > 0) ? mU.f2 : ((mU.f2_y || 0) + f2_t);
    svg += `<text x="${cx(oF2)}" y="${oF2.y+oF2.ly3}" ${tpProps} font-size="${oF2.fs3}" fill="${oF2.c3}">T: ${f2_t.toFixed(2)} kWh M: ${f2_m.toFixed(1)} kWh</text>`;
  }

  // 5. TEMP
  const oT = L.temp;
  svg += `<rect x="${oT.x}" y="${oT.y}" width="${oT.w}" height="${oT.h}" rx="8" fill="#141416" stroke="${oT.color}" stroke-width="1.5"/><text x="${cx(oT)}" y="${oT.y+oT.ly1}" ${tpProps} font-size="${oT.fs}" fill="${oT.c1}">${tp.toFixed(1)}°C / ${Math.round(hm)}%</text>`;
  const oT2 = L.temp2;
  svg += `<rect x="${oT2.x}" y="${oT2.y}" width="${oT2.w}" height="${oT2.h}" rx="8" fill="#141416" stroke="${oT2.color}" stroke-width="1.5"/><text x="${cx(oT2)}" y="${oT2.y+oT2.ly1}" ${tpProps} font-size="${oT2.fs}" fill="${oT2.c1}">${tp2.toFixed(1)}°C / ${Math.round(hm2)}%</text>`;

  // Snapshot latest battery telemetry
  const b2V    = getV('Bat2 Voltage') || getV('Bat V') || 52.0;
  const b2A    = getV('Bat2 Current') || (getV('bt_battery_charging_current') || 0) - (getV('bt_battery_discharge_current') || 0);
  const b2Watt = getV('Bat2 Power') ?? (getV('Bat Power') || (b2V * b2A));
  const b2Soc  = Math.round(getV('Bat2 SOC') || getV('SOC %') || 0);
  const b2Soh  = Math.round(getV('Bat2 SOH') || getV('Bat SOH') || 100);
  const b2Cyc  = Math.round(getV('Bat2 Cycle Count') || getV('Bat Cycle Count') || 11);
  const b2MosT = getV('Bat2 Mosfet Temp') || getV('Bat Mosfet Temp');
  const b2BmsT = getV('Bat2 BMS Temp') || getV('Bat BMS Temp');
  const b2Time = byName.get('Bat2 SOC')?.time || byName.get('Bat2 Voltage')?.time || byName.get('Bat2 Power')?.time;
  const b2TimeStr = b2Time ? new Date(b2Time * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';

  window.lastBattery2Snapshot = {
    soc: b2Soc, soh: b2Soh, volt: b2V, amps: b2A, watt: b2Watt,
    cycles: b2Cyc, mosfetTemp: b2MosT, bmsTemp: b2BmsT,
    isCharging: (b2A > 0.3 || b2Watt > 15),
    isDischarging: (b2A < -0.3 || b2Watt < -15),
    time: b2TimeStr
  };

  svg += `</svg>`;
  
  const flowWrap = document.getElementById('flow-svg-wrap');
  flowWrap.innerHTML = svg;
  flowWrap.querySelectorAll('text[data-maxw]').forEach(t => {
    try {
      const maxW = parseFloat(t.getAttribute('data-maxw'));
      const len  = t.getComputedTextLength();
      if (len > maxW) {
        const fs = parseFloat(t.getAttribute('font-size')) || 12;
        t.setAttribute('font-size', Math.max(9, (fs * maxW) / len).toFixed(1));
      }
    } catch (e) {}
  });

  // Render the responsive HTML Dyness battery card directly inside #flow-card
  renderFlowBattery2Html(byName);
}
