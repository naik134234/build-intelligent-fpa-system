import type { FinancialYear } from '@/data/companies';

export function fmtB(n: number): string {
  if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'T';
  if (Math.abs(n) >= 1e5) return '$' + (n / 1e3).toFixed(0) + 'B';
  if (Math.abs(n) >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'B';
  if (Math.abs(n) >= 1) return '$' + n.toFixed(0) + 'M';
  return '$' + (n * 1000).toFixed(0) + 'K';
}

export function fmtCurr(n: number, currency: string): string {
  const sym = currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : currency === 'JPY' ? '¥' : '$';
  if (Math.abs(n) >= 1e6) return sym + (n / 1e6).toFixed(1) + 'T';
  if (Math.abs(n) >= 1e5) return sym + (n / 1e3).toFixed(0) + 'B';
  if (Math.abs(n) >= 1e3) return sym + (n / 1e3).toFixed(1) + 'B';
  if (Math.abs(n) >= 1) return sym + n.toFixed(0) + 'M';
  return sym + (n * 1000).toFixed(0) + 'K';
}

export function fmtNum(n: number): string {
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1) + 'T';
  if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1) + 'B';
  return n.toFixed(0) + 'M';
}

export function fmtPct(n: number): string {
  return (n * 100).toFixed(1) + '%';
}

export function calcGrowth(curr: number, prev: number): number {
  if (prev === 0) return 0;
  return (curr - prev) / Math.abs(prev);
}

export function calcCAGR(start: number, end: number, years: number): number {
  if (start <= 0 || years === 0) return 0;
  return Math.pow(end / start, 1 / years) - 1;
}

export interface RatioSet {
  grossMargin: number;
  operatingMargin: number;
  ebitdaMargin: number;
  netMargin: number;
  roe: number;
  roa: number;
  roic: number;
  currentRatio: number;
  quickRatio: number;
  cashRatio: number;
  debtToEquity: number;
  debtToAssets: number;
  interestCoverage: number;
  equityMultiplier: number;
  assetTurnover: number;
  dso: number;
  dio: number;
  dpo: number;
  ccc: number;
  peRatio: number;
  pbRatio: number;
  evToEbitda: number;
  fcfYield: number;
}

export function computeRatios(d: FinancialYear): RatioSet {
  const ebitda = d.operatingIncome + d.da;
  const ev = d.marketCap + d.longTermDebt + d.shortTermDebt - d.cash;
  const dso = d.accountsReceivable / d.revenue * 365;
  const dio = d.inventory > 0 && d.cogs > 0 ? d.inventory / d.cogs * 365 : 0;
  const dpo = d.cogs > 0 ? d.accountsPayable / d.cogs * 365 : 0;
  const safeDiv = (a: number, b: number) => b === 0 ? 0 : a / b;

  return {
    grossMargin: safeDiv(d.grossProfit, d.revenue),
    operatingMargin: safeDiv(d.operatingIncome, d.revenue),
    ebitdaMargin: safeDiv(ebitda, d.revenue),
    netMargin: safeDiv(d.netIncome, d.revenue),
    roe: safeDiv(d.netIncome, d.totalEquity),
    roa: safeDiv(d.netIncome, d.totalAssets),
    roic: safeDiv(d.operatingIncome * 0.79, d.totalEquity + d.longTermDebt),
    currentRatio: safeDiv(d.totalCurrentAssets, d.totalCurrentLiabilities),
    quickRatio: safeDiv(d.totalCurrentAssets - d.inventory, d.totalCurrentLiabilities),
    cashRatio: safeDiv(d.cash, d.totalCurrentLiabilities),
    debtToEquity: safeDiv(d.totalLiabilities, d.totalEquity),
    debtToAssets: safeDiv(d.totalLiabilities, d.totalAssets),
    interestCoverage: d.interestExpense > 0 ? safeDiv(d.operatingIncome, d.interestExpense) : 999,
    equityMultiplier: safeDiv(d.totalAssets, d.totalEquity),
    assetTurnover: safeDiv(d.revenue, d.totalAssets),
    dso, dio, dpo,
    ccc: dso + dio - dpo,
    peRatio: d.netIncome > 0 ? safeDiv(d.marketCap, d.netIncome) : 0,
    pbRatio: safeDiv(d.marketCap, d.totalEquity),
    evToEbitda: ebitda > 0 ? safeDiv(ev, ebitda) : 0,
    fcfYield: safeDiv(d.freeCashFlow, d.marketCap),
  };
}

