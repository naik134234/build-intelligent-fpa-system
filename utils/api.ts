// ═══════════════════════════════════════════════════════════════
// MERIDIAN FP&A™ — Multi-Source API Integration
// Yahoo Finance + Alpha Vantage + Screener.in
// ═══════════════════════════════════════════════════════════════

const ALPHA_VANTAGE_KEY = 'LBE8AQPKX0SYIXWN';

// Rate limiting: Alpha Vantage = 5 calls/min, Yahoo = 5/sec
let lastAlphaCall = 0;
let lastYahooCall = 0;

async function rateLimitAlpha() {
  const now = Date.now();
  const diff = now - lastAlphaCall;
  if (diff < 12500) await new Promise(r => setTimeout(r, 12500 - diff)); // 5/min
  lastAlphaCall = Date.now();
}

async function rateLimitYahoo() {
  const now = Date.now();
  const diff = now - lastYahooCall;
  if (diff < 250) await new Promise(r => setTimeout(r, 250 - diff)); // 4/sec
  lastYahooCall = Date.now();
}

export interface APIQuote {
  ticker: string;
  name: string;
  price: number;
  change: number;
  changePct: number;
  marketCap: number;
  pe: number;
  volume: number;
  high52w: number;
  low52w: number;
  currency: string;
  exchange: string;
}

export interface APIFinancials {
  ticker: string;
  source: 'alphavantage' | 'yahoo' | 'screener' | 'local';
  incomeStatement: Record<string, number>[];
  balanceSheet: Record<string, number>[];
  cashFlow: Record<string, number>[];
  overview: Record<string, string | number>;
}

export type APIStatus = 'idle' | 'loading' | 'live' | 'error' | 'ratelimited';

// ═══ ALPHA VANTAGE API ═══
export async function fetchAlphaVantageOverview(ticker: string): Promise<Record<string, string | number> | null> {
  try {
    await rateLimitAlpha();
    const url = `https://www.alphavantage.co/query?function=OVERVIEW&symbol=${ticker}&apikey=${ALPHA_VANTAGE_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data['Note'] || data['Information']) return null; // rate limited
    if (!data['Symbol']) return null;
    return data;
  } catch { return null; }
}

export async function fetchAlphaVantageIS(ticker: string): Promise<Record<string, unknown>[] | null> {
  try {
    await rateLimitAlpha();
    const url = `https://www.alphavantage.co/query?function=INCOME_STATEMENT&symbol=${ticker}&apikey=${ALPHA_VANTAGE_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data['Note'] || data['Information']) return null;
    return data.annualReports || null;
  } catch { return null; }
}

export async function fetchAlphaVantageBS(ticker: string): Promise<Record<string, unknown>[] | null> {
  try {
    await rateLimitAlpha();
    const url = `https://www.alphavantage.co/query?function=BALANCE_SHEET&symbol=${ticker}&apikey=${ALPHA_VANTAGE_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data['Note'] || data['Information']) return null;
    return data.annualReports || null;
  } catch { return null; }
}

export async function fetchAlphaVantageCF(ticker: string): Promise<Record<string, unknown>[] | null> {
  try {
    await rateLimitAlpha();
    const url = `https://www.alphavantage.co/query?function=CASH_FLOW&symbol=${ticker}&apikey=${ALPHA_VANTAGE_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data['Note'] || data['Information']) return null;
    return data.annualReports || null;
  } catch { return null; }
}

