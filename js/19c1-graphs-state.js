// js/19c1-graphs-state.js
// ─── Global graph state variables ───────────────────────────────────────────

if (typeof graphIsLoading === 'undefined') window.graphIsLoading = false;
if (typeof graphDataCache === 'undefined') window.graphDataCache = null;
if (typeof graphTab === 'undefined') window.graphTab = 'day';
if (typeof graphFeedKey === 'undefined') window.graphFeedKey = 'solar';
if (typeof graphDateNav === 'undefined') window.graphDateNav = 0;
if (typeof graphMonthNav === 'undefined') window.graphMonthNav = 0;
if (typeof graphYearNav === 'undefined') window.graphYearNav = 0;
if (typeof graphChartType === 'undefined') window.graphChartType = 'line';
if (typeof graphZoomLevel === 'undefined') window.graphZoomLevel = 1;
if (typeof graphPanOffset === 'undefined') window.graphPanOffset = 0;
if (typeof graphIsRendering === 'undefined') window.graphIsRendering = false;
if (typeof graphIsPanning === 'undefined') window.graphIsPanning = false;
if (typeof window.gridAllDisabled === 'undefined') window.gridAllDisabled = new Set();

// ─── Moment Flow toggles state ──────────────────────────────────────────────
if (typeof window.momentFlowDisabled === 'undefined') {
  window.momentFlowDisabled = new Set();
  try {
    const saved = localStorage.getItem('momentFlowDisabled');
    if (saved) {
      const arr = JSON.parse(saved);
      if (Array.isArray(arr)) window.momentFlowDisabled = new Set(arr);
    }
  } catch (e) {}
}

const MOMENT_FLOW_FEEDS = [
  { key: 'grid',    label: 'Grid',         color: '#ef4444', isGrid: true },
  { key: 'solar',   label: 'Solar',        color: '#facc15', isSolar: true },
  { key: 'k15',     label: 'Kenwood 1.5T', color: '#38bdf8', isAc: true },
  { key: 'k1',      label: 'Kenwood 1T',   color: '#7dd3fc', isAc: true },
  { key: 'haier',   label: 'Haier 1T',     color: '#a5f3fc', isAc: true },
  { key: 'fridge1', label: 'Fridge 1',     color: '#c084fc' },
  { key: 'fridge2', label: 'Fridge 2',     color: '#22d3ee' },
  { key: 'pc',      label: 'PC',           color: '#4ade80' },
  { key: 'motor',   label: 'Motor',        color: '#fbbf24' },
  { key: 'wm',      label: 'W/M',          color: '#e879f9' },
  { key: 'others',  label: 'Others',       color: '#f59e0b' }
];
window.MOMENT_FLOW_FEEDS = MOMENT_FLOW_FEEDS;

if (typeof window.graphOverlayAc === 'undefined') window.graphOverlayAc = null;

// ─── Others: optional Fridge 1 + Fridge 2 overlay state ────────────────────
if (typeof window.graphOthersIncludeFridges === 'undefined') {
  window.graphOthersIncludeFridges = false;
}
try {
  if (localStorage.getItem('graphOthersIncludeFridges') !== null) {
    window.graphOthersIncludeFridges = localStorage.getItem('graphOthersIncludeFridges') === 'true';
  }
} catch (e) {}

// ─── W/M: independent Motor and Water Tank overlay states ───────────────────
if (typeof window.graphWmIncludeMotor === 'undefined') {
  window.graphWmIncludeMotor = false;
}
try {
  if (localStorage.getItem('graphWmIncludeMotor') !== null) {
    window.graphWmIncludeMotor = localStorage.getItem('graphWmIncludeMotor') === 'true';
  }
} catch (e) {}

if (typeof window.graphWmIncludeWater === 'undefined') {
  window.graphWmIncludeWater = false;
}
try {
  if (localStorage.getItem('graphWmIncludeWater') !== null) {
    window.graphWmIncludeWater = localStorage.getItem('graphWmIncludeWater') === 'true';
  }
} catch (e) {}

