(function () {
  var STORAGE_KEY = 'rtp_rate_v2';
  var LEGACY_KEY = 'rtp_rate_v1';
  var CURRENCIES = {
    USD: '$', KRW: '₩', EUR: '€', GBP: '£', JPY: '¥', CAD: 'CA$', AUD: 'A$', NZD: 'NZ$',
    CNY: '¥', HKD: 'HK$', SGD: 'S$', TWD: 'NT$', INR: '₹', IDR: 'Rp', MYR: 'RM', PHP: '₱',
    THB: '฿', VND: '₫', AED: 'AED ', SAR: 'SAR ', ILS: '₪', CHF: 'CHF ', SEK: 'kr ', NOK: 'kr ',
    DKK: 'kr ', PLN: 'zł ', CZK: 'Kč ', HUF: 'Ft ', RON: 'lei ', UAH: '₴', TRY: '₺',
    BRL: 'R$', MXN: 'MX$', ZAR: 'R ', NGN: '₦', KES: 'KSh '
  };
  var ZERO_DEC = { KRW: 1, JPY: 1, VND: 1, IDR: 1, HUF: 1, TWD: 1 };

  function getLang() { return document.documentElement.getAttribute('data-lang') || 'en'; }

  function getSample(lang) {
    if (lang === 'kr') {
      return {
        mode: 'target', currency: 'KRW',
        netIncome: 60000000, profitMargin: 15, taxRate: 20, currentHourly: 65000,
        fixedMonthly: 650000, costRent: 300000, costSoftware: 100000, costEquip: 100000, costHealth: 150000,
        totalHrsWeek: 40, utilPct: 62.5, vacDays: 10, sickDays: 5, holDays: 12,
        platformPreset: '0', customFeePct: 10, projHours: 24, buffer: 15, rushPct: 0, pkgTab: 'tiers'
      };
    }
    return {
      mode: 'target', currency: 'USD',
      netIncome: 75000, profitMargin: 15, taxRate: 25, currentHourly: 85,
      fixedMonthly: 650, costRent: 300, costSoftware: 100, costEquip: 100, costHealth: 150,
      totalHrsWeek: 40, utilPct: 62.5, vacDays: 10, sickDays: 5, holDays: 10,
      platformPreset: '0', customFeePct: 10, projHours: 24, buffer: 15, rushPct: 0, pkgTab: 'tiers'
    };
  }

  function $(id) { return document.getElementById(id); }

  function fmt(num, cur) {
    var sym = CURRENCIES[cur] || '$';
    var n = Number(num) || 0;
    if (ZERO_DEC[cur]) return sym + Math.round(n).toLocaleString('en-US');
    return sym + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtCompact(num, cur) {
    var sym = CURRENCIES[cur] || '$';
    var n = Number(num) || 0;
    return sym + Math.round(n).toLocaleString('en-US');
  }

  function roundCur(num, cur) {
    var n = Number(num) || 0;
    return ZERO_DEC[cur] ? Math.round(n) : Math.round(n * 100) / 100;
  }

  function load() {
    var def = getSample(getLang());
    try {
      var raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
      if (raw) return Object.assign({}, def, JSON.parse(raw));
    } catch (e) {}
    return def;
  }

  function save(s) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) {}
    var b = $('rt-saved-badge');
    if (b) {
      b.textContent = getLang() === 'kr' ? '로컬 저장됨' : 'Saved locally';
      b.classList.add('is-flash');
      clearTimeout(save._t);
      save._t = setTimeout(function () { b.classList.remove('is-flash'); }, 900);
    }
  }

  var state = load();
  var lastCalc = null;

  function populateCurrencies() {
    var sel = $('currency');
    if (!sel || sel.options.length > 0) return;
    Object.keys(CURRENCIES).forEach(function (code) {
      var opt = document.createElement('option');
      opt.value = code;
      opt.textContent = code + ' (' + CURRENCIES[code].trim() + ')';
      sel.appendChild(opt);
    });
  }

  function syncInputs() {
    ['currency', 'netIncome', 'profitMargin', 'taxRate', 'currentHourly',
     'fixedMonthly', 'costRent', 'costSoftware', 'costEquip', 'costHealth',
     'totalHrsWeek', 'utilPct', 'vacDays', 'sickDays', 'holDays',
     'platformPreset', 'customFeePct', 'projHours', 'buffer'].forEach(function (k) {
      var el = $(k);
      if (el && state[k] !== undefined) el.value = state[k];
    });
    if ($('taxRateSalary')) $('taxRateSalary').value = state.taxRate;
    if ($('wrap-custom-fee')) $('wrap-custom-fee').hidden = state.platformPreset !== 'custom';
  }

  function getFeeRate() {
    if (state.platformPreset === 'custom') {
      return Math.max(0, Math.min(50, Number(state.customFeePct) || 0)) / 100;
    }
    return Math.max(0, Math.min(50, Number(state.platformPreset) || 0)) / 100;
  }

  function compute() {
    var cur = state.currency || 'USD';
    var tax = Math.max(0, Math.min(80, Number(state.taxRate) || 0)) / 100;
    var margin = Math.max(0, Math.min(80, Number(state.profitMargin) || 0)) / 100;
    var fixedYr = Math.max(0, Number(state.fixedMonthly) || 0) * 12;
    var totalHrsWk = Math.max(5, Math.min(80, Number(state.totalHrsWeek) || 40));
    var util = Math.max(30, Math.min(90, Number(state.utilPct) || 62.5)) / 100;
    var billableHrsWk = totalHrsWk * util;

    var vac = Math.max(0, Math.min(120, Number(state.vacDays) || 0));
    var sick = Math.max(0, Math.min(60, Number(state.sickDays) || 0));
    var hol = Math.max(0, Math.min(40, Number(state.holDays) || 0));
    var workDays = Math.max(20, 260 - (vac + sick + hol));
    var workWks = workDays / 5;
    var annualBillableHrs = Math.max(1, billableHrsWk * workWks);

    var feeRate = getFeeRate();
    var rushPct = Math.max(0, Number(state.rushPct) || 0);
    var rushMult = 1 + rushPct / 100;

    var projHrs = Math.max(1, Number(state.projHours) || 1);
    var bufPct = Math.max(0, Math.min(100, Number(state.buffer) || 0));
    var bufferedHrs = projHrs * (1 + bufPct / 100);

    var net, profitAmt, taxAmt, feeAmt, grossNeeded, targetHr, floorHr;
    var salaryEquiv = 0, naiveSalary = 0;

    if (state.mode === 'salary') {
      targetHr = Math.max(0, Number(state.currentHourly) || 0);
      grossNeeded = targetHr * annualBillableHrs;
      feeAmt = grossNeeded * feeRate;
      var afterFee = grossNeeded - feeAmt;
      salaryEquiv = Math.max(0, afterFee - fixedYr);
      naiveSalary = targetHr * 2080;
      taxAmt = salaryEquiv * tax;
      net = Math.max(0, salaryEquiv - taxAmt);
      profitAmt = 0;
      floorHr = annualBillableHrs > 0 ? (fixedYr / annualBillableHrs) / (1 - feeRate) : 0;
    } else {
      net = Math.max(0, Number(state.netIncome) || 0);
      profitAmt = net * margin;
      var desiredAfterTax = net + profitAmt;
      var preTaxTarget = desiredAfterTax / (1 - tax);
      taxAmt = preTaxTarget - desiredAfterTax;
      var preFeeGross = preTaxTarget + fixedYr;
      grossNeeded = feeRate < 1 ? (preFeeGross / (1 - feeRate)) : preFeeGross;
      feeAmt = grossNeeded - preFeeGross;
      targetHr = grossNeeded / annualBillableHrs;
      var minPreFee = (net / (1 - tax)) + fixedYr;
      floorHr = (feeRate < 1 ? minPreFee / (1 - feeRate) : minPreFee) / annualBillableHrs;
      salaryEquiv = preTaxTarget;
      naiveSalary = targetHr * 2080;
    }

    var dayRate = targetHr * 8;
    var projBase = bufferedHrs * targetHr;
    var projQuote = projBase * rushMult;
    var projEffHr = projHrs > 0 ? projQuote / projHrs : 0;

    return {
      cur: cur, mode: state.mode, tax: tax, margin: margin, fixedYr: fixedYr,
      totalHrsWk: totalHrsWk, util: util, billableHrsWk: billableHrsWk,
      workDays: workDays, workWks: workWks, annualBillableHrs: annualBillableHrs,
      feeRate: feeRate, rushPct: rushPct, rushMult: rushMult,
      projHrs: projHrs, bufPct: bufPct, bufferedHrs: bufferedHrs,
      net: net, profitAmt: profitAmt, taxAmt: taxAmt, feeAmt: feeAmt,
      grossNeeded: grossNeeded, targetHr: targetHr, floorHr: floorHr, dayRate: dayRate,
      projQuote: projQuote, projEffHr: projEffHr,
      salaryEquiv: salaryEquiv, naiveSalary: naiveSalary,
      tiers: {
        basic: projQuote * 0.8,
        standard: projQuote,
        pro: projQuote * 1.35
      },
      sizes: {
        s: 16 * (1 + bufPct / 100) * targetHr * rushMult,
        m: 40 * (1 + bufPct / 100) * targetHr * rushMult,
        l: 80 * (1 + bufPct / 100) * targetHr * rushMult,
        xl: 160 * (1 + bufPct / 100) * targetHr * rushMult
      }
    };
  }

  function applyStaticCopy(isKr) {
    var map = {
      'rt-eyebrow': isKr ? 'TOOL-02 · 무료 · 100% 로컬' : 'TOOL-02 · FREE · 100% LOCAL',
      'rt-saved-badge': isKr ? '로컬 저장됨' : 'Saved locally',
      'rt-page-title': isKr ? '프리랜서 단가·견적 계산기' : 'Freelancer Rate & Quote Calculator',
      'rt-page-desc': isKr
        ? '목표 순수익·이익률·플랫폼 수수료·긴급 할증을 반영해 적정 시급과 3단계 패키지 견적을 뽑거나, 내 시급을 실질 직장인 연봉으로 역산합니다.'
        : 'Reverse-engineer your real hourly rate, platform fee gross-up, rush fee, 3-tier project quotes, or convert your hourly rate into a true employee salary equivalent.',
      'btn-reset-rate': isKr ? '샘플 초기화' : 'Reset Sample',
      'btn-copy-summary-top': isKr ? '견적 요약 복사' : 'Copy Quote Summary',
      'rt-tab-edit': isKr ? '조건 입력' : 'Inputs',
      'rt-tab-result': isKr ? '계산 결과·견적' : 'Results & Quotes',
      'btn-mode-target': isKr ? '목표 수익 → 단가 계산' : 'Target Income → Rate',
      'btn-mode-salary': isKr ? '내 시급 → 직장인 연봉' : 'Hourly Rate → Salary',
      'rt-s1-title': isKr ? '01 · 통화 및 수익 목표' : '01 · Currency & Income Target',
      'lbl-currency': isKr ? '통화 (36개 지원)' : 'Currency (36)',
      'lbl-net-income': isKr ? '연간 실수령 목표 (세후)' : 'Annual Net Income Goal',
      'lbl-profit-margin': isKr ? '이익률 / 비수기 버퍼 (%)' : 'Profit Margin / Growth (%)',
      'lbl-tax-rate': isKr ? '세금 예비율 (%)' : 'Effective Tax Reserve (%)',
      'lbl-current-hourly': isKr ? '현재 나의 시급' : 'Current Hourly Rate',
      'lbl-tax-rate-sal': isKr ? '세금 예비율 (%)' : 'Tax Reserve (%)',
      'rt-s2-title': isKr ? '02 · 고정비 및 가동 시간' : '02 · Monthly Overhead & Time',
      'lbl-fixed-monthly': isKr ? '월 고정비 합계' : 'Monthly Fixed Costs',
      'lbl-cost-details': isKr ? '항목별 고정비 분해 계산 (자동 합산)' : 'Itemize monthly overhead (auto-sums)',
      'lbl-cost-rent': isKr ? '작업실 / 주거비' : 'Office / Workspace',
      'lbl-cost-soft': isKr ? '소프트웨어 / 구독' : 'Software / Tools',
      'lbl-cost-equip': isKr ? '장비 / 통신비' : 'Hardware / Internet',
      'lbl-cost-health': isKr ? '건강보험 / 연금 / 기타' : 'Health / Pension / Other',
      'lbl-total-hrs': isKr ? '주당 총 근무시간' : 'Total Work Hrs / Week',
      'lbl-util-pct': isKr ? '실제 청구 가동률 (%)' : 'Billable Utilization (%)',
      'lbl-vac-days': isKr ? '연간 휴가(일)' : 'Vacation Days',
      'lbl-sick-days': isKr ? '병가(일)' : 'Sick Days',
      'lbl-hol-days': isKr ? '공휴일(일)' : 'Public Holidays',
      'rt-s3-title': isKr ? '03 · 플랫폼 수수료 및 프로젝트 견적' : '03 · Platform Fee & Project Quote',
      'lbl-platform': isKr ? '플랫폼 수수료 보전' : 'Platform / Marketplace Fee',
      'lbl-custom-fee': isKr ? '직접 입력 수수료 (%)' : 'Custom Fee (%)',
      'lbl-proj-hrs': isKr ? '예상 프로젝트 작업시간' : 'Estimated Project Hours',
      'lbl-buffer': isKr ? '수정 / 리스크 버퍼 (%)' : 'Revision / Scope Buffer (%)',
      'lbl-rush': isKr ? '납기 긴급도 (급행 할증)' : 'Timeline Urgency (Rush Fee)',
      'rush-0': isKr ? '일반 (0%)' : 'Standard (0%)',
      'rush-25': isKr ? '급행 (+25%)' : 'Urgent (+25%)',
      'rush-50': isKr ? '초급행 (+50%)' : 'Rush (+50%)',
      'rt-local-note': isKr
        ? '100% 로컬: 모든 계산은 브라우저에서만 실행되며 외부 서버로 전송되지 않습니다.'
        : '100% local: calculations stay in your browser only. Nothing is sent to any server.',
      'btn-send-quote': isKr ? '견적서(Quote)로 바로 만들기 →' : 'Open in Quote Generator →',
      'btn-send-invoice': isKr ? '인보이스로 보내기 →' : 'Open as Invoice →',
      'btn-copy-summary': isKr ? '요약 복사' : 'Copy Summary',
      'lbl-myth-title': isKr ? '실질 직장인 연봉 환산 vs 단순 2,080시간 착시' : 'Real Salary Equivalent vs. Naive 2,080h Myth',
      'lbl-myth-real': isKr ? '실질 세전 연봉 환산치' : 'Real Pre-Tax Salary Equivalent',
      'lbl-myth-naive': isKr ? '단순 계산 (시급 × 2,080시간)' : 'Naive Formula (Hourly × 2,080h)',
      'lbl-pkg-title': isKr ? '클라이언트 제안용 견적 옵션' : 'Client-Ready Pricing Options',
      'tab-pkg-tiers': isKr ? '3단계 패키지' : '3-Tier Proposal',
      'tab-pkg-sizes': isKr ? '규모별 (S/M/L/XL)' : 'S / M / L / XL',
      't-basic-tag': isKr ? 'Basic · 실속형 (0.8×)' : 'Basic · Essential (0.8×)',
      't-basic-desc': isKr ? '핵심 산출물 집중, 수정 1회, 일반 일정 기준.' : 'Core deliverable only, 1 revision round, standard timeline.',
      'btn-tier-basic': isKr ? 'Basic 견적서 만들기 →' : 'Use in Quote →',
      't-std-tag': isKr ? 'Standard · 추천 (1.0×)' : 'Standard · Recommended (1.0×)',
      't-std-desc': isKr ? '전체 범위 + 수정 버퍼 포함, 문서화 및 인수인계.' : 'Full scope + revision buffer, documentation & handoff.',
      'btn-tier-std': isKr ? 'Standard 견적서 만들기 →' : 'Use in Quote →',
      't-pro-tag': isKr ? 'Pro · 프리미엄 (1.35×)' : 'Pro · Priority + Support (1.35×)',
      't-pro-desc': isKr ? '우선 순위 진행, 추가 고도화, 완료 후 30일 유지지원.' : 'Priority turnaround, extra polish, 30-day post-launch support.',
      'btn-tier-pro': isKr ? 'Pro 견적서 만들기 →' : 'Use in Quote →',
      'sz-s-lbl': isKr ? '소형 (S) · 16시간' : 'Small · ~16h',
      'sz-s-sub': isKr ? '약 2~3일' : '2–3 days',
      'sz-m-lbl': isKr ? '중형 (M) · 40시간' : 'Medium · ~40h',
      'sz-m-sub': isKr ? '약 1~2주' : '1–2 weeks',
      'sz-l-lbl': isKr ? '대형 (L) · 80시간' : 'Large · ~80h',
      'sz-l-sub': isKr ? '약 3~4주' : '3–4 weeks',
      'sz-xl-lbl': isKr ? '초대형 (XL) · 160시간' : 'XL · ~160h',
      'sz-xl-sub': isKr ? '약 6~8주' : '6–8 weeks',
      'lbl-annual-title': isKr ? '연간 가동량 및 매출 구조' : 'Annual Capacity & Revenue Breakdown',
      'lbl-sum-gross-yr': isKr ? '연간 총 청구액' : 'Gross / Year',
      'lbl-sum-gross-mo': isKr ? '월평균 청구액' : 'Gross / Month',
      'lbl-sum-hrs-yr': isKr ? '연간 청구시간' : 'Billable Hrs / Yr',
      'lbl-sum-days-yr': isKr ? '연간 근무일수' : 'Working Days / Yr'
    };
    Object.keys(map).forEach(function (id) {
      if ($(id)) $(id).textContent = map[id];
    });
    var pp = $('platformPreset');
    if (pp && pp.options.length >= 5) {
      pp.options[0].textContent = isKr ? '직접 계약 (수수료 0%)' : 'Direct Client (0%)';
      pp.options[1].textContent = isKr ? 'Upwork 평균 (10%)' : 'Upwork Avg (10%)';
      pp.options[2].textContent = isKr ? 'Upwork 최대 (15%)' : 'Upwork Max (15%)';
      pp.options[3].textContent = isKr ? 'Fiverr (20%)' : 'Fiverr (20%)';
      pp.options[4].textContent = isKr ? '직접 입력 % (크몽·숨고 등)' : 'Custom % (Local / Platform)';
    }
  }

  function render() {
    var isKr = getLang() === 'kr';
    applyStaticCopy(isKr);
    var c = compute();
    lastCalc = c;

    // Mode toggles
    document.querySelectorAll('[data-calc-mode]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-calc-mode') === state.mode);
    });
    $('block-target-inputs').hidden = state.mode !== 'target';
    $('block-salary-inputs').hidden = state.mode !== 'salary';
    $('card-salary-myth').hidden = state.mode !== 'salary';

    // Rush toggles
    document.querySelectorAll('[data-rush]').forEach(function (btn) {
      btn.classList.toggle('is-active', Number(btn.getAttribute('data-rush')) === Number(state.rushPct));
    });

    // Package subtabs
    document.querySelectorAll('[data-pkg-tab]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-pkg-tab') === state.pkgTab);
    });
    $('view-pkg-tiers').hidden = state.pkgTab !== 'tiers';
    $('view-pkg-sizes').hidden = state.pkgTab !== 'sizes';

    // Utilization badge
    $('util-badge').textContent = Math.round(c.util * 100) + '% · ' + c.billableHrsWk.toFixed(1) + (isKr ? 'h/주' : 'h/wk');

    // Hero & 4 KPIs
    if (state.mode === 'salary') {
      $('lbl-hero-eyebrow').textContent = isKr ? '실질 직장인 연봉 환산치 (세전)' : 'Real Pre-Tax Salary Equivalent';
      $('r-hero-val').textContent = fmtCompact(c.salaryEquiv, c.cur);
      $('r-hero-meta').textContent = isKr
        ? ('시급 ' + fmt(c.targetHr, c.cur) + ' × 연 ' + Math.round(c.annualBillableHrs).toLocaleString('en-US') + ' 청구시간 − 고정비·수수료 차감')
        : (fmt(c.targetHr, c.cur) + '/hr × ' + Math.round(c.annualBillableHrs).toLocaleString('en-US') + ' billable hrs/yr minus overhead & fees');

      $('lbl-k1').textContent = isKr ? '월 실질 세후 순수입' : 'Est. Monthly Net';
      $('r-k1').textContent = fmtCompact(c.net / 12, c.cur);
      $('sub-k1').textContent = isKr ? ('세율 ' + Math.round(c.tax * 100) + '% 반영') : ('After ' + Math.round(c.tax * 100) + '% tax');

      $('lbl-k2').textContent = isKr ? '권장 프로젝트 견적' : 'Project Quote';
      $('r-k2').textContent = fmtCompact(c.projQuote, c.cur);
      $('sub-k2').textContent = c.bufferedHrs.toFixed(1) + (isKr ? '시간 기준' : 'h buffered');

      $('lbl-k3').textContent = isKr ? '일당 (8시간)' : 'Day Rate (8h)';
      $('r-k3').textContent = fmt(c.dayRate, c.cur);
      $('sub-k3').textContent = isKr ? '청구 기준' : 'Billable day';

      $('lbl-k4').textContent = isKr ? '손익분기 최소 시급' : 'Overhead Floor / hr';
      $('r-k4').textContent = fmt(c.floorHr, c.cur);
      $('sub-k4').textContent = isKr ? '고정비 회수선' : 'Covers fixed costs';

      var diff = c.naiveSalary - c.salaryEquiv;
      $('r-myth-real').textContent = fmtCompact(c.salaryEquiv, c.cur);
      $('sub-myth-real').textContent = isKr
        ? ('연 ' + Math.round(c.annualBillableHrs).toLocaleString('en-US') + '시간 기준 · 고정비/수수료 반영')
        : ('Based on ' + Math.round(c.annualBillableHrs).toLocaleString('en-US') + ' real billable hrs after overhead');
      $('r-myth-naive').textContent = fmtCompact(c.naiveSalary, c.cur);
      $('sub-myth-naive').textContent = isKr
        ? ('단순 계산보다 실제 연봉 환산이 ' + fmtCompact(Math.max(0, diff), c.cur) + ' 낮습니다.')
        : ('Overstates real income by ' + fmtCompact(Math.max(0, diff), c.cur) + '/yr.');
    } else {
      $('lbl-hero-eyebrow').textContent = isKr ? '권장 프로젝트 견적가' : 'Recommended Project Quote';
      $('r-hero-val').textContent = fmt(c.projQuote, c.cur);
      $('r-hero-meta').textContent = isKr
        ? ('기본 ' + c.projHrs + '시간 + 버퍼 ' + c.bufPct + '% = ' + c.bufferedHrs.toFixed(1) + '시간' + (c.rushPct ? (' · 급행 +' + c.rushPct + '%') : ''))
        : (c.projHrs + 'h + ' + c.bufPct + '% buffer = ' + c.bufferedHrs.toFixed(1) + 'h' + (c.rushPct ? (' · Rush +' + c.rushPct + '%') : ''));

      $('lbl-k1').textContent = isKr ? '목표 시급 (이익률 포함)' : 'Target Hourly Rate';
      $('r-k1').textContent = fmt(c.targetHr, c.cur);
      $('sub-k1').textContent = isKr ? ('이익률 +' + Math.round(c.margin * 100) + '% 반영') : ('Incl. ' + Math.round(c.margin * 100) + '% margin');

      $('lbl-k2').textContent = isKr ? '마지노선 최소 시급' : 'Floor / Min Rate';
      $('r-k2').textContent = fmt(c.floorHr, c.cur);
      $('sub-k2').textContent = isKr ? '이익률 0% 기준' : '0% profit buffer';

      $('lbl-k3').textContent = isKr ? '일당 (8시간 기준)' : 'Day Rate (8h)';
      $('r-k3').textContent = fmt(c.dayRate, c.cur);
      $('sub-k3').textContent = isKr ? ('주급 ' + fmtCompact(c.targetHr * c.billableHrsWk, c.cur)) : ('Weekly ' + fmtCompact(c.targetHr * c.billableHrsWk, c.cur));

      $('lbl-k4').textContent = isKr ? '프로젝트 실효 시급' : 'Effective Project / hr';
      $('r-k4').textContent = fmt(c.projEffHr, c.cur);
      $('sub-k4').textContent = isKr ? '버퍼·할증 반영' : 'With buffer & rush';
    }

    // Hero badges
    var badges = [];
    if (c.feeRate > 0) {
      badges.push('<span class="rate-badge is-accent">' + (isKr ? '플랫폼 수수료 ' : 'Platform Fee ') + Math.round(c.feeRate * 100) + '% ' + (isKr ? '역산 보전됨' : 'Grossed Up') + '</span>');
    }
    if (c.rushPct > 0) {
      badges.push('<span class="rate-badge is-accent">' + (isKr ? '긴급 할증 +' : 'Rush +') + c.rushPct + '%</span>');
    }
    badges.push('<span class="rate-badge">' + (isKr ? '청구 가동률 ' : 'Utilization ') + Math.round(c.util * 100) + '% (' + c.billableHrsWk.toFixed(1) + 'h/' + (isKr ? '주' : 'wk') + ')</span>');
    badges.push('<span class="rate-badge">' + c.workDays + (isKr ? ' 근무일/년' : ' work days/yr') + '</span>');
    $('r-hero-badges').innerHTML = badges.join('');

    // Tiers & S/M/L/XL
    $('t-basic-price').textContent = fmtCompact(c.tiers.basic, c.cur);
    $('t-std-price').textContent = fmtCompact(c.tiers.standard, c.cur);
    $('t-pro-price').textContent = fmtCompact(c.tiers.pro, c.cur);

    $('sz-s-val').textContent = fmtCompact(c.sizes.s, c.cur);
    $('sz-m-val').textContent = fmtCompact(c.sizes.m, c.cur);
    $('sz-l-val').textContent = fmtCompact(c.sizes.l, c.cur);
    $('sz-xl-val').textContent = fmtCompact(c.sizes.xl, c.cur);

    // Annual summary & bars
    $('r-annual-gross').textContent = fmtCompact(c.grossNeeded, c.cur);
    $('r-monthly-gross').textContent = fmtCompact(c.grossNeeded / 12, c.cur);
    $('r-annual-hrs').textContent = Math.round(c.annualBillableHrs).toLocaleString('en-US') + (isKr ? '시간' : 'h');
    $('r-work-days').textContent = c.workDays + (isKr ? '일 (' + c.workWks.toFixed(1) + '주)' : 'd (' + c.workWks.toFixed(1) + 'w)');

    var denom = c.grossNeeded > 0 ? c.grossNeeded : 1;
    var pNet = (c.net / denom) * 100;
    var pProf = (c.profitAmt / denom) * 100;
    var pFix = (c.fixedYr / denom) * 100;
    var pTax = (c.taxAmt / denom) * 100;
    var pFee = (c.feeAmt / denom) * 100;

    $('lbl-net').textContent = (isKr ? '세후 실수령 목표' : 'Net Take-Home') + ' · ' + pNet.toFixed(0) + '%';
    $('val-net').textContent = fmtCompact(c.net, c.cur);
    $('bar-net').style.width = Math.min(100, pNet) + '%';

    $('lbl-profit').textContent = (isKr ? '이익률 / 성장 버퍼' : 'Profit / Growth Buffer') + ' · ' + pProf.toFixed(0) + '%';
    $('val-profit').textContent = fmtCompact(c.profitAmt, c.cur);
    $('bar-profit').style.width = Math.min(100, pProf) + '%';

    $('lbl-fix').textContent = (isKr ? '연간 고정비' : 'Annual Fixed Costs') + ' · ' + pFix.toFixed(0) + '%';
    $('val-fix').textContent = fmtCompact(c.fixedYr, c.cur);
    $('bar-fix').style.width = Math.min(100, pFix) + '%';

    $('lbl-tax').textContent = (isKr ? '세금 예비비' : 'Tax Reserve') + ' · ' + pTax.toFixed(0) + '%';
    $('val-tax').textContent = fmtCompact(c.taxAmt, c.cur);
    $('bar-tax').style.width = Math.min(100, pTax) + '%';

    $('row-bar-fee').hidden = c.feeAmt <= 0;
    $('lbl-fee').textContent = (isKr ? '플랫폼 수수료 보전분' : 'Platform Fee Gross-Up') + ' · ' + pFee.toFixed(0) + '%';
    $('val-fee').textContent = fmtCompact(c.feeAmt, c.cur);
    $('bar-fee').style.width = Math.min(100, pFee) + '%';
  }

  function sendToInvoice(docType, tierKey) {
    var c = lastCalc || compute();
    var isKr = getLang() === 'kr';
    var amount = c.projQuote;
    var label = isKr
      ? ('프로젝트 견적 (' + c.projHrs + '시간 + 버퍼 ' + c.bufPct + '%' + (c.rushPct ? (' + 급행 ' + c.rushPct + '%') : '') + ')')
      : ('Project Scope (' + c.projHrs + 'h + ' + c.bufPct + '% buffer' + (c.rushPct ? (' + ' + c.rushPct + '% rush') : '') + ')');

    if (tierKey === 'basic') {
      amount = c.tiers.basic;
      label = isKr ? 'Basic 패키지 견적 (핵심 범위 · 수정 1회)' : 'Basic Package Quote (Core Scope · 1 Revision)';
    } else if (tierKey === 'standard') {
      amount = c.tiers.standard;
      label = isKr ? 'Standard 패키지 견적 (전체 범위 · 수정 버퍼 포함)' : 'Standard Package Quote (Full Scope · Revision Buffer)';
    } else if (tierKey === 'pro') {
      amount = c.tiers.pro;
      label = isKr ? 'Pro 패키지 견적 (우선 진행 · 30일 유지지원 포함)' : 'Pro Package Quote (Priority Turnaround · 30-Day Support)';
    }

    var payload = {
      docType: docType || 'quote',
      currency: c.cur,
      projQuote: roundCur(amount, c.cur),
      projHours: c.projHrs,
      bufferPct: c.bufPct,
      bufferedHrs: Math.round(c.bufferedHrs * 10) / 10,
      targetHr: roundCur(c.targetHr, c.cur),
      label: label
    };
    try { localStorage.setItem('rtp_rate_to_invoice_v1', JSON.stringify(payload)); } catch (e) {}
    window.location.href = '../invoice/index.html';
  }

  function copySummary(btn) {
    var c = lastCalc || compute();
    var isKr = getLang() === 'kr';
    var text = isKr
      ? [
          '[프리랜서 단가 및 견적 요약 — RUN.THIS.PLACE]',
          '• 기준 시급: ' + fmt(c.targetHr, c.cur) + ' (일당 8시간: ' + fmt(c.dayRate, c.cur) + ')',
          '• 권장 프로젝트 견적: ' + fmt(c.projQuote, c.cur) + ' (' + c.projHrs + '시간 + 버퍼 ' + c.bufPct + '%' + (c.rushPct ? (' + 급행 ' + c.rushPct + '%') : '') + ')',
          '• 3단계 패키지 제안:',
          '  - Basic (실속형): ' + fmtCompact(c.tiers.basic, c.cur),
          '  - Standard (추천): ' + fmtCompact(c.tiers.standard, c.cur),
          '  - Pro (프리미엄): ' + fmtCompact(c.tiers.pro, c.cur)
        ].join('\n')
      : [
          '[Freelance Rate & Quote Summary — RUN.THIS.PLACE]',
          '• Target Hourly Rate: ' + fmt(c.targetHr, c.cur) + ' (Day Rate 8h: ' + fmt(c.dayRate, c.cur) + ')',
          '• Recommended Project Quote: ' + fmt(c.projQuote, c.cur) + ' (' + c.projHrs + 'h + ' + c.bufPct + '% buffer' + (c.rushPct ? (' + ' + c.rushPct + '% rush') : '') + ')',
          '• 3-Tier Proposal Options:',
          '  - Basic (Essential): ' + fmtCompact(c.tiers.basic, c.cur),
          '  - Standard (Recommended): ' + fmtCompact(c.tiers.standard, c.cur),
          '  - Pro (Priority + Support): ' + fmtCompact(c.tiers.pro, c.cur)
        ].join('\n');

    var done = function () {
      var orig = btn.textContent;
      btn.textContent = isKr ? '복사 완료!' : 'Copied!';
      setTimeout(function () { btn.textContent = orig; }, 1400);
    };
    var fallbackCopy = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) {}
      done();
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallbackCopy);
        return;
      }
    } catch (e) {}
    fallbackCopy();
  }

  document.addEventListener('DOMContentLoaded', function () {
    populateCurrencies();
    syncInputs();
    render();

    ['currency', 'netIncome', 'profitMargin', 'taxRate', 'currentHourly',
     'fixedMonthly', 'totalHrsWeek', 'utilPct', 'vacDays', 'sickDays', 'holDays',
     'platformPreset', 'customFeePct', 'projHours', 'buffer'].forEach(function (k) {
      var el = $(k);
      if (!el) return;
      el.addEventListener('input', function () {
        state[k] = (k === 'currency' || k === 'platformPreset') ? el.value : (parseFloat(el.value) || 0);
        if (k === 'taxRate' && $('taxRateSalary')) $('taxRateSalary').value = state.taxRate;
        if (k === 'platformPreset' && $('wrap-custom-fee')) $('wrap-custom-fee').hidden = el.value !== 'custom';
        save(state);
        render();
      });
    });

    if ($('taxRateSalary')) {
      $('taxRateSalary').addEventListener('input', function () {
        state.taxRate = parseFloat(this.value) || 0;
        if ($('taxRate')) $('taxRate').value = state.taxRate;
        save(state);
        render();
      });
    }

    ['costRent', 'costSoftware', 'costEquip', 'costHealth'].forEach(function (k) {
      var el = $(k);
      if (!el) return;
      el.addEventListener('input', function () {
        state[k] = parseFloat(el.value) || 0;
        var sum = (state.costRent || 0) + (state.costSoftware || 0) + (state.costEquip || 0) + (state.costHealth || 0);
        state.fixedMonthly = sum;
        if ($('fixedMonthly')) $('fixedMonthly').value = sum;
        save(state);
        render();
      });
    });

    document.querySelectorAll('[data-calc-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.mode = btn.getAttribute('data-calc-mode');
        save(state);
        render();
      });
    });

    document.querySelectorAll('[data-rush]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.rushPct = Number(btn.getAttribute('data-rush')) || 0;
        save(state);
        render();
      });
    });

    document.querySelectorAll('[data-pkg-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.pkgTab = btn.getAttribute('data-pkg-tab');
        save(state);
        render();
      });
    });

    document.querySelectorAll('[data-rt-mobile]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var view = btn.getAttribute('data-rt-mobile');
        document.querySelectorAll('[data-rt-mobile]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        if ($('rt-workspace')) $('rt-workspace').classList.toggle('is-mobile-preview', view === 'result');
      });
    });

    $('btn-reset-rate').addEventListener('click', function () {
      state = getSample(getLang());
      save(state);
      syncInputs();
      render();
    });

    if ($('btn-send-quote')) $('btn-send-quote').addEventListener('click', function () { sendToInvoice('quote'); });
    if ($('btn-send-invoice')) $('btn-send-invoice').addEventListener('click', function () { sendToInvoice('invoice'); });
    document.querySelectorAll('[data-tier-send]').forEach(function (btn) {
      btn.addEventListener('click', function () { sendToInvoice('quote', btn.getAttribute('data-tier-send')); });
    });

    if ($('btn-copy-summary')) $('btn-copy-summary').addEventListener('click', function () { copySummary(this); });
    if ($('btn-copy-summary-top')) $('btn-copy-summary-top').addEventListener('click', function () { copySummary(this); });

    document.addEventListener('rtp:langchange', function () {
      render();
    });
  });
})();
