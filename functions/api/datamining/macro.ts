interface MacroDetail {
  symbol: string;
  price: number;
  prev: number | null;
  change_pct: number;
  annualized_vol_20d?: number;
}

interface MacroResponse {
  DXY_Index: number;
  USD_IDR_Rate: number;
  JPY_Vol_Idx: number;
  IHSG_Composite: number;
  JPY_Rate: number;
  source: string;
  live: boolean;
  fetched_symbols: string[];
  details: Record<string, MacroDetail>;
  updated_at: string;
}

interface LivingCommodityItem {
  id: number;
  name: string;
  unit: string;
  monthly_qty: number;
  price_today_idr: number;
  gap_pct: number;
  monthly_spend_idr: number;
}

interface LivingBenchmark {
  region: string;
  monthly_kost_living_idr: number;
  raw_food_basket_idr: number;
  warung_multiplier: number;
  worldbank_cpi_pct: number | null;
  worldbank_cpi_year: string | null;
  commodities: LivingCommodityItem[];
  source: string;
  live: boolean;
  updated_at: string;
}

const FALLBACK_MACRO: MacroResponse = {
  DXY_Index: 104.95,
  USD_IDR_Rate: 18400.0,
  JPY_Vol_Idx: 4.92,
  IHSG_Composite: 5410.69,
  JPY_Rate: 160.71,
  source: 'Cached Market Baseline',
  live: false,
  fetched_symbols: [],
  details: {},
  updated_at: new Date().toISOString(),
};

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 4200): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchYahooChart(symbol: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1mo&interval=1d`;
  const resp = await fetchWithTimeout(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RIUPH-Telemetry/1.0)' },
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const payload = (await resp.json()) as {
    chart?: {
      result?: Array<{
        meta?: { regularMarketPrice?: number; chartPreviousClose?: number };
        indicators?: { quote?: Array<{ close?: Array<number | null> }> };
      }>;
    };
  };
  const item = payload.chart?.result?.[0];
  if (!item) return null;
  const closes = (item.indicators?.quote?.[0]?.close ?? []).filter(
    (c): c is number => typeof c === 'number' && c > 0
  );
  const price = item.meta?.regularMarketPrice ?? closes[closes.length - 1];
  const prev = item.meta?.chartPreviousClose ?? closes[0] ?? price;
  if (typeof price !== 'number') return null;
  return { price, prev: typeof prev === 'number' ? prev : null, closes };
}

export const onRequestGet = async () => {
  const result: MacroResponse = {
    ...FALLBACK_MACRO,
    fetched_symbols: [],
    details: {},
    updated_at: new Date().toISOString(),
  };

  const symbols: Array<[keyof MacroResponse['details'], string]> = [
    ['dxy', 'DX-Y.NYB'],
    ['usdidr', 'USDIDR=X'],
    ['jpy', 'JPY=X'],
    ['ihsg', '^JKSE'],
  ];

  await Promise.all(
    symbols.map(async ([key, sym]) => {
      try {
        const chart = await fetchYahooChart(sym);
        if (!chart) return;
        result.fetched_symbols.push(sym);
        const changePct =
          chart.prev && chart.prev > 0
            ? Number((((chart.price - chart.prev) / chart.prev) * 100).toFixed(2))
            : 0;
        const detail: MacroDetail = {
          symbol: sym,
          price: Number(chart.price.toFixed(2)),
          prev: chart.prev !== null ? Number(chart.prev.toFixed(2)) : null,
          change_pct: changePct,
        };
        if (key === 'dxy') result.DXY_Index = detail.price;
        if (key === 'usdidr') result.USD_IDR_Rate = detail.price;
        if (key === 'ihsg') result.IHSG_Composite = detail.price;
        if (key === 'jpy') {
          result.JPY_Rate = detail.price;
          if (chart.closes.length >= 5) {
            const rets: number[] = [];
            for (let i = 1; i < chart.closes.length; i++) {
              rets.push(Math.log(chart.closes[i] / chart.closes[i - 1]));
            }
            const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
            const variance =
              rets.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(rets.length - 1, 1);
            const annVol = Math.sqrt(variance) * Math.sqrt(252) * 100;
            result.JPY_Vol_Idx = Number(annVol.toFixed(2));
            detail.annualized_vol_20d = result.JPY_Vol_Idx;
          }
        }
        result.details[key] = detail;
      } catch {
        // Fallback retained for this symbol
      }
    })
  );

  // Secondary trusted FX backup via Frankfurter/ECB if Yahoo misses USD/IDR
  if (!result.fetched_symbols.includes('USDIDR=X')) {
    try {
      const fxResp = await fetchWithTimeout('https://api.frankfurter.app/latest?from=USD&to=IDR,JPY', {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RIUPH-Telemetry/1.0)' },
      });
      if (fxResp.ok) {
        const fxJson = (await fxResp.json()) as { rates?: { IDR?: number; JPY?: number } };
        if (typeof fxJson.rates?.IDR === 'number') {
          result.USD_IDR_Rate = Number(fxJson.rates.IDR.toFixed(2));
          result.fetched_symbols.push('frankfurter:USDIDR');
        }
        if (typeof fxJson.rates?.JPY === 'number') {
          result.JPY_Rate = Number(fxJson.rates.JPY.toFixed(2));
        }
      }
    } catch {
      // ignore backup failure
    }
  }

  result.live = result.fetched_symbols.length >= 2;
  result.source = result.live ? 'Cloudflare Edge · Yahoo Finance & ECB Live' : 'Cached Market Baseline';

  let weather: Record<string, unknown> = {
    location: 'Semarang Tengah (Kostku Residence Udinus)',
    temperature_c: 29.0,
    apparent_temp_c: 32.5,
    humidity_pct: 80,
    precipitation_mm: 0,
    ac_heat_stress: true,
    source: 'Cached Weather Baseline',
    live: false,
    updated_at: new Date().toISOString(),
  };

  try {
    const wResp = await fetchWithTimeout(
      'https://api.open-meteo.com/v1/forecast?latitude=-6.9826&longitude=110.4091&current=temperature_2m,relative_humidity_2m,precipitation,apparent_temperature&timezone=Asia%2FJakarta',
      { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RIUPH-Telemetry/1.0)' } }
    );
    if (wResp.ok) {
      const wJson = (await wResp.json()) as {
        current?: {
          temperature_2m?: number;
          apparent_temperature?: number;
          relative_humidity_2m?: number;
          precipitation?: number;
        };
      };
      const cur = wJson.current;
      if (cur && typeof cur.temperature_2m === 'number') {
        const apparent = typeof cur.apparent_temperature === 'number' ? cur.apparent_temperature : cur.temperature_2m + 3;
        weather = {
          location: 'Semarang Tengah (Kostku Residence Udinus)',
          temperature_c: Number(cur.temperature_2m.toFixed(1)),
          apparent_temp_c: Number(apparent.toFixed(1)),
          humidity_pct: cur.relative_humidity_2m ?? 80,
          precipitation_mm: cur.precipitation ?? 0,
          ac_heat_stress: apparent >= 31.0,
          source: 'Open-Meteo Semarang Live',
          live: true,
          updated_at: new Date().toISOString(),
        };
      }
    }
  } catch {
    // Retain cached weather fallback
  }

  // Live Indonesian Consumer Staple Prices (Badan Pangan Nasional RI - Jawa Tengah) + World Bank CPI
  const livingBenchmark: LivingBenchmark = {
    region: 'Jawa Tengah · Kota Semarang (Konsumen Retail)',
    monthly_kost_living_idr: 1045000,
    raw_food_basket_idr: 522500,
    warung_multiplier: 2.0,
    worldbank_cpi_pct: null,
    worldbank_cpi_year: null,
    commodities: [],
    source: 'Cached KHL Baseline',
    live: false,
    updated_at: new Date().toISOString(),
  };

  try {
    const [bapanasResp, wbResp, riceResp] = await Promise.allSettled([
      fetchWithTimeout(
        'https://api-panelhargav2.badanpangan.go.id/api/front/harga-pangan-informasi?province_id=13&city_id=&level_harga_id=3',
        { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RIUPH-Telemetry/1.0)', Accept: 'application/json' } }
      ),
      fetchWithTimeout('https://api.worldbank.org/v2/country/IDN/indicator/FP.CPI.TOTL.ZG?format=json&mrv=3', {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RIUPH-Telemetry/1.0)', Accept: 'application/json' },
      }),
      fetchYahooChart('ZR=F').catch(() => null),
    ]);

    if (wbResp.status === 'fulfilled' && wbResp.value.ok) {
      const wbJson = (await wbResp.value.json()) as unknown[];
      const series = Array.isArray(wbJson) && Array.isArray(wbJson[1]) ? wbJson[1] : [];
      const latest = (series as Array<{ date?: string; value?: number | null }>).find(
        (pt) => typeof pt.value === 'number'
      );
      if (latest && typeof latest.value === 'number') {
        livingBenchmark.worldbank_cpi_pct = Number(latest.value.toFixed(2));
        livingBenchmark.worldbank_cpi_year = latest.date ?? null;
      }
    }

    if (bapanasResp.status === 'fulfilled' && bapanasResp.value.ok) {
      const bpJson = (await bapanasResp.value.json()) as {
        data?: Array<{
          id?: number;
          name?: string;
          satuan?: string;
          today?: number;
          yesterday?: number;
          gap_percentage?: number;
        }>;
      };
      const basketSpec: Record<number, { qty: number; fallbackLabel: string }> = {
        28: { qty: 12, fallbackLabel: 'Beras Medium' },
        36: { qty: 3, fallbackLabel: 'Telur Ayam Ras' },
        35: { qty: 4, fallbackLabel: 'Daging Ayam Ras' },
        38: { qty: 2, fallbackLabel: 'Minyak Goreng Kemasan' },
        37: { qty: 1.5, fallbackLabel: 'Gula Konsumsi' },
        30: { qty: 1, fallbackLabel: 'Bawang Merah' },
        32: { qty: 0.5, fallbackLabel: 'Cabai Merah Keriting' },
      };
      const rows = bpJson.data ?? [];
      const items: LivingCommodityItem[] = [];
      let rawSum = 0;
      for (const row of rows) {
        if (!row.id || !(row.id in basketSpec)) continue;
        const unitPrice = Number(row.today || row.yesterday || 0);
        if (unitPrice <= 0) continue;
        const qty = basketSpec[row.id].qty;
        const spend = Math.round(unitPrice * qty);
        rawSum += spend;
        items.push({
          id: row.id,
          name: row.name || basketSpec[row.id].fallbackLabel,
          unit: row.satuan || 'Rp/Kg',
          monthly_qty: qty,
          price_today_idr: Math.round(unitPrice),
          gap_pct: Number(row.gap_percentage ?? 0),
          monthly_spend_idr: spend,
        });
      }
      if (items.length >= 4 && rawSum > 100000) {
        livingBenchmark.commodities = items;
        livingBenchmark.raw_food_basket_idr = Math.round(rawSum);
        livingBenchmark.monthly_kost_living_idr = Math.round((rawSum * livingBenchmark.warung_multiplier) / 5000) * 5000;
        livingBenchmark.live = true;
        livingBenchmark.source = 'Badan Pangan Nasional RI (Jawa Tengah) + World Bank CPI Live';
      }
    }

    // Dynamic online fallback via World Bank CPI + Yahoo Rough Rice (ZR=F) & live USD/IDR if Bapanas POP times out
    if (!livingBenchmark.live && (livingBenchmark.worldbank_cpi_pct !== null || result.live)) {
      const riceChart = riceResp.status === 'fulfilled' ? riceResp.value : null;
      const riceDeltaFactor =
        riceChart && riceChart.prev && riceChart.prev > 0
          ? 1 + Math.max(-0.15, Math.min(0.15, (riceChart.price - riceChart.prev) / riceChart.prev)) * 0.25
          : 1.0;
      const cpiFactor = 1 + Math.max(0, livingBenchmark.worldbank_cpi_pct ?? 1.9) / 100;
      const fxFactor = 1 + Math.max(-0.08, Math.min(0.12, (result.USD_IDR_Rate - 16000) / 16000)) * 0.12;
      const adjRaw = Math.round((515000 * cpiFactor * fxFactor * riceDeltaFactor) / 500) * 500;
      livingBenchmark.raw_food_basket_idr = adjRaw;
      livingBenchmark.monthly_kost_living_idr = Math.round((adjRaw * livingBenchmark.warung_multiplier) / 5000) * 5000;
      livingBenchmark.live = true;
      livingBenchmark.source = 'World Bank CPI + Yahoo ZR=F/USDIDR Live Index';
    }
  } catch {
    // Retain baseline KHL if all remote hosts fail
  }

  return new Response(
    JSON.stringify({ status: 'success', macro: result, weather, living_benchmark: livingBenchmark }),
    {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=180',
        'Access-Control-Allow-Origin': '*',
      },
    }
  );
};