// ═══ PIOTROSKI F-SCORE (9 criteria) ═══
export interface PiotroskiResult {
  score: number;
  maxScore: number;
  criteria: { name: string; passed: boolean; description: string }[];
}

export function computePiotroski(curr: FinancialYear, prev: FinancialYear | null): PiotroskiResult {
  const criteria: { name: string; passed: boolean; description: string }[] = [];
  
  // Profitability (4 signals)
  const roa = curr.netIncome / curr.totalAssets;
  criteria.push({ name: 'ROA > 0', passed: roa > 0, description: `ROA = ${(roa * 100).toFixed(1)}%` });
  criteria.push({ name: 'OCF > 0', passed: curr.operatingCashFlow > 0, description: `OCF = ${fmtNum(curr.operatingCashFlow)}` });
  
  if (prev) {
    const prevROA = prev.netIncome / prev.totalAssets;
    criteria.push({ name: 'ΔROA > 0', passed: roa > prevROA, description: `${(roa * 100).toFixed(1)}% vs ${(prevROA * 100).toFixed(1)}%` });
  } else {
    criteria.push({ name: 'ΔROA > 0', passed: true, description: 'N/A (first year)' });
  }
  
  criteria.push({ name: 'OCF > NI', passed: curr.operatingCashFlow > curr.netIncome, description: `OCF/NI = ${(curr.operatingCashFlow / Math.max(1, curr.netIncome)).toFixed(2)}x` });
  
  // Leverage (3 signals)
  if (prev) {
    const currLTD = curr.longTermDebt / curr.totalAssets;
    const prevLTD = prev.longTermDebt / prev.totalAssets;
    criteria.push({ name: 'ΔLeverage < 0', passed: currLTD <= prevLTD, description: `${(currLTD * 100).toFixed(1)}% vs ${(prevLTD * 100).toFixed(1)}%` });
    
    const currCR = curr.totalCurrentAssets / curr.totalCurrentLiabilities;
    const prevCR = prev.totalCurrentAssets / prev.totalCurrentLiabilities;
    criteria.push({ name: 'ΔCurrent Ratio > 0', passed: currCR >= prevCR, description: `${currCR.toFixed(2)} vs ${prevCR.toFixed(2)}` });
  } else {
    criteria.push({ name: 'ΔLeverage < 0', passed: true, description: 'N/A' });
    criteria.push({ name: 'ΔCurrent Ratio > 0', passed: true, description: 'N/A' });
  }
  
  criteria.push({ name: 'No Dilution', passed: !prev || curr.sharesOutstanding <= prev.sharesOutstanding * 1.02, description: `Shares: ${fmtNum(curr.sharesOutstanding)}` });
  
  // Efficiency (2 signals)
  if (prev) {
    const currGM = curr.grossProfit / curr.revenue;
    const prevGM = prev.grossProfit / prev.revenue;
    criteria.push({ name: 'ΔGross Margin > 0', passed: currGM >= prevGM, description: `${(currGM * 100).toFixed(1)}% vs ${(prevGM * 100).toFixed(1)}%` });
    
    const currAT = curr.revenue / curr.totalAssets;
    const prevAT = prev.revenue / prev.totalAssets;
    criteria.push({ name: 'ΔAsset Turnover > 0', passed: currAT >= prevAT, description: `${currAT.toFixed(2)} vs ${prevAT.toFixed(2)}` });
  } else {
    criteria.push({ name: 'ΔGross Margin > 0', passed: true, description: 'N/A' });
    criteria.push({ name: 'ΔAsset Turnover > 0', passed: true, description: 'N/A' });
  }
  
  return {
    score: criteria.filter(c => c.passed).length,
    maxScore: 9,
    criteria
  };
}

