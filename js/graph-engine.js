/**
 * graph-engine.js
 * Scientific Graph Paper Canvas Engine with:
 * - Linear grid paper (configurable Major X/Y, Minor 10 or 5, Auto-Scale, Break Axis)
 * - Semi-Log grid paper (0.8 - 10 V real logarithmic Y-axis + linear X-axis)
 * - Phasor 1:1 Equal-Aspect-Ratio graph paper
 * - Interactive hover/click Coordinate Helper Tooltip + Grid Coordinates Table
 * - High-DPI Export PNG
 */
(function (global) {
  'use strict';

  const M = global.MathUtils;

  // Classic scientific millimeter paper palette (clean Slate/Teal-Green on crisp white)
  const PAPER = {
    bg: '#ffffff',
    plotBg: '#fcfffe',
    minorLine: '#dcece7',
    midLine: '#b7dad0',
    majorLine: '#79b4a3',
    axisLine: '#0f172a',
    text: '#0f172a',
    mutedText: '#475569',
    crosshair: 'rgba(29, 78, 216, 0.55)'
  };

  function createGraphCardHTML(id, title, opts = {}) {
    const type = opts.type || 'linear'; // 'linear' | 'semilog' | 'phasor'
    const majorX = opts.majorX || 10;
    const majorY = opts.majorY || 10;
    const minor = opts.minorPerMajor || 10;
    const showBreak = type === 'linear';
    const breakYDefault = opts.breakY || 'auto';
    const breakXDefault = opts.breakX || 'off';
    const scaleModeDefault = opts.scaleMode || 'auto-fit';
    const zeroOriginDefault = opts.zeroOrigin !== undefined ? opts.zeroOrigin : false;

    return `
      <div class="card graph-card" id="card-${id}">
        <div class="card-header">
          <h3>${title}</h3>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="btn btn-teal btn-sm" data-export="${id}">Export PNG</button>
          </div>
        </div>
        <div class="graph-controls" id="ctrl-${id}">
          <label class="ctrl-item">
            โหมดสเกล:
            <select data-ctrl="scaleMode">
              <option value="auto-fit" ${scaleModeDefault === 'auto-fit' ? 'selected' : ''}>Auto Fit (เต็มกราฟ)</option>
              <option value="auto-nice" ${scaleModeDefault === 'auto-nice' ? 'selected' : ''}>Auto Nice (1, 2, 2.5, 5)</option>
              <option value="manual" ${scaleModeDefault === 'manual' ? 'selected' : ''}>กำหนด Min/Max เอง</option>
            </select>
          </label>
          ${type === 'linear' ? `
          <label class="ctrl-item" title="บังคับให้แกนเริ่มจาก 0 หรือไม่">
            <input type="checkbox" data-ctrl="zeroOrigin" ${zeroOriginDefault ? 'checked' : ''} />
            เริ่มที่ 0
          </label>` : ''}
          <label class="ctrl-item">
            ช่องใหญ่ X:
            <input type="number" min="4" max="25" step="1" value="${majorX}" data-ctrl="majorX" />
          </label>
          ${type !== 'semilog' ? `
          <label class="ctrl-item">
            ช่องใหญ่ Y:
            <input type="number" min="4" max="25" step="1" value="${majorY}" data-ctrl="majorY" />
          </label>` : `<span class="ctrl-item" style="color:#0f766e;">แกน Y: Semi-Log</span>`}
          <label class="ctrl-item">
            ช่องย่อย:
            <select data-ctrl="minorPerMajor">
              <option value="10" ${minor === 10 ? 'selected' : ''}>10 ช่อง/ช่องใหญ่</option>
              <option value="5" ${minor === 5 ? 'selected' : ''}>5 ช่อง/ช่องใหญ่</option>
            </select>
          </label>
          ${showBreak ? `
          <label class="ctrl-item">
            Break X:
            <select data-ctrl="breakX">
              <option value="off" ${breakXDefault === 'off' ? 'selected' : ''}>ปิด</option>
              <option value="auto" ${breakXDefault === 'auto' ? 'selected' : ''}>อัตโนมัติ</option>
              <option value="on" ${breakXDefault === 'on' ? 'selected' : ''}>เปิด</option>
            </select>
          </label>
          <label class="ctrl-item">
            Break Y:
            <select data-ctrl="breakY">
              <option value="auto" ${breakYDefault === 'auto' ? 'selected' : ''}>อัตโนมัติ</option>
              <option value="on" ${breakYDefault === 'on' ? 'selected' : ''}>เปิด</option>
              <option value="off" ${breakYDefault === 'off' ? 'selected' : ''}>ปิด</option>
            </select>
          </label>` : ''}
        </div>
        <div class="manual-bounds-bar hidden" id="manual-${id}">
          <span style="font-weight:700;color:#1e40af;">กำหนดช่วงแกนเอง:</span>
          <label class="ctrl-item">X min: <input type="number" step="any" data-manual="xMin" placeholder="Auto" /></label>
          <label class="ctrl-item">X max: <input type="number" step="any" data-manual="xMax" placeholder="Auto" /></label>
          <label class="ctrl-item">Y min${type === 'semilog' ? ' (>0)' : ''}: <input type="number" step="any" data-manual="yMin" placeholder="Auto" /></label>
          <label class="ctrl-item">Y max: <input type="number" step="any" data-manual="yMax" placeholder="Auto" /></label>
          <button type="button" class="btn btn-outline btn-sm" data-manual-action="fill">ดึงค่าจากข้อมูล</button>
          <button type="button" class="btn btn-outline btn-sm" data-manual-action="clear">ล้าง</button>
        </div>
        <div id="extra-${id}"></div>
        <div class="canvas-container">
          <canvas class="graph-canvas" id="canvas-${id}"></canvas>
        </div>
        <div class="scale-banner" id="scale-${id}">Scale: —</div>
        <div class="coords-section">
          <div class="coords-header" data-toggle-coords="${id}">
            <span>ตารางพิกัดช่องบนกระดาษกราฟ (Grid Coordinates Table)</span>
            <span class="coords-toggle-label">ซ่อน / แสดง ▾</span>
          </div>
          <div class="coords-body" id="coords-${id}"></div>
        </div>
      </div>
    `;
  }

  class GraphPaper {
    constructor(id, opts = {}) {
      this.id = id;
      this.type = opts.type || 'linear';
      this.canvas = document.getElementById(`canvas-${id}`);
      this.scaleEl = document.getElementById(`scale-${id}`);
      this.coordsEl = document.getElementById(`coords-${id}`);
      this.ctrlEl = document.getElementById(`ctrl-${id}`);
      this.manualEl = document.getElementById(`manual-${id}`);
      this.tooltipEl = document.getElementById('graph-tooltip');

      this.config = {
        scaleMode: opts.scaleMode || 'auto-fit', // 'auto-fit' | 'auto-nice' | 'manual'
        zeroOrigin: opts.zeroOrigin !== undefined ? opts.zeroOrigin : false,
        majorX: opts.majorX || 10,
        majorY: opts.majorY || 10,
        minorPerMajor: opts.minorPerMajor || 10,
        breakX: opts.breakX || 'off',
        breakY: opts.breakY || 'auto',
        manual: { xMin: '', xMax: '', yMin: '', yMax: '' }
      };

      this.lastData = null;
      this.hitPoints = [];
      this.hoverState = null; // { px, py, snapPoint }
      this.plotRect = null;
      this.axisX = null;
      this.axisY = null;

      this._bindEvents();
    }

    _bindEvents() {
      if (this.ctrlEl) {
        this.ctrlEl.addEventListener('change', (e) => {
          const key = e.target.getAttribute('data-ctrl');
          if (!key) return;
          if (key === 'majorX' || key === 'majorY' || key === 'minorPerMajor') {
            const val = parseInt(e.target.value, 10);
            if (Number.isFinite(val)) {
              this.config[key] = Math.max(4, Math.min(25, val));
            }
          } else if (key === 'zeroOrigin') {
            this.config.zeroOrigin = e.target.checked;
          } else {
            this.config[key] = e.target.value;
          }
          if (key === 'scaleMode' && this.manualEl) {
            this.manualEl.classList.toggle('hidden', this.config.scaleMode !== 'manual');
          }
          if (this.lastData) this.render(this.lastData);
        });
      }

      if (this.manualEl) {
        this.manualEl.addEventListener('input', (e) => {
          const mk = e.target.getAttribute('data-manual');
          if (!mk) return;
          this.config.manual[mk] = e.target.value;
          if (this.lastData) this.render(this.lastData);
        });

        this.manualEl.addEventListener('click', (e) => {
          const act = e.target.getAttribute('data-manual-action');
          if (!act) return;
          if (act === 'clear') {
            this.config.manual = { xMin: '', xMax: '', yMin: '', yMax: '' };
            this.manualEl.querySelectorAll('input[data-manual]').forEach((inp) => (inp.value = ''));
            if (this.lastData) this.render(this.lastData);
          } else if (act === 'fill' && this.axisX && this.axisY) {
            const vals = {
              xMin: Number((this.axisX.hasBreak ? this.axisX.firstMajorVal : this.axisX.min).toPrecision(4)),
              xMax: Number(this.axisX.max.toPrecision(4)),
              yMin: Number((this.axisY.isLog ? this.axisY.logMin : this.axisY.hasBreak ? this.axisY.firstMajorVal : this.axisY.min).toPrecision(4)),
              yMax: Number((this.axisY.isLog ? this.axisY.logMax : this.axisY.max).toPrecision(4))
            };
            this.config.manual = {
              xMin: String(vals.xMin),
              xMax: String(vals.xMax),
              yMin: String(vals.yMin),
              yMax: String(vals.yMax)
            };
            this.manualEl.querySelectorAll('input[data-manual]').forEach((inp) => {
              inp.value = this.config.manual[inp.getAttribute('data-manual')];
            });
            if (this.lastData) this.render(this.lastData);
          }
        });
      }

      const exportBtn = document.querySelector(`[data-export="${this.id}"]`);
      if (exportBtn) {
        exportBtn.addEventListener('click', () => this.exportPNG());
      }

      const toggleBtn = document.querySelector(`[data-toggle-coords="${this.id}"]`);
      if (toggleBtn && this.coordsEl) {
        toggleBtn.addEventListener('click', () => {
          this.coordsEl.style.display = this.coordsEl.style.display === 'none' ? 'block' : 'none';
        });
      }

      if (this.canvas) {
        this.canvas.addEventListener('mousemove', (e) => this._onPointer(e, false));
        this.canvas.addEventListener('click', (e) => this._onPointer(e, true));
        this.canvas.addEventListener('mouseleave', () => {
          this.hoverState = null;
          if (this.tooltipEl) this.tooltipEl.classList.add('hidden');
          if (this.lastData) this._drawAll(this.lastData);
        });
      }
    }

    exportPNG() {
      if (!this.canvas || !this.lastData) return;
      // Redraw without hover crosshair for clean export
      const prevHover = this.hoverState;
      this.hoverState = null;
      this._drawAll(this.lastData);
      const url = this.canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      const safeName = (this.lastData.exportName || this.id).replace(/[^a-zA-Z0-9_-]/g, '_');
      a.download = `${safeName}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      this.hoverState = prevHover;
      if (prevHover) this._drawAll(this.lastData);
    }

    render(data) {
      this.lastData = data;
      this._computeScales(data);
      this._drawAll(data);
      this._updateScaleBanner(data);
      this._updateCoordsTable(data);
    }

    _computeScales(data) {
      const mX = this.config.majorX;
      const mY = this.config.majorY;
      const mode = this.config.scaleMode || 'auto-fit';
      const man = this.config.manual || {};
      const uxMin = mode === 'manual' ? M.parseNum(man.xMin) : NaN;
      const uxMax = mode === 'manual' ? M.parseNum(man.xMax) : NaN;
      const uyMin = mode === 'manual' ? M.parseNum(man.yMin) : NaN;
      const uyMax = mode === 'manual' ? M.parseNum(man.yMax) : NaN;

      if (this.type === 'phasor') {
        const vectors = data.vectors || [];
        let minX = 0, maxX = 0, minY = 0, maxY = 0;
        for (const v of vectors) {
          const x0 = v.x0 || 0, y0 = v.y0 || 0;
          const x1 = v.x1 || 0, y1 = v.y1 || 0;
          minX = Math.min(minX, x0, x1);
          maxX = Math.max(maxX, x0, x1);
          minY = Math.min(minY, y0, y1);
          maxY = Math.max(maxY, y0, y1);
        }

        if (mode === 'manual' && (M.isNum(uxMin) || M.isNum(uxMax) || M.isNum(uyMin) || M.isNum(uyMax))) {
          const xLo = M.isNum(uxMin) ? uxMin : minX;
          const xHi = M.isNum(uxMax) ? uxMax : maxX;
          const yLo = M.isNum(uyMin) ? uyMin : minY;
          const yHi = M.isNum(uyMax) ? uyMax : maxY;
          const step = Number(Math.max((xHi - xLo) / mX, (yHi - yLo) / mY, 1e-6).toPrecision(5));
          const cx = (xLo + xHi) / 2;
          const cy = (yLo + yHi) / 2;
          const halfX = (step * mX) / 2;
          const halfY = (step * mY) / 2;
          this.axisX = { min: cx - halfX, firstMajorVal: cx - halfX, max: cx + halfX, step, majors: mX, hasBreak: false, breakOffsetMajors: 0 };
          this.axisY = { min: cy - halfY, firstMajorVal: cy - halfY, max: cy + halfY, step, majors: mY, hasBreak: false, breakOffsetMajors: 0 };
          return;
        }

        const spanX = Math.max(maxX - minX, 1);
        const spanY = Math.max(maxY - minY, 1);
        const rawStep = Math.max((spanX * 1.15) / mX, (spanY * 1.15) / mY);
        let step = mode === 'auto-nice' ? M.niceStep(rawStep) : Number(rawStep.toPrecision(4));

        // Place origin on an integer major grid line
        let negX = Math.ceil(Math.max(0, -minX) / step);
        let posX = Math.ceil(Math.max(0, maxX) / step);
        let negY = Math.ceil(Math.max(0, -minY) / step);
        let posY = Math.ceil(Math.max(0, maxY) / step);

        while (negX + posX > mX || negY + posY > mY) {
          step = mode === 'auto-nice' ? M.niceStep(step * 1.05) : Number((step * 1.08).toPrecision(4));
          negX = Math.ceil(Math.max(0, -minX) / step);
          posX = Math.ceil(Math.max(0, maxX) / step);
          negY = Math.ceil(Math.max(0, -minY) / step);
          posY = Math.ceil(Math.max(0, maxY) / step);
        }

        const extraX = mX - (negX + posX);
        const extraY = mY - (negY + posY);
        const originCol = negX + (minX < 0 ? Math.floor(extraX / 2) : Math.min(1, extraX));
        const originRow = negY + (minY < 0 ? Math.floor(extraY / 2) : Math.min(1, extraY));

        this.axisX = {
          min: -originCol * step,
          firstMajorVal: -originCol * step,
          max: (mX - originCol) * step,
          step,
          majors: mX,
          hasBreak: false,
          breakOffsetMajors: 0
        };
        this.axisY = {
          min: -originRow * step,
          firstMajorVal: -originRow * step,
          max: (mY - originRow) * step,
          step,
          majors: mY,
          hasBreak: false,
          breakOffsetMajors: 0
        };
        return;
      }

      // Collect all X and Y values from series + specialPoints
      const xs = [];
      const ys = [];
      for (const s of data.series || []) {
        for (const p of s.points || []) {
          if (M.isNum(p.x)) xs.push(p.x);
          if (M.isNum(p.y)) ys.push(p.y);
        }
      }
      for (const sp of data.specialPoints || []) {
        if (M.isNum(sp.x)) xs.push(sp.x);
        if (M.isNum(sp.y)) ys.push(sp.y);
      }
      if (data.extraBounds && mode === 'auto-nice') {
        if (M.isNum(data.extraBounds.minX)) xs.push(data.extraBounds.minX);
        if (M.isNum(data.extraBounds.maxX)) xs.push(data.extraBounds.maxX);
        if (M.isNum(data.extraBounds.minY)) ys.push(data.extraBounds.minY);
        if (M.isNum(data.extraBounds.maxY)) ys.push(data.extraBounds.maxY);
      }

      const minX = xs.length ? Math.min(...xs) : 0;
      const maxX = xs.length ? Math.max(...xs) : 10;
      const minY = ys.length ? Math.min(...ys) : 0;
      const maxY = ys.length ? Math.max(...ys) : 10;

      // X axis
      if (mode === 'manual' && (M.isNum(uxMin) || M.isNum(uxMax))) {
        const autoX = M.autoFitAxis(minX, maxX, mX, { forceZero: this.config.zeroOrigin, breakMode: 'off' });
        this.axisX = M.manualAxis(M.isNum(uxMin) ? uxMin : autoX.min, M.isNum(uxMax) ? uxMax : autoX.max, mX);
      } else if (mode === 'auto-fit') {
        this.axisX = M.autoFitAxis(minX, maxX, mX, {
          forceZero: this.config.zeroOrigin,
          breakMode: this.type === 'semilog' ? 'off' : this.config.breakX
        });
      } else {
        this.axisX = M.autoScaleAxis(minX, maxX, mX, {
          forceZero: this.config.zeroOrigin,
          breakMode: this.type === 'semilog' ? 'off' : this.config.breakX
        });
      }

      // Y axis
      if (this.type === 'semilog') {
        let logMin = data.logMin || 0.8;
        let logMax = data.logMax || 10;
        if (mode === 'manual') {
          if (M.isNum(uyMin) && uyMin > 0) logMin = uyMin;
          if (M.isNum(uyMax) && uyMax > logMin) logMax = uyMax;
        } else if (mode === 'auto-fit' && ys.length) {
          const posYs = ys.filter((v) => v > 0);
          if (posYs.length) {
            const dMin = Math.min(...posYs);
            const dMax = Math.max(...posYs);
            logMin = Number(Math.max(1e-4, dMin * 0.85).toPrecision(3));
            logMax = Number(Math.max(logMin * 1.5, dMax * 1.15).toPrecision(3));
          }
        }
        this.axisY = {
          isLog: true,
          logMin,
          logMax,
          majors: 10,
          min: logMin,
          max: logMax
        };
      } else if (mode === 'manual' && (M.isNum(uyMin) || M.isNum(uyMax))) {
        const autoY = M.autoFitAxis(minY, maxY, mY, { forceZero: this.config.zeroOrigin, breakMode: 'off' });
        this.axisY = M.manualAxis(M.isNum(uyMin) ? uyMin : autoY.min, M.isNum(uyMax) ? uyMax : autoY.max, mY);
      } else if (mode === 'auto-fit') {
        this.axisY = M.autoFitAxis(minY, maxY, mY, {
          forceZero: this.config.zeroOrigin,
          breakMode: this.config.breakY
        });
      } else {
        this.axisY = M.autoScaleAxis(minY, maxY, mY, {
          forceZero: this.config.zeroOrigin,
          breakMode: this.config.breakY
        });
      }
    }

    _setupCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const parentW = this.canvas.parentElement ? this.canvas.parentElement.clientWidth : 0;
      const cssW = Math.max(460, Math.min(820, parentW > 60 ? parentW - 20 : 640));

      const pad = { left: 68, right: 26, top: 44, bottom: 54 };
      let plotW = cssW - pad.left - pad.right;
      let plotH;

      if (this.type === 'phasor') {
        // Equal pixel size per major grid on X and Y
        const cellPx = Math.min(plotW / this.axisX.majors, 460 / this.axisY.majors);
        plotW = cellPx * this.axisX.majors;
        plotH = cellPx * this.axisY.majors;
      } else {
        const aspect = this.type === 'semilog' ? 0.78 : Math.min(0.95, Math.max(0.62, this.axisY.majors / this.axisX.majors));
        plotH = Math.round(plotW * aspect);
        plotH = Math.max(300, Math.min(500, plotH));
      }

      const cssH = plotH + pad.top + pad.bottom;
      const totalCssW = this.type === 'phasor' ? Math.max(cssW, plotW + pad.left + pad.right) : cssW;

      this.canvas.width = Math.round(totalCssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
      this.canvas.style.width = `${totalCssW}px`;
      this.canvas.style.height = `${cssH}px`;

      const ctx = this.canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Center phasor plot horizontally if narrower
      const leftOffset = this.type === 'phasor' ? Math.round((totalCssW - plotW - pad.left - pad.right) / 2) + pad.left : pad.left;

      this.plotRect = {
        x: leftOffset,
        y: pad.top,
        w: plotW,
        h: plotH,
        cssW: totalCssW,
        cssH
      };
      return ctx;
    }

    valToPxX(val) {
      const pos = M.valueToMajorPos(val, this.axisX);
      return this.plotRect.x + (pos / this.axisX.majors) * this.plotRect.w;
    }

    valToPxY(val) {
      const pos = M.valueToMajorPos(val, this.axisY);
      return this.plotRect.y + this.plotRect.h - (pos / this.axisY.majors) * this.plotRect.h;
    }

    pxToValX(px) {
      const pos = ((px - this.plotRect.x) / this.plotRect.w) * this.axisX.majors;
      return M.majorPosToValue(pos, this.axisX);
    }

    pxToValY(py) {
      const pos = ((this.plotRect.y + this.plotRect.h - py) / this.plotRect.h) * this.axisY.majors;
      return M.majorPosToValue(pos, this.axisY);
    }

    _drawAll(data) {
      const ctx = this._setupCanvas();
      const pr = this.plotRect;
      this.hitPoints = [];

      // White page background
      ctx.fillStyle = PAPER.bg;
      ctx.fillRect(0, 0, pr.cssW, pr.cssH);

      // Subtle paper tint inside plot
      ctx.fillStyle = PAPER.plotBg;
      ctx.fillRect(pr.x, pr.y, pr.w, pr.h);

      // 1. Grid lines
      this._drawGrid(ctx);

      // 2. Title & Scale corner badge
      this._drawHeaderAndScale(ctx, data);

      // 3. Axes, ticks, break zigzag
      this._drawAxes(ctx, data);

      // Clip to plot area for data drawing
      ctx.save();
      ctx.beginPath();
      ctx.rect(pr.x - 1, pr.y - 1, pr.w + 2, pr.h + 2);
      ctx.clip();

      // 4. Shaded polygons (e.g. Rowland-Ferry triangles)
      for (const poly of data.polygons || []) {
        this._drawPolygon(ctx, poly);
      }

      // 5. Guide lines (dashed reference lines)
      for (const g of data.guides || []) {
        this._drawGuide(ctx, g);
      }

      // 6. Phasor vectors OR standard series
      if (this.type === 'phasor') {
        this._drawPhasors(ctx, data);
      } else {
        for (const s of data.series || []) {
          this._drawSeries(ctx, s);
        }
      }

      // 7. Special highlighted points (τ, A, B, F, G, I, f_o)
      for (const sp of data.specialPoints || []) {
        this._drawSpecialPoint(ctx, sp);
      }

      // 8. Hover crosshair
      if (this.hoverState) {
        this._drawCrosshair(ctx, this.hoverState);
      }

      ctx.restore();

      // 9. Legend (if multiple series)
      this._drawLegend(ctx, data);
    }

    _drawGrid(ctx) {
      const pr = this.plotRect;
      const mpm = this.config.minorPerMajor;

      // Vertical lines (Linear X)
      const totalMinX = this.axisX.majors * mpm;
      for (let i = 0; i <= totalMinX; i++) {
        const px = pr.x + (i / totalMinX) * pr.w;
        const isMajor = i % mpm === 0;
        const isMid = mpm === 10 && i % 5 === 0 && !isMajor;
        ctx.beginPath();
        ctx.moveTo(px, pr.y);
        ctx.lineTo(px, pr.y + pr.h);
        ctx.strokeStyle = isMajor ? PAPER.majorLine : isMid ? PAPER.midLine : PAPER.minorLine;
        ctx.lineWidth = isMajor ? 1.25 : isMid ? 0.85 : 0.55;
        ctx.stroke();
      }

      // Horizontal lines
      if (this.axisY.isLog) {
        this._drawSemiLogGridY(ctx);
      } else {
        const totalMinY = this.axisY.majors * mpm;
        for (let i = 0; i <= totalMinY; i++) {
          const py = pr.y + pr.h - (i / totalMinY) * pr.h;
          const isMajor = i % mpm === 0;
          const isMid = mpm === 10 && i % 5 === 0 && !isMajor;
          ctx.beginPath();
          ctx.moveTo(pr.x, py);
          ctx.lineTo(pr.x + pr.w, py);
          ctx.strokeStyle = isMajor ? PAPER.majorLine : isMid ? PAPER.midLine : PAPER.minorLine;
          ctx.lineWidth = isMajor ? 1.25 : isMid ? 0.85 : 0.55;
          ctx.stroke();
        }
      }
    }

    _getLogMajorTicks() {
      const logMin = this.axisY.logMin;
      const logMax = this.axisY.logMax;
      const expLo = Math.floor(Math.log10(logMin));
      const expHi = Math.ceil(Math.log10(logMax));
      const ticks = [];
      for (let e = expLo; e <= expHi; e++) {
        const base = Math.pow(10, e);
        for (let m = 1; m <= 9; m++) {
          const val = Number((m * base).toPrecision(10));
          if (val >= logMin * 0.9999 && val <= logMax * 1.0001) {
            ticks.push(val);
          }
        }
      }
      if (!ticks.length || ticks[0] > logMin * 1.01) ticks.unshift(logMin);
      if (ticks[ticks.length - 1] < logMax * 0.99) ticks.push(logMax);
      return ticks;
    }

    _drawSemiLogGridY(ctx) {
      const pr = this.plotRect;
      const logMin = this.axisY.logMin;
      const logMax = this.axisY.logMax;

      const drawHLine = (val, style, width) => {
        if (val < logMin * 0.9999 || val > logMax * 1.0001) return;
        const py = this.valToPxY(val);
        ctx.beginPath();
        ctx.moveTo(pr.x, py);
        ctx.lineTo(pr.x + pr.w, py);
        ctx.strokeStyle = style;
        ctx.lineWidth = width;
        ctx.stroke();
      };

      const expLo = Math.floor(Math.log10(logMin));
      const expHi = Math.ceil(Math.log10(logMax));
      for (let e = expLo; e <= expHi; e++) {
        const base = Math.pow(10, e);
        for (let m = 1; m <= 9; m++) {
          const majorVal = m * base;
          const nextVal = (m + 1) * base;
          drawHLine(majorVal, PAPER.majorLine, 1.3);
          const subs = m === 1 ? 10 : 5;
          for (let s = 1; s < subs; s++) {
            const subVal = majorVal + ((nextVal - majorVal) * s) / subs;
            const isMid = subs === 10 && s === 5;
            drawHLine(subVal, isMid ? PAPER.midLine : PAPER.minorLine, isMid ? 0.85 : 0.5);
          }
        }
      }
    }

    _drawAxes(ctx, data) {
      const pr = this.plotRect;
      ctx.strokeStyle = PAPER.axisLine;
      ctx.fillStyle = PAPER.text;
      ctx.lineWidth = 1.6;

      // Outer border of graph paper
      ctx.strokeRect(pr.x, pr.y, pr.w, pr.h);

      // For phasor mode, draw internal X=0 and Y=0 axes
      if (this.type === 'phasor') {
        const ox = this.valToPxX(0);
        const oy = this.valToPxY(0);
        ctx.save();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pr.x, oy);
        ctx.lineTo(pr.x + pr.w, oy);
        ctx.moveTo(ox, pr.y);
        ctx.lineTo(ox, pr.y + pr.h);
        ctx.stroke();
        ctx.restore();
      }

      // X-axis tick labels
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let i = 0; i <= this.axisX.majors; i++) {
        const px = pr.x + (i / this.axisX.majors) * pr.w;
        let label = '';
        if (this.axisX.hasBreak && i === 0) {
          label = '0';
        } else {
          const val = M.majorPosToValue(i, this.axisX);
          label = M.fmt(val, 3);
        }
        ctx.fillStyle = PAPER.text;
        ctx.fillText(label, px, pr.y + pr.h + 7);
      }

      // Break X zigzag symbol between major 0 and major 1
      if (this.axisX.hasBreak) {
        const x0 = pr.x;
        const x1 = pr.x + (1 / this.axisX.majors) * pr.w;
        const xm = (x0 + x1) / 2;
        const yBase = pr.y + pr.h;
        ctx.save();
        ctx.fillStyle = PAPER.bg;
        ctx.fillRect(xm - 9, yBase - 6, 18, 12);
        ctx.strokeStyle = PAPER.axisLine;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(xm - 10, yBase);
        ctx.lineTo(xm - 5, yBase - 6);
        ctx.lineTo(xm, yBase + 6);
        ctx.lineTo(xm + 5, yBase - 6);
        ctx.lineTo(xm + 10, yBase);
        ctx.stroke();
        ctx.restore();
      }

      // Y-axis tick labels
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      if (this.axisY.isLog) {
        const ticks = this._getLogMajorTicks();
        let lastPy = Infinity;
        for (const t of ticks) {
          const py = this.valToPxY(t);
          if (Math.abs(lastPy - py) < 12) continue;
          ctx.fillStyle = PAPER.text;
          ctx.fillText(M.fmt(t, 3), pr.x - 8, py);
          lastPy = py;
        }
      } else {
        for (let i = 0; i <= this.axisY.majors; i++) {
          const py = pr.y + pr.h - (i / this.axisY.majors) * pr.h;
          let label = '';
          if (this.axisY.hasBreak && i === 0) {
            label = '0';
          } else {
            const val = M.majorPosToValue(i, this.axisY);
            label = M.fmt(val, 3);
          }
          ctx.fillStyle = PAPER.text;
          ctx.fillText(label, pr.x - 8, py);
        }

        // Break Y zigzag symbol between major 0 and major 1
        if (this.axisY.hasBreak) {
          const y0 = pr.y + pr.h;
          const y1 = pr.y + pr.h - (1 / this.axisY.majors) * pr.h;
          const ym = (y0 + y1) / 2;
          const xBase = pr.x;
          ctx.save();
          ctx.fillStyle = PAPER.bg;
          ctx.fillRect(xBase - 7, ym - 9, 14, 18);
          ctx.strokeStyle = PAPER.axisLine;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(xBase, ym + 10);
          ctx.lineTo(xBase - 6, ym + 5);
          ctx.lineTo(xBase + 6, ym);
          ctx.lineTo(xBase - 6, ym - 5);
          ctx.lineTo(xBase, ym - 10);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Axis Titles
      ctx.font = '600 12.5px "IBM Plex Sans Thai", sans-serif';
      ctx.fillStyle = PAPER.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(data.xLabel || 'X', pr.x + pr.w / 2, pr.cssH - 6);

      ctx.save();
      ctx.translate(16, pr.y + pr.h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(data.yLabel || 'Y', 0, 0);
      ctx.restore();
    }

    _drawHeaderAndScale(ctx, data) {
      const pr = this.plotRect;
      ctx.font = '700 13.5px "IBM Plex Sans Thai", sans-serif';
      ctx.fillStyle = PAPER.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(data.title || '', pr.x, 10);

      const scaleText = this._getScaleText(data);
      ctx.font = '500 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = PAPER.mutedText;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(scaleText, pr.x + pr.w, 12);
    }

    _getScaleText(data) {
      const xUnit = data.xUnit || '';
      const yUnit = data.yUnit || '';
      if (this.type === 'phasor') {
        return `Scale (1:1): 1 ช่องใหญ่ = ${M.fmt(this.axisX.step, 3)} ${xUnit}`;
      }
      if (this.axisY.isLog) {
        return `Scale: X 1 ช่องใหญ่ = ${M.fmt(this.axisX.step, 3)} ${xUnit} | Y = Semi-Log (${this.axisY.logMin}–${this.axisY.logMax} ${yUnit})`;
      }
      return `Scale: X 1 ช่องใหญ่ = ${M.fmt(this.axisX.step, 3)} ${xUnit} | Y 1 ช่องใหญ่ = ${M.fmt(this.axisY.step, 3)} ${yUnit}`;
    }

    _drawPolygon(ctx, poly) {
      if (!poly.points || poly.points.length < 3) return;
      ctx.save();
      ctx.beginPath();
      poly.points.forEach((p, idx) => {
        const px = this.valToPxX(p.x);
        const py = this.valToPxY(p.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = poly.fill || 'rgba(37, 99, 235, 0.16)';
      ctx.fill();
      if (poly.stroke) {
        ctx.strokeStyle = poly.stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }

    _resolveCoord(v, axis) {
      if (v === 'min') return axis.isLog ? axis.logMin : axis.min;
      if (v === 'max') return axis.isLog ? axis.logMax : axis.max;
      return v;
    }

    _drawGuide(ctx, g) {
      ctx.save();
      ctx.strokeStyle = g.color || '#64748b';
      ctx.lineWidth = g.width || 1.4;
      if (g.dash) ctx.setLineDash(g.dash);
      const x1 = this._resolveCoord(g.x1, this.axisX);
      const y1 = this._resolveCoord(g.y1, this.axisY);
      const x2 = this._resolveCoord(g.x2, this.axisX);
      const y2 = this._resolveCoord(g.y2, this.axisY);
      ctx.beginPath();
      ctx.moveTo(this.valToPxX(x1), this.valToPxY(y1));
      ctx.lineTo(this.valToPxX(x2), this.valToPxY(y2));
      ctx.stroke();

      if (g.label) {
        ctx.setLineDash([]);
        ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif';
        ctx.fillStyle = g.color || '#334155';
        const lx = this.valToPxX(g.lx !== undefined ? this._resolveCoord(g.lx, this.axisX) : (x1 + x2) / 2);
        const ly = this.valToPxY(g.ly !== undefined ? this._resolveCoord(g.ly, this.axisY) : (y1 + y2) / 2);
        ctx.fillText(g.label, lx + 5, ly - 5);
      }
      ctx.restore();
    }

    _drawSeries(ctx, s) {
      const validPts = (s.points || []).filter((p) => {
        if (!M.isNum(p.x) || !M.isNum(p.y)) return false;
        if (this.axisY.isLog && p.y <= 0) return false;
        return true;
      });
      if (!validPts.length) return;

      const color = s.color || '#1d4ed8';

      // Draw line / curve / regression
      if (s.mode === 'linear' && validPts.length >= 2) {
        if (this.axisY.isLog) {
          const logPts = validPts.map((p) => ({ x: p.x, y: Math.log(p.y) }));
          const reg = M.linearRegression(logPts);
          if (M.isNum(reg.slope)) {
            const xMin = Math.min(...validPts.map((p) => p.x));
            const xMax = Math.max(...validPts.map((p) => p.x));
            const y1 = Math.exp(reg.predict(xMin));
            const y2 = Math.exp(reg.predict(xMax));
            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineWidth = s.lineWidth || 2.1;
            ctx.beginPath();
            ctx.moveTo(this.valToPxX(xMin), this.valToPxY(y1));
            ctx.lineTo(this.valToPxX(xMax), this.valToPxY(y2));
            ctx.stroke();
            ctx.restore();
          }
        } else {
          const reg = M.linearRegression(validPts);
          if (M.isNum(reg.slope)) {
            const xMin = s.extendToZero ? 0 : Math.min(...validPts.map((p) => p.x));
            const xMax = Math.max(...validPts.map((p) => p.x));
            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineWidth = s.lineWidth || 2.1;
            ctx.beginPath();
            ctx.moveTo(this.valToPxX(xMin), this.valToPxY(reg.predict(xMin)));
            ctx.lineTo(this.valToPxX(xMax), this.valToPxY(reg.predict(xMax)));
            ctx.stroke();
            ctx.restore();
          }
        }
      } else if (s.mode === 'smooth' && validPts.length >= 2) {
        const sampled = M.sampleMonotoneSpline(validPts, 16);
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = s.lineWidth || 2.1;
        ctx.beginPath();
        sampled.forEach((p, idx) => {
          const px = this.valToPxX(p.x);
          const py = this.valToPxY(p.y);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      } else if (s.mode === 'polyline' && validPts.length >= 2) {
        const sorted = validPts.slice().sort((a, b) => a.x - b.x);
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = s.lineWidth || 2;
        ctx.beginPath();
        sorted.forEach((p, idx) => {
          const px = this.valToPxX(p.x);
          const py = this.valToPxY(p.y);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      }

      // Draw scatter markers
      if (s.showPoints !== false) {
        const shape = s.shape || 'circle';
        for (let i = 0; i < validPts.length; i++) {
          const p = validPts[i];
          const px = this.valToPxX(p.x);
          const py = this.valToPxY(p.y);
          this._drawMarker(ctx, px, py, shape, color, s.pointRadius || 4.5);
          this.hitPoints.push({
            px,
            py,
            x: p.x,
            y: p.y,
            label: p.label || `${s.name || 'Data'} #${i + 1}`,
            color
          });
        }
      }
    }

    _drawSpecialPoint(ctx, sp) {
      if (!M.isNum(sp.x) || !M.isNum(sp.y)) return;
      if (this.axisY.isLog && sp.y <= 0) return;
      const px = this.valToPxX(sp.x);
      const py = this.valToPxY(sp.y);
      const color = sp.color || '#dc2626';

      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = color;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      if (sp.label) {
        ctx.font = '700 11.5px "IBM Plex Sans Thai", sans-serif';
        const offsetX = sp.dx !== undefined ? sp.dx : 8;
        const offsetY = sp.dy !== undefined ? sp.dy : -10;
        const textW = ctx.measureText(sp.label).width;
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.fillRect(px + offsetX - 3, py + offsetY - 12, textW + 6, 16);
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(sp.label, px + offsetX, py + offsetY + 2);
      }
      ctx.restore();

      this.hitPoints.push({
        px,
        py,
        x: sp.x,
        y: sp.y,
        label: sp.tooltipLabel || sp.label || 'จุดสำคัญ',
        color,
        special: true
      });
    }

    _drawPhasors(ctx, data) {
      const vectors = data.vectors || [];
      for (const v of vectors) {
        const x0 = v.x0 || 0, y0 = v.y0 || 0;
        const x1 = v.x1 || 0, y1 = v.y1 || 0;
        const px0 = this.valToPxX(x0);
        const py0 = this.valToPxY(y0);
        const px1 = this.valToPxX(x1);
        const py1 = this.valToPxY(y1);
        const color = v.color || '#1d4ed8';

        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = v.width || 2.4;
        if (v.dash) ctx.setLineDash(v.dash);

        ctx.beginPath();
        ctx.moveTo(px0, py0);
        ctx.lineTo(px1, py1);
        ctx.stroke();

        // Arrowhead
        if (v.arrow !== false && Math.hypot(px1 - px0, py1 - py0) > 6) {
          ctx.setLineDash([]);
          const angle = Math.atan2(py1 - py0, px1 - px0);
          const headLen = 10;
          ctx.beginPath();
          ctx.moveTo(px1, py1);
          ctx.lineTo(px1 - headLen * Math.cos(angle - Math.PI / 6), py1 - headLen * Math.sin(angle - Math.PI / 6));
          ctx.lineTo(px1 - headLen * Math.cos(angle + Math.PI / 6), py1 - headLen * Math.sin(angle + Math.PI / 6));
          ctx.closePath();
          ctx.fill();
        }

        // Vector label
        if (v.label) {
          ctx.setLineDash([]);
          ctx.font = '700 12px "IBM Plex Sans Thai", sans-serif';
          const mx = v.labelAtTip ? px1 : (px0 + px1) / 2;
          const my = v.labelAtTip ? py1 : (py0 + py1) / 2;
          const dx = v.dx !== undefined ? v.dx : 7;
          const dy = v.dy !== undefined ? v.dy : -7;
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          const tw = ctx.measureText(v.label).width;
          ctx.fillRect(mx + dx - 2, my + dy - 12, tw + 4, 15);
          ctx.fillStyle = color;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'bottom';
          ctx.fillText(v.label, mx + dx, my + dy + 2);
        }
        ctx.restore();

        if (v.arrow !== false) {
          this.hitPoints.push({
            px: px1,
            py: py1,
            x: x1,
            y: y1,
            label: v.label || 'Vector',
            color,
            special: true
          });
        }
      }

      // Optional angle arc
      if (data.angleArc && M.isNum(data.angleArc.rad) && Math.abs(data.angleArc.rad) > 0.01) {
        const ox = this.valToPxX(0);
        const oy = this.valToPxY(0);
        const r = 34;
        const rad = data.angleArc.rad; // math angle (+CCW), canvas angle is -rad
        ctx.save();
        ctx.strokeStyle = data.angleArc.color || '#dc2626';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, -rad, rad > 0);
        ctx.stroke();
        ctx.font = '700 11.5px "JetBrains Mono", monospace';
        ctx.fillStyle = data.angleArc.color || '#dc2626';
        const midA = -rad / 2;
        ctx.fillText(
          data.angleArc.label || `φ = ${(rad * 180 / Math.PI).toFixed(1)}°`,
          ox + (r + 8) * Math.cos(midA),
          oy + (r + 8) * Math.sin(midA) + 4
        );
        ctx.restore();
      }
    }

    _drawMarker(ctx, px, py, shape, color, r) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (shape === 'square') {
        ctx.rect(px - r, py - r, r * 2, r * 2);
      } else if (shape === 'triangle') {
        ctx.moveTo(px, py - r - 1);
        ctx.lineTo(px + r + 1, py + r);
        ctx.lineTo(px - r - 1, py + r);
        ctx.closePath();
      } else if (shape === 'diamond') {
        ctx.moveTo(px, py - r - 1);
        ctx.lineTo(px + r + 1, py);
        ctx.lineTo(px, py + r + 1);
        ctx.lineTo(px - r - 1, py);
        ctx.closePath();
      } else {
        ctx.arc(px, py, r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawLegend(ctx, data) {
      const items = (data.series || []).filter((s) => s.name && s.showInLegend !== false);
      if (items.length <= 1) return;
      const pr = this.plotRect;
      ctx.save();
      ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif';
      const padX = 10;
      const rowH = 17;
      let maxW = 0;
      for (const it of items) {
        maxW = Math.max(maxW, ctx.measureText(it.name).width);
      }
      const boxW = maxW + 30;
      const boxH = items.length * rowH + 10;
      const bx = data.legendPos === 'bottom-right' ? pr.x + pr.w - boxW - 10 : pr.x + 10;
      const by = data.legendPos === 'bottom-right' ? pr.y + pr.h - boxH - 10 : pr.y + 10;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeRect(bx, by, boxW, boxH);

      items.forEach((it, idx) => {
        const y = by + 13 + idx * rowH;
        this._drawMarker(ctx, bx + 11, y - 3, it.shape || 'circle', it.color || '#1d4ed8', 4);
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.name, bx + padX + 12, y - 3);
      });
      ctx.restore();
    }

    _drawCrosshair(ctx, h) {
      const pr = this.plotRect;
      ctx.save();
      ctx.strokeStyle = PAPER.crosshair;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(h.px, pr.y);
      ctx.lineTo(h.px, pr.y + pr.h);
      ctx.moveTo(pr.x, h.py);
      ctx.lineTo(pr.x + pr.w, h.py);
      ctx.stroke();

      if (h.snapPoint) {
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(h.px, h.py, 8.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    _onPointer(e) {
      if (!this.plotRect || !this.lastData) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const pr = this.plotRect;

      if (mx < pr.x || mx > pr.x + pr.w || my < pr.y || my > pr.y + pr.h) {
        this.hoverState = null;
        if (this.tooltipEl) this.tooltipEl.classList.add('hidden');
        this._drawAll(this.lastData);
        return;
      }

      // Snap to closest hitPoint within 14px
      let closest = null;
      let bestDist = 14;
      for (const hp of this.hitPoints) {
        const d = Math.hypot(hp.px - mx, hp.py - my);
        if (d < bestDist) {
          bestDist = d;
          closest = hp;
        }
      }

      const px = closest ? closest.px : mx;
      const py = closest ? closest.py : my;
      const valX = closest ? closest.x : this.pxToValX(mx);
      const valY = closest ? closest.y : this.pxToValY(my);

      this.hoverState = { px, py, snapPoint: closest };
      this._drawAll(this.lastData);

      if (this.tooltipEl) {
        const xUnit = this.lastData.xUnit || '';
        const yUnit = this.lastData.yUnit || '';
        const mpm = this.config.minorPerMajor;
        const gridX = M.describeGridCoord(valX, this.axisX, mpm);
        const gridY = M.describeGridCoord(valY, this.axisY, mpm);
        const title = closest ? closest.label : 'ตำแหน่งบนกระดาษกราฟ';

        this.tooltipEl.innerHTML = `
          <div class="tt-title">${title}</div>
          <div class="tt-row">X: ${M.fmt(valX, 3)} ${xUnit}</div>
          <div class="tt-grid">↳ ${gridX}</div>
          <div class="tt-row">Y: ${M.fmt(valY, 3)} ${yUnit}</div>
          <div class="tt-grid">↳ ${gridY}</div>
        `;
        this.tooltipEl.classList.remove('hidden');
        const tw = this.tooltipEl.offsetWidth || 280;
        const th = this.tooltipEl.offsetHeight || 110;
        let left = e.clientX + 14;
        let top = e.clientY + 14;
        if (left + tw > window.innerWidth - 10) left = e.clientX - tw - 14;
        if (top + th > window.innerHeight - 10) top = e.clientY - th - 14;
        this.tooltipEl.style.left = `${Math.max(8, left)}px`;
        this.tooltipEl.style.top = `${Math.max(8, top)}px`;
      }
    }

    _updateScaleBanner(data) {
      if (!this.scaleEl) return;
      const mpm = this.config.minorPerMajor;
      const breakInfo = [];
      if (this.axisX.hasBreak) breakInfo.push(`Break X (เริ่ม ${M.fmt(this.axisX.firstMajorVal, 3)})`);
      if (this.axisY.hasBreak) breakInfo.push(`Break Y (เริ่ม ${M.fmt(this.axisY.firstMajorVal, 3)})`);
      const rightTag = breakInfo.length ? breakInfo.join(' • ') : `${mpm} ช่องเล็ก/ช่องใหญ่`;
      this.scaleEl.innerHTML = `
        <span>${this._getScaleText(data)}</span>
        <span style="color:#93c5fd;">${rightTag}</span>
      `;
    }

    _updateCoordsTable(data) {
      if (!this.coordsEl) return;
      const mpm = this.config.minorPerMajor;
      const xUnit = data.xUnit || '';
      const yUnit = data.yUnit || '';

      const rows = [];

      // Special points first so students find τ, A, B, F, I, f_o immediately
      for (const sp of data.specialPoints || []) {
        if (!M.isNum(sp.x) || !M.isNum(sp.y)) continue;
        rows.push({
          special: true,
          color: sp.color || '#dc2626',
          label: sp.tooltipLabel || sp.label || 'จุดสำคัญ',
          x: sp.x,
          y: sp.y
        });
      }

      if (this.type === 'phasor') {
        for (const v of data.vectors || []) {
          if (v.arrow === false) continue;
          rows.push({
            special: true,
            color: v.color || '#1d4ed8',
            label: v.label || 'Vector',
            x: v.x1 || 0,
            y: v.y1 || 0
          });
        }
      } else {
        for (const s of data.series || []) {
          if (s.hideInTable) continue;
          (s.points || []).forEach((p, idx) => {
            if (!M.isNum(p.x) || !M.isNum(p.y)) return;
            if (this.axisY.isLog && p.y <= 0) return;
            rows.push({
              special: false,
              color: s.color || '#1d4ed8',
              label: p.label || `${s.name || 'Data'} #${idx + 1}`,
              x: p.x,
              y: p.y
            });
          });
        }
      }

      if (!rows.length) {
        this.coordsEl.innerHTML = '<div style="padding:10px;color:#64748b;font-size:12px;">ยังไม่มีข้อมูลสำหรับพล็อตกราฟ — กรอกตัวเลขหรือกด "Load Sample Data"</div>';
        return;
      }

      const bodyHtml = rows
        .map((r) => {
          const gx = M.describeGridCoord(r.x, this.axisX, mpm);
          const gy = M.describeGridCoord(r.y, this.axisY, mpm);
          return `
            <tr class="${r.special ? 'special-row' : ''}">
              <td class="label-col"><span class="color-swatch" style="background:${r.color}"></span>${r.label}</td>
              <td>${M.fmt(r.x, 3)} ${xUnit}</td>
              <td>${gx}</td>
              <td>${M.fmt(r.y, 3)} ${yUnit}</td>
              <td>${gy}</td>
            </tr>
          `;
        })
        .join('');

      this.coordsEl.innerHTML = `
        <table class="coords-table">
          <thead>
            <tr>
              <th>จุด / ชุดข้อมูล</th>
              <th>ค่า X จริง</th>
              <th>ตำแหน่งช่องแกน X</th>
              <th>ค่า Y จริง</th>
              <th>ตำแหน่งช่องแกน Y</th>
            </tr>
          </thead>
          <tbody>${bodyHtml}</tbody>
        </table>
      `;
    }
  }

  global.GraphEngine = {
    createGraphCardHTML,
    GraphPaper
  };
})(window);