// ─── Water Tank: independent Motor and W/M overlay states ───────────────────
if (typeof window.graphWaterIncludeMotor === 'undefined') {
  window.graphWaterIncludeMotor = false;
}
try {
  if (localStorage.getItem('graphWaterIncludeMotor') !== null) {
    window.graphWaterIncludeMotor = localStorage.getItem('graphWaterIncludeMotor') === 'true';
  }
} catch (e) {}

if (typeof window.graphWaterIncludeWm === 'undefined') {
  window.graphWaterIncludeWm = false;
}
try {
  if (localStorage.getItem('graphWaterIncludeWm') !== null) {
    window.graphWaterIncludeWm = localStorage.getItem('graphWaterIncludeWm') === 'true';
  }
} catch (e) {}

// ─── Motor: independent Water Tank and W/M overlay states ───────────────────
if (typeof window.graphMotorIncludeWater === 'undefined') {
  window.graphMotorIncludeWater = false;
}
try {
  if (localStorage.getItem('graphMotorIncludeWater') !== null) {
    window.graphMotorIncludeWater = localStorage.getItem('graphMotorIncludeWater') === 'true';
  }
} catch (e) {}

if (typeof window.graphMotorIncludeWm === 'undefined') {
  window.graphMotorIncludeWm = false;
}
try {
  if (localStorage.getItem('graphMotorIncludeWm') !== null) {
    window.graphMotorIncludeWm = localStorage.getItem('graphMotorIncludeWm') === 'true';
  }
} catch (e) {}

// ─── Battery: Voltage and Power overlay states ─────────────────────────────
if (typeof window.graphBatteryIncludeVoltage === 'undefined') {
  window.graphBatteryIncludeVoltage = true;
}
try {
  if (localStorage.getItem('graphBatteryIncludeVoltage') !== null) {
    window.graphBatteryIncludeVoltage = localStorage.getItem('graphBatteryIncludeVoltage') === 'true';
  }
} catch (e) {}

if (typeof window.graphBatteryIncludePower === 'undefined') {
  window.graphBatteryIncludePower = false;
}
try {
  if (localStorage.getItem('graphBatteryIncludePower') !== null) {
    window.graphBatteryIncludePower = localStorage.getItem('graphBatteryIncludePower') === 'true';
  }
} catch (e) {}

// ─── Energy & Stat line formatter ───────────────────────────────────────────
function _fmtKwh(v) { 
  return v >= 1 ? v.toFixed(1) : (v >= 0.01 ? v.toFixed(2) : v.toFixed(3)); 
}

// Automatically switches to Wh when energy is under 500 Wh (0.5 kWh)
function _fmtEnergy(v) {
  if (v == null || isNaN(v) || v <= 0) return '0 Wh';
  const wh = v * 1000;
  if (wh >= 500) {
    return `${(wh / 1000).toFixed(1)} kWh`;
  }
  return `${Math.round(wh)} Wh`;
}

