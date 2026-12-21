/**
 * lab1.js — การทดลอง ฟ-1: วงจรอนุกรม ขนาน และกฎของโอห์ม
 */
(function (global) {
  'use strict';

  const M = global.MathUtils;
  const G = global.GraphEngine;

  function defaultState() {
    return {
      p1Unit: 'mA',
      p1Rows: [
        { vt: 1, vr1: '', vr2: '', vled: '', it: '' },
        { vt: 2, vr1: '', vr2: '', vled: '', it: '' },
        { vt: 5, vr1: '', vr2: '', vled: '', it: '' },
        { vt: 10, vr1: '', vr2: '', vled: '', it: '' }
      ],
      p2Unit: 'mA',
      p2Rows: [
        { vt: 2, i4: '', i5: '', i6: '', it: '', v4: '', v5: '', v6: '' },
        { vt: 10, i4: '', i5: '', i6: '', it: '', v4: '', v5: '', v6: '' }
      ],
      p3Rows: [
        { id: 'R1', color: '', ohm: '' },
        { id: 'R2', color: '', ohm: '' },
        { id: 'R4', color: '', ohm: '' },
        { id: 'R5', color: '', ohm: '' },
        { id: 'R6', color: '', ohm: '' }
      ]
    };
  }

  function sampleState() {
    return {
      p1Unit: 'mA',
      p1Rows: [
        { vt: 1, vr1: 0.02, vr2: 0.05, vled: 0.93, it: 0.1 },
        { vt: 2, vr1: 0.09, vr2: 0.21, vled: 1.70, it: 0.42 },
        { vt: 5, vr1: 0.98, vr2: 2.15, vled: 1.88, it: 4.55 },
        { vt: 10, vr1: 2.52, vr2: 5.51, vled: 1.98, it: 11.7 }
      ],
      p2Unit: 'mA',
      p2Rows: [
        { vt: 2, i4: 9.05, i5: 4.25, i6: 2.02, it: 15.32, v4: 1.99, v5: 1.99, v6: 2.00 },
        { vt: 10, i4: 45.4, i5: 21.3, i6: 10.05, it: 76.8, v4: 9.98, v5: 9.99, v6: 9.99 }
      ],
      p3Rows: [
        { id: 'R1', color: 220, ohm: 217 },
        { id: 'R2', color: 470, ohm: 472 },
        { id: 'R4', color: 220, ohm: 219 },
        { id: 'R5', color: 470, ohm: 468 },
        { id: 'R6', color: 1000, ohm: 992 }
      ]
    };
  }

  function init(container, getState, saveState) {
    let state = Object.assign(defaultState(), getState() || {});
    let graph1 = null;

    function renderShell() {
      container.innerHTML = `
        <div class="lab-toolbar">
          <div>
            <h2>การทดลอง ฟ-1: วงจรอนุกรม ขนาน และกฎของโอห์ม</h2>
            <p>บันทึกค่าความต่างศักย์และกระแสไฟฟ้า พล็อตกราฟความสัมพันธ์ I–V ของ R1, R2 และ LED พร้อมหาความต้านทานจากความชัน</p>
          </div>
          <div class="toolbar-actions">
            <button type="button" class="btn btn-primary" id="lab1-sample">Load Sample Data</button>
            <button type="button" class="btn btn-danger-outline" id="lab1-clear">ล้างข้อมูลแท็บนี้</button>
          </div>
        </div>

        <!-- Part 1 -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 1</span> วงจรอนุกรมและกฎของโอห์ม (R1, R2, LED)</h3>
            <label class="ctrl-item">
              หน่วยกระแส I_t:
              <select id="lab1-p1-unit">
                <option value="mA" ${state.p1Unit === 'mA' ? 'selected' : ''}>mA (มิลลิแอมแปร์)</option>
                <option value="A" ${state.p1Unit === 'A' ? 'selected' : ''}>A (แอมแปร์)</option>
              </select>
            </label>
          </div>

          <div class="split-grid">
            <div class="card">
              <div class="card-header"><h3>ตารางบันทึกผลตอนที่ 1 (วงจรอนุกรม)</h3></div>
              <div class="card-body">
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>V_total (V)</th>
                        <th>V_R1 (V)</th>
                        <th>V_R2 (V)</th>
                        <th>V_LED (V)</th>
                        <th id="lab1-p1-it-hdr">I_t (${state.p1Unit})</th>
                        <th>V_sum (V)</th>
                      </tr>
                    </thead>
                    <tbody id="lab1-p1-tbody"></tbody>
                  </table>
                </div>

                <div class="results-grid" id="lab1-p1-metrics"></div>

                <div class="formula-box">
                  <strong>สูตรที่ใช้:</strong>
                  <code>V_sum = V_R1 + V_R2 + V_LED</code> &nbsp;|&nbsp;
                  <code>Slope = ΔI / ΔV</code> (Best-fit Linear Regression) &nbsp;|&nbsp;
                  <code>R = 1 / Slope(A/V)</code> (แปลง mA → A อัตโนมัติเมื่อเลือก mA)
                </div>
              </div>
            </div>

            <div>
              ${G.createGraphCardHTML('lab1-g1', 'กราฟตอนที่ 1: กระแส I_t vs ความต่างศักย์ V (R1, R2, LED)', {
                type: 'linear',
                majorX: 10,
                majorY: 10,
                minorPerMajor: 10,
                breakX: 'off',
                breakY: 'off'
              })}
            </div>
          </div>
        </div>

        <!-- Part 2 -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 2</span> วงจรขนาน (R4, R5, R6)</h3>
            <label class="ctrl-item">
              หน่วยกระแส:
              <select id="lab1-p2-unit">
                <option value="mA" ${state.p2Unit === 'mA' ? 'selected' : ''}>mA (มิลลิแอมแปร์)</option>
                <option value="A" ${state.p2Unit === 'A' ? 'selected' : ''}>A (แอมแปร์)</option>
              </select>
            </label>
          </div>

          <div class="card">
            <div class="card-header"><h3>ตารางบันทึกผลและคำนวณวงจรขนาน</h3></div>
            <div class="card-body">
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>V_total (V)</th>
                      <th class="l1p2u">I4 (${state.p2Unit})</th>
                      <th class="l1p2u">I5 (${state.p2Unit})</th>
                      <th class="l1p2u">I6 (${state.p2Unit})</th>
                      <th class="l1p2u">I_t (${state.p2Unit})</th>
                      <th>V4 (V)</th>
                      <th>V5 (V)</th>
                      <th>V6 (V)</th>
                    </tr>
                  </thead>
                  <tbody id="lab1-p2-tbody"></tbody>
                </table>
              </div>

              <div class="table-wrap" style="margin-top:12px;">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>V_total (V)</th>
                      <th>R4 = V4/I4 (Ω)</th>
                      <th>R5 = V5/I5 (Ω)</th>
                      <th>R6 = V6/I6 (Ω)</th>
                      <th>R_t = V_total/I_t (Ω)</th>
                      <th>R'_t = (1/R4+1/R5+1/R6)⁻¹ (Ω)</th>
                      <th>% Diff (R_t vs R'_t)</th>
                    </tr>
                  </thead>
                  <tbody id="lab1-p2-calc"></tbody>
                </table>
              </div>

              <div class="formula-box">
                <strong>สูตรที่ใช้:</strong>
                <code>R_i = V_i / I_i</code> &nbsp;|&nbsp;
                <code>R_t = V_total / I_t</code> &nbsp;|&nbsp;
                <code>1/R'_t = 1/R4 + 1/R5 + 1/R6</code>
              </div>
            </div>
          </div>
        </div>

        <!-- Part 3 -->
        <div class="section-block">
          <div class="section-title-bar">
            <h3 class="section-title"><span class="section-badge">ตอนที่ 3</span> ตารางเปรียบเทียบค่าความต้านทาน</h3>
          </div>
          <div class="card">
            <div class="card-body">
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>ตัวต้านทาน</th>
                      <th>จากรหัสสี (Ω)</th>
                      <th>จากโอห์มมิเตอร์ (Ω)</th>
                      <th>จากการทดลองตอนที่ 1–2 (Ω)</th>
                      <th>% Error เทียบโอห์มมิเตอร์</th>
                      <th>% Error เทียบรหัสสี</th>
                    </tr>
                  </thead>
                  <tbody id="lab1-p3-tbody"></tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      `;

      graph1 = new G.GraphPaper('lab1-g1', {
        type: 'linear',
        majorX: 10,
        majorY: 10,
        minorPerMajor: 10,
        breakX: 'off',
        breakY: 'off'
      });

      bindShellEvents();
      populateTables();
      recalc();
    }

    function bindShellEvents() {
      document.getElementById('lab1-sample').addEventListener('click', () => {
        state = sampleState();
        document.getElementById('lab1-p1-unit').value = state.p1Unit;
        document.getElementById('lab1-p2-unit').value = state.p2Unit;
        populateTables();
        recalc();
        saveState(state);
      });

      document.getElementById('lab1-clear').addEventListener('click', () => {
        state = defaultState();
        populateTables();
        recalc();
        saveState(state);
      });

      document.getElementById('lab1-p1-unit').addEventListener('change', (e) => {
        state.p1Unit = e.target.value;
        document.getElementById('lab1-p1-it-hdr').textContent = `I_t (${state.p1Unit})`;
        recalc();
        saveState(state);
      });

      document.getElementById('lab1-p2-unit').addEventListener('change', (e) => {
        state.p2Unit = e.target.value;
        container.querySelectorAll('.l1p2u').forEach((el, idx) => {
          const names = ['I4', 'I5', 'I6', 'I_t'];
          el.textContent = `${names[idx]} (${state.p2Unit})`;
        });
        recalc();
        saveState(state);
      });
    }

    function populateTables() {
      // Part 1 table
      const tb1 = document.getElementById('lab1-p1-tbody');
      tb1.innerHTML = state.p1Rows
        .map(
          (r, i) => `
          <tr>
            <td class="calc">${r.vt}</td>
            <td><input type="number" step="any" data-p1="${i}" data-k="vr1" value="${r.vr1}" /></td>
            <td><input type="number" step="any" data-p1="${i}" data-k="vr2" value="${r.vr2}" /></td>
            <td><input type="number" step="any" data-p1="${i}" data-k="vled" value="${r.vled}" /></td>
            <td><input type="number" step="any" data-p1="${i}" data-k="it" value="${r.it}" /></td>
            <td class="calc" id="l1-vsum-${i}">—</td>
          </tr>
        `
        )
        .join('');

      tb1.querySelectorAll('input').forEach((inp) => {
        inp.addEventListener('input', () => {
          const i = Number(inp.dataset.p1);
          const k = inp.dataset.k;
          state.p1Rows[i][k] = inp.value;
          recalc();
          saveState(state);
        });
      });

      // Part 2 table
      const tb2 = document.getElementById('lab1-p2-tbody');
      tb2.innerHTML = state.p2Rows
        .map(
          (r, i) => `
          <tr>
            <td class="calc">${r.vt}</td>
            <td><input type="number" step="any" data-p2="${i}" data-k="i4" value="${r.i4}" /></td>
            <td><input type="number" step="any" data-p2="${i}" data-k="i5" value="${r.i5}" /></td>
            <td><input type="number" step="any" data-p2="${i}" data-k="i6" value="${r.i6}" /></td>
            <td><input type="number" step="any" data-p2="${i}" data-k="it" value="${r.it}" /></td>
            <td><input type="number" step="any" data-p2="${i}" data-k="v4" value="${r.v4}" /></td>
            <td><input type="number" step="any" data-p2="${i}" data-k="v5" value="${r.v5}" /></td>
            <td><input type="number" step="any" data-p2="${i}" data-k="v6" value="${r.v6}" /></td>
          </tr>
        `
        )
        .join('');

      tb2.querySelectorAll('input').forEach((inp) => {
        inp.addEventListener('input', () => {
          const i = Number(inp.dataset.p2);
          const k = inp.dataset.k;
          state.p2Rows[i][k] = inp.value;
          recalc();
          saveState(state);
        });
      });

      // Part 3 table
      const tb3 = document.getElementById('lab1-p3-tbody');
      tb3.innerHTML = state.p3Rows
        .map(
          (r, i) => `
          <tr>
            <td class="calc">${r.id}</td>
            <td><input type="number" step="any" data-p3="${i}" data-k="color" value="${r.color}" /></td>
            <td><input type="number" step="any" data-p3="${i}" data-k="ohm" value="${r.ohm}" /></td>
            <td class="calc" id="l1-p3-exp-${r.id}">—</td>
            <td class="calc" id="l1-p3-err-ohm-${r.id}">—</td>
            <td class="calc" id="l1-p3-err-col-${r.id}">—</td>
          </tr>
        `
        )
        .join('');

      tb3.querySelectorAll('input').forEach((inp) => {
        inp.addEventListener('input', () => {
          const i = Number(inp.dataset.p3);
          const k = inp.dataset.k;
          state.p3Rows[i][k] = inp.value;
          recalc();
          saveState(state);
        });
      });
    }

    function recalc() {
      // --- Part 1 ---
      const p1Scale = state.p1Unit === 'mA' ? 1e-3 : 1;
      const ptsR1 = [];
      const ptsR2 = [];
      const ptsLED = [];

      state.p1Rows.forEach((r, i) => {
        const vr1 = M.parseNum(r.vr1);
        const vr2 = M.parseNum(r.vr2);
        const vled = M.parseNum(r.vled);
        const it = M.parseNum(r.it);
        const sumEl = document.getElementById(`l1-vsum-${i}`);
        if (M.isNum(vr1) && M.isNum(vr2) && M.isNum(vled)) {
          const vsum = vr1 + vr2 + vled;
          const diff = vsum - r.vt;
          sumEl.textContent = `${M.fmtFixed(vsum, 2)} (${diff >= 0 ? '+' : ''}${M.fmtFixed(diff, 2)})`;
        } else {
          sumEl.textContent = '—';
        }
        if (M.isNum(vr1) && M.isNum(it)) ptsR1.push({ x: vr1, y: it, label: `R1 (${r.vt}V)` });
        if (M.isNum(vr2) && M.isNum(it)) ptsR2.push({ x: vr2, y: it, label: `R2 (${r.vt}V)` });
        if (M.isNum(vled) && M.isNum(it)) ptsLED.push({ x: vled, y: it, label: `LED (${r.vt}V)` });
      });

      const regR1 = M.linearRegression(ptsR1);
      const regR2 = M.linearRegression(ptsR2);
      const slopeR1_A = M.isNum(regR1.slope) ? regR1.slope * p1Scale : NaN;
      const slopeR2_A = M.isNum(regR2.slope) ? regR2.slope * p1Scale : NaN;
      const R1_exp = M.isNum(slopeR1_A) && Math.abs(slopeR1_A) > 1e-12 ? 1 / slopeR1_A : NaN;
      const R2_exp = M.isNum(slopeR2_A) && Math.abs(slopeR2_A) > 1e-12 ? 1 / slopeR2_A : NaN;

      document.getElementById('lab1-p1-metrics').innerHTML = `
        <div class="metric-box highlight">
          <div class="metric-label">R1 จากกราฟ (1/Slope)</div>
          <div class="metric-value">${M.fmt(R1_exp, 2)} Ω</div>
          <div class="metric-sub">Slope = ${M.fmt(regR1.slope, 4)} ${state.p1Unit}/V • R² = ${M.fmtFixed(regR1.r2, 4)}</div>
        </div>
        <div class="metric-box good">
          <div class="metric-label">R2 จากกราฟ (1/Slope)</div>
          <div class="metric-value">${M.fmt(R2_exp, 2)} Ω</div>
          <div class="metric-sub">Slope = ${M.fmt(regR2.slope, 4)} ${state.p1Unit}/V • R² = ${M.fmtFixed(regR2.r2, 4)}</div>
        </div>
      `;

      graph1.render({
        title: 'กราฟ I_t กับความต่างศักย์ V ของ R1, R2 และ LED',
        exportName: 'CMU_Lab1_Part1_IV_Graph',
        xLabel: 'ความต่างศักย์ V (V)',
        yLabel: `กระแสไฟฟ้า I_t (${state.p1Unit})`,
        xUnit: 'V',
        yUnit: state.p1Unit,
        forceZeroX: true,
        forceZeroY: true,
        series: [
          { name: 'R1 (Best-fit)', points: ptsR1, mode: 'linear', extendToZero: true, color: '#1d4ed8', shape: 'circle' },
          { name: 'R2 (Best-fit)', points: ptsR2, mode: 'linear', extendToZero: true, color: '#059669', shape: 'square' },
          { name: 'LED (Curve)', points: ptsLED, mode: 'smooth', color: '#e11d48', shape: 'triangle' }
        ]
      });

      // --- Part 2 ---
      const p2Scale = state.p2Unit === 'mA' ? 1e-3 : 1;
      const r4List = [], r5List = [], r6List = [], rtList = [], rtpList = [];
      const calcRowsHtml = state.p2Rows
        .map((r) => {
          const i4 = M.parseNum(r.i4) * p2Scale;
          const i5 = M.parseNum(r.i5) * p2Scale;
          const i6 = M.parseNum(r.i6) * p2Scale;
          const it = M.parseNum(r.it) * p2Scale;
          const v4 = M.parseNum(r.v4);
          const v5 = M.parseNum(r.v5);
          const v6 = M.parseNum(r.v6);

          const R4 = M.isNum(v4) && M.isNum(i4) && i4 !== 0 ? v4 / i4 : NaN;
          const R5 = M.isNum(v5) && M.isNum(i5) && i5 !== 0 ? v5 / i5 : NaN;
          const R6 = M.isNum(v6) && M.isNum(i6) && i6 !== 0 ? v6 / i6 : NaN;
          const Rt = M.isNum(it) && it !== 0 ? r.vt / it : NaN;
          const Rtp = M.isNum(R4) && M.isNum(R5) && M.isNum(R6) ? 1 / (1 / R4 + 1 / R5 + 1 / R6) : NaN;
          const pdiff = M.percentDiff(Rt, Rtp);

          if (M.isNum(R4)) r4List.push(R4);
          if (M.isNum(R5)) r5List.push(R5);
          if (M.isNum(R6)) r6List.push(R6);
          if (M.isNum(Rt)) rtList.push(Rt);
          if (M.isNum(Rtp)) rtpList.push(Rtp);

          return `
            <tr>
              <td class="calc">${r.vt} V</td>
              <td class="calc">${M.fmt(R4, 2)}</td>
              <td class="calc">${M.fmt(R5, 2)}</td>
              <td class="calc">${M.fmt(R6, 2)}</td>
              <td class="calc">${M.fmt(Rt, 2)}</td>
              <td class="calc">${M.fmt(Rtp, 2)}</td>
              <td class="calc">${M.isNum(pdiff) ? M.fmtFixed(pdiff, 2) + '%' : '—'}</td>
            </tr>
          `;
        })
        .join('');

      const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : NaN);
      const R4_avg = avg(r4List);
      const R5_avg = avg(r5List);
      const R6_avg = avg(r6List);
      const Rt_avg = avg(rtList);
      const Rtp_avg = avg(rtpList);

      document.getElementById('lab1-p2-calc').innerHTML =
        calcRowsHtml +
        `
        <tr style="background:#eff6ff;font-weight:700;">
          <td>ค่าเฉลี่ย</td>
          <td class="num">${M.fmt(R4_avg, 2)}</td>
          <td class="num">${M.fmt(R5_avg, 2)}</td>
          <td class="num">${M.fmt(R6_avg, 2)}</td>
          <td class="num">${M.fmt(Rt_avg, 2)}</td>
          <td class="num">${M.fmt(Rtp_avg, 2)}</td>
          <td class="num">${M.isNum(M.percentDiff(Rt_avg, Rtp_avg)) ? M.fmtFixed(M.percentDiff(Rt_avg, Rtp_avg), 2) + '%' : '—'}</td>
        </tr>
      `;

      // --- Part 3 Comparison ---
      const expMap = { R1: R1_exp, R2: R2_exp, R4: R4_avg, R5: R5_avg, R6: R6_avg };
      state.p3Rows.forEach((r) => {
        const expVal = expMap[r.id];
        const ohmVal = M.parseNum(r.ohm);
        const colVal = M.parseNum(r.color);
        const errOhm = M.percentError(expVal, ohmVal);
        const errCol = M.percentError(expVal, colVal);
        const elExp = document.getElementById(`l1-p3-exp-${r.id}`);
        const elOhm = document.getElementById(`l1-p3-err-ohm-${r.id}`);
        const elCol = document.getElementById(`l1-p3-err-col-${r.id}`);
        if (elExp) elExp.textContent = M.fmt(expVal, 2);
        if (elOhm) elOhm.textContent = M.isNum(errOhm) ? `${M.fmtFixed(errOhm, 2)}%` : '—';
        if (elCol) elCol.textContent = M.isNum(errCol) ? `${M.fmtFixed(errCol, 2)}%` : '—';
      });
    }

    renderShell();
    return {
      refresh: () => {
        if (graph1 && graph1.lastData) graph1.render(graph1.lastData);
      },
      reset: () => {
        state = defaultState();
        populateTables();
        recalc();
        saveState(state);
      }
    };
  }

  global.Lab1 = { init, defaultState, sampleState };
})(window);
