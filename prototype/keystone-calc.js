/*
 * Keystone calculator engine.
 * Pure functions, no I/O. Every number a buyer sees comes from here, never from the AI.
 * Every result is an ESTIMATE. The buyer's lender sets the real rate, costs and approval.
 *
 * Built from two of Zach's 2026 spreadsheets:
 *   - "Family Plan Calculator" (House tab): liquid cash, sale proceeds, affordability
 *   - "new house" tracker (Assumptions + per-house loan worksheets): true monthly cost and cash to close
 *
 * Lending rules live in RULES and PROGRAMS below, each with its source. When a rule changes
 * (loan limits change every January), update the value and its source together.
 * This version covers a 1-unit primary residence only.
 */
(function (root) {
  'use strict';

  // ---------- Sources ----------
  var SRC = {
    fannieIpc: { label: 'Fannie Mae Selling Guide B3-4.1-02, Interested Party Contributions', url: 'https://selling-guide.fanniemae.com/sel/b3-4.1-02/interested-party-contributions-ipcs' },
    fannieDti: { label: 'Fannie Mae Selling Guide B3-6-02, Debt-to-Income Ratios', url: 'https://selling-guide.fanniemae.com/sel/b3-6-02/debt-income-ratios' },
    fannie97: { label: 'Fannie Mae, 97% loan-to-value options', url: 'https://singlefamily.fanniemae.com/originating-underwriting/mortgage-products/97-loan-value-options' },
    fhfaLimit: { label: 'FHFA, 2026 conforming loan limits', url: 'https://www.fhfa.gov/news/news-release/fhfa-announces-conforming-loan-limit-values-for-2026' },
    fhaLimit: { label: 'HUD, FHA 2026 loan limits', url: 'https://www.hud.gov/news/hud-no-25-145' },
    hudHandbook: { label: 'HUD Single Family Housing Policy Handbook 4000.1', url: 'https://www.hud.gov/HUD-partners/single-family-handbook-4000-1' },
    vaHandbook: { label: 'VA Lenders Handbook, M26-7', url: 'https://benefits.va.gov/WARMS/pam26_7.asp' },
    usda: { label: 'USDA Single Family Housing Guaranteed Loan Program', url: 'https://www.rd.usda.gov/programs-services/single-family-housing-guaranteed-loan-program' },
    cfpbPmi: { label: 'CFPB, When can I remove PMI from my loan?', url: 'https://www.consumerfinance.gov/ask-cfpb/when-can-i-remove-private-mortgage-insurance-pmi-from-my-loan-en-202/' },
    cfpbTrid: { label: 'CFPB, Know Before You Owe mortgage disclosures', url: 'https://www.consumerfinance.gov/KnowBeforeYouOwe' },
    lenderGuide: { label: 'Common lender guideline, not a single published rule. Confirm with your lender.', url: null },
    fhfa2027: { label: 'FHFA, conforming loan limit for 2027 ($855,400)', url: 'https://www.fhfa.gov/news/news-release/fhfa-announces-conforming-loan-limit-for-2027' },
    fha2027: { label: 'HUD, FHA 2027 loan limits (floor $556,010)', url: 'https://hud.gov/news/hud-no-26-103' },
    fhaMip: { label: 'HUD Mortgagee Letter 2023-05, FHA annual MIP', url: 'https://www.hud.gov/sites/dfiles/OCHCO/documents/2023-05hsgml.pdf' },
    vaFee: { label: 'VA, funding fee and closing costs', url: 'https://www.va.gov/housing-assistance/home-loans/funding-fee-and-closing-costs/' },
    usdaFee: { label: 'USDA Rural Development, FY2027 guarantee fees (1% upfront, 0.35% annual)', url: 'https://www.rd.usda.gov/programs-services/single-family-housing-programs/single-family-housing-guaranteed-loan-program' },
    archPmi: { label: 'Arch MI borrower-paid monthly rate card, Nov 2026, as published by The Mortgage Reports', url: 'https://themortgagereports.com/137624/pmi-rates-by-credit-score' },
    floodRule: { label: 'FEMA, flood zones and the mandatory purchase requirement', url: 'https://www.floodsmart.gov/flood-zones-and-maps/what-is-my-flood-zone' }
  };

  // Loan limits for a one-unit home, by calendar year. FHA's is the national floor; many counties are higher.
  var LIMITS = { 2026: { conforming: 832750, fhaFloor: 541287, src: SRC.fhfaLimit, fhaSrc: SRC.fhaLimit },
                 2027: { conforming: 855400, fhaFloor: 556010, src: SRC.fhfa2027, fhaSrc: SRC.fha2027 } };
  function limitsFor(year) { var y = year || new Date().getFullYear(); return LIMITS[y] || (y > 2027 ? LIMITS[2027] : LIMITS[2026]); }

  // Conventional PMI: annual rate by credit score and down payment (one insurer's published card; lenders quote their own).
  // Bands: under 5% down, 5 to under 10%, 10 to under 15%, 15 to under 20%. 20% or more down: no PMI.
  var PMI_CARD = [[760, [0.0058, 0.0038, 0.0028, 0.0019]], [740, [0.0070, 0.0053, 0.0038, 0.0020]], [720, [0.0087, 0.0066, 0.0046, 0.0023]],
                  [700, [0.0099, 0.0078, 0.0055, 0.0025]], [680, [0.0121, 0.0096, 0.0065, 0.0028]], [660, [0.0154, 0.0128, 0.0090, 0.0038]],
                  [640, [0.0165, 0.0133, 0.0091, 0.0040]], [620, [0.0186, 0.0142, 0.0094, 0.0044]]];
  var SCORE_UNKNOWN = 700; // when the buyer doesn't know their score, price PMI as 700-719
  function pmiRate(downRate, score) {
    if (downRate >= 0.2 - 1e-9) return 0;
    var sc = score > 0 ? score : SCORE_UNKNOWN, row = PMI_CARD[PMI_CARD.length - 1][1];
    for (var i = 0; i < PMI_CARD.length; i++) { if (sc >= PMI_CARD[i][0]) { row = PMI_CARD[i][1]; break; } }
    var band = downRate < 0.05 ? 0 : downRate < 0.10 ? 1 : downRate < 0.15 ? 2 : 3;
    return row[band];
  }

  // ---------- Loan programs (1-unit primary residence) ----------
  // creditCap(downRate) returns the most an interested party (usually the seller) may contribute,
  // as a share of the price (FHA: of the lower of price and appraised value).
  var PROGRAMS = {
    conventional: {
      name: 'Conventional', minScore: 620,
      minDown: function (o) { return o.firstTime ? 0.03 : 0.05; },
      creditCap: function (d) { return d < 0.10 ? 0.03 : d < 0.25 ? 0.06 : 0.09; },
      capSource: SRC.fannieIpc,
      miAlways: false, maxDti: 0.50,
      limit: function (y) { return limitsFor(y).conforming; }, limitSrc: function (y) { return limitsFor(y).src; },
      upfront: function () { return 0; },
      annualMi: function (d, base, o) { return o.pmiOverride != null ? (d < 0.2 ? o.pmiOverride : 0) : pmiRate(d, o.score); }, miOnBase: true, miSource: SRC.archPmi
    },
    fha: {
      name: 'FHA', minScore: 500,
      minDown: function (o) { return o.score && o.score < 580 ? 0.10 : 0.035; },
      creditCap: function () { return 0.06; }, capSource: SRC.hudHandbook,
      miAlways: true, maxDti: null,
      limit: function (y) { return limitsFor(y).fhaFloor; }, limitSrc: function (y) { return limitsFor(y).fhaSrc; },
      upfront: function () { return 0.0175; },
      // Loans over 15 years: base loan up to $726,200 pays 0.55% above 95% loan-to-value, 0.50% at or below; larger loans 0.75% / 0.70%.
      annualMi: function (d, base) { var ltv = 1 - d; return base > 726200 ? (ltv > 0.95 ? 0.0075 : 0.0070) : (ltv > 0.95 ? 0.0055 : 0.0050); },
      miOnBase: true, miSource: SRC.fhaMip
    },
    va: {
      name: 'VA', minScore: null,
      minDown: function () { return 0; },
      creditCap: function () { return 0.04; }, capSource: SRC.vaHandbook,
      miAlways: false, noMi: true, maxDti: null,
      limit: function () { return null; },
      // Funding fee, purchase loans: first use 2.15% under 5% down, 1.5% from 5%, 1.25% from 10%; later use 3.3% under 5% down.
      upfront: function (d, o) { return o.vaExempt ? 0 : d >= 0.10 ? 0.0125 : d >= 0.05 ? 0.015 : (o.vaSubsequent ? 0.033 : 0.0215); },
      annualMi: function () { return 0; }, miSource: SRC.vaFee,
      capNote: 'VA counts only "seller concessions" toward its 4% cap. Normal closing costs a seller pays usually sit outside it, so your lender may allow more than this calculator shows.'
    },
    usda: {
      name: 'USDA', minScore: null,
      minDown: function () { return 0; },
      creditCap: function () { return 0.06; }, capSource: SRC.usda,
      miAlways: true, maxDti: null,
      limit: function () { return null; },
      upfront: function () { return 0.01; }, annualMi: function () { return 0.0035; }, miOnBase: false, miSource: SRC.usdaFee,
      note: 'USDA loans have income and location limits. Your lender checks both.'
    }
  };
  function program(id) { return PROGRAMS[id] || PROGRAMS.conventional; }

  // ---------- Math helpers ----------
  function pmt(r, n, pv) {
    if (n <= 0) return 0;
    if (r === 0) return pv / n;
    return (pv * r) / (1 - Math.pow(1 + r, -n));
  }
  function balanceAfter(r, n, payment, balance) {
    if (r === 0) return balance - payment * n;
    var g = Math.pow(1 + r, n);
    return balance * g - payment * (g - 1) / r;
  }
  var round2 = function (x) { return Math.round(x * 100) / 100; };
  var num = function (x) { return typeof x === 'number' && isFinite(x) ? x : 0; };
  var money = function (x) { return '$' + Math.round(x).toLocaleString('en-US'); };
  var pctTxt = function (x) { return (Math.round(x * 1000) / 10) + '%'; };

  // ---------- The loan for a given price and down payment (shared by every calculator) ----------
  // base loan = price - down. Upfront FHA/VA/USDA fees are financed into the loan, as most buyers do.
  // Mortgage insurance: conventional and FHA on the base loan; USDA's annual fee on the full loan.
  function loanAt(P, price, down, o) {
    down = Math.min(Math.max(0, down), price);
    var d = price > 0 ? down / price : 0, base = price - down;
    var up = base > 0 ? P.upfront(d, o) : 0, loan = base * (1 + up);
    var miRate = base > 0 ? P.annualMi(d, base, o) : 0;
    var mi = round2((P.miOnBase === false ? loan : base) * miRate / 12);
    return { down: down, downRate: d, base: base, upfrontRate: up, upfrontFee: base * up, loan: loan, miRate: miRate, mi: mi,
             pi: pmt(o.rate / 12, (o.termYears || 30) * 12, loan) };
  }

  // ---------- 1. Liquid cash (typed in by the buyer; no statements, no logins) ----------
  function liquidCash(input) {
    var counted = 0, notCounted = 0;
    (input.accounts || []).forEach(function (a) {
      var amt = num(a.amount);
      var counts = a.count !== undefined ? a.count : (a.kind !== 'retirement');
      if (counts) counted += amt; else notCounted += amt;
    });
    var payoffs = num(input.debtsToPayOff), oneTime = num(input.oneTimeCosts);
    var reserve = num(input.reserveMonths) * num(input.monthlyExpenses);
    return { counted: counted, notCounted: notCounted, payoffs: payoffs, oneTime: oneTime, reserve: reserve,
             available: Math.max(0, counted + num(input.expectedSavings) - payoffs - oneTime - reserve) };
  }

  // ---------- 2. Selling the current home ----------
  function saleProceeds(input) {
    var months = num(input.monthsUntilSale);
    var price = num(input.valueToday) * Math.pow(1 + num(input.growthPerYear), months / 12);
    var payment = num(input.monthlyPrincipalInterest) + num(input.extraPrincipal);
    var payoff = Math.max(0, balanceAfter(num(input.rate) / 12, months, payment, num(input.balanceToday)));
    var commission = price * num(input.commissionRate);
    var transferTax = price * num(input.sellerTransferTaxRate);
    var other = num(input.otherSellingCosts);
    var calculated = price - payoff - commission - transferTax - other;
    var hasOverride = typeof input.netOverride === 'number' && isFinite(input.netOverride);
    return { salePrice: price, payoff: payoff, equity: price - payoff, commission: commission, transferTax: transferTax,
             otherCosts: other, calculatedNet: calculated, net: hasOverride ? input.netOverride : calculated, usedOverride: hasOverride };
  }

  // ---------- Rules ----------
  // Each finding: { id, level: 'stop'|'warn'|'info', title, message, change, source }
  //   stop: the deal as entered breaks a program rule; warn: it may not be approved or was adjusted;
  //   info: a rule worth knowing that doesn't change the numbers.
  function rule(id, level, title, message, change, source) {
    return { id: id, level: level, title: title, message: message, change: change || '', source: source || null };
  }
  function checkRules(x) {
    var P = program(x.program), out = [];
    var minDown = P.minDown({ firstTime: x.firstTime, score: x.score });

    if (P.minScore && x.score && x.score < P.minScore) {
      out.push(rule('score', 'stop', P.name + ' loans need a higher credit score',
        P.name + ' loans generally need a score of at least ' + P.minScore + '. Ask your lender which programs fit your credit.', '',
        P === PROGRAMS.conventional ? SRC.lenderGuide : SRC.hudHandbook));
    }
    if (x.price > 0 && x.downRate < minDown - 1e-9) {
      var why = P === PROGRAMS.conventional
        ? (x.firstTime ? 'Conventional loans need at least 3% down, and only with a fixed rate of 30 years or less.'
                       : 'Conventional loans need at least 5% down. 3% down is only open when at least one buyer is a first-time buyer.')
        : P === PROGRAMS.fha ? 'FHA needs 3.5% down with a credit score of 580 or higher, and 10% below 580.'
        : 'This program needs a larger down payment than you have entered.';
      out.push(rule('min-down', 'stop', 'Down payment is below the ' + pctTxt(minDown) + ' minimum',
        why + ' You have ' + pctTxt(x.downRate) + ' down.' + (x.cashShort > 0 ? ' You\'d need about ' + money(x.cashShort) + ' more cash to reach the minimum and cover closing costs.' : ''),
        'Add cash, choose a lower price, or ask your lender about assistance programs.',
        P === PROGRAMS.conventional ? SRC.fannie97 : SRC.hudHandbook));
    }
    else if (x.cashShort > 0) {
      out.push(rule('cash-short', 'stop', 'Not enough cash to close',
        'Your cash doesn\'t cover closing costs and prepaids at this price. You\'d need about ' + money(x.cashShort) + ' more.',
        'Add cash, ask for a seller credit, or choose a lower price.', SRC.lenderGuide));
    }
    if (P === PROGRAMS.conventional && x.downRate >= 0.03 && x.downRate < 0.05 && x.firstTime) {
      out.push(rule('conv-97', 'info', '3% down comes with conditions',
        'Conventional loans above 95% of the price must be fixed-rate for 30 years or less, and at least one buyer must be a first-time buyer. If every buyer is a first-timer, one must take a homeownership course.', '', SRC.fannie97));
    }
    if (x.sellerCreditRequested > 0 && x.sellerCreditApplied < x.sellerCreditRequested - 0.005) {
      if (x.creditLimitedBy === 'cap') {
        out.push(rule('credit-cap', 'warn', 'Seller credit is over the ' + pctTxt(x.creditCapRate) + ' limit',
          P.name + ' loans cap what a seller can pay toward your costs at ' + pctTxt(x.creditCapRate) + ' of the price at your down payment' +
          (P === PROGRAMS.conventional ? ' (3% under 10% down, 6% from 10% to under 25%, 9% at 25% or more).' : '.') +
          ' Anything above the cap is treated as a price cut, not a credit.' + (P.capNote ? ' ' + P.capNote : ''),
          'Counted ' + money(x.sellerCreditApplied) + ' instead of ' + money(x.sellerCreditRequested) + '. Ask for a lower price for the rest.', P.capSource));
      } else {
        out.push(rule('credit-costs', 'warn', 'Seller credit is more than your closing costs',
          'A seller credit can only pay closing costs and prepaid items. It can never pay your down payment.',
          'Counted ' + money(x.sellerCreditApplied) + ', your estimated costs. Ask for a lower price instead of the extra credit.', SRC.fannieIpc));
      }
    }
    var lim = P.limit(x.year), yr = x.year || new Date().getFullYear();
    if (lim && x.loan > lim) {
      out.push(rule('loan-limit', 'warn', 'Loan is above the ' + P.name + ' limit',
        'The ' + yr + ' ' + P.name + ' limit for a one-unit home is ' + money(lim) + (P === PROGRAMS.fha ? ' in lower-cost counties (the national floor); many counties allow more.' : ' in most counties. Some high-cost counties allow more.') +
        (P === PROGRAMS.conventional ? ' Above it, the loan is a jumbo loan with different rules and rates.' : ''),
        '', P.limitSrc(x.year)));
    }
    if (x.gross > 0 && x.debtRatio > 0) {
      if (P.maxDti && x.debtRatio > P.maxDti) {
        out.push(rule('dti-max', 'stop', 'Total debt is ' + pctTxt(x.debtRatio) + ' of gross income',
          'Fannie Mae caps total debt at 50% of gross income even with automated approval. Manually underwritten loans cap at 36%, or 45% with strong credit and savings.',
          'Lower the price, pay down debts, or add income.', SRC.fannieDti));
      } else if (x.debtRatio > 0.45) {
        out.push(rule('dti-high', 'warn', 'Total debt is ' + pctTxt(x.debtRatio) + ' of gross income',
          'Above 45%, approval usually depends on strong credit and savings, and some lenders won\'t go this high.', '', SRC.fannieDti));
      } else if (x.debtLimit && x.debtRatio > x.debtLimit) {
        out.push(rule('dti-guide', 'info', 'Above your total-debt comfort limit',
          'Your total debt is ' + pctTxt(x.debtRatio) + ' of gross income, over the ' + pctTxt(x.debtLimit) + ' limit you set. Lenders may still approve it.', '', null));
      }
    }
    if (x.housingLimit && x.housingRatio > x.housingLimit) {
      out.push(rule('housing-guide', 'info', 'Payment is above your housing comfort limit',
        'This payment is ' + pctTxt(x.housingRatio) + ' of gross income, over the ' + pctTxt(x.housingLimit) + ' guideline you set.', '', null));
    }
    if (P === PROGRAMS.conventional && x.price > 0 && x.downRate < 0.2 && x.downRate >= minDown - 1e-9) {
      out.push(rule('pmi', 'info', 'Mortgage insurance applies under 20% down',
        'Estimated at ' + pctTxt(x.miRate || 0) + ' a year for your credit score and down payment. You can ask to cancel it once your balance reaches 80% of the home\'s original value, and it ends automatically at 78%.', '', SRC.cfpbPmi));
    }
    if (P === PROGRAMS.fha) out.push(rule('fha-mip', 'info', 'FHA charges mortgage insurance on every loan',
      'Included here: a 1.75% upfront premium added to the loan, and a yearly premium of ' + pctTxt(x.miRate || 0.0055) + ' paid monthly. With under 10% down it lasts for the life of the loan; with 10% or more, 11 years.', '', SRC.fhaMip));
    if (P === PROGRAMS.va) out.push(rule('va-fee', 'info', 'VA loans have a funding fee instead of mortgage insurance',
      (x.upfrontRate ? 'Included here: a ' + pctTxt(x.upfrontRate) + ' funding fee added to the loan' + (x.upfrontFee ? ' (' + money(x.upfrontFee) + ')' : '') + '. ' : 'No funding fee included (exempt). ') +
      'It\'s lower with 5% or 10% down, higher after your first VA loan, and waived for veterans with a service-connected disability rating.', '', SRC.vaFee));
    if (P === PROGRAMS.va && x.gross > 0 && x.debtRatio > 0.41) out.push(rule('va-dti', 'info', 'Above VA\'s 41% debt guideline',
      'VA lenders look closely at loans above 41% debt-to-income and check that enough money is left each month (residual income).', '', SRC.vaHandbook));
    if (P === PROGRAMS.usda) out.push(rule('usda-fee', 'info', 'USDA charges a guarantee fee instead of mortgage insurance',
      'Included here: a 1% upfront fee added to the loan and a 0.35% yearly fee paid monthly.', '', SRC.usdaFee));
    if (x.floodZone && /^[AV]/i.test(String(x.floodZone)) && !(x.floodYear > 0)) out.push(rule('flood', 'warn', 'Flood insurance will be required',
      'This house is in FEMA flood zone ' + x.floodZone + '. With a mortgage, flood insurance is required in zones starting with A or V, and it isn\'t in the monthly cost yet.', 'Get a flood insurance quote and add it.', SRC.floodRule));
    if (P.note) out.push(rule('program-note', 'info', P.name + ' eligibility', P.note, '', SRC.usda));
    if (x.priceCap && x.price > x.priceCap) out.push(rule('preapproval-price', 'warn', 'Price is above your pre-approval', 'Your letter covers ' + money(x.priceCap) + '. Check with your lender before offering more.', '', null));
    if (x.loanCap && x.loan > x.loanCap) out.push(rule('preapproval-loan', 'warn', 'Loan is above your pre-approval', 'The loan would be ' + money(x.loan - x.loanCap) + ' over your approved amount.', '', null));
    var order = { stop: 0, warn: 1, info: 2 };
    return out.sort(function (a, b) { return order[a.level] - order[b.level]; });
  }

  // ---------- 3. What you can afford ----------
  // For each price: cash after the moving buffer pays closing costs (a share of price) and the rest goes down.
  // The highest price whose full monthly payment fits the target is found by bisection, using the same loan math as each house.
  function affordability(input) {
    var P = program(input.program), year = input.year;
    var o = { rate: num(input.rate), termYears: input.termYears || 30, taxRate: num(input.propertyTaxRate), insuranceMonthly: num(input.insuranceMonthly),
              hoaMonthly: num(input.hoaMonthly), closingRate: num(input.closingCostRate), buffer: num(input.movingBuffer), cash: num(input.cashForPurchase),
              score: num(input.score), vaSubsequent: !!input.vaSubsequent, vaExempt: !!input.vaExempt, pmiOverride: typeof input.pmiRate === 'number' && input.pmiOverride ? input.pmiRate : null };
    var spend = Math.max(0, o.cash - o.buffer);
    function at(price) {
      var L = loanAt(P, price, spend - price * o.closingRate, o);
      L.monthly = price > 0 ? L.pi + price * o.taxRate / 12 + o.insuranceMonthly + o.hoaMonthly + L.mi : 0;
      return L;
    }
    function maxWhere(ok) { // largest price (to the dollar) where ok(price) holds; ok is true at 0 and turns false once
      var lo = 0, hi = 250000; while (ok(hi) && hi < 5e7) { lo = hi; hi *= 2; }
      for (var i = 0; i < 60 && hi - lo > 0.5; i++) { var mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
      return Math.floor(lo);
    }
    var gross = num(input.grossMonthlyIncome);
    var lenderPayment = Math.max(0, Math.min(gross * num(input.housingRatioLimit), gross * num(input.debtRatioLimit) - num(input.monthlyDebts)));
    var budgetPayment = Math.max(0, num(input.takeHomeMonthly) - num(input.monthlySpending) - num(input.monthlyCushion));
    var lenderPrice = lenderPayment > 0 ? maxWhere(function (p) { return at(p).monthly <= lenderPayment; }) : 0;
    var budgetPrice = budgetPayment > 0 ? maxWhere(function (p) { return at(p).monthly <= budgetPayment; }) : 0;
    var minDown = P.minDown({ firstTime: input.firstTime, score: input.score });
    var cashPrice = Math.floor(spend / (minDown + o.closingRate));
    var lim = P.limit(year), limitPrice = lim ? maxWhere(function (p) { return at(p).base <= lim; }) : Infinity;
    var price = Math.min(lenderPrice, budgetPrice, cashPrice, limitPrice);
    var limitedBy = price === cashPrice ? 'cash' : price === budgetPrice ? 'budget' : price === lenderPrice ? 'lender' : 'loan limit';
    var L = at(price);
    var res = { lenderPayment: lenderPayment, budgetPayment: budgetPayment, lenderPrice: lenderPrice, budgetPrice: budgetPrice, cashPrice: cashPrice,
                limitPrice: limitPrice, price: price, limitedBy: limitedBy, minDown: minDown, down: L.down, downRate: L.downRate, loan: L.loan, baseLoan: L.base,
                upfrontFee: L.upfrontFee, mi: L.mi, monthly: L.monthly, housingRatio: gross ? L.monthly / gross : 0, debtRatio: gross ? (L.monthly + num(input.monthlyDebts)) / gross : 0 };
    res.findings = checkRules({ program: input.program, year: year, firstTime: input.firstTime, score: input.score, price: price, loan: L.base,
      downRate: L.downRate, gross: gross, debtRatio: res.debtRatio, housingRatio: res.housingRatio, upfrontRate: L.upfrontRate, miRate: L.miRate,
      housingLimit: num(input.housingRatioLimit), debtLimit: num(input.debtRatioLimit), sellerCreditRequested: 0, sellerCreditApplied: 0 });
    return res;
  }

  // ---------- 4. True cost of one house (tracker loan worksheet) ----------
  function sellerCreditCapRate(downRate, programId) { return program(programId).creditCap(downRate); }
  function houseCost(h, a) {
    var P = program(a.program);
    var price = num(h.price), taxYear = num(h.annualTax), floodYear = num(h.floodYear);
    var insYear = typeof h.insuranceYear === 'number' ? h.insuranceYear : num(a.defaultInsuranceYear);
    var capBase = typeof h.appraisedValue === 'number' && h.appraisedValue > 0 ? Math.min(price, h.appraisedValue) : price;
    var o = { rate: num(a.rate), termYears: num(a.termYears) || 30, score: num(a.score), vaSubsequent: !!a.vaSubsequent, vaExempt: !!a.vaExempt,
              pmiOverride: typeof a.pmiOverride === 'number' ? a.pmiOverride : null };
    var points = num(a.pointsRate), loanTax = num(a.loanTaxRate), dpy = num(a.daysPerYear) || 360;
    var fixedFees = (a.fixedFees || []).reduce(function (s, f) { return s + num(f.amount); }, 0);
    var priceBased = price * (num(a.ownerTitleRate) + num(a.buyerTransferTaxRate));
    // Prepaids: first year of homeowners (and flood) insurance, plus the initial escrow deposit (RESPA caps the cushion at 2 months).
    var hazard = insYear + floodYear;
    var prepaidFixed = hazard / 12 * num(a.insurancePrepaidMonths) + taxYear / 12 * num(a.taxDueMonths) +
      hazard / 12 * num(a.insuranceEscrowMonths) + taxYear / 12 * num(a.taxEscrowMonths) + taxYear / 12 * num(a.aggregateAdjustmentMonths);
    var notLoan = fixedFees + priceBased + prepaidFixed;
    var perLoanDollar = points + loanTax + o.rate * num(a.perDiemDays) / dpy; // points, mortgage recording tax and per-diem interest scale with the loan
    var want = num(h.sellerCredit), cash = num(a.cash);
    // Cash pays the down payment, closing costs and prepaids. A seller credit can only pay costs, never the down payment,
    // and is capped by the program's limit, which depends on the down payment, so settle it in a few passes.
    var credit = want, L = null, capRate = 0, cap = 0, costs = 0, limitedBy = '', up = 0;
    function downFor(c, upRate) {
      if (a.cashCovers === 'down payment only') return cash;
      var k = perLoanDollar * (1 + upRate);
      return (cash + c - notLoan - k * price) / (1 - k);
    }
    for (var i = 0; i < 12; i++) {
      L = loanAt(P, price, downFor(credit, up), o);
      if (Math.abs(L.upfrontRate - up) > 1e-9) { up = L.upfrontRate; continue; }
      capRate = P.creditCap(L.downRate); cap = capRate * capBase;
      costs = notLoan + perLoanDollar * L.loan;
      var next = Math.min(want, cap, costs);
      if (Math.abs(next - credit) < 0.005) { credit = next; break; }
      credit = next;
    }
    var rawDown = downFor(credit, up);
    L = loanAt(P, price, rawDown, o);
    if (credit < want - 0.005) limitedBy = Math.abs(credit - cap) < 0.01 ? 'cap' : 'costs';
    var monthly = { principalInterest: L.pi, propertyTax: taxYear / 12, insurance: insYear / 12, flood: floodYear / 12, pmi: L.mi, hoa: num(h.hoaMonthly) };
    monthly.total = monthly.principalInterest + monthly.propertyTax + monthly.insurance + monthly.flood + monthly.pmi + monthly.hoa;
    var perDiem = round2(L.loan * o.rate / dpy) * num(a.perDiemDays);
    var closingCosts = fixedFees + priceBased + L.loan * (points + loanTax), prepaids = prepaidFixed + perDiem;
    var cashToClose = L.down + closingCosts + prepaids - credit;
    var minDown = P.minDown({ firstTime: a.firstTime, score: a.score });
    var needAtMin = minDown * price + notLoan + perLoanDollar * (price * (1 - minDown) * (1 + P.upfront(minDown, o))) - Math.min(want, P.creditCap(minDown) * capBase);
    var gross = num(a.grossMonthlyIncome);
    var res = { down: L.down, downRate: L.downRate, baseLoan: L.base, loan: L.loan, upfrontFee: L.upfrontFee, upfrontRate: L.upfrontRate, miRate: L.miRate,
                monthly: monthly, closingCosts: closingCosts, loanTax: L.loan * loanTax, prepaids: prepaids, perDiem: perDiem,
                sellerCredit: credit, sellerCreditCap: cap, sellerCreditCapRate: capRate, cashToClose: cashToClose,
                cashShort: rawDown < minDown * price - 0.5 && a.cashCovers !== 'down payment only' ? Math.max(0, needAtMin - cash) : 0,
                housingRatio: gross ? monthly.total / gross : 0, debtRatio: gross ? (monthly.total + num(a.monthlyDebts)) / gross : 0 };
    res.findings = checkRules({ program: a.program, year: a.year, firstTime: a.firstTime, score: a.score, price: price, loan: L.base, downRate: L.downRate,
      sellerCreditRequested: want, sellerCreditApplied: credit, creditLimitedBy: limitedBy, creditCapRate: capRate, cashShort: res.cashShort,
      upfrontRate: L.upfrontRate, upfrontFee: L.upfrontFee, miRate: L.miRate, floodYear: floodYear, floodZone: h.floodZone,
      gross: gross, debtRatio: res.debtRatio, housingRatio: res.housingRatio, housingLimit: num(a.housingRatioLimit),
      debtLimit: num(a.debtRatioLimit), loanCap: a.loanCap, priceCap: a.priceCap });
    res.issues = res.findings.filter(function (f) { return f.level !== 'info'; }).map(function (f) { return f.title; });
    res.withinPreapproval = res.issues.length === 0;
    return res;
  }

  var ESTIMATE_NOTICE = 'Estimates only. Your lender sets your actual rate, costs and approval. Get an official Loan Estimate before you decide.';

  var api = { PROGRAMS: PROGRAMS, SOURCES: SRC, LIMITS: LIMITS, limitsFor: limitsFor, pmiRate: pmiRate, loanAt: loanAt, ESTIMATE_NOTICE: ESTIMATE_NOTICE, pmt: pmt, balanceAfter: balanceAfter,
              liquidCash: liquidCash, saleProceeds: saleProceeds, affordability: affordability, houseCost: houseCost,
              checkRules: checkRules, sellerCreditCapRate: sellerCreditCapRate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KeystoneCalc = api;
})(this);