// ═══ DCF VALUATION ═══
export interface DCFResult {
  wacc: number;
  costOfEquity: number;
  costOfDebt: number;
  terminalValue: number;
  enterpriseValue: number;
  equityValue: number;
  impliedPrice: number;
  upside: number;
  fcfProjections: number[];
  pvFactors: number[];
}

export function computeDCF(
  d: FinancialYear,
  riskFreeRate: number = 0.042,
  marketReturn: number = 0.10,
  beta: number = 1.0,
  terminalGrowth: number = 0.025,
  fcfGrowthRate: number = 0.08,
  years: number = 5,
  taxRate: number = 0.21,
  debtCost: number = 0.05,
): DCFResult {
  const costOfEquity = riskFreeRate + beta * (marketReturn - riskFreeRate);
  const costOfDebt = debtCost * (1 - taxRate);
  const totalCapital = d.marketCap + d.longTermDebt;
  const equityWeight = d.marketCap / totalCapital;
  const debtWeight = d.longTermDebt / totalCapital;
  const wacc = equityWeight * costOfEquity + debtWeight * costOfDebt;

  const fcfProjections: number[] = [];
  const pvFactors: number[] = [];
  let baseFCF = d.freeCashFlow;
  let totalPV = 0;

  for (let i = 1; i <= years; i++) {
    const growthAdj = fcfGrowthRate * (1 - (i - 1) * 0.01); // slight decay
    baseFCF = baseFCF * (1 + growthAdj);
    const pv = 1 / Math.pow(1 + wacc, i);
    fcfProjections.push(Math.round(baseFCF));
    pvFactors.push(pv);
    totalPV += baseFCF * pv;
  }

  const terminalFCF = baseFCF * (1 + terminalGrowth);
  const terminalValue = terminalFCF / (wacc - terminalGrowth);
  const pvTerminal = terminalValue / Math.pow(1 + wacc, years);
  
  const enterpriseValue = totalPV + pvTerminal;
  const equityValue = enterpriseValue - d.longTermDebt - d.shortTermDebt + d.cash;
  const impliedPrice = equityValue / d.sharesOutstanding;
  const upside = (impliedPrice - d.stockPrice) / d.stockPrice;

  return {
    wacc, costOfEquity, costOfDebt,
    terminalValue: Math.round(terminalValue),
    enterpriseValue: Math.round(enterpriseValue),
    equityValue: Math.round(equityValue),
    impliedPrice: +impliedPrice.toFixed(2),
    upside,
    fcfProjections,
    pvFactors,
  };
}

// ═══ CORRELATION MATRIX ═══
export function computeCorrelationMatrix(data: FinancialYear[]): { labels: string[]; matrix: number[][] } {
  const metrics = [
    { label: 'Revenue', fn: (d: FinancialYear) => d.revenue },
    { label: 'Net Income', fn: (d: FinancialYear) => d.netIncome },
    { label: 'FCF', fn: (d: FinancialYear) => d.freeCashFlow },
    { label: 'Gross %', fn: (d: FinancialYear) => d.grossProfit / d.revenue },
    { label: 'Op %', fn: (d: FinancialYear) => d.operatingIncome / d.revenue },
    { label: 'ROE', fn: (d: FinancialYear) => d.netIncome / d.totalEquity },
    { label: 'D/E', fn: (d: FinancialYear) => d.totalLiabilities / d.totalEquity },
    { label: 'Price', fn: (d: FinancialYear) => d.stockPrice },
  ];

  const series = metrics.map(m => data.map(d => m.fn(d)));
  const labels = metrics.map(m => m.label);

  const mean = (arr: number[]) => arr.reduce((s, v) => s + v, 0) / arr.length;
  const corr = (a: number[], b: number[]) => {
    const ma = mean(a), mb = mean(b);
    let num = 0, da = 0, db = 0;
    for (let i = 0; i < a.length; i++) {
      const x = a[i] - ma, y = b[i] - mb;
      num += x * y; da += x * x; db += y * y;
    }
    return da === 0 || db === 0 ? 0 : num / Math.sqrt(da * db);
  };

  const matrix = series.map(a => series.map(b => +corr(a, b).toFixed(3)));
  return { labels, matrix };
}
