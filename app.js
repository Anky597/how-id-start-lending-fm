/* ==========================================================================
   Two Borrowers. Same 718 CIBIL. Opposite Outcomes.
   Streamlined ES6+ interactive figures (zero dependencies).
   Both Borrower A and B have mathematically identical 24m aggregates:
     sum = 1056 (mean = 44.0%), maxDPD = 30, inquiries12m = 3, CIBIL = 718.
   ========================================================================== */

(function () {
  'use strict';

  // Exact sum = 1056 -> mean = 44.0%
  const UTIL_A = [
    38, 40, 42, 46, 54, 68, 60, 52, 46, 44, 42, 40,
    40, 42, 44, 46, 44, 42, 40, 40, 38, 38, 36, 34
  ];

  // Exact sum = 1056 -> mean = 44.0%
  const UTIL_B = [
    24, 25, 26, 28, 30, 31, 33, 34, 36, 37, 39, 41,
    43, 45, 47, 49, 52, 55, 58, 61, 63, 65, 66, 68
  ];

  const INQ_A = [14, 17, 20]; // 3 in M13-M24, 0 in last 90d
  const INQ_B = [22, 23, 24]; // 3 in M13-M24, all 3 in last 90d

  function sigmoid(x) {
    return 1 / (1 + Math.exp(-x));
  }

  // Order-blind static scorecard: uses ONLY 24m summary row (identical for A & B)
  function scoreStaticGBDT(avgUtil, maxDPD, inquiries12m) {
    const z =
      -3.78 +
      0.014 * (avgUtil - 35) +
      (maxDPD > 0 ? 0.56 : 0) +
      0.16 * inquiries12m;
    return sigmoid(z);
  }

  // Temporal sequence score (strictly monotonic in DPD recency)
  function scoreSequence(utilArr, dpdMonth, inqMonths) {
    const monthsAgo = 24 - dpdMonth;
    const dpdRecency = Math.exp(-monthsAgo / 6.5);
    const last6 = utilArr.slice(18).reduce((s, v) => s + v, 0) / 6;
    const first12 = utilArr.slice(0, 12).reduce((s, v) => s + v, 0) / 12;
    const utilSlope = (last6 - first12) / 10;
    const inqBurst = inqMonths.filter((m) => m >= 22).length;
    const recoveryMonths = monthsAgo;

    const z =
      -3.35 +
      1.12 * dpdRecency +
      0.18 * utilSlope +
      0.19 * inqBurst -
      0.022 * recoveryMonths;
    return {
      pd: sigmoid(z),
      dpdRecency,
      utilSlope,
      inqBurst,
      recoveryMonths
    };
  }

  // LOWO reason sentence for Borrower A as the slider moves
  function explainBorrowerA(dpdMonth) {
    const monthsAgo = 24 - dpdMonth;
    const base = scoreSequence(UTIL_A, dpdMonth, INQ_A).pd;
    const withoutDPD = sigmoid(
      -3.35 +
        0 +
        0.18 * ((UTIL_A.slice(18).reduce((s, v) => s + v, 0) / 6 - UTIL_A.slice(0, 12).reduce((s, v) => s + v, 0) / 12) / 10) +
        0 -
        0.022 * monthsAgo
    );
    const dpdBps = Math.round((base - withoutDPD) * 10000);

    if (monthsAgo >= 14) {
      return `<strong>Dominant driver:</strong> single 30 DPD occurred ${monthsAgo} months ago (+${dpdBps} bps residual weight), outweighed by ${monthsAgo} consecutive clean months and falling utilization.`;
    }
    if (monthsAgo >= 6) {
      return `<strong>Dominant driver:</strong> 30 DPD moved closer (${monthsAgo} months ago, +${dpdBps} bps), shortening the clean recovery streak even though average utilization is still 44%.`;
    }
    return `<strong>Dominant driver:</strong> recent 30 DPD only ${monthsAgo} ${monthsAgo === 1 ? 'month' : 'months'} ago (+${dpdBps} bps) signals active stress. Static GBDT remains frozen at 6.8%.`;
  }

  function renderBorrowerSVG(svgId, utilArr, dpdMonth, inqMonths, lineColor) {
    const svg = document.getElementById(svgId);
    if (!svg) return;

    const W = 340;
    const H = 142;
    const padL = 28;
    const padR = 12;
    const padT = 22;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const xOf = (m) => padL + ((m - 1) / 23) * plotW;
    const yOf = (val) => padT + (1 - val / 85) * plotH;

    let grid = '';
    for (const tick of [20, 44, 70]) {
      const y = yOf(tick);
      const isMean = tick === 44;
      grid += `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}"
          stroke="${isMean ? '#B45309' : '#EAE7E0'}"
          stroke-width="${isMean ? '1' : '0.9'}"
          ${isMean ? 'stroke-dasharray="3 3" opacity="0.6"' : ''} />
        <text x="${padL - 5}" y="${y + 3}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="8" fill="${isMean ? '#B45309' : '#8C8880'}">${tick}</text>
      `;
    }

    const pts = utilArr.map((v, i) => `${xOf(i + 1).toFixed(1)},${yOf(v).toFixed(1)}`);
    const linePath = `M ${pts.join(' L ')}`;
    const areaPath = `M ${xOf(1).toFixed(1)},${yOf(0).toFixed(1)} L ${pts.join(' L ')} L ${xOf(24).toFixed(1)},${yOf(0).toFixed(1)} Z`;

    let markers = '';
    for (const m of inqMonths) {
      markers += `<circle cx="${xOf(m).toFixed(1)}" cy="${H - 18}" r="2.8" fill="#B45309" stroke="#FFFFFF" stroke-width="0.9" />`;
    }

    const dpdX = xOf(dpdMonth);
    const dpdY = yOf(utilArr[dpdMonth - 1]);
    const labelX = Math.max(padL + 22, Math.min(W - padR - 22, dpdX));
    const labelY = Math.max(padT - 8, dpdY - 14);
    markers += `
      <line x1="${dpdX.toFixed(1)}" y1="${(labelY + 3).toFixed(1)}" x2="${dpdX.toFixed(1)}" y2="${dpdY.toFixed(1)}" stroke="#B91C1C" stroke-width="1" stroke-dasharray="2 2" />
      <text x="${labelX.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8" font-weight="600" fill="#B91C1C">30 DPD</text>
      <circle cx="${dpdX.toFixed(1)}" cy="${dpdY.toFixed(1)}" r="4.2" fill="#B91C1C" stroke="#FFFFFF" stroke-width="1.6" />
    `;

    let xLabels = '';
    for (const m of [1, 12, 24]) {
      xLabels += `<text x="${xOf(m).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8" fill="#8C8880">M${String(m).padStart(2, '0')}</text>`;
    }

    svg.innerHTML = `
      ${grid}
      <path d="${areaPath}" fill="rgba(29,78,216,0.07)" />
      <path d="${linePath}" fill="none" stroke="${lineColor}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
      ${markers}
      ${xLabels}
    `;
  }

  function updateFigure1(dpdMonthA) {
    const staticPD = scoreStaticGBDT(44, 30, 3);
    const seqA = scoreSequence(UTIL_A, dpdMonthA, INQ_A).pd;
    const seqB = scoreSequence(UTIL_B, 21, INQ_B).pd;
    const deltaA = Math.round((seqA - staticPD) * 10000);
    const monthsAgo = 24 - dpdMonthA;

    renderBorrowerSVG('svg-borrower-a', UTIL_A, dpdMonthA, INQ_A, '#1D4ED8');
    renderBorrowerSVG('svg-borrower-b', UTIL_B, 21, INQ_B, '#1D4ED8');

    const scoreAEl = document.getElementById('score-a');
    scoreAEl.textContent = `Seq PD ${(seqA * 100).toFixed(1)}%`;
    scoreAEl.className = 'b-score ' + (seqA < 0.045 ? 'is-low' : seqA < 0.095 ? 'is-mid' : 'is-high');

    document.getElementById('score-b').textContent = `Seq PD ${(seqB * 100).toFixed(1)}%`;
    document.getElementById('dpd-readout').textContent = `Month ${String(dpdMonthA).padStart(2, '0')} (${monthsAgo}m ago)`;
    document.getElementById('rd-seq-a').textContent = `${(seqA * 100).toFixed(1)}%`;
    document.getElementById('rd-delta-a').textContent = `(${deltaA > 0 ? '+' : ''}${deltaA} bps vs static)`;
    document.getElementById('live-reason').innerHTML = explainBorrowerA(dpdMonthA);
  }

  // --------------------------------------------------------------------------
  // Figure 2: Static Launch vs With RSI Loop toggle
  // --------------------------------------------------------------------------

  const QUARTERS = ['Q1 (Launch)', 'Q2', 'Q3', 'Q4'];
  const STATIC_CURVE = [74, 69, 64, 60];
  const RSI_CURVE = [74, 80, 86, 90];

  function renderFigure2(mode) {
    document.querySelectorAll('.toggle-btn').forEach((btn) => {
      const active = btn.getAttribute('data-mode') === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const svg = document.getElementById('rsi-chart-svg');
    if (!svg) return;

    const W = 640;
    const H = 175;
    const padL = 42;
    const padR = 28;
    const padT = 20;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const xOf = (i) => padL + (i / 3) * plotW;
    const yOf = (val) => padT + (1 - (val - 52) / 44) * plotH;

    let grid = '';
    for (const tick of [60, 70, 80, 90]) {
      const y = yOf(tick);
      grid += `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#EAE7E0" stroke-width="1" />
        <text x="${padL - 8}" y="${y + 3.5}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#78746B">${tick}%</text>
      `;
    }

    let xLabels = '';
    QUARTERS.forEach((lbl, i) => {
      xLabels += `<text x="${xOf(i)}" y="${H - 10}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#78746B">${lbl}</text>`;
    });

    const sPts = STATIC_CURVE.map((v, i) => `${xOf(i)},${yOf(v)}`);
    const rPts = RSI_CURVE.map((v, i) => `${xOf(i)},${yOf(v)}`);

    const showRsi = mode === 'rsi';
    const staticOpacity = showRsi ? '0.45' : '1';
    const area = showRsi
      ? `<path d="M ${rPts.join(' L ')} L ${[...sPts].reverse().join(' L ')} Z" fill="rgba(4,120,87,0.09)" />`
      : '';

    const staticDots = STATIC_CURVE.map((v, i) => `
      <circle cx="${xOf(i)}" cy="${yOf(v)}" r="${showRsi ? 3 : 4.2}" fill="#B45309" stroke="#FFFFFF" stroke-width="1.5" opacity="${staticOpacity}" />
      ${!showRsi || i === 3 ? `<text x="${xOf(i)}" y="${yOf(v) + 16}" text-anchor="${i === 3 ? 'end' : 'middle'}" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600" fill="#B45309" opacity="${showRsi ? 0.75 : 1}">${v}%</text>` : ''}
    `).join('');

    const rsiLayer = showRsi
      ? `
        <path d="M ${rPts.join(' L ')}" fill="none" stroke="#047857" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />
        ${RSI_CURVE.map((v, i) => `
          <circle cx="${xOf(i)}" cy="${yOf(v)}" r="4.2" fill="#047857" stroke="#FFFFFF" stroke-width="1.6" />
          <text x="${xOf(i)}" y="${yOf(v) - 10}" text-anchor="${i === 3 ? 'end' : i === 0 ? 'start' : 'middle'}" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600" fill="#047857">${v}%</text>
        `).join('')}
      `
      : '';

    svg.innerHTML = `
      ${grid}
      ${area}
      <path d="M ${sPts.join(' L ')}" fill="none" stroke="#B45309" stroke-width="${showRsi ? 1.6 : 2.4}" ${showRsi ? 'stroke-dasharray="4 3"' : ''} opacity="${staticOpacity}" />
      ${staticDots}
      ${rsiLayer}
      ${xLabels}
    `;

    const summary = document.getElementById('rsi-summary');
    summary.innerHTML = showRsi
      ? '<strong>With RSI closed loop:</strong> Mining underwriter overrides and early bounces each quarter keeps hard-cohort recall rising (74% &rarr; 90%), gated strictly by OOT splits before promotion.'
      : '<strong>Static launch only:</strong> Without feedback from early bounces and overrides, a frozen model quietly decays from 74% to 60% hard-cohort recall as applicant mix shifts across quarters.';
  }

  function init() {
    const slider = document.getElementById('dpd-slider');
    if (slider) {
      slider.addEventListener('input', (e) => {
        updateFigure1(Number(e.target.value));
      });
    }

    document.querySelectorAll('.toggle-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        renderFigure2(btn.getAttribute('data-mode'));
      });
    });

    updateFigure1(6);
    renderFigure2('rsi');
    initSideNav();
  }

  // --------------------------------------------------------------------------
  // Minimal Side Scroller (active section tracking + mobile toggle)
  // --------------------------------------------------------------------------

  function initSideNav() {
    const nav = document.getElementById('side-nav');
    const toggle = document.getElementById('side-nav-toggle');
    const links = Array.from(document.querySelectorAll('#side-nav-list a'));
    if (!nav || !links.length) return;

    function setActive(id) {
      links.forEach((a) => {
        a.classList.toggle('active', a.getAttribute('data-target') === id);
      });
    }

    if (toggle) {
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open));
      });
    }

    links.forEach((a) => {
      a.addEventListener('click', () => {
        setActive(a.getAttribute('data-target'));
        if (nav.classList.contains('is-open')) {
          nav.classList.remove('is-open');
          if (toggle) toggle.setAttribute('aria-expanded', 'false');
        }
      });
    });

    const targets = links
      .map((a) => document.getElementById(a.getAttribute('data-target')))
      .filter(Boolean);

    if ('IntersectionObserver' in window && targets.length) {
      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible.length) {
            setActive(visible[0].target.id);
          }
        },
        { rootMargin: '-12% 0px -65% 0px', threshold: 0 }
      );
      targets.forEach((t) => observer.observe(t));
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
