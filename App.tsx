import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  Search, ChevronDown, ChevronRight, ArrowUpRight, ArrowDownRight, Minus, X,
  TrendingUp, TrendingDown, Zap, Database, BarChart2, Layers, Activity, Target, Globe,
  FileSpreadsheet, Filter, Users, Building2, IndianRupee, DollarSign, Shield, Flame,
  PieChart as PieIcon, AlertTriangle, CheckCircle2, Clock, Star, Bookmark,
  Printer, Moon, Sun, Hash, ChevronsUpDown, Landmark, Calculator,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, ComposedChart, Cell, RadarChart, PolarGrid, PolarAngleAxis,
  Radar, ReferenceLine, PieChart, Pie, ScatterChart, Scatter, ZAxis,
} from 'recharts';
import { getCompanyData, searchCompanies, getCompanyCount, getAllSectors, getAllCountries, getCompaniesByFilter, COMPANY_LIST } from '@/data/companies';
import type { FinancialYear } from '@/data/companies';
import { computeRatios, calcGrowth, calcCAGR, fmtB, fmtPct, fmtNum, fmtCurr, computePiotroski, computeDCF, computeCorrelationMatrix } from '@/utils/calculations';
import { exportToExcel } from '@/utils/exportEngine';
import { ALL_INDICES, generateStockHistory, generateQuarters, convertCurrency } from '@/data/quarterly';
import type { StockDay } from '@/data/quarterly';
import { fetchLiveData, getSourceBadge } from '@/utils/api';
import type { LiveDataResult, APIStatus } from '@/utils/api';

type TabId = 'overview' | 'financials' | 'ratios' | 'forecast' | 'scenarios' | 'peers' | 'screener' | 'dcf' | 'indices';

const TABS: { id: TabId; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'financials', label: 'Statements', icon: Layers },
  { id: 'ratios', label: 'Analysis', icon: PieIcon },
  { id: 'dcf', label: 'DCF & Score', icon: Calculator },
  { id: 'forecast', label: 'AI Forecast', icon: Zap },
  { id: 'scenarios', label: 'Scenarios', icon: Target },
  { id: 'peers', label: 'Peers', icon: Users },
  { id: 'indices', label: 'Indices', icon: Landmark },
  { id: 'screener', label: 'Universe', icon: Globe },
];

const CL = { cyan: '#22d3ee', violet: '#a78bfa', amber: '#f59e0b', rose: '#f472b6', sky: '#60a5fa', emerald: '#34d399', red: '#ef4444', slate: '#94a3b8', orange: '#fb923c' };
const SEG_CL = [CL.cyan, CL.violet, CL.amber, CL.rose, CL.sky, CL.emerald, CL.orange];

function loadWatchlist(): string[] { try { return JSON.parse(localStorage.getItem('m_wl') || '[]'); } catch { return []; } }
function saveWatchlist(list: string[]) { localStorage.setItem('m_wl', JSON.stringify(list)); }

function CT({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload) return null;
  return (
    <div className="sf-3 tt px-3 py-2 text-[10px] rounded-lg">
      <p className="font-semibold text-slate-400 mb-1 mono">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-0.5 rounded" style={{ backgroundColor: p.color }} />
          <span className="text-slate-500">{p.name}</span>
          <span className="mono font-semibold text-white ml-auto">{typeof p.value === 'number' && Math.abs(p.value) >= 1e3 ? fmtB(p.value) : typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</span>
        </div>
      ))}
    </div>
  );
}

function Delta({ value }: { value: number }) {
  if (Math.abs(value) < 0.001) return <span className="chip chip-flat"><Minus className="w-2.5 h-2.5" />0.0%</span>;
  const up = value > 0;
  return <span className={`chip ${up ? 'chip-up' : 'chip-down'}`}>{up ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}{(Math.abs(value) * 100).toFixed(1)}%</span>;
}

function KPI({ label, value, delta, accent = 'cyan', sub, icon: Icon }: { label: string; value: string; delta?: number; accent?: string; sub?: string; icon?: typeof Activity }) {
  return (
    <div className={`kard kard-${accent} kpi-glow p-4 rounded-lg fade-in-up`}>
      <div className="flex items-center justify-between mb-2 relative z-10">
        <div className="flex items-center gap-1.5">
          {Icon && <Icon className="w-3 h-3 text-slate-600" />}
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">{label}</span>
        </div>
        {delta !== undefined && <Delta value={delta} />}
      </div>
      <div className="data-hero text-xl text-white relative z-10">{value}</div>
      {sub && <div className="text-[10px] text-slate-600 mt-1.5 mono relative z-10">{sub}</div>}
    </div>
  );
}

