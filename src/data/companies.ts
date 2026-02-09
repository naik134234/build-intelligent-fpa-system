// ═══════════════════════════════════════════════════════════════
// MERIDIAN FP&A™ — 2500+ Company Universe
// Hand-crafted Indian + US companies + Procedural generation
// ═══════════════════════════════════════════════════════════════

export interface CompanyProfile {
  ticker: string;
  name: string;
  sector: string;
  industry: string;
  country: string;
  exchange: string;
  currency: string;
  marketCap: number;
  employees: number;
  beta: number;
  founded: number;
  ceo: string;
  hq: string;
}

export interface FinancialYear {
  year: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  rnd: number;
  sga: number;
  da: number;
  operatingIncome: number;
  interestExpense: number;
  taxExpense: number;
  netIncome: number;
  eps: number;
  sharesOutstanding: number;
  cash: number;
  accountsReceivable: number;
  inventory: number;
  totalCurrentAssets: number;
  ppe: number;
  totalAssets: number;
  accountsPayable: number;
  shortTermDebt: number;
  totalCurrentLiabilities: number;
  longTermDebt: number;
  totalLiabilities: number;
  totalEquity: number;
  operatingCashFlow: number;
  capex: number;
  freeCashFlow: number;
  dividendsPaid: number;
  stockBuybacks: number;
  stockPrice: number;
  marketCap: number;
  segments?: Record<string, number>;
}

export interface CompanyData {
  profile: CompanyProfile;
  historicalData: FinancialYear[];
}

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SectorProfile {
  sector: string;
  industries: string[];
  avgGrossMargin: number;
  avgOpMargin: number;
  avgGrowth: number;
  rndPct: number;
  sgaPct: number;
  capexPct: number;
  debtRatio: number;
  dividendPct: number;
  peRange: [number, number];
  betaRange: [number, number];
}

const SECTORS: SectorProfile[] = [
  { sector: 'Technology', industries: ['Software—Infrastructure','Software—Application','Semiconductors','Consumer Electronics','IT Services','Cloud Computing','Cybersecurity','Electronic Components','Data Analytics','AI/Machine Learning'], avgGrossMargin: 0.65, avgOpMargin: 0.25, avgGrowth: 0.14, rndPct: 0.15, sgaPct: 0.20, capexPct: 0.06, debtRatio: 0.3, dividendPct: 0.15, peRange: [22,45], betaRange: [0.9,1.6] },
  { sector: 'Healthcare', industries: ['Pharmaceuticals','Biotechnology','Medical Devices','Healthcare Plans','Drug Manufacturers','Diagnostics','Healthcare IT','Hospitals','Medical Instruments','Generic Drugs'], avgGrossMargin: 0.60, avgOpMargin: 0.18, avgGrowth: 0.10, rndPct: 0.14, sgaPct: 0.22, capexPct: 0.05, debtRatio: 0.35, dividendPct: 0.25, peRange: [18,35], betaRange: [0.6,1.2] },
  { sector: 'Financial Services', industries: ['Diversified Banks','Investment Banking','Insurance—Life','Insurance—Property','Asset Management','Capital Markets','Regional Banks','Credit Services','Financial Data','Fintech'], avgGrossMargin: 0.95, avgOpMargin: 0.30, avgGrowth: 0.08, rndPct: 0, sgaPct: 0.55, capexPct: 0.02, debtRatio: 0.85, dividendPct: 0.35, peRange: [10,20], betaRange: [0.8,1.4] },
  { sector: 'Consumer Discretionary', industries: ['Auto Manufacturers','Restaurants','Apparel','Home Improvement','E-Commerce','Luxury Goods','Leisure','Hotels & Resorts','Specialty Retail','Media & Entertainment'], avgGrossMargin: 0.40, avgOpMargin: 0.12, avgGrowth: 0.08, rndPct: 0.03, sgaPct: 0.22, capexPct: 0.06, debtRatio: 0.45, dividendPct: 0.20, peRange: [15,30], betaRange: [1.0,1.5] },
  { sector: 'Consumer Staples', industries: ['Beverages—Alcoholic','Beverages—Non-Alcoholic','Packaged Foods','Household Products','Personal Products','Tobacco','Farm Products','Confectioners','Food Distribution','Discount Stores'], avgGrossMargin: 0.42, avgOpMargin: 0.16, avgGrowth: 0.05, rndPct: 0.02, sgaPct: 0.20, capexPct: 0.05, debtRatio: 0.50, dividendPct: 0.55, peRange: [18,28], betaRange: [0.4,0.8] },
  { sector: 'Industrials', industries: ['Aerospace & Defense','Industrial Conglomerates','Machinery','Electrical Equipment','Rail Transportation','Airlines','Construction','Waste Management','Building Products','Logistics'], avgGrossMargin: 0.32, avgOpMargin: 0.13, avgGrowth: 0.06, rndPct: 0.04, sgaPct: 0.15, capexPct: 0.06, debtRatio: 0.45, dividendPct: 0.30, peRange: [16,28], betaRange: [0.8,1.3] },
  { sector: 'Energy', industries: ['Oil & Gas Integrated','Oil & Gas E&P','Oil Refining','Oil Equipment','Natural Gas','Renewable Energy','Solar','Wind Energy','Nuclear','Energy Storage'], avgGrossMargin: 0.35, avgOpMargin: 0.15, avgGrowth: 0.04, rndPct: 0.01, sgaPct: 0.08, capexPct: 0.15, debtRatio: 0.40, dividendPct: 0.45, peRange: [8,18], betaRange: [0.8,1.6] },
  { sector: 'Materials', industries: ['Chemicals','Steel','Gold Mining','Copper','Aluminum','Paper & Forest','Building Materials','Fertilizers','Specialty Chemicals','Industrial Gases'], avgGrossMargin: 0.30, avgOpMargin: 0.14, avgGrowth: 0.05, rndPct: 0.02, sgaPct: 0.10, capexPct: 0.10, debtRatio: 0.40, dividendPct: 0.35, peRange: [12,22], betaRange: [0.9,1.4] },
  { sector: 'Real Estate', industries: ['REIT—Retail','REIT—Industrial','REIT—Office','REIT—Healthcare','REIT—Residential','Real Estate Services','Property Development','Real Estate Management','REIT—Data Center','REIT—Diversified'], avgGrossMargin: 0.55, avgOpMargin: 0.25, avgGrowth: 0.06, rndPct: 0, sgaPct: 0.12, capexPct: 0.15, debtRatio: 0.55, dividendPct: 0.70, peRange: [20,35], betaRange: [0.5,1.0] },
  { sector: 'Utilities', industries: ['Electric Utilities','Gas Utilities','Water Utilities','Renewable Utilities','Multi-Utilities','Nuclear Power','Power Generation','Energy Transmission','Distributed Energy','Utility Services'], avgGrossMargin: 0.40, avgOpMargin: 0.18, avgGrowth: 0.04, rndPct: 0, sgaPct: 0.10, capexPct: 0.18, debtRatio: 0.60, dividendPct: 0.65, peRange: [16,24], betaRange: [0.3,0.7] },
  { sector: 'Communication Services', industries: ['Telecom Services','Media','Interactive Media','Entertainment','Publishing','Broadcasting','Cable Television','Advertising','Gaming','Social Media'], avgGrossMargin: 0.55, avgOpMargin: 0.20, avgGrowth: 0.07, rndPct: 0.08, sgaPct: 0.18, capexPct: 0.12, debtRatio: 0.45, dividendPct: 0.25, peRange: [14,28], betaRange: [0.7,1.3] },
];

interface CountryDef { country: string; exchange: string; currency: string; weight: number; cities: string[] }

