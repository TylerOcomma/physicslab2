/**
 * lab2.js — การทดลอง ฟ-2: การอัดประจุและการคายประจุของตัวเก็บประจุ
 */
(function (global) {
  'use strict';

  const M = global.MathUtils;
  const G = global.GraphEngine;

  const CHARGE_T = [2, 4, 6, 10, 20, 30, 60, 90];
  const DISCHARGE_T = [1, 2, 4, 6, 10, 20, 30, 60, 90];

  function defaultState() {
    return {
      R: '',
      Runit: 'kOhm', // 'Ohm' | 'kOhm'
      Clabel: '', // uF
      Vo: '', // V
      charge: CHARGE_T.map((t) => ({ t, v1: '', v2: '' })),
      discharge: DISCHARGE_T.map((t) => ({ t, v1: '', v2: '' }))
    };
  }

  function sampleState() {
    // Realistic RC lab data: R = 100 kΩ, C_label = 220 μF, Vo = 10 V -> τ_theo = 22 s
    return {
      R: 100,
      Runit: 'kOhm',
      Clabel: 220,
      Vo: 10.0,
      charge: [
        { t: 2, v1: 0.85, v2: 0.89 },
        { t: 4, v1: 1.66, v2: 1.62 },
        { t: 6, v1: 2.38, v2: 2.42 },
        { t: 10, v1: 3.62, v2: 3.68 },
        { t: 20, v1: 5.95, v2: 6.01 },
        { t: 30, v1: 7.42, v2: 7.48 },
        { t: 60, v1: 9.32, v2: 9.36 },
        { t: 90, v1: 9.82, v2: 9.84 }
      ],
      discharge: [
        { t: 1, v1: 9.55, v2: 9.57 },
        { t: 2, v1: 9.12, v2: 9.15 },
        { t: 4, v1: 8.34, v2: 8.30 },
        { t: 6, v1: 7.62, v2: 7.58 },
        { t: 10, v1: 6.35, v2: 6.39 },
        { t: 20, v1: 4.02, v2: 4.06 },
        { t: 30, v1: 2.55, v2: 2.59 },
        { t: 60, v1: 0.68, v2: 0.66 },
        { t: 90, v1: 0.18, v2: 0.17 }
      ]
    };
  }

  function init(container, getState, saveState) {
    let state = Object.assign(defaultState(), getState() || {});
    let g1, g2, g3, g4;

    function renderShell() {
      container.innerHTML = `
        <div class="lab-toolbar">
          <div>
            <h2>การทดลอง ฟ-2: การอัดประจุและการคายประจุของตัวเก็บประจุ</h2>
            <p>พล็อตกราฟกระดาษกราฟธรรมดา (หาจุดตัด 0.63V₀ และ 0.37V₀) และกระดาษกราฟกึ่งล็อก Semi-Log (0.8–10 V) เพื่อหาค่า C และ % Error</p>
          </div>
          <div class="toolbar-actions">
            <button type="button" class="btn btn-primary" id="lab2-sample">Load Sample Data</button>
            <button type="button" class="btn btn-danger-outline" id="lab2-clear">ล้างข้อมูลแท็บนี้</button>
          </div>
        </div>

        <!-- Main Parameters -->
        <div class="card section-block">
          <div class="card-header"><h3>พารามิเตอร์หลักของวงจร RC</h3></div>
          <div class="card-body">
            <div class="param-grid">
              <div class="field">
                <label>ความต้านทาน R</label>
                <div class="input-group">
                  <input type="number" step="any" id="l2-R" value="${state.R}" placeholder="เช่น 100" />
                  <select id="l2-Runit">
                    <option value="kOhm" ${state.Runit === 'kOhm' ? 'selected' : ''}>kΩ</option>
                    <option value="Ohm" ${state.Runit === 'Ohm' ? 'selected' : ''}>Ω</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label>ความจุฉลาก C_label (μF)</label>
                <div class="input-group">
                  <input type="number" step="any" id="l2-Clabel" value="${state.Clabel}" placeholder="เช่น 220" />
                  <span class="unit-tag">μF</span>
                </div>
              </div>
              <div class="field">
                <label>แรงดันแหล่งจ่าย V_o (V)</label>
                <div class="input-group">
                  <input type="number" step="any" id="l2-Vo" value="${state.Vo}" placeholder="เช่น 10" />
                  <span class="unit-tag">V</span>
                </div>
              </div>
              <div class="field">
                <label>ค่าคงตัวเวลาทฤษฎี τ = RC</label>
                <div class="metric-value" id="l2-tau-theo" style="padding-top:4px;">—</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Part 1: Charging -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 1</span> การอัดประจุ (Charging)</h3>
          </div>

          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><h3>ตารางบันทึกผลตอนที่ 1 (การอัดประจุ)</h3></div>
            <div class="card-body">
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>เวลา t (s)</th>
                      <th>V_C ครั้งที่ 1 (V)</th>
                      <th>V_C ครั้งที่ 2 (V)</th>
                      <th>V_C เฉลี่ย (V)</th>
                      <th>V_o − V_C(t) (V)</th>
                      <th>สถานะ Semi-Log (0.8–10 V)</th>
                    </tr>
                  </thead>
                  <tbody id="lab2-charge-tbody"></tbody>
                </table>
              </div>
              <div class="results-grid" id="lab2-charge-metrics"></div>
              <div class="formula-box">
                <strong>สูตรที่ใช้:</strong>
                <code>V_C(t) = V_o(1 − e^(−t/RC))</code> &nbsp;|&nbsp;
                กราฟธรรมดา: อ่าน <code>τ = RC</code> ที่ <code>V_C = 0.63 V_o</code> → <code>C = τ / R</code> &nbsp;|&nbsp;
                กราฟ Semi-Log: <code>Slope = (ln(B_y) − ln(A_y)) / (B_x − A_x) = −1/RC</code> → <code>C = −1 / (R · Slope)</code>
              </div>
            </div>
          </div>

          <div class="split-grid equal">
            ${G.createGraphCardHTML('lab2-g1', 'กราฟ 1 (กระดาษกราฟธรรมดา): V_C(t) vs t (อัดประจุ)', {
              type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'off', breakY: 'off'
            })}
            ${G.createGraphCardHTML('lab2-g2', 'กราฟ 2 (Semi-Log 0.8–10 V): V_o − V_C(t) vs t', {
              type: 'semilog', majorX: 10, minorPerMajor: 10
            })}
          </div>
        </div>

        <!-- Part 2: Discharging -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 2</span> การคายประจุ (Discharging)</h3>
          </div>

          <div class="card" style="margin-bottom:16px;">
            <div class="card-header"><h3>ตารางบันทึกผลตอนที่ 2 (การคายประจุ)</h3></div>
            <div class="card-body">
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>เวลา t (s)</th>
                      <th>V_C ครั้งที่ 1 (V)</th>
                      <th>V_C ครั้งที่ 2 (V)</th>
                      <th>V_C เฉลี่ย (V)</th>
                      <th>สถานะ Semi-Log (0.8–10 V)</th>
                    </tr>
                  </thead>
                  <tbody id="lab2-discharge-tbody"></tbody>
                </table>
              </div>
              <div class="results-grid" id="lab2-discharge-metrics"></div>
              <div class="formula-box">
                <strong>สูตรที่ใช้:</strong>
                <code>V_C(t) = V_o e^(−t/RC)</code> &nbsp;|&nbsp;
                กราฟธรรมดา: อ่าน <code>τ = RC</code> ที่ <code>V_C = 0.37 V_o</code> → <code>C = τ / R</code> &nbsp;|&nbsp;
                กราฟ Semi-Log: <code>Slope = (ln(B_y) − ln(A_y)) / (B_x − A_x) = −1/RC</code> → <code>C = −1 / (R · Slope)</code>
              </div>
            </div>
          </div>

          <div class="split-grid equal">
            ${G.createGraphCardHTML('lab2-g3', 'กราฟ 3 (กระดาษกราฟธรรมดา): V_C(t) vs t (คายประจุ)', {
              type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'off', breakY: 'off'
            })}
            ${G.createGraphCardHTML('lab2-g4', 'กราฟ 4 (Semi-Log 0.8–10 V): V_C(t) vs t (คายประจุ)', {
              type: 'semilog', majorX: 10, minorPerMajor: 10
            })}
          </div>
        </div>
      `;

      g1 = new G.GraphPaper('lab2-g1', { type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'off', breakY: 'off' });
      g2 = new G.GraphPaper('lab2-g2', { type: 'semilog', majorX: 10, minorPerMajor: 10 });
      g3 = new G.GraphPaper('lab2-g3', { type: 'linear', majorX: 10, majorY: 10, minorPerMajor: 10, breakX: 'off', breakY: 'off' });
      g4 = new G.GraphPaper('lab2-g4', { type: 'semilog', majorX: 10, minorPerMajor: 10 });

      bindEvents();
      populateTables();
      recalc();
    }

    function bindEvents() {
      document.getElementById('lab2-sample').addEventListener('click', () => {
        state = sampleState();
        syncParamsToUI();
        populateTables();
        recalc();
        saveState(state);
      });

      document.getElementById('lab2-clear').addEventListener('click', () => {
        state = defaultState();
        syncParamsToUI();
        populateTables();
        recalc();
        saveState(state);
      });

      ['l2-R', 'l2-Clabel', 'l2-Vo'].forEach((id) => {
        document.getElementById(id).addEventListener('input', (e) => {
          const map = { 'l2-R': 'R', 'l2-Clabel': 'Clabel', 'l2-Vo': 'Vo' };
          state[map[id]] = e.target.value;
          recalc();
          saveState(state);
        });
      });

      document.getElementById('l2-Runit').addEventListener('change', (e) => {
        state.Runit = e.target.value;
        recalc();
        saveState(state);
      });
    }

    function syncParamsToUI() {
      document.getElementById('l2-R').value = state.R;
      document.getElementById('l2-Runit').value = state.Runit;
      document.getElementById('l2-Clabel').value = state.Clabel;
      document.getElementById('l2-Vo').value = state.Vo;
    }

    function populateTables() {
      const tbC = document.getElementById('lab2-charge-tbody');
      tbC.innerHTML = state.charge
        .map(
          (r, i) => `
          <tr>
            <td class="calc">${r.t}</td>
            <td><input type="number" step="any" data-c="${i}" data-k="v1" value="${r.v1}" /></td>
            <td><input type="number" step="any" data-c="${i}" data-k="v2" value="${r.v2}" /></td>
            <td class="calc" id="l2-c-avg-${i}">—</td>
            <td class="calc" id="l2-c-diff-${i}">—</td>
            <td id="l2-c-stat-${i}" style="font-size:11.5px;">—</td>
          </tr>
        `
        )
        .join('');

      tbC.querySelectorAll('input').forEach((inp) => {
        inp.addEventListener('input', () => {
          state.charge[Number(inp.dataset.c)][inp.dataset.k] = inp.value;
          recalc();
          saveState(state);
        });
      });

      const tbD = document.getElementById('lab2-discharge-tbody');
      tbD.innerHTML = state.discharge
        .map(
          (r, i) => `
          <tr>
            <td class="calc">${r.t}</td>
            <td><input type="number" step="any" data-d="${i}" data-k="v1" value="${r.v1}" /></td>
            <td><input type="number" step="any" data-d="${i}" data-k="v2" value="${r.v2}" /></td>
            <td class="calc" id="l2-d-avg-${i}">—</td>
            <td id="l2-d-stat-${i}" style="font-size:11.5px;">—</td>
          </tr>
        `
        )
        .join('');

      tbD.querySelectorAll('input').forEach((inp) => {
        inp.addEventListener('input', () => {
          state.discharge[Number(inp.dataset.d)][inp.dataset.k] = inp.value;
          recalc();
          saveState(state);
        });
      });
    }

    function avgPair(a, b) {
      const na = M.parseNum(a);
      const nb = M.parseNum(b);
      if (M.isNum(na) && M.isNum(nb)) return (na + nb) / 2;
      if (M.isNum(na)) return na;
      if (M.isNum(nb)) return nb;
      return NaN;
    }

    function computeSemiLogFit(pts) {
      const valid = pts.filter((p) => M.isNum(p.x) && M.isNum(p.y) && p.y >= 0.8 && p.y <= 10.0);
      if (valid.length < 2) {
        return { valid, slope: NaN, A: null, B: null, r2: NaN };
      }
      const logPts = valid.map((p) => ({ x: p.x, y: Math.log(p.y) }));
      const reg = M.linearRegression(logPts);
      const xA = valid[0].x;
      const xB = valid[valid.length - 1].x;
      const yA = Math.exp(reg.predict(xA));
      const yB = Math.exp(reg.predict(xB));
      return {
        valid,
        slope: reg.slope,
        r2: reg.r2,
        A: { x: xA, y: yA },
        B: { x: xB, y: yB }
      };
    }

    function recalc() {
      const Rraw = M.parseNum(state.R);
      const R_ohm = M.isNum(Rraw) ? (state.Runit === 'kOhm' ? Rraw * 1000 : Rraw) : NaN;
      const Clabel = M.parseNum(state.Clabel);
      const Vo = M.parseNum(state.Vo);

      const tauTheo = M.isNum(R_ohm) && M.isNum(Clabel) ? R_ohm * Clabel * 1e-6 : NaN;
      document.getElementById('l2-tau-theo').textContent = M.isNum(tauTheo) ? `${M.fmt(tauTheo, 2)} s` : '—';

      // --- Part 1: Charging ---
      const chargePts = [];
      const chargeLogAll = [];
      state.charge.forEach((r, i) => {
        const vAvg = avgPair(r.v1, r.v2);
        const diff = M.isNum(Vo) && M.isNum(vAvg) ? Vo - vAvg : NaN;
        document.getElementById(`l2-c-avg-${i}`).textContent = M.fmt(vAvg, 3);
        document.getElementById(`l2-c-diff-${i}`).textContent = M.fmt(diff, 3);
        const statEl = document.getElementById(`l2-c-stat-${i}`);
        if (!M.isNum(diff)) {
          statEl.textContent = '—';
        } else if (diff >= 0.8 && diff <= 10.0) {
          statEl.innerHTML = '<span style="color:#059669;font-weight:600;">อยู่ในช่วง (พล็อต)</span>';
          chargeLogAll.push({ x: r.t, y: diff, label: `t=${r.t}s` });
        } else {
          statEl.innerHTML = '<span style="color:#d97706;">ข้าม (นอก 0.8–10 V)</span>';
        }
        if (M.isNum(vAvg)) {
          chargePts.push({ x: r.t, y: vAvg, label: `t=${r.t}s` });
        }
      });

      const target63 = M.isNum(Vo) ? 0.63 * Vo : NaN;
      const curveC = chargePts.length ? [{ x: 0, y: 0 }, ...chargePts] : [];
      const tauC_lin = M.findCrossingX(curveC, target63);
      const C_charge_lin = M.isNum(tauC_lin) && M.isNum(R_ohm) && R_ohm > 0 ? (tauC_lin / R_ohm) * 1e6 : NaN;
      const errC_lin = M.percentError(C_charge_lin, Clabel);

      const slC = computeSemiLogFit(chargeLogAll);
      const C_charge_log = M.isNum(slC.slope) && M.isNum(R_ohm) && slC.slope < 0 ? (-1 / (R_ohm * slC.slope)) * 1e6 : NaN;
      const errC_log = M.percentError(C_charge_log, Clabel);

      document.getElementById('lab2-charge-metrics').innerHTML = `
        <div class="metric-box highlight">
          <div class="metric-label">กราฟ 1: จุดตัด 0.63 V_o (${M.fmt(target63, 2)} V)</div>
          <div class="metric-value">τ = ${M.fmt(tauC_lin, 2)} s</div>
          <div class="metric-sub">C = ${M.fmt(C_charge_lin, 2)} μF • %Err = ${M.isNum(errC_lin) ? M.fmtFixed(errC_lin, 2) + '%' : '—'}</div>
        </div>
        <div class="metric-box good">
          <div class="metric-label">กราฟ 2 (Semi-Log): Slope = −1/RC</div>
          <div class="metric-value">C = ${M.fmt(C_charge_log, 2)} μF</div>
          <div class="metric-sub">Slope = ${M.fmt(slC.slope, 4)} s⁻¹ • %Err = ${M.isNum(errC_log) ? M.fmtFixed(errC_log, 2) + '%' : '—'}</div>
        </div>
      `;

      // Render Graph 1 (Charge Linear)
      const g1Guides = [];
      const g1Special = [];
      if (M.isNum(target63) && M.isNum(tauC_lin)) {
        g1Guides.push(
          { x1: 'min', y1: target63, x2: tauC_lin, y2: target63, color: '#dc2626', dash: [5, 4], label: `0.63 V_o = ${M.fmt(target63, 2)} V`, lx: 'min', ly: target63 },
          { x1: tauC_lin, y1: 'min', x2: tauC_lin, y2: target63, color: '#dc2626', dash: [5, 4] }
        );
        g1Special.push({
          x: tauC_lin,
          y: target63,
          color: '#dc2626',
          label: `τ = ${M.fmt(tauC_lin, 2)} s`,
          tooltipLabel: 'จุดตัด 0.63 V_o (τ = RC)'
        });
      }
      g1.render({
        title: 'กราฟการอัดประจุ V_C(t) vs t',
        exportName: 'CMU_Lab2_G1_Charge_Linear',
        xLabel: 'เวลา t (s)',
        yLabel: 'ความต่างศักย์ V_C (V)',
        xUnit: 's',
        yUnit: 'V',
        forceZeroX: true,
        forceZeroY: true,
        extraBounds: M.isNum(Vo) ? { maxY: Vo } : null,
        guides: g1Guides,
        specialPoints: g1Special,
        series: [{ name: 'V_C(t) อัดประจุ', points: chargePts, mode: 'smooth', color: '#1d4ed8', shape: 'circle' }]
      });

      // Render Graph 2 (Charge Semi-Log)
      const g2Special = [];
      const g2Guides = [];
      if (slC.A && slC.B) {
        g2Special.push(
          { x: slC.A.x, y: slC.A.y, color: '#dc2626', label: `A (${M.fmt(slC.A.x, 1)}, ${M.fmt(slC.A.y, 2)})`, tooltipLabel: 'จุด A บนเส้น Best-fit' },
          { x: slC.B.x, y: slC.B.y, color: '#059669', label: `B (${M.fmt(slC.B.x, 1)}, ${M.fmt(slC.B.y, 2)})`, tooltipLabel: 'จุด B บนเส้น Best-fit', dx: -95, dy: -12 }
        );
        g2Guides.push(
          { x1: slC.A.x, y1: 'min', x2: slC.A.x, y2: slC.A.y, color: '#dc2626', dash: [4, 4] },
          { x1: slC.B.x, y1: 'min', x2: slC.B.x, y2: slC.B.y, color: '#059669', dash: [4, 4] }
        );
      }
      g2.render({
        title: 'กราฟ Semi-Log (อัดประจุ): V_o − V_C(t) vs t',
        exportName: 'CMU_Lab2_G2_Charge_SemiLog',
        xLabel: 'เวลา t (s)',
        yLabel: 'V_o − V_C(t) (V) [Log Scale]',
        xUnit: 's',
        yUnit: 'V',
        logMin: 0.8,
        logMax: 10,
        guides: g2Guides,
        specialPoints: g2Special,
        series: [{ name: 'V_o − V_C(t)', points: slC.valid, mode: 'linear', color: '#1d4ed8', shape: 'circle' }]
      });

      // --- Part 2: Discharging ---
      const disPts = [];
      const disLogAll = [];
      state.discharge.forEach((r, i) => {
        const vAvg = avgPair(r.v1, r.v2);
        document.getElementById(`l2-d-avg-${i}`).textContent = M.fmt(vAvg, 3);
        const statEl = document.getElementById(`l2-d-stat-${i}`);
        if (!M.isNum(vAvg)) {
          statEl.textContent = '—';
        } else if (vAvg >= 0.8 && vAvg <= 10.0) {
          statEl.innerHTML = '<span style="color:#059669;font-weight:600;">อยู่ในช่วง (พล็อต)</span>';
          disLogAll.push({ x: r.t, y: vAvg, label: `t=${r.t}s` });
        } else {
          statEl.innerHTML = '<span style="color:#d97706;">ข้าม (นอก 0.8–10 V)</span>';
        }
        if (M.isNum(vAvg)) {
          disPts.push({ x: r.t, y: vAvg, label: `t=${r.t}s` });
        }
      });

      const target37 = M.isNum(Vo) ? 0.37 * Vo : NaN;
      const curveD = disPts.length && M.isNum(Vo) ? [{ x: 0, y: Vo }, ...disPts] : disPts;
      const tauD_lin = M.findCrossingX(curveD, target37);
      const C_dis_lin = M.isNum(tauD_lin) && M.isNum(R_ohm) && R_ohm > 0 ? (tauD_lin / R_ohm) * 1e6 : NaN;
      const errD_lin = M.percentError(C_dis_lin, Clabel);

      const slD = computeSemiLogFit(disLogAll);
      const C_dis_log = M.isNum(slD.slope) && M.isNum(R_ohm) && slD.slope < 0 ? (-1 / (R_ohm * slD.slope)) * 1e6 : NaN;
      const errD_log = M.percentError(C_dis_log, Clabel);

      document.getElementById('lab2-discharge-metrics').innerHTML = `
        <div class="metric-box highlight">
          <div class="metric-label">กราฟ 3: จุดตัด 0.37 V_o (${M.fmt(target37, 2)} V)</div>
          <div class="metric-value">τ = ${M.fmt(tauD_lin, 2)} s</div>
          <div class="metric-sub">C = ${M.fmt(C_dis_lin, 2)} μF • %Err = ${M.isNum(errD_lin) ? M.fmtFixed(errD_lin, 2) + '%' : '—'}</div>
        </div>
        <div class="metric-box good">
          <div class="metric-label">กราฟ 4 (Semi-Log): Slope = −1/RC</div>
          <div class="metric-value">C = ${M.fmt(C_dis_log, 2)} μF</div>
          <div class="metric-sub">Slope = ${M.fmt(slD.slope, 4)} s⁻¹ • %Err = ${M.isNum(errD_log) ? M.fmtFixed(errD_log, 2) + '%' : '—'}</div>
        </div>
      `;

      // Render Graph 3 (Discharge Linear)
      const g3Guides = [];
      const g3Special = [];
      if (M.isNum(target37) && M.isNum(tauD_lin)) {
        g3Guides.push(
          { x1: 'min', y1: target37, x2: tauD_lin, y2: target37, color: '#dc2626', dash: [5, 4], label: `0.37 V_o = ${M.fmt(target37, 2)} V`, lx: 'min', ly: target37 },
          { x1: tauD_lin, y1: 'min', x2: tauD_lin, y2: target37, color: '#dc2626', dash: [5, 4] }
        );
        g3Special.push({
          x: tauD_lin,
          y: target37,
          color: '#dc2626',
          label: `τ = ${M.fmt(tauD_lin, 2)} s`,
          tooltipLabel: 'จุดตัด 0.37 V_o (τ = RC)'
        });
      }
      g3.render({
        title: 'กราฟการคายประจุ V_C(t) vs t',
        exportName: 'CMU_Lab2_G3_Discharge_Linear',
        xLabel: 'เวลา t (s)',
        yLabel: 'ความต่างศักย์ V_C (V)',
        xUnit: 's',
        yUnit: 'V',
        forceZeroX: true,
        forceZeroY: true,
        extraBounds: M.isNum(Vo) ? { maxY: Vo } : null,
        guides: g3Guides,
        specialPoints: g3Special,
        series: [{ name: 'V_C(t) คายประจุ', points: disPts, mode: 'smooth', color: '#0f766e', shape: 'square' }]
      });

      // Render Graph 4 (Discharge Semi-Log)
      const g4Special = [];
      const g4Guides = [];
      if (slD.A && slD.B) {
        g4Special.push(
          { x: slD.A.x, y: slD.A.y, color: '#dc2626', label: `A (${M.fmt(slD.A.x, 1)}, ${M.fmt(slD.A.y, 2)})`, tooltipLabel: 'จุด A บนเส้น Best-fit' },
          { x: slD.B.x, y: slD.B.y, color: '#059669', label: `B (${M.fmt(slD.B.x, 1)}, ${M.fmt(slD.B.y, 2)})`, tooltipLabel: 'จุด B บนเส้น Best-fit', dx: -95, dy: -12 }
        );
        g4Guides.push(
          { x1: slD.A.x, y1: 'min', x2: slD.A.x, y2: slD.A.y, color: '#dc2626', dash: [4, 4] },
          { x1: slD.B.x, y1: 'min', x2: slD.B.x, y2: slD.B.y, color: '#059669', dash: [4, 4] }
        );
      }
      g4.render({
        title: 'กราฟ Semi-Log (คายประจุ): V_C(t) vs t',
        exportName: 'CMU_Lab2_G4_Discharge_SemiLog',
        xLabel: 'เวลา t (s)',
        yLabel: 'V_C(t) (V) [Log Scale]',
        xUnit: 's',
        yUnit: 'V',
        logMin: 0.8,
        logMax: 10,
        guides: g4Guides,
        specialPoints: g4Special,
        series: [{ name: 'V_C(t)', points: slD.valid, mode: 'linear', color: '#0f766e', shape: 'square' }]
      });
    }

    renderShell();
    return {
      refresh: () => {
        [g1, g2, g3, g4].forEach((g) => g && g.lastData && g.render(g.lastData));
      },
      reset: () => {
        state = defaultState();
        syncParamsToUI();
        populateTables();
        recalc();
        saveState(state);
      }
    };
  }

  global.Lab2 = { init, defaultState, sampleState };
})(window);
