/**
 * lab6.js — การทดลอง ฟ-6: วงจร RLC กระแสสลับ & หลอดเรืองแสง
 */
(function (global) {
  'use strict';

  const M = global.MathUtils;
  const G = global.GraphEngine;

  function defaultState() {
    return {
      // Part 1: Series RLC
      R: '',
      L: '',
      Lunit: 'mH', // 'H' | 'mH'
      C: '',
      Cunit: 'uF', // 'F' | 'uF'
      f: '',
      Vsource: '',
      VR: '',
      VL: '',
      VC: '',
      // Part 2: Series Resonance f vs V_R
      p2Rows: Array.from({ length: 9 }, () => ({ f: '', vr: '' })),
      // Part 3: Parallel Resonance f vs V_R
      p3Rows: Array.from({ length: 9 }, () => ({ f: '', vr: '' })),
      // Part 4: Fluorescent Lamp
      f4V: '',
      f4VR: '',
      f4VB: '',
      f4I: '',
      f4r: '',
      f4CosLabel: ''
    };
  }

  function sampleState() {
    // R = 100 Ω, L = 100 mH (0.1 H), C = 1 μF (1e-6 F) -> f_o_theo = 1/(2π√(0.1*1e-6)) ≈ 503.29 Hz
    return {
      R: 100,
      L: 100,
      Lunit: 'mH',
      C: 1.0,
      Cunit: 'uF',
      f: 600,
      Vsource: 10.0,
      VR: 6.72,
      VL: 25.35,
      VC: 17.85,
      p2Rows: [
        { f: 200, vr: 1.45 },
        { f: 300, vr: 2.80 },
        { f: 400, vr: 5.20 },
        { f: 450, vr: 7.45 },
        { f: 500, vr: 9.85 },
        { f: 550, vr: 7.80 },
        { f: 600, vr: 5.85 },
        { f: 700, vr: 3.70 },
        { f: 800, vr: 2.65 }
      ],
      p3Rows: [
        { f: 200, vr: 6.80 },
        { f: 300, vr: 5.45 },
        { f: 400, vr: 3.60 },
        { f: 450, vr: 2.15 },
        { f: 505, vr: 0.92 },
        { f: 550, vr: 2.05 },
        { f: 600, vr: 3.45 },
        { f: 700, vr: 5.25 },
        { f: 800, vr: 6.40 }
      ],
      f4V: 220,
      f4VR: 104,
      f4VB: 172,
      f4I: 0.36,
      f4r: 42,
      f4CosLabel: 0.55
    };
  }

  function init(container, getState, saveState) {
    let state = Object.assign(defaultState(), getState() || {});
    let gPhasor1, gResSer, gResPar, gBallast, gFluoro;

    function renderShell() {
      container.innerHTML = `
        <div class="lab-toolbar">
          <div>
            <h2>การทดลอง ฟ-6: วงจร RLC กระแสสลับ &amp; หลอดเรืองแสง</h2>
            <p>วิเคราะห์วงจรอนุกรม RLC, กราฟเรโซแนนซ์อนุกรม-ขนาน และแผนภาพเฟสเซอร์ (อัตราส่วน 1:1) ของวงจร RLC และหลอดเรืองแสง</p>
          </div>
          <div class="toolbar-actions">
            <button type="button" class="btn btn-primary" id="lab6-sample">Load Sample Data</button>
            <button type="button" class="btn btn-danger-outline" id="lab6-clear">ล้างข้อมูลแท็บนี้</button>
          </div>
        </div>

        <!-- Part 1: Series RLC -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 1</span> วงจรอนุกรม RLC และ Phasor Diagram (1:1)</h3>
          </div>

          <div class="split-grid">
            <div class="card">
              <div class="card-header"><h3>พารามิเตอร์และค่าที่วัดได้</h3></div>
              <div class="card-body">
                <div class="param-grid">
                  <div class="field">
                    <label>ความต้านทาน R (Ω)</label>
                    <div class="input-group"><input type="number" step="any" id="l6-R" value="${state.R}" /><span class="unit-tag">Ω</span></div>
                  </div>
                  <div class="field">
                    <label>ความเหนี่ยวนำ L</label>
                    <div class="input-group">
                      <input type="number" step="any" id="l6-L" value="${state.L}" />
                      <select id="l6-Lunit">
                        <option value="mH" ${state.Lunit === 'mH' ? 'selected' : ''}>mH</option>
                        <option value="H" ${state.Lunit === 'H' ? 'selected' : ''}>H</option>
                      </select>
                    </div>
                  </div>
                  <div class="field">
                    <label>ความจุไฟฟ้า C</label>
                    <div class="input-group">
                      <input type="number" step="any" id="l6-C" value="${state.C}" />
                      <select id="l6-Cunit">
                        <option value="uF" ${state.Cunit === 'uF' ? 'selected' : ''}>μF</option>
                        <option value="F" ${state.Cunit === 'F' ? 'selected' : ''}>F</option>
                      </select>
                    </div>
                  </div>
                  <div class="field">
                    <label>ความถี่ f (Hz)</label>
                    <div class="input-group"><input type="number" step="any" id="l6-f" value="${state.f}" /><span class="unit-tag">Hz</span></div>
                  </div>
                  <div class="field">
                    <label>V_source (V)</label>
                    <div class="input-group"><input type="number" step="any" id="l6-Vs" value="${state.Vsource}" /><span class="unit-tag">V</span></div>
                  </div>
                  <div class="field">
                    <label>V_R (V)</label>
                    <div class="input-group"><input type="number" step="any" id="l6-VR" value="${state.VR}" /><span class="unit-tag">V</span></div>
                  </div>
                  <div class="field">
                    <label>V_L (V)</label>
                    <div class="input-group"><input type="number" step="any" id="l6-VL" value="${state.VL}" /><span class="unit-tag">V</span></div>
                  </div>
                  <div class="field">
                    <label>V_C (V)</label>
                    <div class="input-group"><input type="number" step="any" id="l6-VC" value="${state.VC}" /><span class="unit-tag">V</span></div>
                  </div>
                </div>

                <div class="results-grid" id="lab6-p1-metrics"></div>

                <div class="formula-box">
                  <strong>สูตรที่ใช้:</strong>
                  <code>V_phasor = √(V_R² + (V_L − V_C)²)</code> &nbsp;|&nbsp;
                  <code>φ = atan2(V_L − V_C, V_R)</code> &nbsp;|&nbsp;
                  <code>X_L = 2πfL</code>, <code>X_C = 1/(2πfC)</code> &nbsp;|&nbsp;
                  <code>Z = √(R² + (X_L − X_C)²)</code> &nbsp;|&nbsp;
                  <code>P_real = IV cos φ</code>, <code>P_loss = I²R</code>
                </div>
              </div>
            </div>

            <div>
              ${G.createGraphCardHTML('lab6-gPhasor1', 'Phasor Diagram วงจรอนุกรม RLC (อัตราส่วนแกน 1:1)', {
                type: 'phasor', majorX: 10, majorY: 10, minorPerMajor: 10
              })}
            </div>
          </div>
        </div>

        <!-- Part 2 & 3: Series & Parallel Resonance -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 2 &amp; 3</span> ความถี่เรโซแนนซ์ (อนุกรม &amp; ขนาน)</h3>
            <span id="l6-fo-theo-badge" class="save-badge" style="background:#0f172a;color:#fff;">f_o ทฤษฎี = —</span>
          </div>

          <div class="split-grid equal">
            <!-- Part 2 Series -->
            <div>
              <div class="card" style="margin-bottom:14px;">
                <div class="card-header">
                  <h3>ตอนที่ 2: วงจรอนุกรม (หาจุดสูงสุด V_R)</h3>
                  <button type="button" class="btn btn-outline btn-sm" id="l6-add-p2">+ เพิ่มแถว</button>
                </div>
                <div class="card-body">
                  <div class="table-wrap">
                    <table class="data-table">
                      <thead><tr><th>#</th><th>ความถี่ f (Hz)</th><th>V_R (V)</th><th>ลบ</th></tr></thead>
                      <tbody id="lab6-p2-tbody"></tbody>
                    </table>
                  </div>
                  <div class="results-grid" id="lab6-p2-metrics"></div>
                </div>
              </div>
              ${G.createGraphCardHTML('lab6-gResSer', 'กราฟตอนที่ 2: เรโซแนนซ์อนุกรม V_R vs f', {
                type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'auto', breakY: 'off'
              })}
            </div>

            <!-- Part 3 Parallel -->
            <div>
              <div class="card" style="margin-bottom:14px;">
                <div class="card-header">
                  <h3>ตอนที่ 3: วงจรขนาน (หาจุดต่ำสุด V_R)</h3>
                  <button type="button" class="btn btn-outline btn-sm" id="l6-add-p3">+ เพิ่มแถว</button>
                </div>
                <div class="card-body">
                  <div class="table-wrap">
                    <table class="data-table">
                      <thead><tr><th>#</th><th>ความถี่ f (Hz)</th><th>V_R (V)</th><th>ลบ</th></tr></thead>
                      <tbody id="lab6-p3-tbody"></tbody>
                    </table>
                  </div>
                  <div class="results-grid" id="lab6-p3-metrics"></div>
                </div>
              </div>
              ${G.createGraphCardHTML('lab6-gResPar', 'กราฟตอนที่ 3: เรโซแนนซ์ขนาน V_R vs f', {
                type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'auto', breakY: 'off'
              })}
            </div>
          </div>
        </div>

        <!-- Part 4: Fluorescent Lamp -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 4</span> วงจรหลอดเรืองแสง (Fluorescent Lamp)</h3>
          </div>

          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><h3>พารามิเตอร์วงจรหลอดเรืองแสง</h3></div>
            <div class="card-body">
              <div class="param-grid">
                <div class="field"><label>แรงดันรวม V (V)</label><input type="number" step="any" id="l6-f4V" value="${state.f4V}" /></div>
                <div class="field"><label>แรงดันคร่อมหลอด V_R (V)</label><input type="number" step="any" id="l6-f4VR" value="${state.f4VR}" /></div>
                <div class="field"><label>แรงดันคร่อมบัลลาสต์ V_B (V)</label><input type="number" step="any" id="l6-f4VB" value="${state.f4VB}" /></div>
                <div class="field"><label>กระแสไฟฟ้า I (A)</label><input type="number" step="any" id="l6-f4I" value="${state.f4I}" /></div>
                <div class="field"><label>ความต้านทานบัลลาสต์ r (Ω)</label><input type="number" step="any" id="l6-f4r" value="${state.f4r}" /></div>
                <div class="field"><label>cos φ (ตามฉลาก)</label><input type="number" step="any" id="l6-f4Cos" value="${state.f4CosLabel}" /></div>
              </div>
              <div class="results-grid" id="lab6-p4-metrics"></div>
              <div class="formula-box">
                <strong>สูตรที่ใช้:</strong>
                <code>V_r = I · r</code> &nbsp;|&nbsp;
                <code>V_L = √(V_B² − V_r²)</code> &nbsp;|&nbsp;
                <code>φ = atan2(V_L, V_R + V_r)</code> &nbsp;|&nbsp;
                <code>cos φ = (V_R + V_r) / √((V_R + V_r)² + V_L²)</code> &nbsp;|&nbsp;
                <code>P = I · V · cos φ</code>
              </div>
            </div>
          </div>

          <div class="split-grid equal">
            ${G.createGraphCardHTML('lab6-gBallast', 'Phasor Diagram (1): บัลลาสต์ (V_r, V_L, V_B) [1:1]', {
              type: 'phasor', majorX: 10, majorY: 10, minorPerMajor: 10
            })}
            ${G.createGraphCardHTML('lab6-gFluoro', 'Phasor Diagram (2): วงจรรวม (V_R + V_r, V_L, V) [1:1]', {
              type: 'phasor', majorX: 10, majorY: 10, minorPerMajor: 10
            })}
          </div>
        </div>
      `;

      gPhasor1 = new G.GraphPaper('lab6-gPhasor1', { type: 'phasor', majorX: 10, majorY: 10, minorPerMajor: 10 });
      gResSer = new G.GraphPaper('lab6-gResSer', { type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'auto', breakY: 'off' });
      gResPar = new G.GraphPaper('lab6-gResPar', { type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'auto', breakY: 'off' });
      gBallast = new G.GraphPaper('lab6-gBallast', { type: 'phasor', majorX: 10, majorY: 10, minorPerMajor: 10 });
      gFluoro = new G.GraphPaper('lab6-gFluoro', { type: 'phasor', majorX: 10, majorY: 10, minorPerMajor: 10 });

      bindEvents();
      populateResTables();
      recalc();
    }

    function bindEvents() {
      document.getElementById('lab6-sample').addEventListener('click', () => {
        state = sampleState();
        syncParams();
        populateResTables();
        recalc();
        saveState(state);
      });

      document.getElementById('lab6-clear').addEventListener('click', () => {
        state = defaultState();
        syncParams();
        populateResTables();
        recalc();
        saveState(state);
      });

      const paramBinds = [
        ['l6-R', 'R'], ['l6-L', 'L'], ['l6-C', 'C'], ['l6-f', 'f'],
        ['l6-Vs', 'Vsource'], ['l6-VR', 'VR'], ['l6-VL', 'VL'], ['l6-VC', 'VC'],
        ['l6-f4V', 'f4V'], ['l6-f4VR', 'f4VR'], ['l6-f4VB', 'f4VB'],
        ['l6-f4I', 'f4I'], ['l6-f4r', 'f4r'], ['l6-f4Cos', 'f4CosLabel']
      ];
      paramBinds.forEach(([id, k]) => {
        document.getElementById(id).addEventListener('input', (e) => {
          state[k] = e.target.value;
          recalc();
          saveState(state);
        });
      });

      ['l6-Lunit', 'l6-Cunit'].forEach((id) => {
        document.getElementById(id).addEventListener('change', (e) => {
          const k = id === 'l6-Lunit' ? 'Lunit' : 'Cunit';
          state[k] = e.target.value;
          recalc();
          saveState(state);
        });
      });

      document.getElementById('l6-add-p2').addEventListener('click', () => {
        state.p2Rows.push({ f: '', vr: '' });
        populateResTables();
        saveState(state);
      });

      document.getElementById('l6-add-p3').addEventListener('click', () => {
        state.p3Rows.push({ f: '', vr: '' });
        populateResTables();
        saveState(state);
      });
    }

    function syncParams() {
      const map = {
        'l6-R': state.R, 'l6-L': state.L, 'l6-Lunit': state.Lunit,
        'l6-C': state.C, 'l6-Cunit': state.Cunit, 'l6-f': state.f,
        'l6-Vs': state.Vsource, 'l6-VR': state.VR, 'l6-VL': state.VL, 'l6-VC': state.VC,
        'l6-f4V': state.f4V, 'l6-f4VR': state.f4VR, 'l6-f4VB': state.f4VB,
        'l6-f4I': state.f4I, 'l6-f4r': state.f4r, 'l6-f4Cos': state.f4CosLabel
      };
      Object.entries(map).forEach(([id, v]) => {
        const el = document.getElementById(id);
        if (el) el.value = v;
      });
    }

    function populateResTables() {
      const renderTable = (tbodyId, rowsKey) => {
        const tb = document.getElementById(tbodyId);
        tb.innerHTML = state[rowsKey]
          .map(
            (r, i) => `
            <tr>
              <td class="calc">${i + 1}</td>
              <td><input type="number" step="any" data-rk="${rowsKey}" data-i="${i}" data-k="f" value="${r.f}" /></td>
              <td><input type="number" step="any" data-rk="${rowsKey}" data-i="${i}" data-k="vr" value="${r.vr}" /></td>
              <td><button type="button" class="btn btn-outline btn-sm" data-del="${rowsKey}" data-i="${i}" style="padding:2px 7px;">×</button></td>
            </tr>
          `
          )
          .join('');

        tb.querySelectorAll('input').forEach((inp) => {
          inp.addEventListener('input', () => {
            state[inp.dataset.rk][Number(inp.dataset.i)][inp.dataset.k] = inp.value;
            recalc();
            saveState(state);
          });
        });

        tb.querySelectorAll('button[data-del]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const arr = state[btn.dataset.del];
            if (arr.length > 2) {
              arr.splice(Number(btn.dataset.i), 1);
              populateResTables();
              recalc();
              saveState(state);
            }
          });
        });
      };

      renderTable('lab6-p2-tbody', 'p2Rows');
      renderTable('lab6-p3-tbody', 'p3Rows');
    }

    function recalc() {
      // --- Part 1: Series RLC ---
      const R = M.parseNum(state.R);
      const Lraw = M.parseNum(state.L);
      const L = M.isNum(Lraw) ? (state.Lunit === 'mH' ? Lraw * 1e-3 : Lraw) : NaN;
      const Craw = M.parseNum(state.C);
      const C = M.isNum(Craw) ? (state.Cunit === 'uF' ? Craw * 1e-6 : Craw) : NaN;
      const f = M.parseNum(state.f);
      const Vs = M.parseNum(state.Vsource);
      const VR = M.parseNum(state.VR);
      const VL = M.parseNum(state.VL);
      const VC = M.parseNum(state.VC);

      const VL_VC = M.isNum(VL) && M.isNum(VC) ? VL - VC : NaN;
      const Vphasor = M.isNum(VR) && M.isNum(VL_VC) ? Math.hypot(VR, VL_VC) : NaN;
      const errV = M.percentError(Vphasor, Vs);
      const phiRad = M.isNum(VR) && M.isNum(VL_VC) ? Math.atan2(VL_VC, VR) : NaN;
      const phiDeg = M.isNum(phiRad) ? (phiRad * 180) / Math.PI : NaN;
      const cosPhi = M.isNum(phiRad) ? Math.cos(phiRad) : NaN;

      const XL = M.isNum(f) && M.isNum(L) ? 2 * Math.PI * f * L : NaN;
      const XC = M.isNum(f) && M.isNum(C) && f > 0 && C > 0 ? 1 / (2 * Math.PI * f * C) : NaN;
      const Z_formula = M.isNum(R) && M.isNum(XL) && M.isNum(XC) ? Math.hypot(R, XL - XC) : NaN;

      const I = M.isNum(VR) && M.isNum(R) && R > 0 ? VR / R : NaN;
      const Z_VI = M.isNum(Vs) && M.isNum(I) && I > 0 ? Vs / I : NaN;
      const diffZ = M.percentDiff(Z_formula, Z_VI);

      const Preal = M.isNum(I) && M.isNum(Vs) && M.isNum(cosPhi) ? I * Vs * cosPhi : NaN;
      const Ploss = M.isNum(I) && M.isNum(R) ? I * I * R : NaN;

      document.getElementById('lab6-p1-metrics').innerHTML = `
        <div class="metric-box highlight">
          <div class="metric-label">V_phasor = √(V_R²+(V_L−V_C)²)</div>
          <div class="metric-value">${M.fmt(Vphasor, 2)} V</div>
          <div class="metric-sub">%Err vs V_s = ${M.isNum(errV) ? M.fmtFixed(errV, 2) + '%' : '—'}</div>
        </div>
        <div class="metric-box good">
          <div class="metric-label">มุมเฟส φ และ cos φ</div>
          <div class="metric-value">${M.fmtFixed(phiDeg, 2)}°</div>
          <div class="metric-sub">cos φ = ${M.fmtFixed(cosPhi, 4)}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">X_L และ X_C</div>
          <div class="metric-value">${M.fmt(XL, 1)} / ${M.fmt(XC, 1)} Ω</div>
          <div class="metric-sub">X_L − X_C = ${M.fmt(XL - XC, 1)} Ω</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">Z (สูตร) vs Z (V/I)</div>
          <div class="metric-value">${M.fmt(Z_formula, 1)} / ${M.fmt(Z_VI, 1)} Ω</div>
          <div class="metric-sub">I = ${M.fmt(I * 1000, 2)} mA • %Diff = ${M.isNum(diffZ) ? M.fmtFixed(diffZ, 2) + '%' : '—'}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">กำลังไฟฟ้า P_real / P_loss</div>
          <div class="metric-value">${M.fmt(Preal, 3)} / ${M.fmt(Ploss, 3)} W</div>
          <div class="metric-sub">IV cos φ vs I²R</div>
        </div>
      `;

      // Phasor Diagram 1 (Series RLC)
      const vec1 = [];
      if (M.isNum(VR) && M.isNum(VL) && M.isNum(VC)) {
        vec1.push(
          { x0: 0, y0: 0, x1: VR, y1: 0, color: '#1d4ed8', label: `V_R = ${M.fmt(VR, 2)} V`, labelAtTip: true, dx: 6, dy: 16 },
          { x0: 0, y0: 0, x1: 0, y1: VL, color: '#059669', label: `V_L = ${M.fmt(VL, 2)} V`, labelAtTip: true, dx: 8, dy: 0 },
          { x0: 0, y0: 0, x1: 0, y1: -VC, color: '#d97706', label: `V_C = ${M.fmt(VC, 2)} V`, labelAtTip: true, dx: 8, dy: 4 },
          { x0: 0, y0: 0, x1: 0, y1: VL_VC, color: '#7c3aed', width: 2.8, label: `V_L−V_C = ${M.fmt(VL_VC, 2)} V`, labelAtTip: true, dx: 8, dy: -4 },
          // Dashed projection lines
          { x0: VR, y0: 0, x1: VR, y1: VL_VC, color: '#94a3b8', width: 1.3, dash: [5, 4], arrow: false },
          { x0: 0, y0: VL_VC, x1: VR, y1: VL_VC, color: '#94a3b8', width: 1.3, dash: [5, 4], arrow: false },
          // Resultant V_phasor
          { x0: 0, y0: 0, x1: VR, y1: VL_VC, color: '#dc2626', width: 3, label: `V รวม = ${M.fmt(Vphasor, 2)} V`, labelAtTip: true, dx: 8, dy: -6 }
        );
      }

      gPhasor1.render({
        title: 'Phasor Diagram: วงจรอนุกรม RLC (1:1)',
        exportName: 'CMU_Lab6_Part1_Phasor_RLC',
        xLabel: 'แกนจริง V_R (V)',
        yLabel: 'แกนจินตภาพ V_L, V_C (V)',
        xUnit: 'V',
        yUnit: 'V',
        vectors: vec1,
        angleArc: M.isNum(phiRad) ? { rad: phiRad, color: '#dc2626', label: `φ = ${M.fmtFixed(phiDeg, 1)}°` } : null
      });

      // --- Part 2 & 3: Resonance ---
      const foTheo = M.isNum(L) && M.isNum(C) && L > 0 && C > 0 ? 1 / (2 * Math.PI * Math.sqrt(L * C)) : NaN;
      document.getElementById('l6-fo-theo-badge').textContent = `f_o ทฤษฎี = ${M.fmt(foTheo, 2)} Hz`;

      // Part 2 Series (Max V_R)
      const p2Pts = state.p2Rows
        .map((r) => ({ x: M.parseNum(r.f), y: M.parseNum(r.vr) }))
        .filter((p) => M.isNum(p.x) && M.isNum(p.y))
        .sort((a, b) => a.x - b.x);

      let peakSer = null;
      for (const p of p2Pts) {
        if (!peakSer || p.y > peakSer.y) peakSer = p;
      }
      const errFoSer = peakSer ? M.percentError(peakSer.x, foTheo) : NaN;

      document.getElementById('lab6-p2-metrics').innerHTML = `
        <div class="metric-box highlight">
          <div class="metric-label">f_o จากกราฟอนุกรม (จุดสูงสุด)</div>
          <div class="metric-value">${peakSer ? M.fmt(peakSer.x, 1) + ' Hz' : '—'}</div>
          <div class="metric-sub">V_R max = ${peakSer ? M.fmt(peakSer.y, 2) + ' V' : '—'}</div>
        </div>
        <div class="metric-box good">
          <div class="metric-label">% Error เทียบ f_o ทฤษฎี</div>
          <div class="metric-value">${M.isNum(errFoSer) ? M.fmtFixed(errFoSer, 2) + '%' : '—'}</div>
          <div class="metric-sub">f_o ทฤษฎี = ${M.fmt(foTheo, 2)} Hz</div>
        </div>
      `;

      gResSer.render({
        title: 'กราฟเรโซแนนซ์อนุกรม: V_R vs f',
        exportName: 'CMU_Lab6_Part2_Series_Resonance',
        xLabel: 'ความถี่ f (Hz)',
        yLabel: 'ความต่างศักย์ V_R (V)',
        xUnit: 'Hz',
        yUnit: 'V',
        forceZeroX: false,
        forceZeroY: true,
        guides: peakSer ? [{ x1: peakSer.x, y1: 'min', x2: peakSer.x, y2: peakSer.y, color: '#dc2626', dash: [5, 4] }] : [],
        specialPoints: peakSer ? [{ x: peakSer.x, y: peakSer.y, color: '#dc2626', label: `f_o = ${M.fmt(peakSer.x, 1)} Hz`, tooltipLabel: 'จุดสูงสุดเรโซแนนซ์อนุกรม (f_o)' }] : [],
        series: [{ name: 'V_R (อนุกรม)', points: p2Pts, mode: 'smooth', color: '#1d4ed8', shape: 'circle' }]
      });

      // Part 3 Parallel (Min V_R)
      const p3Pts = state.p3Rows
        .map((r) => ({ x: M.parseNum(r.f), y: M.parseNum(r.vr) }))
        .filter((p) => M.isNum(p.x) && M.isNum(p.y))
        .sort((a, b) => a.x - b.x);

      let dipPar = null;
      for (const p of p3Pts) {
        if (!dipPar || p.y < dipPar.y) dipPar = p;
      }
      const errFoPar = dipPar ? M.percentError(dipPar.x, foTheo) : NaN;

      document.getElementById('lab6-p3-metrics').innerHTML = `
        <div class="metric-box highlight">
          <div class="metric-label">f_o จากกราฟขนาน (จุดต่ำสุด)</div>
          <div class="metric-value">${dipPar ? M.fmt(dipPar.x, 1) + ' Hz' : '—'}</div>
          <div class="metric-sub">V_R min = ${dipPar ? M.fmt(dipPar.y, 2) + ' V' : '—'}</div>
        </div>
        <div class="metric-box good">
          <div class="metric-label">% Error เทียบ f_o ทฤษฎี</div>
          <div class="metric-value">${M.isNum(errFoPar) ? M.fmtFixed(errFoPar, 2) + '%' : '—'}</div>
          <div class="metric-sub">f_o ทฤษฎี = ${M.fmt(foTheo, 2)} Hz</div>
        </div>
      `;

      gResPar.render({
        title: 'กราฟเรโซแนนซ์ขนาน: V_R vs f',
        exportName: 'CMU_Lab6_Part3_Parallel_Resonance',
        xLabel: 'ความถี่ f (Hz)',
        yLabel: 'ความต่างศักย์ V_R (V)',
        xUnit: 'Hz',
        yUnit: 'V',
        forceZeroX: false,
        forceZeroY: true,
        guides: dipPar ? [{ x1: dipPar.x, y1: 'min', x2: dipPar.x, y2: dipPar.y, color: '#dc2626', dash: [5, 4] }] : [],
        specialPoints: dipPar ? [{ x: dipPar.x, y: dipPar.y, color: '#dc2626', label: `f_o = ${M.fmt(dipPar.x, 1)} Hz`, tooltipLabel: 'จุดต่ำสุดเรโซแนนซ์ขนาน (f_o)', dy: -14 }] : [],
        series: [{ name: 'V_R (ขนาน)', points: p3Pts, mode: 'smooth', color: '#059669', shape: 'square' }]
      });

      // --- Part 4: Fluorescent Lamp ---
      const V4 = M.parseNum(state.f4V);
      const VR4 = M.parseNum(state.f4VR);
      const VB4 = M.parseNum(state.f4VB);
      const I4 = M.parseNum(state.f4I);
      const r4 = M.parseNum(state.f4r);
      const cosLabel = M.parseNum(state.f4CosLabel);

      const Vr4 = M.isNum(I4) && M.isNum(r4) ? I4 * r4 : NaN;
      const VL4 = M.isNum(VB4) && M.isNum(Vr4) && VB4 >= Vr4 ? Math.sqrt(VB4 * VB4 - Vr4 * Vr4) : NaN;
      const VR_plus_Vr = M.isNum(VR4) && M.isNum(Vr4) ? VR4 + Vr4 : NaN;
      const Vtotal_phasor = M.isNum(VR_plus_Vr) && M.isNum(VL4) ? Math.hypot(VR_plus_Vr, VL4) : NaN;

      const phi4Rad = M.isNum(VR_plus_Vr) && M.isNum(VL4) ? Math.atan2(VL4, VR_plus_Vr) : NaN;
      const phi4Deg = M.isNum(phi4Rad) ? (phi4Rad * 180) / Math.PI : NaN;
      const cosPhi4 = M.isNum(phi4Rad) ? Math.cos(phi4Rad) : NaN;
      const errCos = M.percentError(cosPhi4, cosLabel);
      const P4 = M.isNum(I4) && M.isNum(V4) && M.isNum(cosPhi4) ? I4 * V4 * cosPhi4 : NaN;

      const phiBallastRad = M.isNum(Vr4) && M.isNum(VL4) ? Math.atan2(VL4, Vr4) : NaN;
      const phiBallastDeg = M.isNum(phiBallastRad) ? (phiBallastRad * 180) / Math.PI : NaN;

      document.getElementById('lab6-p4-metrics').innerHTML = `
        <div class="metric-box highlight">
          <div class="metric-label">V_r = Ir และ V_L = √(V_B²−V_r²)</div>
          <div class="metric-value">${M.fmt(Vr4, 2)} V / ${M.fmt(VL4, 2)} V</div>
          <div class="metric-sub">V_R + V_r = ${M.fmt(VR_plus_Vr, 2)} V</div>
        </div>
        <div class="metric-box good">
          <div class="metric-label">มุมเฟส φ และ cos φ (คำนวณ)</div>
          <div class="metric-value">${M.fmtFixed(phi4Deg, 2)}° / ${M.fmtFixed(cosPhi4, 4)}</div>
          <div class="metric-sub">%Err เทียบฉลาก = ${M.isNum(errCos) ? M.fmtFixed(errCos, 2) + '%' : '—'}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">กำลังไฟฟ้าจริง P = IV cos φ</div>
          <div class="metric-value">${M.fmt(P4, 2)} W</div>
          <div class="metric-sub">V เฟสเซอร์รวม = ${M.fmt(Vtotal_phasor, 1)} V</div>
        </div>
      `;

      // Phasor (1): Ballast (V_r, V_L, V_B)
      const vecB = [];
      if (M.isNum(Vr4) && M.isNum(VL4)) {
        vecB.push(
          { x0: 0, y0: 0, x1: Vr4, y1: 0, color: '#1d4ed8', label: `V_r = ${M.fmt(Vr4, 1)} V`, labelAtTip: true, dx: 6, dy: 16 },
          { x0: 0, y0: 0, x1: 0, y1: VL4, color: '#059669', label: `V_L = ${M.fmt(VL4, 1)} V`, labelAtTip: true, dx: 8, dy: 0 },
          { x0: Vr4, y0: 0, x1: Vr4, y1: VL4, color: '#94a3b8', width: 1.3, dash: [5, 4], arrow: false },
          { x0: 0, y0: VL4, x1: Vr4, y1: VL4, color: '#94a3b8', width: 1.3, dash: [5, 4], arrow: false },
          { x0: 0, y0: 0, x1: Vr4, y1: VL4, color: '#dc2626', width: 3, label: `V_B = ${M.fmt(VB4, 1)} V`, labelAtTip: true, dx: 8, dy: -4 }
        );
      }
      gBallast.render({
        title: 'Phasor (1): บัลลาสต์ (V_r, V_L, V_B)',
        exportName: 'CMU_Lab6_Part4_Phasor_Ballast',
        xLabel: 'V_r (V)',
        yLabel: 'V_L (V)',
        xUnit: 'V',
        yUnit: 'V',
        vectors: vecB,
        angleArc: M.isNum(phiBallastRad) ? { rad: phiBallastRad, color: '#dc2626', label: `φ_B = ${M.fmtFixed(phiBallastDeg, 1)}°` } : null
      });

      // Phasor (2): Total Circuit (V_R + V_r, V_L, V)
      const vecF = [];
      if (M.isNum(VR4) && M.isNum(Vr4) && M.isNum(VL4)) {
        vecF.push(
          { x0: 0, y0: 0, x1: VR4, y1: 0, color: '#1d4ed8', label: `V_R = ${M.fmt(VR4, 1)} V`, dx: 0, dy: 16 },
          { x0: VR4, y0: 0, x1: VR_plus_Vr, y1: 0, color: '#7c3aed', label: `V_r`, labelAtTip: true, dx: 4, dy: 16 },
          { x0: 0, y0: 0, x1: 0, y1: VL4, color: '#059669', label: `V_L = ${M.fmt(VL4, 1)} V`, labelAtTip: true, dx: 8, dy: 0 },
          { x0: VR_plus_Vr, y0: 0, x1: VR_plus_Vr, y1: VL4, color: '#94a3b8', width: 1.3, dash: [5, 4], arrow: false },
          { x0: 0, y0: VL4, x1: VR_plus_Vr, y1: VL4, color: '#94a3b8', width: 1.3, dash: [5, 4], arrow: false },
          { x0: 0, y0: 0, x1: VR_plus_Vr, y1: VL4, color: '#dc2626', width: 3, label: `V = ${M.fmt(Vtotal_phasor, 1)} V`, labelAtTip: true, dx: 6, dy: -6 }
        );
      }
      gFluoro.render({
        title: 'Phasor (2): วงจรหลอดเรืองแสงรวม (V_R+V_r, V_L, V)',
        exportName: 'CMU_Lab6_Part4_Phasor_Total',
        xLabel: 'V_R + V_r (V)',
        yLabel: 'V_L (V)',
        xUnit: 'V',
        yUnit: 'V',
        vectors: vecF,
        angleArc: M.isNum(phi4Rad) ? { rad: phi4Rad, color: '#dc2626', label: `φ = ${M.fmtFixed(phi4Deg, 1)}°` } : null
      });
    }

    renderShell();
    return {
      refresh: () => {
        [gPhasor1, gResSer, gResPar, gBallast, gFluoro].forEach((g) => g && g.lastData && g.render(g.lastData));
      },
      reset: () => {
        state = defaultState();
        syncParams();
        populateResTables();
        recalc();
        saveState(state);
      }
    };
  }

  global.Lab6 = { init, defaultState, sampleState };
})(window);