const COUNTRIES: CountryDef[] = [
  { country: 'United States', exchange: 'NYSE', currency: 'USD', weight: 30, cities: ['New York','San Francisco','Seattle','Austin','Chicago','Boston','Los Angeles','Dallas','Atlanta','Denver'] },
  { country: 'United States', exchange: 'NASDAQ', currency: 'USD', weight: 12, cities: ['San Jose','Palo Alto','Redmond','Mountain View','Cupertino','Santa Clara'] },
  { country: 'India', exchange: 'NSE', currency: 'INR', weight: 10, cities: ['Mumbai','Bangalore','Delhi','Hyderabad','Pune','Chennai','Kolkata','Ahmedabad','Noida','Gurugram'] },
  { country: 'India', exchange: 'BSE', currency: 'INR', weight: 6, cities: ['Mumbai','Bangalore','Delhi','Hyderabad','Pune','Chennai','Kolkata','Jaipur'] },
  { country: 'United Kingdom', exchange: 'LSE', currency: 'GBP', weight: 5, cities: ['London','Edinburgh','Manchester','Birmingham','Cambridge'] },
  { country: 'Japan', exchange: 'TSE', currency: 'JPY', weight: 4, cities: ['Tokyo','Osaka','Nagoya','Kyoto','Yokohama'] },
  { country: 'China', exchange: 'SSE', currency: 'CNY', weight: 5, cities: ['Beijing','Shanghai','Shenzhen','Hangzhou','Guangzhou'] },
  { country: 'Germany', exchange: 'FRA', currency: 'EUR', weight: 3, cities: ['Munich','Frankfurt','Berlin','Hamburg','Stuttgart'] },
  { country: 'France', exchange: 'PAR', currency: 'EUR', weight: 3, cities: ['Paris','Lyon','Toulouse','Marseille'] },
  { country: 'Canada', exchange: 'TSX', currency: 'CAD', weight: 3, cities: ['Toronto','Vancouver','Montreal','Calgary'] },
  { country: 'South Korea', exchange: 'KRX', currency: 'KRW', weight: 3, cities: ['Seoul','Suwon','Incheon','Daejeon'] },
  { country: 'Australia', exchange: 'ASX', currency: 'AUD', weight: 2, cities: ['Sydney','Melbourne','Perth','Brisbane'] },
  { country: 'Switzerland', exchange: 'SIX', currency: 'CHF', weight: 2, cities: ['Zurich','Basel','Geneva','Bern'] },
  { country: 'Netherlands', exchange: 'AMS', currency: 'EUR', weight: 2, cities: ['Amsterdam','Rotterdam','Eindhoven'] },
  { country: 'Brazil', exchange: 'B3', currency: 'BRL', weight: 2, cities: ['São Paulo','Rio de Janeiro','Brasília'] },
  { country: 'Taiwan', exchange: 'TWSE', currency: 'TWD', weight: 2, cities: ['Taipei','Hsinchu','Taichung'] },
  { country: 'Sweden', exchange: 'OMX', currency: 'SEK', weight: 1, cities: ['Stockholm','Gothenburg'] },
  { country: 'Singapore', exchange: 'SGX', currency: 'SGD', weight: 1, cities: ['Singapore'] },
  { country: 'Israel', exchange: 'TASE', currency: 'ILS', weight: 1, cities: ['Tel Aviv','Haifa'] },
  { country: 'UAE', exchange: 'DFM', currency: 'AED', weight: 1, cities: ['Dubai','Abu Dhabi'] },
  { country: 'Saudi Arabia', exchange: 'TADAWUL', currency: 'SAR', weight: 1, cities: ['Riyadh','Jeddah'] },
  { country: 'Indonesia', exchange: 'IDX', currency: 'IDR', weight: 1, cities: ['Jakarta','Surabaya'] },
];

const PREFIXES = ['Apex','Atlas','Aurora','Beacon','Cascade','Cipher','Cobalt','Cortex','Crest','Dynamo','Echo','Ember','Forge','Frontier','Genesis','Granite','Helix','Horizon','Impulse','Ionic','Jade','Kinetic','Lumen','Lyric','Meridian','Nexus','Nova','Omega','Onyx','Orbit','Paladin','Pinnacle','Prism','Pulse','Quantum','Radiant','Raven','Sage','Sierra','Solace','Spark','Sterling','Summit','Synapse','Titan','Unity','Vanguard','Vertex','Vista','Zenith','Aether','Blaze','Carbon','Delta','Falcon','Glacier','Harbor','Ignite','Jupiter','Keystone','Legion','Matrix','Neptune','Oasis','Phoenix','Quest','Ripple','Sentinel','Thunder','Umbra','Valor','Wavelength','Xenon','Yield','Zephyr','Aegis','Bolt','Citadel','Drift','Equinox','Flux','Grid','Halo','Inferno','Kite','Lunar','Magnet','Nimbus','Oxide','Paragon','Quasar','Ridge','Stratos','Tidal','Uplink','Vortex','Warp','Axon','Bridge','Coral','Dawn','Epoch','Fuse','Glyph','Hyper','Iron','Jet'];
const SUFFIXES = ['Systems','Technologies','Group','Corp','Holdings','Global','Solutions','Industries','Partners','Capital','Dynamics','Ventures','Networks','Labs','Scientific','Therapeutics','Pharma','Energy','Resources','Financial','Analytics','Digital','Biotech','Semiconductor','Aerospace','Materials','Platforms','Health','Robotics','AI','Innovations','Services','Enterprises','International','Limited','Inc','Co','Tech','Medical','Power','Data','Cloud','Logic','Ware','Works','Micro','Macro','Biosystems','Genomics','Fusion'];
const CEOS = ['James Mitchell','Sarah Chen','Michael Rodriguez','Emily Watson','David Kim','Jennifer Lee','Robert Singh','Maria Garcia','Thomas Anderson','Lisa Park','Christopher Brown','Amanda Taylor','Daniel Wright','Rachel Moore','William Chang','Karen Schmidt','Alexander Petrov','Sophia Müller','Marcus Johnson','Catherine Liu','Andrew Yamamoto','Victoria Santos','Patrick O\'Brien','Diana Nakamura','George Ivanov','Helena Johansson','Samuel Okafor','Natasha Williams','Benjamin Cruz','Olivia Thompson','Rajesh Kumar','Priya Sharma','Amit Patel','Sneha Reddy','Vikram Mehta','Anita Desai','Suresh Iyer','Kavita Nair'];

// helper to build 5yr data from growth patterns
function mkYears(base: { rev: number; gm: number; om: number; nm: number; da: number; rnd: number; sga: number; ie: number; tr: number; ca: number; ta: number; cl: number; tl: number; eq: number; ltd: number; std: number; cash: number; ar: number; inv: number; ap: number; ppe: number; ocf: number; cx: number; div: number; bb: number; sp: number; mc: number; so: number; segs?: Record<string, number> }, growths: number[]): FinancialYear[] {
  const out: FinancialYear[] = [];
  let rev = base.rev;
  for (let i = 0; i < 5; i++) {
    const g = i === 0 ? 1 : 1 + growths[i - 1];
    rev = Math.round(i === 0 ? rev : rev * g);
    const gp = Math.round(rev * base.gm * (1 + (i - 2) * 0.005));
    const cogs = rev - gp;
    const rnd = Math.round(rev * base.rnd);
    const sga = Math.round(rev * base.sga);
    const da = Math.round(rev * base.da);
    const oi = Math.round(rev * base.om * (1 + (i - 2) * 0.008));
    const ie = Math.round(base.ie * (1 + i * 0.02));
    const ebt = oi - ie;
    const tax = Math.round(Math.max(0, ebt * base.tr));
    const ni = ebt - tax;
    const eps = +(ni / base.so).toFixed(2);
    const ta = Math.round(base.ta * Math.pow(1 + growths[Math.min(i, 3)] * 0.7, i));
    const eq = Math.round(base.eq * Math.pow(1 + growths[Math.min(i, 3)] * 0.5, i));
    const tl = ta - eq;
    const ltd = Math.round(base.ltd * (1 + i * 0.03));
    const std = Math.round(base.std * (1 + i * 0.02));
    const cash = Math.round(base.cash * (1 + i * 0.08));
    const ar = Math.round(rev * (base.ar / base.rev));
    const inv = Math.round(rev * (base.inv / base.rev));
    const tca = Math.round(base.ca * Math.pow(1 + growths[Math.min(i, 3)] * 0.6, i));
    const ppe = Math.round(base.ppe * (1 + i * 0.06));
    const ap = Math.round(rev * (base.ap / base.rev));
    const tcl = Math.round(base.cl * Math.pow(1 + growths[Math.min(i, 3)] * 0.5, i));
    const ocf = Math.round(base.ocf * Math.pow(1 + growths[Math.min(i, 3)] * 0.8, i));
    const cx = Math.round(base.cx * (1 + i * 0.05));
    const fcf = ocf - cx;
    const div = Math.round(base.div * (1 + i * 0.04));
    const bb = Math.round(base.bb * (1 + i * 0.02));
    const mc = Math.round(base.mc * Math.pow(1 + growths[Math.min(i, 3)] * 1.2, i));
    const sp = +(mc / base.so).toFixed(2);
    const segs = base.segs ? Object.fromEntries(Object.entries(base.segs).map(([k, v]) => [k, Math.round(v * Math.pow(g, i))])) : undefined;
    out.push({ year: 2020 + i, revenue: rev, cogs, grossProfit: gp, rnd, sga, da, operatingIncome: oi, interestExpense: ie, taxExpense: tax, netIncome: ni, eps, sharesOutstanding: base.so, cash, accountsReceivable: ar, inventory: inv, totalCurrentAssets: tca, ppe, totalAssets: ta, accountsPayable: ap, shortTermDebt: std, totalCurrentLiabilities: tcl, longTermDebt: ltd, totalLiabilities: tl, totalEquity: eq, operatingCashFlow: ocf, capex: cx, freeCashFlow: fcf, dividendsPaid: div, stockBuybacks: bb, stockPrice: sp, marketCap: mc, segments: segs });
  }
  return out;
}

