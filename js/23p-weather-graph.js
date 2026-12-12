// js/23p-weather-graph.js
// ─── Unified TEMP · HUMIDITY · AQI GRAPH inside Weather & Air Quality popup ──

(function () {
  'use strict';

  const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  function _aqiCategory(v) {
    if (v == null || isNaN(v)) return { label: '', color: 'var(--text-muted)' };
    const a = Math.round(v);
    if (a <= 50)  return { label: 'Good',          color: '#4ade80' };
    if (a <= 100) return { label: 'Moderate',      color: '#facc15' };
    if (a <= 150) return { label: 'Sensitive',     color: '#fb923c' };
    if (a <= 200) return { label: 'Unhealthy',     color: '#f87171' };
    if (a <= 300) return { label: 'Very Unhealthy',color: '#c084fc' };
    return               { label: 'Hazardous',     color: '#ef4444' };
  }

  function _pktParts(ms) {
    if (typeof getKarachiDate === 'function') return getKarachiDate(ms);
    const d = new Date(ms + 18000000);
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
      hour: d.getUTCHours()
    };
  }

  function _fmtDateTitle(y, m, d) {
    return `${d} ${MONTH_NAMES[m - 1] || ''} ${y}`;
  }

  function _fmtDateInput(y, m, d) {
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  function _isoHourKey(y, m, d, h) {
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T${String(h).padStart(2, '0')}:00`;
  }

  function _calcStats(arr) {
    const valid = (arr || []).filter(v => v != null && !isNaN(v));
    if (!valid.length) return { avg: null, min: null, max: null };
    const sum = valid.reduce((a, b) => a + b, 0);
    return {
      avg: sum / valid.length,
      min: Math.min(...valid),
      max: Math.max(...valid)
    };
  }

  async function _getOpenMeteoData() {
    try {
      const raw = localStorage.getItem('lhr_weather_v2');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.data && parsed.data.hourly) return parsed.data;
      }
    } catch (e) {}
    if (typeof fetchLahoreWeather === 'function') {
      return await fetchLahoreWeather();
    }
    return null;
  }

  async function _fetchEmonRange(feedId, startMs, endMs, intervalSec) {
    if (typeof _gFetch === 'function') {
      try {
        const pts = await _gFetch(feedId, startMs, endMs, intervalSec);
        if (Array.isArray(pts) && pts.length) return pts;
      } catch (e) {}
    }
    return [];
  }

  function renderWeatherCombinedGraphSection(container) {
    if (!container) return;

    const state = {
      tab: 'day',       // 'today' | 'day' | 'month' | 'year'
      dayOffset: 0,
      monthOffset: 0,
      yearOffset: 0,
      showTemp: true,
      showHum: true,
      showAqi: true,
      zoom: 1,
      panX: 0,
      scrubIdx: null,
      series: null      // { labels, fullLabels, temp, hum, aqi, nowFrac, stats }
    };

    container.innerHTML = `
      <div id="fd-wx-graph-card" style="background:var(--bg-panel); border:1px solid var(--border); border-radius:12px; padding:12px; display:flex; flex-direction:column; gap:10px; box-sizing:border-box; width:100%;">
        <!-- Header & Toggles -->
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div style="display:flex; align-items:center; gap:6px; font-size:11.5px; font-weight:800; letter-spacing:0.05em; color:var(--text-muted); text-transform:uppercase;">
            <span>📈</span>
            <span>TEMP &middot; HUMIDITY &middot; AQI GRAPH</span>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" id="fd-wx-tog-temp" style="padding:3px 10px; border-radius:16px; font-size:11px; font-weight:800; cursor:pointer; border:1.5px solid #f59e0b; background:rgba(245,158,11,0.18); color:#fb923c;">🌡 Temp</button>
            <button type="button" id="fd-wx-tog-hum"  style="padding:3px 10px; border-radius:16px; font-size:11px; font-weight:800; cursor:pointer; border:1.5px solid #38bdf8; background:rgba(56,189,248,0.18); color:#38bdf8;">💧 Hum</button>
            <button type="button" id="fd-wx-tog-aqi"  style="padding:3px 10px; border-radius:16px; font-size:11px; font-weight:800; cursor:pointer; border:1.5px solid #c084fc; background:rgba(192,132,252,0.18); color:#c084fc;">😷 AQI</button>
          </div>
        </div>

        <!-- Time Tabs -->
        <div style="display:flex; gap:3px; background:var(--bg-base); border:1px solid var(--border); border-radius:10px; padding:3px;">
          <button type="button" class="fd-wx-gtab" data-tab="today" style="flex:1; padding:6px 4px; border-radius:7px; border:none; font-size:11.5px; font-weight:700; cursor:pointer; background:transparent; color:var(--text-muted);">Today</button>
          <button type="button" class="fd-wx-gtab" data-tab="day"   style="flex:1; padding:6px 4px; border-radius:7px; border:none; font-size:11.5px; font-weight:700; cursor:pointer; background:var(--bg-card); color:var(--text-main);">Day</button>
          <button type="button" class="fd-wx-gtab" data-tab="month" style="flex:1; padding:6px 4px; border-radius:7px; border:none; font-size:11.5px; font-weight:700; cursor:pointer; background:transparent; color:var(--text-muted);">Month</button>
          <button type="button" class="fd-wx-gtab" data-tab="year"  style="flex:1; padding:6px 4px; border-radius:7px; border:none; font-size:11.5px; font-weight:700; cursor:pointer; background:transparent; color:var(--text-muted);">Year</button>
        </div>

        <!-- Nav Bar -->
        <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-base); border:1px solid var(--border); border-radius:10px; padding:7px 10px; gap:8px;">
          <button type="button" id="fd-wx-nav-prev" class="fd-btn" style="padding:4px 11px; font-size:14px;">&lsaquo;</button>
          <div style="flex:1; text-align:center; min-width:0;">
            <div id="fd-wx-nav-label" style="font-size:13px; font-weight:800; color:var(--text-main);">Today</div>
            <div id="fd-wx-nav-sub" style="font-size:10.5px; color:var(--text-muted); margin-top:1px;">--</div>
          </div>
          <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
            <input type="date" id="fd-wx-date-picker" style="background:var(--input-bg); border:1px solid var(--border); border-radius:7px; color:var(--text-main); font-size:11px; padding:4px 7px; width:auto; max-width:128px;">
            <button type="button" id="fd-wx-today-btn" class="fd-btn" style="font-size:11px; padding:4px 9px;">Today</button>
            <button type="button" id="fd-wx-nav-next" class="fd-btn" style="padding:4px 11px; font-size:14px;">&rsaquo;</button>
          </div>
        </div>

        <!-- 3 KPI Cards -->
        <div id="fd-wx-kpi-row" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(135px, 1fr)); gap:8px;">
          <div id="fd-wx-kpi-temp" style="background:var(--bg-card); border:1px solid var(--border); border-left:3px solid #f59e0b; border-radius:9px; padding:8px 10px;">
            <div style="font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.04em; color:#fb923c;">🌡 TEMP (&deg;C)</div>
            <div id="fd-wx-kpi-temp-main" style="font-size:16px; font-weight:900; color:var(--text-main); margin-top:2px; font-variant-numeric:tabular-nums;">--</div>
            <div id="fd-wx-kpi-temp-sub"  style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">--</div>
          </div>
          <div id="fd-wx-kpi-hum" style="background:var(--bg-card); border:1px solid var(--border); border-left:3px solid #38bdf8; border-radius:9px; padding:8px 10px;">
            <div style="font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.04em; color:#38bdf8;">💧 HUMIDITY (%)</div>
            <div id="fd-wx-kpi-hum-main" style="font-size:16px; font-weight:900; color:var(--text-main); margin-top:2px; font-variant-numeric:tabular-nums;">--</div>
            <div id="fd-wx-kpi-hum-sub"  style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">--</div>
          </div>
          <div id="fd-wx-kpi-aqi" style="background:var(--bg-card); border:1px solid var(--border); border-left:3px solid #c084fc; border-radius:9px; padding:8px 10px;">
            <div style="font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:0.04em; color:#c084fc;">😷 US AQI</div>
            <div id="fd-wx-kpi-aqi-main" style="font-size:16px; font-weight:900; color:var(--text-main); margin-top:2px; font-variant-numeric:tabular-nums;">--</div>
            <div id="fd-wx-kpi-aqi-sub"  style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">--</div>
          </div>
        </div>

        <!-- Chart Canvas -->
        <div style="position:relative; background:var(--bg-base); border:1px solid var(--border); border-radius:10px; padding:10px 8px 6px 8px;">
          <div style="position:relative; height:240px; width:100%;">
            <canvas id="fd-wx-graph-canvas" style="width:100%; height:100%; display:block; cursor:crosshair; touch-action:none;"></canvas>
            <div id="fd-wx-graph-loading" style="position:absolute; inset:0; display:none; align-items:center; justify-content:center; font-size:12px; font-weight:700; color:var(--text-muted); background:rgba(0,0,0,0.25); border-radius:8px; pointer-events:none;">Loading weather graph&hellip;</div>
          </div>
          <div style="text-align:right; font-size:10px; color:var(--text-muted); margin-top:4px; padding-right:4px;">
            scroll / pinch to zoom &middot; drag to pan &middot; hover/touch to inspect
          </div>
        </div>
      </div>
    `;

    const el = {
      togTemp: document.getElementById('fd-wx-tog-temp'),
      togHum:  document.getElementById('fd-wx-tog-hum'),
      togAqi:  document.getElementById('fd-wx-tog-aqi'),
      prevBtn: document.getElementById('fd-wx-nav-prev'),
      nextBtn: document.getElementById('fd-wx-nav-next'),
      navLbl:  document.getElementById('fd-wx-nav-label'),
      navSub:  document.getElementById('fd-wx-nav-sub'),
      picker:  document.getElementById('fd-wx-date-picker'),
      todayBtn:document.getElementById('fd-wx-today-btn'),
      kpiTemp: document.getElementById('fd-wx-kpi-temp'),
      kpiHum:  document.getElementById('fd-wx-kpi-hum'),
      kpiAqi:  document.getElementById('fd-wx-kpi-aqi'),
      tMain:   document.getElementById('fd-wx-kpi-temp-main'),
      tSub:    document.getElementById('fd-wx-kpi-temp-sub'),
      hMain:   document.getElementById('fd-wx-kpi-hum-main'),
      hSub:    document.getElementById('fd-wx-kpi-hum-sub'),
      aMain:   document.getElementById('fd-wx-kpi-aqi-main'),
      aSub:    document.getElementById('fd-wx-kpi-aqi-sub'),
      canvas:  document.getElementById('fd-wx-graph-canvas'),
      loading: document.getElementById('fd-wx-graph-loading')
    };

    function syncToggleUI() {
      const styleBtn = (btn, on, borderClr, bgClr, txtClr) => {
        btn.style.borderColor = on ? borderClr : 'var(--border)';
        btn.style.background  = on ? bgClr : 'transparent';
        btn.style.color       = on ? txtClr : 'var(--text-muted)';
        btn.style.opacity     = on ? '1' : '0.45';
      };
      styleBtn(el.togTemp, state.showTemp, '#f59e0b', 'rgba(245,158,11,0.18)', '#fb923c');
      styleBtn(el.togHum,  state.showHum,  '#38bdf8', 'rgba(56,189,248,0.18)', '#38bdf8');
      styleBtn(el.togAqi,  state.showAqi,  '#c084fc', 'rgba(192,132,252,0.18)', '#c084fc');

      el.kpiTemp.style.opacity = state.showTemp ? '1' : '0.45';
      el.kpiHum.style.opacity  = state.showHum  ? '1' : '0.45';
      el.kpiAqi.style.opacity  = state.showAqi  ? '1' : '0.45';
    }

    function syncTabUI() {
      container.querySelectorAll('.fd-wx-gtab').forEach(b => {
        const active = b.dataset.tab === state.tab;
        b.style.background = active ? 'var(--bg-card)' : 'transparent';
        b.style.color      = active ? 'var(--text-main)' : 'var(--text-muted)';
      });
      const showDayControls = (state.tab === 'day');
      el.picker.style.display   = showDayControls ? 'inline-block' : 'none';
      el.todayBtn.style.display = showDayControls ? 'inline-block' : 'none';
    }

    function updateKpis(series) {
      const stT = _calcStats(series.temp);
      const stH = _calcStats(series.hum);
      const stA = _calcStats(series.aqi);

      if (stT.avg != null) {
        el.tMain.textContent = `Avg ${stT.avg.toFixed(1)}°C`;
        el.tSub.textContent  = `Min ${stT.min.toFixed(1)}° · Max ${stT.max.toFixed(1)}°`;
      } else {
        el.tMain.textContent = '--';
        el.tSub.textContent  = 'No data';
      }

      if (stH.avg != null) {
        el.hMain.textContent = `Avg ${Math.round(stH.avg)}%`;
        el.hSub.textContent  = `Min ${Math.round(stH.min)}% · Max ${Math.round(stH.max)}%`;
      } else {
        el.hMain.textContent = '--';
        el.hSub.textContent  = 'No data';
      }

      if (stA.avg != null) {
        const cat = _aqiCategory(stA.avg);
        el.aMain.innerHTML = `Avg ${Math.round(stA.avg)} <span style="font-size:12px;font-weight:800;color:${cat.color};">(${cat.label})</span>`;
        el.aSub.textContent = `Min ${Math.round(stA.min)} · Max ${Math.round(stA.max)}`;
      } else {
        el.aMain.textContent = '--';
        el.aSub.textContent  = 'No data';
      }
    }

    function drawChart() {
      const canvas = el.canvas;
      if (!canvas || !state.series) return;
      const { labels, fullLabels, temp, hum, aqi, nowFrac } = state.series;
      const n = labels.length;
      if (n < 2) return;

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      canvas.width  = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const showT = state.showTemp && temp.some(v => v != null);
      const showH = state.showHum  && hum.some(v => v != null);
      const showA = state.showAqi  && aqi.some(v => v != null);

      const leftIsTemp = showT;
      const leftIsHum  = !showT && showH;
      const leftIsAqi  = !showT && !showH && showA;

      const rightHum = showT && showH;
      const rightAqi = (showT || showH) && showA;

      const PL = 34;
      const PR = (rightHum && rightAqi) ? 62 : ((rightHum || rightAqi) ? 36 : 12);
      const PT = 14;
      const PB = 26;
      const cW = rect.width - PL - PR;
      const cH = rect.height - PT - PB;
      if (cW <= 10 || cH <= 10) return;

      const maxPan = (cW / 2) * (state.zoom - 1);
      state.panX = Math.max(-maxPan, Math.min(maxPan, state.panX));
      const centerX = PL + cW / 2;
      const mapX = (i) => centerX + ((PL + (i / (n - 1)) * cW) - centerX) * state.zoom + state.panX;
      const mapFracX = (f) => centerX + ((PL + f * cW) - centerX) * state.zoom + state.panX;

      // Scales
      const validT = temp.filter(v => v != null);
      let tMin = validT.length ? Math.floor(Math.min(...validT) - 2) : 0;
      let tMax = validT.length ? Math.ceil(Math.max(...validT) + 2) : 40;
      if (tMax - tMin < 8) { tMin -= 2; tMax += 2; }
      const tRange = Math.max(4, tMax - tMin);

      const hMin = 0, hMax = 100, hRange = 100;

      const validA = aqi.filter(v => v != null);
      const rawMaxA = validA.length ? Math.max(...validA) : 200;
      const aMin = 0;
      const aMax = rawMaxA <= 230 ? 250 : Math.ceil((rawMaxA * 1.12) / 50) * 50;
      const aRange = aMax - aMin;

      // Horizontal gridlines & axis labels
      const steps = 4;
      ctx.font = '10px system-ui, -apple-system, sans-serif';
      for (let g = 0; g <= steps; g++) {
        const frac = g / steps;
        const y = PT + cH - frac * cH;

        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(PL, y);
        ctx.lineTo(PL + cW, y);
        ctx.stroke();

        // Left Y label
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        if (leftIsTemp) {
          ctx.fillStyle = '#fb923c';
          ctx.fillText(Math.round(tMin + frac * tRange) + '°', PL - 5, y);
        } else if (leftIsHum) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillText(Math.round(hMin + frac * hRange) + '%', PL - 5, y);
        } else if (leftIsAqi) {
          ctx.fillStyle = '#c084fc';
          ctx.fillText(Math.round(aMin + frac * aRange), PL - 5, y);
        }

        // Right Y labels (Humidity + AQI)
        ctx.textAlign = 'left';
        if (rightHum && rightAqi) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillText(Math.round(hMin + frac * hRange) + '%', PL + cW + 5, y);
          ctx.fillStyle = '#c084fc';
          ctx.fillText(Math.round(aMin + frac * aRange), PL + cW + 36, y);
        } else if (rightHum) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillText(Math.round(hMin + frac * hRange) + '%', PL + cW + 6, y);
        } else if (rightAqi) {
          ctx.fillStyle = '#c084fc';
          ctx.fillText(Math.round(aMin + frac * aRange), PL + cW + 6, y);
        }
      }

      // Clip chart area
      ctx.save();
      ctx.beginPath();
      ctx.rect(PL, PT, cW, cH);
      ctx.clip();

      function drawSeries(arr, minV, rangeV, color, withFill) {
        const pts = [];
        for (let i = 0; i < n; i++) {
          const v = arr[i];
          if (v == null || isNaN(v)) { pts.push(null); continue; }
          pts.push([mapX(i), PT + cH - ((v - minV) / rangeV) * cH]);
        }

        if (withFill) {
          const grad = ctx.createLinearGradient(0, PT, 0, PT + cH);
          grad.addColorStop(0, color + '30');
          grad.addColorStop(1, color + '00');
          let segStart = null;
          for (let i = 0; i <= n; i++) {
            const pt = i < n ? pts[i] : null;
            if (pt) {
              if (segStart === null) {
                segStart = pt[0];
                ctx.beginPath();
                ctx.moveTo(pt[0], PT + cH);
                ctx.lineTo(pt[0], pt[1]);
              } else {
                ctx.lineTo(pt[0], pt[1]);
              }
            } else if (segStart !== null) {
              const prev = pts[i - 1];
              ctx.lineTo(prev[0], PT + cH);
              ctx.closePath();
              ctx.fillStyle = grad;
              ctx.fill();
              segStart = null;
            }
          }
        }

        ctx.beginPath();
        let started = false;
        for (let i = 0; i < n; i++) {
          const pt = pts[i];
          if (!pt) { started = false; continue; }
          if (!started) { ctx.moveTo(pt[0], pt[1]); started = true; }
          else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      if (showH) drawSeries(hum,  hMin, hRange, '#38bdf8', true);
      if (showA) drawSeries(aqi,  aMin, aRange, '#c084fc', !showH && !showT);
      if (showT) drawSeries(temp, tMin, tRange, '#f59e0b', true);

      // Vertical yellow dashed "Now" line
      if (nowFrac != null && nowFrac >= 0 && nowFrac <= 1) {
        const nx = mapFracX(nowFrac);
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.moveTo(nx, PT);
        ctx.lineTo(nx, PT + cH);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();

      // X-axis labels
      ctx.fillStyle = '#a1a1aa';
      ctx.font = '10px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const maxTicks = Math.max(4, Math.floor(cW / 54));
      const step = Math.max(1, Math.ceil(n / (maxTicks * state.zoom)));
      for (let i = 0; i < n; i += step) {
        const lx = mapX(i);
        if (lx >= PL - 8 && lx <= PL + cW + 8) {
          ctx.fillText(labels[i] || '', lx, PT + cH + 8);
        }
      }

      // Hover / scrub cursor & tooltip
      if (state.scrubIdx != null && state.scrubIdx >= 0 && state.scrubIdx < n) {
        const idx = state.scrubIdx;
        const sx = mapX(idx);
        if (sx >= PL && sx <= PL + cW) {
          ctx.save();
          ctx.beginPath();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 1;
          ctx.moveTo(sx, PT);
          ctx.lineTo(sx, PT + cH);
          ctx.stroke();
          ctx.setLineDash([]);

          const drawDot = (val, minV, rangeV, clr) => {
            if (val == null) return;
            const sy = PT + cH - ((val - minV) / rangeV) * cH;
            ctx.beginPath();
            ctx.arc(sx, sy, 4, 0, Math.PI * 2);
            ctx.fillStyle = clr;
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          };
          if (showH) drawDot(hum[idx],  hMin, hRange, '#38bdf8');
          if (showA) drawDot(aqi[idx],  aMin, aRange, '#c084fc');
          if (showT) drawDot(temp[idx], tMin, tRange, '#f59e0b');

          const tipLines = [
            { txt: fullLabels[idx] || labels[idx] || '', clr: '#f4f4f5' }
          ];
          if (showT && temp[idx] != null) tipLines.push({ txt: `🌡 Temp: ${temp[idx].toFixed(1)}°C`, clr: '#fb923c' });
          if (showH && hum[idx]  != null) tipLines.push({ txt: `💧 Hum: ${Math.round(hum[idx])}%`, clr: '#38bdf8' });
          if (showA && aqi[idx]  != null) {
            const cat = _aqiCategory(aqi[idx]);
            tipLines.push({ txt: `😷 AQI: ${Math.round(aqi[idx])} (${cat.label})`, clr: cat.color });
          }

          ctx.font = 'bold 10.5px system-ui, -apple-system, sans-serif';
          const boxW = Math.max(...tipLines.map(l => ctx.measureText(l.txt).width)) + 16;
          const lineH = 14;
          const boxH = tipLines.length * lineH + 10;
          let bx = sx + 10;
          if (bx + boxW > PL + cW) bx = sx - boxW - 10;
          bx = Math.max(PL + 4, Math.min(rect.width - PR - boxW - 4, bx));
          const by = PT + 6;

          ctx.fillStyle = 'rgba(18, 18, 22, 0.94)';
          ctx.strokeStyle = '#3f3f46';
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, by, boxW, boxH, 6);
          else ctx.rect(bx, by, boxW, boxH);
          ctx.fill();
          ctx.stroke();

          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          tipLines.forEach((l, li) => {
            ctx.fillStyle = l.clr;
            ctx.fillText(l.txt, bx + 8, by + 5 + li * lineH);
          });
          ctx.restore();
        }
      }
    }

    async function loadAndRender() {
      el.loading.style.display = 'flex';
      syncTabUI();

      const nowMs = Date.now();
      const nowPkt = _pktParts(nowMs);
      const isPkt = (new Date().getTimezoneOffset() === -300);
      const nowMin = isPkt ? new Date(nowMs).getMinutes() : new Date(nowMs + 18000000).getUTCMinutes();

      try {
        const om = await _getOpenMeteoData();

        if (state.tab === 'today' || state.tab === 'day') {
          const offset = state.tab === 'today' ? 0 : state.dayOffset;
          const targetDate = new Date(Date.UTC(nowPkt.year, nowPkt.month - 1, nowPkt.day + offset));
          const y = targetDate.getUTCFullYear();
          const m = targetDate.getUTCMonth() + 1;
          const d = targetDate.getUTCDate();

          el.picker.value = _fmtDateInput(y, m, d);
          if (offset === 0)       el.navLbl.textContent = 'Today';
          else if (offset === -1) el.navLbl.textContent = 'Yesterday';
          else if (offset === 1)  el.navLbl.textContent = 'Tomorrow';
          else {
            const dow = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][targetDate.getUTCDay()];
            el.navLbl.textContent = `${dow}, ${d} ${MONTH_SHORT[m - 1]}`;
          }
          el.navSub.textContent = _fmtDateTitle(y, m, d);
          el.nextBtn.style.opacity = (state.tab === 'day' && offset < 15) ? '1' : '0.35';

          const labels = [];
          const fullLabels = [];
          const temp = new Array(24).fill(null);
          const hum  = new Array(24).fill(null);
          const aqi  = new Array(24).fill(null);

          let omHits = 0;
          for (let h = 0; h < 24; h++) {
            const h12 = h % 12 || 12;
            const ap = h >= 12 ? 'pm' : 'am';
            labels.push(`${h12}${ap}`);
            fullLabels.push(`${h12}:00 ${ap.toUpperCase()} (${d} ${MONTH_SHORT[m - 1]})`);

            const key = _isoHourKey(y, m, d, h);
            if (om && om.hourly && Array.isArray(om.hourly.time)) {
              const idx = om.hourly.time.indexOf(key);
              if (idx !== -1) {
                const tv = om.hourly.temperature_2m?.[idx];
                const hv = om.hourly.relative_humidity_2m?.[idx];
                if (tv != null && !isNaN(tv)) { temp[h] = Number(tv); omHits++; }
                if (hv != null && !isNaN(hv)) hum[h] = Number(hv);
              }
            }
            if (om && om.airQualityHourly && Array.isArray(om.airQualityHourly.time)) {
              const aqIdx = om.airQualityHourly.time.indexOf(key);
              if (aqIdx !== -1) {
                const av = om.airQualityHourly.us_aqi?.[aqIdx];
                if (av != null && !isNaN(av)) aqi[h] = Number(av);
              }
            }
          }

          // Fallback to EmonCMS feeds (551442 / 551443 / 551444) for older dates beyond Open-Meteo window
          const needEmonFallback = (omHits < 12) || (offset <= 0 && aqi.every(v => v == null));
          if (needEmonFallback) {
            const dayStartMs = (typeof getPktDayStart === 'function')
              ? getPktDayStart(y, m, d)
              : (Date.UTC(y, m - 1, d) - 18000000);
            const dayEndMs = dayStartMs + 24 * 3600 * 1000 - 1;
            const [pT, pH, pA] = await Promise.all([
              omHits < 12 ? _fetchEmonRange('551442', dayStartMs, dayEndMs, 3600) : Promise.resolve([]),
              omHits < 12 ? _fetchEmonRange('551443', dayStartMs, dayEndMs, 3600) : Promise.resolve([]),
              aqi.every(v => v == null) ? _fetchEmonRange('551444', dayStartMs, dayEndMs, 3600) : Promise.resolve([])
            ]);
            const fillFromPts = (pts, arr) => {
              pts.forEach(pt => {
                if (!pt || pt[1] == null) return;
                const tsMs = pt[0] < 2e9 ? pt[0] * 1000 : pt[0];
                const pk = _pktParts(tsMs);
                if (pk.year === y && pk.month === m && pk.day === d && arr[pk.hour] == null) {
                  arr[pk.hour] = Number(pt[1]);
                }
              });
            };
            fillFromPts(pT, temp);
            fillFromPts(pH, hum);
            fillFromPts(pA, aqi);
          }

          const nowFrac = (offset === 0) ? ((nowPkt.hour + nowMin / 60) / 23) : null;
          state.series = { labels, fullLabels, temp, hum, aqi, nowFrac };

        } else if (state.tab === 'month') {
          const billMo = (nowPkt.day < 26 ? nowPkt.month : nowPkt.month + 1) + state.monthOffset;
          const r = (typeof getPktBillingRange === 'function')
            ? getPktBillingRange(nowPkt.year, billMo)
            : { startMs: nowMs - 30 * 86400000, endMs: nowMs };
          const dStart = _pktParts(r.startMs + 3600000);
          const dEnd   = _pktParts(r.endMs - 3600000);
          el.navLbl.textContent = `${dStart.day}/${dStart.month} → ${dEnd.day}/${dEnd.month}/${dEnd.year}`;
          el.navSub.textContent = 'Billing Cycle (25th → 26th)';
          el.nextBtn.style.opacity = state.monthOffset < 0 ? '1' : '0.35';

          const days = Math.max(1, Math.round((r.endMs - r.startMs) / 86400000));
          const fetchEnd = Math.min(r.endMs, nowMs);

          const [pT, pH, pA] = await Promise.all([
            _fetchEmonRange('551442', r.startMs, fetchEnd, 3600),
            _fetchEmonRange('551443', r.startMs, fetchEnd, 3600),
            _fetchEmonRange('551444', r.startMs, fetchEnd, 3600)
          ]);

          const bucket = (pts) => {
            const sums = {}, cnts = {};
            pts.forEach(pt => {
              if (!pt || pt[1] == null) return;
              const tsMs = pt[0] < 2e9 ? pt[0] * 1000 : pt[0];
              const pk = _pktParts(tsMs);
              const k = _fmtDateInput(pk.year, pk.month, pk.day);
              sums[k] = (sums[k] || 0) + Number(pt[1]);
              cnts[k] = (cnts[k] || 0) + 1;
            });
            return { sums, cnts };
          };
          const bT = bucket(pT), bH = bucket(pH), bA = bucket(pA);

          // Also gather Open-Meteo hourly averages per day for days available in lhr_weather_v2
          const omDay = {};
          if (om && om.hourly && Array.isArray(om.hourly.time)) {
            om.hourly.time.forEach((tStr, i) => {
              const dk = String(tStr).split('T')[0];
              if (!omDay[dk]) omDay[dk] = { tS: 0, tC: 0, hS: 0, hC: 0, aS: 0, aC: 0 };
              const tv = om.hourly.temperature_2m?.[i];
              const hv = om.hourly.relative_humidity_2m?.[i];
              if (tv != null && !isNaN(tv)) { omDay[dk].tS += tv; omDay[dk].tC++; }
              if (hv != null && !isNaN(hv)) { omDay[dk].hS += hv; omDay[dk].hC++; }
            });
          }
          if (om && om.airQualityHourly && Array.isArray(om.airQualityHourly.time)) {
            om.airQualityHourly.time.forEach((tStr, i) => {
              const dk = String(tStr).split('T')[0];
              if (!omDay[dk]) omDay[dk] = { tS: 0, tC: 0, hS: 0, hC: 0, aS: 0, aC: 0 };
              const av = om.airQualityHourly.us_aqi?.[i];
              if (av != null && !isNaN(av)) { omDay[dk].aS += av; omDay[dk].aC++; }
            });
          }

          const labels = [], fullLabels = [], temp = [], hum = [], aqi = [];
          const todayKey = _fmtDateInput(nowPkt.year, nowPkt.month, nowPkt.day);
          let nowFrac = null;

          for (let i = 0; i < days; i++) {
            const pk = _pktParts(r.startMs + i * 86400000 + 6 * 3600000);
            const k = _fmtDateInput(pk.year, pk.month, pk.day);
            labels.push(`${pk.day}/${pk.month}`);
            fullLabels.push(`${pk.day} ${MONTH_SHORT[pk.month - 1]} ${pk.year}`);
            if (k === todayKey) nowFrac = i / Math.max(1, days - 1);

            if (k > todayKey) {
              temp.push(null); hum.push(null); aqi.push(null);
            } else {
              const omD = omDay[k];
              temp.push(bT.cnts[k] ? (bT.sums[k] / bT.cnts[k]) : (omD && omD.tC ? omD.tS / omD.tC : null));
              hum.push (bH.cnts[k] ? (bH.sums[k] / bH.cnts[k]) : (omD && omD.hC ? omD.hS / omD.hC : null));
              aqi.push (bA.cnts[k] ? (bA.sums[k] / bA.cnts[k]) : (omD && omD.aC ? omD.aS / omD.aC : null));
            }
          }
          state.series = { labels, fullLabels, temp, hum, aqi, nowFrac };

        } else { // year
          const yr = nowPkt.year + state.yearOffset;
          const startMs = Date.UTC(yr, 0, 1) - 18000000;
          const endMs   = Math.min(nowMs, Date.UTC(yr, 11, 31, 23, 59, 59) - 18000000);
          el.navLbl.textContent = String(yr);
          el.navSub.textContent = 'Calendar Year';
          el.nextBtn.style.opacity = state.yearOffset < 0 ? '1' : '0.35';

          const [pT, pH, pA] = endMs > startMs
            ? await Promise.all([
                _fetchEmonRange('551442', startMs, endMs, 86400),
                _fetchEmonRange('551443', startMs, endMs, 86400),
                _fetchEmonRange('551444', startMs, endMs, 86400)
              ])
            : [[], [], []];

          const mAgg = (pts) => {
            const sums = new Array(12).fill(0), cnts = new Array(12).fill(0);
            pts.forEach(pt => {
              if (!pt || pt[1] == null) return;
              const tsMs = pt[0] < 2e9 ? pt[0] * 1000 : pt[0];
              const pk = _pktParts(tsMs);
              if (pk.year === yr) {
                sums[pk.month - 1] += Number(pt[1]);
                cnts[pk.month - 1]++;
              }
            });
            return sums.map((s, idx) => cnts[idx] ? s / cnts[idx] : null);
          };

          const temp = mAgg(pT);
          const hum  = mAgg(pH);
          const aqi  = mAgg(pA);
          const labels = MONTH_SHORT.slice();
          const fullLabels = MONTH_NAMES.map(mn => `${mn} ${yr}`);
          const nowFrac = (yr === nowPkt.year) ? ((nowPkt.month - 1) / 11) : null;
          state.series = { labels, fullLabels, temp, hum, aqi, nowFrac };
        }

        updateKpis(state.series);
        drawChart();
      } catch (err) {
        console.warn('Weather graph error:', err);
      } finally {
        el.loading.style.display = 'none';
      }
    }

    // Wire toggle buttons (ensure at least one remains active)
    el.togTemp.onclick = () => {
      if (state.showTemp && !state.showHum && !state.showAqi) return;
      state.showTemp = !state.showTemp;
      syncToggleUI(); drawChart();
    };
    el.togHum.onclick = () => {
      if (state.showHum && !state.showTemp && !state.showAqi) return;
      state.showHum = !state.showHum;
      syncToggleUI(); drawChart();
    };
    el.togAqi.onclick = () => {
      if (state.showAqi && !state.showTemp && !state.showHum) return;
      state.showAqi = !state.showAqi;
      syncToggleUI(); drawChart();
    };

    // Wire time tabs
    container.querySelectorAll('.fd-wx-gtab').forEach(b => {
      b.onclick = () => {
        state.tab = b.dataset.tab;
        state.dayOffset = 0; state.monthOffset = 0; state.yearOffset = 0;
        state.zoom = 1; state.panX = 0; state.scrubIdx = null;
        loadAndRender();
      };
    });

    // Wire nav
    el.prevBtn.onclick = () => {
      if (state.tab === 'today') { state.tab = 'day'; state.dayOffset = -1; }
      else if (state.tab === 'day')   state.dayOffset--;
      else if (state.tab === 'month') state.monthOffset--;
      else if (state.tab === 'year')  state.yearOffset--;
      state.zoom = 1; state.panX = 0; state.scrubIdx = null;
      loadAndRender();
    };
    el.nextBtn.onclick = () => {
      if (state.tab === 'day' && state.dayOffset < 15) state.dayOffset++;
      else if (state.tab === 'month' && state.monthOffset < 0) state.monthOffset++;
      else if (state.tab === 'year'  && state.yearOffset  < 0) state.yearOffset++;
      else return;
      state.zoom = 1; state.panX = 0; state.scrubIdx = null;
      loadAndRender();
    };
    el.todayBtn.onclick = () => {
      state.dayOffset = 0; state.zoom = 1; state.panX = 0; state.scrubIdx = null;
      loadAndRender();
    };
    el.picker.onchange = (e) => {
      if (!e.target.value) return;
      const [y, m, d] = e.target.value.split('-').map(Number);
      const nowPkt = _pktParts(Date.now());
      const targetUtc = Date.UTC(y, m - 1, d);
      const todayUtc  = Date.UTC(nowPkt.year, nowPkt.month - 1, nowPkt.day);
      state.dayOffset = Math.round((targetUtc - todayUtc) / 86400000);
      state.zoom = 1; state.panX = 0; state.scrubIdx = null;
      loadAndRender();
    };

    // Wire interactive zoom / pan / hover scrub
    const canvas = el.canvas;
    function updateScrubFromX(clientX) {
      if (!state.series) return;
      const rect = canvas.getBoundingClientRect();
      const n = state.series.labels.length;
      const showT = state.showTemp && state.series.temp.some(v => v != null);
      const showH = state.showHum  && state.series.hum.some(v => v != null);
      const showA = state.showAqi  && state.series.aqi.some(v => v != null);
      const rightHum = showT && showH;
      const rightAqi = (showT || showH) && showA;
      const PL = 34;
      const PR = (rightHum && rightAqi) ? 62 : ((rightHum || rightAqi) ? 36 : 12);
      const cW = rect.width - PL - PR;
      if (cW <= 0 || n < 2) return;
      const mx = clientX - rect.left;
      const centerX = PL + cW / 2;
      const idx = Math.round((((mx - state.panX - centerX) / state.zoom + centerX - PL) / cW) * (n - 1));
      if (idx >= 0 && idx < n) {
        state.scrubIdx = idx;
        drawChart();
      }
    }

    let mDown = false, mStartX = 0, mStartPan = 0;
    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      mDown = true; mStartX = e.clientX; mStartPan = state.panX;
      canvas.style.cursor = 'grabbing';
      updateScrubFromX(e.clientX);
    });
    canvas.addEventListener('mousemove', (e) => {
      if (mDown) {
        state.panX = mStartPan + (e.clientX - mStartX);
        drawChart();
      } else {
        updateScrubFromX(e.clientX);
      }
    });
    window.addEventListener('mouseup', () => {
      if (mDown) { mDown = false; canvas.style.cursor = 'crosshair'; }
    });
    canvas.addEventListener('mouseleave', () => {
      if (!mDown) { state.scrubIdx = null; drawChart(); }
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 0.85;
      const oldZ = state.zoom;
      state.zoom = Math.max(1, Math.min(12, state.zoom * factor));
      state.panX *= (state.zoom / oldZ);
      drawChart();
    }, { passive: false });
    canvas.addEventListener('dblclick', () => {
      state.zoom = 1; state.panX = 0; state.scrubIdx = null; drawChart();
    });

    let tMode = null, tX0 = 0, tPan0 = 0, pDist0 = 0, pZoom0 = 1;
    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        tMode = 'pan'; tX0 = e.touches[0].clientX; tPan0 = state.panX;
        updateScrubFromX(e.touches[0].clientX);
      } else if (e.touches.length === 2) {
        tMode = 'pinch';
        pDist0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        pZoom0 = state.zoom;
        e.preventDefault();
      }
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      if (tMode === 'pan' && e.touches.length === 1) {
        state.panX = tPan0 + (e.touches[0].clientX - tX0);
        updateScrubFromX(e.touches[0].clientX);
        if (e.cancelable) e.preventDefault();
      } else if (tMode === 'pinch' && e.touches.length === 2 && pDist0 > 0) {
        const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        const oldZ = state.zoom;
        state.zoom = Math.max(1, Math.min(12, pZoom0 * (dist / pDist0)));
        state.panX *= (state.zoom / oldZ);
        drawChart();
        if (e.cancelable) e.preventDefault();
      }
    }, { passive: false });
    canvas.addEventListener('touchend', (e) => {
      if (e.touches.length === 0) {
        tMode = null; state.scrubIdx = null; drawChart();
      }
    });

    const modal = document.getElementById('flow-detail-modal');
    if (modal) {
      if (modal.__resizeHandler) window.removeEventListener('resize', modal.__resizeHandler);
      modal.__resizeHandler = () => { if (modal.classList.contains('open')) drawChart(); };
      window.addEventListener('resize', modal.__resizeHandler);
    }

    syncToggleUI();
    requestAnimationFrame(() => loadAndRender());
  }

  window.renderWeatherCombinedGraphSection = renderWeatherCombinedGraphSection;
})();
