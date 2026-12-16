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
    lenderGuide: { label: 'Common lender guideline, not a single published rule. Confirm with your lender.', url: null }
  };

  // ---------- Loan programs (1-unit primary residence) ----------
  // creditCap(downRate) returns the most an interested party (usually the seller) may contribute,
  // as a share of the price (FHA: of the lower of price and appraised value).
  var PROGRAMS = {
    conventional: {
      name: 'Conventional', loanLimit: 832750, loanLimitSource: SRC.fhfaLimit, minScore: 620,
      minDown: function (o) { return o.firstTime ? 0.03 : 0.05; },
      creditCap: function (d) { return d < 0.10 ? 0.03 : d < 0.25 ? 0.06 : 0.09; },
      capSource: SRC.fannieIpc,
      miAlways: false, maxDti: 0.50
    },
    fha: {
      name: 'FHA', loanLimit: 541287, loanLimitSource: SRC.fhaLimit, minScore: 500,
      minDown: function (o) { return o.score && o.score < 580 ? 0.10 : 0.035; },
      creditCap: function () { return 0.06; }, capSource: SRC.hudHandbook,
      miAlways: true, maxDti: null
    },
    va: {
      name: 'VA', loanLimit: null, minScore: null,
      minDown: function () { return 0; },
      creditCap: function () { return 0.04; }, capSource: SRC.vaHandbook,
      miAlways: false, noMi: true, maxDti: null,
      capNote: 'VA counts only "seller concessions" toward its 4% cap. Normal closing costs a seller pays usually sit outside it, so your lender may allow more than this calculator shows.'
    },
    usda: {
      name: 'USDA', loanLimit: null, minScore: null,
      minDown: function () { return 0; },
      creditCap: function () { return 0.06; }, capSource: SRC.usda,
      miAlways: true, maxDti: null,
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
        why + ' You have ' + pctTxt(x.downRate) + ' down.', 'Add cash, choose a lower price, or ask your lender about assistance programs.',
        P === PROGRAMS.conventional ? SRC.fannie97 : SRC.hudHandbook));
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
    if (P.loanLimit && x.loan > P.loanLimit) {
      out.push(rule('loan-limit', 'warn', 'Loan is above the ' + P.name + ' limit',
        'The 2026 ' + P.name + ' limit for a one-unit home is ' + money(P.loanLimit) + ' in most counties. Some high-cost counties allow more.' +
        (P === PROGRAMS.conventional ? ' Above it, the loan is a jumbo loan with different rules and rates.' : ''),
        '', P.loanLimitSource));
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
        'You can ask to cancel it once your balance reaches 80% of the home\'s original value, and it ends automatically at 78%.', '', SRC.cfpbPmi));
    }
    if (P === PROGRAMS.fha) out.push(rule('fha-mip', 'info', 'FHA charges mortgage insurance on every loan',
      'FHA adds an upfront premium and a yearly premium. Enter your lender\'s quoted rate in the mortgage insurance field.', '', SRC.hudHandbook));
    if (P === PROGRAMS.va) out.push(rule('va-fee', 'info', 'VA loans have a funding fee instead of mortgage insurance',
      'The fee depends on your down payment and service history, and some veterans are exempt. Your lender will quote it.', '', SRC.vaHandbook));
    if (P.note) out.push(rule('program-note', 'info', P.name + ' eligibility', P.note, '', SRC.usda));
    if (x.priceCap && x.price > x.priceCap) out.push(rule('preapproval-price', 'warn', 'Price is above your pre-approval', 'Your letter covers ' + money(x.priceCap) + '. Check with your lender before offering more.', '', null));
    if (x.loanCap && x.loan > x.loanCap) out.push(rule('preapproval-loan', 'warn', 'Loan is above your pre-approval', 'The loan would be ' + money(x.loan - x.loanCap) + ' over your approved amount.', '', null));
    var order = { stop: 0, warn: 1, info: 2 };
    return out.sort(function (a, b) { return order[a.level] - order[b.level]; });
  }

  // ---------- 3. What you can afford ----------
  function miApplies(P, downRate) { return P.noMi ? false : P.miAlways ? true : downRate < 0.2; }
  function priceForPayment(target, o, withMi) {
    var f = pmt(o.rate / 12, o.termYears * 12, 1) + (withMi ? o.miRate / 12 : 0);
    return Math.max(0, (target - o.insuranceMonthly - o.hoaMonthly + f * (o.cash - o.buffer)) /
                       (f * (1 + o.closingRate) + o.taxRate / 12));
  }
  function solvePrice(target, o, P) {
    if (P.noMi) return priceForPayment(target, o, false);
    if (P.miAlways) return priceForPayment(target, o, true);
    var p = priceForPayment(target, o, false);
    if (p > 0 && (o.cash - o.buffer - p * o.closingRate) / p >= 0.2) return p;
    return priceForPayment(target, o, true);
  }
  function affordability(input) {
    var P = program(input.program);
    var o = { rate: num(input.rate), termYears: input.termYears || 30, taxRate: num(input.propertyTaxRate),
              insuranceMonthly: num(input.insuranceMonthly), hoaMonthly: num(input.hoaMonthly), miRate: num(input.pmiRate),
              closingRate: num(input.closingCostRate), buffer: num(input.movingBuffer), cash: num(input.cashForPurchase) };
    var gross = num(input.grossMonthlyIncome);
    var lenderPayment = Math.max(0, Math.min(gross * num(input.housingRatioLimit), gross * num(input.debtRatioLimit) - num(input.monthlyDebts)));
    var budgetPayment = Math.max(0, num(input.takeHomeMonthly) - num(input.monthlySpending) - num(input.monthlyCushion));
    var lenderPrice = solvePrice(lenderPayment, o, P), budgetPrice = solvePrice(budgetPayment, o, P);
    var minDown = P.minDown({ firstTime: input.firstTime, score: input.score });
    var cashPrice = Math.max(0, (o.cash - o.buffer) / (minDown + o.closingRate));
    var candidates = [lenderPrice, budgetPrice, cashPrice];
    if (P.loanLimit) candidates.push(P.loanLimit / (1 - minDown)); // rough ceiling; the loan-limit rule explains it
    var price = Math.min.apply(null, candidates);
    var limitedBy = price === cashPrice ? 'cash' : price === budgetPrice ? 'budget' : price === lenderPrice ? 'lender' : 'loan limit';
    var down = Math.max(0, o.cash - o.buffer - price * o.closingRate), downRate = price > 0 ? down / price : 0, loan = price - down;
    var monthly = price > 0 ? pmt(o.rate / 12, o.termYears * 12, loan) + price * o.taxRate / 12 + o.insuranceMonthly + o.hoaMonthly +
      (miApplies(P, downRate) ? loan * o.miRate / 12 : 0) : 0;
    var res = { lenderPayment: lenderPayment, budgetPayment: budgetPayment, lenderPrice: lenderPrice, budgetPrice: budgetPrice,
                cashPrice: cashPrice, price: price, limitedBy: limitedBy, minDown: minDown, down: down, downRate: downRate, loan: loan,
                monthly: monthly, housingRatio: gross ? monthly / gross : 0, debtRatio: gross ? (monthly + num(input.monthlyDebts)) / gross : 0 };
    res.findings = checkRules({ program: input.program, firstTime: input.firstTime, score: input.score, price: price, loan: loan,
      downRate: downRate, gross: gross, debtRatio: res.debtRatio, housingRatio: res.housingRatio,
      housingLimit: num(input.housingRatioLimit), debtLimit: num(input.debtRatioLimit), sellerCreditRequested: 0, sellerCreditApplied: 0 });
    return res;
  }

  // ---------- 4. True cost of one house (tracker loan worksheet) ----------
  function sellerCreditCapRate(downRate, programId) { return program(programId).creditCap(downRate); }
  function pmiRateFor(downRate, table) {
    var rate = 0;
    (table || []).forEach(function (row) { if (downRate >= row.minDown - 1e-12) rate = row.rate; });
    return rate;
  }
  function houseCost(h, a) {
    var P = program(a.program);
    var price = num(h.price), taxYear = num(h.annualTax);
    var insYear = typeof h.insuranceYear === 'number' ? h.insuranceYear : num(a.defaultInsuranceYear);
    var capBase = typeof h.appraisedValue === 'number' && h.appraisedValue > 0 ? Math.min(price, h.appraisedValue) : price;
    var rate = num(a.rate), points = num(a.pointsRate);
    var fixedFees = (a.fixedFees || []).reduce(function (s, f) { return s + num(f.amount); }, 0);
    var priceBased = price * (num(a.ownerTitleRate) + num(a.buyerTransferTaxRate));
    var prepaidFixed = insYear / 12 * num(a.insurancePrepaidMonths) + taxYear / 12 * num(a.taxDueMonths) +
      insYear / 12 * num(a.insuranceEscrowMonths) + taxYear / 12 * num(a.taxEscrowMonths) + taxYear / 12 * num(a.aggregateAdjustmentMonths);
    var notLoan = fixedFees + priceBased + prepaidFixed;
    var perDollar = points + rate * num(a.perDiemDays) / num(a.daysPerYear || 360);
    var want = num(h.sellerCredit);
    function solve(c) {
      return a.cashCovers === 'down payment only' ? num(a.cash) : (num(a.cash) + c - notLoan - perDollar * price) / (1 - perDollar);
    }
    // A seller credit can only pay closing costs and prepaids, and is capped by the program's limit,
    // which depends on the down payment (which depends on the credit), so settle it in a few passes.
    var credit = want, down = 0, downRate = 0, capRate = 0, cap = 0, costs = 0, limitedBy = '';
    for (var i = 0; i < 8; i++) {
      down = solve(credit); downRate = price ? down / price : 0;
      capRate = P.creditCap(downRate); cap = capRate * capBase;
      costs = notLoan + perDollar * (price - down);
      var next = Math.min(want, cap, costs);
      if (Math.abs(next - credit) < 0.005) { credit = next; break; }
      credit = next;
    }
    down = solve(credit); downRate = price ? down / price : 0;
    if (credit < want - 0.005) limitedBy = Math.abs(credit - cap) < 0.01 ? 'cap' : 'costs';

    var loan = price - down;
    var miRate = P.noMi ? 0 : P.miAlways ? num((a.pmiTable || [])[0] && a.pmiTable[0].rate) : pmiRateFor(downRate, a.pmiTable);
    var monthly = { principalInterest: pmt(rate / 12, num(a.termYears || 30) * 12, loan), propertyTax: taxYear / 12,
                    insurance: insYear / 12, pmi: round2(loan * miRate / 12), hoa: num(h.hoaMonthly) };
    monthly.total = monthly.principalInterest + monthly.propertyTax + monthly.insurance + monthly.pmi + monthly.hoa;
    var perDiem = round2(loan * rate / num(a.daysPerYear || 360)) * num(a.perDiemDays);
    var closingCosts = fixedFees + priceBased + loan * points, prepaids = prepaidFixed + perDiem;
    var gross = num(a.grossMonthlyIncome);
    var res = { down: down, downRate: downRate, loan: loan, monthly: monthly, closingCosts: closingCosts, prepaids: prepaids,
                sellerCredit: credit, sellerCreditCap: cap, sellerCreditCapRate: capRate, cashToClose: down + closingCosts + prepaids - credit,
                housingRatio: gross ? monthly.total / gross : 0, debtRatio: gross ? (monthly.total + num(a.monthlyDebts)) / gross : 0 };
    res.findings = checkRules({ program: a.program, firstTime: a.firstTime, score: a.score, price: price, loan: loan, downRate: downRate,
      sellerCreditRequested: want, sellerCreditApplied: credit, creditLimitedBy: limitedBy, creditCapRate: capRate,
      gross: gross, debtRatio: res.debtRatio, housingRatio: res.housingRatio, housingLimit: num(a.housingRatioLimit),
      debtLimit: num(a.debtRatioLimit), loanCap: a.loanCap, priceCap: a.priceCap });
    res.issues = res.findings.filter(function (f) { return f.level !== 'info'; }).map(function (f) { return f.title; });
    res.withinPreapproval = res.issues.length === 0;
    return res;
  }

  var ESTIMATE_NOTICE = 'Estimates only. Your lender sets your actual rate, costs and approval. Get an official Loan Estimate before you decide.';

  var api = { PROGRAMS: PROGRAMS, SOURCES: SRC, ESTIMATE_NOTICE: ESTIMATE_NOTICE, pmt: pmt, balanceAfter: balanceAfter,
              liquidCash: liquidCash, saleProceeds: saleProceeds, affordability: affordability, houseCost: houseCost,
              checkRules: checkRules, sellerCreditCapRate: sellerCreditCapRate, pmiRateFor: pmiRateFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KeystoneCalc = api;
})(this);
