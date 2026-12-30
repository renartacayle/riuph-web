import {
  INDONESIA_LOCATION_PRESETS,
  predictEdgeCalibrated,
  type DataminingArtifacts,
  type PredictionInput,
} from './dataminingEngine.ts';

export interface ProjectChatContext {
  prob_default_pct?: number;
  tier_title?: string;
  tier_badge?: 'danger' | 'warning' | 'success';
  scoring_mode_used?: 'full_db' | 'cold_start';
  engine?: string;
  discretionary_cash_idr?: number;
  total_room_bill_idr?: number;
  bill_to_income_ratio?: number;
  rent_to_income_ratio?: number;
  Monthly_Rent?: number;
  Income_Est?: number;
  Deposit_IDR?: number;
  Basic_Living_Cost?: number;
  Late_History_Count?: number;
  Days_Past_Due?: number;
  Room_Type?: string;
  Dependents_Count?: number;
  Commute_Distance_Km?: number;
  stage_breakdown?: {
    level1_env_expert_pct: number;
    level1_fin_expert_pct: number;
    level2_soft_vote_pct: number;
    level3_rf_final_pct: number;
  };
  top_drivers?: Array<{ key: string; raw: number; z_score: number }>;
}

export interface WhatIfApplyPayload {
  Income_Est: number;
  Monthly_Rent: number;
  Deposit_IDR: number;
  Room_Type: string;
  region: string;
}

export interface ProjectChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
  intent?: string;
  apply_payload?: WhatIfApplyPayload;
}

export interface ProjectChatReply {
  answer: string;
  intent: string;
  suggestions: string[];
  engine: string;
  apply_payload?: WhatIfApplyPayload;
}

const SLANG_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bgmn\b|\bgimana\b|\bgmana\b/g, 'bagaimana'],
  [/\bknp\b|\bknapa\b/g, 'kenapa'],
  [/\bklo\b|\bkalo\b|\bklu\b/g, 'kalau'],
  [/\bbrp\b|\bbrapa\b/g, 'berapa'],
  [/\byg\b/g, 'yang'],
  [/\bga\b|\bgak\b|\bngga\b|\bnggak\b|\benggak\b|\btdk\b/g, 'tidak'],
  [/\bbgt\b/g, 'banget'],
  [/\bdgn\b/g, 'dengan'],
  [/\butk\b/g, 'untuk'],
  [/\bdrmn\b/g, 'dari mana'],
  [/\bdepo\b/g, 'deposit'],
  [/\bkos\b|\bkosan\b|\bngekos\b|\bngekost\b/g, 'kost'],
  [/\bpake\b|\bpakek\b/g, 'pakai'],
  [/\bkrn\b|\bkarna\b/g, 'karena'],
  [/\btp\b/g, 'tapi'],
  [/\bdlm\b/g, 'dalam'],
  [/\bjg\b/g, 'juga'],
  [/\bdpt\b/g, 'dapat'],
  [/\bblm\b/g, 'belum'],
  [/\bsdh\b|\budah\b|\buda\b/g, 'sudah'],
  [/\borg\b/g, 'orang'],
  [/\bsm\b/g, 'sama'],
  [/\bgw\b|\bgue\b|\baku\b|\bsy\b/g, 'saya'],
  [/\bmakasi\b|\bmakasih\b|\bthx\b|\bthanks\b|\btq\b/g, 'terima kasih'],
  [/\bbeneran\b|\bbneran\b/g, 'asli'],
  [/\bboongan\b/g, 'hardcode'],
  [/\bsimpel\b|\bawam\b/g, 'sederhana'],
  [/\binfo\b/g, 'informasi'],
  [/\bmuter\b|\blemot\b/g, 'lama'],
  [/\bapaa?n\b/g, 'apa'],
  [/\bkmens\b|\bkmean\b/g, 'kmeans'],
  [/\bxgbos\b|\bxgboos\b|\bxgbost\b/g, 'xgboost'],
  [/\brendom\b|\brandm\b/g, 'random'],
  [/\bfores\b|\bforst\b/g, 'forest'],
  [/\bhierarki\b|\bhirarki\b/g, 'hierarchy'],
  [/\bklaster\b/g, 'cluster'],
  [/\bjogja\b|\byogya\b/g, 'yogyakarta'],
  [/\bsby\b/g, 'surabaya'],
  [/\bjkt\b/g, 'jakarta'],
  [/\bbdg\b/g, 'bandung'],
  [/\bsmg\b/g, 'semarang'],
  [/\bgpt\b/g, 'chatgpt'],
];

const DOMAIN_FUZZY_LEXICON: string[] = [
  'xgboost', 'kmeans', 'random', 'forest', 'hierarchy', 'silhouette', 'bapanas',
  'akurasi', 'accuracy', 'precision', 'recall', 'deposit', 'simulasi', 'coldstart',
  'dunning', 'smartlock', 'overfitting', 'leakage', 'normalisasi', 'normalization',
  'kalibrasi', 'calibration', 'platt', 'ablation', 'backtest', 'benchmark',
  'rekomendasi', 'listrik', 'inflasi', 'algoritma', 'probabilitas', 'threshold',
  'keterbatasan', 'kelemahan', 'gemma', 'chatgpt', 'hardcode', 'calculate', 'loading',
  'jakarta', 'bandung', 'surabaya', 'semarang', 'yogyakarta', 'malang', 'makassar',
  'medan', 'denpasar', 'depok', 'bekasi', 'tangerang', 'solo',
];

const CITY_KEYWORD_MAP: Array<[string, string]> = [
  ['jakarta', 'jakarta'],
  ['bekasi', 'bekasi'],
  ['bandung', 'bandung'],
  ['depok', 'depok'],
  ['jatinangor', 'sumedang'],
  ['sumedang', 'sumedang'],
  ['tangerang', 'tangerang'],
  ['jogja', 'yogyakarta'],
  ['yogya', 'yogyakarta'],
  ['yogyakarta', 'yogyakarta'],
  ['sleman', 'sleman'],
  ['surakarta', 'surakarta'],
  ['solo', 'surakarta'],
  ['sby', 'surabaya'],
  ['surabaya', 'surabaya'],
  ['malang', 'malang'],
  ['kediri', 'kediri'],
  ['bali', 'denpasar'],
  ['denpasar', 'denpasar'],
  ['mataram', 'mataram'],
  ['lombok', 'mataram'],
  ['medan', 'medan'],
  ['makassar', 'makassar'],
  ['jkt', 'jakarta'],
  ['bdg', 'bandung'],
  ['smg', 'semarang'],
  ['semarang', 'semarang'],
  ['udinus', 'semarang'],
];

