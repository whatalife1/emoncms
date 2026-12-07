// js/19d4-graphs-render-hover.js
// ─── Tooltip / hover logic for graphs ───────────────────────────────────────

function _handleGraphHover(e, pin) {
  if (!graphDataCache) return;
  const canvas = document.getElementById('graph-canvas');
  if (!canvas) return;
  const { bars1, bars2, labels, timeLabels, fullLabels, color1, color2, unit, isCombined, lastIdx, multiData, minV, maxV, range,
    barsTemp, tempMinV, tempMaxV, tempRange, tempUnit, tempColor, overlayLabel, isDualY, nav,
    smartHaier, smartFridge2 } = graphDataCache;
  const rect = canvas.getBoundingClientRect();
  const clientX = e.clientX || (e.touches?.[0]?.clientX ?? 0);
  const clientY = e.clientY || (e.touches?.[0]?.clientY ?? 0);
  const x = clientX - rect.left;
  const PL = 38, PR = (barsTemp && barsTemp.length > 0) ? 30 : 10, cW = rect.width - PL - PR, n = bars1.length || (multiData?.[0]?.data?.length ?? 0);
  if (n === 0 || cW <= 0) return;
  const zoom = graphZoomLevel, panX = graphPanOffset, centerX = PL + cW / 2;
  const idx = Math.round(((x - panX - centerX) / zoom + centerX - PL) / (cW / n));
  if (idx < 0 || idx >= n || idx >= lastIdx) { if (!pin) hideTooltip(); return; }
  const isMonthOrYear = graphTab === 'month' || graphTab === 'year';
  const isAvgFeed = unit === '°C' || unit === '%' || unit === 'V' || unit === 'AQI';
  const isKwhView = isMonthOrYear && !isAvgFeed;
  let timeLabel = '';
  if (isMonthOrYear) {
    timeLabel = (labels && labels[idx]) ? labels[idx] : `Day ${idx + 1}`;
  } else {
    const startMs = nav.startMs || 0;
    const ts = startMs + (idx * nav.resSeconds * 1000);
    const pktDate = getKarachiDate(ts);
    const h = pktDate.hour;
    const m = Math.floor((ts / 60000)) % 60;
    const ampm = h >= 12 ? 'pm' : 'am';
    const hh = h % 12 || 12;
    const mm = String(m).padStart(2, '0');
    timeLabel = `${hh}:${mm}${ampm}`;
  }
  let tooltip = document.getElementById('graph-tooltip');
  if (!tooltip) { tooltip = document.createElement('div'); tooltip.id = 'graph-tooltip'; document.body.appendChild(tooltip); }
  const closeBtn = pin ? `<span class="close-btn" onclick="hideTooltip();">✕</span>` : '';

  // ─── Battery Cycles Tooltip ───
  if (graphFeedKey === 'batcycles') {
    const packKwh = (typeof solarCfg !== 'undefined' && solarCfg?.batteryKwh > 0) ? solarCfg.batteryKwh : 5.12;
    const cycVal = bars1[idx] || 0;
    const kwhVal = cycVal * packKwh;
    const dodPct = Math.min(100, Math.round(cycVal * 100));
    const cumCyc = (barsTemp && barsTemp[idx] != null && barsTemp.length > 0) ? barsTemp[idx] : null;

    let cycTitle = isMonthOrYear ? (graphTab === 'year' ? 'Monthly Cycles' : 'Daily Cycles') : 'Cycles Discharged';
    let energyStr = kwhVal >= 1 ? `${kwhVal.toFixed(2)} kWh` : `${Math.round(kwhVal * 1000)} Wh`;

    let htmlStr = `
      <div style="font-weight:800;font-size:12px;color:var(--text-main);margin-bottom:4px;border-bottom:1px solid var(--border);padding-bottom:3px;display:flex;justify-content:space-between;align-items:center;">
        <span>🕒 ${timeLabel} · 🔄 Battery Cycles</span> ${closeBtn}
      </div>
      <div style="color:#10b981; font-weight:800; font-size:13px; margin:3px 0;">
        <b>${cycTitle}:</b> ${cycVal.toFixed(3)} cycles
      </div>
      <div style="color:var(--accent-kwh); font-size:11px; margin:2px 0;">
        ⚡ <b>Discharged Energy:</b> ${energyStr} (${dodPct}% DoD)
      </div>
    `;

    if (cumCyc != null && isMonthOrYear) {
      htmlStr += `
        <div style="color:#38bdf8; font-size:11px; margin-top:3px; border-top:1px dashed var(--border); padding-top:3px;">
          📈 <b>Period Cumulative:</b> ${cumCyc.toFixed(2)} cycles (${(cumCyc * packKwh).toFixed(1)} kWh)
        </div>
      `;
    }

    tooltip.innerHTML = htmlStr;
    tooltip.style.display = 'block';
    tooltip.classList.toggle('pinned', pin);
    let left = clientX + 15; let top = clientY - 15;
    const tRect = tooltip.getBoundingClientRect();
    if (left + tRect.width > window.innerWidth - 10) left = clientX - tRect.width - 15;
    if (top + tRect.height > window.innerHeight - 10) top = window.innerHeight - tRect.height - 10;
    tooltip.style.left = Math.max(10, left) + 'px';
    tooltip.style.top  = Math.max(10, top) + 'px';
    return;
  }


  
  // ─── Battery 2: 16-Cell Matrix Tooltip ───
  if (graphDataCache.bat2AllCells && (graphFeedKey === 'bat2cells' || graphFeedKey === 'bat2cellspread')) {
    const b2 = graphDataCache.bat2AllCells;
    const cellBars = b2.cellBars || [];
    const cellVals = [];
    for (let c = 0; c < 16; c++) {
      const v = cellBars[c] ? cellBars[c][idx] : null;
      cellVals.push({ idx: c + 1, v });
    }
    const valids = cellVals.filter(x => x.v != null && x.v > 2.0);
    let minIdx = -1, maxIdx = -1, spreadMv = 0, avgV = 0;
    if (valids.length >= 2) {
      const vs = valids.map(x => x.v);
      const cMin = Math.min(...vs);
      const cMax = Math.max(...vs);
      spreadMv = Math.round((cMax - cMin) * 1000);
      avgV = vs.reduce((a,b)=>a+b,0) / vs.length;
      minIdx = valids.find(x => x.v === cMin)?.idx;
      maxIdx = valids.find(x => x.v === cMax)?.idx;
    }

    const spreadColor = spreadMv > 30 ? '#ef4444' : (spreadMv > 15 ? '#f59e0b' : '#4ade80');
    let cellsGrid = '<div style="display:grid; grid-template-columns:repeat(8, 1fr); gap:3px; margin-top:6px; box-sizing:border-box;">';
    cellVals.forEach(cell => {
      const isMin = cell.idx === minIdx;
      const isMax = cell.idx === maxIdx;
      let bg = 'rgba(255,255,255,0.04)';
      let border = 'rgba(255,255,255,0.1)';
      let textClr = 'var(--text-main)';
      if (isMin) { bg = 'rgba(239,68,68,0.2)'; border = '#ef4444'; textClr = '#fca5a5'; }
      else if (isMax) { bg = 'rgba(34,197,94,0.2)'; border = '#22c55e'; textClr = '#86efac'; }
      const valStr = cell.v != null ? cell.v.toFixed(3) : '--';

      cellsGrid += `
        <div style="background:${bg}; border:1px solid ${border}; border-radius:5px; padding:3px 1px; text-align:center; font-family:monospace; line-height:1.15;">
          <div style="font-size:9px; color:${isMin?'#f87171':(isMax?'#4ade80':'var(--text-muted)')}; font-weight:700;">C${cell.idx}</div>
          <div style="font-size:10.5px; font-weight:800; color:${textClr};">${valStr}</div>
        </div>`;
    });
    cellsGrid += '</div>';

    tooltip.innerHTML = `
      <div style="font-weight:800; font-size:12px; color:var(--text-main); border-bottom:1px solid var(--border); padding-bottom:3px; display:flex; justify-content:space-between; align-items:center;">
        <span>🕒 ${timeLabel} · 🔋 16-Cell Matrix</span> ${closeBtn}
      </div>
      <div style="font-size:10.5px; margin-top:4px; display:flex; justify-content:space-between; align-items:center;">
        <span>Spread: <b style="color:${spreadColor}; font-size:12px;">Δ${spreadMv} mV</b></span>
        <span>Avg: <b>${avgV.toFixed(3)}V</b></span>
        <span style="font-size:9.5px; color:var(--text-muted);"><b style="color:#f87171">C${minIdx}</b> min &bull; <b style="color:#4ade80">C${maxIdx}</b> max</span>
      </div>
      ${cellsGrid}
    `;

    tooltip.style.display = 'block';
    tooltip.classList.toggle('pinned', pin);
    let left = clientX + 15; let top = clientY - 15;
    const tRect = tooltip.getBoundingClientRect();
    if (left + tRect.width > window.innerWidth - 10) left = clientX - tRect.width - 15;
    if (top + tRect.height > window.innerHeight - 10) top = window.innerHeight - tRect.height - 10;
    tooltip.style.left = Math.max(10, left) + 'px';
    tooltip.style.top  = Math.max(10, top) + 'px';
    return;
  }

  // ─── Moment Flow Inspector tooltip ───
  if (graphDataCache.isMomentFlow && multiData) {
    const timestampSec = Math.floor((nav.startMs + (idx * nav.resSeconds * 1000)) / 1000);
    const sourceData = graphDataCache.allMultiData || multiData;
    replayFlowDiagramAtMoment(sourceData, idx, timestampSec);

    const factor = (nav.resSeconds || 120) / 3600000;
    const startMs = nav.startMs || 0;
    const getCumStats = (dataArr, key = '') => {
      if (!dataArr) return { totalKwh: 0, dayKwh: 0, nightKwh: 0, dayAvgW: 0, nightAvgW: 0 };
      let totalSum = 0, daySum = 0, nightSum = 0, dayCount = 0, nightCount = 0;
      const maxI = Math.min(idx, dataArr.length - 1);
      const isPc = key === 'pc';
      const dayStart = isPc ? 6 : 7;
      const dayEnd = 16;
      for (let k = 0; k <= maxI; k++) {
        const val = dataArr[k];
        if (val != null && val > 0) {
          totalSum += val;
          const ts = startMs + (k * nav.resSeconds * 1000);
          const p = getKarachiDate(ts);
          const h = p.hour;
          if (h >= dayStart && h < dayEnd) { daySum += val; dayCount++; }
          else { nightSum += val; nightCount++; }
        }
      }
      return {
        totalKwh: totalSum * factor, dayKwh: daySum * factor, nightKwh: nightSum * factor,
        dayAvgW: dayCount > 0 ? Math.round(daySum / dayCount) : 0,
        nightAvgW: nightCount > 0 ? Math.round(nightSum / nightCount) : 0
      };
    };

    const solarItem = sourceData.find(m => m.key === 'solar');
    const gridItem  = sourceData.find(m => m.key === 'grid');
    const solarW     = Math.round(solarItem?.data[idx] || 0);
    const solarStats = getCumStats(solarItem?.data, 'solar');

    // gridItem.data is already adjusted (disabled appliances subtracted at night)
    const gridW      = Math.round(gridItem?.data[idx] || 0);
    const gridStats  = getCumStats(gridItem?.data, 'grid');

    const loads = sourceData.filter(m => m.key !== 'solar' && m.key !== 'grid' && m.key !== 'others').map(m => {
      const watts = Math.max(0, Math.round(m.data[idx] || 0));
      const stats = getCumStats(m.data, m.key);
      return { key: m.key, label: m.label, color: m.color, watts, stats };
    });

    const othersItem = sourceData.find(m => m.key === 'others');
    const othersW = Math.round(othersItem?.data?.[idx] || 0);
    const othersStats = getCumStats(othersItem?.data, 'others');
    loads.push({ key: 'others', label: 'Others (Fans, Lights...)', color: '#f59e0b', watts: othersW, stats: othersStats });

    // Filter cards and appliances by toggle state
    const disabled = window.momentFlowDisabled || new Set();
    const isSolarVisible = !disabled.has('solar');
    const isGridVisible  = !disabled.has('grid');
    const visibleLoads   = loads.filter(l => !disabled.has(l.key));

    // Calculate Load accurately based on active visible loads and adjusted grid
    const visibleTrackedWatts = visibleLoads.filter(l => l.key !== 'others').reduce((sum, l) => sum + l.watts, 0);
    const totLoad      = Math.max(visibleTrackedWatts, solarW + gridW);
    const totLoadKwh   = visibleLoads.reduce((sum, l) => sum + l.stats.totalKwh, 0);
    const totDayKwh    = visibleLoads.reduce((sum, l) => sum + l.stats.dayKwh, 0);
    const totNightKwh  = visibleLoads.reduce((sum, l) => sum + l.stats.nightKwh, 0);
    const totDayAvgW   = Math.round(visibleLoads.reduce((sum, l) => sum + l.stats.dayAvgW, 0));
    const totNightAvgW = Math.round(visibleLoads.reduce((sum, l) => sum + l.stats.nightAvgW, 0));

    const isMobileScreen = window.innerWidth <= 600;
    let htmlStr = `
      <div style="font-weight:800; font-size:${isMobileScreen ? '13px' : '14px'}; color:var(--text-main); border-bottom:1px solid var(--border); padding-bottom:4px; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
        <span>🕒 ${timeLabel}</span> ${closeBtn}
      </div>`;

    if (isMobileScreen) {
      const cards = [];
      if (isGridVisible) {
        cards.push(`<div><div style="color:#ef4444; font-weight:800;">⚡ Grid</div><div style="font-weight:800; color:var(--text-main); font-size:12px;">${gridW} W</div><div style="font-size:9.5px; color:var(--text-muted);">${gridStats.totalKwh.toFixed(2)} kWh</div></div>`);
      }
      if (isSolarVisible) {
        cards.push(`<div><div style="color:#facc15; font-weight:800;">☀ Solar</div><div style="font-weight:800; color:var(--text-main); font-size:12px;">${solarW} W</div><div style="font-size:9.5px; color:var(--text-muted);">${solarStats.totalKwh.toFixed(2)} kWh</div></div>`);
      }
      cards.push(`<div><div style="color:#38bdf8; font-weight:800;">💡 Load</div><div style="font-weight:800; color:var(--text-main); font-size:12px;">${totLoad} W</div><div style="font-size:9.5px; color:var(--text-muted);">${totLoadKwh.toFixed(2)} kWh</div></div>`);

      htmlStr += `
      <div style="display:grid; grid-template-columns:repeat(${cards.length}, 1fr); gap:4px; margin-bottom:6px; font-size:11px; background:var(--bg-card); padding:6px 8px; border-radius:8px; border:1px solid var(--border); text-align:center;">
        ${cards.join('')}
      </div>
      <div style="font-size:9.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:4px; border-bottom:1px dashed var(--border); padding-bottom:2px;">Appliance Breakdown at ${timeLabel}${visibleLoads.length < loads.length ? ` (${visibleLoads.length}/${loads.length} shown)` : ''}:</div>`;
    } else {
      htmlStr += `<div style="display:flex; flex-direction:column; gap:5px; margin-bottom:8px; font-size:12px; background:var(--bg-card); padding:8px 10px; border-radius:8px; border:1px solid var(--border);">`;
      if (isGridVisible) {
        htmlStr += `<div><div style="display:flex; justify-content:space-between; align-items:center;"><span style="color:#ef4444; font-weight:800;">⚡ Grid: ${gridW} W</span><span style="color:#ef4444; font-weight:700;">Tot: ${gridStats.totalKwh.toFixed(2)} kWh</span></div>
        <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-muted); margin-top:2px;"><span>☀️ Day: ${gridStats.dayKwh.toFixed(2)} kWh (${gridStats.dayAvgW} W)</span><span>🌙 Night: ${gridStats.nightKwh.toFixed(2)} kWh (${gridStats.nightAvgW} W)</span></div></div>`;
      }
      if (isSolarVisible) {
        const border = isGridVisible ? 'border-top:1px dashed var(--border); padding-top:4px;' : '';
        htmlStr += `<div style="${border}"><div style="display:flex; justify-content:space-between; align-items:center;"><span style="color:#facc15; font-weight:800;">☀ Solar: ${solarW} W</span><span style="color:#facc15; font-weight:700;">Tot: ${solarStats.totalKwh.toFixed(2)} kWh</span></div>
        <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-muted); margin-top:2px;"><span>☀️ Day: ${solarStats.dayKwh.toFixed(2)} kWh (${solarStats.dayAvgW} W)</span><span></span></div></div>`;
      }
      const borderLoad = (isGridVisible || isSolarVisible) ? 'border-top:1px dashed var(--border); padding-top:4px;' : '';
      htmlStr += `<div style="${borderLoad}"><div style="display:flex; justify-content:space-between; align-items:center;"><span style="color:#38bdf8; font-weight:800;">💡 Load: ${totLoad} W</span><span style="color:#38bdf8; font-weight:700;">Tot: ${totLoadKwh.toFixed(2)} kWh</span></div>
      <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-muted); margin-top:2px;"><span>☀️ Day: ${totDayKwh.toFixed(2)} kWh (${totDayAvgW} W)</span><span>🌙 Night: ${totNightKwh.toFixed(2)} kWh (${totNightAvgW} W)</span></div></div></div>`;

      htmlStr += `<div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:6px; border-bottom:1px dashed var(--border); padding-bottom:3px;">Appliance Current & Total at ${timeLabel}${visibleLoads.length < loads.length ? ` (${visibleLoads.length}/${loads.length} shown)` : ''}:</div>`;
    }

    visibleLoads.forEach(l => {
      const isActive = l.watts > 5;
      const opacity = isActive ? '1' : '0.5';
      const fontWt  = isActive ? '800' : '600';
      if (isMobileScreen && !isActive) {
        htmlStr += `<div style="display:flex; justify-content:space-between; align-items:center; font-size:10px; margin:2px 0; opacity:${opacity};"><div style="display:flex; align-items:center; gap:4px;"><span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:${l.color};"></span><span style="color:${l.color}; font-weight:700;">${l.label}</span></div><div style="font-family:monospace;"><span style="color:var(--text-muted);">0 W</span><span style="font-size:9px; color:var(--accent-kwh); margin-left:3px;">(${l.stats.totalKwh.toFixed(2)} kWh)</span></div></div>`;
      } else {
        htmlStr += `<div style="display:flex; justify-content:space-between; align-items:flex-start; font-size:${isMobileScreen ? '10.5px' : '12px'}; margin:${isMobileScreen ? '2px 0' : '4px 0'}; padding:1px 0; opacity:${opacity}; border-bottom:1px solid rgba(255,255,255,0.03);"><div style="display:flex; align-items:center; gap:4px; white-space:nowrap; flex-shrink:0;"><span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:${l.color};"></span><span style="color:${l.color}; font-weight:700;">${l.label}</span></div><div style="text-align:right; font-family:monospace; white-space:nowrap; margin-left:8px;"><span style="font-weight:${fontWt}; color:var(--text-main);">${l.watts} W</span><span style="font-size:${isMobileScreen ? '9.5px' : '11px'}; color:var(--accent-kwh); margin-left:3px;">(${l.stats.totalKwh.toFixed(2)} kWh)</span><div style="font-size:${isMobileScreen ? '9px' : '10.5px'}; color:var(--text-muted); font-weight:normal; margin-top:1px;">☀️ ${l.stats.dayKwh.toFixed(2)} kWh (${l.stats.dayAvgW}W) &bull; 🌙 ${l.stats.nightKwh.toFixed(2)} kWh (${l.stats.nightAvgW}W)</div></div></div>`;
      }
    });

    tooltip.innerHTML = htmlStr;
    tooltip.style.display = 'block';
    tooltip.classList.toggle('pinned', pin);
    let left = clientX + 15; let top = clientY - 15;
    const tRect = tooltip.getBoundingClientRect();
    if (left + tRect.width > window.innerWidth - 10) left = clientX - tRect.width - 15;
    if (top + tRect.height > window.innerHeight - 10) top = window.innerHeight - tRect.height - 10;
    tooltip.style.left = Math.max(10, left) + 'px';
    tooltip.style.top  = Math.max(10, top) + 'px';
    return;
  }

  // ─── Standard graph tooltip ───
  let html = `<div style="font-weight:700;font-size:12px;color:var(--text-main);margin-bottom:4px;border-bottom:1px solid var(--border);padding-bottom:4px;">${timeLabel} ${closeBtn}</div>`;
  const mouseY = clientY - rect.top;
  const PT = 12, cH = rect.height - 12 - 34;
  if (multiData && multiData.length > 0) {
    let minDist = 999; let closestLineIdx = 0;
    for (let i = 0; i < multiData.length; i++) {
      const val = multiData[i].data[idx];
      if (val === null || val === undefined) continue;
      const py = PT + cH - ((val - minV) / range) * cH;
      const dist = Math.abs(mouseY - py);
      if (dist < minDist) { minDist = dist; closestLineIdx = i + 1; }
    }
    multiData.forEach((line, i) => {
      const val = (line.data[idx] ?? 0);
      let valStr;
      if (line.unit === '°C') {
        valStr = val.toFixed(1) + ' °C';
      } else if (line.unit === '%') {
        valStr = Math.round(val) + ' %';
      } else if (line.unit === 'AQI') {
        const av = Math.round(val);
        const cat = av <= 50 ? 'Good' : av <= 100 ? 'Moderate' : av <= 150 ? 'Sensitive' : av <= 200 ? 'Unhealthy' : av <= 300 ? 'Very Unhealthy' : 'Hazardous';
        valStr = `${av} AQI (${cat})`;
      } else {
        const isLineTemp = unit === '°C';
        valStr = isKwhView ? val.toFixed(2) + ' kWh' : (isLineTemp ? val.toFixed(1) + ' °C' : Math.round(val) + ' W');
      }
      const isFocused = (closestLineIdx === i + 1);
      const focusStyle = isFocused ? 'font-weight:900;font-size:13px;filter:brightness(1.2);' : 'opacity:0.6;';
      html += `<div style="color:${line.color};margin:2px 0;${focusStyle}">${isFocused ? '*' : '&nbsp;'} <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${line.color};margin-right:5px;vertical-align:middle;"></span><b>${line.label}:</b> ${valStr}</div>`;
    });
  } else {
    const isTempCombined = graphFeedKey === 'temp' || graphFeedKey === 'temp2' || graphFeedKey === 'temp1a';
    const isTooltipTemp = unit === '°C' || isTempCombined;
    const val1Raw = bars1[idx] || 0;
    let val1;
    if (graphFeedKey === 'aqi') {
      const av = Math.round(val1Raw);
      const cat = av <= 50 ? 'Good' : av <= 100 ? 'Moderate' : av <= 150 ? 'Sensitive' : av <= 200 ? 'Unhealthy' : av <= 300 ? 'Very Unhealthy' : 'Hazardous';
      val1 = `${av} AQI (${cat})`;
    } else {
      val1 = isKwhView ? val1Raw.toFixed(2) + ' kWh' : (isTooltipTemp ? val1Raw.toFixed(1) + ' °C' : Math.round(val1Raw) + ' ' + unit);
    }
    let val2Str = '';
    if (isCombined) {
      const val2Raw = bars2[idx] || 0;
      val2Str = isKwhView ? val2Raw.toFixed(2) + ' kWh' : Math.round(val2Raw) + ' ' + unit;
    } else if (isTempCombined) {
      const val2Raw = bars2[idx] || 0;
      val2Str = Math.round(val2Raw) + ' %';
    }
    const l1 = isTempCombined ? 'Temp' : (isCombined ? 'Solar' : 'Value');
    const l2 = isTempCombined ? 'Hum' : (isCombined ? 'Grid' : '');
    html += `<div style="color:${color1};">● <b>${l1}:</b> ${val1}</div>`;
    if (val2Str) {
      const c2 = isTempCombined ? '#6366f1' : color2;
      html += `<div style="color:${c2};">● <b>${l2}:</b> ${val2Str}</div>`;
    }
  }

  // Dual Y overlays (Secondary lines)
  const formatOverlayVal = (val, label) => {
    if (!label) label = '';
    if (label.includes('(W)')) return Math.round(val) + ' W';
    if (label.includes('%')) return Math.round(val) + ' %';
    if (label.includes('Cumul') || label.includes('kWh')) return val.toFixed(2) + ' kWh';
    if (tempUnit === 'AQI') {
      const av = Math.round(val);
      const cat = av <= 50 ? 'Good' : av <= 100 ? 'Moderate' : av <= 150 ? 'Sensitive' : av <= 200 ? 'Unhealthy' : av <= 300 ? 'Very Unhealthy' : 'Hazardous';
      return `${av} AQI (${cat})`;
    }
    if (tempUnit === '°C') return val.toFixed(1) + ' °C';
    if (tempUnit === 'V' || label.includes('(V)') || label.includes('Voltage')) return val.toFixed(1) + ' V';
    return isKwhView ? val.toFixed(2) + ' kWh' : Math.round(val) + ' W';
  };

  if (isDualY && barsTemp && idx < barsTemp.length) {
    const tVal = barsTemp[idx] ?? 0;
    const tValStr = formatOverlayVal(tVal, overlayLabel);
    html += `<div style="color:${tempColor};margin-top:4px;border-top:1px dashed var(--border);padding-top:4px;"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${tempColor};margin-right:5px;"></span><b>${overlayLabel || 'Overlay'}:</b> ${tValStr}</div>`;
  }
  if (graphDataCache.barsTemp2 && idx < graphDataCache.barsTemp2.length) {
    const tVal2 = graphDataCache.barsTemp2[idx] ?? 0;
    const tVal2Str = formatOverlayVal(tVal2, graphDataCache.overlayLabel2);
    html += `<div style="color:${graphDataCache.tempColor2};margin-top:2px;"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${graphDataCache.tempColor2};margin-right:5px;"></span><b>${graphDataCache.overlayLabel2}:</b> ${tVal2Str}</div>`;
  }
  if (graphDataCache.barsTemp3 && idx < graphDataCache.barsTemp3.length) {
    const tVal3 = graphDataCache.barsTemp3[idx] ?? 0;
    const tVal3Str = formatOverlayVal(tVal3, graphDataCache.overlayLabel3);
    html += `<div style="color:${graphDataCache.tempColor3};margin-top:2px;"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${graphDataCache.tempColor3};margin-right:5px;"></span><b>${graphDataCache.overlayLabel3}:</b> ${tVal3Str}</div>`;
  }

  if (smartHaier) {
    const pwrVal = smartHaier.power ? smartHaier.power[idx] : null;
    const tgtVal = smartHaier.target ? smartHaier.target[idx] : null;
    const curVal = smartHaier.current ? smartHaier.current[idx] : null;
    const modVal = smartHaier.mode ? smartHaier.mode[idx] : null;
    const fanVal = smartHaier.fan ? smartHaier.fan[idx] : null;

    const setStr = tgtVal != null ? `${Math.round(tgtVal)}°C` : '--';
    const nowStr = curVal != null ? `${Math.round(curVal)}°C` : '--';
    const isPwrOn = (pwrVal == 1);
    const pwrStr = isPwrOn ? 'ON' : 'OFF';
    const pwrClr = isPwrOn ? '#4ade80' : '#a1a1aa';
    const modeStr = modVal != null ? `${Math.round(modVal)}` : '--';
    const fanStr = fanVal != null ? `${Math.round(fanVal)}` : '--';

    html += `
      <div style="margin-top:6px; padding-top:6px; border-top:1px dashed var(--border); font-size:11.5px; line-height:1.45;">
        <div style="color:#a5f3fc; font-weight:700;">❄ Set ${setStr} → ${nowStr}</div>
        <div style="color:#a1a1aa; font-weight:600; margin-top:2px;"><span style="color:${pwrClr}; font-weight:800;">${pwrStr}</span> · Mode ${modeStr} · Fan ${fanStr}</div>
      </div>
    `;
  }

  if (smartFridge2) {
    const frVal = smartFridge2.fridge ? smartFridge2.fridge[idx] : null;
    const fzVal = smartFridge2.freezer ? smartFridge2.freezer[idx] : null;
    const envVal = smartFridge2.env ? smartFridge2.env[idx] : null;
    const tgtVal = smartFridge2.target ? smartFridge2.target[idx] : null;
    const ecoVal = smartFridge2.eco ? smartFridge2.eco[idx] : null;

    const frStr = frVal != null ? `${Math.round(frVal)}°C` : '--';
    const fzStr = fzVal != null ? `${Math.round(fzVal)}°C` : '--';
    const envStr = envVal != null ? `${Math.round(envVal)}°C` : '--';
    const tgtStr = tgtVal != null ? `L${Math.round(tgtVal)}` : '--';
    const isEcoOn = (ecoVal == 1);
    const ecoStr = isEcoOn ? '💚 Eco Mode ON' : '⚙ Eco Mode OFF';
    const ecoClr = isEcoOn ? '#4ade80' : '#a1a1aa';

    html += `
      <div style="margin-top:6px; padding-top:6px; border-top:1px dashed var(--border); font-size:11.5px; line-height:1.45;">
        <div style="color:#38bdf8; font-weight:700;">🧊 ${frStr} / ❄ ${fzStr}</div>
        <div style="color:#a1a1aa; font-weight:600; margin-top:2px;">🌡 Env ${envStr} · Target ${tgtStr}</div>
        <div style="color:${ecoClr}; font-weight:700; margin-top:2px;">${ecoStr}</div>
      </div>
    `;
  }

  tooltip.innerHTML = html;
  tooltip.style.display = 'block';
  tooltip.classList.toggle('pinned', pin);
  let left = clientX + 15; let top = clientY - 15;
  const tRect = tooltip.getBoundingClientRect();
  if (left + tRect.width > window.innerWidth - 10) left = clientX - tRect.width - 15;
  if (top + tRect.height > window.innerHeight - 10) top = window.innerHeight - tRect.height - 10;
  tooltip.style.left = Math.max(10, left) + 'px';
  tooltip.style.top  = Math.max(10, top) + 'px';
}
window._handleGraphHover = _handleGraphHover;