function getRealCompanies(): Record<string, CompanyData> {
  const companies: Record<string, CompanyData> = {};

  // ═══ US COMPANIES ═══
  companies['AAPL'] = {
    profile: { ticker: 'AAPL', name: 'Apple Inc.', sector: 'Technology', industry: 'Consumer Electronics', country: 'United States', exchange: 'NASDAQ', currency: 'USD', marketCap: 3730000, employees: 161000, beta: 1.24, founded: 1976, ceo: 'Tim Cook', hq: 'Cupertino, CA' },
    historicalData: [
      { year: 2020, revenue: 274515, cogs: 169559, grossProfit: 104956, rnd: 18752, sga: 19916, da: 11056, operatingIncome: 66288, interestExpense: 2873, taxExpense: 9680, netIncome: 57411, eps: 3.28, sharesOutstanding: 17528, cash: 38016, accountsReceivable: 16120, inventory: 4061, totalCurrentAssets: 143713, ppe: 36766, totalAssets: 323888, accountsPayable: 42296, shortTermDebt: 13769, totalCurrentLiabilities: 105392, longTermDebt: 98667, totalLiabilities: 258549, totalEquity: 65339, operatingCashFlow: 80674, capex: 7309, freeCashFlow: 73365, dividendsPaid: 14081, stockBuybacks: 72358, stockPrice: 132.69, marketCap: 2255000, segments: { iPhone: 137781, Services: 53768, Mac: 28622, Wearables: 30620, iPad: 23724 } },
      { year: 2021, revenue: 365817, cogs: 212981, grossProfit: 152836, rnd: 21914, sga: 21973, da: 11284, operatingIncome: 108949, interestExpense: 2645, taxExpense: 14527, netIncome: 94680, eps: 5.61, sharesOutstanding: 16865, cash: 34940, accountsReceivable: 26278, inventory: 6580, totalCurrentAssets: 134836, ppe: 39440, totalAssets: 351002, accountsPayable: 54763, shortTermDebt: 15613, totalCurrentLiabilities: 125481, longTermDebt: 109106, totalLiabilities: 287912, totalEquity: 63090, operatingCashFlow: 104038, capex: 11085, freeCashFlow: 92953, dividendsPaid: 14467, stockBuybacks: 85502, stockPrice: 177.57, marketCap: 2913000, segments: { iPhone: 191973, Services: 68425, Mac: 35190, Wearables: 38367, iPad: 31862 } },
      { year: 2022, revenue: 394328, cogs: 223546, grossProfit: 170782, rnd: 26251, sga: 25094, da: 11104, operatingIncome: 119437, interestExpense: 2931, taxExpense: 19300, netIncome: 99803, eps: 6.11, sharesOutstanding: 16326, cash: 23646, accountsReceivable: 28184, inventory: 4946, totalCurrentAssets: 135405, ppe: 42117, totalAssets: 352755, accountsPayable: 64115, shortTermDebt: 21110, totalCurrentLiabilities: 153982, longTermDebt: 98959, totalLiabilities: 302083, totalEquity: 50672, operatingCashFlow: 122151, capex: 10708, freeCashFlow: 111443, dividendsPaid: 14841, stockBuybacks: 89402, stockPrice: 129.93, marketCap: 2066000, segments: { iPhone: 205489, Services: 78129, Mac: 40177, Wearables: 41241, iPad: 29292 } },
      { year: 2023, revenue: 383285, cogs: 214137, grossProfit: 169148, rnd: 29915, sga: 24932, da: 11519, operatingIncome: 114301, interestExpense: 3933, taxExpense: 16741, netIncome: 96995, eps: 6.13, sharesOutstanding: 15813, cash: 29965, accountsReceivable: 29508, inventory: 6331, totalCurrentAssets: 143566, ppe: 43715, totalAssets: 352583, accountsPayable: 62611, shortTermDebt: 15807, totalCurrentLiabilities: 145308, longTermDebt: 95281, totalLiabilities: 290437, totalEquity: 62146, operatingCashFlow: 110543, capex: 10959, freeCashFlow: 99584, dividendsPaid: 15025, stockBuybacks: 77550, stockPrice: 192.53, marketCap: 2990000, segments: { iPhone: 200583, Services: 85200, Mac: 29357, Wearables: 39845, iPad: 28300 } },
      { year: 2024, revenue: 391035, cogs: 210352, grossProfit: 180683, rnd: 31370, sga: 26146, da: 11445, operatingIncome: 123432, interestExpense: 3190, taxExpense: 18314, netIncome: 105468, eps: 6.97, sharesOutstanding: 15115, cash: 30299, accountsReceivable: 32342, inventory: 7286, totalCurrentAssets: 152777, ppe: 45680, totalAssets: 364827, accountsPayable: 68960, shortTermDebt: 20291, totalCurrentLiabilities: 176310, longTermDebt: 85750, totalLiabilities: 308375, totalEquity: 56452, operatingCashFlow: 118254, capex: 9959, freeCashFlow: 108295, dividendsPaid: 15234, stockBuybacks: 94949, stockPrice: 243.85, marketCap: 3730000, segments: { iPhone: 201183, Services: 96169, Mac: 30748, Wearables: 37050, iPad: 25885 } },
    ]
  };

  companies['MSFT'] = {
    profile: { ticker: 'MSFT', name: 'Microsoft Corporation', sector: 'Technology', industry: 'Software—Infrastructure', country: 'United States', exchange: 'NASDAQ', currency: 'USD', marketCap: 3200000, employees: 228000, beta: 0.89, founded: 1975, ceo: 'Satya Nadella', hq: 'Redmond, WA' },
    historicalData: mkYears({ rev: 143015, gm: 0.678, om: 0.37, nm: 0.31, da: 0.075, rnd: 0.13, sga: 0.16, ie: 2500, tr: 0.17, ca: 181915, ta: 301311, cl: 72310, tl: 183007, eq: 118304, ltd: 59578, std: 3749, cash: 13576, ar: 32011, inv: 1895, ap: 12530, ppe: 44151, ocf: 60675, cx: 15441, div: 15137, bb: 22968, sp: 222.42, mc: 1681000, so: 7600, segs: { Productivity: 46398, Cloud: 48366, Computing: 48251 } }, [0.175, 0.18, 0.07, 0.157])
  };

  companies['GOOGL'] = {
    profile: { ticker: 'GOOGL', name: 'Alphabet Inc.', sector: 'Technology', industry: 'Internet Content & Information', country: 'United States', exchange: 'NASDAQ', currency: 'USD', marketCap: 2100000, employees: 182502, beta: 1.06, founded: 1998, ceo: 'Sundar Pichai', hq: 'Mountain View, CA' },
    historicalData: mkYears({ rev: 182527, gm: 0.536, om: 0.226, nm: 0.22, da: 0.06, rnd: 0.15, sga: 0.10, ie: 200, tr: 0.15, ca: 174296, ta: 319616, cl: 56834, tl: 97072, eq: 222544, ltd: 13932, std: 0, cash: 26465, ar: 30930, inv: 728, ap: 5589, ppe: 84749, ocf: 65124, cx: 22281, div: 0, bb: 31149, sp: 87.62, mc: 1185000, so: 12600, segs: { Advertising: 146924, Cloud: 13059, Other: 22544 } }, [0.41, 0.098, 0.087, 0.139])
  };

  companies['NVDA'] = {
    profile: { ticker: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology', industry: 'Semiconductors', country: 'United States', exchange: 'NASDAQ', currency: 'USD', marketCap: 3400000, employees: 36000, beta: 1.67, founded: 1993, ceo: 'Jensen Huang', hq: 'Santa Clara, CA' },
    historicalData: mkYears({ rev: 10918, gm: 0.62, om: 0.26, nm: 0.256, da: 0.05, rnd: 0.26, sga: 0.10, ie: 200, tr: 0.10, ca: 16055, ta: 28791, cl: 4400, tl: 13105, eq: 15686, ltd: 5964, std: 999, cash: 10896, ar: 2429, inv: 1826, ap: 1148, ppe: 2149, ocf: 5822, cx: 489, div: 395, bb: 8200, sp: 13.07, mc: 328000, so: 24780, segs: { Gaming: 7759, Datacenter: 3159 } }, [0.527, 0.617, 1.259, 1.142])
  };

  companies['AMZN'] = {
    profile: { ticker: 'AMZN', name: 'Amazon.com Inc.', sector: 'Technology', industry: 'Internet Retail', country: 'United States', exchange: 'NASDAQ', currency: 'USD', marketCap: 2080000, employees: 1551000, beta: 1.15, founded: 1994, ceo: 'Andy Jassy', hq: 'Seattle, WA' },
    historicalData: mkYears({ rev: 386064, gm: 0.396, om: 0.059, nm: 0.055, da: 0.065, rnd: 0.11, sga: 0.07, ie: 2000, tr: 0.13, ca: 132733, ta: 321195, cl: 126385, tl: 227791, eq: 93404, ltd: 31816, std: 1155, cash: 42377, ar: 24542, inv: 23795, ap: 72539, ppe: 113114, ocf: 66064, cx: 40140, div: 0, bb: 0, sp: 162.85, mc: 1634000, so: 10500, segs: { Retail: 236282, International: 104412, AWS: 45370 } }, [0.217, 0.094, 0.118, 0.110])
  };

  // ═══ INDIAN COMPANIES (Hand-crafted realistic data in $M equivalents) ═══

  companies['TCS'] = {
    profile: { ticker: 'TCS', name: 'Tata Consultancy Services', sector: 'Technology', industry: 'IT Services', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 186000, employees: 601546, beta: 0.56, founded: 1968, ceo: 'K Krithivasan', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 22174, gm: 0.505, om: 0.265, nm: 0.205, da: 0.025, rnd: 0.02, sga: 0.10, ie: 50, tr: 0.255, ca: 15200, ta: 23500, cl: 9100, tl: 11800, eq: 11700, ltd: 300, std: 200, cash: 5200, ar: 6100, inv: 0, ap: 2500, ppe: 2800, ocf: 5500, cx: 700, div: 4200, bb: 2200, sp: 50.8, mc: 150000, so: 3660, segs: { 'Banking & Finance': 7760, 'Retail': 3326, 'Telecom': 3770, 'Manufacturing': 4430, 'Life Sciences': 2888 } }, [0.04, 0.155, 0.069, 0.038])
  };

  companies['INFY'] = {
    profile: { ticker: 'INFY', name: 'Infosys Limited', sector: 'Technology', industry: 'IT Services', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 92000, employees: 317240, beta: 0.72, founded: 1981, ceo: 'Salil Parekh', hq: 'Bangalore' },
    historicalData: mkYears({ rev: 13561, gm: 0.48, om: 0.245, nm: 0.185, da: 0.025, rnd: 0.03, sga: 0.12, ie: 30, tr: 0.26, ca: 9800, ta: 16400, cl: 6200, tl: 8000, eq: 8400, ltd: 250, std: 150, cash: 3800, ar: 4100, inv: 0, ap: 1800, ppe: 2100, ocf: 3200, cx: 550, div: 2800, bb: 1300, sp: 21.8, mc: 72000, so: 4150, segs: { 'Financial Services': 4069, 'Retail': 2035, 'Communication': 1763, 'Energy': 1627, 'Manufacturing': 2170, 'Others': 1897 } }, [0.073, 0.215, 0.082, 0.014])
  };

  companies['RELIANCE'] = {
    profile: { ticker: 'RELIANCE', name: 'Reliance Industries Ltd', sector: 'Energy', industry: 'Oil & Gas Integrated', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 250000, employees: 389414, beta: 0.82, founded: 1966, ceo: 'Mukesh Ambani', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 63204, gm: 0.32, om: 0.125, nm: 0.085, da: 0.04, rnd: 0.005, sga: 0.06, ie: 2100, tr: 0.25, ca: 42000, ta: 125000, cl: 35000, tl: 78000, eq: 47000, ltd: 24000, std: 5000, cash: 8500, ar: 7800, inv: 15200, ap: 12000, ppe: 52000, ocf: 10200, cx: 7500, div: 1500, bb: 0, sp: 36.8, mc: 185000, so: 6766, segs: { 'O2C': 32234, 'Digital Services': 13900, 'Retail': 14200, 'Oil & Gas': 2870 } }, [0.237, 0.255, -0.057, 0.102])
  };

  companies['HDFCBANK'] = {
    profile: { ticker: 'HDFCBANK', name: 'HDFC Bank Limited', sector: 'Financial Services', industry: 'Diversified Banks', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 175000, employees: 213527, beta: 0.78, founded: 1994, ceo: 'Sashidhar Jagdishan', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 17200, gm: 0.95, om: 0.42, nm: 0.22, da: 0.01, rnd: 0, sga: 0.40, ie: 6500, tr: 0.25, ca: 52000, ta: 280000, cl: 230000, tl: 255000, eq: 25000, ltd: 12000, std: 8000, cash: 18000, ar: 2500, inv: 0, ap: 3200, ppe: 4500, ocf: 5200, cx: 800, div: 1800, bb: 0, sp: 22.8, mc: 130000, so: 7600, segs: { 'Retail Banking': 8600, 'Wholesale Banking': 5160, 'Treasury': 2580, 'Other': 860 } }, [0.16, 0.198, 0.40, 0.12])
  };

  companies['WIPRO'] = {
    profile: { ticker: 'WIPRO', name: 'Wipro Limited', sector: 'Technology', industry: 'IT Services', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 35000, employees: 234054, beta: 0.55, founded: 1945, ceo: 'Srini Pallia', hq: 'Bangalore' },
    historicalData: mkYears({ rev: 8180, gm: 0.44, om: 0.18, nm: 0.14, da: 0.03, rnd: 0.02, sga: 0.13, ie: 50, tr: 0.24, ca: 6500, ta: 14200, cl: 5100, tl: 7100, eq: 7100, ltd: 800, std: 300, cash: 3100, ar: 2600, inv: 0, ap: 1200, ppe: 1800, ocf: 1800, cx: 350, div: 700, bb: 1200, sp: 6.5, mc: 28000, so: 5200, segs: { 'IT Services': 5726, 'IT Products': 819, 'ISRE': 1635 } }, [0.028, 0.219, -0.010, 0.005])
  };

  companies['HCLTECH'] = {
    profile: { ticker: 'HCLTECH', name: 'HCL Technologies Ltd', sector: 'Technology', industry: 'IT Services', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 55000, employees: 227481, beta: 0.42, founded: 1976, ceo: 'C Vijayakumar', hq: 'Noida' },
    historicalData: mkYears({ rev: 10075, gm: 0.455, om: 0.22, nm: 0.155, da: 0.03, rnd: 0.02, sga: 0.11, ie: 60, tr: 0.25, ca: 7800, ta: 16500, cl: 5800, tl: 7600, eq: 8900, ltd: 350, std: 200, cash: 2900, ar: 3300, inv: 0, ap: 1500, ppe: 2000, ocf: 2400, cx: 450, div: 1500, bb: 800, sp: 15.2, mc: 42000, so: 2715, segs: { 'IT & Business Services': 7556, 'Engineering': 2015, 'Products & Platforms': 504 } }, [0.063, 0.136, 0.067, 0.072])
  };

  companies['ITC'] = {
    profile: { ticker: 'ITC', name: 'ITC Limited', sector: 'Consumer Staples', industry: 'Tobacco', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 67000, employees: 36464, beta: 0.55, founded: 1910, ceo: 'Sanjiv Puri', hq: 'Kolkata' },
    historicalData: mkYears({ rev: 6100, gm: 0.60, om: 0.36, nm: 0.265, da: 0.03, rnd: 0.005, sga: 0.15, ie: 30, tr: 0.26, ca: 6200, ta: 10500, cl: 3200, tl: 4000, eq: 6500, ltd: 50, std: 100, cash: 2100, ar: 1800, inv: 2800, ap: 1500, ppe: 2200, ocf: 2000, cx: 350, div: 1400, bb: 0, sp: 4.9, mc: 52000, so: 12500, segs: { 'Cigarettes': 3050, 'FMCG': 1098, 'Hotels': 244, 'Agri': 915, 'Paper': 793 } }, [-0.036, 0.214, 0.082, 0.050])
  };

  companies['BHARTIARTL'] = {
    profile: { ticker: 'BHARTIARTL', name: 'Bharti Airtel Limited', sector: 'Communication Services', industry: 'Telecom Services', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 108000, employees: 34574, beta: 0.62, founded: 1995, ceo: 'Gopal Vittal', hq: 'Delhi' },
    historicalData: mkYears({ rev: 12260, gm: 0.55, om: 0.18, nm: 0.04, da: 0.14, rnd: 0, sga: 0.12, ie: 1400, tr: 0.25, ca: 4200, ta: 32000, cl: 8500, tl: 22000, eq: 10000, ltd: 11000, std: 1500, cash: 1200, ar: 800, inv: 0, ap: 2800, ppe: 16000, ocf: 4500, cx: 4000, div: 200, bb: 0, sp: 12.5, mc: 68000, so: 5960, segs: { 'Mobile India': 7356, 'Enterprise': 1226, 'Africa': 2942, 'Others': 736 } }, [0.20, 0.14, 0.10, 0.12])
  };

  companies['LT'] = {
    profile: { ticker: 'LT', name: 'Larsen & Toubro Ltd', sector: 'Industrials', industry: 'Construction', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 62000, employees: 412000, beta: 1.05, founded: 1938, ceo: 'S N Subrahmanyan', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 17200, gm: 0.28, om: 0.10, nm: 0.065, da: 0.025, rnd: 0.01, sga: 0.08, ie: 900, tr: 0.25, ca: 25000, ta: 42000, cl: 18000, tl: 32000, eq: 10000, ltd: 8000, std: 3000, cash: 4500, ar: 6500, inv: 8200, ap: 7000, ppe: 5500, ocf: 2000, cx: 1200, div: 600, bb: 0, sp: 38.5, mc: 48000, so: 1410, segs: { 'Infrastructure': 7740, 'IT & Tech': 5160, 'Energy': 2580, 'Others': 1720 } }, [0.06, 0.14, 0.21, 0.16])
  };

  companies['ASIANPAINT'] = {
    profile: { ticker: 'ASIANPAINT', name: 'Asian Paints Limited', sector: 'Materials', industry: 'Specialty Chemicals', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 34000, employees: 8200, beta: 0.62, founded: 1942, ceo: 'Amit Syngle', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 2800, gm: 0.43, om: 0.195, nm: 0.145, da: 0.025, rnd: 0.005, sga: 0.15, ie: 25, tr: 0.25, ca: 2100, ta: 4200, cl: 1600, tl: 2000, eq: 2200, ltd: 80, std: 50, cash: 400, ar: 700, inv: 600, ap: 800, ppe: 1200, ocf: 550, cx: 200, div: 320, bb: 0, sp: 35.4, mc: 30000, so: 960, segs: { 'Decorative': 2380, 'Industrial': 420 } }, [0.014, 0.25, 0.10, -0.015])
  };

  companies['SUNPHARMA'] = {
    profile: { ticker: 'SUNPHARMA', name: 'Sun Pharmaceutical Ind.', sector: 'Healthcare', industry: 'Generic Drugs', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 50000, employees: 41000, beta: 0.48, founded: 1983, ceo: 'Dilip Shanghvi', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 4420, gm: 0.72, om: 0.22, nm: 0.165, da: 0.035, rnd: 0.07, sga: 0.28, ie: 120, tr: 0.18, ca: 6200, ta: 10500, cl: 3200, tl: 4500, eq: 6000, ltd: 600, std: 200, cash: 1500, ar: 1200, inv: 1800, ap: 900, ppe: 1800, ocf: 1100, cx: 350, div: 250, bb: 0, sp: 20.5, mc: 40000, so: 2400, segs: { 'India Formulations': 1768, 'US Formulations': 1547, 'Emerging Markets': 663, 'Rest of World': 442 } }, [0.034, 0.18, 0.14, 0.12])
  };

  companies['MARUTI'] = {
    profile: { ticker: 'MARUTI', name: 'Maruti Suzuki India Ltd', sector: 'Consumer Discretionary', industry: 'Auto Manufacturers', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 44000, employees: 35000, beta: 0.95, founded: 1981, ceo: 'Hisashi Takeuchi', hq: 'Delhi' },
    historicalData: mkYears({ rev: 8700, gm: 0.29, om: 0.095, nm: 0.07, da: 0.025, rnd: 0.02, sga: 0.12, ie: 10, tr: 0.25, ca: 5500, ta: 9200, cl: 3500, tl: 4200, eq: 5000, ltd: 30, std: 100, cash: 2800, ar: 800, inv: 1200, ap: 1800, ppe: 2200, ocf: 1100, cx: 500, div: 280, bb: 0, sp: 120.5, mc: 36000, so: 302, segs: { 'Passenger Vehicles': 7830, 'Spare Parts': 522, 'Others': 348 } }, [-0.12, 0.30, 0.28, 0.08])
  };

  companies['ICICIBANK'] = {
    profile: { ticker: 'ICICIBANK', name: 'ICICI Bank Limited', sector: 'Financial Services', industry: 'Diversified Banks', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 105000, employees: 133950, beta: 0.92, founded: 1994, ceo: 'Sandeep Bakhshi', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 11500, gm: 0.95, om: 0.35, nm: 0.12, da: 0.01, rnd: 0, sga: 0.42, ie: 5200, tr: 0.25, ca: 35000, ta: 190000, cl: 150000, tl: 170000, eq: 20000, ltd: 8500, std: 5000, cash: 12000, ar: 1800, inv: 0, ap: 2400, ppe: 3500, ocf: 3800, cx: 500, div: 800, bb: 0, sp: 13.2, mc: 80000, so: 7000, segs: { 'Retail Banking': 6900, 'Wholesale Banking': 3450, 'Treasury': 1150 } }, [0.14, 0.22, 0.26, 0.20])
  };

  companies['TATAMOTORS'] = {
    profile: { ticker: 'TATAMOTORS', name: 'Tata Motors Limited', sector: 'Consumer Discretionary', industry: 'Auto Manufacturers', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 32000, employees: 81090, beta: 1.52, founded: 1945, ceo: 'Girish Wagh', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 32450, gm: 0.28, om: -0.015, nm: -0.045, da: 0.05, rnd: 0.03, sga: 0.10, ie: 1600, tr: 0.25, ca: 18000, ta: 48000, cl: 22000, tl: 40000, eq: 8000, ltd: 10000, std: 4000, cash: 6500, ar: 3200, inv: 6500, ap: 8000, ppe: 14000, ocf: 2500, cx: 2800, div: 0, bb: 0, sp: 4.5, mc: 15000, so: 3800, segs: { 'JLR': 22715, 'Commercial Vehicles': 6490, 'Passenger Vehicles': 3245 } }, [-0.12, 0.20, 0.35, 0.28])
  };

  companies['KOTAKBANK'] = {
    profile: { ticker: 'KOTAKBANK', name: 'Kotak Mahindra Bank', sector: 'Financial Services', industry: 'Diversified Banks', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 46000, employees: 102898, beta: 0.85, founded: 1985, ceo: 'Ashok Vaswani', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 5400, gm: 0.95, om: 0.38, nm: 0.22, da: 0.01, rnd: 0, sga: 0.40, ie: 2200, tr: 0.25, ca: 18000, ta: 68000, cl: 54000, tl: 60000, eq: 8000, ltd: 3000, std: 2000, cash: 5500, ar: 800, inv: 0, ap: 1200, ppe: 1500, ocf: 1800, cx: 300, div: 150, bb: 0, sp: 22.0, mc: 38000, so: 1990, segs: { 'Banking': 3780, 'Insurance': 810, 'Securities': 540, 'AMC': 270 } }, [0.08, 0.18, 0.15, 0.14])
  };

  companies['TITAN'] = {
    profile: { ticker: 'TITAN', name: 'Titan Company Limited', sector: 'Consumer Discretionary', industry: 'Luxury Goods', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 38000, employees: 46000, beta: 0.85, founded: 1984, ceo: 'C K Venkataraman', hq: 'Bangalore' },
    historicalData: mkYears({ rev: 3200, gm: 0.34, om: 0.115, nm: 0.085, da: 0.015, rnd: 0.005, sga: 0.14, ie: 60, tr: 0.25, ca: 3500, ta: 5200, cl: 2800, tl: 3200, eq: 2000, ltd: 200, std: 100, cash: 600, ar: 400, inv: 1800, ap: 1200, ppe: 600, ocf: 380, cx: 150, div: 180, bb: 0, sp: 30.5, mc: 32000, so: 887, segs: { 'Jewellery': 2624, 'Watches': 384, 'Eyecare': 96, 'Others': 96 } }, [0.025, 0.35, 0.22, 0.18])
  };

  companies['BAJFINANCE'] = {
    profile: { ticker: 'BAJFINANCE', name: 'Bajaj Finance Limited', sector: 'Financial Services', industry: 'Credit Services', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 55000, employees: 51700, beta: 1.18, founded: 1987, ceo: 'Rajeev Jain', hq: 'Pune' },
    historicalData: mkYears({ rev: 4200, gm: 0.95, om: 0.45, nm: 0.22, da: 0.01, rnd: 0, sga: 0.30, ie: 1800, tr: 0.25, ca: 8000, ta: 42000, cl: 15000, tl: 35000, eq: 7000, ltd: 12000, std: 3000, cash: 2200, ar: 600, inv: 0, ap: 800, ppe: 500, ocf: 1500, cx: 200, div: 250, bb: 0, sp: 85.5, mc: 48000, so: 616, segs: { 'Consumer Lending': 2940, 'SME Lending': 840, 'Commercial': 420 } }, [0.02, 0.30, 0.28, 0.24])
  };

  companies['NESTLEIND'] = {
    profile: { ticker: 'NESTLEIND', name: 'Nestle India Limited', sector: 'Consumer Staples', industry: 'Packaged Foods', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 24000, employees: 8400, beta: 0.35, founded: 1956, ceo: 'Suresh Narayanan', hq: 'Gurugram' },
    historicalData: mkYears({ rev: 1680, gm: 0.56, om: 0.22, nm: 0.155, da: 0.025, rnd: 0.02, sga: 0.20, ie: 10, tr: 0.26, ca: 1200, ta: 2500, cl: 1200, tl: 1400, eq: 1100, ltd: 30, std: 20, cash: 350, ar: 180, inv: 320, ap: 600, ppe: 700, ocf: 350, cx: 120, div: 250, bb: 0, sp: 244.0, mc: 22000, so: 96, segs: { 'Milk Products': 504, 'Prepared Dishes': 437, 'Confectionery': 252, 'Beverages': 319, 'Others': 168 } }, [0.025, 0.12, 0.15, 0.08])
  };

  companies['HINDUNILVR'] = {
    profile: { ticker: 'HINDUNILVR', name: 'Hindustan Unilever Ltd', sector: 'Consumer Staples', industry: 'Personal Products', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 64000, employees: 21000, beta: 0.38, founded: 1933, ceo: 'Rohit Jawa', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 5850, gm: 0.52, om: 0.25, nm: 0.18, da: 0.02, rnd: 0.01, sga: 0.18, ie: 15, tr: 0.25, ca: 4500, ta: 7200, cl: 3800, tl: 4200, eq: 3000, ltd: 50, std: 30, cash: 1200, ar: 800, inv: 1500, ap: 2200, ppe: 1100, ocf: 1400, cx: 280, div: 1000, bb: 0, sp: 26.5, mc: 58000, so: 2350, segs: { 'Home Care': 1755, 'Beauty & Personal': 2340, 'Foods & Refreshment': 1755 } }, [0.04, 0.12, 0.10, 0.03])
  };

  companies['TECHM'] = {
    profile: { ticker: 'TECHM', name: 'Tech Mahindra Limited', sector: 'Technology', industry: 'IT Services', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 18000, employees: 145000, beta: 0.80, founded: 1986, ceo: 'Mohit Joshi', hq: 'Pune' },
    historicalData: mkYears({ rev: 5240, gm: 0.42, om: 0.14, nm: 0.105, da: 0.03, rnd: 0.02, sga: 0.13, ie: 40, tr: 0.24, ca: 4200, ta: 8800, cl: 3200, tl: 4500, eq: 4300, ltd: 400, std: 200, cash: 1500, ar: 1600, inv: 0, ap: 1000, ppe: 900, ocf: 800, cx: 200, div: 280, bb: 400, sp: 16.2, mc: 14000, so: 877, segs: { 'Telecom': 2096, 'Enterprise': 2096, 'Others': 1048 } }, [0.06, 0.18, -0.005, -0.02])
  };

  companies['SBIN'] = {
    profile: { ticker: 'SBIN', name: 'State Bank of India', sector: 'Financial Services', industry: 'Diversified Banks', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 82000, employees: 232296, beta: 1.10, founded: 1955, ceo: 'C S Setty', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 38500, gm: 0.95, om: 0.18, nm: 0.05, da: 0.012, rnd: 0, sga: 0.55, ie: 22000, tr: 0.25, ca: 85000, ta: 650000, cl: 520000, tl: 610000, eq: 40000, ltd: 35000, std: 15000, cash: 42000, ar: 3500, inv: 0, ap: 5000, ppe: 8500, ocf: 8000, cx: 1200, div: 2800, bb: 0, sp: 9.2, mc: 62000, so: 8925, segs: { 'Treasury': 7700, 'Corporate Banking': 13475, 'Retail Banking': 15400, 'Insurance': 1925 } }, [0.08, 0.16, 0.24, 0.22])
  };

  companies['DRREDDY'] = {
    profile: { ticker: 'DRREDDY', name: "Dr. Reddy's Laboratories", sector: 'Healthcare', industry: 'Generic Drugs', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 13500, employees: 24500, beta: 0.45, founded: 1984, ceo: 'Erez Israeli', hq: 'Hyderabad' },
    historicalData: mkYears({ rev: 2350, gm: 0.56, om: 0.21, nm: 0.15, da: 0.035, rnd: 0.08, sga: 0.22, ie: 40, tr: 0.20, ca: 3200, ta: 5800, cl: 1800, tl: 2400, eq: 3400, ltd: 400, std: 100, cash: 800, ar: 600, inv: 700, ap: 500, ppe: 1200, ocf: 550, cx: 180, div: 150, bb: 0, sp: 78.5, mc: 11500, so: 167, segs: { 'Global Generics': 1645, 'PSAI': 470, 'Others': 235 } }, [0.10, 0.14, 0.18, 0.12])
  };

  companies['CIPLA'] = {
    profile: { ticker: 'CIPLA', name: 'Cipla Limited', sector: 'Healthcare', industry: 'Pharmaceuticals', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 14000, employees: 27000, beta: 0.42, founded: 1935, ceo: 'Umang Vohra', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 2200, gm: 0.62, om: 0.19, nm: 0.135, da: 0.03, rnd: 0.06, sga: 0.25, ie: 30, tr: 0.22, ca: 3000, ta: 5200, cl: 1500, tl: 2100, eq: 3100, ltd: 300, std: 80, cash: 700, ar: 600, inv: 650, ap: 450, ppe: 1100, ocf: 480, cx: 160, div: 120, bb: 100, sp: 16.5, mc: 12000, so: 807, segs: { 'India': 990, 'North America': 660, 'South Africa': 264, 'Others': 286 } }, [0.08, 0.16, 0.15, 0.10])
  };

  companies['ULTRACEMCO'] = {
    profile: { ticker: 'ULTRACEMCO', name: 'UltraTech Cement Ltd', sector: 'Materials', industry: 'Building Materials', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 26000, employees: 22000, beta: 0.88, founded: 1983, ceo: 'K C Jhanwar', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 5200, gm: 0.35, om: 0.16, nm: 0.10, da: 0.04, rnd: 0.005, sga: 0.08, ie: 250, tr: 0.25, ca: 3500, ta: 12000, cl: 3000, tl: 6000, eq: 6000, ltd: 2200, std: 500, cash: 800, ar: 600, inv: 900, ap: 1200, ppe: 6500, ocf: 1200, cx: 800, div: 200, bb: 0, sp: 88.5, mc: 22000, so: 289, segs: { 'Grey Cement': 4680, 'White Cement': 312, 'RMC': 208 } }, [0.05, 0.18, 0.12, 0.08])
  };

  companies['JSWSTEEL'] = {
    profile: { ticker: 'JSWSTEEL', name: 'JSW Steel Limited', sector: 'Materials', industry: 'Steel', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 22000, employees: 65000, beta: 1.25, founded: 1982, ceo: 'Jayant Acharya', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 11800, gm: 0.25, om: 0.12, nm: 0.07, da: 0.04, rnd: 0.005, sga: 0.05, ie: 600, tr: 0.25, ca: 8000, ta: 24000, cl: 7500, tl: 16000, eq: 8000, ltd: 5500, std: 2000, cash: 1500, ar: 2200, inv: 3800, ap: 3200, ppe: 11000, ocf: 2000, cx: 1800, div: 300, bb: 0, sp: 8.5, mc: 18000, so: 2420, segs: { 'Flat Products': 5900, 'Long Products': 3540, 'Others': 2360 } }, [0.02, 0.35, -0.08, 0.15])
  };

  companies['MM'] = {
    profile: { ticker: 'MM', name: 'Mahindra & Mahindra Ltd', sector: 'Consumer Discretionary', industry: 'Auto Manufacturers', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 48000, employees: 280000, beta: 1.05, founded: 1945, ceo: 'Anish Shah', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 7200, gm: 0.32, om: 0.10, nm: 0.06, da: 0.03, rnd: 0.02, sga: 0.12, ie: 350, tr: 0.25, ca: 8500, ta: 18000, cl: 6500, tl: 11000, eq: 7000, ltd: 2800, std: 1200, cash: 3200, ar: 1200, inv: 2400, ap: 2800, ppe: 4500, ocf: 1400, cx: 800, div: 350, bb: 0, sp: 35.2, mc: 38000, so: 1240, segs: { 'Auto & Farm': 5040, 'IT Services': 1440, 'Financial Services': 720 } }, [0.06, 0.22, 0.25, 0.20])
  };

  companies['BAJAJ_AUTO'] = {
    profile: { ticker: 'BAJAJ_AUTO', name: 'Bajaj Auto Limited', sector: 'Consumer Discretionary', industry: 'Auto Manufacturers', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 32000, employees: 10500, beta: 0.72, founded: 1945, ceo: 'Rajiv Bajaj', hq: 'Pune' },
    historicalData: mkYears({ rev: 3800, gm: 0.36, om: 0.20, nm: 0.155, da: 0.015, rnd: 0.015, sga: 0.10, ie: 10, tr: 0.25, ca: 4800, ta: 6800, cl: 2200, tl: 2800, eq: 4000, ltd: 50, std: 50, cash: 2500, ar: 500, inv: 600, ap: 900, ppe: 800, ocf: 800, cx: 200, div: 450, bb: 300, sp: 98.5, mc: 28000, so: 290, segs: { 'Motorcycles': 2660, 'Commercial Vehicles': 760, 'Spare Parts': 380 } }, [-0.06, 0.28, 0.18, 0.14])
  };

  companies['POWERGRID'] = {
    profile: { ticker: 'POWERGRID', name: 'Power Grid Corp of India', sector: 'Utilities', industry: 'Electric Utilities', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 34000, employees: 9800, beta: 0.55, founded: 1989, ceo: 'R K Tyagi', hq: 'Gurugram' },
    historicalData: mkYears({ rev: 4800, gm: 0.85, om: 0.52, nm: 0.32, da: 0.12, rnd: 0, sga: 0.05, ie: 800, tr: 0.25, ca: 3500, ta: 42000, cl: 4500, tl: 30000, eq: 12000, ltd: 22000, std: 1500, cash: 500, ar: 1200, inv: 0, ap: 1800, ppe: 35000, ocf: 3500, cx: 2500, div: 1800, bb: 0, sp: 4.2, mc: 28000, so: 7000, segs: { 'Transmission': 4320, 'Telecom': 288, 'Consultancy': 192 } }, [0.06, 0.08, 0.10, 0.12])
  };

  companies['ADANIENT'] = {
    profile: { ticker: 'ADANIENT', name: 'Adani Enterprises Ltd', sector: 'Industrials', industry: 'Industrial Conglomerates', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 42000, employees: 46000, beta: 1.65, founded: 1988, ceo: 'Gautam Adani', hq: 'Ahmedabad' },
    historicalData: mkYears({ rev: 8200, gm: 0.18, om: 0.06, nm: 0.03, da: 0.025, rnd: 0, sga: 0.05, ie: 400, tr: 0.25, ca: 6000, ta: 18000, cl: 5500, tl: 12500, eq: 5500, ltd: 5000, std: 2000, cash: 1500, ar: 2000, inv: 2500, ap: 2500, ppe: 6000, ocf: 800, cx: 1200, div: 50, bb: 0, sp: 32.5, mc: 32000, so: 1140, segs: { 'Mining & Resources': 3280, 'Solar Manufacturing': 1640, 'Airport Management': 1640, 'Others': 1640 } }, [0.10, 0.55, 0.22, 0.18])
  };

  companies['SBILIFE'] = {
    profile: { ticker: 'SBILIFE', name: 'SBI Life Insurance Co', sector: 'Financial Services', industry: 'Insurance—Life', country: 'India', exchange: 'NSE', currency: 'INR', marketCap: 18000, employees: 19500, beta: 0.68, founded: 2001, ceo: 'Amit Jhingran', hq: 'Mumbai' },
    historicalData: mkYears({ rev: 6500, gm: 0.95, om: 0.10, nm: 0.07, da: 0.005, rnd: 0, sga: 0.12, ie: 50, tr: 0.25, ca: 4500, ta: 45000, cl: 40000, tl: 42000, eq: 3000, ltd: 200, std: 100, cash: 800, ar: 500, inv: 0, ap: 400, ppe: 300, ocf: 600, cx: 80, div: 150, bb: 0, sp: 17.5, mc: 15000, so: 1000, segs: { 'Individual Life': 3900, 'Group Insurance': 1950, 'Annuity': 650 } }, [0.12, 0.18, 0.22, 0.16])
  };

  return companies;
}

