/**
 * lab4.js — การทดลอง ฟ-4: หม้อแปลงไฟฟ้าและสมมูลไฟฟ้าความร้อน (Rowland–Ferry)
 */
(function (global) {
  'use strict';

  const M = global.MathUtils;
  const G = global.GraphEngine;

  function defaultState() {
    return {
      // Part 1: Electrical Power
      p1V: 220,
      p1Ps: 100,
      p1N: 1200,
      p1Trials: [
        { n: '', t: '', i: '' },
        { n: '', t: '', i: '' },
        { n: '', t: '', i: '' }
      ],
      // Part 2: Transformer
      p2Rows: [
        { n1True: 600, e1: '', n2: 300, e2Center: '', e2Side: '' },
        { n1True: 600, e1: '', n2: 600, e2Center: '', e2Side: '' },
        { n1True: 600, e1: '', n2: 1200, e2Center: '', e2Side: '' }
      ],
      // Part 3: Rowland-Ferry
      mc: '',
      cc: 0.093,
      mw: '',
      cw: 1.0,
      ms: '',
      cs: 0.093,
      Vth: '',
      V3: '',
      I3: '',
      t3: 900,
      n3: '',
      tFI: 12.5,
      temps: Array.from({ length: 31 }, (_, t) => ({ t, T: '' }))
    };
  }

  function sampleState() {
    // Realistic CMU Lab 4 Rowland-Ferry temperature curve (t = 0..30 min)
    // AB (0..5): slow warming ~26.0 -> 26.25
    // BC (6..20): heating from ~26.25 -> 38.6
    // CD (21..30): slow cooling ~38.5 -> 37.6
    const sampleTemps = [
      26.0, 26.05, 26.1, 26.15, 26.2, 26.25, // 0..5 (AB)
      27.0, 27.85, 28.75, 29.65, 30.55, 31.45, 32.35, 33.2, 34.05, 34.9, 35.7, 36.5, 37.25, 37.95, 38.6, // 6..20 (BC)
      38.5, 38.4, 38.3, 38.2, 38.1, 38.0, 37.9, 37.8, 37.7, 37.6 // 21..30 (CD)
    ];
    return {
      p1V: 220,
      p1Ps: 100,
      p1N: 1200,
      p1Trials: [
        { n: 5, t: 148.5, i: 0.45 },
        { n: 5, t: 151.0, i: 0.46 },
        { n: 5, t: 149.2, i: 0.45 }
      ],
      p2Rows: [
        { n1True: 600, e1: 6.0, n2: 300, e2Center: 2.96, e2Side: 2.82 },
        { n1True: 600, e1: 6.0, n2: 600, e2Center: 5.91, e2Side: 5.65 },
        { n1True: 600, e1: 6.0, n2: 1200, e2Center: 11.75, e2Side: 11.20 }
      ],
      mc: 85.4,
      cc: 0.093,
      mw: 200.0,
      cw: 1.0,
      ms: 15.2,
      cs: 0.093,
      Vth: 1.4,
      V3: 12.2,
      I3: 1.04,
      t3: 900,
      n3: 4.1,
      tFI: 12.5,
      temps: sampleTemps.map((T, t) => ({ t, T }))
    };
  }

  function init(container, getState, saveState) {
    let state = Object.assign(defaultState(), getState() || {});
    let gRF = null;

    function renderShell() {
      container.innerHTML = `
        <div class="lab-toolbar">
          <div>
            <h2>การทดลอง ฟ-4: หม้อแปลงไฟฟ้าและสมมูลไฟฟ้าความร้อน</h2>
            <p>คำนวณกำลังไฟฟ้า อัตราส่วนหม้อแปลง และวิเคราะห์กราฟ Rowland–Ferry แบบปรับเส้นแบ่งพื้นที่ FI แบบ Real-time</p>
          </div>
          <div class="toolbar-actions">
            <button type="button" class="btn btn-primary" id="lab4-sample">Load Sample Data</button>
            <button type="button" class="btn btn-danger-outline" id="lab4-clear">ล้างข้อมูลแท็บนี้</button>
          </div>
        </div>

        <!-- Part 1: Electrical Power -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 1</span> การวัดกำลังไฟฟ้า</h3>
          </div>
          <div class="card">
            <div class="card-body">
              <div class="param-grid">
                <div class="field">
                  <label>แรงดันไฟฟ้า V (V)</label>
                  <div class="input-group"><input type="number" step="any" id="l4-p1V" value="${state.p1V}" /><span class="unit-tag">V</span></div>
                </div>
                <div class="field">
                  <label>กำลังไฟฟ้าตามฉลาก P_s (W)</label>
                  <div class="input-group"><input type="number" step="any" id="l4-p1Ps" value="${state.p1Ps}" /><span class="unit-tag">W</span></div>
                </div>
                <div class="field">
                  <label>ค่าคงที่มิเตอร์ N (รอบ/kWh)</label>
                  <div class="input-group"><input type="number" step="any" id="l4-p1N" value="${state.p1N}" /><span class="unit-tag">rev/kWh</span></div>
                </div>
              </div>

              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>ครั้งที่</th>
                      <th>จำนวนรอบ n</th>
                      <th>เวลา t (s)</th>
                      <th>กระแส I (A)</th>
                      <th>P_1 = 3.6×10⁶·n/(Nt) (W)</th>
                      <th>P_2 = IV (W)</th>
                      <th>% Diff P_1 จาก P_s</th>
                      <th>% Diff P_2 จาก P_s</th>
                    </tr>
                  </thead>
                  <tbody id="lab4-p1-tbody"></tbody>
                </table>
              </div>
              <div class="results-grid" id="lab4-p1-metrics"></div>
            </div>
          </div>
        </div>

        <!-- Part 2: Transformer -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 2</span> หม้อแปลงไฟฟ้า (แกนกลาง vs แกนข้าง)</h3>
          </div>
          <div class="card">
            <div class="card-body">
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>N1 จริง (รอบ)</th>
                      <th>E1 (V)</th>
                      <th>N2 (รอบ)</th>
                      <th>E2 แกนกลาง (V)</th>
                      <th>N1 คำนวณ (กลาง)</th>
                      <th>% Error (กลาง)</th>
                      <th>E2 แกนข้าง (V)</th>
                      <th>N1 คำนวณ (ข้าง)</th>
                      <th>% Error (ข้าง)</th>
                    </tr>
                  </thead>
                  <tbody id="lab4-p2-tbody"></tbody>
                </table>
              </div>
              <div class="formula-box">
                <strong>สูตรที่ใช้:</strong> <code>N1 = N2 · (E1 / E2)</code> &nbsp;|&nbsp; <code>% Error = |N1_คำนวณ − N1_จริง| / N1_จริง × 100%</code>
              </div>
            </div>
          </div>
        </div>

        <!-- Part 3: Rowland-Ferry -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 3</span> สมมูลไฟฟ้าความร้อน &amp; กราฟ Rowland–Ferry</h3>
          </div>

          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><h3>พารามิเตอร์แคลอริมิเตอร์และพลังงานไฟฟ้า</h3></div>
            <div class="card-body">
              <div class="param-grid">
                <div class="field"><label>มวลกระป๋อง m_c (g)</label><input type="number" step="any" id="l4-mc" value="${state.mc}" /></div>
                <div class="field"><label>c_c (cal/g·°C)</label><input type="number" step="any" id="l4-cc" value="${state.cc}" /></div>
                <div class="field"><label>มวลน้ำ m_w (g)</label><input type="number" step="any" id="l4-mw" value="${state.mw}" /></div>
                <div class="field"><label>c_w (cal/g·°C)</label><input type="number" step="any" id="l4-cw" value="${state.cw}" /></div>
                <div class="field"><label>มวลแท่งคน m_s (g)</label><input type="number" step="any" id="l4-ms" value="${state.ms}" /></div>
                <div class="field"><label>c_s (cal/g·°C)</label><input type="number" step="any" id="l4-cs" value="${state.cs}" /></div>
                <div class="field"><label>ปริมาตรเทอร์โมมิเตอร์ V_th (cm³)</label><input type="number" step="any" id="l4-Vth" value="${state.Vth}" /></div>
                <div class="field"><label>e = 0.5 · V_th (cal/°C)</label><div class="metric-value" id="l4-e-val" style="padding-top:4px;">—</div></div>
              </div>
              <div class="param-grid" style="margin-top:8px;">
                <div class="field"><label>แรงดัน V (V)</label><input type="number" step="any" id="l4-V3" value="${state.V3}" /></div>
                <div class="field"><label>กระแส I (A)</label><input type="number" step="any" id="l4-I3" value="${state.I3}" /></div>
                <div class="field"><label>เวลาให้ความร้อน t (s)</label><input type="number" step="any" id="l4-t3" value="${state.t3}" /></div>
                <div class="field"><label>จำนวนรอบมิเตอร์ n (รอบ)</label><input type="number" step="any" id="l4-n3" value="${state.n3}" /></div>
              </div>
              <div class="results-grid" id="lab4-p3-metrics"></div>
              <div class="formula-box">
                <strong>สูตรที่ใช้:</strong>
                <code>E_out = VIt (J)</code> &nbsp;|&nbsp;
                <code>W = 3.6×10⁶ · (n / N) (J)</code> &nbsp;|&nbsp;
                <code>Efficiency = (VIt / W) × 100%</code> &nbsp;|&nbsp;
                <code>Q = (m_w c_w + m_c c_c + m_s c_s + e)(T_F − T_i)</code> &nbsp;|&nbsp;
                <code>J = VIt / Q</code> (เทียบมาตรฐาน <code>4.186 J/cal</code>)
              </div>
            </div>
          </div>

          <div class="split-grid">
            <div class="card">
              <div class="card-header">
                <h3>ตารางบันทึกอุณหภูมิ (t = 0 ถึง 30 นาที)</h3>
                <div style="display:flex;gap:4px;">
                  <span class="tag-phase tag-ab">AB: 0–5</span>
                  <span class="tag-phase tag-bc">BC: 6–20</span>
                  <span class="tag-phase tag-cd">CD: 21–30</span>
                </div>
              </div>
              <div class="card-body">
                <div class="temp-grid-tables">
                  <div class="table-wrap">
                    <table class="data-table">
                      <thead><tr><th>t (นาที)</th><th>ช่วง</th><th>T (°C)</th></tr></thead>
                      <tbody id="lab4-temp-left"></tbody>
                    </table>
                  </div>
                  <div class="table-wrap">
                    <table class="data-table">
                      <thead><tr><th>t (นาที)</th><th>ช่วง</th><th>T (°C)</th></tr></thead>
                      <tbody id="lab4-temp-right"></tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            <div>
              ${G.createGraphCardHTML('lab4-gRF', 'กราฟ Rowland & Ferry: อุณหภูมิ T (°C) vs เวลา t (นาที)', {
                type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'off', breakY: 'on'
              })}
            </div>
          </div>
        </div>
      `;

      // Inject Rowland-Ferry slider into extra slot above canvas
      document.getElementById('extra-lab4-gRF').innerHTML = `
        <div class="slider-panel">
          <div class="slider-header">
            <strong style="font-size:13px;color:#1e3a8a;">ปรับตำแหน่งเส้นแนวดิ่ง FI: <span id="l4-tfi-label" style="font-family:var(--font-mono);">${state.tFI}</span> นาที</strong>
            <button type="button" class="btn btn-primary btn-sm" id="l4-auto-balance">Auto-Balance พื้นที่ ΔFGC = ΔBGI</button>
          </div>
          <input type="range" id="l4-tfi-slider" min="6.5" max="19.5" step="0.05" value="${state.tFI}" />
          <div class="area-compare">
            <div class="area-pill">
              <div class="k">พื้นที่บน (ΔFGC)</div>
              <div class="v" id="l4-area-upper" style="color:#059669;">—</div>
            </div>
            <div class="area-pill">
              <div class="k">พื้นที่ล่าง (ΔBGI)</div>
              <div class="v" id="l4-area-lower" style="color:#dc2626;">—</div>
            </div>
            <div class="area-pill">
              <div class="k">ผลต่าง (|บน − ล่าง|)</div>
              <div class="v" id="l4-area-diff">—</div>
            </div>
          </div>
        </div>
      `;

      gRF = new G.GraphPaper('lab4-gRF', {
        type: 'linear',
        majorX: 10,
        majorY: 10,
        minorPerMajor: 10,
        breakX: 'off',
        breakY: 'on'
      });

      bindEvents();
      populateTables();
      recalc();
    }

    function bindEvents() {
      document.getElementById('lab4-sample').addEventListener('click', () => {
        state = sampleState();
        syncParams();
        populateTables();
        recalc();
        saveState(state);
      });

      document.getElementById('lab4-clear').addEventListener('click', () => {
        state = defaultState();
        syncParams();
        populateTables();
        recalc();
        saveState(state);
      });

      const paramIds = [
        ['l4-p1V', 'p1V'], ['l4-p1Ps', 'p1Ps'], ['l4-p1N', 'p1N'],
        ['l4-mc', 'mc'], ['l4-cc', 'cc'], ['l4-mw', 'mw'], ['l4-cw', 'cw'],
        ['l4-ms', 'ms'], ['l4-cs', 'cs'], ['l4-Vth', 'Vth'],
        ['l4-V3', 'V3'], ['l4-I3', 'I3'], ['l4-t3', 't3'], ['l4-n3', 'n3']
      ];
      paramIds.forEach(([id, k]) => {
        document.getElementById(id).addEventListener('input', (e) => {
          state[k] = e.target.value;
          recalc();
          saveState(state);
        });
      });

      const slider = document.getElementById('l4-tfi-slider');
      slider.addEventListener('input', (e) => {
        state.tFI = Number(e.target.value);
        document.getElementById('l4-tfi-label').textContent = state.tFI.toFixed(2);
        recalc();
        saveState(state);
      });

      document.getElementById('l4-auto-balance').addEventListener('click', () => {
        const { bcPts, regAB, regCD } = getRFSegments();
        const bestT = M.solveRowlandFerryBalance(bcPts, regAB, regCD);
        state.tFI = bestT;
        slider.value = bestT;
        document.getElementById('l4-tfi-label').textContent = bestT.toFixed(2);
        recalc();
        saveState(state);
      });
    }

    function syncParams() {
      const map = {
        'l4-p1V': state.p1V, 'l4-p1Ps': state.p1Ps, 'l4-p1N': state.p1N,
        'l4-mc': state.mc, 'l4-cc': state.cc, 'l4-mw': state.mw, 'l4-cw': state.cw,
        'l4-ms': state.ms, 'l4-cs': state.cs, 'l4-Vth': state.Vth,
        'l4-V3': state.V3, 'l4-I3': state.I3, 'l4-t3': state.t3, 'l4-n3': state.n3
      };
      Object.entries(map).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el) el.value = val;
      });
      document.getElementById('l4-tfi-slider').value = state.tFI;
      document.getElementById('l4-tfi-label').textContent = Number(state.tFI).toFixed(2);
    }

    function populateTables() {
      // Part 1 trials
      const tb1 = document.getElementById('lab4-p1-tbody');
      tb1.innerHTML = state.p1Trials
        .map(
          (r, i) => `
          <tr>
            <td class="calc">${i + 1}</td>
            <td><input type="number" step="any" data-p1="${i}" data-k="n" value="${r.n}" /></td>
            <td><input type="number" step="any" data-p1="${i}" data-k="t" value="${r.t}" /></td>
            <td><input type="number" step="any" data-p1="${i}" data-k="i" value="${r.i}" /></td>
            <td class="calc" id="l4-p1-p1-${i}">—</td>
            <td class="calc" id="l4-p1-p2-${i}">—</td>
            <td class="calc" id="l4-p1-d1-${i}">—</td>
            <td class="calc" id="l4-p1-d2-${i}">—</td>
          </tr>
        `
        )
        .join('');

      tb1.querySelectorAll('input').forEach((inp) => {
        inp.addEventListener('input', () => {
          state.p1Trials[Number(inp.dataset.p1)][inp.dataset.k] = inp.value;
          recalc();
          saveState(state);
        });
      });

      // Part 2 transformer
      const tb2 = document.getElementById('lab4-p2-tbody');
      tb2.innerHTML = state.p2Rows
        .map(
          (r, i) => `
          <tr>
            <td><input type="number" step="any" data-p2="${i}" data-k="n1True" value="${r.n1True}" /></td>
            <td><input type="number" step="any" data-p2="${i}" data-k="e1" value="${r.e1}" /></td>
            <td><input type="number" step="any" data-p2="${i}" data-k="n2" value="${r.n2}" /></td>
            <td><input type="number" step="any" data-p2="${i}" data-k="e2Center" value="${r.e2Center}" /></td>
            <td class="calc" id="l4-p2-n1c-${i}">—</td>
            <td class="calc" id="l4-p2-ec-${i}">—</td>
            <td><input type="number" step="any" data-p2="${i}" data-k="e2Side" value="${r.e2Side}" /></td>
            <td class="calc" id="l4-p2-n1s-${i}">—</td>
            <td class="calc" id="l4-p2-es-${i}">—</td>
          </tr>
        `
        )
        .join('');

      tb2.querySelectorAll('input').forEach((inp) => {
        inp.addEventListener('input', () => {
          state.p2Rows[Number(inp.dataset.p2)][inp.dataset.k] = inp.value;
          recalc();
          saveState(state);
        });
      });

      // Part 3 temps split into 2 compact columns (0..15 and 16..30)
      const phaseBadge = (t) =>
        t <= 5
          ? '<span class="tag-phase tag-ab">AB</span>'
          : t <= 20
            ? '<span class="tag-phase tag-bc">BC</span>'
            : '<span class="tag-phase tag-cd">CD</span>';

      const buildTempRows = (start, end) =>
        state.temps
          .slice(start, end)
          .map(
            (r) => `
            <tr>
              <td class="calc">${r.t}</td>
              <td>${phaseBadge(r.t)}</td>
              <td><input type="number" step="any" data-temp="${r.t}" value="${r.T}" /></td>
            </tr>
          `
          )
          .join('');

      document.getElementById('lab4-temp-left').innerHTML = buildTempRows(0, 16);
      document.getElementById('lab4-temp-right').innerHTML = buildTempRows(16, 31);

      container.querySelectorAll('input[data-temp]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const idx = Number(inp.dataset.temp);
          state.temps[idx].T = inp.value;
          recalc();
          saveState(state);
        });
      });
    }

    function getRFSegments() {
      const abPts = [];
      const bcPts = [];
      const cdPts = [];
      state.temps.forEach((r) => {
        const T = M.parseNum(r.T);
        if (!M.isNum(T)) return;
        const pt = { x: r.t, y: T, label: `t=${r.t} min` };
        if (r.t <= 5) abPts.push(pt);
        if (r.t >= 5 && r.t <= 20) bcPts.push(pt); // anchor BC from t=5 (B) to t=20 (C)
        if (r.t >= 21) cdPts.push(pt);
      });
      const regAB = M.linearRegression(abPts);
      const regCD = M.linearRegression(cdPts);
      return { abPts, bcPts, cdPts, regAB, regCD };
    }

    function recalc() {
      // --- Part 1 ---
      const V1 = M.parseNum(state.p1V);
      const Ps = M.parseNum(state.p1Ps);
      const N1 = M.parseNum(state.p1N);
      const p1List = [];
      const p2List = [];

      state.p1Trials.forEach((r, i) => {
        const n = M.parseNum(r.n);
        const t = M.parseNum(r.t);
        const I = M.parseNum(r.i);
        const P1 = M.isNum(n) && M.isNum(N1) && M.isNum(t) && N1 > 0 && t > 0 ? 3.6e6 * (n / (N1 * t)) : NaN;
        const P2 = M.isNum(I) && M.isNum(V1) ? I * V1 : NaN;
        const d1 = M.percentError(P1, Ps);
        const d2 = M.percentError(P2, Ps);
        document.getElementById(`l4-p1-p1-${i}`).textContent = M.fmt(P1, 2);
        document.getElementById(`l4-p1-p2-${i}`).textContent = M.fmt(P2, 2);
        document.getElementById(`l4-p1-d1-${i}`).textContent = M.isNum(d1) ? `${M.fmtFixed(d1, 2)}%` : '—';
        document.getElementById(`l4-p1-d2-${i}`).textContent = M.isNum(d2) ? `${M.fmtFixed(d2, 2)}%` : '—';
        if (M.isNum(P1)) p1List.push(P1);
        if (M.isNum(P2)) p2List.push(P2);
      });

      const avg = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN);
      const P1_avg = avg(p1List);
      const P2_avg = avg(p2List);

      document.getElementById('lab4-p1-metrics').innerHTML = `
        <div class="metric-box highlight">
          <div class="metric-label">กำลังไฟฟ้าเฉลี่ย P_1 (มิเตอร์)</div>
          <div class="metric-value">${M.fmt(P1_avg, 2)} W</div>
          <div class="metric-sub">% Diff จาก P_s = ${M.isNum(M.percentError(P1_avg, Ps)) ? M.fmtFixed(M.percentError(P1_avg, Ps), 2) + '%' : '—'}</div>
        </div>
        <div class="metric-box good">
          <div class="metric-label">กำลังไฟฟ้าเฉลี่ย P_2 (IV)</div>
          <div class="metric-value">${M.fmt(P2_avg, 2)} W</div>
          <div class="metric-sub">% Diff จาก P_s = ${M.isNum(M.percentError(P2_avg, Ps)) ? M.fmtFixed(M.percentError(P2_avg, Ps), 2) + '%' : '—'}</div>
        </div>
      `;

      // --- Part 2 ---
      state.p2Rows.forEach((r, i) => {
        const n1T = M.parseNum(r.n1True);
        const e1 = M.parseNum(r.e1);
        const n2 = M.parseNum(r.n2);
        const e2c = M.parseNum(r.e2Center);
        const e2s = M.parseNum(r.e2Side);
        const n1c = M.isNum(n2) && M.isNum(e1) && M.isNum(e2c) && e2c !== 0 ? n2 * (e1 / e2c) : NaN;
        const n1s = M.isNum(n2) && M.isNum(e1) && M.isNum(e2s) && e2s !== 0 ? n2 * (e1 / e2s) : NaN;
        const ec = M.percentError(n1c, n1T);
        const es = M.percentError(n1s, n1T);
        document.getElementById(`l4-p2-n1c-${i}`).textContent = M.fmt(n1c, 1);
        document.getElementById(`l4-p2-ec-${i}`).textContent = M.isNum(ec) ? `${M.fmtFixed(ec, 2)}%` : '—';
        document.getElementById(`l4-p2-n1s-${i}`).textContent = M.fmt(n1s, 1);
        document.getElementById(`l4-p2-es-${i}`).textContent = M.isNum(es) ? `${M.fmtFixed(es, 2)}%` : '—';
      });

      // --- Part 3: Rowland-Ferry ---
      const { abPts, bcPts, cdPts, regAB, regCD } = getRFSegments();
      const rf = M.computeRowlandFerryAreas(bcPts, regAB, regCD, state.tFI);

      document.getElementById('l4-area-upper').textContent = M.isNum(rf.areaUpper) ? `${M.fmtFixed(rf.areaUpper, 3)} °C·min` : '—';
      document.getElementById('l4-area-lower').textContent = M.isNum(rf.areaLower) ? `${M.fmtFixed(rf.areaLower, 3)} °C·min` : '—';
      const areaDiff = M.isNum(rf.areaUpper) && M.isNum(rf.areaLower) ? Math.abs(rf.areaUpper - rf.areaLower) : NaN;
      document.getElementById('l4-area-diff').textContent = M.isNum(areaDiff) ? `${M.fmtFixed(areaDiff, 3)}` : '—';

      const mc = M.parseNum(state.mc);
      const cc = M.parseNum(state.cc);
      const mw = M.parseNum(state.mw);
      const cw = M.parseNum(state.cw);
      const ms = M.parseNum(state.ms);
      const cs = M.parseNum(state.cs);
      const Vth = M.parseNum(state.Vth);
      const eVal = M.isNum(Vth) ? 0.5 * Vth : NaN;
      document.getElementById('l4-e-val').textContent = M.isNum(eVal) ? `${M.fmt(eVal, 3)} cal/°C` : '—';

      const V3 = M.parseNum(state.V3);
      const I3 = M.parseNum(state.I3);
      const t3 = M.parseNum(state.t3);
      const n3 = M.parseNum(state.n3);

      const Eout = M.isNum(V3) && M.isNum(I3) && M.isNum(t3) ? V3 * I3 * t3 : NaN;
      const W = M.isNum(n3) && M.isNum(N1) && N1 > 0 ? 3.6e6 * (n3 / N1) : NaN;
      const eff = M.isNum(Eout) && M.isNum(W) && W > 0 ? (Eout / W) * 100 : NaN;

      const dT = M.isNum(rf.Tf) && M.isNum(rf.Ti) ? rf.Tf - rf.Ti : NaN;
      const heatCap = M.isNum(mw) && M.isNum(cw) && M.isNum(mc) && M.isNum(cc) && M.isNum(ms) && M.isNum(cs) && M.isNum(eVal)
        ? mw * cw + mc * cc + ms * cs + eVal
        : NaN;
      const Q = M.isNum(heatCap) && M.isNum(dT) ? heatCap * dT : NaN;
      const J = M.isNum(Eout) && M.isNum(Q) && Q > 0 ? Eout / Q : NaN;
      const errJ = M.percentError(J, 4.186);

      document.getElementById('lab4-p3-metrics').innerHTML = `
        <div class="metric-box highlight">
          <div class="metric-label">อุณหภูมิ T_i (จุด I) → T_F (จุด F)</div>
          <div class="metric-value">${M.fmtFixed(rf.Ti, 2)} → ${M.fmtFixed(rf.Tf, 2)} °C</div>
          <div class="metric-sub">ΔT = T_F − T_i = ${M.fmtFixed(dT, 2)} °C</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">พลังงานไฟฟ้า E_out = VIt</div>
          <div class="metric-value">${M.fmt(Eout, 1)} J</div>
          <div class="metric-sub">W = ${M.fmt(W, 1)} J • Eff = ${M.isNum(eff) ? M.fmtFixed(eff, 1) + '%' : '—'}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">ปริมาณความร้อน Q</div>
          <div class="metric-value">${M.fmt(Q, 1)} cal</div>
          <div class="metric-sub">Σ(mc)+e = ${M.fmt(heatCap, 2)} cal/°C</div>
        </div>
        <div class="metric-box ${M.isNum(errJ) && errJ <= 10 ? 'good' : 'warn'}">
          <div class="metric-label">ค่าสมมูลไฟฟ้าความร้อน J</div>
          <div class="metric-value">${M.fmt(J, 3)} J/cal</div>
          <div class="metric-sub">% Error (เทียบ 4.186) = ${M.isNum(errJ) ? M.fmtFixed(errJ, 2) + '%' : '—'}</div>
        </div>
      `;

      // Build Rowland-Ferry graph guides, shaded polygons, and special points
      const guides = [];
      const polygons = [];
      const specialPoints = [];

      if (M.isNum(regAB.slope) && M.isNum(regCD.slope) && bcPts.length >= 2) {
        const tB = bcPts[0].x;
        const tC = bcPts[bcPts.length - 1].x;
        const tFI = rf.tFI;

        // Dashed extension of AB to the right (from t=5 to t=tFI+2)
        guides.push({
          x1: 5,
          y1: regAB.predict(5),
          x2: Math.min(24, tFI + 3),
          y2: regAB.predict(Math.min(24, tFI + 3)),
          color: '#1d4ed8',
          dash: [6, 4],
          label: 'ต่อแนว AB'
        });

        // Dashed extension of CD to the left (from t=21 down to t=tFI-2)
        guides.push({
          x1: Math.max(4, tFI - 3),
          y1: regCD.predict(Math.max(4, tFI - 3)),
          x2: 21,
          y2: regCD.predict(21),
          color: '#059669',
          dash: [6, 4],
          label: 'ต่อแนว CD'
        });

        // Vertical line FI
        guides.push({
          x1: tFI,
          y1: rf.Ti,
          x2: tFI,
          y2: rf.Tf,
          color: '#0f172a',
          width: 2,
          dash: [4, 3],
          label: `FI (t=${tFI.toFixed(2)})`,
          lx: tFI,
          ly: (rf.Ti + rf.Tf) / 2
        });

        // Horizontal projections from I and F to Y-axis
        guides.push(
          { x1: 'min', y1: rf.Ti, x2: tFI, y2: rf.Ti, color: '#dc2626', dash: [3, 3] },
          { x1: 'min', y1: rf.Tf, x2: tFI, y2: rf.Tf, color: '#059669', dash: [3, 3] }
        );

        // Lower shaded polygon ΔBGI
        const lowerPoly = [{ x: tB, y: regAB.predict(tB) }];
        bcPts.forEach((p) => {
          if (p.x >= tB && p.x <= tFI) lowerPoly.push({ x: p.x, y: p.y });
        });
        lowerPoly.push({ x: tFI, y: rf.Tg });
        lowerPoly.push({ x: tFI, y: rf.Ti });
        polygons.push({ points: lowerPoly, fill: 'rgba(220, 38, 38, 0.18)', stroke: 'rgba(220, 38, 38, 0.5)' });

        // Upper shaded polygon ΔFGC
        const upperPoly = [{ x: tFI, y: rf.Tf }, { x: tFI, y: rf.Tg }];
        bcPts.forEach((p) => {
          if (p.x >= tFI && p.x <= tC) upperPoly.push({ x: p.x, y: p.y });
        });
        upperPoly.push({ x: tC, y: regCD.predict(tC) });
        polygons.push({ points: upperPoly, fill: 'rgba(5, 150, 105, 0.18)', stroke: 'rgba(5, 150, 105, 0.5)' });

        specialPoints.push(
          { x: tFI, y: rf.Tf, color: '#059669', label: `F (T_F = ${rf.Tf.toFixed(2)}°C)`, tooltipLabel: 'จุด F (อุณหภูมิสุดท้าย T_F)' },
          { x: tFI, y: rf.Tg, color: '#0f172a', label: 'G', tooltipLabel: 'จุดตัด G บนเส้นโค้ง BC' },
          { x: tFI, y: rf.Ti, color: '#dc2626', label: `I (T_i = ${rf.Ti.toFixed(2)}°C)`, tooltipLabel: 'จุด I (อุณหภูมิเริ่มต้น T_i)', dy: 16 }
        );
      }

      gRF.render({
        title: 'กราฟ Rowland & Ferry (Break Axis แกน Y)',
        exportName: 'CMU_Lab4_Rowland_Ferry',
        xLabel: 'เวลา t (นาที)',
        yLabel: 'อุณหภูมิ T (°C)',
        xUnit: 'min',
        yUnit: '°C',
        forceZeroX: true,
        forceZeroY: false,
        polygons,
        guides,
        specialPoints,
        series: [
          { name: 'ช่วง AB (0–5 min)', points: abPts, mode: 'linear', color: '#1d4ed8', shape: 'circle' },
          { name: 'ช่วง BC (6–20 min)', points: bcPts.filter((p) => p.x >= 6), mode: 'polyline', color: '#e11d48', shape: 'triangle' },
          { name: 'ช่วง CD (21–30 min)', points: cdPts, mode: 'linear', color: '#059669', shape: 'square' }
        ]
      });
    }

    renderShell();
    return {
      refresh: () => {
        if (gRF && gRF.lastData) gRF.render(gRF.lastData);
      },
      reset: () => {
        state = defaultState();
        syncParams();
        populateTables();
        recalc();
        saveState(state);
      }
    };
  }

  global.Lab4 = { init, defaultState, sampleState };
})(window);