function _formatStatLine(icon, label, mainVal, accentColor, peakVal, avgVal, dayAvgVal, dayTotalVal, nightAvgVal, nightTotalVal, unit, isKwh, currentTab, isCompact = false) {
  const lblLower = (label || '').toLowerCase();
  const isTemp = lblLower.includes('temp') || unit === '°C';
  const isWater = lblLower.includes('water') || lblLower.includes('tank') || (unit === '%' && !lblLower.includes('battery') && !lblLower.includes('soc'));
  const isBat = lblLower.includes('battery') || lblLower.includes('soc') || lblLower.includes('bat');
  const isVolts = lblLower.includes('volt') || unit === 'V';
  const isAqi = lblLower.includes('aqi') || unit === 'AQI';
  const isHum = lblLower.includes('hum') || unit === '%';
  const isNonEnergy = isTemp || isWater || isVolts || isBat || isAqi || isHum;

  // Only energy feeds become kWh/Wh in Month/Year
  if ((currentTab === 'month' || currentTab === 'year') && !isNonEnergy) {
    unit = 'kWh';
    isKwh = true;
  }

  const isSolar = lblLower.includes('solar') && !lblLower.includes('grid');
  const isDay = currentTab === 'day';
  const hideNight = isSolar || (isNonEnergy && !isBat && !isAqi && !lblLower.includes('weather'));
  const peakLabel = isDay ? "Peak" : (currentTab === 'year' ? "Max Month" : "Max Day");
  const avgLabel  = isDay ? "Avg"  : (currentTab === 'month' ? "Daily Avg" : "Monthly Avg");

  let peakColor = accentColor;
  if (peakVal > 1500 && isDay && !isNonEnergy) peakColor = '#ef4444';

  const fsMain = isCompact ? '12px' : '15px';
  const fsLabel = isCompact ? '11px' : '13px';
  const boldStyle = `font-size: ${isCompact ? '10px' : '12px'}; font-weight: 900;`;

  let avgHtml = '';
  if (avgVal && avgVal > 0.01) {
    const avgDisp = isNonEnergy ? avgVal.toFixed(1) : (isDay ? Math.round(avgVal) : avgVal.toFixed(1));
    avgHtml = ` <span style="color:var(--border)">·</span> <span style="color:${accentColor}; ${boldStyle}">${avgLabel}: ${avgDisp} ${unit}</span>`;
  }

  let dayHtml = '';
  if ((dayAvgVal && dayAvgVal > 0.01) || (dayTotalVal && dayTotalVal > 0.01)) {
    const dayAvgDisp = (isDay && !isNonEnergy) ? Math.round(dayAvgVal) : dayAvgVal.toFixed(1);
    const dKwhDisp = (dayTotalVal && !isNonEnergy) ? _fmtEnergy(dayTotalVal) + ' ' : '';
    const dAvgUnit = isNonEnergy ? unit : (isDay ? 'W' : 'kWh/d');
    dayHtml = `<span style="color:var(--accent-solar); ${boldStyle}">Day: ${dKwhDisp}(Avg: ${dayAvgDisp} ${dAvgUnit})</span>`;
  }

  let nightHtml = '';
  if (!hideNight && ((nightAvgVal && nightAvgVal > 0.01) || (nightTotalVal && nightTotalVal > 0.01))) {
    const nightAvgDisp = (isDay && !isNonEnergy) ? Math.round(nightAvgVal) : nightAvgVal.toFixed(1);
    const nKwhDisp = (nightTotalVal && !isNonEnergy) ? _fmtEnergy(nightTotalVal) + ' ' : '';
    const nAvgUnit = isNonEnergy ? unit : (isDay ? 'W' : 'kWh/d');
    nightHtml = `<span style="color:#c084fc; ${boldStyle}">Night: ${nKwhDisp}(Avg: ${nightAvgDisp} ${nAvgUnit})</span>`;
  }

  let dayNightRow = '';
  if (dayHtml || nightHtml) {
    dayNightRow = `<div style="margin-top:2px; display:flex; gap:8px;">${dayHtml}${nightHtml}</div>`;
  }

  const mainDisplay = isKwh ? _fmtEnergy(mainVal) : `${mainVal.toFixed(1)} ${unit}`;
  const peakDisp = isNonEnergy ? peakVal.toFixed(1) : (isDay ? Math.round(peakVal).toLocaleString() : peakVal.toFixed(1));

  return `<div style="margin-bottom: 6px; line-height:1.2;"><div style="display:flex; align-items:center; gap:6px;"><span style="color:${accentColor}; font-size:${fsLabel}; font-weight:700;">${icon ? icon + ' ' : ''}${label}:</span><span style="color:var(--text-main); font-size:${fsMain}; font-weight:900;">${mainDisplay}</span></div><div style="color:var(--text-muted); font-size:11px; font-weight:600; margin-left: 1px; margin-top: 2px;"><div>(${peakLabel}: <span style="color:${peakColor}; ${boldStyle}">${peakDisp}</span> ${unit}${avgHtml})</div>${dayNightRow}</div></div>`;
}