function generateCompany(seed: number, idx: number): CompanyData {
  const rng = mulberry32(seed + idx * 7919);
  const sectorIdx = Math.floor(rng() * SECTORS.length);
  const sp = SECTORS[sectorIdx];
  const industry = sp.industries[Math.floor(rng() * sp.industries.length)];
  const totalWeight = COUNTRIES.reduce((s, c) => s + c.weight, 0);
  let countryRoll = rng() * totalWeight;
  let countryDef = COUNTRIES[0];
  for (const cd of COUNTRIES) { countryRoll -= cd.weight; if (countryRoll <= 0) { countryDef = cd; break; } }
  const tickerLen = rng() > 0.5 ? 4 : 3;
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let ticker = '';
  for (let i = 0; i < tickerLen; i++) ticker += letters[Math.floor(rng() * 26)];
  const prefix = PREFIXES[Math.floor(rng() * PREFIXES.length)];
  const suffix = SUFFIXES[Math.floor(rng() * SUFFIXES.length)];
  const name = `${prefix} ${suffix}`;
  const ceo = CEOS[Math.floor(rng() * CEOS.length)];
  const hq = countryDef.cities[Math.floor(rng() * countryDef.cities.length)];
  const founded = 1950 + Math.floor(rng() * 70);
  const beta = sp.betaRange[0] + rng() * (sp.betaRange[1] - sp.betaRange[0]);
  const sizeLog = 2 + rng() * 4;
  const baseRevenue = Math.pow(10, sizeLog);
  const employees = Math.round(baseRevenue * (0.3 + rng() * 1.5));
  const gmVar = 0.85 + rng() * 0.3;
  const opVar = 0.7 + rng() * 0.6;
  const growthVar = 0.5 + rng() * 1.5;
  const historicalData: FinancialYear[] = [];
  let prevRevenue = baseRevenue * (1 - sp.avgGrowth * growthVar * 2);

  for (let y = 0; y < 5; y++) {
    const year = 2020 + y;
    const yearRng = rng();
    const growth = sp.avgGrowth * growthVar * (0.5 + yearRng);
    const revenue = Math.round(prevRevenue * (1 + growth));
    const gm = sp.avgGrossMargin * gmVar * (0.95 + rng() * 0.1);
    const grossProfit = Math.round(revenue * gm);
    const cogs = revenue - grossProfit;
    const rndPct = sp.rndPct * (0.8 + rng() * 0.4);
    const sgaPct = sp.sgaPct * (0.8 + rng() * 0.4);
    const rndV = Math.round(revenue * rndPct);
    const sgaV = Math.round(revenue * sgaPct);
    const daV = Math.round(revenue * (0.02 + rng() * 0.04));
    const opMargin = sp.avgOpMargin * opVar * (0.85 + rng() * 0.3);
    const operatingIncome = Math.round(revenue * opMargin);
    const debtLevel = sp.debtRatio * (0.6 + rng() * 0.8);
    const totalAssets = Math.round(revenue * (1.2 + rng() * 1.5));
    const totalEquity = Math.round(totalAssets * (1 - debtLevel));
    const totalLiabilities = totalAssets - totalEquity;
    const longTermDebt = Math.round(totalLiabilities * (0.3 + rng() * 0.4));
    const shortTermDebt = Math.round(totalLiabilities * (0.05 + rng() * 0.1));
    const interestExpense = Math.round(longTermDebt * (0.03 + rng() * 0.04));
    const ebt = operatingIncome - interestExpense;
    const taxRate = 0.18 + rng() * 0.08;
    const taxExpense = Math.round(Math.max(0, ebt * taxRate));
    const netIncome = Math.round(ebt - taxExpense);
    const sharesOut = Math.round(Math.max(100, revenue * (0.5 + rng() * 3)));
    const pe = sp.peRange[0] + rng() * (sp.peRange[1] - sp.peRange[0]);
    const marketCap = Math.round(Math.max(netIncome * pe, revenue * 0.5));
    const stockPrice = +(marketCap / sharesOut).toFixed(2);
    const eps = +(netIncome / sharesOut).toFixed(2);
    const cash = Math.round(totalAssets * (0.05 + rng() * 0.15));
    const ar = Math.round(revenue * (0.05 + rng() * 0.12));
    const inventory = sp.sector === 'Financial Services' || sp.sector === 'Technology' ? Math.round(revenue * rng() * 0.02) : Math.round(revenue * (0.03 + rng() * 0.1));
    const tca = Math.round(cash + ar + inventory + totalAssets * rng() * 0.1);
    const ppeV = Math.round(totalAssets * (0.15 + rng() * 0.3));
    const ap = Math.round(revenue * (0.05 + rng() * 0.1));
    const tcl = Math.round(ap + shortTermDebt + totalLiabilities * rng() * 0.15);
    const ocf = Math.round(netIncome + daV + revenue * rng() * 0.02);
    const capex = Math.round(revenue * sp.capexPct * (0.7 + rng() * 0.6));
    const fcf = ocf - capex;
    const dividendPct = sp.dividendPct * (rng() > 0.3 ? (0.5 + rng() * 1) : 0);
    const dividendsPaid = Math.round(Math.max(0, netIncome * dividendPct));
    const buybacks = Math.round(Math.max(0, fcf - dividendsPaid) * rng() * 0.5);
    const segCount = 2 + Math.floor(rng() * 3);
    const segNames = ['Division A', 'Division B', 'Division C', 'Division D', 'Division E'];
    const segments: Record<string, number> = {};
    let segRemaining = revenue;
    for (let s = 0; s < segCount; s++) {
      const isLast = s === segCount - 1;
      const segRev = isLast ? segRemaining : Math.round(segRemaining * (0.2 + rng() * 0.5));
      segments[segNames[s]] = segRev;
      segRemaining -= segRev;
    }
    historicalData.push({ year, revenue, cogs, grossProfit, rnd: rndV, sga: sgaV, da: daV, operatingIncome, interestExpense, taxExpense, netIncome, eps, sharesOutstanding: sharesOut, cash, accountsReceivable: ar, inventory, totalCurrentAssets: tca, ppe: ppeV, totalAssets, accountsPayable: ap, shortTermDebt, totalCurrentLiabilities: tcl, longTermDebt, totalLiabilities, totalEquity, operatingCashFlow: ocf, capex, freeCashFlow: fcf, dividendsPaid, stockBuybacks: buybacks, stockPrice, marketCap, segments });
    prevRevenue = revenue;
  }
  return { profile: { ticker, name, sector: sp.sector, industry, country: countryDef.country, exchange: countryDef.exchange, currency: countryDef.currency, marketCap: historicalData[4].marketCap, employees, beta: +beta.toFixed(2), founded, ceo, hq }, historicalData };
}

