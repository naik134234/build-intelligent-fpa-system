// Quarterly data & stock price history & index data
// For hand-crafted companies

export interface QuarterData {
  quarter: string; // e.g. "Q1 2024"
  revenue: number;
  grossProfit: number;
  operatingIncome: number;
  netIncome: number;
  eps: number;
}

export interface StockDay {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndexConstituent {
  ticker: string;
  name: string;
  weight: number;
  sector: string;
}

export interface MarketIndex {
  name: string;
  ticker: string;
  country: string;
  value: number;
  change1d: number;
  changeYtd: number;
  pe: number;
  constituents: IndexConstituent[];
  history: { date: string; value: number }[];
}

export const FX_RATES: Record<string, number> = {
  'USD/USD': 1.0, 'INR/USD': 0.012, 'EUR/USD': 1.09, 'GBP/USD': 1.27,
  'JPY/USD': 0.0067, 'CNY/USD': 0.14, 'CAD/USD': 0.74, 'AUD/USD': 0.66,
  'CHF/USD': 1.13, 'KRW/USD': 0.00075, 'BRL/USD': 0.20, 'TWD/USD': 0.031,
  'SEK/USD': 0.096, 'SGD/USD': 0.75, 'ILS/USD': 0.28, 'AED/USD': 0.27,
  'SAR/USD': 0.27, 'IDR/USD': 0.000063,
  'USD/INR': 83.5, 'EUR/INR': 91.0, 'GBP/INR': 106.0,
  'USD/EUR': 0.92, 'INR/EUR': 0.011,
};

export function convertCurrency(amount: number, from: string, to: string): number {
  if (from === to) return amount;
  const key = `${from}/${to}`;
  if (FX_RATES[key]) return amount * FX_RATES[key];
  // Try via USD
  const toUsd = FX_RATES[`${from}/USD`] || 1;
  const fromUsd = FX_RATES[`USD/${to}`] || (1 / (FX_RATES[`${to}/USD`] || 1));
  return amount * toUsd * fromUsd;
}

// Generate realistic stock price history (monthly, 5 years)
export function generateStockHistory(basePrice: number, beta: number, ticker: string): StockDay[] {
  const history: StockDay[] = [];
  let price = basePrice * 0.55; // start ~55% of current
  const seed = ticker.split('').reduce((s, c) => s + c.charCodeAt(0), 0);
  let rngState = seed;
  const rng = () => { rngState = (rngState * 1103515245 + 12345) & 0x7fffffff; return rngState / 0x7fffffff; };

  for (let y = 2020; y <= 2024; y++) {
    for (let m = 1; m <= 12; m++) {
      const drift = 0.008 + (beta - 1) * 0.003;
      const vol = 0.04 * beta;
      const r = drift + vol * (rng() - 0.5) * 2;
      price = Math.max(price * 0.3, price * (1 + r));
      const dayVol = vol * 0.5;
      const open = price * (1 + (rng() - 0.5) * dayVol);
      const high = Math.max(price, open) * (1 + rng() * dayVol);
      const low = Math.min(price, open) * (1 - rng() * dayVol);
      const volume = Math.round((5000000 + rng() * 50000000) * beta);
      history.push({
        date: `${y}-${String(m).padStart(2, '0')}-15`,
        open: +open.toFixed(2),
        high: +high.toFixed(2),
        low: +low.toFixed(2),
        close: +price.toFixed(2),
        volume
      });
    }
  }
  return history;
}

// Generate quarterly data from annual
export function generateQuarters(annualRev: number, annualGP: number, annualOI: number, annualNI: number, annualEPS: number, year: number): QuarterData[] {
  // Seasonal weights (Q4 typically strongest)
  const weights = [0.22, 0.24, 0.25, 0.29];
  return weights.map((w, i) => ({
    quarter: `Q${i + 1} ${year}`,
    revenue: Math.round(annualRev * w),
    grossProfit: Math.round(annualGP * w),
    operatingIncome: Math.round(annualOI * w),
    netIncome: Math.round(annualNI * w),
    eps: +(annualEPS * w).toFixed(2),
  }));
}

// NIFTY 50 Index
export const NIFTY50: MarketIndex = {
  name: 'NIFTY 50',
  ticker: 'NIFTY50',
  country: 'India',
  value: 24850,
  change1d: 0.42,
  changeYtd: 12.8,
  pe: 22.4,
  constituents: [
    { ticker: 'RELIANCE', name: 'Reliance Industries', weight: 10.2, sector: 'Energy' },
    { ticker: 'TCS', name: 'Tata Consultancy Services', weight: 4.1, sector: 'Technology' },
    { ticker: 'HDFCBANK', name: 'HDFC Bank', weight: 8.8, sector: 'Financial Services' },
    { ticker: 'ICICIBANK', name: 'ICICI Bank', weight: 6.5, sector: 'Financial Services' },
    { ticker: 'INFY', name: 'Infosys', weight: 5.2, sector: 'Technology' },
    { ticker: 'BHARTIARTL', name: 'Bharti Airtel', weight: 3.8, sector: 'Communication Services' },
    { ticker: 'ITC', name: 'ITC Limited', weight: 3.5, sector: 'Consumer Staples' },
    { ticker: 'SBIN', name: 'State Bank of India', weight: 3.2, sector: 'Financial Services' },
    { ticker: 'KOTAKBANK', name: 'Kotak Mahindra Bank', weight: 2.8, sector: 'Financial Services' },
    { ticker: 'LT', name: 'Larsen & Toubro', weight: 2.6, sector: 'Industrials' },
    { ticker: 'HCLTECH', name: 'HCL Technologies', weight: 2.4, sector: 'Technology' },
    { ticker: 'BAJFINANCE', name: 'Bajaj Finance', weight: 2.2, sector: 'Financial Services' },
    { ticker: 'MARUTI', name: 'Maruti Suzuki', weight: 1.9, sector: 'Consumer Discretionary' },
    { ticker: 'TITAN', name: 'Titan Company', weight: 1.8, sector: 'Consumer Discretionary' },
    { ticker: 'SUNPHARMA', name: 'Sun Pharmaceutical', weight: 1.7, sector: 'Healthcare' },
    { ticker: 'ASIANPAINT', name: 'Asian Paints', weight: 1.5, sector: 'Materials' },
    { ticker: 'WIPRO', name: 'Wipro', weight: 1.4, sector: 'Technology' },
    { ticker: 'ADANIENT', name: 'Adani Enterprises', weight: 1.3, sector: 'Industrials' },
    { ticker: 'HINDUNILVR', name: 'Hindustan Unilever', weight: 2.8, sector: 'Consumer Staples' },
    { ticker: 'TATAMOTORS', name: 'Tata Motors', weight: 1.8, sector: 'Consumer Discretionary' },
    { ticker: 'MM', name: 'Mahindra & Mahindra', weight: 2.1, sector: 'Consumer Discretionary' },
    { ticker: 'NESTLEIND', name: 'Nestle India', weight: 1.1, sector: 'Consumer Staples' },
    { ticker: 'ULTRACEMCO', name: 'UltraTech Cement', weight: 1.2, sector: 'Materials' },
    { ticker: 'TECHM', name: 'Tech Mahindra', weight: 0.9, sector: 'Technology' },
    { ticker: 'DRREDDY', name: "Dr. Reddy's", weight: 0.9, sector: 'Healthcare' },
    { ticker: 'CIPLA', name: 'Cipla', weight: 0.8, sector: 'Healthcare' },
    { ticker: 'BAJAJ_AUTO', name: 'Bajaj Auto', weight: 1.1, sector: 'Consumer Discretionary' },
    { ticker: 'POWERGRID', name: 'Power Grid Corp', weight: 1.5, sector: 'Utilities' },
    { ticker: 'JSWSTEEL', name: 'JSW Steel', weight: 0.9, sector: 'Materials' },
    { ticker: 'SBILIFE', name: 'SBI Life Insurance', weight: 0.7, sector: 'Financial Services' },
  ],
  history: Array.from({ length: 60 }, (_, i) => ({
    date: `${2020 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}-01`,
    value: Math.round(11000 + (i / 60) * 13850 + Math.sin(i * 0.5) * 800 + Math.random() * 400)
  }))
};

// S&P 500
export const SP500: MarketIndex = {
  name: 'S&P 500',
  ticker: 'SPX',
  country: 'United States',
  value: 5930,
  change1d: 0.28,
  changeYtd: 15.6,
  pe: 24.8,
  constituents: [
    { ticker: 'AAPL', name: 'Apple Inc.', weight: 7.1, sector: 'Technology' },
    { ticker: 'MSFT', name: 'Microsoft Corporation', weight: 6.8, sector: 'Technology' },
    { ticker: 'NVDA', name: 'NVIDIA Corporation', weight: 6.2, sector: 'Technology' },
    { ticker: 'AMZN', name: 'Amazon.com Inc.', weight: 3.8, sector: 'Technology' },
    { ticker: 'GOOGL', name: 'Alphabet Inc.', weight: 4.2, sector: 'Technology' },
  ],
  history: Array.from({ length: 60 }, (_, i) => ({
    date: `${2020 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}-01`,
    value: Math.round(3200 + (i / 60) * 2730 + Math.sin(i * 0.4) * 200 + Math.random() * 100)
  }))
};

export const SENSEX: MarketIndex = {
  name: 'BSE SENSEX',
  ticker: 'SENSEX',
  country: 'India',
  value: 81800,
  change1d: 0.35,
  changeYtd: 11.2,
  pe: 23.1,
  constituents: NIFTY50.constituents.slice(0, 20).map(c => ({ ...c, weight: c.weight * 1.5 })),
  history: Array.from({ length: 60 }, (_, i) => ({
    date: `${2020 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}-01`,
    value: Math.round(36000 + (i / 60) * 45800 + Math.sin(i * 0.5) * 2500 + Math.random() * 1000)
  }))
};

export const ALL_INDICES = [NIFTY50, SENSEX, SP500];