// ─── Battery: Smooth Disconnection Gaps Toggle State ────────────────────────
if (typeof window.graphBatterySmoothGaps === 'undefined') {
  window.graphBatterySmoothGaps = true;
}
try {
  if (localStorage.getItem('graphBatterySmoothGaps') !== null) {
    window.graphBatterySmoothGaps = localStorage.getItem('graphBatterySmoothGaps') === 'true';
  }
} catch (e) {}

/**
 * Bridges 10-20m ESP32 disconnection dropouts and frozen plateaus
 * with smooth linear interpolation during discharge/charge.
 */
function smoothBatterySocBars(inputBars, lastIdx, isSmoothEnabled) {
  if (!inputBars || inputBars.length < 2) return inputBars;
  const n = Math.min(inputBars.length, lastIdx || inputBars.length);
  const bars = inputBars.slice();

  // Find first valid reading
  let firstValidIdx = -1;
  for (let i = 0; i < n; i++) {
    if (bars[i] != null && !isNaN(bars[i]) && bars[i] > 10) {
      firstValidIdx = i;
      break;
    }
  }
  if (firstValidIdx === -1) return bars;

  for (let i = 0; i < firstValidIdx; i++) {
    bars[i] = bars[firstValidIdx];
  }

  // 1. Interpolate missing/null/<=10 dropouts
  let i = firstValidIdx;
  while (i < n) {
    if (bars[i] == null || isNaN(bars[i]) || bars[i] <= 10) {
      const gapStart = i;
      while (i < n && (bars[i] == null || isNaN(bars[i]) || bars[i] <= 10)) {
        i++;
      }
      const gapEnd = i;
      const valBefore = bars[gapStart - 1];

      if (gapEnd < n) {
        const valAfter = bars[gapEnd];
        if (isSmoothEnabled) {
          const span = gapEnd - (gapStart - 1);
          for (let k = gapStart; k < gapEnd; k++) {
            const frac = (k - (gapStart - 1)) / span;
            bars[k] = valBefore + frac * (valAfter - valBefore);
          }
        } else {
          for (let k = gapStart; k < gapEnd; k++) {
            bars[k] = valBefore;
          }
        }
      } else {
        for (let k = gapStart; k < gapEnd; k++) {
          bars[k] = valBefore;
        }
      }
    } else {
      i++;
    }
  }

  // 2. Interpolate frozen flat plateaus caused by connection loss (4 to 30 intervals, ~8-60 mins)
  if (isSmoothEnabled) {
    let p = 1;
    while (p < n - 1) {
      const baseVal = bars[p];
      let pEnd = p;
      while (pEnd < n && Math.abs(bars[pEnd] - baseVal) < 0.05) {
        pEnd++;
      }
      const runLen = pEnd - p;
      if (runLen >= 3 && runLen <= 30 && pEnd < n) {
        const valBefore = bars[p - 1];
        const valAfter = bars[pEnd];
        const delta = valAfter - baseVal;
        if (Math.abs(delta) >= 1.0) {
          const span = pEnd - (p - 1);
          for (let k = p; k < pEnd; k++) {
            const frac = (k - (p - 1)) / span;
            bars[k] = valBefore + frac * (valAfter - valBefore);
          }
        }
      }
      p = Math.max(p + 1, pEnd);
    }

    // 3. Filter transient V-dip voltage-sag artifacts (e.g. microwave, kettle, or pump momentary dips)
    const MAX_LOOKAHEAD = 16; // search window up to ~30 mins (at 120s resolution)
    const MIN_DIP_PCT = 1.8;  // threshold for temporary voltage-sag drop

    let k = 1;
    while (k < n - 2) {
      const vStart = bars[k - 1];
      if (vStart == null || isNaN(vStart) || vStart <= 10) {
        k++;
        continue;
      }

      // Check if there is a sharp dip ahead
      let minVal = vStart;
      let minIdx = -1;
      const maxLook = Math.min(n - 1, k + MAX_LOOKAHEAD);

      for (let j = k; j <= maxLook; j++) {
        const val = bars[j];
        if (val != null && !isNaN(val) && val > 10) {
          if (val < minVal) {
            minVal = val;
            minIdx = j;
          }
        }
      }

      const dip = vStart - minVal;
      if (minIdx !== -1 && dip >= MIN_DIP_PCT) {
        // Look for rebound after minIdx
        let reboundIdx = -1;
        const recoveryTarget = vStart - Math.max(1.5, dip * 0.25); // recovered at least 75% of the dip

        for (let j = minIdx + 1; j <= Math.min(n - 1, minIdx + MAX_LOOKAHEAD); j++) {
          const val = bars[j];
          if (val != null && !isNaN(val) && val >= recoveryTarget) {
            reboundIdx = j;
            break;
          }
        }

        if (reboundIdx !== -1) {
          // Rebounded! This was a momentary appliance voltage-sag dip.
          // Linearly interpolate between (k - 1) and reboundIdx
          const span = reboundIdx - (k - 1);
          const vEnd = bars[reboundIdx];
          for (let m = k; m < reboundIdx; m++) {
            const frac = (m - (k - 1)) / span;
            bars[m] = vStart + frac * (vEnd - vStart);
          }
          k = reboundIdx;
          continue;
        }
      }
      k++;
    }
  }

  return bars;
}
window.smoothBatterySocBars = smoothBatterySocBars;