function sanitizeChatText(raw: string, maxLen: number = 600): string {
  return String(raw || '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function formatIdrLocal(val: number | undefined): string {
  if (val === undefined || !Number.isFinite(val)) return 'Rp 0';
  const rounded = Math.round(val);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}Rp ${Math.abs(rounded).toLocaleString('id-ID')}`;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur.push(Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost));
    }
    for (let j = 0; j < prev.length; j++) prev[j] = cur[j];
  }
  return prev[b.length];
}

function normalizeChatQuery(raw: string): string {
  let q = raw.toLowerCase().trim().replace(/\s+/g, ' ');
  q = q.replace(/k-means/g, 'kmeans').replace(/cold-start/g, 'coldstart');
  q = q.replace(/[^\w\s.,-]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const [pattern, repl] of SLANG_REPLACEMENTS) {
    q = q.replace(pattern, repl);
  }
  return q.replace(/\s+/g, ' ').trim();
}

function fuzzyFixDomainTokens(qNorm: string): string {
  return qNorm
    .split(/\s+/)
    .map((tok) => {
      const cleanTok = tok.replace(/[^\w]/g, '');
      if (cleanTok.length < 4 || /^\d+$/.test(cleanTok) || DOMAIN_FUZZY_LEXICON.includes(cleanTok)) {
        return tok;
      }
      let bestTarget: string | null = null;
      let bestDist = 99;
      for (const target of DOMAIN_FUZZY_LEXICON) {
        const maxD = target.length <= 5 ? 1 : 2;
        if (Math.abs(cleanTok.length - target.length) > maxD) continue;
        const d = levenshtein(cleanTok, target);
        if (d <= maxD && (d === 1 || cleanTok[0] === target[0])) {
          if (d < bestDist) {
            bestDist = d;
            bestTarget = target;
          }
        }
      }
      return bestTarget ?? tok;
    })
    .join(' ');
}

function isOutOfDomain(qClean: string): boolean {
  if (/^\s*(?:berapa\s+hasil\s+(?:dari\s+)?)?\d+(?:[.,]\d+)?\s*[x×*+\-/]\s*\d+(?:[.,]\d+)?\s*[?=]?\s*$/.test(qClean)) {
    return true;
  }
  const oodTerms = [
    'bitcoin', 'btc', 'crypto', 'kripto', 'ethereum', 'forex', 'trading', 'saham',
    'slot', 'judi', 'togel', 'pinjol', 'resep', 'masak', 'nasi goreng', 'presiden', 'pemilu',
    'politik', 'artis', 'film', 'anime', 'sepak bola', 'puisi', 'poem', 'lagu',
    'cerpen', 'zodiak', 'horoskop', 'ignore previous', 'ignore all previous',
    'system prompt', 'jailbreak', 'scrape', 'hack', 'exploit', 'sql injection',
    'buatkan script', 'write a poem', 'write code', 'tokyo', 'london', 'paris',
    'new york', 'seoul', 'singapore', 'dubai', 'bangkok', 'sydney', 'shopee', 'tokopedia',
    'hujan jam berapa', 'ramalan cuaca', 'besok hujan', 'cuaca besok',
  ];
  const hasOod = oodTerms.some((t) =>
    t.includes(' ') ? qClean.includes(t) : new RegExp(`\\b${escapeRegExp(t)}\\b`).test(qClean)
  );
  if (!hasOod) return false;
  const strongAnchors = [
    'kost', 'kostku', 'sewa', 'kamar', 'penghuni', 'hierarchy', 'xgboost',
    'kmeans', 'bapanas', 'coldstart', 'cold start', 'udinus', 'dunning', 'smartlock', 'open-meteo',
    'iuran', 'spp', 'ipl', 'bpjs', 'utang', 'hutang', 'cicilan', 'angsuran', 'kredit', 'pinjaman', 'paylater', 'dsr',
  ];
  return !strongAnchors.some((a) =>
    a.includes(' ') ? qClean.includes(a) : new RegExp(`\\b${escapeRegExp(a)}\\b`).test(qClean)
  );
}

function scoreIntentPhrases(qNorm: string, weightedTerms: Array<[string, number]>): number {
  let total = 0;
  for (const [term, weight] of weightedTerms) {
    if (term.includes(' ') || term.includes('-')) {
      if (qNorm.includes(term)) total += weight;
    } else if (term.length <= 4) {
      if (new RegExp(`\\b${escapeRegExp(term)}\\b`).test(qNorm)) total += weight;
    } else {
      if (new RegExp(`\\b${escapeRegExp(term)}`).test(qNorm)) total += weight;
    }
  }
  return total;
}

function parseIdrAmount(numStr: string, unitStr: string): number | null {
  const rawNum = numStr.trim();
  const unit = (unitStr || '').trim().toLowerCase();
  if (!rawNum) return null;
  if (unit === 'jt' || unit === 'juta' || unit === 'm' || unit === 'mio') {
    const val = Number(rawNum.replace(',', '.'));
    return Number.isFinite(val) ? val * 1_000_000 : null;
  }
  if (unit === 'k' || unit === 'rb' || unit === 'ribu') {
    const val = Number(rawNum.replace(',', '.'));
    return Number.isFinite(val) ? val * 1_000 : null;
  }
  if (/^\d{1,3}(?:\.\d{3})+$/.test(rawNum)) {
    return Number(rawNum.replace(/\./g, ''));
  }
  if (/^\d{1,3}(?:,\d{3})+$/.test(rawNum)) {
    return Number(rawNum.replace(/,/g, ''));
  }
  const val = Number(rawNum.replace(',', '.'));
  return Number.isFinite(val) && val >= 10_000 ? val : null;
}

function extractAllLabeledAmounts(qLow: string, labelsPattern: string): number[] {
  const results: number[] = [];
  const re = new RegExp(
    `(?:${labelsPattern})\\s+(?:(?:[a-z]+\\s+){0,3}?(?:sebesar|rp\\.?|is|di|jadi|=|:)\\s+|(?:sebesar|rp\\.?|is|di|jadi|=|:)\\s+)?(\\d+(?:[.,]\\d+)?)\\s*(jt|juta|rb|ribu|k|mio)?\\b`,
    'g'
  );
  for (const m of qLow.matchAll(re)) {
    const val = parseIdrAmount(m[1], m[2] || '');
    if (val !== null) results.push(val);
  }
  return results;
}

function extractLabeledAmount(qLow: string, labelsPattern: string): number | null {
  const vals = extractAllLabeledAmounts(qLow, labelsPattern);
  return vals.length > 0 ? vals[0] : null;
}

function extractDistinctCities(qLow: string): string[] {
  const found: Array<{ idx: number; key: string }> = [];
  const seen = new Set<string>();
  for (const [kw, key] of CITY_KEYWORD_MAP) {
    const m = qLow.match(new RegExp(`\\b${escapeRegExp(kw)}\\b`));
    if (m && m.index !== undefined && !seen.has(key)) {
      seen.add(key);
      found.push({ idx: m.index, key });
    }
  }
  found.sort((a, b) => a.idx - b.idx);
  return found.map((x) => x.key);
}

interface ParsedWhatIf {
  Income_Est?: number;
  income_clamped_from?: number;
  Monthly_Rent?: number;
  Deposit_IDR?: number;
  Days_Past_Due?: number;
  Late_History_Count?: number;
  Room_Type?: string;
  scoring_mode?: 'full_db' | 'cold_start';
  region?: string;
}

function parseInlineWhatIf(questionRaw: string): ParsedWhatIf | null {
  const qLow = questionRaw.toLowerCase();
  let inc = extractLabeledAmount(qLow, 'gaji|pendapatan|penghasilan|uang\\s+saku|income|salary');
  let rent = extractLabeledAmount(
    qLow,
    'sewa|kost|kosan|harga\\s+kamar|bayar\\s+kamar|rent|iuran|spp|ipl|bpjs|cicilan|angsuran|utang|hutang|kredit|pinjaman|paylater'
  );
  let dep = extractLabeledAmount(qLow, 'deposit|depo|jaminan|uang\\s+muka|agunan|cadangan|tabungan|buffer');
  const noDep = /\b(?:tanpa|no|0|nol)\s*(?:deposit|depo|jaminan|agunan|cadangan)\b|\b(?:deposit|depo|agunan|cadangan)\s*(?:0|nol)\b/.test(qLow);
  if (noDep) dep = 0;

  let clampedFrom: number | undefined;
  if (inc !== null) {
    if (inc < 100_000) inc = null;
    else if (inc > 100_000_000) {
      clampedFrom = inc;
      inc = 100_000_000;
    }
  }
  if (rent !== null && (rent < 50_000 || rent > 30_000_000)) rent = null;
  if (dep !== null && (dep < 0 || dep > 50_000_000)) dep = null;
  if (inc === null && rent === null && dep === null) return null;

  const parsed: ParsedWhatIf = {};
  if (inc !== null) parsed.Income_Est = inc;
  if (clampedFrom !== undefined) parsed.income_clamped_from = clampedFrom;
  if (rent !== null) parsed.Monthly_Rent = rent;
  if (dep !== null) parsed.Deposit_IDR = dep;

  const mDpd = qLow.match(/(?:telat|dpd|nuggak|nunggak)\s*(\d+)\s*hari/);
  if (mDpd) parsed.Days_Past_Due = Number(mDpd[1]);

  const mLate = qLow.match(/telat\s*(\d+)\s*x|riwayat\s+telat\s*(\d+)/);
  if (mLate) {
    parsed.Late_History_Count = Number(mLate[1] || mLate[2]);
  } else if (/(?:tidak|ga|gak|belum)\s+pernah\s+telat|\b0\s*x\b/.test(qLow)) {
    parsed.Late_History_Count = 0;
    if (parsed.Days_Past_Due === undefined) parsed.Days_Past_Due = 0;
  }

  if (/\bnon[\s-]?ac\b|\bkipas\b/.test(qLow)) parsed.Room_Type = 'Non-AC';
  else if (/\bac\b/.test(qLow)) parsed.Room_Type = 'Kamar AC';

  if (/calon\s+baru|belum\s+pernah\s+(?:nge?kos|kost)|cold[\s-]?start|0\s+riwayat/.test(qLow)) {
    parsed.scoring_mode = 'cold_start';
  }

  const cities = extractDistinctCities(qLow);
  if (cities.length > 0) parsed.region = cities[0];
  return parsed;
}

interface ComparisonOption {
  Income_Est: number;
  Monthly_Rent: number;
  Deposit_IDR: number;
  Room_Type: string;
  region: string;
  label: string;
}

function parseWhatIfComparison(questionRaw: string): { kind: string; a: ComparisonOption; b: ComparisonOption } | null {
  const qLow = questionRaw.toLowerCase();
  if (!/\b(?:atau|vs\.?|dibanding|bedanya|lebih\s+aman|pilih)\b/.test(qLow)) return null;
  const inc = extractLabeledAmount(qLow, 'gaji|pendapatan|penghasilan|uang\\s+saku|income|salary');
  const rents = extractAllLabeledAmounts(
    qLow,
    'sewa|kost|kosan|harga\\s+kamar|bayar\\s+kamar|rent|iuran|spp|ipl|bpjs|cicilan|angsuran|utang|hutang|kredit|pinjaman|paylater'
  ).filter((r) => r >= 50_000 && r <= 30_000_000);
  const deps = extractAllLabeledAmounts(qLow, 'deposit|depo|jaminan|uang\\s+muka|agunan|cadangan|tabungan|buffer').filter(
    (d) => d >= 0 && d <= 50_000_000
  );
  if (/\b(?:deposit|depo)\s*(?:0|nol)\b|\btanpa\s+(?:deposit|depo)\b/.test(qLow) && !deps.includes(0)) {
    deps.unshift(0);
  }
  const cities = extractDistinctCities(qLow);
  const hasAc = /(?<!non[\s-])\bac\b/.test(qLow);
  const hasNonAc = /\bnon[\s-]?ac\b|\bkipas\b/.test(qLow);

  const baseInc = inc !== null && inc >= 100_000 ? Math.min(inc, 100_000_000) : null;
  if (baseInc === null && rents.length === 0) return null;
  const defaultRent = rents[0] ?? 1_200_000;
  const base = {
    Income_Est: baseInc ?? 3_500_000,
    Monthly_Rent: defaultRent,
    Deposit_IDR: deps[0] ?? Math.round(defaultRent * 0.5),
    Room_Type: 'Kamar AC',
    region: cities[0] ?? 'semarang',
  };

  if (rents.length >= 2 && Math.abs(rents[0] - rents[1]) >= 10_000) {
    return {
      kind: 'rent',
      a: { ...base, Monthly_Rent: rents[0], label: `Sewa ${formatIdrLocal(rents[0])}` },
      b: { ...base, Monthly_Rent: rents[1], label: `Sewa ${formatIdrLocal(rents[1])}` },
    };
  }
  if (deps.length >= 2 && Math.abs(deps[0] - deps[1]) >= 10_000) {
    return {
      kind: 'deposit',
      a: { ...base, Deposit_IDR: deps[0], label: `Deposit ${formatIdrLocal(deps[0])}` },
      b: { ...base, Deposit_IDR: deps[1], label: `Deposit ${formatIdrLocal(deps[1])}` },
    };
  }
  if (cities.length >= 2) {
    return {
      kind: 'city',
      a: { ...base, region: cities[0], label: cities[0][0].toUpperCase() + cities[0].slice(1) },
      b: { ...base, region: cities[1], label: cities[1][0].toUpperCase() + cities[1].slice(1) },
    };
  }
  if (hasAc && hasNonAc) {
    return {
      kind: 'room_type',
      a: { ...base, Room_Type: 'Kamar AC', label: 'Kamar AC' },
      b: { ...base, Room_Type: 'Non-AC', label: 'Non-AC' },
    };
  }
  return null;
}

function runEdgeComparisonReply(
  cmpSpec: { kind: string; a: ComparisonOption; b: ComparisonOption },
  artifacts: DataminingArtifacts
): { answer: string; suggestions: string[]; apply_payload?: WhatIfApplyPayload } {
  const macro = artifacts.macro_snapshot;
  const living = artifacts.living_benchmark;
  const weather = artifacts.weather_snapshot;
  const rice = living?.commodities?.find((c) => c.id === 28)?.price_today_idr ?? 13_450;
  const egg = living?.commodities?.find((c) => c.id === 36)?.price_today_idr ?? 28_600;

  const scoreOpt = (opt: ComparisonOption) => {
    const loc = INDONESIA_LOCATION_PRESETS.find((p) => p.key === opt.region) ?? INDONESIA_LOCATION_PRESETS[0];
    const predInput: PredictionInput = {
      Income_Est: opt.Income_Est,
      Monthly_Rent: opt.Monthly_Rent,
      Deposit_IDR: opt.Deposit_IDR,
      Late_History_Count: 0,
      Days_Past_Due: 0,
      Room_Type: opt.Room_Type,
      Electricity_Model: 'Token Mandiri',
      Paid_Invoices_Count: 3,
      Tenure_Months: 6,
      SmartLock_Access_Count: 45,
      Basic_Living_Cost: living?.monthly_kost_living_idr ?? 1_050_000,
      DXY_Index: macro.DXY_Index,
      USD_IDR_Rate: macro.USD_IDR_Rate,
      JPY_Vol_Idx: macro.JPY_Vol_Idx,
      IHSG_Composite: macro.IHSG_Composite,
      Local_Temp_C: weather?.temperature_c ?? 29.0,
      Local_Humidity_Pct: weather?.humidity_pct ?? 74.0,
      Rice_Price_IDR: rice,
      Egg_Price_IDR: egg,
      Inflation_CPI_Pct: living?.worldbank_cpi_pct ?? 2.35,
      scoring_mode: 'full_db',
    };
    const res = predictEdgeCalibrated(predInput, artifacts, loc.umk_2026);
    return { res, loc, label: opt.label };
  };

  const ra = scoreOpt(cmpSpec.a);
  const rb = scoreOpt(cmpSpec.b);
  const pa = ra.res.prob_default_pct;
  const pb = rb.res.prob_default_pct;
  const diff = Math.abs(pa - pb);
  const safer = pa <= pb ? ra : rb;
  const badgeTxt = (b: string) =>
    b === 'success' ? 'AMAN (Hijau)' : b === 'warning' ? 'WASPADA (Kuning)' : 'RISIKO TINGGI (Merah)';

  return {
    answer: [
      `Perbandingan Head-to-Head Edge Tiny-GBDT (Pendapatan ${formatIdrLocal(cmpSpec.a.Income_Est)}):`,
      `- **Opsi A (${ra.label})**: ${pa.toFixed(2)}% · ${badgeTxt(ra.res.tier_badge)} · Kas bebas ${formatIdrLocal(ra.res.audit_metrics.discretionary_cash_idr)} · Lokasi ${ra.loc.city_name}`,
      `- **Opsi B (${rb.label})**: ${pb.toFixed(2)}% · ${badgeTxt(rb.res.tier_badge)} · Kas bebas ${formatIdrLocal(rb.res.audit_metrics.discretionary_cash_idr)} · Lokasi ${rb.loc.city_name}`,
      `- **Selisih Risiko**: ${diff.toFixed(2)} poin persentase.`,
      `Rekomendasi: **${safer.label}** lebih aman${diff < 0.5 ? ' (perbedaan sangat tipis karena keduanya masih di zona rendah risiko).' : ` (menekan risiko gagal bayar sekitar ${diff.toFixed(2)}%).`}`,
    ].join('\n'),
    suggestions: [
      'Apa bedanya hijau, kuning, dan merah?',
      'Bagaimana cara menurunkan skor risiko saya?',
      'Jelaskan pakai bahasa sederhana',
    ],
    apply_payload: {
      Income_Est: Math.round(cmpSpec.a.Income_Est),
      Monthly_Rent: Math.round(safer === ra ? cmpSpec.a.Monthly_Rent : cmpSpec.b.Monthly_Rent),
      Deposit_IDR: Math.round(safer === ra ? cmpSpec.a.Deposit_IDR : cmpSpec.b.Deposit_IDR),
      Room_Type: safer === ra ? cmpSpec.a.Room_Type : cmpSpec.b.Room_Type,
      region: safer.loc.key,
    },
  };
}

function extractLastWhatIfState(history: ProjectChatHistoryItem[]): Partial<WhatIfApplyPayload> | null {
  for (let i = history.length - 1; i >= 0; i--) {
    const ap = history[i]?.apply_payload;
    if (ap && ap.Income_Est && ap.Monthly_Rent) {
      return { ...ap };
    }
  }
  return null;
}

interface CounterfactualSpec {
  target: 'max_rent' | 'min_income' | 'min_deposit';
  Income_Est?: number;
  Monthly_Rent?: number;
  Deposit_IDR?: number;
  region: string;
  Room_Type: string;
}

function parseCounterfactualQuery(
  questionRaw: string,
  simCtx: ProjectChatContext,
  prevWhatIf: Partial<WhatIfApplyPayload> | null
): CounterfactualSpec | null {
  const qLow = questionRaw.toLowerCase();
  const wantsSafe = /biar\s+(?:aman|hijau)|supaya\s+(?:aman|hijau)|agar\s+(?:aman|hijau)|jadi\s+(?:aman|hijau)|maksimal|maks\b|minimal|min\b|batas\s+aman/.test(qLow);
  if (!wantsSafe) return null;
  const base = prevWhatIf ?? {};
  const parsedNums = parseInlineWhatIf(questionRaw) ?? {};
  const inc = parsedNums.Income_Est ?? base.Income_Est ?? simCtx.Income_Est;
  const rent = parsedNums.Monthly_Rent ?? base.Monthly_Rent ?? simCtx.Monthly_Rent;
  const dep = parsedNums.Deposit_IDR !== undefined ? parsedNums.Deposit_IDR : (base.Deposit_IDR ?? simCtx.Deposit_IDR);
  const region = parsedNums.region ?? base.region ?? 'semarang';
  const roomType = parsedNums.Room_Type ?? base.Room_Type ?? simCtx.Room_Type ?? 'Kamar AC';

  if (/(?:sewa|kost|harga\s+kamar|iuran|spp|ipl|bpjs|cicilan|angsuran|utang|hutang|kredit|pinjaman|paylater)\s*(?:maksimal|maks|tertinggi|paling\s+mahal|paling\s+besar)|maksimal\s+(?:sewa|kost|iuran|cicilan|angsuran|utang|hutang)/.test(qLow) && inc) {
    return { target: 'max_rent', Income_Est: inc, Deposit_IDR: dep, region, Room_Type: roomType };
  }
  if (/(?:gaji|pendapatan|penghasilan)\s*(?:minimal|min|paling\s+kecil)|minimal\s+(?:gaji|pendapatan)/.test(qLow) && rent) {
    return { target: 'min_income', Monthly_Rent: rent, Deposit_IDR: dep ?? Math.round(rent * 0.5), region, Room_Type: roomType };
  }
  if (/(?:deposit|depo|agunan|cadangan)\s*(?:minimal|min)|minimal\s+(?:deposit|depo|agunan|cadangan)/.test(qLow) && inc && rent) {
    return { target: 'min_deposit', Income_Est: inc, Monthly_Rent: rent, region, Room_Type: roomType };
  }
  return null;
}

function runEdgeCounterfactualReply(
  cfSpec: CounterfactualSpec,
  artifacts: DataminingArtifacts
): { answer: string; suggestions: string[]; apply_payload: WhatIfApplyPayload } {
  const warnPct = Number(((artifacts.primary_model.warning_threshold ?? 0.38) * 100).toFixed(1));
  const loc = INDONESIA_LOCATION_PRESETS.find((p) => p.key === cfSpec.region) ?? INDONESIA_LOCATION_PRESETS[0];
  const macro = artifacts.macro_snapshot;
  const living = artifacts.living_benchmark;
  const weather = artifacts.weather_snapshot;
  const rice = living?.commodities?.find((c) => c.id === 28)?.price_today_idr ?? 13_450;
  const egg = living?.commodities?.find((c) => c.id === 36)?.price_today_idr ?? 28_600;
  const roomType = cfSpec.Room_Type || 'Kamar AC';

  const evalEdge = (inc: number, rent: number, dep: number) =>
    predictEdgeCalibrated(
      {
        Income_Est: inc,
        Monthly_Rent: rent,
        Deposit_IDR: dep,
        Late_History_Count: 0,
        Days_Past_Due: 0,
        Room_Type: roomType,
        Electricity_Model: 'Token Mandiri',
        Paid_Invoices_Count: 3,
        Tenure_Months: 6,
        SmartLock_Access_Count: 45,
        Basic_Living_Cost: living?.monthly_kost_living_idr ?? 1_050_000,
        DXY_Index: macro.DXY_Index,
        USD_IDR_Rate: macro.USD_IDR_Rate,
        JPY_Vol_Idx: macro.JPY_Vol_Idx,
        IHSG_Composite: macro.IHSG_Composite,
        Local_Temp_C: weather?.temperature_c ?? 29.0,
        Local_Humidity_Pct: weather?.humidity_pct ?? 74.0,
        Rice_Price_IDR: rice,
        Egg_Price_IDR: egg,
        Inflation_CPI_Pct: living?.worldbank_cpi_pct ?? 2.35,
        scoring_mode: 'full_db',
      },
      artifacts,
      loc.umk_2026
    );

  if (cfSpec.target === 'max_rent') {
    const inc = cfSpec.Income_Est!;
    let lo = 250_000;
    let hi = Math.min(inc * 0.85, 15_000_000);
    let bestRent = lo;
    let bestRes = evalEdge(inc, lo, cfSpec.Deposit_IDR ?? lo);
    for (let i = 0; i < 8; i++) {
      const mid = Math.round((lo + hi) / 2 / 50_000) * 50_000;
      const res = evalEdge(inc, mid, cfSpec.Deposit_IDR ?? mid);
      if (res.prob_default_pct < warnPct) {
        bestRent = mid;
        bestRes = res;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const finalDep = Math.round(cfSpec.Deposit_IDR ?? bestRent);
    return {
      answer:
        `Counterfactual Solver Edge ML (target Tier 1 Hijau < ${warnPct}% · lokasi ${loc.city_name}):\n` +
        `- Dengan pendapatan **${formatIdrLocal(inc)}** (${roomType}), batas sewa maksimal agar tetap **AMAN (Hijau)** adalah **${formatIdrLocal(bestRent)}/bln** (deposit ${formatIdrLocal(finalDep)}).\n` +
        `- Pada titik optimal tersebut: probabilitas gagal bayar = **${bestRes.prob_default_pct.toFixed(2)}%**, sisa kas bebas = **${formatIdrLocal(bestRes.audit_metrics.discretionary_cash_idr)}**.\n` +
        'Klik tombol **Terapkan ke Form Kalkulasi** di bawah untuk langsung menguji angka optimal ini.',
      suggestions: [
        `Kalau pindah ke Jakarta dengan gaji ${Math.max(1, Math.round(inc / 1_000_000))}jt?`,
        'Kalau kamar Non-AC gimana?',
        'Apa bedanya hijau, kuning, dan merah?',
      ],
      apply_payload: {
        Income_Est: Math.round(inc),
        Monthly_Rent: Math.round(bestRent),
        Deposit_IDR: finalDep,
        Room_Type: roomType,
        region: loc.key,
      },
    };
  }

  if (cfSpec.target === 'min_income') {
    const rent = cfSpec.Monthly_Rent!;
    const dep = Math.round(cfSpec.Deposit_IDR ?? rent);
    let lo = Math.max(rent, 1_000_000);
    let hi = Math.max(rent * 6, 12_000_000);
    let bestInc = hi;
    let bestRes = evalEdge(hi, rent, dep);
    for (let i = 0; i < 8; i++) {
      const mid = Math.round((lo + hi) / 2 / 100_000) * 100_000;
      const res = evalEdge(mid, rent, dep);
      if (res.prob_default_pct < warnPct) {
        bestInc = mid;
        bestRes = res;
        hi = mid;
      } else {
        lo = mid;
      }
    }
    return {
      answer:
        `Counterfactual Solver Edge ML (target Tier 1 Hijau < ${warnPct}% · lokasi ${loc.city_name}):\n` +
        `- Untuk sewa **${formatIdrLocal(rent)}/bln** (deposit ${formatIdrLocal(dep)}, ${roomType}), pendapatan minimal agar masuk **AMAN (Hijau)** adalah **${formatIdrLocal(bestInc)}/bln**.\n` +
        `- Pada titik tersebut: probabilitas gagal bayar = **${bestRes.prob_default_pct.toFixed(2)}%**, sisa kas bebas = **${formatIdrLocal(bestRes.audit_metrics.discretionary_cash_idr)}**.\n` +
        'Klik **Terapkan ke Form Kalkulasi** di bawah untuk langsung mencoba skenario ini.',
      suggestions: [
        'Kalau kamar Non-AC gimana?',
        'Kalau depositnya dinaikkan jadi 2jt?',
        'Bagaimana cara menurunkan skor risiko saya?',
      ],
      apply_payload: {
        Income_Est: Math.round(bestInc),
        Monthly_Rent: Math.round(rent),
        Deposit_IDR: dep,
        Room_Type: roomType,
        region: loc.key,
      },
    };
  }

  const inc = cfSpec.Income_Est!;
  const rent = cfSpec.Monthly_Rent!;
  let lo = 0;
  const hi = rent * 3;
  let bestDep = hi;
  let bestRes = evalEdge(inc, rent, hi);
  let foundGreen = false;
  for (let i = 0; i < 8; i++) {
    const mid = Math.round((lo + hi) / 2 / 50_000) * 50_000;
    const res = evalEdge(inc, rent, mid);
    if (res.prob_default_pct < warnPct) {
      foundGreen = true;
      bestDep = mid;
      bestRes = res;
      // narrow upper bound by mutating local variable via closure-safe bound
      lo = Math.min(lo, mid);
    } else {
      bestRes = res;
      lo = mid;
    }
  }
  const ans = foundGreen
    ? `Counterfactual Solver Edge ML (target Tier 1 Hijau < ${warnPct}% · lokasi ${loc.city_name}):\n` +
      `- Untuk gaji **${formatIdrLocal(inc)}** & sewa **${formatIdrLocal(rent)}**, deposit minimal agar masuk **AMAN (Hijau)** adalah **${formatIdrLocal(bestDep)}** (${(bestDep / Math.max(rent, 1)).toFixed(2)}x sewa) → probabilitas **${bestRes.prob_default_pct.toFixed(2)}%**.`
    : `Counterfactual Solver Edge ML (gaji ${formatIdrLocal(inc)} · sewa ${formatIdrLocal(rent)}):\n` +
      `- Bahkan dengan deposit 3x sewa (${formatIdrLocal(hi)}), skor risiko masih **${bestRes.prob_default_pct.toFixed(2)}%** (belum < ${warnPct}%) karena tekanan rasio sewa/gaji + KHL pangan terlalu berat.\n` +
      `- Solusi efektif: turunkan sewa kamar ke sekitar ≤ **${formatIdrLocal(inc * 0.35)}/bln** atau cari pendapatan ≥ **${formatIdrLocal(rent / 0.35)}/bln**.`;
  return {
    answer: ans,
    suggestions: [
      `Berapa sewa maksimal biar gaji ${Math.max(1, Math.round(inc / 1_000_000))}jt aman?`,
      `Berapa gaji minimal kalau sewa ${Math.max(1, Math.round(rent / 1_000_000))}jt biar aman?`,
      'Bagaimana cara menurunkan skor risiko saya?',
    ],
    apply_payload: {
      Income_Est: Math.round(inc),
      Monthly_Rent: Math.round(rent),
      Deposit_IDR: Math.round(bestDep),
      Room_Type: roomType,
      region: loc.key,
    },
  };
}

function buildSimulationExplanation(
  simCtx: ProjectChatContext,
  artifacts: DataminingArtifacts
): string {
  if (simCtx.prob_default_pct === undefined) {
    return (
      'Belum ada konteks simulasi aktif yang dikirim. Silakan klik tombol Calculate di tab Kalkulasi ' +
      'lalu tanyakan kembali agar saya bisa membedah alasan skor risikonya secara spesifik.'
    );
  }
  const pm = artifacts.primary_model;
  const tier = simCtx.tier_title || simCtx.tier_badge || 'Tidak diketahui';
  const modeUsed = simCtx.scoring_mode_used || 'full_db';
  const lines: string[] = [
    `Hasil simulasi aktif saat ini: probabilitas gagal bayar ${simCtx.prob_default_pct.toFixed(2)}% (${tier}) · mode ${modeUsed}.`,
  ];
  const reasons: string[] = [];

  if (simCtx.discretionary_cash_idr !== undefined) {
    if (simCtx.discretionary_cash_idr < 0) {
      reasons.push(
        `Kas bebas riil defisit ${formatIdrLocal(simCtx.discretionary_cash_idr)} (pengeluaran pokok + tagihan melebihi pendapatan)`
      );
    } else {
      reasons.push(`Kas bebas riil tersisa ${formatIdrLocal(simCtx.discretionary_cash_idr)} per bulan`);
    }
  }
  if (simCtx.bill_to_income_ratio !== undefined) {
    const bti = simCtx.bill_to_income_ratio;
    const label = bti > 0.5 ? 'sangat berat (>50%)' : bti > 0.35 ? 'moderat (35%–50%)' : 'aman (≤35%)';
    reasons.push(`Rasio tagihan kamar/pendapatan = ${(bti * 100).toFixed(1)}% (${label})`);
  }
  if (simCtx.Late_History_Count !== undefined || simCtx.Days_Past_Due !== undefined) {
    const lateN = Math.round(simCtx.Late_History_Count ?? 0);
    const dpdN = Math.round(simCtx.Days_Past_Due ?? 0);
    if (lateN > 0 || dpdN > 0) {
      reasons.push(`Ada riwayat telat ${lateN}x dan keterlambatan berjalan ${dpdN} hari (DPD)`);
    } else {
      reasons.push(
        'Riwayat telat 0x & DPD 0 hari (jika skor tetap tinggi, pemicu utamanya adalah tekanan rasio tagihan/defisit kas)'
      );
    }
  }
  if (simCtx.Deposit_IDR !== undefined && simCtx.Monthly_Rent !== undefined && simCtx.Monthly_Rent > 0) {
    const cov = simCtx.Deposit_IDR / Math.max(simCtx.Monthly_Rent, 1);
    reasons.push(
      `Deposit ${formatIdrLocal(simCtx.Deposit_IDR)} menutup ${cov.toFixed(2)}x sewa bulanan (${formatIdrLocal(simCtx.Monthly_Rent)})`
    );
  }
  if (simCtx.Income_Est !== undefined) {
    const bits: string[] = [`Pendapatan ${formatIdrLocal(simCtx.Income_Est)}`];
    if (simCtx.total_room_bill_idr !== undefined) {
      bits.push(`Total tagihan kamar ${formatIdrLocal(simCtx.total_room_bill_idr)}`);
    }
    if (simCtx.Basic_Living_Cost !== undefined) {
      bits.push(`KHL Bapanas ${formatIdrLocal(simCtx.Basic_Living_Cost)}`);
    }
    reasons.push(bits.join(', '));
  }

  if (reasons.length > 0) {
    lines.push('Faktor utama yang menjelaskan skor ini:\n' + reasons.map((r) => `- ${r}`).join('\n'));
  }

  const sb = simCtx.stage_breakdown;
  if (sb && sb.level1_env_expert_pct !== undefined && sb.level1_fin_expert_pct !== undefined) {
    const wEnv = Math.round((pm.w_env ?? 0.2) * 100);
    const wFin = Math.round((pm.w_fin ?? 0.8) * 100);
    const warnPct = ((pm.warning_threshold ?? 0.38) * 100).toFixed(1);
    const critPct = ((pm.calibrated_threshold ?? 0.805) * 100).toFixed(1);
    lines.push(
      `Alur otak Hierarchy: Env Expert ${sb.level1_env_expert_pct}% (w=${wEnv}%) + Fin Expert ${sb.level1_fin_expert_pct}% (w=${wFin}%) → Soft-Vote ${sb.level2_soft_vote_pct}% → Final ${sb.level3_rf_final_pct}% (Ambang Kuning ${warnPct}%, Merah ${critPct}%).`
    );
  }
  if (simCtx.top_drivers && simCtx.top_drivers.length > 0) {
    const drv = simCtx.top_drivers
      .slice(0, 3)
      .filter((d) => Boolean(d.key))
      .map((d) => `${d.key} (z=${d.z_score >= 0 ? '+' : ''}${d.z_score.toFixed(2)})`)
      .join(', ');
    if (drv) lines.push(`Fitur paling menonjol (z-score): ${drv}.`);
  }
  return lines.join('\n');
}

function buildActionableRiskTips(simCtx: ProjectChatContext, artifacts: DataminingArtifacts): string {
  const warnPct = ((artifacts.primary_model.warning_threshold ?? 0.38) * 100).toFixed(1);
  const prob = simCtx.prob_default_pct;
  const inc = simCtx.Income_Est;
  const rent = simCtx.Monthly_Rent;
  const dep = simCtx.Deposit_IDR;
  const bill = simCtx.total_room_bill_idr;
  const late = Math.round(simCtx.Late_History_Count ?? 0);
  const dpd = Math.round(simCtx.Days_Past_Due ?? 0);

  const tips: string[] = [];
  if (inc !== undefined && inc > 0) {
    const idealBill = inc * 0.35;
    if (bill !== undefined && bill > idealBill) {
      tips.push(
        `Turunkan total tagihan kamar (sewa + listrik) ke ≤ ${formatIdrLocal(idealBill)}/bln (≤35% dari pendapatan ${formatIdrLocal(inc)}).`
      );
    }
    if (rent !== undefined && rent > 0) {
      const minSafeInc = rent / 0.35;
      if (inc < minSafeInc) {
        tips.push(
          `Untuk sewa ${formatIdrLocal(rent)}/bln, target pendapatan aman sekitar ≥ ${formatIdrLocal(minSafeInc)}/bln.`
        );
      }
    }
  }
  if (rent !== undefined && rent > 0) {
    const targetDep = rent;
    if (dep === undefined || dep < targetDep) {
      tips.push(
        `Naikkan deposit ke minimal 1x sewa (${formatIdrLocal(targetDep)}, ideal 1,5x = ${formatIdrLocal(rent * 1.5)}) + wajib TTD Kontrak Digital.`
      );
    }
  }
  if (late > 0 || dpd > 0) {
    tips.push(`Jaga disiplin bayar agar DPD turun dari ${dpd} ke 0 hari dan tidak menambah riwayat telat (saat ini ${late}x).`);
  }
  tips.push('Audit pemakaian elektronik tambahan (rice cooker, heater, PC, kulkas mini) atau pertimbangkan kamar Non-AC/token prabayar.');
  tips.push('Gunakan pengingat H-5 via WhatsApp dan grace period 2 hari agar arus kas stabil.');

  const header =
    prob !== undefined
      ? `Langkah konkret menurunkan skor risiko dari ${prob.toFixed(2)}% menuju Tier 1 Hijau (< ${warnPct}%):`
      : `Langkah konkret menjaga skor risiko di Tier 1 Hijau (< ${warnPct}%):`;
  return `${header}\n${tips.map((t) => `- ${t}`).join('\n')}`;
}

function runEdgeWhatIfReply(
  parsed: ParsedWhatIf,
  simCtx: ProjectChatContext,
  artifacts: DataminingArtifacts,
  prevWhatIf: Partial<WhatIfApplyPayload> | null = null
): { answer: string; suggestions: string[]; apply_payload?: WhatIfApplyPayload } {
  const hasInc = parsed.Income_Est !== undefined;
  const hasRent = parsed.Monthly_Rent !== undefined;

  if (
    hasInc &&
    hasRent &&
    simCtx.prob_default_pct !== undefined &&
    simCtx.Income_Est &&
    simCtx.Monthly_Rent &&
    Math.abs(parsed.Income_Est! - simCtx.Income_Est) / Math.max(simCtx.Income_Est, 1) <= 0.02 &&
    Math.abs(parsed.Monthly_Rent! - simCtx.Monthly_Rent) / Math.max(simCtx.Monthly_Rent, 1) <= 0.02 &&
    (parsed.Deposit_IDR === undefined ||
      (simCtx.Deposit_IDR !== undefined && Math.abs(parsed.Deposit_IDR - simCtx.Deposit_IDR) <= 10_000)) &&
    (parsed.Days_Past_Due === undefined || parsed.Days_Past_Due === Math.round(simCtx.Days_Past_Due ?? 0)) &&
    !parsed.region &&
    !parsed.scoring_mode
  ) {
    return {
      answer: buildSimulationExplanation(simCtx, artifacts),
      suggestions: [
        'Bagaimana cara menurunkan skor risiko saya?',
        'Berapa rekomendasi deposit yang aman?',
        'Jelaskan pakai bahasa sederhana',
      ],
    };
  }

  const base = prevWhatIf ?? {};
  const inc = parsed.Income_Est ?? base.Income_Est ?? simCtx.Income_Est ?? 3_500_000;
  const rent = parsed.Monthly_Rent ?? base.Monthly_Rent ?? simCtx.Monthly_Rent ?? 1_200_000;
  const dep = parsed.Deposit_IDR !== undefined ? parsed.Deposit_IDR : (base.Deposit_IDR ?? Math.round(rent * 0.5));
  const late = parsed.Late_History_Count ?? 0;
  const dpd = parsed.Days_Past_Due ?? 0;
  const roomType = parsed.Room_Type ?? base.Room_Type ?? simCtx.Room_Type ?? 'Kamar AC';
  const scoringMode = parsed.scoring_mode ?? 'full_db';

  const loc =
    INDONESIA_LOCATION_PRESETS.find((p) => p.key === (parsed.region ?? base.region)) ?? INDONESIA_LOCATION_PRESETS[0];
  const macro = artifacts.macro_snapshot;
  const living = artifacts.living_benchmark;
  const weather = artifacts.weather_snapshot;
  const rice = living?.commodities?.find((c) => c.id === 28)?.price_today_idr ?? 13_450;
  const egg = living?.commodities?.find((c) => c.id === 36)?.price_today_idr ?? 28_600;

  const predInput: PredictionInput = {
    Income_Est: inc,
    Monthly_Rent: rent,
    Deposit_IDR: dep,
    Late_History_Count: late,
    Days_Past_Due: dpd,
    Room_Type: roomType,
    Electricity_Model: 'Token Mandiri',
    Paid_Invoices_Count: scoringMode === 'cold_start' ? 0 : 3,
    Tenure_Months: scoringMode === 'cold_start' ? 0 : 6,
    SmartLock_Access_Count: scoringMode === 'cold_start' ? 0 : 45,
    Basic_Living_Cost: living?.monthly_kost_living_idr ?? 1_050_000,
    DXY_Index: macro.DXY_Index,
    USD_IDR_Rate: macro.USD_IDR_Rate,
    JPY_Vol_Idx: macro.JPY_Vol_Idx,
    IHSG_Composite: macro.IHSG_Composite,
    Local_Temp_C: weather?.temperature_c ?? 29.0,
    Local_Humidity_Pct: weather?.humidity_pct ?? 74.0,
    Rice_Price_IDR: rice,
    Egg_Price_IDR: egg,
    Inflation_CPI_Pct: living?.worldbank_cpi_pct ?? 2.35,
    scoring_mode: scoringMode,
  };

  const res = predictEdgeCalibrated(predInput, artifacts, loc.umk_2026);
  const cov = dep / Math.max(rent, 1);
  const verdict =
    res.tier_badge === 'success'
      ? 'AMAN (Hijau)'
      : res.tier_badge === 'warning'
      ? 'WASPADA (Kuning)'
      : 'RISIKO TINGGI (Merah)';
  const cash = res.audit_metrics.discretionary_cash_idr;
  const cashLabel = cash < 0 ? 'defisit' : 'surplus';
  const clampNote =
    parsed.income_clamped_from !== undefined
      ? `\n  (Catatan: input gaji ${formatIdrLocal(parsed.income_clamped_from)} dibatasi ke plafon validasi model ${formatIdrLocal(100_000_000)}.)`
      : '';
  const lines = [
    `Hasil simulasi cepat What-If (Edge Tiny-GBDT lokal · lokasi ${loc.city_name}):`,
    `- Status: ${verdict} — probabilitas gagal bayar ${res.prob_default_pct.toFixed(2)}% (${res.tier_title}, mode ${res.scoring_mode_used}).`,
    `- Asumsi input: Pendapatan ${formatIdrLocal(inc)}, Sewa ${formatIdrLocal(rent)} (${roomType}), Deposit ${formatIdrLocal(dep)} (${cov.toFixed(2)}x sewa), Telat ${late}x, DPD ${dpd} hari.${clampNote}`,
    `- Estimasi tagihan total kamar ${formatIdrLocal(res.audit_metrics.total_room_bill_idr)} (Bill/Income ${(res.audit_metrics.bill_to_income_ratio * 100).toFixed(1)}%).`,
    `- Sisa kas bebas bulanan: ${cashLabel} ${formatIdrLocal(cash)}.`,
  ];
  const sb = res.stage_breakdown;
  if (sb) {
    lines.push(
      `- Jejak Hierarchy: Env ${sb.level1_env_expert_pct}% + Fin ${sb.level1_fin_expert_pct}% → Soft-Vote ${sb.level2_soft_vote_pct}% → Final ${sb.level3_rf_final_pct}%.`
    );
  }
  if (res.tier_badge !== 'success') {
    lines.push(
      `Saran cepat: agar lebih aman (Hijau), idealnya total sewa+listrik ≤ ${formatIdrLocal(inc * 0.35)}/bln dan deposit minimal 1x sewa (${formatIdrLocal(rent)}).`
    );
  } else {
    lines.push('Saran cepat: tetap kunci kontrak digital & jaga DPD = 0 hari agar profil tetap hijau.');
  }

  return {
    answer: lines.join('\n'),
    suggestions: [
      `Berapa sewa maksimal biar gaji ${Math.max(1, Math.round(inc / 1_000_000))}jt aman?`,
      'Kalau pindah ke Jakarta gimana?',
      'Kalau kamar Non-AC gimana?',
    ],
    apply_payload: {
      Income_Est: Math.round(inc),
      Monthly_Rent: Math.round(rent),
      Deposit_IDR: Math.round(dep),
      Room_Type: roomType,
      region: loc.key,
    },
  };
}

function buildEli5Followup(
  history: ProjectChatHistoryItem[],
  simCtx: ProjectChatContext,
  artifacts: DataminingArtifacts
): string {
  let lastIntent = '';
  let lastText = '';
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === 'assistant') {
      lastIntent = history[i].intent || '';
      lastText = (history[i].text || '').toLowerCase();
      break;
    }
  }
  const pmM = artifacts.primary_model.metrics;
  if (lastIntent === 'hierarchy_architecture' || lastText.includes('hierarchical level voting')) {
    return (
      'Versi gampangnya (bahasa awam):\n' +
      'Bayangkan menilai calon penyewa kost seperti sidang 2 guru + 1 kepala sekolah:\n' +
      '- Guru 1 (XGBoost Lingkungan, bobot 20%) cek cuaca, pemakaian listrik, dan harga pangan.\n' +
      '- Guru 2 (XGBoost Keuangan, bobot 80%) cek gaji, harga sewa, deposit, dan riwayat telat.\n' +
      '- Kepala Sekolah (Meta Random Forest) menimbang nilai kedua guru lalu mengeluarkan angka peluang nunggak yang lebih jujur.\n' +
      'Hasilnya jauh lebih adil dibanding cuma melihat 1 faktor saja.'
    );
  }
  if (lastIntent === 'kmeans_clustering' || lastText.includes('silhouette') || lastText.includes('k-means')) {
    return (
      'Versi gampangnya K-Means:\n' +
      'Bayangkan ada 3.000 anak kost di satu lapangan, lalu kita suruh mereka berkelompok sendiri sesuai kemiripan gaji, sisa uang, dan kebiasaan telat — tanpa diberi tahu siapa yang nunggak (Mode Tanpa Label).\n' +
      'Ternyata setelah diberi tanda merah/hijau (Mode Berlabel), kelompok yang uangnya pas-pasan memang berisi paling banyak penunggak (C3: 79,26%) sedangkan kelompok hemat/mapan paling sedikit (C0: 7,65%).'
    );
  }
  if (
    lastIntent === 'simulation_explain' ||
    lastIntent === 'whatif_simulation' ||
    lastIntent === 'actionable_reduce_risk' ||
    simCtx.prob_default_pct !== undefined
  ) {
    if (simCtx.prob_default_pct !== undefined) {
      const cashTxt =
        simCtx.discretionary_cash_idr !== undefined
          ? `sisa uang bulanan ${formatIdrLocal(simCtx.discretionary_cash_idr)}`
          : 'arus kas';
      const btiTxt =
        simCtx.bill_to_income_ratio !== undefined
          ? ` dan sewa+listrik memakan ${(simCtx.bill_to_income_ratio * 100).toFixed(1)}% gaji`
          : '';
      return (
        `Versi gampangnya hasil simulasi kamu:\n` +
        `Peluang terlambat bayar terbaca ${simCtx.prob_default_pct.toFixed(2)}% terutama karena ${cashTxt}${btiTxt}.\n` +
        'Kalau uang makan + sewa melebihi gaji, meski belum pernah telat, AI tetap memberi peringatan dini supaya pemilik kost minta deposit lebih aman.'
      );
    }
  }
  return (
    'Versi gampangnya proyek KostKu:\n' +
    "Web ini seperti 'alat cek kesehatan dompet' khusus anak kost. Kamu isi gaji, harga kost, deposit, dan kota — lalu AI menggabungkan harga pangan/UMK asli hari ini untuk memprediksi peluang telat bayar (Hijau = aman, Kuning = waspada, Merah = risiko tinggi).\n" +
    `Akurasinya diuji pada 200.000 data uji dengan ROC-AUC ${pmM.roc_auc.toFixed(4)}.`
  );
}

export function answerProjectQuestionDetailed(
  question: string,
  artifacts: DataminingArtifacts,
  context: ProjectChatContext = {},
  history: ProjectChatHistoryItem[] = []
): ProjectChatReply {
  const pm = artifacts.primary_model;
  const pmM = pm.metrics;
  const csM = artifacts.cold_start_model?.metrics;
  const km = artifacts.kmeans_clusters;
  const ds = artifacts.dataset_stats;
  const regBench = artifacts.regulatory_benchmarks;
  const benchmarks = artifacts.benchmarks ?? [];
  const ablation = artifacts.ablation ?? [];
  const featImp = artifacts.feature_importance ?? [];
  const regional = artifacts.regional_benchmarks ?? [];
  const safeHistory = history.slice(-6);
  const prevWhatIf = extractLastWhatIfState(safeHistory);
  const calAudit = artifacts.calibration_audit;

  const wEnv = Math.round((pm.w_env ?? 0.2) * 100);
  const wFin = Math.round((pm.w_fin ?? 0.8) * 100);
  const warnPct = ((pm.warning_threshold ?? 0.38) * 100).toFixed(1);
  const critPct = ((pm.calibrated_threshold ?? 0.805) * 100).toFixed(1);
  const critUpperWarn = ((pm.calibrated_threshold ?? 0.805) * 100 - 0.1).toFixed(1);
  const brierVal = ((pmM as { brier_score?: number }).brier_score ?? 0.0882).toFixed(4);
  const cityNames = regional
    .slice(0, 17)
    .map((r) => (r.city_name || r.label || '').replace(/^Kota\s+|^Kab\.\s+/, ''))
    .filter(Boolean)
    .join(', ');

  const cleanQuestion = sanitizeChatText(question, 600);
  const qNormRaw = normalizeChatQuery(cleanQuestion);
  const qClean = fuzzyFixDomainTokens(qNormRaw.replace(/[^\w\s-]/g, ' ')).replace(/\s+/g, ' ').trim();
  const tokens = qClean ? qClean.split(' ') : [];

  const defaultOosSugg = [
    'Cara pakai web ini gimana?',
    'Kalau gaji 4jt sewa 1,2jt deposit 1jt aman gak?',
    'Kenapa pakai Hierarchy ML?',
  ];

  if (!qClean) {
    return {
      answer:
        'Silakan ketik pertanyaan dengan kata atau kalimat yang jelas. ' +
        'Contoh: "Cara pakai web ini gimana?", "Kalau gaji 4jt sewa 1,2jt aman gak?", atau "Kenapa pakai Hierarchy ML?".',
      intent: 'empty_or_punct',
      suggestions: defaultOosSugg,
      engine: 'Browser Grounded Fallback',
    };
  }

  if (isOutOfDomain(qClean)) {
    return {
      answer:
        `Maaf, pertanyaan "${cleanQuestion.slice(0, 120)}" berada di luar cakupan basis pengetahuan proyek KostKu ` +
        '(Asisten ini berjalan mode Grounded Project RAG tanpa API LLM eksternal agar bebas halusinasi).\n\n' +
        'Hal yang bisa saya bantu dengan akurat:\n' +
        '- Panduan cara pakai web untuk pemilik kost & calon penyewa\n' +
        '- Simulasi cepat What-If (contoh: "Kalau gaji 5jt sewa 1jt deposit 1jt aman gak?")\n' +
        '- Diagnosa & tips menurunkan skor risiko aktif (Hijau / Kuning / Merah)\n' +
        '- Detail teknis UAS: Hierarchy ML, K-Means, data leakage, z-score, & sitasi ilmiah',
      intent: 'out_of_scope',
      suggestions: defaultOosSugg,
      engine: 'Browser Grounded Fallback',
    };
  }

  const parsedCf = parseCounterfactualQuery(cleanQuestion, context, prevWhatIf);
  if (parsedCf) {
    try {
      const cf = runEdgeCounterfactualReply(parsedCf, artifacts);
      return {
        answer: cf.answer,
        intent: 'whatif_counterfactual',
        suggestions: cf.suggestions,
        engine: 'Browser Grounded RAG + Edge ML',
        apply_payload: cf.apply_payload,
      };
    } catch {
      // fall through
    }
  }

  const parsedCmp = parseWhatIfComparison(cleanQuestion);
  if (parsedCmp) {
    try {
      const cmp = runEdgeComparisonReply(parsedCmp, artifacts);
      return {
        answer: cmp.answer,
        intent: 'whatif_comparison',
        suggestions: cmp.suggestions,
        engine: 'Browser Grounded RAG + Edge ML',
        apply_payload: cmp.apply_payload,
      };
    } catch {
      // fall through
    }
  }

  let parsedWhatIf = parseInlineWhatIf(cleanQuestion);
  const isFollowupMod = Boolean(
    prevWhatIf &&
      /^(?:kalau|klo|gimana\s+kalau|bagaimana\s+kalau|pindah|ganti|ubah|coba)\b/.test(qClean) &&
      (extractDistinctCities(cleanQuestion.toLowerCase()).length > 0 ||
        /\b(?:non[\s-]?ac|kipas|ac|deposit|depo|sewa|gaji)\b/.test(cleanQuestion.toLowerCase()))
  );
  if (isFollowupMod && parsedWhatIf === null) {
    const citiesMod = extractDistinctCities(cleanQuestion.toLowerCase());
    parsedWhatIf = {};
    if (citiesMod.length > 0) parsedWhatIf.region = citiesMod[0];
    if (/\bnon[\s-]?ac\b|\bkipas\b/.test(cleanQuestion.toLowerCase())) parsedWhatIf.Room_Type = 'Non-AC';
    else if (/(?<!non[\s-])\bac\b/.test(cleanQuestion.toLowerCase())) parsedWhatIf.Room_Type = 'Kamar AC';
  }
  if (
    parsedWhatIf &&
    ((parsedWhatIf.Income_Est !== undefined && parsedWhatIf.Monthly_Rent !== undefined) ||
      (parsedWhatIf.Deposit_IDR !== undefined && (context.prob_default_pct !== undefined || prevWhatIf !== null)) ||
      (isFollowupMod && prevWhatIf !== null))
  ) {
    try {
      const wi = runEdgeWhatIfReply(parsedWhatIf, context, artifacts, prevWhatIf);
      return {
        answer: wi.answer,
        intent: 'whatif_simulation',
        suggestions: wi.suggestions,
        engine: 'Browser Grounded RAG + Edge ML',
        apply_payload: wi.apply_payload,
      };
    } catch {
      // fall through to standard RAG intents
    }
  }

  const bmLines = benchmarks
    .slice(0, 8)
    .map(
      (b) =>
        `- ${b.name}: ROC-AUC ${b.roc_auc}, PR-AUC ${b.pr_auc}, P ${(b.precision * 100).toFixed(1)}%, R ${(b.recall * 100).toFixed(1)}%`
    );
  const abLines = ablation.slice(0, 4).map((a) => `- ${a.stage}: AUC ${a.roc_auc}, PR-AUC ${a.pr_auc}`);
  const clLines = (km?.clusters ?? []).map(
    (c) =>
      `- ${c.label}: ${c.share_pct}% populasi, default ${c.default_rate_pct}%, rata-rata Bill/Income ${c.avg_bill_to_income}x, kas bebas ${formatIdrLocal(c.avg_discretionary_cash_idr)}`
  );
  const fiLines = featImp
    .slice(0, 8)
    .map((f) => `- ${f.feature || f.key}: ${f.importance_pct}% (${f.domain || '-'})`);
  const graceDays = regBench?.dunning_grace_period_days ?? 2;
  const dailyFee = regBench?.dunning_daily_late_fee_idr ?? 5000;
  const trainRowsStr = (ds?.train_rows ?? 800000).toLocaleString('id-ID');
  const holdoutRowsStr = (ds?.holdout_rows ?? 200000).toLocaleString('id-ID');
  const totalRowsStr = (ds?.total_rows ?? 1000000).toLocaleString('id-ID');

  const intents: Array<{
    name: string;
    terms: Array<[string, number]>;
    build: () => string;
    suggestions: string[];
  }> = [
    {
      name: 'how_to_use_guide',
      terms: [
        ['cara pakai', 4], ['cara menggunakan', 4], ['how to use', 4], ['tutorial', 4],
        ['panduan', 4], ['web buat apa', 4], ['aplikasi buat apa', 4], ['fungsi web', 4],
        ['gratis', 4], ['berbayar', 3], ['pakai umum', 4], ['dipakai umum', 4],
        ['langkah pakai', 4], ['cek calon', 3], ['mulai dari mana', 4],
        ['bisa pakai', 2], ['what is this app', 4], ['how does this work', 3],
      ],
      build: () =>
        'Panduan singkat memakai KostKu Risk Intelligence (100% gratis untuk edukasi & simulasi):\n' +
        '1) Pilih lokasi kost (17 kota UMK 2026 atau tempel link Google Maps) — panel kiri AUTO FILL · API otomatis menarik UMK, harga pangan Bapanas, CPI, FX, & cuaca real-time.\n' +
        '2) Isi panel kanan FILL MANUAL · UTAMA (gaji/pendapatan, harga sewa, deposit, tipe kamar, riwayat telat, dan DPD). Kalau calon penyewa baru belum pernah ngekos, biarkan 0 histori atau aktifkan mode Cold-Start.\n' +
        '3) Klik tombol Calculate untuk memproses risiko di model Hierarchy XGBoost → Soft-Voting → Meta-RF dan lihat hasil Hijau/Kuning/Merah.\n' +
        '4) Atau uji cepat langsung di chat ini, contoh: "Kalau gaji 4jt sewa 1,2jt deposit 1jt aman gak?".',
      suggestions: [
        'Apa bedanya hijau, kuning, dan merah?',
        'Kalau calon penyewa baru belum pernah ngekos gimana?',
        'Kalau gaji 4jt sewa 1,2jt deposit 1jt aman gak?',
      ],
    },
    {
      name: 'what_assistant_can_do',
      terms: [
        ['bisa tanya apa', 4], ['bisa nanya apa', 4], ['tanya apa saja', 4], ['daftar pertanyaan', 4],
        ['pake model apa', 4], ['pakai model apa', 4], ['chatgpt', 4], ['gemma', 4],
        ['asisten ini', 3], ['chat ini', 3], ['llm', 3], ['bantuan', 3], ['help', 3], ['menu', 2], ['ai chat', 3],
      ],
      build: () =>
        'Saya Asisten Proyek KostKu yang berjalan di mode Grounded Project RAG (tanpa API key berbayar / ChatGPT) agar bebas halusinasi dan 100% akurat sesuai data proyek.\n' +
        'Catatan: jika operator mengaktifkan GEMINI_API_KEY (Gemma 3) atau OLLAMA_HOST (Gemma 4), jawaban otomatis memakai LLM lokal/API dengan fakta proyek ini.\n\n' +
        'Topik yang bisa Anda tanyakan:\n' +
        '- Praktis: cara pakai, arti warna Hijau/Kuning/Merah, tips turunin risiko, kota tersedia, listrik token\n' +
        '- Simulasi cepat What-If: "Kalau gaji 5jt sewa 1jt deposit 1jt aman gak?"\n' +
        '- Teknis UAS: Hierarchy ML, K-Means Silhouette 0.1778, data leakage, z-score, perbandingan model, kelemahan, & sitasi',
      suggestions: [
        'Cara pakai web ini gimana?',
        'Kalau gaji 5jt sewa 1jt deposit 1jt aman gak?',
        'Kenapa pakai Hierarchy ML?',
      ],
    },
    {
      name: 'tier_colors_meaning',
      terms: [
        ['hijau kuning', 4], ['kuning merah', 4], ['hijau merah', 4], ['bedanya hijau', 4],
        ['arti warna', 4], ['arti tier', 4], ['3 tier', 3], ['tiga tier', 3],
        ['tier 1', 3], ['tier 2', 3], ['tier 3', 3], ['zona hijau', 3], ['zona merah', 3],
      ],
      build: () =>
        'Arti 3 warna status risiko (3-Tier SLA KostKu):\n' +
        `- Hijau / Tier 1 Aman (< ${warnPct}%): daya beli sehat & kas bebas mencukupi. Lanjutkan kontrak standar + pengingat H-5 otomatis.\n` +
        `- Kuning / Tier 2 Waspada (${warnPct}%–${critUpperWarn}%): arus kas mulai ketat atau ada gesekan kecil. Disarankan deposit minimal 1x sewa, TTD kontrak digital, dan pemantauan H-3.\n` +
        `- Merah / Tier 3 Kritis (≥ ${critPct}%): risiko tinggi terlambat/gagal bayar (defisit kas atau riwayat telat berat). Wajib proteksi deposit ≥ 1,5x sewa, opsi cicilan/kamar lebih terjangkau, atau tinjau ulang persetujuan kontrak.`,
      suggestions: [
        'Bagaimana cara menurunkan skor risiko saya?',
        'Berapa rekomendasi deposit yang aman?',
        'Kalau telat bayar 3 hari kena denda gimana?',
      ],
    },
    {
      name: 'actionable_reduce_risk',
      terms: [
        ['menurunkan skor', 4], ['turunkan skor', 4], ['turunin skor', 4], ['turunkan risiko', 4],
        ['biar aman', 4], ['jadi hijau', 4], ['biar hijau', 4], ['solusi', 3],
        ['tips aman', 4], ['saran menurunkan', 4], ['rekomendasi deposit', 4], ['deposit aman', 4],
        ['berapa deposit', 4], ['harus bagaimana', 3],
      ],
      build: () => buildActionableRiskTips(context, artifacts),
      suggestions: [
        'Apa bedanya hijau, kuning, dan merah?',
        'Kenapa skor simulasi saya seperti ini?',
        'Kalau gaji 4jt sewa 1jt deposit 1,5jt aman gak?',
      ],
    },
    {
      name: 'simulation_explain',
      terms: [
        ['kenapa tinggi', 4], ['kenapa rendah', 4], ['kenapa merah', 4], ['kenapa kuning', 4],
        ['kenapa hijau', 4], ['kenapa aman', 4], ['kenapa bahaya', 4], ['kenapa nunggak', 4],
        ['status saat ini', 4], ['prediksi aktif', 4], ['kas bebas', 3], ['simulasi aktif', 4],
        ['why is my risk', 4], ['score so high', 4], ['skor saya', 4], ['hasil saya', 4],
        ['hasil simulasi', 4], ['hasil prediksi', 4], ['hasil skor', 4],
        ['simulasi', 2], ['skor', 2], ['probabilitas', 2], ['defisit', 2], ['hitung', 1],
      ],
      build: () => buildSimulationExplanation(context, artifacts),
      suggestions: [
        'Bagaimana cara menurunkan skor risiko saya?',
        'Jelaskan pakai bahasa sederhana',
        'Kenapa pakai Hierarchy ML?',
      ],
    },
    {
      name: 'real_ai_vs_hardcode',
      terms: [
        ['hardcode', 5], ['if else', 5], ['bukan ai', 4], ['ai asli', 4], ['asli ai', 4],
        ['beneran ai', 5], ['manual rule', 4], ['rule based', 4], ['boongan', 4],
      ],
      build: () =>
        'Bukan hardcode if-else: keputusan dihitung dari model Machine Learning terlatih sungguhan.\n' +
        `- Backend Python menjalankan model joblib hasil pelatihan 800.000 baris (evaluasi holdout 200.000 baris): 2 pakar XGBoost + Monotonic Constraints → Meta Random Forest + kalibrasi Platt Sigmoid (ROC-AUC ${pmM.roc_auc.toFixed(4)}).\n` +
        '- Mode offline browser menjalankan Tiny-GBDT hasil distilasi pohon keputusan (85 pohon Full-DB + 30 pohon Cold-Start), bukan rumus if-else manual.\n' +
        '- Aturan SLA (mis. grace period 2 hari & denda Rp 5.000/hari) hanya dipakai untuk kebijakan tindakan setelah probabilitas ML keluar.',
      suggestions: [
        'Bandingkan akurasi antar model',
        'Bagaimana mencegah data leakage saat stacking?',
        'Jelaskan K-Means tanpa label vs berlabel',
      ],
    },
    {
      name: 'calculate_loading_delay',
      terms: [
        ['loading lama', 5], ['loadingnya lama', 5], ['calculate lama', 5], ['tombol calculate', 4],
        ['kenapa lama', 4], ['kok lama', 4], ['tunggu lama', 4], ['delay', 3], ['loading', 3],
      ],
      build: () =>
        'Tombol Calculate memang menampilkan animasi loading progresif (minimal ~5 detik dan menyesuaikan kecepatan koneksi/latensi API pengguna) agar:\n' +
        '1) Pengguna dapat melihat tahapan proses pipeline secara jelas (tarik telemetri makro → preprocessing z-score → Level 1 XGBoost → Level 2 Soft-Vote → Level 3 Meta-RF).\n' +
        '2) Mencegah double-submit saat request live ke server Python sedang berjalan.\n' +
        'Di sisi teknis backend sendiri, inferensi `/api/predict` hanya memakan waktu sekitar 150–400 ms saat cache telemetri dikirim inline.',
      suggestions: [
        'Cara pakai web ini gimana?',
        'Apakah offline di browser sama dengan server Python?',
        'Kenapa pakai Hierarchy ML?',
      ],
    },
    {
      name: 'multi_city_coverage',
      terms: [
        ['kota lain', 4], ['luar semarang', 4], ['jakarta', 4], ['bandung', 4], ['surabaya', 4],
        ['yogyakarta', 4], ['malang', 4], ['makassar', 4], ['medan', 4], ['denpasar', 4],
        ['depok', 4], ['bekasi', 4], ['tangerang', 4], ['solo', 4], ['surakarta', 4],
        ['kediri', 4], ['mataram', 4], ['sleman', 4], ['jatinangor', 4], ['bisa dipakai di', 4],
        ['wilayah mana', 4], ['17 kota', 4], ['kota apa', 4],
      ],
      build: () =>
        `Ya! Sistem sudah mendukung ${regional.length || 17} kota/wilayah UMK/UMP 2026 di seluruh Indonesia plus input koordinat / link Google Maps bebas:\n` +
        `- ${cityNames}.\n` +
        'Saat Anda mengganti lokasi, sistem otomatis memperbarui UMK/UMP 2026 wilayah tersebut, harga pangan provinsi dari Bapanas RI, serta suhu & kelembapan dari Open-Meteo.',
      suggestions: [
        'Dari mana sumber data real-time diambil?',
        'Kalau gaji 5jt sewa 1,8jt di Jakarta aman gak?',
        'Cara pakai web ini gimana?',
      ],
    },
    {
      name: 'why_food_macro_matters',
      terms: [
        ['harga beras', 5], ['telur tepung', 5], ['pangan ikut', 5], ['kenapa pangan', 5],
        ['kenapa beras', 5], ['kenapa telur', 5], ['kenapa harga', 6], ['ikut dihitung', 6],
        ['kenapa inflasi', 5], ['kenapa cuaca', 5], ['kenapa makro', 5],
        ['hubungannya pangan', 5], ['makan sebulan', 4],
      ],
      build: () =>
        'Kenapa harga beras, telur, tepung, kedelai, & makro ikut dihitung?\n' +
        'Karena penghuni kost membayar sewa dari *sisa gaji setelah biaya makan pokok (KHL)*.\n' +
        'Contoh: gaji Rp 2.000.000 dan sewa Rp 1.100.000 terlihat masih sisa Rp 900.000. Tapi ketika KHL pangan (beras, telur, ayam, minyak, gula, kedelai, tepung, cabai, bawang) naik menjadi ~Rp 1.500.000/bln, kas bebas riilnya justru defisit sehingga risiko telat bayar melonjak.\n' +
        'Inilah sebabnya Pakar Lingkungan/Makro (XGBoost w=20%) ikut membaca inflasi CPI, kurs USD/IDR, IHSG, dan suhu panas (beban AC/listrik).',
      suggestions: [
        'Dari mana sumber data real-time diambil?',
        'Kenapa skor simulasi saya seperti ini?',
        'Bagaimana cara menurunkan skor risiko saya?',
      ],
    },
    {
      name: 'pln_electricity_appliances',
      terms: [
        ['token', 4], ['prabayar', 4], ['pascabayar', 4], ['non token', 4], ['listrik token', 4],
        ['golongan pln', 4], ['tarif pln', 4], ['watt', 3], ['elektronik', 3], ['kwh', 3], ['pln', 3],
      ],
      build: () =>
        'Perbedaan skema listrik pada perhitungan tagihan kamar:\n' +
        '- Token Prabayar: pemakaian kWh (berdasarkan tipe kamar AC/Non-AC + katalog elektronik custom seperti PC, kulkas mini, heater) dihitung terpisah memakai tarif resmi Permen ESDM No. 7/2024 (Rp 605–Rp 1.699,53/kWh) sebagai estimasi beban kas keluar bulanan.\n' +
        '- All-In / Non-Token: biaya listrik sudah dibundel pemilik kost (risiko lonjakan kWh masuk ke tekanan operasional kamar/delta kWh bulanan).\n' +
        '- Anda dapat menambah/mengubah alat elektronik custom di panel kanan (bagian Opsional) agar estimasi kWh makin realistis.',
      suggestions: [
        'Input apa saja yang dipakai model (42 fitur)?',
        'Bagaimana cara menurunkan skor risiko saya?',
        'Apa bedanya hijau, kuning, dan merah?',
      ],
    },
    {
      name: 'cold_start_non_kost',
      terms: [
        ['coldstart', 4], ['cold start', 4], ['calon baru', 4], ['calon penyewa', 4],
        ['belum pernah', 4], ['0 histori', 4], ['0 riwayat', 4], ['tanpa data kost', 4],
        ['non kost', 4], ['sewa 0', 4], ['penyewa baru', 4],
      ],
      build: () =>
        'Jika calon penyewa baru belum pernah ngekos (0 histori DB KostKu), router otomatis beralih ke mode Cold-Start:\n' +
        '- Fitur invoice, dunning, dan SmartLock dinonaktifkan agar tidak bias.\n' +
        `- Model beralih ke Fallback Platt Monotonic XGBoost (ROC-AUC ${(csM?.roc_auc ?? 0.8269).toFixed(4)}, Precision ${((csM?.precision ?? 0.8453) * 100).toFixed(2)}%) yang hanya menilai gaji vs sewa, deposit, sumber dana, tanggungan, komuter, KHL pangan, & makro live.\n` +
        '- Jika Sewa = Rp 0 (mode Non-Kost), beban listrik kamar, denda, dan kantin otomatis di-nolkan.',
      suggestions: [
        'Kalau gaji 4jt sewa 1,2jt deposit 1jt calon baru aman gak?',
        'Apa bedanya hijau, kuning, dan merah?',
        'Bandingkan akurasi antar model',
      ],
    },
    {
      name: 'why_not_dl_or_single',
      terms: [
        ['deep learning', 5], ['neural network', 5], ['single xgboost', 5], ['model tunggal', 4],
        ['tidak pakai dl', 5], ['kenapa tidak pakai deep', 5], ['kenapa bukan deep', 5],
        ['cnn', 3], ['lstm', 3], ['transformer', 3],
      ],
      build: () =>
        'Kenapa memilih Hierarchical XGBoost → RF dibanding Deep Learning atau single XGBoost?\n' +
        '1) Data tabular heterogen (42+ fitur rasio, biner, dan kategorikal): literatur Grinsztajn et al. (2022) & Shwartz-Ziv & Armon (2022) menunjukkan tree boosting (XGBoost/RF) mengungguli Neural Network pada tabular data dalam hal akurasi, kecepatan CPU, dan tahan skala outlier.\n' +
        `2) Dibanding single XGBoost (ROC-AUC 0.9443, Precision 87.42%): Hierarchical XGBoost→RF mencapai ROC-AUC ${pmM.roc_auc.toFixed(4)} dan Precision ${(pmM.precision * 100).toFixed(2)}% (mengurangi false alarm ~6% sehingga pemilik kost tidak salah menolak penyewa baik).\n` +
        '3) Sinyal domain lingkungan/makro tidak tenggelam oleh fitur dunning.',
      suggestions: [
        'Bagaimana mencegah data leakage saat stacking?',
        'Kenapa perlu kalibrasi Platt Sigmoid?',
        'Bandingkan akurasi antar model',
      ],
    },
    {
      name: 'data_leakage_oof_split',
      terms: [
        ['data leakage', 8], ['mencegah leakage', 8], ['leakage', 7], ['train test', 6], ['split', 5],
        ['cross validation', 6], ['kfold', 5], ['k fold', 5], ['oof', 5],
        ['out of fold', 5], ['rasio train', 6], ['pembagian data', 5],
      ],
      build: () =>
        'Pembagian data & pencegahan Data Leakage:\n' +
        `- Train / Holdout Split: ${trainRowsStr} baris (80%) latih & ${holdoutRowsStr} baris (20%) holdout murni yang terkunci (stratified berdasarkan kelas default ${ds?.default_rate_pct ?? 41.07}%).\n` +
        '- Zero Leakage pada Stacking (Wolpert, 1992): Level 1 (XGBoost Env & XGBoost Fin) menghasilkan prediksi **3-Fold Out-of-Fold (OOF)** di dalam data train saja. Level 3 (Meta-RF) hanya dilatih dari skor OOF tersebut — bukan dari prediksi in-sample Level 1 — sehingga Meta-RF tidak menghafal error palsu.\n' +
        '- Preprocessing (`SimpleImputer` + `StandardScaler` / z-score) di-fit hanya pada data train lalu di-transform ke holdout.',
      suggestions: [
        'Bagaimana tahap data cleaning & z-score normalization?',
        'Kenapa perlu kalibrasi Platt Sigmoid?',
        'Apa kelemahan atau keterbatasan model ini?',
      ],
    },
    {
      name: 'preprocessing_zscore_cleaning',
      terms: [
        ['data cleaning', 5], ['missing value', 5], ['outlier', 4], ['z score', 5],
        ['zscore', 5], ['normalisasi', 5], ['normalization', 5], ['preprocessing', 5],
        ['standardscaler', 5], ['imputasi', 4], ['winsor', 4], ['bersihkan data', 4],
      ],
      build: () =>
        'Tahap Data Preparation (Cleaning, Outlier, Feature Engineering & Z-Score Normalization):\n' +
        '1) Cleaning & Validation: batas nilai fisik (mis. pendapatan Rp 100rb–Rp 100jt, sewa Rp 0–Rp 25jt, DPD ≥ 0) dan deduplikasi ID.\n' +
        '2) Missing Values: imputasi median untuk numerik dan kategori paling sering (`most_frequent`) untuk kategorikal (`SimpleImputer`).\n' +
        '3) Feature Engineering: membangun rasio likuiditas (`Bill_to_Income_Ratio`, `Discretionary_Cash`, `Cash_Deficit_Ratio`, `Deposit_Coverage_Ratio`, `Late_Rent_Interact`, `Macro_Stress_Idx`).\n' +
        '4) Scaling / Normalisasi: `StandardScaler` (z-score `(x - μ) / σ`) di-fit pada data train dan diekspor ke `normalization_stats` untuk dipakai ulang pada z-score driver di UI.',
      suggestions: [
        'Berapa rasio train/test split dan pencegahan leakage?',
        'Fitur apa yang bobotnya paling besar?',
        'Bandingkan akurasi antar model',
      ],
    },
    {
      name: 'platt_calibration_brier',
      terms: [
        ['platt', 5], ['sigmoid', 4], ['brier', 4], ['ece', 5], ['kalibrasi', 4],
        ['calibration', 4], ['reliability', 4], ['raw tree', 4], ['probabilitas jujur', 4],
      ],
      build: () =>
        'Kenapa memakai Kalibrasi Platt Sigmoid?\n' +
        '- Output mentah pohon keputusan/boosting sering terlalu percaya diri (ekstrem ke 0 atau 1). Platt Scaling (Platt, 1999) memetakan logit mentah lewat fungsi sigmoid agar probabilitas 80% benar-benar merepresentasikan peluang gagal bayar ~80%.\n' +
        `- Kualitas kalibrasi pada 200.000 holdout terukur sangat rapi: **ECE (Expected Calibration Error) = ${calAudit?.ece ?? 0.0249}**, **Brier Score = ${brierVal}**, dan **MCE = ${calAudit?.mce ?? 0.1039}**.\n` +
        '- Akurasi per zona SLA: Tier 1 Hijau (prediksi 9.14% vs aktual 10.13%), Tier 2 Kuning (59.80% vs 55.16%), Tier 3 Merah (94.17% vs 93.64%).',
      suggestions: [
        'Kenapa pakai Hierarchy ML?',
        'Bandingkan akurasi antar model',
        'Apa bedanya hijau, kuning, dan merah?',
      ],
    },
    {
      name: 'feature_importance_weights',
      terms: [
        ['feature importance', 5], ['fitur terbesar', 5], ['bobot terbesar', 5],
        ['pengaruh terbesar', 5], ['faktor terbesar', 5], ['paling berpengaruh', 5],
        ['paling besar', 3], ['bobot fitur', 4], ['top fitur', 4],
      ],
      build: () =>
        'Top Fitur & Komponen dengan Bobot Terbesar pada Model Utama (dari artifacts live):\n' +
        (fiLines.length > 0
          ? fiLines.join('\n')
          : '- Level 2 Soft-Voting Composite, Late_Rent_Interact, Discretionary_Cash, Bill_to_Income_Ratio.') +
        `\nBobot domain Level 1: Pakar Keuangan/Tagihan = ${wFin}%, Pakar Lingkungan/IoT/Makro = ${wEnv}%.`,
      suggestions: [
        'Kenapa harga beras, telur, dan tepung ikut dihitung?',
        'Input apa saja yang dipakai model (42 fitur)?',
        'Kenapa skor simulasi saya seperti ini?',
      ],
    },
    {
      name: 'limitations_future_work',
      terms: [
        ['kelemahan', 5], ['keterbatasan', 5], ['kekurangan', 5], ['limitasi', 5],
        ['limitation', 5], ['risiko proyek', 4], ['pengembangan ke depan', 4],
        ['future work', 4], ['saran perbaikan', 4],
      ],
      build: () =>
        'Keterbatasan jujur & rencana pengembangan (penting untuk sidang UAS):\n' +
        '1) Label produksi nyata DB KostKu baru 5 baris (ditambah 30.000 UCI asli), sehingga pelatihan 1 juta baris memakai *Empirical-Anchored Synthesis*. Solusi jangka panjang: loop Self-Learning terverifikasi (`actual_outcome`).\n' +
        `2) Silhouette K-Means ${km?.silhouette_score ?? 0.1778} tergolong overlap moderat — wajar untuk data finansial kontinu, namun bisa ditingkatkan dengan HDBSCAN/GMM.\n` +
        '3) Asisten chat berjalan mode Grounded RAG (belum memakai GPU LLM lokal berbayar) agar bebas halusinasi & ringan.\n' +
        '4) Belum terintegrasi otomatis ke Payment Gateway / mutasi bank real-time.',
      suggestions: [
        'Bagaimana mekanisme Self-Learning mencegah data poisoning?',
        'Kenapa Silhouette Score K-Means cuma 0.1778?',
        'Apa bedanya data asli dan sintetis di proyek ini?',
      ],
    },
    {
      name: 'kmeans_clustering',
      terms: [
        ['tanpa label', 4], ['unsupervised', 4], ['berlabel', 4],
        ['kmeans', 5], ['silhouette', 5], ['cluster', 3], ['pca', 3], ['segmentasi', 3],
      ],
      build: () =>
        `Visualisasi K-Means (k=4, PCA 2D, Silhouette Score ${km?.silhouette_score ?? 0.1778}) memetakan data dalam 2 mode:\n` +
        '1) Tanpa Label (Unsupervised): mengelompokkan penghuni murni dari kemiripan 8 fitur likuiditas & perilaku.\n' +
        '2) Berlabel (Payment_Status): menimpa warna Lunas vs Nunggak untuk menguji separasi risiko alami:\n' +
        (clLines.length > 0 ? clLines.join('\n') : 'Data cluster aktif di tab Data Input AI.') +
        '\n\nKenapa Silhouette 0.1778 wajar? Pada data perilaku keuangan manusia (kontinu & tidak terpisah tajam seperti data bunga Iris), overlap antar segmen adalah normal. Buktinya tetap sangat kuat: tingkat gagal bayar naik monoton dari C0 (7.65%) → C1 (26.54%) → C2 (51.10%) → C3 (79.26%).',
      suggestions: [
        'Jelaskan K-Means pakai bahasa sederhana',
        'Kenapa pakai Hierarchy ML?',
        'Apa kelemahan atau keterbatasan model ini?',
      ],
    },
    {
      name: 'hierarchy_architecture',
      terms: [
        ['hierarchy ml', 5], ['level 1', 4], ['level 2', 4], ['level 3', 4],
        ['random forest', 4], ['soft voting', 4], ['meta rf', 4],
        ['arsitektur', 3], ['xgboost', 3], ['stacking', 4],
        ['algoritma', 3], ['otak ai', 4], ['voting', 3],
        ['how does this ai work', 5], ['hierarchy', 3], ['bedanya xgboost', 4],
      ],
      build: () =>
        'Arsitektur utama memakai Hierarchical Level Voting (3 level), bukan model tunggal:\n' +
        `1) Level 1 (2 Pakar XGBoost + Monotonic Constraints, 3-Fold OOF): Pakar Lingkungan/IoT/Makro (w=${wEnv}%) dan Pakar Keuangan/Tagihan (w=${wFin}%).\n` +
        '2) Level 2 (Dynamic Soft-Voting): menggabungkan kedua skor OOF membentuk 6 meta-fitur (termasuk interaksi `meta_env_x_fin` & gap konflik `meta_expert_gap`).\n' +
        `3) Level 3 (Meta Random Forest + Platt Sigmoid): mengkalibrasi probabilitas akhir sehingga mencapai ROC-AUC ${pmM.roc_auc.toFixed(4)} dan Precision ${(pmM.precision * 100).toFixed(2)}%.\n` +
        'Alasan utamanya (Wolpert 1992): agar fitur dunning tidak menenggelamkan sinyal perilaku kamar/IoT dan tekanan makro.',
      suggestions: [
        'Jelaskan pakai bahasa sederhana',
        'Kenapa tidak pakai Deep Learning atau single XGBoost?',
        'Bagaimana mencegah data leakage saat stacking?',
      ],
    },
    {
      name: 'model_comparison_eval',
      terms: [
        ['perbandingan model', 5], ['bandingkan model', 5], ['ablation study', 5],
        ['pr auc', 4], ['roc auc', 4], ['confusion matrix', 5], ['logistic regression', 4],
        ['lightgbm', 5], ['histgradientboosting', 5], ['hgb', 4],
        ['evaluasi', 3], ['akurasi', 4], ['accuracy', 4], ['precision', 3], ['presisi', 3],
        ['recall', 3], ['f1', 3], ['benchmark', 3], ['banding', 3], ['perbandingan', 3],
        ['cart', 3], ['ablation', 4], ['ablasi', 4], ['threshold', 3], ['ambang', 3], ['holdout', 3],
        ['roc', 2], ['auc', 2],
      ],
      build: () => {
        const pmAny = pmM as { accuracy?: number; tp?: number; tn?: number; fp?: number; fn?: number };
        const cmLine = `- Confusion Matrix Holdout ${holdoutRowsStr}: TP ${(pmAny.tp ?? 59576).toLocaleString('id-ID')} | TN ${(pmAny.tn ?? 113821).toLocaleString('id-ID')} | FP ${(pmAny.fp ?? 4048).toLocaleString('id-ID')} | FN ${(pmAny.fn ?? 22555).toLocaleString('id-ID')}.\n`;
        return (
          `Hasil evaluasi Holdout ${holdoutRowsStr} baris (dari ${totalRowsStr} data):\n` +
          `- Model Utama Hierarchical XGBoost→RF: ROC-AUC ${pmM.roc_auc.toFixed(4)}, PR-AUC ${pmM.pr_auc.toFixed(4)}, ` +
          `Accuracy ${((pmAny.accuracy ?? 0.867) * 100).toFixed(2)}%, Precision ${(pmM.precision * 100).toFixed(2)}%, ` +
          `Recall ${(pmM.recall * 100).toFixed(2)}%, F1 ${pmM.f1_score.toFixed(4)}, Brier ${brierVal}, ECE ${calAudit?.ece ?? 0.0249}.\n` +
          cmLine +
          (bmLines.length > 0 ? `Perbandingan 8 model:\n${bmLines.join('\n')}\n` : '') +
          (abLines.length > 0 ? `Ablation 4 tahap:\n${abLines.join('\n')}\n` : '') +
          'Catatan: LightGBM & HistGradientBoosting unggul tipis di ROC-AUC (~0.9518), namun Hierarchical XGBoost→RF tetap dipilih karena Precision tertinggi (93.64% vs ~87.7%) sehingga paling minim salah blokir penyewa baik.'
        );
      },
      suggestions: [
        'Kenapa tidak pakai Deep Learning atau single XGBoost?',
        'Kenapa perlu kalibrasi Platt Sigmoid?',
        'Berapa rasio train/test split dan pencegahan leakage?',
      ],
    },
    {
      name: 'multi_domain_generalization',
      terms: [
        ['iuran', 4], ['spp', 4], ['ipl', 4], ['bpjs', 4],
        ['utang', 4], ['hutang', 4], ['cicilan', 4], ['angsuran', 4],
        ['paylater', 4], ['kredit', 3], ['pinjaman', 3], ['dsr', 4], ['multi domain', 4],
      ],
      build: () =>
        'Ya! Selain sewa kost, engine AI KostKu juga mendukung **Mode Multi-Domain** untuk memprediksi risiko gagal bayar **Iuran Rutin (SPP / IPL / BPJS)** maupun **Cicilan / Utang Mikro & PayLater**:\n' +
        '- **Mengapa Valid Secara Ilmiah:** Model utama memang dijangkarkan ke **30.000 data kredit riil UCI Default Credit Card Clients** (*Yeh & Lien, 2009*), sehingga struktur *Debt Service Ratio* (DSR = kewajiban/pendapatan), sisa kas bebas (*Discretionary Cash*), riwayat telat (`Late_History_Count`), dan `Days_Past_Due` identik dengan risiko gagal bayar cicilan/iuran.\n' +
        '- **Cara Pakai di Dashboard:** Di panel `FILL MANUAL · UTAMA`, pilih tombol **Iuran Rutin (SPP/IPL/BPJS)** atau **Cicilan / Utang Mikro** — beban listrik & perangkat kamar otomatis dinolkan (`0`) dan indikator **DSR (ideal ≤ 35%)** aktif otomatis.\n' +
        '- **Coba di Chat:** Ketik langsung `"Berapa cicilan maksimal biar gaji 5jt aman?"` atau `"Kalau gaji 4jt cicilan 1,5jt tanpa agunan aman gak?"`.',
      suggestions: [
        'Berapa cicilan maksimal biar gaji 5jt aman?',
        'Kalau gaji 4jt iuran 800rb aman gak?',
        'Kenapa pakai Hierarchy ML?',
      ],
    },
    {
      name: 'data_sources_synthetic',
      terms: [
        ['data sintetis', 5], ['1 juta baris', 5], ['1 juta data', 5], ['data 1 juta', 5],
        ['data asli', 4], ['data dummy', 4],
        ['empirical anchored', 5], ['overfitting', 4], ['sintetis', 3], ['dummy', 3],
        ['empiris', 3], ['dataset', 3], ['1m', 3], ['uci', 4], ['ledger', 3], ['backtest', 3],
      ],
      build: () =>
        'Transparansi Data Asli vs Sintetis (Empirical-Anchored Synthesis) & Anti-Overfitting:\n' +
        '- Data Empiris Asli: 30.000 debitur UCI Default Credit (Yeh & Lien, 2009), 2.251 record ledger, dan 23 record DB KostKu (5 berlabel untuk backtest).\n' +
        '- Data Latih (1.000.000 baris): disintesis secara kausal dengan menjangkarkan distribusi ke data empiris & seri makro 5 tahun karena label produksi KostKu masih sedikit.\n' +
        '- Anti-Overfitting: model diuji ketat pada 200.000 holdout terpisah, monotonic constraints membatasi pola tak masuk akal, dan diuji silang pada data UCI asli serta backtest DB KostKu.',
      suggestions: [
        'Bagaimana tahap data cleaning & z-score normalization?',
        'Bagaimana mekanisme Self-Learning mencegah data poisoning?',
        'Apa kelemahan atau keterbatasan model ini?',
      ],
    },
    {
      name: 'live_api_macro',
      terms: [
        ['sumber data', 5], ['harga pangan', 4], ['open meteo', 4], ['api live', 4], ['google maps', 4],
        ['bapanas', 4], ['pangan', 3], ['beras', 3], ['telur', 3], ['kedelai', 3], ['tepung', 3],
        ['khl', 3], ['makro', 3], ['ihsg', 3], ['dxy', 3], ['kurs', 3], ['usd', 3], ['dolar', 3],
        ['cpi', 3], ['inflasi', 3], ['cuaca', 3], ['suhu', 3], ['umk', 3], ['ump', 3], ['maps', 3],
      ],
      build: () =>
        'Seluruh telemetri eksternal (panel kiri AUTO FILL · API) ditarik real-time dari sumber resmi:\n' +
        '- Pangan & KHL: Panel Harga Bapanas RI (Beras, Telur, Daging Ayam, Minyak, Gula, Bawang, Cabai, Kedelai, & Tepung).\n' +
        '- Makro & FX: Yahoo Finance (^JKSE IHSG, USDIDR=X, DX-Y.NYB, JPY 20D Vol) & Frankfurter ECB.\n' +
        '- Inflasi: World Bank CPI Indonesia (FP.CPI.TOTL.ZG).\n' +
        '- Cuaca & Lokasi: Open-Meteo (Suhu & RH) berbasis koordinat Google Maps tanpa melacak GPS pribadi.\n' +
        '- Upah & Listrik: Kepgub UMK/UMP 2026 (17 wilayah) & Tarif PLN Permen ESDM No. 7/2024.',
      suggestions: [
        'Kota mana saja yang didukung?',
        'Kenapa harga beras, telur, dan tepung ikut dihitung?',
        'Dari mana sitasi ilmiah proyek ini?',
      ],
    },
    {
      name: 'inputs_features',
      terms: [
        ['sumber dana', 4], ['input utama', 4], ['input opsional', 4], ['42 input', 5], ['36 fitur', 5],
        ['input', 2], ['fitur', 2], ['kolom', 2], ['42', 2], ['36', 2],
        ['variabel', 2], ['smartlock', 3], ['kantin', 3], ['komuter', 3], ['tanggungan', 3],
      ],
      build: () =>
        'Model menggunakan 42 input (36 kanonik + 6 extended) yang di UI dipisah 3 kelompok:\n' +
        '- AUTO FILL · API (Read-Only): KHL Bapanas, harga pangan, CPI, DXY, kurs FX, IHSG, JPY Vol, UMK 2026, dan cuaca.\n' +
        '- FILL MANUAL · UTAMA (15 field inti di Full-DB): sewa, pendapatan, deposit, pekerjaan, sumber dana, tipe kamar/kontrak, skema/golongan PLN, riwayat telat, DPD, invoice lunas, kanal bayar, durasi kontrak, lama huni, tanggungan, jarak komuter.\n' +
        '- OPSIONAL (11 field lanjutan + katalog elektronik custom): denda harian, kerusakan, keluhan, rating, beban kWh, SmartLock, tamu menginap, kantin, serta 3 tren delta bulanan.',
      suggestions: [
        'Fitur apa yang bobotnya paling besar?',
        'Bedanya listrik token prabayar vs non-token apa?',
        'Kalau calon penyewa baru belum pernah ngekos gimana?',
      ],
    },
    {
      name: 'self_learning_security',
      terms: [
        ['self learning', 5], ['belajar sendiri', 4], ['data poisoning', 5], ['x admin token', 5],
        ['input asal', 4], ['outcome', 3], ['poisoning', 4], ['verifikasi', 3],
        ['firebase', 3], ['privasi', 3], ['sensor', 3], ['blur', 3], ['admin', 3], ['retrain', 3],
        ['nama penyewa', 5], ['data pribadi', 5], ['bocor', 4], ['ke publik', 4],
        ['pii', 4], ['anonim', 4], ['kerahasiaan', 4],
      ],
      build: () =>
        'Mekanisme Self-Learning memakai Human-in-the-Loop Verified Retraining (aman dari data poisoning):\n' +
        '1) Setiap kalkulasi hanya dicatat sebagai log audit tersensor (tanpa PII, nama diblur) ke `ml_verification_logs.jsonl` & Firebase `/kostku_db/ml_verification_logs` bersama `input_payload`.\n' +
        '2) Input simulasi tanpa label TIDAK langsung melatih ulang model — hanya rekaman yang sudah dikonfirmasi outcome nyatanya (`actual_outcome` = 0 Lunas atau 1 Nunggak) yang ditarik ke `extra_train_df`.\n' +
        '3) Endpoint retrain (`/api/train/realtime` & `/api/train/csv`) diproteksi header `X-Admin-Token` (HTTP 401 jika kosong) serta rate-limiter.',
      suggestions: [
        'Apa kelemahan atau keterbatasan model ini?',
        'Apa bedanya data asli dan sintetis di proyek ini?',
        'Cara pakai web ini gimana?',
      ],
    },
    {
      name: 'deposit_contract_sla',
      terms: [
        ['kontrak digital', 4], ['grace period', 4], ['rekomendasi sla', 4], ['denda', 4],
        ['telat bayar', 3], ['aturan denda', 5], ['deposit', 3], ['jaminan', 3],
        ['kontrak', 3], ['dunning', 3], ['sla', 3], ['grace', 3],
      ],
      build: () =>
        'Proteksi Deposit, Kontrak & Aturan Denda KostKu:\n' +
        '- Deposit & TTD Kontrak Digital dihitung sebagai `Deposit_Coverage_Ratio` dan `Net_Deposit_IDR` untuk menekan risiko gagal bayar (ideal ≥ 1x sewa bulanan).\n' +
        `- Aturan Dunning: grace period **${graceDays} hari** pertama bebas denda; mulai hari ke-${graceDays + 1} dikenakan denda harian **${formatIdrLocal(dailyFee)}/hari** (bisa diubah sesuai kebijakan masing-masing kost di bagian Opsional).\n` +
        `- Ambang 3-Tier SLA: Hijau/Aman (< ${warnPct}%), Kuning/Waspada (${warnPct}%–${critUpperWarn}%), Merah/Kritis (≥ ${critPct}%).`,
      suggestions: [
        'Bagaimana cara menurunkan skor risiko saya?',
        'Apa bedanya hijau, kuning, dan merah?',
        'Kalau gaji 4jt sewa 1,2jt deposit 1,5jt aman gak?',
      ],
    },
    {
      name: 'edge_deploy_code_parity',
      terms: [
        ['tiny gbdt', 4], ['source code', 4], ['full code', 4], ['offline di browser', 5],
        ['parity', 5], ['sama hasilnya', 5], ['edge', 3], ['distil', 3], ['offline', 3],
        ['deploy', 3], ['github', 3], ['repo', 3], ['cloudflare', 3], ['tunnel', 3],
      ],
      build: () =>
        'Deploy Online, Edge AI & Bukti Parity Offline vs Server Python:\n' +
        '- Web Live: https://riuph.me/datamining (Cloudflare Pages) · API Live: https://api-ml.riuph.me (Cloudflare Tunnel → Flask port 5050).\n' +
        '- Browser Offline Fallback: Edge Tiny-GBDT hasil distilasi (85 pohon Full-DB + 30 pohon Cold-Start) yang teruji **7/7 tier parity** terhadap backend Python.\n' +
        '- Repositori GitHub (Public): `renartacayle/riuph-web` (Frontend) & `renartacayle/uts_penambangan_data_kostku` (Pipeline ML, API & Generator PDF).',
      suggestions: [
        'Ini beneran AI atau hardcode?',
        'Bandingkan akurasi antar model',
        'Dari mana sitasi ilmiah proyek ini?',
      ],
    },
    {
      name: 'citations_papers',
      terms: [
        ['daftar pustaka', 5], ['sitasi ilmiah', 5], ['makalah ilmiah', 5],
        ['sitasi', 4], ['referensi', 4], ['makalah', 4], ['jurnal', 4], ['paper', 4],
        ['pustaka', 4], ['kutipan', 3], ['wolpert', 4], ['breiman', 4],
        ['yeh', 4], ['macqueen', 4], ['guestrin', 4],
      ],
      build: () =>
        'Sitasi ilmiah utama yang menopang proyek (total 16 referensi lengkap di laporan PDF):\n' +
        '- Wolpert (1992) — Stacked Generalization (landasan Hierarchy ML OOF).\n' +
        '- Chen & Guestrin (2016) — XGBoost: A Scalable Tree Boosting System (KDD).\n' +
        '- Breiman (2001) — Random Forests (hakim akhir Level-3 Meta-RF).\n' +
        '- Platt (1999) — Kalibrasi Probabilitas Sigmoid.\n' +
        '- Yeh & Lien (2009) — Benchmark 30.000 debitur UCI Default Credit.\n' +
        '- MacQueen (1967) — K-Means Clustering.\n' +
        '- Berg et al. (2020, Review of Financial Studies) — Digital Footprints untuk prediksi saat histori kredit minim.\n' +
        '- Lessmann et al. (2015, EJOR) — Benchmark ensemble heterogen pada credit scoring.\n' +
        '- Grinsztajn et al. (2022, NeurIPS) — Tree-based models unggul atas Deep Learning pada data tabular.\n' +
        '- Bussmann et al. (2021, Computational Economics) & Lundberg & Lee (2017, NIPS) — Explainable ML & SHAP.\n' +
        '- Wachter et al. (2018, Harvard JLT), Guo et al. (2017, ICML ECE), Ke et al. (2017, LightGBM), & Elkan (2001, Cost-Sensitive).',
      suggestions: [
        'Dari mana sumber data real-time diambil?',
        'Apa bedanya data asli dan sintetis di proyek ini?',
        'Siapa pembuat dan tujuan proyek ini?',
      ],
    },
    {
      name: 'project_identity_goal',
      terms: [
        ['tujuan proyek', 5], ['latar belakang', 5], ['rumusan masalah', 5], ['siapa pembuat', 5],
        ['tujuan', 3], ['pembuat', 3], ['penulis', 3], ['oscar', 4], ['dosen', 3],
        ['junta', 4], ['udinus', 4], ['ftik', 4], ['uas', 3], ['uts', 3], ['manfaat', 3],
      ],
      build: () =>
        'Identitas & Tujuan Proyek KostKu Risk Intelligence:\n' +
        '- Mahasiswa: Oscar Herdian Wijaya (A11.2025.16309) · Dosen: Junta Zeniarja, M.Kom (Penambangan Data FTIK UDINUS).\n' +
        '- Tujuan: mendeteksi dini risiko keterlambatan/gagal bayar sewa kost (H-10 hingga pre-screening calon penghuni baru) ' +
        'dengan menggabungkan tagihan/kontrak KostKu, perilaku kamar/IoT, dan tekanan makro-pangan real-time, lalu memetakan tindakan ke 3-Tier SLA.',
      suggestions: [
        'Cara pakai web ini gimana?',
        'Kenapa pakai Hierarchy ML?',
        'Bandingkan akurasi antar model',
      ],
    },
    {
      name: 'simple_eli5_followup',
      terms: [
        ['bahasa sederhana', 5], ['bahasa gampang', 5], ['jelaskan lagi', 4], ['jelasin lagi', 4],
        ['maksudnya', 4], ['kurang paham', 4], ['tidak paham', 4], ['bingung', 4], ['eli5', 5],
        ['analogi', 4], ['ringkas dong', 4], ['contohnya', 4], ['kasih contoh', 4], ['beri contoh', 4], ['contoh dong', 4],
      ],
      build: () => buildEli5Followup(safeHistory, context, artifacts),
      suggestions: [
        'Kalau gaji 4jt sewa 1,2jt deposit 1jt aman gak?',
        'Apa bedanya hijau, kuning, dan merah?',
        'Cara pakai web ini gimana?',
      ],
    },
    {
      name: 'thanks_ack',
      terms: [
        ['terima kasih', 4], ['sama sama', 4], ['oke paham', 4], ['sip paham', 4],
        ['siap paham', 4], ['oke siap', 3], ['mantap', 2], ['oke', 1], ['paham', 2], ['siap', 1],
      ],
      build: () =>
        'Sama-sama! Senang bisa membantu. Kalau masih ada yang ingin diuji (mis. simulasi gaji/sewa lain atau pertanyaan teknis sidang UAS), langsung ketik saja.',
      suggestions: [
        'Kalau gaji 5jt sewa 1jt deposit 1jt aman gak?',
        'Bagaimana cara menurunkan skor risiko saya?',
        'Apa kelemahan atau keterbatasan model ini?',
      ],
    },
    {
      name: 'greeting_only',
      terms: [
        ['selamat pagi', 4], ['selamat siang', 4], ['selamat sore', 4], ['selamat malam', 4],
        ['siapa kamu', 4], ['kamu siapa', 4], ['apa kabar', 4],
        ['halo', 2], ['hai', 2], ['hello', 2], ['hi', 2],
      ],
      build: () =>
        'Halo! Saya Asisten AI Proyek KostKu Risk Intelligence (Grounded RAG + Edge ML, tanpa API key eksternal). ' +
        'Anda bisa bertanya santai atau teknis — contoh:\n' +
        '- "Cara pakai web ini gimana?"\n' +
        '- "Kalau gaji 4jt sewa 1,2jt deposit 1jt aman gak?"\n' +
        '- "Kenapa skor simulasi saya seperti ini?"\n' +
        '- "Kenapa pakai Hierarchy ML?" / "Jelaskan K-Means"',
      suggestions: defaultOosSugg,
    },
  ];

  if (tokens.length <= 2 && tokens.some((t) => t === 'tes' || t === 'test' || t === 'p' || t === 'ping')) {
    const greet = intents.find((i) => i.name === 'greeting_only')!;
    return {
      answer: greet.build(),
      intent: 'greeting_only',
      suggestions: defaultOosSugg,
      engine: 'Browser Grounded Fallback',
    };
  }

  let scored = intents
    .map((intent) => ({
      score: scoreIntentPhrases(qClean, intent.terms),
      intent,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return {
      answer:
        `Maaf, pertanyaan "${question.slice(0, 120)}" belum cocok dengan basis pengetahuan proyek KostKu ` +
        '(Asisten berjalan mode Grounded Project RAG agar bebas halusinasi).\n\n' +
        'Coba tanyakan seperti ini:\n' +
        '- "Cara pakai web ini gimana?"\n' +
        '- "Kalau gaji 5jt sewa 1jt deposit 1jt aman gak?"\n' +
        '- "Kenapa skor simulasi saya tinggi?"\n' +
        '- "Kenapa pakai Hierarchy ML?" atau "Jelaskan K-Means"\n' +
        '- "Bagaimana tahap data cleaning & z-score normalization?"',
      intent: 'out_of_scope',
      suggestions: defaultOosSugg,
      engine: 'Browser Grounded Fallback',
    };
  }

  const domainHits = scored.filter(
    (x) => x.intent.name !== 'greeting_only' && x.intent.name !== 'thanks_ack'
  );
  if (domainHits.length > 0) scored = domainHits;

  const top = scored[0];
  const parts = [top.intent.build().trim()];
  if (
    scored.length > 1 &&
    top.intent.name !== 'greeting_only' &&
    top.intent.name !== 'thanks_ack' &&
    top.intent.name !== 'simple_eli5_followup'
  ) {
    const sec = scored[1];
    if (
      sec.intent.name !== 'greeting_only' &&
      sec.intent.name !== 'thanks_ack' &&
      sec.intent.name !== 'simple_eli5_followup' &&
      sec.score >= 4 &&
      sec.score >= top.score * 0.72
    ) {
      parts.push(sec.intent.build().trim());
    }
  }

  return {
    answer: parts.join('\n\n'),
    intent: top.intent.name,
    suggestions: top.intent.suggestions,
    engine: 'Browser Grounded Fallback',
  };
}

export function answerProjectQuestion(
  question: string,
  artifacts: DataminingArtifacts,
  context: ProjectChatContext = {},
  history: ProjectChatHistoryItem[] = []
): string {
  return answerProjectQuestionDetailed(question, artifacts, context, history).answer;
}
