(function () {
  var STORAGE_KEY = 'rtp_invoice_v3';
  var LEGACY_KEY = 'rtp_invoice_v2';
  var CURRENCIES = {
    USD: '$', KRW: '₩', EUR: '€', GBP: '£', JPY: '¥', CAD: 'CA$', AUD: 'A$', NZD: 'NZ$',
    CNY: '¥', HKD: 'HK$', SGD: 'S$', TWD: 'NT$', INR: '₹', IDR: 'Rp', MYR: 'RM', PHP: '₱',
    THB: '฿', VND: '₫', AED: 'AED ', SAR: 'SAR ', ILS: '₪', CHF: 'CHF ', SEK: 'kr ', NOK: 'kr ',
    DKK: 'kr ', PLN: 'zł ', CZK: 'Kč ', HUF: 'Ft ', RON: 'lei ', UAH: '₴', TRY: '₺',
    BRL: 'R$', MXN: 'MX$', ZAR: 'R ', NGN: '₦', KES: 'KSh '
  };
  var ZERO_DEC = { KRW: 1, JPY: 1, VND: 1, IDR: 1, HUF: 1, TWD: 1 };
  var ACCENTS = { red: '#E10600', ink: '#111111', navy: '#1E3A5F', indigo: '#4338CA', teal: '#0F766E' };

  function todayStr() { return new Date().toISOString().slice(0, 10); }
  function plusDays(days) { var d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); }
  function getLang() { return document.documentElement.getAttribute('data-lang') || 'en'; }

  function getSample(lang) {
    if (lang === 'kr') {
      return {
        docType: 'invoice', accent: 'red', logo: '',
        fromName: '마로우 디자인', fromEmail: 'hello@marlow.example', fromPhone: '02-555-0192', fromTaxId: '123-45-67890',
        fromAddr: '서울시 강남구 테헤란로 123, 4층',
        toName: '노스윈드 디자인', toEmail: 'billing@northwind.example', toAddr: '서울시 마포구 월드컵북로 88',
        invNo: 'INV-2026-014', poRef: 'PO-2026-08', currency: 'KRW',
        issueDate: todayStr(), dueDate: plusDays(14),
        discountType: 'percent', discount: 0, taxLabel: '부가세', tax: 10, amountPaid: 500000,
        paymentInfo: '신한은행 110-123-456789 (예금주: 마로우 디자인)',
        notes: '발행일로부터 14일 이내 잔금 계좌이체 부탁드립니다.\n프로젝트 협조에 감사드립니다.',
        items: [
          { desc: '웹사이트 리디자인 — 랜딩 페이지 스프린트', qty: 1, price: 1800000 },
          { desc: 'UX 진단 및 와이어프레임 설계', qty: 1, price: 650000 },
          { desc: '디자인 시스템 핸드오프 및 문서화', qty: 2, price: 250000 }
        ]
      };
    }
    return {
      docType: 'invoice', accent: 'red', logo: '',
      fromName: 'Marlow Design', fromEmail: 'hello@marlow.example', fromPhone: '+1 (503) 555-0192', fromTaxId: 'EIN 93-1234567',
      fromAddr: '221 Harbor Street, Suite 4\nPortland, OR 97209',
      toName: 'Northwind Design', toEmail: 'billing@northwind.example', toAddr: '88 Canal Road\nSeattle, WA 98109',
      invNo: 'INV-2026-014', poRef: 'PO-2026-08', currency: 'USD',
      issueDate: todayStr(), dueDate: plusDays(14),
      discountType: 'percent', discount: 0, taxLabel: 'Tax', tax: 0, amountPaid: 500,
      paymentInfo: 'Bank Transfer (ACH / Wire) · Routing 021000021 · Acct 88421009\nPayPal: billing@marlow.example',
      notes: 'Balance due within 14 days. Thank you for your business.',
      items: [
        { desc: 'Website redesign — landing page sprint', qty: 1, price: 1400 },
        { desc: 'UX audit & annotated wireframes', qty: 1, price: 550 },
        { desc: 'Design system handoff & documentation', qty: 2, price: 200 }
      ]
    };
  }

  function normalizeState(raw) {
    var base = getSample(getLang());
    var merged = Object.assign({}, base, raw || {});
    if (!merged.docType) merged.docType = 'invoice';
    if (!merged.accent || !ACCENTS[merged.accent]) merged.accent = 'red';
    if (!merged.discountType) merged.discountType = 'percent';
    if (merged.taxLabel === undefined || merged.taxLabel === null) merged.taxLabel = getLang() === 'kr' ? '부가세' : 'Tax';
    if (merged.amountPaid === undefined || merged.amountPaid === null) merged.amountPaid = 0;
    if (!Array.isArray(merged.items) || !merged.items.length) merged.items = [{ desc: '', qty: 1, price: 0 }];
    return merged;
  }

  function fmt(num, cur) {
    var sym = CURRENCIES[cur] || '$';
    var n = Number(num) || 0;
    if (ZERO_DEC[cur]) return sym + Math.round(n).toLocaleString('en-US');
    return sym + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
      if (raw) return normalizeState(JSON.parse(raw));
    } catch (e) {}
    return getSample(getLang());
  }

  var saveTimer = null;
  function pulseSavedBadge() {
    var badge = $('save-status-badge');
    if (!badge) return;
    badge.classList.add('is-pulsing');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { badge.classList.remove('is-pulsing'); }, 650);
  }

  function saveState(s) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); pulseSavedBadge(); } catch (e) {}
  }

  function $(id) { return document.getElementById(id); }
  function escapeAttr(s) { return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function escapeHtml(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  var state = loadState();
  var lastCalc = { sub: 0, discVal: 0, discAmt: 0, taxPct: 0, taxAmt: 0, total: 0, paid: 0, balance: 0 };

  function computeTotals() {
    var sub = 0;
    state.items.forEach(function (item) { sub += (Number(item.qty) || 0) * (Number(item.price) || 0); });
    var discVal = Math.max(0, Number(state.discount) || 0);
    var discAmt = state.discountType === 'fixed' ? Math.min(sub, discVal) : sub * (Math.min(100, discVal) / 100);
    var taxable = Math.max(0, sub - discAmt);
    var taxPct = Math.max(0, Math.min(100, Number(state.tax) || 0));
    var taxAmt = taxable * (taxPct / 100);
    var total = taxable + taxAmt;
    var paid = state.docType === 'quote' ? 0 : Math.max(0, Number(state.amountPaid) || 0);
    var balance = Math.max(0, total - paid);
    lastCalc = { sub: sub, discVal: discVal, discAmt: discAmt, taxPct: taxPct, taxAmt: taxAmt, total: total, paid: paid, balance: balance };
    return lastCalc;
  }

  function renderItemsEditor() {
    var wrap = $('items-editor');
    if (!wrap) return;
    wrap.innerHTML = '';
    var isKr = getLang() === 'kr';
    state.items.forEach(function (item, idx) {
      var row = document.createElement('div');
      row.className = 'line-item-row';
      row.innerHTML =
        '<input type="text" data-k="desc" data-i="' + idx + '" value="' + escapeAttr(item.desc) + '" placeholder="' + (isKr ? '항목 설명' : 'Description') + '">' +
        '<input type="number" min="0" step="any" data-k="qty" data-i="' + idx + '" value="' + item.qty + '">' +
        '<input type="number" min="0" step="any" data-k="price" data-i="' + idx + '" value="' + item.price + '">' +
        '<div class="line-item-amt" id="row-amt-' + idx + '">' + fmt((Number(item.qty) || 0) * (Number(item.price) || 0), state.currency) + '</div>' +
        '<button type="button" class="btn-icon" data-del="' + idx + '" aria-label="' + (isKr ? '항목 삭제' : 'Remove item') + '">×</button>';
      wrap.appendChild(row);
    });
    wrap.querySelectorAll('input').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var i = Number(inp.getAttribute('data-i'));
        var k = inp.getAttribute('data-k');
        state.items[i][k] = k === 'desc' ? inp.value : parseFloat(inp.value) || 0;
        var amtEl = $('row-amt-' + i);
        if (amtEl) amtEl.textContent = fmt(state.items[i].qty * state.items[i].price, state.currency);
        saveState(state);
        renderPreview();
      });
    });
    wrap.querySelectorAll('[data-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = Number(btn.getAttribute('data-del'));
        if (state.items.length > 1) state.items.splice(i, 1);
        saveState(state);
        renderItemsEditor();
        renderPreview();
      });
    });
  }

  function syncModeAndStyleUI() {
    var isKr = getLang() === 'kr';
    var isQuote = state.docType === 'quote';
    document.querySelectorAll('[data-doc-type]').forEach(function (btn) {
      var active = btn.getAttribute('data-doc-type') === state.docType;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    document.querySelectorAll('[data-accent]').forEach(function (btn) {
      var active = btn.getAttribute('data-accent') === state.accent;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if ($('lbl-inv-no')) $('lbl-inv-no').textContent = isQuote ? (isKr ? '견적서 번호' : 'Quote #') : (isKr ? '인보이스 번호' : 'Invoice #');
    if ($('lbl-due-date')) $('lbl-due-date').textContent = isQuote ? (isKr ? '유효 기한' : 'Valid Until') : (isKr ? '납부 기한' : 'Due Date');
    if ($('lbl-discount-val')) {
      $('lbl-discount-val').textContent = state.discountType === 'fixed'
        ? (isKr ? '할인 금액' : 'Discount Amount')
        : (isKr ? '할인율 (%)' : 'Discount (%)');
    }
    if ($('paid-field-wrap')) $('paid-field-wrap').hidden = isQuote;
    if ($('btn-remove-logo')) $('btn-remove-logo').hidden = !state.logo;
    var sheet = $('invoice-sheet');
    if (sheet) sheet.style.setProperty('--inv-accent', ACCENTS[state.accent] || ACCENTS.red);
  }

  function syncInputsFromState() {
    ['fromName', 'fromEmail', 'fromPhone', 'fromTaxId', 'fromAddr', 'toName', 'toEmail', 'toAddr',
     'invNo', 'poRef', 'currency', 'issueDate', 'dueDate', 'discountType', 'discount',
     'taxLabel', 'tax', 'amountPaid', 'paymentInfo', 'notes'].forEach(function (id) {
      if ($(id)) $(id).value = state[id] !== undefined ? state[id] : '';
    });
    syncModeAndStyleUI();
  }

  function renderReminder() {
    var isKr = getLang() === 'kr';
    var isQuote = state.docType === 'quote';
    var noteEl = $('reminder-quote-note');
    var wrapEl = $('reminder-body-wrap');
    if (noteEl) noteEl.hidden = !isQuote;
    if (wrapEl) wrapEl.hidden = isQuote;
    if (isQuote) return;

    var stage = $('remStage') ? $('remStage').value : 'day3';
    var daysLate = Math.max(1, parseInt($('remDaysLate') ? $('remDaysLate').value : '3', 10) || 1);
    var feeRate = Math.max(0, parseFloat($('remLateFee') ? $('remLateFee').value : '0') || 0);
    var cur = state.currency || 'USD';
    var bal = lastCalc.balance;
    var feeAmt = feeRate > 0 ? bal * (feeRate / 100) * (daysLate / 30) : 0;
    var totalWithFee = bal + feeAmt;
    var invNo = state.invNo || 'INV-001';
    var client = state.toName || (isKr ? '고객님' : 'there');
    var sender = state.fromName || (isKr ? '발신자' : 'Your Name');
    var due = state.dueDate || '';
    var payBlock = state.paymentInfo ? ('\n\n' + (isKr ? '결제 정보:\n' : 'Payment details:\n') + state.paymentInfo) : '';
    var feeLine = feeAmt > 0 ? (isKr
      ? ('\n연체료(' + feeRate + '%/월, ' + daysLate + '일 기준): ' + fmt(feeAmt, cur) + ' → 총 납부 금액: ' + fmt(totalWithFee, cur))
      : ('\nLate fee (' + feeRate + '%/month for ' + daysLate + ' days): ' + fmt(feeAmt, cur) + ' → Updated balance: ' + fmt(totalWithFee, cur))) : '';

    var subject = '', body = '';
    if (isKr) {
      if (stage === 'day3') {
        subject = '[안내] 인보이스 ' + invNo + ' 입금 확인 부탁드립니다';
        body = client + ' 담당자님, 안녕하세요.\n\n발행드린 인보이스 ' + invNo + '(잔액 ' + fmt(bal, cur) + ', 납부기한 ' + due + ')가 기한으로부터 ' + daysLate + '일 경과하여 가볍게 확인 연락드립니다.' + feeLine + '\n혹시 이미 입금 처리해 주셨다면 이 메일은 무시하셔도 됩니다.' + payBlock + '\n\n감사합니다.\n' + sender;
      } else if (stage === 'day14') {
        subject = '[리마인더] 인보이스 ' + invNo + ' 미입금 안내 (' + daysLate + '일 경과)';
        body = client + ' 담당자님, 안녕하세요.\n\n인보이스 ' + invNo + '의 미결제 잔액 ' + fmt(bal, cur) + '(납부기한 ' + due + ')이 현재 ' + daysLate + '일 경과된 상태입니다.' + feeLine + '\n이번 주 내로 입금 일정을 확인해 회신 주시면 감사하겠습니다.' + payBlock + '\n\n감사합니다.\n' + sender;
      } else {
        subject = '[최종 안내] 인보이스 ' + invNo + ' 결제 기한 초과 (' + daysLate + '일 경과)';
        body = client + ' 담당자님께,\n\n인보이스 ' + invNo + '(잔액 ' + fmt(bal, cur) + ', 납부기한 ' + due + ')의 결제가 ' + daysLate + '일 이상 지연되어 최종 안내드립니다.' + feeLine + '\n영업일 기준 3일 이내에 입금 또는 지급 일정을 회신해 주시지 않을 경우, 진행 중인 업무 지원이 일시 중단될 수 있습니다.' + payBlock + '\n\n확인 부탁드립니다.\n' + sender;
      }
    } else {
      if (stage === 'day3') {
        subject = 'Friendly check-in: Invoice ' + invNo + ' (' + fmt(bal, cur) + ')';
        body = 'Hi ' + client + ',\n\nHope you are doing well. I am checking in on invoice ' + invNo + ' for ' + fmt(bal, cur) + ', which was due on ' + due + ' (' + daysLate + ' days ago).' + feeLine + '\nIf payment is already on the way, please disregard this note.' + payBlock + '\n\nBest,\n' + sender;
      } else if (stage === 'day14') {
        subject = 'Overdue reminder: Invoice ' + invNo + ' (' + daysLate + ' days past due)';
        body = 'Hi ' + client + ',\n\nThis is a follow-up regarding invoice ' + invNo + ' for ' + fmt(bal, cur) + ' (due ' + due + '), which is now ' + daysLate + ' days overdue.' + feeLine + '\nCould you please confirm when I can expect payment?' + payBlock + '\n\nThank you,\n' + sender;
      } else {
        subject = 'Final notice: Invoice ' + invNo + ' (' + daysLate + ' days overdue)';
        body = 'Hello ' + client + ',\n\nInvoice ' + invNo + ' for ' + fmt(bal, cur) + ' (due ' + due + ') is now ' + daysLate + ' days past due.' + feeLine + '\nPlease settle the balance or confirm a payment date within 3 business days to avoid pausing ongoing work or support.' + payBlock + '\n\nRegards,\n' + sender;
      }
    }
    if ($('remSubject')) $('remSubject').value = subject;
    if ($('remEmailBody')) $('remEmailBody').value = body;
  }

  function renderPreview() {
    var isKr = getLang() === 'kr';
    var isQuote = state.docType === 'quote';
    var c = computeTotals();
    syncModeAndStyleUI();

    var logoEl = $('p-logo');
    if (logoEl) {
      if (state.logo) { logoEl.src = state.logo; logoEl.hidden = false; }
      else { logoEl.removeAttribute('src'); logoEl.hidden = true; }
    }

    $('p-inv-title').textContent = isQuote ? 'QUOTE' : 'INVOICE';
    var isFullyPaid = !isQuote && c.total > 0 && c.paid >= c.total;
    if ($('p-paid-pill')) {
      $('p-paid-pill').hidden = !isFullyPaid;
      $('p-paid-pill').textContent = isKr ? '결제 완료' : 'PAID';
    }

    $('p-lbl-to').textContent = isKr ? (isQuote ? '수신 (Prepared For)' : '수신 (Bill To)') : (isQuote ? 'Prepared For' : 'Bill To');
    $('p-lbl-desc').textContent = isKr ? '항목' : 'Description';
    $('p-lbl-qty').textContent = isKr ? '수량' : 'Qty';
    $('p-lbl-price').textContent = isKr ? '단가' : 'Unit Price';
    $('p-lbl-amt').textContent = isKr ? '금액' : 'Amount';

    $('p-from-name').textContent = state.fromName || '';
    $('p-from-email').textContent = state.fromEmail || '';
    if ($('p-from-phone-sep')) $('p-from-phone-sep').textContent = (state.fromEmail && state.fromPhone) ? ' · ' : '';
    $('p-from-phone').textContent = state.fromPhone || '';
    $('p-from-taxid').textContent = state.fromTaxId ? ((isKr ? '사업자/Tax ID: ' : 'Tax ID: ') + state.fromTaxId) : '';
    $('p-from-addr').textContent = state.fromAddr || '';

    $('p-to-name').textContent = state.toName || '';
    $('p-to-email').textContent = state.toEmail || '';
    $('p-to-addr').textContent = state.toAddr || '';

    $('p-meta').innerHTML = '<div>No. ' + escapeHtml(state.invNo) + '</div>';

    var datesHtml =
      '<div class="inv-label">' + (isKr ? '발행일' : 'ISSUED') + '</div><div class="inv-date-val">' + escapeHtml(state.issueDate) + '</div>' +
      '<div class="inv-label">' + (isQuote ? (isKr ? '유효기한' : 'VALID UNTIL') : (isKr ? '납부기한' : 'DUE DATE')) + '</div><div class="inv-date-val">' + escapeHtml(state.dueDate) + '</div>';
    if (state.poRef) {
      datesHtml += '<div class="inv-label">' + (isKr ? '참조 / PO' : 'REFERENCE') + '</div><div class="inv-date-val">' + escapeHtml(state.poRef) + '</div>';
    }
    if ($('p-dates-col')) $('p-dates-col').innerHTML = datesHtml;

    var showPaidBreakdown = !isQuote && c.paid > 0;
    var heroAmt = isQuote ? c.total : c.balance;
    if ($('p-hero-lbl')) $('p-hero-lbl').textContent = isQuote ? (isKr ? '견적 총액' : 'QUOTE TOTAL') : (showPaidBreakdown ? (isKr ? '잔액 (BALANCE DUE)' : 'BALANCE DUE') : (isKr ? '청구 총액' : 'AMOUNT DUE'));
    if ($('p-hero-val')) $('p-hero-val').textContent = fmt(heroAmt, state.currency);
    if ($('p-hero-cur')) $('p-hero-cur').textContent = state.currency;

    var tbody = $('p-items');
    tbody.innerHTML = '';
    state.items.forEach(function (item) {
      var line = (Number(item.qty) || 0) * (Number(item.price) || 0);
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + escapeHtml(item.desc) + '</td><td class="num">' + escapeHtml(item.qty) + '</td><td class="num">' + fmt(item.price, state.currency) + '</td><td class="num">' + fmt(line, state.currency) + '</td>';
      tbody.appendChild(tr);
    });

    var taxLblText = (state.taxLabel && state.taxLabel.trim()) ? state.taxLabel.trim() : (isKr ? '세금' : 'Tax');
    $('p-subtotal-lbl').textContent = isKr ? '소계' : 'Subtotal';
    $('p-discount-lbl').textContent = state.discountType === 'fixed' ? (isKr ? '할인 (정액)' : 'Discount') : ((isKr ? '할인' : 'Discount') + ' (' + c.discVal + '%)');
    $('p-tax-lbl').textContent = taxLblText + ' (' + c.taxPct + '%)';

    $('p-subtotal').textContent = fmt(c.sub, state.currency);
    $('p-discount').textContent = '-' + fmt(c.discAmt, state.currency);
    $('p-tax').textContent = fmt(c.taxAmt, state.currency);

    $('p-total-before-paid-row').hidden = !showPaidBreakdown;
    $('p-paid-row').hidden = !showPaidBreakdown;
    if (showPaidBreakdown) {
      $('p-total-lbl').textContent = isKr ? '총 청구액' : 'Invoice Total';
      $('p-total-before-paid').textContent = fmt(c.total, state.currency);
      $('p-paid-lbl').textContent = isKr ? '기지불 금액 (선금)' : 'Amount Paid';
      $('p-paid').textContent = '-' + fmt(c.paid, state.currency);
    }
    $('p-grand-lbl').textContent = isQuote ? (isKr ? '견적 총액' : 'Quote Total') : (showPaidBreakdown ? (isKr ? '잔액' : 'Balance Due') : (isKr ? '합계 금액' : 'Total Due'));
    $('p-grand').textContent = fmt(heroAmt, state.currency);

    var payWrap = $('p-payment-wrap');
    if (payWrap) {
      var hasPay = !!(state.paymentInfo && state.paymentInfo.trim());
      payWrap.hidden = !hasPay;
      if (hasPay) {
        $('p-lbl-payment').textContent = isKr ? '결제 정보' : 'PAYMENT DETAILS';
        $('p-payment-info').textContent = state.paymentInfo;
      }
    }
    $('p-notes').textContent = state.notes || '';
    renderReminder();
  }

  function resizeLogoFile(file, cb) {
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var maxW = 400, maxH = 140;
        var ratio = Math.min(1, maxW / img.width, maxH / img.height);
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        try { cb(canvas.toDataURL('image/png')); } catch (err) { cb(ev.target.result); }
      };
      img.onerror = function () { cb(ev.target.result); };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  document.addEventListener('DOMContentLoaded', function () {
    try {
      var handoffRaw = localStorage.getItem('rtp_rate_to_invoice_v1');
      if (handoffRaw) {
        localStorage.removeItem('rtp_rate_to_invoice_v1');
        var h = JSON.parse(handoffRaw);
        var isKr = getLang() === 'kr';
        if (h && h.projQuote > 0) {
          state.currency = h.currency || state.currency || 'USD';
          if (h.docType === 'quote') {
            state.docType = 'quote';
            if (state.invNo && /^INV-/i.test(state.invNo)) state.invNo = state.invNo.replace(/^INV-/i, 'Q-');
          } else if (h.docType === 'invoice') {
            state.docType = 'invoice';
            if (state.invNo && /^Q-/i.test(state.invNo)) state.invNo = state.invNo.replace(/^Q-/i, 'INV-');
          }
          var desc = h.label || (isKr
            ? ('프로젝트 견적 (' + h.projHours + '시간 + 버퍼 ' + h.bufferPct + '% = ' + h.bufferedHrs + '시간)')
            : ('Project Scope (' + h.projHours + 'h + ' + h.bufferPct + '% buffer = ' + h.bufferedHrs + 'h)'));
          state.items = [{ desc: desc, qty: 1, price: h.projQuote }];
          saveState(state);
          var banner = $('import-banner');
          if (banner) banner.hidden = false;
        }
      }
    } catch (e) {}

    if ($('import-banner-close')) $('import-banner-close').addEventListener('click', function () { $('import-banner').hidden = true; });
    var toast = $('post-print-toast');
    function showPostPrintToast() { if (toast) toast.hidden = false; }
    if ($('post-print-toast-close') && toast) $('post-print-toast-close').addEventListener('click', function () { toast.hidden = true; });
    window.addEventListener('afterprint', showPostPrintToast);

    syncInputsFromState();
    renderItemsEditor();
    renderPreview();

    ['fromName', 'fromEmail', 'fromPhone', 'fromTaxId', 'fromAddr', 'toName', 'toEmail', 'toAddr',
     'invNo', 'poRef', 'currency', 'issueDate', 'dueDate', 'discountType', 'discount',
     'taxLabel', 'tax', 'amountPaid', 'paymentInfo', 'notes'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () {
        state[id] = el.value;
        saveState(state);
        if (id === 'currency') renderItemsEditor();
        renderPreview();
      });
    });

    document.querySelectorAll('[data-doc-type]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextType = btn.getAttribute('data-doc-type');
        if (state.docType === nextType) return;
        state.docType = nextType;
        if (state.invNo) {
          if (nextType === 'quote' && /^INV-/i.test(state.invNo)) state.invNo = state.invNo.replace(/^INV-/i, 'Q-');
          else if (nextType === 'invoice' && /^Q-/i.test(state.invNo)) state.invNo = state.invNo.replace(/^Q-/i, 'INV-');
          if ($('invNo')) $('invNo').value = state.invNo;
        }
        saveState(state);
        renderPreview();
      });
    });

    document.querySelectorAll('[data-accent]').forEach(function (btn) {
      btn.addEventListener('click', function () { state.accent = btn.getAttribute('data-accent'); saveState(state); renderPreview(); });
    });

    if ($('logoInput')) {
      $('logoInput').addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        resizeLogoFile(file, function (dataUrl) { state.logo = dataUrl; saveState(state); renderPreview(); });
        e.target.value = '';
      });
    }
    if ($('btn-remove-logo')) $('btn-remove-logo').addEventListener('click', function () { state.logo = ''; saveState(state); renderPreview(); });
    if ($('btn-mark-paid')) {
      $('btn-mark-paid').addEventListener('click', function () {
        var c = computeTotals();
        var val = ZERO_DEC[state.currency] ? Math.round(c.total) : Math.round(c.total * 100) / 100;
        state.amountPaid = val;
        if ($('amountPaid')) $('amountPaid').value = val;
        saveState(state);
        renderPreview();
      });
    }

    $('btn-add-item').addEventListener('click', function () {
      state.items.push({ desc: '', qty: 1, price: 0 });
      saveState(state); renderItemsEditor(); renderPreview();
    });

    function doPrint() { window.print(); setTimeout(showPostPrintToast, 900); }
    function doSample() {
      var keepLogo = state.logo, keepAccent = state.accent;
      state = getSample(getLang()); state.logo = keepLogo; state.accent = keepAccent;
      saveState(state); syncInputsFromState(); renderItemsEditor(); renderPreview();
    }
    function doClear() {
      var isQ = state.docType === 'quote';
      state = {
        docType: state.docType || 'invoice', accent: state.accent || 'red', logo: '',
        fromName: '', fromEmail: '', fromPhone: '', fromTaxId: '', fromAddr: '',
        toName: '', toEmail: '', toAddr: '', invNo: isQ ? 'Q-2026-001' : 'INV-2026-001', poRef: '',
        currency: state.currency || 'USD', issueDate: todayStr(), dueDate: plusDays(14),
        discountType: 'percent', discount: 0, taxLabel: getLang() === 'kr' ? '부가세' : 'Tax',
        tax: 0, amountPaid: 0, paymentInfo: '', notes: '', items: [{ desc: '', qty: 1, price: 0 }]
      };
      saveState(state); syncInputsFromState(); renderItemsEditor(); renderPreview();
    }

    ['btn-print-top', 'btn-print-bot'].forEach(function (id) { if ($(id)) $(id).addEventListener('click', doPrint); });
    ['btn-load-sample', 'btn-load-sample-top'].forEach(function (id) { if ($(id)) $(id).addEventListener('click', doSample); });
    ['btn-clear-form', 'btn-clear-top'].forEach(function (id) { if ($(id)) $(id).addEventListener('click', doClear); });

    if ($('remStage')) {
      $('remStage').addEventListener('change', function () {
        var map = { day3: 3, day14: 14, day30: 30 };
        if ($('remDaysLate')) $('remDaysLate').value = map[$('remStage').value] || 3;
        renderReminder();
      });
    }
    if ($('remDaysLate')) $('remDaysLate').addEventListener('input', renderReminder);
    if ($('remLateFee')) $('remLateFee').addEventListener('input', renderReminder);
    if ($('btn-copy-reminder')) {
      $('btn-copy-reminder').addEventListener('click', function () {
        var full = (getLang() === 'kr' ? '제목: ' : 'Subject: ') + ($('remSubject') ? $('remSubject').value : '') + '\n\n' + ($('remEmailBody') ? $('remEmailBody').value : '');
        var btn = $('btn-copy-reminder'), orig = btn.textContent;
        function done() { btn.textContent = getLang() === 'kr' ? '복사됨 ✓' : 'Copied ✓'; setTimeout(function () { btn.textContent = orig; }, 1600); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(full).then(done).catch(done);
        else done();
      });
    }

    var ws = $('tool-workspace'), tE = $('tab-edit'), tP = $('tab-preview');
    function setMobileTab(mode) {
      if (!ws || !tE || !tP) return;
      var isPrev = mode === 'preview';
      ws.classList.toggle('is-mobile-preview', isPrev);
      tE.classList.toggle('is-active', !isPrev); tP.classList.toggle('is-active', isPrev);
      tE.setAttribute('aria-selected', !isPrev ? 'true' : 'false');
      tP.setAttribute('aria-selected', isPrev ? 'true' : 'false');
    }
    if (tE) tE.addEventListener('click', function () { setMobileTab('edit'); });
    if (tP) tP.addEventListener('click', function () { setMobileTab('preview'); });

    document.addEventListener('rtp:langchange', function () { renderItemsEditor(); renderPreview(); });
  });
})();