export async function fetchAlphaVantageQuote(ticker: string): Promise<APIQuote | null> {
  try {
    await rateLimitAlpha();
    const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${ticker}&apikey=${ALPHA_VANTAGE_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    const q = data['Global Quote'];
    if (!q || !q['05. price']) return null;
    return {
      ticker,
      name: ticker,
      price: parseFloat(q['05. price']),
      change: parseFloat(q['09. change']),
      changePct: parseFloat(q['10. change percent']?.replace('%', '') || '0'),
      marketCap: 0,
      pe: 0,
      volume: parseInt(q['06. volume'] || '0'),
      high52w: 0,
      low52w: 0,
      currency: 'USD',
      exchange: '',
    };
  } catch { return null; }
}

export async function fetchAlphaVantageTimeSeries(ticker: string): Promise<{ date: string; open: number; high: number; low: number; close: number; volume: number }[] | null> {
  try {
    await rateLimitAlpha();
    const url = `https://www.alphavantage.co/query?function=TIME_SERIES_MONTHLY&symbol=${ticker}&apikey=${ALPHA_VANTAGE_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    const ts = data['Monthly Time Series'];
    if (!ts) return null;
    return Object.entries(ts).slice(0, 60).map(([date, vals]) => {
      const v = vals as Record<string, string>;
      return {
        date,
        open: parseFloat(v['1. open']),
        high: parseFloat(v['2. high']),
        low: parseFloat(v['3. low']),
        close: parseFloat(v['4. close']),
        volume: parseInt(v['5. volume']),
      };
    }).reverse();
  } catch { return null; }
}

// ═══ YAHOO FINANCE API (via public endpoints) ═══
// Uses the Yahoo Finance v8 API which is publicly accessible
export async function fetchYahooQuote(ticker: string): Promise<APIQuote | null> {
  try {
    await rateLimitYahoo();
    // Yahoo Finance API through CORS proxy or direct (may need proxy in production)
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=1d`;
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) return null;
    const data = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    if (!meta) return null;
    return {
      ticker,
      name: ticker,
      price: meta.regularMarketPrice || 0,
      change: (meta.regularMarketPrice || 0) - (meta.previousClose || 0),
      changePct: meta.previousClose ? ((meta.regularMarketPrice - meta.previousClose) / meta.previousClose) * 100 : 0,
      marketCap: 0,
      pe: 0,
      volume: meta.regularMarketVolume || 0,
      high52w: meta.fiftyTwoWeekHigh || 0,
      low52w: meta.fiftyTwoWeekLow || 0,
      currency: meta.currency || 'USD',
      exchange: meta.exchangeName || '',
    };
  } catch { return null; }
}

export async function fetchYahooHistory(ticker: string, range = '5y'): Promise<{ date: string; close: number; high: number; low: number; volume: number }[] | null> {
  try {
    await rateLimitYahoo();
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1mo&range=${range}`;
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) return null;
    const data = await res.json();
    const result = data?.chart?.result?.[0];
    if (!result) return null;
    const timestamps = result.timestamp || [];
    const quotes = result.indicators?.quote?.[0];
    if (!quotes) return null;
    return timestamps.map((ts: number, i: number) => ({
      date: new Date(ts * 1000).toISOString().split('T')[0],
      close: quotes.close?.[i] || 0,
      high: quotes.high?.[i] || 0,
      low: quotes.low?.[i] || 0,
      volume: quotes.volume?.[i] || 0,
    })).filter((d: { close: number }) => d.close > 0);
  } catch { return null; }
}

// Yahoo Finance ticker mapping for Indian stocks
export function getYahooTicker(ticker: string, exchange: string): string {
  if (exchange === 'NSE') return `${ticker}.NS`;
  if (exchange === 'BSE') return `${ticker}.BO`;
  if (exchange === 'LSE') return `${ticker}.L`;
  if (exchange === 'TSE') return `${ticker}.T`;
  if (exchange === 'FRA') return `${ticker}.F`;
  if (exchange === 'ASX') return `${ticker}.AX`;
  if (exchange === 'TSX') return `${ticker}.TO`;
  return ticker;
}

// ═══ SCREENER.IN API (for Indian stocks) ═══
// Screener.in has a public API for Indian companies
export async function fetchScreenerData(ticker: string): Promise<Record<string, unknown> | null> {
  try {
    // Screener.in API endpoint
    const url = `https://www.screener.in/api/company/${ticker}/`;
    const res = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0',
      }
    });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