function Section({ title, accent, children, badge, defaultOpen = true }: { title: string; accent?: string; children: React.ReactNode; badge?: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="kard rounded-lg overflow-hidden" style={{ '--kard-accent': accent || 'transparent', borderTopColor: accent || 'transparent' } as React.CSSProperties}>
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-5 py-3 sf-2 border-b border-white/3">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-300">{title}</span>
          {badge && <span className="text-[9px] mono px-1.5 py-0.5 rounded-full bg-white/5 text-slate-500 border border-white/4">{badge}</span>}
        </div>
        {open ? <ChevronDown className="w-3.5 h-3.5 text-slate-600" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-600" />}
      </button>
      {open && <div className="p-5">{children}</div>}
    </div>
  );
}

function getFlag(country: string) {
  if (country === 'India') return <span className="flag-in" />;
  if (country === 'United States') return <span className="flag-us" />;
  return <Globe className="w-3 h-3 text-slate-600 inline mr-1" />;
}

// Correlation Heatmap Cell
function CorrCell({ v }: { v: number }) {
  const abs = Math.abs(v);
  const bg = v > 0
    ? `rgba(52,211,153,${abs * 0.4})`
    : `rgba(239,68,68,${abs * 0.4})`;
  return (
    <div className="corr-cell" style={{ background: bg, color: abs > 0.5 ? '#fff' : '#94a3b8' }}>
      {v === 1 ? '1.0' : v.toFixed(2)}
    </div>
  );
}

export function App() {
  const [tab, setTab] = useState<TabId>('overview');
  const [ticker, setTicker] = useState('TCS');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [peerTickers, setPeerTickers] = useState(['TCS', 'INFY', 'WIPRO', 'HCLTECH', 'TECHM']);
  const [screenerSector, setScreenerSector] = useState('');
  const [screenerCountry, setScreenerCountry] = useState('');
  const [watchlist, setWatchlist] = useState<string[]>(loadWatchlist);
  const [darkMode, setDarkMode] = useState(true);
  const [screenerSort, setScreenerSort] = useState<'marketCap' | 'name' | 'ticker'>('marketCap');
  const [displayCurrency, setDisplayCurrency] = useState('USD');
  // DCF inputs
  const [dcfRfr, setDcfRfr] = useState(4.2);
  const [dcfErp, setDcfErp] = useState(5.8);
  const [dcfTg, setDcfTg] = useState(2.5);
  const [dcfGrowth, setDcfGrowth] = useState(8.0);
  const [liveData, setLiveData] = useState<LiveDataResult | null>(null);
  const [apiStatus, setApiStatus] = useState<APIStatus>('idle');
  const searchRef = useRef<HTMLInputElement>(null);

  // Fetch live data when ticker changes
  useEffect(() => {
    if (!profile) return;
    setApiStatus('loading');
    fetchLiveData(profile.ticker, profile.exchange).then(result => {
      setLiveData(result);
      setApiStatus(result.status);
    }).catch(() => setApiStatus('error'));
  }, [ticker]); // eslint-disable-line

  const company = useMemo(() => getCompanyData(ticker), [ticker]);
  const data = company?.historicalData || [];
  const profile = company?.profile;
  const latest = data[data.length - 1];
  const prior = data.length > 1 ? data[data.length - 2] : null;
  const results = useMemo(() => searchCompanies(query, 50), [query]);
  const handleExport = useCallback(() => { if (company) exportToExcel(company); }, [company]);
  const selectCompany = (t: string) => { setTicker(t); setSearchOpen(false); setQuery(''); };
  const toggleWatchlist = (t: string) => {
    setWatchlist(prev => {
      const next = prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t];
      saveWatchlist(next);
      return next;
    });
  };
  useEffect(() => { if (searchOpen && searchRef.current) searchRef.current.focus(); }, [searchOpen]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setSearchOpen(true); }
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  if (!company || !latest || !profile) return <div className="min-h-screen sf-0 flex items-center justify-center text-white">Loading {getCompanyCount().toLocaleString()} companies…</div>;

  const ratios = computeRatios(latest);
  const revGrowth = prior ? calcGrowth(latest.revenue, prior.revenue) : 0;
  const niGrowth = prior ? calcGrowth(latest.netIncome, prior.netIncome) : 0;
  const fcfGrowth = prior ? calcGrowth(latest.freeCashFlow, prior.freeCashFlow) : 0;
  const epsGrowth = prior ? calcGrowth(latest.eps, prior.eps) : 0;
  const revCAGR = data.length > 1 ? calcCAGR(data[0].revenue, latest.revenue, data.length - 1) : 0;
  const isIndian = profile.country === 'India';
  const curr = isIndian ? '₹' : '$';

  // Currency conversion helper
  const cv = (amount: number) => {
    if (displayCurrency === 'USD') return fmtB(amount);
    return fmtCurr(convertCurrency(amount, 'USD', displayCurrency), displayCurrency);
  };

  // Stock price history — use live data if available, fallback to generated
  const stockHistory: StockDay[] = useMemo(() => generateStockHistory(latest.stockPrice, profile.beta, profile.ticker), [latest.stockPrice, profile.beta, profile.ticker]);
  const stockChartData = useMemo(() => {
    // Prefer live history from API
    if (liveData?.history && liveData.history.length > 5) {
      return liveData.history.slice(-24).map(d => ({
        date: d.date.slice(2, 7),
        price: d.close,
        high: d.high,
        low: d.low,
        vol: d.volume / 1e6,
      }));
    }
    // Fallback to generated
    return stockHistory.slice(-24).map(d => ({
      date: d.date.slice(2, 7),
      price: d.close,
      high: d.high,
      low: d.low,
      vol: d.volume / 1e6,
    }));
  }, [stockHistory, liveData]);

  // Quarterly
  const quarters = useMemo(() => generateQuarters(latest.revenue, latest.grossProfit, latest.operatingIncome, latest.netIncome, latest.eps, latest.year), [latest]);

  const trendData = data.map(d => ({ yr: String(d.year), Rev: d.revenue, NI: d.netIncome, EBITDA: d.operatingIncome + d.da }));
  const marginData = data.map(d => ({ yr: String(d.year), Gross: +(d.grossProfit / d.revenue * 100).toFixed(1), Op: +(d.operatingIncome / d.revenue * 100).toFixed(1), Net: +(d.netIncome / d.revenue * 100).toFixed(1), EBITDA: +((d.operatingIncome + d.da) / d.revenue * 100).toFixed(1) }));
  const cfData = data.map(d => ({ yr: String(d.year), OCF: d.operatingCashFlow, FCF: d.freeCashFlow, CapEx: -d.capex }));
  const segKeys = latest.segments ? Object.keys(latest.segments) : [];
  const segData = segKeys.map((k, i) => ({ name: k, value: latest.segments![k], fill: SEG_CL[i % SEG_CL.length] }));

  const waterfallData = [
    { name: 'Net Inc.', value: latest.netIncome, fill: CL.emerald },
    { name: '+D&A', value: latest.da, fill: CL.sky },
    { name: '-CapEx', value: -latest.capex, fill: CL.red },
    { name: '=FCF', value: latest.freeCashFlow, fill: CL.cyan },
  ];

  // Monte Carlo
  const mcData = useMemo(() => {
    const br = latest.revenue;
    const g = Math.max(revGrowth, 0.02);
    const s = Math.abs(g) * 0.5 + 0.03;
    const yrs = [latest.year, latest.year + 1, latest.year + 2, latest.year + 3];
    return yrs.map((y, i) => {
      if (i === 0) return { yr: String(y), p5: br, p25: br, p50: br, p75: br, p95: br };
      const m = br * Math.pow(1 + g, i);
      const sig = m * s * Math.sqrt(i);
      return { yr: String(y), p5: Math.round(m - 1.645 * sig), p25: Math.round(m - 0.675 * sig), p50: Math.round(m), p75: Math.round(m + 0.675 * sig), p95: Math.round(m + 1.645 * sig) };
    });
  }, [latest, revGrowth]);

  const gmPct = latest.grossProfit / latest.revenue;
  const scenarios = [
    { name: 'STRESS', prob: 5, growth: -5, gm: 35, rev: latest.revenue * 0.95, color: '#991b1b' },
    { name: 'BEAR', prob: 25, growth: 3, gm: 40, rev: latest.revenue * 1.03, color: CL.red },
    { name: 'BASE', prob: 50, growth: 8, gm: +(gmPct * 100).toFixed(0), rev: latest.revenue * 1.08, color: CL.sky },
    { name: 'BULL', prob: 25, growth: 15, gm: 48, rev: latest.revenue * 1.15, color: CL.emerald },
  ];

  // Peer analysis
  const peerMetrics = useMemo(() => {
    return peerTickers.map(t => {
      const c = getCompanyData(t);
      if (!c) return null;
      const d = c.historicalData[c.historicalData.length - 1];
      const r = computeRatios(d);
      const p = c.historicalData.length > 1 ? c.historicalData[c.historicalData.length - 2] : null;
      return { ticker: t, name: c.profile.name, sector: c.profile.sector, country: c.profile.country, ...r, revGrowth: p ? calcGrowth(d.revenue, p.revenue) : 0, marketCap: d.marketCap, revenue: d.revenue };
    }).filter(Boolean) as (ReturnType<typeof computeRatios> & { ticker: string; name: string; sector: string; country: string; revGrowth: number; marketCap: number; revenue: number })[];
  }, [peerTickers]);

  // Forecast
  const forecastRows = useMemo(() => {
    const g = Math.max(revGrowth, 0.03);
    const rows: FinancialYear[] = [];
    let prev2 = latest;
    for (let i = 1; i <= 3; i++) {
      const rev = Math.round(prev2.revenue * (1 + g * (1 - i * 0.015)));
      const gp = Math.round(rev * (gmPct + i * 0.003));
      const opex = Math.round(rev * ((latest.rnd + latest.sga) / latest.revenue - i * 0.002));
      const opInc = gp - opex;
      const tr = latest.taxExpense / Math.max(1, latest.netIncome + latest.taxExpense);
      const ni = Math.round(opInc * (1 - tr));
      const fcf = Math.round(ni + latest.da - rev * (latest.capex / latest.revenue));
      rows.push({ ...latest, year: latest.year + i, revenue: rev, grossProfit: gp, operatingIncome: opInc, netIncome: ni, eps: +(ni / latest.sharesOutstanding).toFixed(2), freeCashFlow: fcf });
      prev2 = { ...prev2, revenue: rev };
    }
    return rows;
  }, [latest, revGrowth, gmPct]);

  const allRatios = data.map(d => ({ year: d.year, ...computeRatios(d) }));

  // DCF
  const dcfResult = useMemo(() => computeDCF(latest, dcfRfr / 100, dcfRfr / 100 + dcfErp / 100, profile.beta, dcfTg / 100, dcfGrowth / 100), [latest, dcfRfr, dcfErp, dcfTg, dcfGrowth, profile.beta]);

  // Piotroski
  const piotroski = useMemo(() => computePiotroski(latest, prior), [latest, prior]);

  // Correlation
  const corrMatrix = useMemo(() => computeCorrelationMatrix(data), [data]);

  // Z-Score
  const zScore = useMemo(() => {
    const wc = latest.totalCurrentAssets - latest.totalCurrentLiabilities;
    const a = (wc / latest.totalAssets) * 1.2;
    const b = (latest.netIncome / latest.totalAssets) * 1.4;
    const c = (latest.operatingIncome / latest.totalAssets) * 3.3;
    const d = (latest.marketCap / latest.totalLiabilities) * 0.6;
    const e = (latest.revenue / latest.totalAssets) * 1.0;
    return +(a + b + c + d + e).toFixed(2);
  }, [latest]);

  // Screener
  const screenerResults = useMemo(() => {
    const filtered = getCompaniesByFilter({ sector: screenerSector || undefined, country: screenerCountry || undefined }, 200);
    if (screenerSort === 'name') return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    if (screenerSort === 'ticker') return [...filtered].sort((a, b) => a.ticker.localeCompare(b.ticker));
    return filtered;
  }, [screenerSector, screenerCountry, screenerSort]);

  const sectorHeatmap = useMemo(() => {
    const sectors = getAllSectors();
    return sectors.map(s => {
      const cos = COMPANY_LIST.filter(c => c.sector === s);
      const totalMC = cos.reduce((sum, c) => sum + c.marketCap, 0);
      return { sector: s, count: cos.length, totalMC };
    }).sort((a, b) => b.totalMC - a.totalMC);
  }, []);

  const indianCt = useMemo(() => COMPANY_LIST.filter(c => c.country === 'India').length, []);
  const isWL = watchlist.includes(ticker);

  // Scatter data for peer bubble chart
  const peerScatter = peerMetrics.map(p => ({
    name: p.ticker,
    x: p.roe * 100,
    y: p.peRatio,
    z: p.marketCap / 1000,
    color: p.ticker === ticker ? CL.cyan : CL.violet,
  }));

  return (
    <div className={`min-h-screen sf-0 bg-mesh grid-pattern ${!darkMode ? 'invert' : ''}`}>

      {/* SEARCH */}
      {searchOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[8vh]" onClick={() => setSearchOpen(false)}>
          <div className="absolute inset-0 bg-black/80 search-overlay" />
          <div className="relative w-full max-w-2xl mx-4 fade-in-up" onClick={e => e.stopPropagation()}>
            <div className="sf-3 border border-white/8 shadow-2xl overflow-hidden rounded-xl">
              <div className="flex items-center gap-3 px-5 py-4 border-b border-white/5">
                <Search className="w-4 h-4 text-cyan-400/60 flex-shrink-0" />
                <input ref={searchRef} value={query} onChange={e => setQuery(e.target.value)}
                  placeholder={`Search ${getCompanyCount().toLocaleString()} companies…`}
                  className="flex-1 bg-transparent text-sm text-white placeholder-slate-600 outline-none font-medium" />
                <kbd className="text-[9px] mono text-slate-600 bg-white/5 px-1.5 py-0.5 border border-white/6 rounded">ESC</kbd>
              </div>
              {!query && watchlist.length > 0 && (
                <div className="px-5 py-2 border-b border-white/3">
                  <div className="text-[9px] uppercase tracking-wider text-amber-500/70 font-bold mb-1.5 flex items-center gap-1"><Star className="w-2.5 h-2.5" />Watchlist</div>
                  <div className="flex flex-wrap gap-1.5">
                    {watchlist.map(t => <button key={t} onClick={() => selectCompany(t)} className="px-2 py-1 text-[10px] mono font-bold bg-amber-500/6 text-amber-400/80 border border-amber-500/10 rounded-md hover:bg-amber-500/10 transition-all">{t}</button>)}
                  </div>
                </div>
              )}
              <div className="max-h-[50vh] overflow-y-auto">
                {results.map(c => (
                  <button key={c.ticker} onClick={() => selectCompany(c.ticker)} className="w-full flex items-center gap-4 px-5 py-2.5 hover:bg-white/3 transition-colors text-left trow border-b border-white/2">
                    {getFlag(c.country)}
                    <span className="mono text-xs font-bold ac-pri w-20">{c.ticker}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-white truncate">{c.name}</p>
                      <p className="text-[10px] text-slate-500">{c.sector} · {c.industry}</p>
                    </div>
                    <span className="text-[10px] mono text-slate-600">{c.exchange}</span>
                    <span className="text-[10px] mono text-slate-400">{fmtB(c.marketCap)}</span>
                  </button>
                ))}
              </div>
              <div className="px-5 py-2 border-t border-white/4 text-[9px] text-slate-600">{results.length} results · {getCompanyCount().toLocaleString()} total</div>
            </div>
          </div>
        </div>
      )}

      {/* HEADER */}
      <header className="sticky top-0 z-50 sf-1 border-b border-white/4 header-glow">
        <div className="max-w-[1920px] mx-auto px-5">
          <div className="flex items-center justify-between h-13">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-0.5">
                <div className="w-2 h-7 rounded-sm bg-cyan-400" />
                <div className="w-2 h-5 rounded-sm bg-cyan-400/50" />
                <div className="w-2 h-3 rounded-sm bg-cyan-400/25" />
              </div>
              <div className="ml-1.5">
                <span className="text-xs font-extrabold tracking-tight text-white" style={{ fontFamily: 'Space Grotesk' }}>MERIDIAN</span>
                <span className="text-[8px] text-cyan-400/60 ml-1 tracking-[0.2em] font-semibold">FP&A</span>
              </div>
            </div>
            <button onClick={() => setSearchOpen(true)} className="flex items-center gap-3 cmd-box px-3 py-1.5">
              <Search className="w-3 h-3 text-slate-500" />
              {getFlag(profile.country)}
              <span className="mono text-xs font-bold ac-pri">{profile.ticker}</span>
              <span className="text-xs text-slate-400 hidden md:inline max-w-[180px] truncate">{profile.name}</span>
              <kbd className="text-[9px] mono text-slate-600 bg-white/3 px-1.5 py-0.5 border border-white/5 rounded hidden sm:inline ml-1">⌘K</kbd>
            </button>
            <div className="flex items-center gap-2">
              {/* Currency Toggle */}
              <div className="curr-toggle hidden md:flex">
                {['USD', 'INR', 'EUR'].map(c => (
                  <button key={c} onClick={() => setDisplayCurrency(c)} className={displayCurrency === c ? 'active' : ''}>{c}</button>
                ))}
              </div>
              <button onClick={() => toggleWatchlist(ticker)} className={`star-btn p-1.5 rounded-md ${isWL ? 'active' : 'text-slate-600 hover:text-amber-400'}`}>
                <Star className="w-4 h-4" fill={isWL ? 'currentColor' : 'none'} />
              </button>
              <button onClick={handleExport} className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-cyan-500/8 text-cyan-400 border border-cyan-500/12 hover:bg-cyan-500/15 transition-all rounded-md">
                <FileSpreadsheet className="w-3 h-3" /><span className="hidden sm:inline">XLSX</span>
              </button>
              <button onClick={() => window.print()} className="p-1.5 text-slate-600 hover:text-slate-400 rounded-md"><Printer className="w-3.5 h-3.5" /></button>
              <button onClick={() => setDarkMode(!darkMode)} className="p-1.5 text-slate-600 hover:text-slate-400 rounded-md">
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
              {/* API Source Badge */}
              {liveData && liveData.source !== 'local' && (
                <div className="flex items-center gap-1.5 px-2 py-1 text-[9px] mono font-bold rounded-md" style={{ background: getSourceBadge(liveData.source).color + '18', color: getSourceBadge(liveData.source).color, border: `1px solid ${getSourceBadge(liveData.source).color}22` }}>
                  <div className="live-dot" style={{ background: getSourceBadge(liveData.source).color }} />
                  {getSourceBadge(liveData.source).label}
                  {liveData.quote && <span className="ml-1">${liveData.quote.price.toFixed(2)}</span>}
                </div>
              )}
              {apiStatus === 'loading' && (
                <div className="flex items-center gap-1 px-2 py-1 text-[9px] mono text-amber-400">
                  <div className="live-dot" style={{ background: '#f59e0b' }} />FETCHING…
                </div>
              )}
              <div className="flex items-center gap-1.5 px-2 py-1 text-[9px] mono text-slate-600">
                <div className="live-dot" /><span>{getCompanyCount().toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* TABS */}
      <nav className="sf-1 border-b border-white/3">
        <div className="max-w-[1920px] mx-auto px-5">
          <div className="flex gap-0 overflow-x-auto no-sb">
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} className={`nav-tab flex items-center gap-1.5 ${tab === t.id ? 'on' : ''}`}>
                <t.icon className="w-3 h-3" />{t.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* COMPANY STRIP */}
      <div className="sf-2 border-b border-white/3 py-2.5">
        <div className="max-w-[1920px] mx-auto px-5 flex items-center gap-5 overflow-x-auto no-sb">
          <div className="flex items-center gap-2">
            {getFlag(profile.country)}
            <span className="text-white font-bold text-sm" style={{ fontFamily: 'Space Grotesk' }}>{profile.name}</span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full sf-3 border border-white/5 text-slate-400 hidden md:inline">{profile.sector}</span>
          <div className="flex items-center gap-4 ml-auto text-[10px] mono text-slate-500">
            <span className="flex items-center gap-1">{isIndian ? <IndianRupee className="w-2.5 h-2.5" /> : <DollarSign className="w-2.5 h-2.5" />}{profile.currency}</span>
            <span>{profile.exchange}</span>
            <span>β {profile.beta}</span>
            <span className="text-white font-bold">
              {liveData?.quote ? `${curr}${liveData.quote.price.toFixed(2)}` : `${curr}${latest.stockPrice.toFixed(2)}`}
              {liveData?.quote && liveData.quote.changePct !== 0 && (
                <span className={`ml-1 text-[9px] ${liveData.quote.changePct > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {liveData.quote.changePct > 0 ? '+' : ''}{liveData.quote.changePct.toFixed(2)}%
                </span>
              )}
            </span>
            <span className="flex items-center gap-1">
              {zScore > 2.99 ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : zScore > 1.81 ? <AlertTriangle className="w-3 h-3 text-amber-400" /> : <Shield className="w-3 h-3 text-red-400" />}
              <span className={zScore > 2.99 ? 'text-emerald-400' : zScore > 1.81 ? 'text-amber-400' : 'text-red-400'}>Z {zScore}</span>
            </span>
            <span className={`${piotroski.score >= 7 ? 'text-emerald-400' : piotroski.score >= 4 ? 'text-amber-400' : 'text-red-400'}`}>F {piotroski.score}/9</span>
            <span className="hidden lg:inline"><Hash className="w-2.5 h-2.5 inline" />{profile.employees.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* MAIN */}
      <main className="max-w-[1920px] mx-auto px-5 py-5 space-y-4">

        {/* ═══ OVERVIEW ═══ */}
        {tab === 'overview' && (<>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <KPI label="Revenue" value={cv(latest.revenue)} delta={revGrowth} accent="cyan" sub={`${data.length - 1}Y CAGR ${(revCAGR * 100).toFixed(1)}%`} icon={BarChart2} />
            <KPI label="Net Income" value={cv(latest.netIncome)} delta={niGrowth} accent="emerald" sub={`Margin ${fmtPct(ratios.netMargin)}`} icon={TrendingUp} />
            <KPI label="FCF" value={cv(latest.freeCashFlow)} delta={fcfGrowth} accent="amber" sub={`Yield ${fmtPct(ratios.fcfYield)}`} icon={Flame} />
            <KPI label="EPS" value={curr + latest.eps.toFixed(2)} delta={epsGrowth} accent="violet" sub={`P/E ${ratios.peRatio.toFixed(1)}x`} icon={DollarSign} />
            <KPI label="Market Cap" value={cv(latest.marketCap)} accent="sky" sub={`EV/EBITDA ${ratios.evToEbitda.toFixed(1)}x`} icon={Building2} />
          </div>

          <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
            {[
              { l: 'Gross %', v: fmtPct(ratios.grossMargin), c: 'ac-pri' },
              { l: 'ROE', v: fmtPct(ratios.roe), c: 'ac-pos' },
              { l: 'ROIC', v: fmtPct(ratios.roic), c: 'ac-pos' },
              { l: 'D/E', v: ratios.debtToEquity.toFixed(2) + 'x', c: 'ac-pink' },
              { l: 'Current', v: ratios.currentRatio.toFixed(2), c: 'ac-pri' },
              { l: 'Z-Score', v: zScore.toString(), c: zScore > 2.99 ? 'ac-pos' : 'ac-warn' },
              { l: 'F-Score', v: `${piotroski.score}/9`, c: piotroski.score >= 7 ? 'ac-pos' : 'ac-warn' },
              { l: 'CCC', v: ratios.ccc.toFixed(0) + 'd', c: 'ac-warn' },
            ].map(k => (
              <div key={k.l} className="sf-2 border border-white/3 p-2.5 text-center rounded-md hover:border-white/6 transition-all">
                <div className="text-[9px] text-slate-600 uppercase tracking-wider">{k.l}</div>
                <div className={`text-sm font-bold mono mt-0.5 ${k.c}`}>{k.v}</div>
              </div>
            ))}
          </div>

          {/* Live Data Panel */}
          {liveData && liveData.source !== 'local' && liveData.quote && (
            <div className="kard kard-emerald rounded-lg p-4 fade-in-up">
              <div className="flex items-center gap-2 mb-2">
                <div className="live-dot" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Live Market Data</span>
                <span className="text-[9px] mono px-1.5 py-0.5 rounded bg-emerald-500/8 text-emerald-400/80 border border-emerald-500/10">{liveData.source}</span>
                <span className="text-[9px] mono text-slate-600 ml-auto">{new Date(liveData.timestamp).toLocaleTimeString()}</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-[11px]">
                <div><span className="text-slate-500">Price</span><div className="mono font-bold text-white">{curr}{liveData.quote.price.toFixed(2)}</div></div>
                <div><span className="text-slate-500">Change</span><div className={`mono font-bold ${liveData.quote.changePct > 0 ? 'text-emerald-400' : 'text-red-400'}`}>{liveData.quote.changePct > 0 ? '+' : ''}{liveData.quote.changePct.toFixed(2)}%</div></div>
                <div><span className="text-slate-500">Volume</span><div className="mono font-bold text-slate-300">{(liveData.quote.volume / 1e6).toFixed(1)}M</div></div>
                {liveData.quote.high52w > 0 && <div><span className="text-slate-500">52W High</span><div className="mono font-bold text-slate-300">{curr}{liveData.quote.high52w.toFixed(2)}</div></div>}
                {liveData.quote.low52w > 0 && <div><span className="text-slate-500">52W Low</span><div className="mono font-bold text-slate-300">{curr}{liveData.quote.low52w.toFixed(2)}</div></div>}
                <div><span className="text-slate-500">Exchange</span><div className="mono font-bold text-slate-300">{liveData.quote.exchange || profile.exchange}</div></div>
              </div>
            </div>
          )}

          {/* Stock Price Chart */}
          <Section title="Stock Price (24M)" accent={CL.cyan} badge={liveData?.history ? 'LIVE' : 'Simulated'}>
            <ResponsiveContainer width="100%" height={200}>
              <ComposedChart data={stockChartData}>
                <CartesianGrid strokeDasharray="2 2" stroke="rgba(255,255,255,0.02)" />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} />
                <YAxis tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} domain={['auto', 'auto']} />
                <Tooltip content={<CT />} />
                <Area type="monotone" dataKey="price" stroke={CL.cyan} fill={CL.cyan} fillOpacity={0.06} strokeWidth={2} name="Close" dot={false} />
                <Line type="monotone" dataKey="high" stroke={CL.emerald} strokeWidth={0.5} strokeDasharray="2 2" dot={false} name="High" />
                <Line type="monotone" dataKey="low" stroke={CL.red} strokeWidth={0.5} strokeDasharray="2 2" dot={false} name="Low" />
              </ComposedChart>
            </ResponsiveContainer>
          </Section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Section title="Revenue & Profitability" accent={CL.cyan} badge={`${data.length}yr`}>
              <ResponsiveContainer width="100%" height={240}>
                <ComposedChart data={trendData}>
                  <CartesianGrid strokeDasharray="2 2" stroke="rgba(255,255,255,0.02)" />
                  <XAxis dataKey="yr" tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} />
                  <YAxis tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} />
                  <Tooltip content={<CT />} />
                  <Legend iconSize={6} wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="Rev" name="Revenue" fill={CL.cyan} fillOpacity={0.1} stroke={CL.cyan} strokeWidth={1} radius={[3, 3, 0, 0]} />
                  <Line type="monotone" dataKey="NI" name="Net Income" stroke={CL.emerald} strokeWidth={2} dot={{ r: 2.5, fill: CL.emerald }} />
                  <Line type="monotone" dataKey="EBITDA" name="EBITDA" stroke={CL.amber} strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </Section>
            <Section title="Margins (%)" accent={CL.emerald}>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={marginData}>
                  <CartesianGrid strokeDasharray="2 2" stroke="rgba(255,255,255,0.02)" />
                  <XAxis dataKey="yr" tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} />
                  <YAxis tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} />
                  <Tooltip content={<CT />} />
                  <Legend iconSize={6} wrapperStyle={{ fontSize: 10 }} />
                  <Line type="monotone" dataKey="Gross" stroke={CL.cyan} strokeWidth={2} dot={{ r: 2 }} />
                  <Line type="monotone" dataKey="EBITDA" stroke={CL.amber} strokeWidth={2} dot={{ r: 2 }} />
                  <Line type="monotone" dataKey="Net" stroke={CL.emerald} strokeWidth={2} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </Section>
            <Section title="Cash Flow Bridge" accent={CL.amber}>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={waterfallData}>
                  <CartesianGrid strokeDasharray="2 2" stroke="rgba(255,255,255,0.02)" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} />
                  <YAxis tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} />
                  <Tooltip content={<CT />} />
                  <Bar dataKey="value" name="Amount" radius={[3, 3, 0, 0]}>
                    {waterfallData.map((d, i) => <Cell key={i} fill={d.fill} fillOpacity={0.6} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Section>
            {segKeys.length > 0 && (
              <Section title="Revenue Segments" accent={CL.violet}>
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width="50%" height={200}>
                    <PieChart><Pie data={segData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={80} stroke="rgba(0,0,0,0.4)" strokeWidth={1}>
                      {segData.map((s, i) => <Cell key={i} fill={s.fill} />)}
                    </Pie><Tooltip content={<CT />} /></PieChart>
                  </ResponsiveContainer>
                  <div className="flex-1 space-y-2">
                    {segData.map(s => (
                      <div key={s.name} className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-sm" style={{ background: s.fill }} />
                        <span className="text-[10px] text-slate-400 flex-1 truncate">{s.name}</span>
                        <span className="text-[10px] mono text-white font-semibold">{fmtB(s.value)}</span>
                        <span className="text-[10px] mono text-slate-500">{(s.value / latest.revenue * 100).toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Section>
            )}
          </div>

          {/* Quarterly */}
          <Section title={`Quarterly Breakdown FY${latest.year}`} accent={CL.sky} badge="Q1-Q4">
            <table className="w-full text-[11px]">
              <thead><tr className="border-b border-white/5"><th className="text-left py-2 text-slate-500 w-32">Metric</th>{quarters.map(q => <th key={q.quarter} className="text-right py-2 mono text-slate-400 font-bold px-3">{q.quarter.split(' ')[0]}</th>)}<th className="text-right py-2 mono text-white font-bold px-3">Annual</th></tr></thead>
              <tbody>
                {[
                  { l: 'Revenue', k: 'revenue' as const, a: latest.revenue },
                  { l: 'Gross Profit', k: 'grossProfit' as const, a: latest.grossProfit },
                  { l: 'Net Income', k: 'netIncome' as const, a: latest.netIncome },
                  { l: 'EPS', k: 'eps' as const, a: latest.eps },
                ].map(row => (
                  <tr key={row.l} className="trow border-b border-white/2">
                    <td className="py-1.5 text-slate-400">{row.l}</td>
                    {quarters.map(q => <td key={q.quarter} className="text-right py-1.5 mono text-slate-300 px-3">{row.k === 'eps' ? curr + q[row.k].toFixed(2) : fmtNum(q[row.k])}</td>)}
                    <td className="text-right py-1.5 mono text-white font-semibold px-3">{row.k === 'eps' ? curr + row.a.toFixed(2) : fmtNum(row.a)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>

          <Section title="Cash Flow" accent={CL.sky}>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={cfData}>
                <CartesianGrid strokeDasharray="2 2" stroke="rgba(255,255,255,0.02)" />
                <XAxis dataKey="yr" tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} />
                <YAxis tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} />
                <Tooltip content={<CT />} />
                <Legend iconSize={6} wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="OCF" name="Operating CF" fill={CL.sky} fillOpacity={0.4} radius={[2, 2, 0, 0]} />
                <Bar dataKey="FCF" name="Free CF" fill={CL.emerald} fillOpacity={0.4} radius={[2, 2, 0, 0]} />
                <Bar dataKey="CapEx" name="CapEx" fill={CL.red} fillOpacity={0.3} radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Section>
        </>)}

        {/* ═══ FINANCIALS ═══ */}
        {tab === 'financials' && (<>
          <Section title="Income Statement ($M)" accent={CL.cyan}>
            <div className="overflow-x-auto"><table className="w-full text-[11px]">
              <thead><tr className="border-b border-white/5"><th className="text-left py-2 text-slate-500 w-44">Item</th>{data.map(d => <th key={d.year} className="text-right py-2 mono text-slate-400 font-bold px-3">{d.year}</th>)}</tr></thead>
              <tbody>
                {([
                  { l: 'Revenue', k: 'revenue' as keyof FinancialYear, b: true },
                  { l: 'COGS', k: 'cogs' as keyof FinancialYear, b: false },
                  { l: 'Gross Profit', k: 'grossProfit' as keyof FinancialYear, b: true },
                  { l: 'R&D', k: 'rnd' as keyof FinancialYear, b: false },
                  { l: 'SG&A', k: 'sga' as keyof FinancialYear, b: false },
                  { l: 'D&A', k: 'da' as keyof FinancialYear, b: false },
                  { l: 'Operating Income', k: 'operatingIncome' as keyof FinancialYear, b: true },
                  { l: 'Interest Expense', k: 'interestExpense' as keyof FinancialYear, b: false },
                  { l: 'Tax Expense', k: 'taxExpense' as keyof FinancialYear, b: false },
                  { l: 'Net Income', k: 'netIncome' as keyof FinancialYear, b: true },
                  { l: 'EPS', k: 'eps' as keyof FinancialYear, b: false },
                ]).map(row => (
                  <tr key={row.l} className={`trow border-b border-white/2 ${row.b ? 'sf-2' : ''}`}>
                    <td className={`py-1.5 ${row.b ? 'font-bold text-white' : 'text-slate-500'}`}>{row.l}</td>
                    {data.map(d => <td key={d.year} className={`text-right py-1.5 mono px-3 ${row.b ? 'font-semibold text-white' : 'text-slate-300'}`}>{row.k === 'eps' ? curr + (d[row.k] as number).toFixed(2) : fmtNum(d[row.k] as number)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table></div>
          </Section>
          <Section title="Balance Sheet ($M)" accent={CL.violet}>
            <div className="overflow-x-auto"><table className="w-full text-[11px]">
              <thead><tr className="border-b border-white/5"><th className="text-left py-2 text-slate-500 w-44">Item</th>{data.map(d => <th key={d.year} className="text-right py-2 text-slate-400 font-bold mono px-3">{d.year}</th>)}</tr></thead>
              <tbody>
                {([
                  { l: 'Cash', k: 'cash' as keyof FinancialYear, b: false },
                  { l: 'Receivables', k: 'accountsReceivable' as keyof FinancialYear, b: false },
                  { l: 'Inventory', k: 'inventory' as keyof FinancialYear, b: false },
                  { l: 'Current Assets', k: 'totalCurrentAssets' as keyof FinancialYear, b: true },
                  { l: 'PP&E', k: 'ppe' as keyof FinancialYear, b: false },
                  { l: 'Total Assets', k: 'totalAssets' as keyof FinancialYear, b: true },
                  { l: 'Current Liab.', k: 'totalCurrentLiabilities' as keyof FinancialYear, b: false },
                  { l: 'LT Debt', k: 'longTermDebt' as keyof FinancialYear, b: false },
                  { l: 'Total Liab.', k: 'totalLiabilities' as keyof FinancialYear, b: true },
                  { l: 'Equity', k: 'totalEquity' as keyof FinancialYear, b: true },
                ]).map(row => (
                  <tr key={row.l} className={`trow border-b border-white/2 ${row.b ? 'sf-2' : ''}`}>
                    <td className={`py-1.5 ${row.b ? 'font-bold text-white' : 'text-slate-500'}`}>{row.l}</td>
                    {data.map(d => <td key={d.year} className={`text-right py-1.5 mono px-3 ${row.b ? 'font-semibold text-white' : 'text-slate-300'}`}>{fmtNum(d[row.k] as number)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table></div>
          </Section>
        </>)}

        {/* ═══ RATIOS ═══ */}
        {tab === 'ratios' && (<>
          {([
            { title: 'Profitability', accent: CL.emerald, items: [{ l: 'Gross Margin', k: 'grossMargin' as const, f: '%' }, { l: 'Op. Margin', k: 'operatingMargin' as const, f: '%' }, { l: 'Net Margin', k: 'netMargin' as const, f: '%' }, { l: 'ROE', k: 'roe' as const, f: '%' }, { l: 'ROA', k: 'roa' as const, f: '%' }, { l: 'ROIC', k: 'roic' as const, f: '%' }] },
            { title: 'Liquidity', accent: CL.cyan, items: [{ l: 'Current', k: 'currentRatio' as const, f: 'x' }, { l: 'Quick', k: 'quickRatio' as const, f: 'x' }, { l: 'Cash', k: 'cashRatio' as const, f: 'x' }] },
            { title: 'Leverage', accent: CL.amber, items: [{ l: 'D/E', k: 'debtToEquity' as const, f: 'x' }, { l: 'D/A', k: 'debtToAssets' as const, f: 'x' }, { l: 'Int. Cov.', k: 'interestCoverage' as const, f: 'x' }] },
            { title: 'Efficiency', accent: CL.rose, items: [{ l: 'Asset Turn.', k: 'assetTurnover' as const, f: 'x' }, { l: 'DSO', k: 'dso' as const, f: 'd' }, { l: 'DIO', k: 'dio' as const, f: 'd' }, { l: 'DPO', k: 'dpo' as const, f: 'd' }, { l: 'CCC', k: 'ccc' as const, f: 'd' }] },
            { title: 'Valuation', accent: CL.sky, items: [{ l: 'P/E', k: 'peRatio' as const, f: 'x' }, { l: 'P/B', k: 'pbRatio' as const, f: 'x' }, { l: 'EV/EBITDA', k: 'evToEbitda' as const, f: 'x' }, { l: 'FCF Yield', k: 'fcfYield' as const, f: '%' }] },
          ] as const).map(sec => (
            <Section key={sec.title} title={sec.title + ' Ratios'} accent={sec.accent} badge={String(sec.items.length)}>
              <table className="w-full text-[11px]">
                <thead><tr className="border-b border-white/5"><th className="text-left py-2 text-slate-500 w-28">Ratio</th>{data.map(d => <th key={d.year} className="text-right py-2 mono text-slate-400 font-bold px-3">{d.year}</th>)}<th className="px-2 text-center text-slate-500 w-10">Δ</th></tr></thead>
                <tbody>
                  {sec.items.map(item => {
                    const vals = allRatios.map(r => r[item.k] as number);
                    const lastV = vals[vals.length - 1], prevV = vals.length > 1 ? vals[vals.length - 2] : lastV;
                    const diff = lastV - prevV;
                    const TI = Math.abs(diff) < 0.005 ? Minus : diff > 0 ? TrendingUp : TrendingDown;
                    const tc = Math.abs(diff) < 0.005 ? 'text-slate-600' : diff > 0 ? 'text-emerald-400' : 'text-red-400';
                    return (
                      <tr key={item.l} className="trow border-b border-white/2">
                        <td className="py-1.5 text-slate-400">{item.l}</td>
                        {vals.map((v, i) => <td key={i} className="text-right py-1.5 mono text-slate-300 px-3">{item.f === '%' ? (v * 100).toFixed(1) + '%' : item.f === 'd' ? v.toFixed(0) + 'd' : v.toFixed(2) + 'x'}</td>)}
                        <td className="text-center"><TI className={`h-3 w-3 mx-auto ${tc}`} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Section>
          ))}

          {/* DuPont */}
          <Section title="DuPont ROE" accent={CL.violet}>
            <div className="flex items-center gap-2 flex-wrap justify-center">
              {[
                { l: 'Net Margin', v: fmtPct(ratios.netMargin), c: CL.emerald },
                { l: '×', v: '', c: '' },
                { l: 'Asset Turn.', v: ratios.assetTurnover.toFixed(2) + 'x', c: CL.cyan },
                { l: '×', v: '', c: '' },
                { l: 'Equity Mult.', v: ratios.equityMultiplier.toFixed(2) + 'x', c: CL.amber },
                { l: '=', v: '', c: '' },
                { l: 'ROE', v: fmtPct(ratios.roe), c: CL.rose },
              ].map((item, i) => item.c ? (
                <div key={i} className="sf-3 border border-white/5 px-5 py-3 text-center rounded-lg kpi-glow" style={{ borderTop: `2px solid ${item.c}`, '--kard-accent': item.c } as React.CSSProperties}>
                  <div className="text-[9px] text-slate-500 uppercase tracking-wider relative z-10">{item.l}</div>
                  <div className="text-lg font-bold mono mt-1 relative z-10" style={{ color: item.c }}>{item.v}</div>
                </div>
              ) : (
                <span key={i} className="text-lg font-bold text-slate-700 px-1">{item.l}</span>
              ))}
            </div>
          </Section>

          {/* Correlation Matrix */}
          <Section title="Correlation Matrix" accent={CL.sky} badge="8×8">
            <div className="overflow-x-auto">
              <table className="text-[9px]">
                <thead><tr><td></td>{corrMatrix.labels.map(l => <th key={l} className="px-1 py-1 text-slate-400 font-bold text-center" style={{ minWidth: 44 }}>{l}</th>)}</tr></thead>
                <tbody>
                  {corrMatrix.labels.map((label, i) => (
                    <tr key={label}>
                      <td className="pr-2 text-right text-slate-400 font-bold whitespace-nowrap">{label}</td>
                      {corrMatrix.matrix[i].map((v, j) => <td key={j}><CorrCell v={v} /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </>)}

        {/* ═══ DCF & SCORE ═══ */}
        {tab === 'dcf' && (<>
          <Section title="DCF Valuation Model" accent={CL.emerald} badge="Interactive">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {[
                { l: 'Risk-Free Rate %', v: dcfRfr, s: setDcfRfr },
                { l: 'Equity Risk Prem %', v: dcfErp, s: setDcfErp },
                { l: 'Terminal Growth %', v: dcfTg, s: setDcfTg },
                { l: 'FCF Growth %', v: dcfGrowth, s: setDcfGrowth },
              ].map(inp => (
                <div key={inp.l} className="sf-2 border border-white/4 p-3 rounded-lg">
                  <div className="text-[9px] text-slate-500 uppercase tracking-wider mb-1">{inp.l}</div>
                  <input type="number" step="0.1" value={inp.v} onChange={e => inp.s(parseFloat(e.target.value) || 0)} className="dcf-input w-full" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              <div className="sf-3 border border-white/5 p-3 rounded-lg text-center"><div className="text-[9px] text-slate-500 uppercase">WACC</div><div className="text-lg font-bold mono text-white mt-1">{(dcfResult.wacc * 100).toFixed(1)}%</div></div>
              <div className="sf-3 border border-white/5 p-3 rounded-lg text-center"><div className="text-[9px] text-slate-500 uppercase">Enterprise Value</div><div className="text-lg font-bold mono text-white mt-1">{fmtB(dcfResult.enterpriseValue)}</div></div>
              <div className="sf-3 border border-emerald-500/15 p-3 rounded-lg text-center" style={{ borderTop: '2px solid #34d399' }}><div className="text-[9px] text-slate-500 uppercase">Implied Price</div><div className="text-lg font-bold mono text-emerald-400 mt-1">{curr}{dcfResult.impliedPrice.toFixed(2)}</div></div>
              <div className="sf-3 border border-white/5 p-3 rounded-lg text-center"><div className="text-[9px] text-slate-500 uppercase">Upside</div><div className={`text-lg font-bold mono mt-1 ${dcfResult.upside > 0 ? 'text-emerald-400' : 'text-red-400'}`}>{dcfResult.upside > 0 ? '+' : ''}{(dcfResult.upside * 100).toFixed(1)}%</div></div>
            </div>
            <table className="w-full text-[11px]">
              <thead><tr className="border-b border-white/5"><th className="text-left py-2 text-slate-500">Year</th>{dcfResult.fcfProjections.map((_, i) => <th key={i} className="text-right py-2 mono text-slate-400 px-3">{latest.year + i + 1}E</th>)}</tr></thead>
              <tbody>
                <tr className="trow border-b border-white/2"><td className="py-1.5 text-slate-400">FCF ($M)</td>{dcfResult.fcfProjections.map((f, i) => <td key={i} className="text-right py-1.5 mono text-slate-300 px-3">{fmtNum(f)}</td>)}</tr>
                <tr className="trow border-b border-white/2"><td className="py-1.5 text-slate-400">PV Factor</td>{dcfResult.pvFactors.map((p, i) => <td key={i} className="text-right py-1.5 mono text-slate-500 px-3">{p.toFixed(4)}</td>)}</tr>
                <tr className="trow border-b border-white/2 sf-2"><td className="py-1.5 text-white font-bold">PV of FCF</td>{dcfResult.fcfProjections.map((f, i) => <td key={i} className="text-right py-1.5 mono text-white font-semibold px-3">{fmtNum(Math.round(f * dcfResult.pvFactors[i]))}</td>)}</tr>
              </tbody>
            </table>
          </Section>

          {/* Piotroski F-Score */}
          <Section title="Piotroski F-Score" accent={piotroski.score >= 7 ? CL.emerald : CL.amber} badge={`${piotroski.score}/9`}>
            <div className="flex items-center gap-4 mb-4">
              <div className={`text-4xl font-bold mono ${piotroski.score >= 7 ? 'text-emerald-400' : piotroski.score >= 4 ? 'text-amber-400' : 'text-red-400'}`}>{piotroski.score}</div>
              <div className="flex-1">
                <div className="h-3 bg-white/5 rounded-full overflow-hidden">
                  <div className="f-score-bar" style={{ width: `${(piotroski.score / 9) * 100}%`, background: piotroski.score >= 7 ? CL.emerald : piotroski.score >= 4 ? CL.amber : CL.red }} />
                </div>
                <div className="text-[10px] text-slate-500 mt-1">{piotroski.score >= 7 ? 'Strong Fundamentals' : piotroski.score >= 4 ? 'Average Quality' : 'Weak — Exercise Caution'}</div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {piotroski.criteria.map(c => (
                <div key={c.name} className={`flex items-center gap-2 px-3 py-2 border rounded-md text-[11px] ${c.passed ? 'border-emerald-500/15 bg-emerald-500/3' : 'border-red-500/15 bg-red-500/3'}`}>
                  {c.passed ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" /> : <X className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />}
                  <div><div className="text-white font-medium">{c.name}</div><div className="text-[9px] text-slate-500">{c.description}</div></div>
                </div>
              ))}
            </div>
          </Section>

          {/* Z-Score */}
          <Section title="Altman Z-Score" accent={zScore > 2.99 ? CL.emerald : CL.amber} badge={zScore > 2.99 ? 'SAFE' : zScore > 1.81 ? 'GREY' : 'DISTRESS'}>
            <div className="flex items-center gap-6">
              <div className="text-center min-w-[80px]">
                <div className={`text-3xl font-bold mono ${zScore > 2.99 ? 'text-emerald-400' : zScore > 1.81 ? 'text-amber-400' : 'text-red-400'}`}>{zScore}</div>
              </div>
              <div className="flex-1 h-4 bg-white/5 rounded-full overflow-hidden relative">
                <div className="absolute inset-0 flex">
                  <div className="w-[30%] bg-red-500/15" /><div className="w-[20%] bg-amber-500/15" /><div className="flex-1 bg-emerald-500/15" />
                </div>
                <div className="absolute top-0 h-full w-1.5 bg-white rounded shadow-lg" style={{ left: `${Math.min(95, Math.max(5, (zScore / 5) * 100))}%` }} />
              </div>
            </div>
          </Section>
        </>)}

        {/* ═══ FORECAST ═══ */}
        {tab === 'forecast' && (<>
          <Section title="Monte Carlo Revenue" accent={CL.cyan} badge="10K sims">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={mcData}>
                <CartesianGrid strokeDasharray="2 2" stroke="rgba(255,255,255,0.02)" />
                <XAxis dataKey="yr" tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} />
                <YAxis tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} />
                <Tooltip content={<CT />} />
                <Area type="monotone" dataKey="p95" name="95th" stroke="none" fill={CL.cyan} fillOpacity={0.04} />
                <Area type="monotone" dataKey="p75" name="75th" stroke="none" fill={CL.cyan} fillOpacity={0.07} />
                <Area type="monotone" dataKey="p50" name="Median" stroke={CL.cyan} fill={CL.cyan} fillOpacity={0.12} strokeWidth={2} />
                <Area type="monotone" dataKey="p25" name="25th" stroke="none" fill="#050608" fillOpacity={1} />
                <Line type="monotone" dataKey="p50" name="Med." stroke={CL.cyan} strokeWidth={2} dot={{ r: 3, fill: CL.cyan }} />
              </AreaChart>
            </ResponsiveContainer>
            <div className="flex gap-4 mt-2 text-[10px] mono text-slate-500">
              <span>90% CI: {fmtB(mcData[3]?.p5 || 0)} — {fmtB(mcData[3]?.p95 || 0)}</span>
              <span>Median: {fmtB(mcData[3]?.p50 || 0)}</span>
            </div>
          </Section>
          <Section title="Projected P&L" accent={CL.emerald} badge="3yr">
            <div className="overflow-x-auto"><table className="w-full text-[11px]">
              <thead><tr className="border-b border-white/5">
                <th className="text-left py-2 text-slate-500 w-36">Metric</th>
                {data.slice(-2).map(d => <th key={d.year} className="text-right py-2 mono text-slate-400 px-3">{d.year}</th>)}
                {forecastRows.map(d => <th key={d.year} className="text-right py-2 mono ac-pri font-bold px-3">{d.year}E</th>)}
              </tr></thead>
              <tbody>
                {([
                  { l: 'Revenue', k: 'revenue' as keyof FinancialYear, b: true },
                  { l: 'Net Income', k: 'netIncome' as keyof FinancialYear, b: true },
                  { l: 'EPS', k: 'eps' as keyof FinancialYear, b: false },
                  { l: 'FCF', k: 'freeCashFlow' as keyof FinancialYear, b: false },
                ]).map(row => (
                  <tr key={row.l} className={`trow border-b border-white/2 ${row.b ? 'sf-2' : ''}`}>
                    <td className={row.b ? 'font-bold text-white py-1.5' : 'text-slate-500 py-1.5'}>{row.l}</td>
                    {data.slice(-2).map(d => <td key={d.year} className="text-right py-1.5 mono text-slate-300 px-3">{row.k === 'eps' ? curr + (d[row.k] as number).toFixed(2) : fmtNum(d[row.k] as number)}</td>)}
                    {forecastRows.map(d => <td key={d.year} className="text-right py-1.5 mono ac-pri px-3">{row.k === 'eps' ? curr + (d[row.k] as number).toFixed(2) : fmtNum(d[row.k] as number)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table></div>
          </Section>
        </>)}

        {/* ═══ SCENARIOS ═══ */}
        {tab === 'scenarios' && (<>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {scenarios.map(s => (
              <div key={s.name} className="kard kpi-glow p-4 rounded-lg" style={{ borderTopColor: s.color, borderTopWidth: 2, '--kard-accent': s.color } as React.CSSProperties}>
                <div className="flex items-center justify-between mb-3 relative z-10">
                  <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: s.color }}>{s.name}</span>
                  <span className="chip" style={{ background: s.color + '12', color: s.color }}>{s.prob}%</span>
                </div>
                <div className="space-y-2 text-[11px] relative z-10">
                  <div><span className="text-slate-500">Growth</span><span className="mono font-bold float-right" style={{ color: s.color }}>{s.growth > 0 ? '+' : ''}{s.growth}%</span></div>
                  <div><span className="text-slate-500">Revenue</span><span className="mono font-bold text-white float-right">{fmtB(s.rev)}</span></div>
                </div>
              </div>
            ))}
          </div>
          <Section title="Scenario Comparison" accent={CL.sky}>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={scenarios.map(s => ({ name: s.name, Revenue: s.rev }))} layout="vertical">
                <CartesianGrid strokeDasharray="2 2" stroke="rgba(255,255,255,0.02)" />
                <XAxis type="number" tick={{ fontSize: 9, fill: '#475569', fontFamily: 'IBM Plex Mono' }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: '#94a3b8', fontFamily: 'IBM Plex Mono' }} width={50} />
                <Tooltip content={<CT />} />
                <Bar dataKey="Revenue" radius={[0, 4, 4, 0]}>{scenarios.map((s, i) => <Cell key={i} fill={s.color} fillOpacity={0.5} />)}</Bar>
                <ReferenceLine x={latest.revenue} stroke={CL.slate} strokeDasharray="3 3" />
              </BarChart>
            </ResponsiveContainer>
          </Section>
        </>)}

        {/* ═══ PEERS ═══ */}
        {tab === 'peers' && (<>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider mr-2"><Users className="w-3 h-3 inline mr-1" />Peers:</span>
            {peerTickers.map(t => {
              const c = getCompanyData(t);
              return (
                <button key={t} onClick={() => setPeerTickers(prev => prev.filter(x => x !== t))} className={`flex items-center gap-1 px-2 py-1 text-[10px] mono font-bold border rounded-md transition-all ${t === ticker ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/15' : 'bg-white/3 text-slate-400 border-white/5 hover:bg-red-500/10 hover:text-red-400'}`}>
                  {c && getFlag(c.profile.country)}{t}<X className="w-2.5 h-2.5" />
                </button>
              );
            })}
            <button onClick={() => { const t = prompt('Add ticker:'); if (t && getCompanyData(t.toUpperCase())) setPeerTickers(prev => [...prev, t.toUpperCase()]); }} className="px-2 py-1 text-[10px] text-slate-500 border border-dashed border-white/8 hover:border-cyan-400/20 hover:text-cyan-400 rounded-md">+ Add</button>
          </div>
          <Section title="Peer Table" accent={CL.cyan}>
            <div className="overflow-x-auto"><table className="w-full text-[11px]">
              <thead><tr className="border-b border-white/5"><th className="text-left py-2 text-slate-500 w-24">Metric</th>{peerMetrics.map(p => <th key={p.ticker} className={`text-right py-2 mono px-3 font-bold ${p.ticker === ticker ? 'ac-pri' : 'text-slate-400'}`}>{p.ticker}</th>)}</tr></thead>
              <tbody>
                {[
                  { l: 'Revenue', fn: (p: typeof peerMetrics[0]) => fmtB(p.revenue) },
                  { l: 'Mkt Cap', fn: (p: typeof peerMetrics[0]) => fmtB(p.marketCap) },
                  { l: 'Gross %', fn: (p: typeof peerMetrics[0]) => fmtPct(p.grossMargin) },
                  { l: 'Net %', fn: (p: typeof peerMetrics[0]) => fmtPct(p.netMargin) },
                  { l: 'ROE', fn: (p: typeof peerMetrics[0]) => fmtPct(p.roe) },
                  { l: 'P/E', fn: (p: typeof peerMetrics[0]) => p.peRatio.toFixed(1) + 'x' },
                  { l: 'D/E', fn: (p: typeof peerMetrics[0]) => p.debtToEquity.toFixed(2) + 'x' },
                  { l: 'FCF Yld', fn: (p: typeof peerMetrics[0]) => fmtPct(p.fcfYield) },
                ].map(row => (
                  <tr key={row.l} className="trow border-b border-white/2">
                    <td className="py-1.5 text-slate-500">{row.l}</td>
                    {peerMetrics.map(p => <td key={p.ticker} className={`text-right py-1.5 mono px-3 ${p.ticker === ticker ? 'ac-pri font-semibold' : 'text-slate-300'}`}>{row.fn(p)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table></div>
          </Section>
          {/* Bubble scatter: ROE vs P/E */}
          <Section title="ROE vs P/E (Bubble = Mkt Cap)" accent={CL.violet}>
            <ResponsiveContainer width="100%" height={280}>
              <ScatterChart>
                <CartesianGrid strokeDasharray="2 2" stroke="rgba(255,255,255,0.02)" />
                <XAxis type="number" dataKey="x" name="ROE %" tick={{ fontSize: 9, fill: '#475569' }} label={{ value: 'ROE %', position: 'bottom', fontSize: 9, fill: '#475569' }} />
                <YAxis type="number" dataKey="y" name="P/E" tick={{ fontSize: 9, fill: '#475569' }} label={{ value: 'P/E', angle: -90, position: 'left', fontSize: 9, fill: '#475569' }} />
                <ZAxis type="number" dataKey="z" range={[100, 800]} />
                <Tooltip content={({ active, payload }) => active && payload?.[0] ? (
                  <div className="sf-3 tt px-3 py-2 text-[10px] rounded-lg">
                    <div className="font-bold text-white">{(payload[0].payload as typeof peerScatter[0]).name}</div>
                    <div className="text-slate-400">ROE: {(payload[0].payload as typeof peerScatter[0]).x.toFixed(1)}%</div>
                    <div className="text-slate-400">P/E: {(payload[0].payload as typeof peerScatter[0]).y.toFixed(1)}x</div>
                  </div>
                ) : null} />
                <Scatter data={peerScatter}>
                  {peerScatter.map((s, i) => <Cell key={i} fill={s.color} fillOpacity={0.6} />)}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </Section>
          <Section title="Radar" accent={CL.violet}>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={[
                { m: 'GM', ...Object.fromEntries(peerMetrics.map(p => [p.ticker, Math.min(p.grossMargin * 100, 100)])) },
                { m: 'Net%', ...Object.fromEntries(peerMetrics.map(p => [p.ticker, Math.max(p.netMargin * 200, 0)])) },
                { m: 'ROE', ...Object.fromEntries(peerMetrics.map(p => [p.ticker, Math.max(p.roe * 100, 0)])) },
                { m: 'Grow', ...Object.fromEntries(peerMetrics.map(p => [p.ticker, Math.max((p.revGrowth + 0.1) * 200, 0)])) },
                { m: 'FCF', ...Object.fromEntries(peerMetrics.map(p => [p.ticker, Math.max(p.fcfYield * 1500, 0)])) },
              ]}>
                <PolarGrid stroke="rgba(255,255,255,0.04)" />
                <PolarAngleAxis dataKey="m" tick={{ fontSize: 9, fill: '#94a3b8' }} />
                {peerMetrics.map((p, i) => (
                  <Radar key={p.ticker} name={p.ticker} dataKey={p.ticker} stroke={SEG_CL[i % SEG_CL.length]} fill={SEG_CL[i % SEG_CL.length]} fillOpacity={p.ticker === ticker ? 0.12 : 0.02} strokeWidth={p.ticker === ticker ? 2 : 1} />
                ))}
                <Legend iconSize={6} wrapperStyle={{ fontSize: 10 }} />
              </RadarChart>
            </ResponsiveContainer>
          </Section>
        </>)}

        {/* ═══ INDICES ═══ */}
        {tab === 'indices' && (<>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ALL_INDICES.map(idx => (
              <div key={idx.ticker} className="index-card p-4 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {getFlag(idx.country)}
                      <span className="text-white font-bold" style={{ fontFamily: 'Space Grotesk' }}>{idx.name}</span>
                    </div>
                    <span className="text-[10px] mono text-slate-500">{idx.ticker}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold mono text-white">{idx.value.toLocaleString()}</div>
                    <Delta value={idx.change1d / 100} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[10px] mb-3">
                  <div className="text-center sf-2 border border-white/3 p-2 rounded"><div className="text-slate-500">1D</div><div className={`mono font-bold ${idx.change1d > 0 ? 'text-emerald-400' : 'text-red-400'}`}>{idx.change1d > 0 ? '+' : ''}{idx.change1d}%</div></div>
                  <div className="text-center sf-2 border border-white/3 p-2 rounded"><div className="text-slate-500">YTD</div><div className={`mono font-bold ${idx.changeYtd > 0 ? 'text-emerald-400' : 'text-red-400'}`}>{idx.changeYtd > 0 ? '+' : ''}{idx.changeYtd}%</div></div>
                  <div className="text-center sf-2 border border-white/3 p-2 rounded"><div className="text-slate-500">P/E</div><div className="mono font-bold text-white">{idx.pe}x</div></div>
                </div>
                <ResponsiveContainer width="100%" height={100}>
                  <AreaChart data={idx.history.slice(-24)}>
                    <Area type="monotone" dataKey="value" stroke={CL.cyan} fill={CL.cyan} fillOpacity={0.06} strokeWidth={1.5} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ))}
          </div>

          {/* NIFTY50 Constituents */}
          <Section title="NIFTY 50 Constituents" accent={CL.amber} badge={`${ALL_INDICES[0].constituents.length} stocks`}>
            <div className="overflow-x-auto"><table className="w-full text-[11px]">
              <thead><tr className="border-b border-white/5">
                {['', 'Ticker', 'Name', 'Weight %', 'Sector'].map(h => <th key={h} className="text-left py-2 text-slate-500 font-semibold px-2">{h}</th>)}
              </tr></thead>
              <tbody>
                {ALL_INDICES[0].constituents.sort((a, b) => b.weight - a.weight).map(c => (
                  <tr key={c.ticker} className="trow border-b border-white/2 cursor-pointer" onClick={() => { if (getCompanyData(c.ticker)) { selectCompany(c.ticker); setTab('overview'); } }}>
                    <td className="py-1.5 px-2"><span className="flag-in" /></td>
                    <td className="py-1.5 px-2 mono font-bold ac-pri">{c.ticker}</td>
                    <td className="py-1.5 px-2 text-white">{c.name}</td>
                    <td className="py-1.5 px-2">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden"><div className="h-full rounded-full bg-cyan-400/40" style={{ width: `${c.weight * 8}%` }} /></div>
                        <span className="mono text-slate-400 w-10 text-right">{c.weight}%</span>
                      </div>
                    </td>
                    <td className="py-1.5 px-2 text-slate-500">{c.sector}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </Section>
        </>)}

        {/* ═══ SCREENER ═══ */}
        {tab === 'screener' && (<>
          <Section title="Sector Map" accent={CL.cyan}>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {sectorHeatmap.map((s, i) => (
                <button key={s.sector} onClick={() => setScreenerSector(screenerSector === s.sector ? '' : s.sector)} className={`sector-block p-3 border text-left rounded-md ${screenerSector === s.sector ? 'border-cyan-400/25 bg-cyan-400/5' : 'border-white/3 sf-2'}`}>
                  <div className="text-[10px] font-bold text-white truncate">{s.sector}</div>
                  <div className="text-[9px] text-slate-500 mt-0.5">{s.count} companies</div>
                  <div className="text-xs font-bold mono mt-1" style={{ color: SEG_CL[i % SEG_CL.length] }}>{fmtB(s.totalMC)}</div>
                </button>
              ))}
            </div>
          </Section>
          {watchlist.length > 0 && (
            <Section title="Watchlist" accent={CL.amber} badge={`${watchlist.length}`}>
              <div className="flex flex-wrap gap-2">
                {watchlist.map(t => { const c = getCompanyData(t); if (!c) return null; return (
                  <button key={t} onClick={() => { selectCompany(t); setTab('overview'); }} className="watchlist-badge flex items-center gap-3 px-3 py-2 rounded-md">
                    {getFlag(c.profile.country)}
                    <div><div className="text-[10px] mono font-bold text-amber-400">{t}</div><div className="text-[9px] text-slate-500 truncate max-w-[100px]">{c.profile.name}</div></div>
                  </button>
                ); })}
              </div>
            </Section>
          )}
          <div className="flex items-center gap-3 flex-wrap">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select value={screenerSector} onChange={e => setScreenerSector(e.target.value)} className="cmd-box px-2 py-1.5 text-[11px]">
              <option value="">All Sectors</option>
              {getAllSectors().map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={screenerCountry} onChange={e => setScreenerCountry(e.target.value)} className="cmd-box px-2 py-1.5 text-[11px]">
              <option value="">All Countries</option>
              {getAllCountries().map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <button onClick={() => setScreenerSort(screenerSort === 'marketCap' ? 'name' : screenerSort === 'name' ? 'ticker' : 'marketCap')} className="flex items-center gap-1 cmd-box px-2 py-1.5 text-[11px] text-slate-400">
              <ChevronsUpDown className="w-3 h-3" />Sort: {screenerSort === 'marketCap' ? 'MCap' : screenerSort === 'name' ? 'Name' : 'Ticker'}
            </button>
            <span className="text-[10px] mono text-slate-500">{screenerResults.length} results</span>
          </div>
          <Section title="Screener" accent={CL.emerald} badge={screenerResults.length + ''}>
            <div className="overflow-x-auto"><table className="w-full text-[11px]">
              <thead><tr className="border-b border-white/5">
                {['', '★', 'Ticker', 'Name', 'Sector', 'Country', 'Exch.', 'MCap'].map(h => <th key={h} className="text-left py-2 text-slate-500 px-2 whitespace-nowrap">{h}</th>)}
              </tr></thead>
              <tbody>
                {screenerResults.slice(0, 100).map(c => (
                  <tr key={c.ticker} className="trow border-b border-white/2 cursor-pointer" onClick={() => { selectCompany(c.ticker); setTab('overview'); }}>
                    <td className="py-1.5 px-2">{getFlag(c.country)}</td>
                    <td className="py-1.5 px-1"><button onClick={e => { e.stopPropagation(); toggleWatchlist(c.ticker); }} className={`star-btn ${watchlist.includes(c.ticker) ? 'active' : 'text-slate-700 hover:text-amber-400'}`}><Bookmark className="w-3 h-3" fill={watchlist.includes(c.ticker) ? 'currentColor' : 'none'} /></button></td>
                    <td className="py-1.5 px-2 mono font-bold ac-pri">{c.ticker}</td>
                    <td className="py-1.5 px-2 text-white max-w-[180px] truncate">{c.name}</td>
                    <td className="py-1.5 px-2 text-slate-400">{c.sector}</td>
                    <td className="py-1.5 px-2 text-slate-500">{c.country}</td>
                    <td className="py-1.5 px-2 mono text-slate-500">{c.exchange}</td>
                    <td className="py-1.5 px-2 mono text-slate-300 font-semibold">{fmtB(c.marketCap)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </Section>
        </>)}
      </main>

      <footer className="sf-1 border-t border-white/3 mt-8">
        <div className="max-w-[1920px] mx-auto px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[9px] text-slate-600">
          <div className="flex items-center gap-2">
            <div className="w-1 h-3 bg-cyan-400 rounded-sm" />
            <span className="font-bold tracking-wider" style={{ fontFamily: 'Space Grotesk' }}>MERIDIAN FP&A™</span>
          </div>
          <div className="flex items-center gap-4 mono flex-wrap">
            <span><Database className="w-3 h-3 inline mr-1" />{getCompanyCount().toLocaleString()} cos</span>
            <span><span className="flag-in" />{indianCt} Indian</span>
            <span><Layers className="w-3 h-3 inline mr-1" />{getAllSectors().length} sectors</span>
            <span><Globe className="w-3 h-3 inline mr-1" />{getAllCountries().length} countries</span>
            <span><Clock className="w-3 h-3 inline mr-1" />FY2020–24</span>
            <span className="text-slate-700">|</span>
            <span>APIs: Yahoo Finance · Alpha Vantage · Screener.in</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