// ─── Battery: Charge/Discharge Sessions Overlay State ────────────────────────
if (typeof window.graphBatteryShowSessions === 'undefined') {
  window.graphBatteryShowSessions = true;
}
try {
  if (localStorage.getItem('graphBatteryShowSessions') !== null) {
    window.graphBatteryShowSessions = localStorage.getItem('graphBatteryShowSessions') === 'true';
  }
} catch (e) {}

/**
 * Windowed Slope Accumulator: Detects all sustained charge & discharge sessions >= 10m
 */
function detectBatterySessions(socBars, resSec, lastIdx, minDurationMin, minDeltaPct) {
  if (!resSec) resSec = 120;
  if (!minDurationMin) minDurationMin = 10;
  if (!minDeltaPct) minDeltaPct = 2.0;
  if (!socBars || socBars.length < 5) return [];
  const maxLen = Math.min(socBars.length, lastIdx || socBars.length);

  // 1. Clean dropouts (fill 0% glitches with last valid reading)
  const soc = [];
  let lastGood = 50;
  for (let k = 0; k < maxLen; k++) {
    const v = socBars[k];
    if (v != null && !isNaN(v) && v > 15) { lastGood = v; break; }
  }
  for (let k = 0; k < maxLen; k++) {
    const v = socBars[k];
    if (v == null || isNaN(v) || v <= 10) soc.push(lastGood);
    else { lastGood = v; soc.push(v); }
  }

  // 2. Light 3-point smoothing
  const s = [];
  for (let k = 0; k < soc.length; k++) {
    const p0 = soc[Math.max(0, k - 1)];
    const p1 = soc[k];
    const p2 = soc[Math.min(soc.length - 1, k + 1)];
    s.push((p0 + p1 + p2) / 3);
  }

  const sessions = [];
  const plateauLimit = Math.max(4, Math.round((14 * 60) / resSec)); // ~7 points (14m)
  let i = 0;

  while (i < s.length - 2) {
    // Look ahead 4 points (~8m) to detect sustained trend onset
    const lookAhead = Math.min(s.length - 1, i + 4);
    const diff = s[lookAhead] - s[i];
    let dir = 0;

    if (diff >= 0.5) dir = 1;        // Charging
    else if (diff <= -0.5) dir = -1;  // Discharging

    if (dir === 0) {
      i++;
      continue;
    }

    const startIdx = i;
    let endIdx = i;

    if (dir === 1) { // CHARGE TRACKER
      let peakIdx = i;
      let peakVal = s[i];
      let flatCount = 0;

      for (let j = i + 1; j < s.length; j++) {
        if (s[j] > peakVal) {
          peakVal = s[j];
          peakIdx = j;
          flatCount = 0;
        } else if (peakVal - s[j] > 1.2) {
          break; // Reversal
        } else {
          flatCount++;
          if (flatCount > plateauLimit) break; // Plateau reached
        }
      }
      endIdx = peakIdx;
    } else { // DISCHARGE TRACKER
      let troughIdx = i;
      let troughVal = s[i];
      let flatCount = 0;

      for (let j = i + 1; j < s.length; j++) {
        if (s[j] < troughVal) {
          troughVal = s[j];
          troughIdx = j;
          flatCount = 0;
        } else if (s[j] - troughVal > 1.2) {
          break; // Reversal
        } else {
          flatCount++;
          if (flatCount > plateauLimit) break; // Plateau reached
        }
      }
      endIdx = troughIdx;
    }

    const durMin = Math.round(((endIdx - startIdx) * resSec) / 60);
    const delta = soc[endIdx] - soc[startIdx];

    if (durMin >= minDurationMin && Math.abs(delta) >= minDeltaPct) {
      sessions.push({
        type: dir === 1 ? 'charge' : 'discharge',
        startIdx: startIdx,
        endIdx: endIdx,
        startVal: soc[startIdx],
        endVal: soc[endIdx],
        delta: delta,
        durMin: durMin,
        pauseMin: 0,
        ranges: [{ startIdx: startIdx, endIdx: endIdx }]
      });
      i = Math.max(i + 1, endIdx);
    } else {
      i++;
    }
  }

  // Merge discharge sessions across standby pauses (up to 4 hours of no battery use)
  const mergedSessions = [];
  let k = 0;
  while (k < sessions.length) {
    let cur = Object.assign({}, sessions[k]);
    if (!cur.ranges) cur.ranges = [{ startIdx: cur.startIdx, endIdx: cur.endIdx }];
    if (!cur.pauseMin) cur.pauseMin = 0;

    if (cur.type === 'discharge') {
      while (k + 1 < sessions.length) {
        const next = sessions[k + 1];
        if (next.type !== 'discharge') break;

        const gapPoints = next.startIdx - cur.endIdx;
        const gapMin = Math.round((gapPoints * resSec) / 60);

        // Gap must be a reasonable standby pause (<= 4h / 240 mins)
        if (gapMin < 0 || gapMin > 240) break;

        // Ensure battery did not actually recharge during the standby gap
        // (allow up to 4.5% for open-circuit voltage relaxation / BMS float bounce)
        let maxGapSoc = -Infinity;
        for (let idx = cur.endIdx; idx <= next.startIdx; idx++) {
          if (soc[idx] > maxGapSoc) maxGapSoc = soc[idx];
        }

        const netRecharge = next.startVal - cur.endVal;
        const peakBounce = maxGapSoc - Math.max(cur.endVal, next.startVal);

        if (netRecharge > 3.5 || peakBounce > 4.5) break;

        // Merge next discharge phase into current session
        cur.endIdx = next.endIdx;
        cur.endVal = next.endVal;
        cur.delta = cur.endVal - cur.startVal;
        cur.durMin += next.durMin; // active discharge duration
        cur.pauseMin += gapMin;
        const nextRanges = next.ranges || [{ startIdx: next.startIdx, endIdx: next.endIdx }];
        cur.ranges = cur.ranges.concat(nextRanges);

        k++;
      }
    }
    mergedSessions.push(cur);
    k++;
  }

  console.log('🔋 Battery sessions detected:', mergedSessions.length, mergedSessions);
  return mergedSessions;
}
window.detectBatterySessions = detectBatterySessions;


// ─── Battery 2 16-Cell Diagnostics State ────────────────────────────────────
if (typeof window.graphBat2CellMode === 'undefined') {
  window.graphBat2CellMode = localStorage.getItem('graphBat2CellMode') || 'band';
}
if (typeof window.graphBat2SoloCell === 'undefined') {
  window.graphBat2SoloCell = null;
}
if (typeof window.graphBat2ShowSpreadOverlay === 'undefined') {
  window.graphBat2ShowSpreadOverlay = localStorage.getItem('graphBat2ShowSpreadOverlay') !== 'false';
}