export async function fetchScreenerPeers(ticker: string): Promise<Record<string, unknown>[] | null> {
  try {
    const url = `https://www.screener.in/api/company/${ticker}/peers/`;
    const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

// ═══ MULTI-SOURCE ORCHESTRATOR ═══
// Tries Yahoo first, then Alpha Vantage, then Screener (for Indian), then local
export interface LiveDataResult {
  quote: APIQuote | null;
  history: { date: string; close: number; high: number; low: number; volume: number }[] | null;
  source: string;
  status: APIStatus;
  timestamp: number;
}

const liveDataCache = new Map<string, LiveDataResult>();

export async function fetchLiveData(ticker: string, exchange: string): Promise<LiveDataResult> {
  // Check cache (5 min TTL)
  const cached = liveDataCache.get(ticker);
  if (cached && Date.now() - cached.timestamp < 300000) return cached;

  const result: LiveDataResult = { quote: null, history: null, source: 'local', status: 'loading', timestamp: Date.now() };

  // 1. Try Yahoo Finance first (most reliable, free, no key needed)
  const yahooTicker = getYahooTicker(ticker, exchange);
  const yahooQuote = await fetchYahooQuote(yahooTicker);
  if (yahooQuote) {
    result.quote = yahooQuote;
    result.source = 'Yahoo Finance';
    result.status = 'live';
    // Also get history
    const hist = await fetchYahooHistory(yahooTicker);
    if (hist) result.history = hist;
  }

  // 2. If Yahoo failed, try Alpha Vantage
  if (!result.quote) {
    const avQuote = await fetchAlphaVantageQuote(ticker);
    if (avQuote) {
      result.quote = avQuote;
      result.source = 'Alpha Vantage';
      result.status = 'live';
      const hist = await fetchAlphaVantageTimeSeries(ticker);
      if (hist) result.history = hist;
    }
  }

  // 3. For Indian stocks, also try Screener.in
  if (!result.quote && (exchange === 'NSE' || exchange === 'BSE')) {
    const screenerData = await fetchScreenerData(ticker);
    if (screenerData) {
      result.source = 'Screener.in';
      result.status = 'live';
    }
  }

  // 4. Fallback to local
  if (!result.quote) {
    result.status = result.status === 'loading' ? 'error' : result.status;
  }

  liveDataCache.set(ticker, result);
  return result;
}

// ═══ FOREX RATES FROM ALPHA VANTAGE ═══
export async function fetchLiveFXRate(from: string, to: string): Promise<number | null> {
  try {
    await rateLimitAlpha();
    const url = `https://www.alphavantage.co/query?function=CURRENCY_EXCHANGE_RATE&from_currency=${from}&to_currency=${to}&apikey=${ALPHA_VANTAGE_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    const rate = data?.['Realtime Currency Exchange Rate']?.['5. Exchange Rate'];
    return rate ? parseFloat(rate) : null;
  } catch { return null; }
}

// ═══ BATCH FETCH FOR SCREENER ═══
export async function fetchMultipleQuotes(tickers: string[], exchange: string): Promise<Map<string, APIQuote>> {
  const results = new Map<string, APIQuote>();
  // Fetch up to 5 in parallel (respecting rate limits)
  const batches: string[][] = [];
  for (let i = 0; i < tickers.length; i += 3) {
    batches.push(tickers.slice(i, i + 3));
  }
  for (const batch of batches.slice(0, 2)) { // max 2 batches = 6 stocks
    const promises = batch.map(async (ticker) => {
      const yahooTicker = getYahooTicker(ticker, exchange);
      const quote = await fetchYahooQuote(yahooTicker);
      if (quote) results.set(ticker, quote);
    });
    await Promise.all(promises);
  }
  return results;
}

// ═══ STATUS DISPLAY ═══
export function getSourceBadge(source: string): { label: string; color: string } {
  switch (source) {
    case 'Yahoo Finance': return { label: 'YAHOO', color: '#7b1fa2' };
    case 'Alpha Vantage': return { label: 'AV', color: '#1565c0' };
    case 'Screener.in': return { label: 'SCR', color: '#e65100' };
    default: return { label: 'LOCAL', color: '#455a64' };
  }
}
