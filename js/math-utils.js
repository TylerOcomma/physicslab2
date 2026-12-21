/**
 * math-utils.js
 * Scientific math, nice-step auto-scaling, grid coordinate helpers,
 * linear regression, smooth interpolation, and Rowland-Ferry area solver.
 */
(function (global) {
  'use strict';

  const NICE_MANTISSAS = [1, 2, 2.5, 5, 10];

  function isNum(v) {
    return typeof v === 'number' && Number.isFinite(v);
  }

  function parseNum(v) {
    if (v === '' || v === null || v === undefined) return NaN;
    const n = Number(v);
    return Number.isFinite(n) ? n : NaN;
  }

  function fmt(v, digits = 3) {
    if (!isNum(v)) return '—';
    if (Math.abs(v) === 0) return (0).toFixed(Math.min(digits, 2));
    if (Math.abs(v) >= 1e6 || (Math.abs(v) > 0 && Math.abs(v) < 1e-4)) {
      return v.toExponential(digits);
    }
    return Number(v.toFixed(digits)).toString();
  }

  function fmtFixed(v, digits = 2) {
    if (!isNum(v)) return '—';
    return v.toFixed(digits);
  }

  function percentError(exp, theo) {
    if (!isNum(exp) || !isNum(theo) || theo === 0) return NaN;
    return (Math.abs(exp - theo) / Math.abs(theo)) * 100;
  }

  function percentDiff(a, b) {
    if (!isNum(a) || !isNum(b)) return NaN;
    const avg = (Math.abs(a) + Math.abs(b)) / 2;
    if (avg === 0) return 0;
    return (Math.abs(a - b) / avg) * 100;
  }

  /**
   * Pick the smallest nice step >= rawStep from {1, 2, 2.5, 5} * 10^n
   */
  function niceStep(rawStep) {
    if (!isNum(rawStep) || rawStep <= 0) return 1;
    const exp = Math.floor(Math.log10(rawStep));
    const base = Math.pow(10, exp);
    const norm = rawStep / base;
    for (let i = 0; i < NICE_MANTISSAS.length; i++) {
      if (norm <= NICE_MANTISSAS[i] + 1e-12) {
        const res = NICE_MANTISSAS[i] * base;
        return Number(res.toPrecision(12));
      }
    }
    return Number((10 * base).toPrecision(12));
  }

  /**
   * Tight auto-fit axis: fills ~92% of the graph paper with clean rounded bounds.
   */
  function autoFitAxis(minVal, maxVal, majorCount, opts = {}) {
    const majors = Math.max(2, Math.round(majorCount || 10));
    const forceZero = opts.forceZero !== undefined ? opts.forceZero : false;
    const breakMode = opts.breakMode || 'off';

    if (!isNum(minVal) || !isNum(maxVal)) {
      return { min: 0, firstMajorVal: 0, max: majors, step: 1, majors, hasBreak: false, breakOffsetMajors: 0 };
    }

    if (minVal === maxVal) {
      const pad = Math.abs(minVal) > 0 ? Math.abs(minVal) * 0.15 : 1;
      minVal -= pad;
      maxVal += pad;
    }

    const span = maxVal - minVal;
    const pad = span * 0.06;

    // Check break axis
    const shouldAutoBreak = !forceZero && minVal > 0 && span > 0 && minVal / maxVal >= 0.35;
    const useBreak = breakMode === 'on' ? minVal > 0 : breakMode === 'off' ? false : shouldAutoBreak;

    if (useBreak) {
      const usableMajors = Math.max(2, majors - 1);
      const lo = Math.max(0, minVal - pad);
      const hi = maxVal + pad;
      const step = Number(((hi - lo) / usableMajors).toPrecision(4));
      const firstMajorVal = Number(lo.toPrecision(4));
      if (firstMajorVal <= 0) {
        return autoFitAxis(minVal, maxVal, majors, { ...opts, breakMode: 'off' });
      }
      return {
        min: firstMajorVal - step,
        firstMajorVal,
        max: Number((firstMajorVal + step * usableMajors).toPrecision(6)),
        step,
        majors,
        hasBreak: true,
        breakOffsetMajors: 1
      };
    }

    let lo = forceZero ? Math.min(0, minVal) : minVal - pad;
    if (forceZero && minVal >= 0) lo = 0;
    else if (!forceZero && minVal >= 0 && lo < 0) lo = 0;

    let hi = forceZero ? Math.max(0, maxVal + pad) : maxVal + pad;
    if (hi <= lo) hi = lo + 1;

    const step = Number(((hi - lo) / majors).toPrecision(4));
    const cleanLo = Number(lo.toPrecision(5));
    return {
      min: cleanLo,
      firstMajorVal: cleanLo,
      max: Number((cleanLo + step * majors).toPrecision(6)),
      step,
      majors,
      hasBreak: false,
      breakOffsetMajors: 0
    };
  }

  /**
   * Manual axis from explicit user min / max.
   */
  function manualAxis(userMin, userMax, majorCount) {
    const majors = Math.max(2, Math.round(majorCount || 10));
    let lo = isNum(userMin) ? userMin : 0;
    let hi = isNum(userMax) ? userMax : lo + majors;
    if (hi <= lo) hi = lo + 1;
    const step = Number(((hi - lo) / majors).toPrecision(6));
    return {
      min: lo,
      firstMajorVal: lo,
      max: hi,
      step,
      majors,
      hasBreak: false,
      breakOffsetMajors: 0
    };
  }

  /**
   * Auto-scale a linear axis onto `majorCount` major grid divisions.
   * Supports Break Axis when minVal is far from 0.
   */
  function autoScaleAxis(minVal, maxVal, majorCount, opts = {}) {
    const majors = Math.max(2, Math.round(majorCount || 10));
    const forceZero = opts.forceZero !== undefined ? opts.forceZero : false;
    const breakMode = opts.breakMode || 'auto'; // 'auto' | 'on' | 'off'

    if (!isNum(minVal) || !isNum(maxVal)) {
      return {
        min: 0,
        max: majors,
        step: 1,
        majors,
        hasBreak: false,
        breakOffsetMajors: 0
      };
    }

    if (minVal === maxVal) {
      const pad = Math.abs(minVal) > 0 ? Math.abs(minVal) * 0.2 : 1;
      minVal -= pad;
      maxVal += pad;
    }

    // Decide whether to use break axis (only when all data > 0 and not forced to zero)
    const span = maxVal - minVal;
    const shouldAutoBreak =
      !forceZero &&
      minVal > 0 &&
      span > 0 &&
      minVal / maxVal >= 0.45 &&
      minVal > span * 1.2;

    const useBreak =
      breakMode === 'on'
        ? minVal > 0
        : breakMode === 'off'
          ? false
          : shouldAutoBreak;

    if (useBreak) {
      // Reserve 1 major grid at the start for the break symbol (0 -> break -> firstMajorVal)
      const usableMajors = Math.max(2, majors - 1);
      // Slight headroom so points don't sit right on top edge
      const rawStep = (span * 1.08) / usableMajors;
      let step = niceStep(rawStep);
      // Pick firstMajorVal as multiple of step <= minVal
      let firstMajorVal = Math.floor((minVal - step * 0.15) / step) * step;
      if (firstMajorVal < 0) firstMajorVal = 0;
      // Ensure maxVal fits inside usableMajors from firstMajorVal
      while (firstMajorVal + step * usableMajors < maxVal - 1e-12) {
        step = niceStep(step * 1.01);
        firstMajorVal = Math.floor((minVal - step * 0.1) / step) * step;
        if (firstMajorVal < 0) firstMajorVal = 0;
      }
      firstMajorVal = Number(firstMajorVal.toPrecision(12));
      if (firstMajorVal <= 0) {
        // No actual break needed if firstMajorVal reaches 0
        return autoScaleAxis(minVal, maxVal, majors, { ...opts, breakMode: 'off' });
      }
      return {
        min: firstMajorVal - step, // virtual value at grid 0 (not linear in first cell)
        firstMajorVal,
        max: Number((firstMajorVal + step * usableMajors).toPrecision(12)),
        step,
        majors,
        hasBreak: true,
        breakOffsetMajors: 1
      };
    }

    // Standard linear axis (no break)
    let lo = forceZero ? Math.min(0, minVal) : minVal >= 0 ? 0 : minVal;
    let hi = forceZero ? Math.max(0, maxVal) : maxVal <= 0 ? 0 : maxVal;
    const totalSpan = hi - lo || 1;
    let step = niceStep((totalSpan * 1.03) / majors);
    let niceLo = Math.floor(lo / step) * step;
    if (lo >= 0) niceLo = 0;
    while (niceLo + step * majors < hi - 1e-12) {
      step = niceStep(step * 1.01);
      niceLo = lo >= 0 ? 0 : Math.floor(lo / step) * step;
    }
    niceLo = Number(niceLo.toPrecision(12));
    return {
      min: niceLo,
      firstMajorVal: niceLo,
      max: Number((niceLo + step * majors).toPrecision(12)),
      step,
      majors,
      hasBreak: false,
      breakOffsetMajors: 0
    };
  }

  /**
   * Convert a data value to major-grid position (0 .. majors)
   */
  function valueToMajorPos(val, axis) {
    if (!isNum(val) || !axis) return NaN;
    if (axis.isLog) {
      const logMin = Math.log10(axis.logMin);
      const logMax = Math.log10(axis.logMax);
      return ((Math.log10(val) - logMin) / (logMax - logMin)) * axis.majors;
    }
    if (axis.hasBreak) {
      return axis.breakOffsetMajors + (val - axis.firstMajorVal) / axis.step;
    }
    return (val - axis.min) / axis.step;
  }

  function majorPosToValue(pos, axis) {
    if (!isNum(pos) || !axis) return NaN;
    if (axis.isLog) {
      const logMin = Math.log10(axis.logMin);
      const logMax = Math.log10(axis.logMax);
      const frac = pos / axis.majors;
      return Math.pow(10, logMin + frac * (logMax - logMin));
    }
    if (axis.hasBreak) {
      return axis.firstMajorVal + (pos - axis.breakOffsetMajors) * axis.step;
    }
    return axis.min + pos * axis.step;
  }

  /**
   * Format grid coordinate description for a value on a linear or semi-log axis.
   * E.g. "ช่องใหญ่ที่ 2 + 5.0 ช่องเล็ก (รวม 25.0 ช่องเล็ก)"
   */
  function describeGridCoord(val, axis, minorPerMajor) {
    if (!isNum(val) || !axis) return '—';
    const mpm = minorPerMajor || 10;

    if (axis.isLog) {
      if (val <= 0) return 'นอกช่วงล็อก (≤ 0)';
      if (val < axis.logMin - 1e-9 || val > axis.logMax + 1e-9) {
        return `นอกช่วง (${fmt(axis.logMin, 3)}–${fmt(axis.logMax, 3)})`;
      }
      // Dynamically find surrounding major log ticks across any decade
      const expLo = Math.floor(Math.log10(axis.logMin));
      const expHi = Math.ceil(Math.log10(axis.logMax));
      const ticks = [];
      for (let e = expLo; e <= expHi; e++) {
        const base = Math.pow(10, e);
        for (let m = 1; m <= 9; m++) {
          const t = Number((m * base).toPrecision(10));
          if (t >= axis.logMin * 0.999 && t <= axis.logMax * 1.001) ticks.push(t);
        }
      }
      if (!ticks.length || ticks[0] > axis.logMin * 1.001) ticks.unshift(axis.logMin);
      if (ticks[ticks.length - 1] < axis.logMax * 0.999) ticks.push(axis.logMax);

      let loTick = ticks[0];
      let hiTick = ticks[ticks.length - 1];
      for (let i = 0; i < ticks.length - 1; i++) {
        if (val >= ticks[i] - 1e-9 && val <= ticks[i + 1] + 1e-9) {
          loTick = ticks[i];
          hiTick = ticks[i + 1];
          break;
        }
      }
      const subCount = (hiTick - loTick) > 0 ? 10 : 10;
      const subStep = (hiTick - loTick) / subCount || 1;
      const subIdx = (val - loTick) / subStep;
      const pct = ((Math.log10(val) - Math.log10(axis.logMin)) /
        (Math.log10(axis.logMax) - Math.log10(axis.logMin))) * 100;
      return `เส้น ${fmt(loTick, 3)} + ${subIdx.toFixed(1)}/${subCount} ช่องย่อย (${pct.toFixed(1)}% ความสูงแกน)`;
    }

    const majorPos = valueToMajorPos(val, axis);
    if (!isNum(majorPos)) return '—';
    const totalMinor = majorPos * mpm;
    const sign = majorPos < 0 ? '-' : '';
    const absMajorPos = Math.abs(majorPos);
    const wholeMajor = Math.floor(absMajorPos + 1e-9);
    let remMinor = (absMajorPos - wholeMajor) * mpm;
    if (Math.abs(remMinor) < 0.05) remMinor = 0;
    const breakNote = axis.hasBreak ? ' (นับจากรอยหยัก=1)' : '';
    return `${sign}ช่องใหญ่ที่ ${wholeMajor} + ${remMinor.toFixed(1)} ช่องเล็ก (รวม ${totalMinor.toFixed(1)} ช่องเล็ก)${breakNote}`;
  }

  /**
   * Ordinary least squares linear regression
   */
  function linearRegression(points) {
    const pts = (points || []).filter((p) => isNum(p.x) && isNum(p.y));
    const n = pts.length;
    if (n < 2) {
      return { slope: NaN, intercept: NaN, r2: NaN, n, predict: () => NaN };
    }
    let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
    for (const p of pts) {
      sx += p.x;
      sy += p.y;
      sxx += p.x * p.x;
      sxy += p.x * p.y;
      syy += p.y * p.y;
    }
    const denom = n * sxx - sx * sx;
    if (Math.abs(denom) < 1e-15) {
      return { slope: NaN, intercept: NaN, r2: NaN, n, predict: () => NaN };
    }
    const slope = (n * sxy - sx * sy) / denom;
    const intercept = (sy - slope * sx) / n;
    const yMean = sy / n;
    let ssTot = 0, ssRes = 0;
    for (const p of pts) {
      const pred = slope * p.x + intercept;
      ssTot += (p.y - yMean) ** 2;
      ssRes += (p.y - pred) ** 2;
    }
    const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 1;
    return {
      slope,
      intercept,
      r2,
      n,
      predict: (x) => slope * x + intercept
    };
  }

  /**
   * Monotone cubic Hermite interpolation (Fritsch-Carlson) for smooth scientific curves
   * without unnatural overshoots.
   */
  function sampleMonotoneSpline(points, samplesPerSeg = 14) {
    const pts = (points || [])
      .filter((p) => isNum(p.x) && isNum(p.y))
      .slice()
      .sort((a, b) => a.x - b.x);
    const n = pts.length;
    if (n <= 2) return pts;

    const dx = [];
    const dy = [];
    const m = [];
    for (let i = 0; i < n - 1; i++) {
      dx.push(pts[i + 1].x - pts[i].x);
      dy.push(pts[i + 1].y - pts[i].y);
      m.push(dx[i] === 0 ? 0 : dy[i] / dx[i]);
    }
    const c1 = [m[0]];
    for (let i = 0; i < n - 2; i++) {
      if (m[i] * m[i + 1] <= 0) {
        c1.push(0);
      } else {
        const common = dx[i] + dx[i + 1];
        c1.push((3 * common) / ((common + dx[i + 1]) / m[i] + (common + dx[i]) / m[i + 1]));
      }
    }
    c1.push(m[n - 2]);

    const c2 = [];
    const c3 = [];
    for (let i = 0; i < n - 1; i++) {
      if (dx[i] === 0) {
        c2.push(0);
        c3.push(0);
      } else {
        const invDx = 1 / dx[i];
        const common = c1[i] + c1[i + 1] - 2 * m[i];
        c2.push((m[i] - c1[i] - common) * invDx);
        c3.push(common * invDx * invDx);
      }
    }

    const out = [];
    for (let i = 0; i < n - 1; i++) {
      const x0 = pts[i].x;
      const y0 = pts[i].y;
      const span = dx[i];
      for (let s = 0; s < samplesPerSeg; s++) {
        const h = (span * s) / samplesPerSeg;
        const y = y0 + h * (c1[i] + h * (c2[i] + h * c3[i]));
        out.push({ x: x0 + h, y });
      }
    }
    out.push({ x: pts[n - 1].x, y: pts[n - 1].y });
    return out;
  }

  /**
   * Find first x where a sampled curve crosses targetY
   */
  function findCrossingX(points, targetY) {
    if (!points || points.length < 2 || !isNum(targetY)) return NaN;
    const sampled = sampleMonotoneSpline(points, 20);
    for (let i = 0; i < sampled.length - 1; i++) {
      const y1 = sampled[i].y;
      const y2 = sampled[i + 1].y;
      if ((y1 <= targetY && y2 >= targetY) || (y1 >= targetY && y2 <= targetY)) {
        if (Math.abs(y2 - y1) < 1e-12) return sampled[i].x;
        const frac = (targetY - y1) / (y2 - y1);
        return sampled[i].x + frac * (sampled[i + 1].x - sampled[i].x);
      }
    }
    return NaN;
  }

  /**
   * Piecewise linear evaluation of sorted points
   */
  function evalPolyline(pts, x) {
    if (!pts || pts.length === 0) return NaN;
    if (x <= pts[0].x) return pts[0].y;
    if (x >= pts[pts.length - 1].x) return pts[pts.length - 1].y;
    for (let i = 0; i < pts.length - 1; i++) {
      if (x >= pts[i].x && x <= pts[i + 1].x) {
        const dx = pts[i + 1].x - pts[i].x;
        if (dx === 0) return pts[i].y;
        return pts[i].y + ((x - pts[i].x) / dx) * (pts[i + 1].y - pts[i].y);
      }
    }
    return pts[pts.length - 1].y;
  }

  /**
   * Rowland-Ferry area calculation for vertical line at tFI.
   * Lower region (BGI): from tB to tFI, area between curve BC and extended line AB.
   * Upper region (FGC): from tFI to tC, area between extended line CD and curve BC.
   */
  function computeRowlandFerryAreas(bcPoints, regAB, regCD, tFI) {
    if (!bcPoints || bcPoints.length < 2 || !isNum(regAB.slope) || !isNum(regCD.slope)) {
      return { areaLower: NaN, areaUpper: NaN, Ti: NaN, Tf: NaN, Tg: NaN };
    }
    const sorted = bcPoints.slice().sort((a, b) => a.x - b.x);
    const tB = sorted[0].x;
    const tC = sorted[sorted.length - 1].x;
    const clampedFI = Math.max(tB + 0.05, Math.min(tC - 0.05, tFI));

    const steps = 200;
    // Lower area: integral from tB to tFI of max(0, T_curve(t) - T_AB(t)) dt
    let areaLower = 0;
    const dt1 = (clampedFI - tB) / steps;
    for (let i = 0; i < steps; i++) {
      const tm = tB + (i + 0.5) * dt1;
      const diff = evalPolyline(sorted, tm) - regAB.predict(tm);
      if (diff > 0) areaLower += diff * dt1;
    }

    // Upper area: integral from tFI to tC of max(0, T_CD(t) - T_curve(t)) dt
    let areaUpper = 0;
    const dt2 = (tC - clampedFI) / steps;
    for (let i = 0; i < steps; i++) {
      const tm = clampedFI + (i + 0.5) * dt2;
      const diff = regCD.predict(tm) - evalPolyline(sorted, tm);
      if (diff > 0) areaUpper += diff * dt2;
    }

    return {
      tFI: clampedFI,
      areaLower,
      areaUpper,
      Ti: regAB.predict(clampedFI),
      Tf: regCD.predict(clampedFI),
      Tg: evalPolyline(sorted, clampedFI)
    };
  }

  /**
   * Bisection search for tFI where areaUpper == areaLower
   */
  function solveRowlandFerryBalance(bcPoints, regAB, regCD) {
    if (!bcPoints || bcPoints.length < 2 || !isNum(regAB.slope) || !isNum(regCD.slope)) {
      return 12.5;
    }
    const sorted = bcPoints.slice().sort((a, b) => a.x - b.x);
    let lo = sorted[0].x + 0.1;
    let hi = sorted[sorted.length - 1].x - 0.1;
    for (let iter = 0; iter < 40; iter++) {
      const mid = (lo + hi) / 2;
      const res = computeRowlandFerryAreas(sorted, regAB, regCD, mid);
      // As tFI increases, areaLower increases and areaUpper decreases
      if (res.areaUpper > res.areaLower) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return Number(((lo + hi) / 2).toFixed(2));
  }

  global.MathUtils = {
    isNum,
    parseNum,
    fmt,
    fmtFixed,
    percentError,
    percentDiff,
    niceStep,
    autoFitAxis,
    manualAxis,
    autoScaleAxis,
    valueToMajorPos,
    majorPosToValue,
    describeGridCoord,
    linearRegression,
    sampleMonotoneSpline,
    findCrossingX,
    evalPolyline,
    computeRowlandFerryAreas,
    solveRowlandFerryBalance
  };
})(window);
