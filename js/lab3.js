/**
 * lab3.js — การทดลอง ฟ-3: การดัดแปลงแกลแวนอมิเตอร์
 */
(function (global) {
  'use strict';

  const M = global.MathUtils;
  const G = global.GraphEngine;

  function defaultState() {
    return {
      p1Rows: [
        { d: 10, i: '', v: '' },
        { d: 20, i: '', v: '' },
        { d: 30, i: '', v: '' },
        { d: 40, i: '', v: '' },
        { d: 50, i: '', v: '' }
      ],
      Imax_mA: 50,
      Rs_exp: '',
      Vmax_V: 1.0,
      Rv_exp: '',
      Vbat: 1.5,
      R_series: '',
      ohmD: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]
    };
  }

  function sampleState() {
    // Typical 50-div galvanometer: I_F = 500 μA, R_m ≈ 120 Ω
    return {
      p1Rows: [
        { d: 10, i: 100, v: 12.1 },
        { d: 20, i: 201, v: 24.0 },
        { d: 30, i: 299, v: 36.2 },
        { d: 40, i: 402, v: 48.1 },
        { d: 50, i: 500, v: 60.0 }
      ],
      Imax_mA: 50,
      Rs_exp: 1.24,
      Vmax_V: 1.0,
      Rv_exp: 1900,
      Vbat: 1.5,
      R_series: 2880,
      ohmD: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]
    };
  }

  function init(container, getState, saveState) {
    let state = Object.assign(defaultState(), getState() || {});
    let gI, gV, gOhm;

    function renderShell() {
      container.innerHTML = `
        <div class="lab-toolbar">
          <div>
            <h2>การทดลอง ฟ-3: การดัดแปลงแกลแวนอมิเตอร์</h2>
            <p>หาสมบัติของแกลแวนอมิเตอร์ (R_m, I_F, ความไวกระแส/ความต่างศักย์) และออกแบบแอมมิเตอร์ โวลต์มิเตอร์ และโอห์มมิเตอร์</p>
          </div>
          <div class="toolbar-actions">
            <button type="button" class="btn btn-primary" id="lab3-sample">Load Sample Data</button>
            <button type="button" class="btn btn-danger-outline" id="lab3-clear">ล้างข้อมูลแท็บนี้</button>
          </div>
        </div>

        <!-- Part 1 -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 1</span> สมบัติของแกลแวนอมิเตอร์</h3>
          </div>

          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><h3>ตารางบันทึกผลตอนที่ 1</h3></div>
            <div class="card-body">
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>สเกล d (ช่อง)</th>
                      <th>กระแส I (μA)</th>
                      <th>ความต่างศักย์ V (mV)</th>
                      <th>R_m = (V / I) × 1000 (Ω)</th>
                    </tr>
                  </thead>
                  <tbody id="lab3-p1-tbody"></tbody>
                </table>
              </div>
              <div class="results-grid" id="lab3-p1-metrics"></div>
              <div class="formula-box">
                <strong>สูตรที่ใช้:</strong>
                <code>R_m = (V_mV / I_μA) × 1000 (Ω)</code> &nbsp;|&nbsp;
                <code>ความไวกระแส = Slope(I vs d) [μA/ช่อง]</code> &nbsp;|&nbsp;
                <code>ความไวความต่างศักย์ = Slope(V vs d) [mV/ช่อง]</code> &nbsp;|&nbsp;
                <code>I_F = กระแสเต็มสเกลที่ d = 50 ช่อง</code>
              </div>
            </div>
          </div>

          <div class="split-grid equal">
            ${G.createGraphCardHTML('lab3-gI', 'กราฟที่ 1: กระแส I (μA) vs จำนวนช่อง d', {
              type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'off', breakY: 'off'
            })}
            ${G.createGraphCardHTML('lab3-gV', 'กราฟที่ 2: ความต่างศักย์ V (mV) vs จำนวนช่อง d', {
              type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'off', breakY: 'off'
            })}
          </div>
        </div>

        <!-- Part 2.1 & 2.2 -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 2.1 – 2.2</span> การดัดแปลงเป็นแอมมิเตอร์และโวลต์มิเตอร์</h3>
          </div>

          <div class="split-grid equal">
            <div class="card">
              <div class="card-header"><h3>2.1 การดัดแปลงเป็นแอมมิเตอร์ (Ammeter)</h3></div>
              <div class="card-body">
                <div class="param-grid">
                  <div class="field">
                    <label>พิสัยกระแสสูงสุด I_max (mA)</label>
                    <div class="input-group">
                      <input type="number" step="any" id="l3-Imax" value="${state.Imax_mA}" />
                      <span class="unit-tag">mA</span>
                    </div>
                  </div>
                  <div class="field">
                    <label>R_S ที่ใช้จริง / วัดได้ (Ω) (ถ้ามี)</label>
                    <div class="input-group">
                      <input type="number" step="any" id="l3-Rs-exp" value="${state.Rs_exp}" placeholder="สำหรับหา %Error" />
                      <span class="unit-tag">Ω</span>
                    </div>
                  </div>
                </div>
                <div class="results-grid" id="lab3-amm-metrics"></div>
                <div class="formula-box">
                  <code>R_S = (I_F · R_m) / (I_max − I_F)</code>
                </div>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><h3>2.2 การดัดแปลงเป็นโวลต์มิเตอร์ (Voltmeter)</h3></div>
              <div class="card-body">
                <div class="param-grid">
                  <div class="field">
                    <label>พิสัยแรงดันสูงสุด V_max (V)</label>
                    <div class="input-group">
                      <input type="number" step="any" id="l3-Vmax" value="${state.Vmax_V}" />
                      <span class="unit-tag">V</span>
                    </div>
                  </div>
                  <div class="field">
                    <label>R_V ที่ใช้จริง / วัดได้ (Ω) (ถ้ามี)</label>
                    <div class="input-group">
                      <input type="number" step="any" id="l3-Rv-exp" value="${state.Rv_exp}" placeholder="สำหรับหา %Error" />
                      <span class="unit-tag">Ω</span>
                    </div>
                  </div>
                </div>
                <div class="results-grid" id="lab3-volt-metrics"></div>
                <div class="formula-box">
                  <code>R_V = (V_max − I_F · R_m) / I_F</code>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Part 2.3 Ohmmeter -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 2.3</span> การดัดแปลงเป็นโอห์มมิเตอร์ (Ohmmeter)</h3>
          </div>

          <div class="split-grid">
            <div class="card">
              <div class="card-header"><h3>พารามิเตอร์และตารางคำนวณ R_x vs d</h3></div>
              <div class="card-body">
                <div class="param-grid">
                  <div class="field">
                    <label>แรงดันถ่านไฟฉาย V_bat (V)</label>
                    <div class="input-group">
                      <input type="number" step="any" id="l3-Vbat" value="${state.Vbat}" />
                      <span class="unit-tag">V</span>
                    </div>
                  </div>
                  <div class="field">
                    <label>ตัวต้านทานจำกัดกระแส R (Ω)</label>
                    <div class="input-group">
                      <input type="number" step="any" id="l3-Rseries" value="${state.R_series}" placeholder="เว้นว่าง = คำนวณอัตโนมัติ" />
                      <span class="unit-tag">Ω</span>
                    </div>
                  </div>
                </div>
                <div id="l3-ohm-note" class="notice notice-info" style="margin-bottom:10px;"></div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>สเกล d (ช่อง)</th>
                        <th>I = I_F·(d/50) (μA)</th>
                        <th>R_x (Ω)</th>
                        <th>R_x (kΩ)</th>
                      </tr>
                    </thead>
                    <tbody id="lab3-ohm-tbody"></tbody>
                  </table>
                </div>
                <div class="formula-box">
                  <strong>สูตรที่ใช้:</strong>
                  <code>I = I_F · (d / 50)</code> &nbsp;|&nbsp;
                  <code>R_x = (V_bat / I) − (R_m + R)</code>
                </div>
              </div>
            </div>

            <div>
              ${G.createGraphCardHTML('lab3-gOhm', 'กราฟที่ 3: โอห์มมิเตอร์ R_x (kΩ) vs จำนวนช่อง d', {
                type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'off', breakY: 'off'
              })}
            </div>
          </div>
        </div>
      `;

      gI = new G.GraphPaper('lab3-gI', { type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'off', breakY: 'off' });
      gV = new G.GraphPaper('lab3-gV', { type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'off', breakY: 'off' });
      gOhm = new G.GraphPaper('lab3-gOhm', { type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'off', breakY: 'off' });

      bindEvents();
      populateP1();
      recalc();
    }

    function bindEvents() {
      document.getElementById('lab3-sample').addEventListener('click', () => {
        state = sampleState();
        syncParams();
        populateP1();
        recalc();
        saveState(state);
      });

      document.getElementById('lab3-clear').addEventListener('click', () => {
        state = defaultState();
        syncParams();
        populateP1();
        recalc();
        saveState(state);
      });

      const binds = [
        ['l3-Imax', 'Imax_mA'],
        ['l3-Rs-exp', 'Rs_exp'],
        ['l3-Vmax', 'Vmax_V'],
        ['l3-Rv-exp', 'Rv_exp'],
        ['l3-Vbat', 'Vbat'],
        ['l3-Rseries', 'R_series']
      ];
      binds.forEach(([id, key]) => {
        document.getElementById(id).addEventListener('input', (e) => {
          state[key] = e.target.value;
          recalc();
          saveState(state);
        });
      });
    }

    function syncParams() {
      document.getElementById('l3-Imax').value = state.Imax_mA;
      document.getElementById('l3-Rs-exp').value = state.Rs_exp;
      document.getElementById('l3-Vmax').value = state.Vmax_V;
      document.getElementById('l3-Rv-exp').value = state.Rv_exp;
      document.getElementById('l3-Vbat').value = state.Vbat;
      document.getElementById('l3-Rseries').value = state.R_series;
    }

    function populateP1() {
      const tb = document.getElementById('lab3-p1-tbody');
      tb.innerHTML = state.p1Rows
        .map(
          (r, i) => `
          <tr>
            <td><input type="number" step="any" data-p1="${i}" data-k="d" value="${r.d}" /></td>
            <td><input type="number" step="any" data-p1="${i}" data-k="i" value="${r.i}" /></td>
            <td><input type="number" step="any" data-p1="${i}" data-k="v" value="${r.v}" /></td>
            <td class="calc" id="l3-rm-${i}">—</td>
          </tr>
        `
        )
        .join('');

      tb.querySelectorAll('input').forEach((inp) => {
        inp.addEventListener('input', () => {
          state.p1Rows[Number(inp.dataset.p1)][inp.dataset.k] = inp.value;
          recalc();
          saveState(state);
        });
      });
    }

    function recalc() {
      const ptsI = [];
      const ptsV = [];
      const rmList = [];
      let iAt50 = NaN;

      state.p1Rows.forEach((r, idx) => {
        const d = M.parseNum(r.d);
        const i = M.parseNum(r.i);
        const v = M.parseNum(r.v);
        const rm = M.isNum(v) && M.isNum(i) && i !== 0 ? (v / i) * 1000 : NaN;
        document.getElementById(`l3-rm-${idx}`).textContent = M.fmt(rm, 2);
        if (M.isNum(rm)) rmList.push(rm);
        if (M.isNum(d) && M.isNum(i)) {
          ptsI.push({ x: d, y: i, label: `d=${d}` });
          if (Math.abs(d - 50) < 1e-6) iAt50 = i;
        }
        if (M.isNum(d) && M.isNum(v)) {
          ptsV.push({ x: d, y: v, label: `d=${d}` });
        }
      });

      const regI = M.linearRegression(ptsI);
      const regV = M.linearRegression(ptsV);
      const Rm_avg = rmList.length ? rmList.reduce((a, b) => a + b, 0) / rmList.length : NaN;
      const IF_uA = M.isNum(iAt50) ? iAt50 : M.isNum(regI.slope) ? regI.predict(50) : NaN;
      const IF_A = M.isNum(IF_uA) ? IF_uA * 1e-6 : NaN;

      document.getElementById('lab3-p1-metrics').innerHTML = `
        <div class="metric-box highlight">
          <div class="metric-label">ความต้านทานภายใน R_m เฉลี่ย</div>
          <div class="metric-value">${M.fmt(Rm_avg, 2)} Ω</div>
          <div class="metric-sub">จาก ${rmList.length} จุด</div>
        </div>
        <div class="metric-box good">
          <div class="metric-label">กระแสเต็มสเกล I_F (ที่ 50 ช่อง)</div>
          <div class="metric-value">${M.fmt(IF_uA, 2)} μA</div>
          <div class="metric-sub">= ${M.fmt(IF_A, 5)} A</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">ความไวกระแส (Slope I vs d)</div>
          <div class="metric-value">${M.fmt(regI.slope, 3)} μA/ช่อง</div>
          <div class="metric-sub">R² = ${M.fmtFixed(regI.r2, 4)}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">ความไวแรงดัน (Slope V vs d)</div>
          <div class="metric-value">${M.fmt(regV.slope, 3)} mV/ช่อง</div>
          <div class="metric-sub">R² = ${M.fmtFixed(regV.r2, 4)}</div>
        </div>
      `;

      gI.render({
        title: 'กราฟกระแส I กับจำนวนช่อง d',
        exportName: 'CMU_Lab3_G1_I_vs_d',
        xLabel: 'จำนวนช่อง d (ช่อง)',
        yLabel: 'กระแสไฟฟ้า I (μA)',
        xUnit: 'ช่อง',
        yUnit: 'μA',
        forceZeroX: true,
        forceZeroY: true,
        series: [{ name: 'I vs d (Best-fit)', points: ptsI, mode: 'linear', extendToZero: true, color: '#1d4ed8', shape: 'circle' }]
      });

      gV.render({
        title: 'กราฟความต่างศักย์ V กับจำนวนช่อง d',
        exportName: 'CMU_Lab3_G2_V_vs_d',
        xLabel: 'จำนวนช่อง d (ช่อง)',
        yLabel: 'ความต่างศักย์ V (mV)',
        xUnit: 'ช่อง',
        yUnit: 'mV',
        forceZeroX: true,
        forceZeroY: true,
        series: [{ name: 'V vs d (Best-fit)', points: ptsV, mode: 'linear', extendToZero: true, color: '#059669', shape: 'square' }]
      });

      // --- Part 2.1 Ammeter ---
      const Imax_A = M.parseNum(state.Imax_mA) * 1e-3;
      const Rs_calc = M.isNum(IF_A) && M.isNum(Rm_avg) && M.isNum(Imax_A) && Imax_A > IF_A
        ? (IF_A * Rm_avg) / (Imax_A - IF_A)
        : NaN;
      const Rs_exp = M.parseNum(state.Rs_exp);
      const errRs = M.percentError(Rs_exp, Rs_calc);

      document.getElementById('lab3-amm-metrics').innerHTML = `
        <div class="metric-box highlight">
          <div class="metric-label">ความต้านทานชันต์ R_S (คำนวณ)</div>
          <div class="metric-value">${M.fmt(Rs_calc, 3)} Ω</div>
          <div class="metric-sub">I_max = ${M.fmt(M.parseNum(state.Imax_mA), 1)} mA</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">% Error ของ R_S</div>
          <div class="metric-value">${M.isNum(errRs) ? M.fmtFixed(errRs, 2) + '%' : '—'}</div>
          <div class="metric-sub">เทียบค่าที่คำนวณได้</div>
        </div>
      `;

      // --- Part 2.2 Voltmeter ---
      const Vmax = M.parseNum(state.Vmax_V);
      const Rv_calc = M.isNum(IF_A) && M.isNum(Rm_avg) && M.isNum(Vmax) && IF_A > 0
        ? (Vmax - IF_A * Rm_avg) / IF_A
        : NaN;
      const Rv_exp = M.parseNum(state.Rv_exp);
      const errRv = M.percentError(Rv_exp, Rv_calc);

      document.getElementById('lab3-volt-metrics').innerHTML = `
        <div class="metric-box good">
          <div class="metric-label">ความต้านทานอนุกรม R_V (คำนวณ)</div>
          <div class="metric-value">${M.fmt(Rv_calc, 2)} Ω</div>
          <div class="metric-sub">V_max = ${M.fmt(Vmax, 2)} V</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">% Error ของ R_V</div>
          <div class="metric-value">${M.isNum(errRv) ? M.fmtFixed(errRv, 2) + '%' : '—'}</div>
          <div class="metric-sub">เทียบค่าที่คำนวณได้</div>
        </div>
      `;

      // --- Part 2.3 Ohmmeter ---
      const Vbat = M.parseNum(state.Vbat);
      const R_auto = M.isNum(Vbat) && M.isNum(IF_A) && M.isNum(Rm_avg) && IF_A > 0
        ? Vbat / IF_A - Rm_avg
        : NaN;
      const R_used = M.isNum(M.parseNum(state.R_series)) ? M.parseNum(state.R_series) : R_auto;

      const noteEl = document.getElementById('l3-ohm-note');
      if (M.isNum(R_auto)) {
        noteEl.innerHTML = `ค่า R ที่ทำให้เข็มตีเต็มสเกล (d=50 เมื่อ R_x=0): <strong>R = V_bat/I_F − R_m = ${M.fmt(R_auto, 1)} Ω</strong> (กำลังใช้ R = ${M.fmt(R_used, 1)} Ω)`;
      } else {
        noteEl.textContent = 'กรอกข้อมูลตอนที่ 1 เพื่อคำนวณ I_F และ R_m สำหรับโอห์มมิเตอร์';
      }

      const ohmPts = [];
      const ohmRowsHtml = state.ohmD
        .map((d) => {
          const I_A = M.isNum(IF_A) ? IF_A * (d / 50) : NaN;
          const I_uA = M.isNum(I_A) ? I_A * 1e6 : NaN;
          const Rx = M.isNum(Vbat) && M.isNum(I_A) && M.isNum(Rm_avg) && M.isNum(R_used) && I_A > 0
            ? Math.max(0, Vbat / I_A - (Rm_avg + R_used))
            : NaN;
          const Rx_k = M.isNum(Rx) ? Rx / 1000 : NaN;
          if (M.isNum(Rx_k)) ohmPts.push({ x: d, y: Rx_k, label: `d=${d} ช่อง` });
          return `
            <tr>
              <td class="calc">${d}</td>
              <td class="calc">${M.fmt(I_uA, 1)}</td>
              <td class="calc">${M.fmt(Rx, 1)}</td>
              <td class="calc">${M.fmt(Rx_k, 3)}</td>
            </tr>
          `;
        })
        .join('');

      document.getElementById('lab3-ohm-tbody').innerHTML = ohmRowsHtml;

      gOhm.render({
        title: 'กราฟโอห์มมิเตอร์: R_x (kΩ) vs จำนวนช่อง d',
        exportName: 'CMU_Lab3_G3_Ohmmeter_Rx_vs_d',
        xLabel: 'จำนวนช่อง d (ช่อง)',
        yLabel: 'ความต้านทานไม่ทราบค่า R_x (kΩ)',
        xUnit: 'ช่อง',
        yUnit: 'kΩ',
        forceZeroX: true,
        forceZeroY: true,
        series: [{ name: 'R_x vs d (Inverse Curve)', points: ohmPts, mode: 'smooth', color: '#e11d48', shape: 'diamond' }]
      });
    }

    renderShell();
    return {
      refresh: () => {
        [gI, gV, gOhm].forEach((g) => g && g.lastData && g.render(g.lastData));
      },
      reset: () => {
        state = defaultState();
        syncParams();
        populateP1();
        recalc();
        saveState(state);
      }
    };
  }

  global.Lab3 = { init, defaultState, sampleState };
})(window);
