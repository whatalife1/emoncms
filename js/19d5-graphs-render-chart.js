// js/19d5-graphs-render-chart.js
// ─── Main chart drawing function ────────────────────────────────────────────

function _drawChart(canvas, bars1, bars2, labels, color1, color2, unit, isCombined, nav, lastIdx, multiData,
  minV, maxV, range, barsTemp = [], tempMinV = 0, tempMaxV = 100, tempRange = 100, tempUnit = '°C', tempColor = '#10b981', overlayLabel = '') {
  _attachDirectZoom(canvas);
  if (graphTab === 'day') { _showRefreshPulse(); }
  else { const pulse = document.getElementById('graph-pulse'); if (pulse) pulse.remove(); }
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width  = rect.width  * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);
  const PL = 38, PR = (barsTemp && barsTemp.length > 0) ? 30 : 10, PT = 12, PB = 34;
  const cW = rect.width  - PL - PR;
  const cH = rect.height - PT - PB;
  const maxPan = (cW / 2) * (graphZoomLevel - 1);
  const minPan = -maxPan;
  graphPanOffset = Math.max(minPan, Math.min(maxPan, graphPanOffset));
  const zoom = graphZoomLevel;
  const panX = graphPanOffset;
  const centerX = PL + cW / 2;
  const mapX = (x) => centerX + (x - centerX) * zoom + panX;
  const chartType = graphChartType || 'line';
  const isTemp = (unit === '°C' || graphFeedKey.startsWith('temp'));
  const isKwhView = (graphTab === 'month' || graphTab === 'year');
  ctx.clearRect(0, 0, rect.width, rect.height);
  ctx.fillStyle = '#71717a';
  ctx.font = '9px system-ui';
  ctx.textAlign = 'right';
  const numGridLines = 5;
  for (let i = 0; i <= numGridLines; i++) {
    const val = minV + (i / numGridLines) * range;
    const y   = PT + cH - (i / numGridLines) * cH;
    let lbl = (unit === 'Cycles' || unit === 'cyc') ? (val < 5 ? val.toFixed(2) : val.toFixed(1)) : (graphFeedKey === 'weather' ? Math.round(val).toString() : (isKwhView ? val.toFixed(1) : (isTemp ? val.toFixed(1) + '°' : Math.round(val).toLocaleString())));
    ctx.fillText(lbl, PL - 5, y + 3);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.moveTo(PL, y); ctx.lineTo(PL + cW, y); ctx.stroke();
  }
  if (barsTemp && barsTemp.length > 0) {
    ctx.textAlign = 'left';
    const rightX = PL + cW + 5;
    for (let i = 0; i <= numGridLines; i++) {
      const val = tempMinV + (i / numGridLines) * tempRange;
      const y = PT + cH - (i / numGridLines) * cH;
      const lbl = (tempUnit === 'kWh') ? val.toFixed(1) : Math.round(val).toLocaleString();
      ctx.fillText(lbl, rightX, y + 3);
    }
  }
  ctx.save();
  ctx.beginPath(); ctx.rect(PL, PT, cW, cH); ctx.clip();
  const n = (nav && nav.nBars) ? nav.nBars : (bars1.length || (multiData?.[0]?.data?.length ?? 0));
  if (n > 0) {
        // ── Shaded Min/Max Cell Spread Band ──
    if (graphDataCache && graphDataCache.isCellBand && graphDataCache.minBars && graphDataCache.maxBars) {
      ctx.save();
      ctx.beginPath();
      const minB = graphDataCache.minBars;
      const maxB = graphDataCache.maxBars;
      let first = true;
      for (let i = 0; i < lastIdx; i++) {
        if (maxB[i] == null) continue;
        const px = mapX(PL + (i / n) * cW);
        const py = PT + cH - ((maxB[i] - minV) / range) * cH;
        if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
      }
      for (let i = lastIdx - 1; i >= 0; i--) {
        if (minB[i] == null) continue;
        const px = mapX(PL + (i / n) * cW);
        const py = PT + cH - ((minB[i] - minV) / range) * cH;
        ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fill();
      ctx.restore();
    }
    if (multiData && multiData.length > 0) {
      multiData.forEach(line => {
        _renderPlot(ctx, line.data, n, line.color, chartType, mapX, PL, PT, cW, cH, minV, range, lastIdx, false);
      });
    } else {
      if (isCombined || (graphFeedKey.startsWith('temp') && bars2.length)) {
        const c2 = graphFeedKey.startsWith('temp') ? '#6366f1' : color2;
        _renderPlot(ctx, bars2, n, c2, chartType, mapX, PL, PT, cW, cH, minV, range, lastIdx, true);
      }
      _renderPlot(ctx, bars1, n, color1, chartType, mapX, PL, PT, cW, cH, minV, range, lastIdx, false);
    }
    if (barsTemp && barsTemp.length > 0) {
      _renderPlot(ctx, barsTemp, n, tempColor, 'line', mapX, PL, PT, cW, cH, tempMinV, tempRange, lastIdx, false, true);
    }
    if (graphDataCache.barsTemp2 && graphDataCache.barsTemp2.length > 0) {
      _renderPlot(ctx, graphDataCache.barsTemp2, n, graphDataCache.tempColor2, 'line', mapX, PL, PT, cW, cH, tempMinV, tempRange, lastIdx, false, true);
    }
    if (graphDataCache.barsTemp3 && graphDataCache.barsTemp3.length > 0) {
      _renderPlot(ctx, graphDataCache.barsTemp3, n, graphDataCache.tempColor3, 'line', mapX, PL, PT, cW, cH, tempMinV, tempRange, lastIdx, false, true);
    }
  }
  ctx.restore();

  // ─── Battery Charge / Discharge Callouts (Day View) ───────────────────
  if (graphTab === 'day' && graphFeedKey === 'battery' && window.graphBatteryShowSessions !== false && typeof detectBatterySessions === 'function') {
    const resSec = (nav && nav.resSeconds) ? nav.resSeconds : 120;
    const sessions = detectBatterySessions(bars1, resSec, lastIdx, 10, 2.0);
    const packKwh = (typeof solarCfg !== 'undefined' && solarCfg && solarCfg.batteryKwh > 0) ? solarCfg.batteryKwh : 5.12;
    const isNarrow = cW < 520 || window.innerWidth < 600;

    // Keep track of rendered pill bounding boxes to avoid overlap/collisions
    const renderedPills = [];

    sessions.forEach(seg => {
      const isCharge = seg.type === 'charge';
      const clr = isCharge ? '#4ade80' : '#fb923c';
      const bgClr = isCharge ? 'rgba(6, 78, 59, 0.94)' : 'rgba(124, 45, 18, 0.94)';
      const borderClr = isCharge ? '#10b981' : '#f97316';

      // 1. Accent glow line along slope(s)
      const ranges = (seg.ranges && seg.ranges.length) ? seg.ranges : [{ startIdx: seg.startIdx, endIdx: seg.endIdx }];
      ranges.forEach(rng => {
        ctx.save();
        ctx.beginPath();
        let first = true;
        for (let k = rng.startIdx; k <= rng.endIdx; k++) {
          const val = (bars1[k] <= 10 && k > 0) ? bars1[k - 1] : bars1[k];
          const px = mapX(PL + (k / n) * cW);
          const py = PT + cH - ((val - minV) / range) * cH;
          if (first) { ctx.moveTo(px, py); first = false; }
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = clr;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = clr;
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.restore();
      });

      // 1b. Bridge line below standby pause(s) to mark the whole discharge continuously
      if (ranges.length > 1) {
        for (let r = 0; r < ranges.length - 1; r++) {
          const r1 = ranges[r];
          const r2 = ranges[r + 1];
          const v1 = (bars1[r1.endIdx] <= 10 && r1.endIdx > 0) ? bars1[r1.endIdx - 1] : bars1[r1.endIdx];
          const v2 = (bars1[r2.startIdx] <= 10 && r2.startIdx > 0) ? bars1[r2.startIdx - 1] : bars1[r2.startIdx];
          const x1 = mapX(PL + (r1.endIdx / n) * cW);
          const y1 = PT + cH - ((v1 - minV) / range) * cH;
          const x2 = mapX(PL + (r2.startIdx / n) * cW);
          const y2 = PT + cH - ((v2 - minV) / range) * cH;
          const dropY = 14;

          ctx.save();
          // Vertical drop tick from end of slope 1
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x1, y1 + dropY);
          ctx.strokeStyle = clr;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Dashed glowing bridge line beneath the green segment
          ctx.beginPath();
          for (let k = r1.endIdx; k <= r2.startIdx; k++) {
            const val = (bars1[k] <= 10 && k > 0) ? bars1[k - 1] : bars1[k];
            const px = mapX(PL + (k / n) * cW);
            const py = PT + cH - ((val - minV) / range) * cH + dropY;
            if (k === r1.endIdx) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = clr;
          ctx.lineWidth = 2.5;
          ctx.shadowColor = clr;
          ctx.shadowBlur = 6;
          ctx.stroke();

          // Vertical rise tick to start of slope 2
          ctx.beginPath();
          ctx.setLineDash([]);
          ctx.moveTo(x2, y2 + dropY);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = clr;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();

          // Pause badge below the dashed bridge line
          const pausePts = r2.startIdx - r1.endIdx;
          const pauseMins = Math.round((pausePts * resSec) / 60);
          if (pauseMins >= 10 && (x2 - x1) > 40) {
            const ph = Math.floor(pauseMins / 60);
            const pm = pauseMins % 60;
            const pText = ph > 0 ? (pm > 0 ? `${ph}h ${pm}m pause` : `${ph}h pause`) : `${pm}m pause`;
            const midPX = (x1 + x2) / 2;
            const midPY = (y1 + y2) / 2 + dropY + 11;

            ctx.save();
            ctx.font = 'bold 9.5px system-ui, -apple-system, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const tw = ctx.measureText(`⏸ ${pText}`).width;
            ctx.fillStyle = 'rgba(20, 20, 22, 0.88)';
            ctx.strokeStyle = clr;
            ctx.lineWidth = 1;
            const bw = tw + 10, bh = 15;
            if (typeof ctx.roundRect === 'function') {
              ctx.beginPath();
              ctx.roundRect(midPX - bw / 2, midPY - bh / 2, bw, bh, 3);
              ctx.fill();
              ctx.stroke();
            }
            ctx.fillStyle = clr;
            ctx.fillText(`⏸ ${pText}`, midPX, midPY);
            ctx.restore();
          }
        }

        // 1c. Bottom baseline span bracket marking the full discharge window
        const xStart = mapX(PL + (seg.startIdx / n) * cW);
        const xEnd = mapX(PL + (seg.endIdx / n) * cW);
        const spanY = PT + cH - 3;
        if (xEnd > PL && xStart < PL + cW) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(xStart, spanY - 4);
          ctx.lineTo(xStart, spanY);
          ctx.lineTo(xEnd, spanY);
          ctx.lineTo(xEnd, spanY - 4);
          ctx.strokeStyle = clr;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 2. Badge Pill (anchored to longest active range so pause line stays clean)
      let targetRange = { startIdx: seg.startIdx, endIdx: seg.endIdx };
      if (seg.ranges && seg.ranges.length > 1) {
        targetRange = seg.ranges.reduce((best, r) => (r.endIdx - r.startIdx > best.endIdx - best.startIdx ? r : best), seg.ranges[0]);
      }
      const midIdx = Math.round((targetRange.startIdx + targetRange.endIdx) / 2);
      const midVal = (bars1[midIdx] <= 10 && midIdx > 0) ? bars1[midIdx - 1] : bars1[midIdx];
      const midX = mapX(PL + (midIdx / n) * cW);
      const midY = PT + cH - ((midVal - minV) / range) * cH;

      if (midX < PL - 40 || midX > rect.width) return;

      let durStr = '';
      if (seg.durMin >= 60) {
        const h = Math.floor(seg.durMin / 60);
        const m = seg.durMin % 60;
        durStr = m > 0 ? (h + 'h ' + m + 'm') : (h + 'h');
      } else {
        durStr = seg.durMin + 'm';
      }

      const kwhEst = (Math.abs(seg.delta) / 100) * packKwh;
      const sign = isCharge ? '+' : '';

      const avgW = seg.durMin > 0 ? Math.round((kwhEst * 1000) / (seg.durMin / 60)) : 0;
      const avgStr = avgW >= 1000 ? (avgW / 1000).toFixed(1) + 'kW' : avgW + 'W';

      let pauseStr = '';
      if (seg.pauseMin > 0) {
        const ph = Math.floor(seg.pauseMin / 60);
        const pm = seg.pauseMin % 60;
        pauseStr = ph > 0 ? (pm > 0 ? ` · ${ph}h ${pm}m pause` : ` · ${ph}h pause`) : ` · ${pm}m pause`;
      }

      // Compact formatting for mobile screens
      let text = '';
      if (isNarrow) {
        text = (isCharge ? '▲' : '▼') + ' ' + sign + Math.round(seg.delta) + '% · ' + durStr + ' (' + kwhEst.toFixed(1) + 'k · Ø ' + avgStr + ')';
      } else {
        text = (isCharge ? '▲' : '▼') + ' ' + sign + seg.delta.toFixed(1) + '% · ' + durStr + pauseStr + ' (' + kwhEst.toFixed(1) + 'kWh · Ø ' + avgStr + ')';
      }

      ctx.save();
      ctx.font = 'bold ' + (isNarrow ? '10.5px' : '12px') + ' system-ui, -apple-system, sans-serif';
      const tw = ctx.measureText(text).width;
      const pw = tw + (isNarrow ? 12 : 18);
      const ph = isNarrow ? 20 : 24;

      let bx = midX - pw / 2;
      bx = Math.max(PL + 4, Math.min(rect.width - PR - pw - 4, bx));

      // Preferred position: Above curve if charging, below if discharging
      let by = isCharge ? (midY - ph - 10) : (midY + 10);

      const collidesWithExisting = (targetY) => {
        return renderedPills.some(p => {
          const xOverlap = !(bx + pw < p.x - 4 || bx > p.x + p.w + 4);
          const yOverlap = !(targetY + ph < p.y - 3 || targetY > p.y + p.h + 3);
          return xOverlap && yOverlap;
        });
      };

      if (collidesWithExisting(by)) {
        const altY = isCharge ? (midY + 10) : (midY - ph - 10);
        if (!collidesWithExisting(altY) && altY >= PT + 2 && altY <= PT + cH - ph - 2) {
          by = altY;
        } else {
          const stackBelow = by + ph + 4;
          const stackAbove = by - ph - 4;
          if (!collidesWithExisting(stackBelow) && stackBelow <= PT + cH - ph - 2) {
            by = stackBelow;
          } else if (!collidesWithExisting(stackAbove) && stackAbove >= PT + 2) {
            by = stackAbove;
          } else if (isNarrow && Math.abs(seg.delta) < 4.0) {
            ctx.restore();
            return;
          }
        }
      }

      by = Math.max(PT + 2, Math.min(PT + cH - ph - 2, by));
      renderedPills.push({ x: bx, y: by, w: pw, h: ph });

      // Draw pill background
      ctx.fillStyle = bgClr;
      ctx.strokeStyle = borderClr;
      ctx.lineWidth = 1.5;
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 6;

      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(bx, by, pw, ph, 5);
      } else {
        ctx.rect(bx, by, pw, ph);
      }
      ctx.fill();
      ctx.stroke();

      // Connector tick
      ctx.beginPath();
      ctx.moveTo(midX, by > midY ? by : by + ph);
      ctx.lineTo(midX, midY);
      ctx.strokeStyle = borderClr;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Draw text
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + pw / 2, by + ph / 2);
      ctx.restore();
    });
  }

  ctx.fillStyle = '#71717a';
  ctx.textAlign = 'center';
  ctx.font = '9px system-ui';
  const isZoomed = zoom > 2;
  const maxLabels = Math.max(3, Math.floor(cW / 45));
  const labelStep = Math.max(1, Math.ceil(n / (maxLabels * zoom)));
  const displayLabels = (isZoomed && nav && nav.fullLabels) ? nav.fullLabels : (labels || []);
  for (let i = 0; i < n; i += labelStep) {
    const lx = mapX(PL + (i / n) * cW);
    if (lx > PL - 10 && lx < rect.width - PR) {
      let label = displayLabels[i] || '';
      if (!isZoomed && label.includes(':')) {
        const match = label.match(/^(\d+):/);
        if (match) {
          const hour = parseInt(match[1]);
          const ampm = label.includes('pm') ? 'pm' : 'am';
          label = `${hour}${ampm}`;
        }
      }
      ctx.fillText(label, lx, rect.height - 12);
    }
  }
}
window._drawChart = _drawChart;