const DB: Record<string, CompanyData> = {};
let _COMPANY_LIST: { ticker: string; name: string; sector: string; industry: string; country: string; exchange: string; marketCap: number }[] = [];

function initDB() {
  if (_COMPANY_LIST.length > 0) return;
  const real = getRealCompanies();
  for (const [t, c] of Object.entries(real)) DB[t] = c;
  const TOTAL_GEN = 2300;
  const usedTickers = new Set(Object.keys(real));
  for (let i = 0; i < TOTAL_GEN; i++) {
    const company = generateCompany(42, i);
    let tk = company.profile.ticker;
    let attempts = 0;
    while (usedTickers.has(tk) && attempts < 100) {
      const lt = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      tk = '';
      const len = 3 + (attempts % 2);
      for (let j = 0; j < len; j++) tk += lt[(i * 7 + attempts * 13 + j * 3) % 26];
      attempts++;
    }
    company.profile.ticker = tk;
    usedTickers.add(tk);
    DB[tk] = company;
  }
  _COMPANY_LIST = Object.values(DB).map(c => ({ ticker: c.profile.ticker, name: c.profile.name, sector: c.profile.sector, industry: c.profile.industry, country: c.profile.country, exchange: c.profile.exchange, marketCap: c.profile.marketCap }));
  _COMPANY_LIST.sort((a, b) => b.marketCap - a.marketCap);
}

initDB();

export function getCompanyData(ticker: string): CompanyData | null { return DB[ticker.toUpperCase()] || null; }
export function searchCompanies(query: string, limit = 50): typeof _COMPANY_LIST {
  const q = query.toLowerCase().trim();
  if (!q) return _COMPANY_LIST.slice(0, limit);
  return _COMPANY_LIST.filter(c => c.ticker.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.sector.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q) || c.country.toLowerCase().includes(q) || c.exchange.toLowerCase().includes(q)).slice(0, limit);
}
export function getAllSectors(): string[] { return [...new Set(_COMPANY_LIST.map(c => c.sector))]; }
export function getAllCountries(): string[] { return [...new Set(_COMPANY_LIST.map(c => c.country))].sort(); }
export function getCompanyCount(): number { return _COMPANY_LIST.length; }
export function getCompaniesByFilter(opts: { sector?: string; country?: string }, limit = 100): typeof _COMPANY_LIST {
  let f = _COMPANY_LIST;
  if (opts.sector) f = f.filter(c => c.sector === opts.sector);
  if (opts.country) f = f.filter(c => c.country === opts.country);
  return f.slice(0, limit);
}
export const COMPANY_LIST = _COMPANY_LIST;
export default DB;
