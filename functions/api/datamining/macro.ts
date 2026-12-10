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
  EUR_IDR_Rate?: number;
  SGD_IDR_Rate?: number;
  JPY_IDR_Rate?: number;
  fx_provider?: string;
  source: string;
  live: boolean;
  fetched_symbols: string[];
  details: Record<string, MacroDetail>;
  updated_at: string;
}

interface UmkHistoryItem {
  year: number;
  umk_semarang_idr: number;
  ump_jateng_idr: number;
  yoy_pct: number | null;
}

interface UmkBenchmark {
  region: string;
  active_year: number;
  umk_semarang_idr: number;
  ump_jateng_idr: number;
  yoy_growth_pct: number;
  usd_idr_rate: number;
  umk_usd_equivalent: number;
  cpi_pct: number;
  real_purchasing_power_idr: number;
  khl_coverage_ratio: number;
  history: UmkHistoryItem[];
  legal_basis: string;
  live: boolean;
  source: string;
  updated_at: string;
}

const UMK_SEMARANG_HISTORY: Record<number, number> = {
  2022: 2835021,
  2023: 3060349,
  2024: 3243969,
  2025: 3454827,
  2026: 3701709,
};

const UMP_JATENG_HISTORY: Record<number, number> = {
  2022: 1813011,
  2023: 1958170,
  2024: 2036947,
  2025: 2169349,
  2026: 2327386,
};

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

function getEdgeCache(): Cache | null {
  try {
    const c = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
    return c ?? null;
  } catch {
    return null;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 4200): Promise<Response> {
  const ctrl = new AbortController();
  const extSignal = init.signal;
  const onExtAbort = () => ctrl.abort();
  if (extSignal) {
    if (extSignal.aborted) {
      ctrl.abort();
    } else {
      extSignal.addEventListener('abort', onExtAbort, { once: true });
    }
  }
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
    if (extSignal) {
      extSignal.removeEventListener('abort', onExtAbort);
    }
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

interface LocationProfile {
  key: string;
  label: string;
  province: string;
  province_id: number;
  city_id?: number;
  city_name?: string;
  lat: number;
  lng: number;
  umk_2026: number;
  ump_2026: number;
  yoy_pct: number;
  legal_basis: string;
}

const REGIONAL_BENCHMARKS: LocationProfile[] = [
  { key: 'semarang', label: 'Kota Semarang (UDINUS / KostKu)', province: 'Jawa Tengah', province_id: 13, city_id: 218, city_name: 'Kota Semarang', lat: -6.9826, lng: 110.4091, umk_2026: 3701709, ump_2026: 2327386, yoy_pct: 7.15, legal_basis: 'SK Gubernur Jateng No. 100.3.3.1/505 Tahun 2025' },
  { key: 'jakarta', label: 'DKI Jakarta (Jakarta Pusat)', province: 'DKI Jakarta', province_id: 11, city_id: 156, city_name: 'Kota Jakarta Pusat', lat: -6.1944, lng: 106.8229, umk_2026: 5729876, ump_2026: 5729876, yoy_pct: 6.17, legal_basis: 'Kepgub DKI Jakarta UMP 2026 (PP No. 49/2025)' },
  { key: 'bekasi', label: 'Kota Bekasi', province: 'Jawa Barat', province_id: 12, city_id: 181, city_name: 'Kota Bekasi', lat: -6.2383, lng: 106.9756, umk_2026: 5999443, ump_2026: 2317601, yoy_pct: 5.77, legal_basis: 'Kepgub Jawa Barat UMK 2026 (PP No. 49/2025)' },
  { key: 'bandung', label: 'Kota Bandung', province: 'Jawa Barat', province_id: 12, city_id: 179, city_name: 'Kota Bandung', lat: -6.9175, lng: 107.6191, umk_2026: 4737678, ump_2026: 2317601, yoy_pct: 5.77, legal_basis: 'Kepgub Jawa Barat UMK 2026 (PP No. 49/2025)' },
  { key: 'depok', label: 'Kota Depok (UI / Margonda)', province: 'Jawa Barat', province_id: 12, city_id: 182, city_name: 'Kota Depok', lat: -6.3646, lng: 106.8286, umk_2026: 5522662, ump_2026: 2317601, yoy_pct: 6.29, legal_basis: 'Kepgub Jawa Barat No. 561.7/Kep.862-Kesra/2025' },
  { key: 'sumedang', label: 'Kab. Sumedang (Jatinangor)', province: 'Jawa Barat', province_id: 12, city_id: 169, city_name: 'Kab. Sumedang', lat: -6.9277, lng: 107.7720, umk_2026: 3949856, ump_2026: 2317601, yoy_pct: 5.83, legal_basis: 'Kepgub Jawa Barat No. 561.7/Kep.862-Kesra/2025' },
  { key: 'tangerang', label: 'Kota Tangerang', province: 'Banten', province_id: 16, city_id: 268, city_name: 'Kota Tangerang', lat: -6.1783, lng: 106.6319, umk_2026: 5399406, ump_2026: 3100881, yoy_pct: 6.50, legal_basis: 'Kepgub Banten UMK 2026 (PP No. 49/2025)' },
  { key: 'yogyakarta', label: 'Kota Yogyakarta', province: 'D.I Yogyakarta', province_id: 14, city_id: 225, city_name: 'Kota Yogyakarta', lat: -7.7956, lng: 110.3695, umk_2026: 2827593, ump_2026: 2417495, yoy_pct: 6.78, legal_basis: 'Kepgub DIY UMK 2026 (PP No. 49/2025)' },
  { key: 'sleman', label: 'Kab. Sleman (UGM / UII)', province: 'D.I Yogyakarta', province_id: 14, city_id: 224, city_name: 'Kab. Sleman', lat: -7.7520, lng: 110.3880, umk_2026: 2624387, ump_2026: 2417495, yoy_pct: 6.40, legal_basis: 'Kepgub DIY No. 443 Tahun 2025' },
  { key: 'surakarta', label: 'Kota Surakarta (Solo)', province: 'Jawa Tengah', province_id: 13, city_id: 216, city_name: 'Kota Surakarta', lat: -7.5755, lng: 110.8243, umk_2026: 2570000, ump_2026: 2327386, yoy_pct: 6.66, legal_basis: 'SK Gubernur Jateng UMK 2026 (PP No. 49/2025)' },
  { key: 'surabaya', label: 'Kota Surabaya', province: 'Jawa Timur', province_id: 15, city_id: 262, city_name: 'Kota Surabaya', lat: -7.2575, lng: 112.7521, umk_2026: 5288796, ump_2026: 2446880, yoy_pct: 6.11, legal_basis: 'Kepgub Jawa Timur UMK 2026 (PP No. 49/2025)' },
  { key: 'malang', label: 'Kota Malang', province: 'Jawa Timur', province_id: 15, city_id: 257, city_name: 'Kota Malang', lat: -7.9797, lng: 112.6304, umk_2026: 3736101, ump_2026: 2446880, yoy_pct: 6.11, legal_basis: 'Kepgub Jawa Timur UMK 2026 (PP No. 49/2025)' },
  { key: 'kediri', label: 'Kota Kediri', province: 'Jawa Timur', province_id: 15, city_id: 255, city_name: 'Kota Kediri', lat: -7.8480, lng: 112.0178, umk_2026: 2742806, ump_2026: 2446880, yoy_pct: 6.63, legal_basis: 'Kepgub Jawa Timur No. 100.3.3.1/937/013/2025' },
  { key: 'denpasar', label: 'Kota Denpasar', province: 'Bali', province_id: 17, city_id: 280, city_name: 'Kota Denpasar', lat: -8.6705, lng: 115.2126, umk_2026: 3499878, ump_2026: 3207459, yoy_pct: 7.04, legal_basis: 'Kepgub Bali UMK 2026 (PP No. 49/2025)' },
  { key: 'mataram', label: 'Kota Mataram (Lombok)', province: 'Nusa Tenggara Barat', province_id: 18, city_id: 289, city_name: 'Kota Mataram', lat: -8.5770, lng: 116.1005, umk_2026: 3019015, ump_2026: 2673861, yoy_pct: 5.57, legal_basis: 'Kepgub NTB UMK 2026 (PP No. 49/2025)' },
  { key: 'medan', label: 'Kota Medan', province: 'Sumatera Utara', province_id: 2, city_id: 53, city_name: 'Kota Medan', lat: 3.5952, lng: 98.6722, umk_2026: 4335198, ump_2026: 3228971, yoy_pct: 7.90, legal_basis: 'Kepgub Sumatera Utara UMK 2026 (PP No. 49/2025)' },
  { key: 'makassar', label: 'Kota Makassar', province: 'Sulawesi Selatan', province_id: 27, city_id: 414, city_name: 'Kota Makassar', lat: -5.1477, lng: 119.4327, umk_2026: 4148719, ump_2026: 3921088, yoy_pct: 7.21, legal_basis: 'Kepgub Sulawesi Selatan UMK 2026 (PP No. 49/2025)' },
];

function resolveLocationProfile(
  regionParam: string | null,
  latParam: string | null,
  lngParam: string | null,
  labelParam: string | null
): LocationProfile {
  const key = (regionParam ?? '').trim().toLowerCase();
  const parsedLat = latParam !== null && latParam !== '' ? Number(latParam) : Number.NaN;
  const parsedLng = lngParam !== null && lngParam !== '' ? Number(lngParam) : Number.NaN;
  const hasCoords = Number.isFinite(parsedLat) && Number.isFinite(parsedLng);

  const matched = REGIONAL_BENCHMARKS.find((item) => item.key === key);
  if (matched) {
    return {
      ...matched,
      lat: hasCoords ? Number(parsedLat.toFixed(5)) : matched.lat,
      lng: hasCoords ? Number(parsedLng.toFixed(5)) : matched.lng,
      label: labelParam && labelParam.trim() ? labelParam.trim().slice(0, 80) : matched.label,
    };
  }
  if (hasCoords) {
    let best = REGIONAL_BENCHMARKS[0];
    let bestDist = Number.POSITIVE_INFINITY;
    for (const candidate of REGIONAL_BENCHMARKS) {
      const dist = (candidate.lat - parsedLat) ** 2 + (candidate.lng - parsedLng) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }
    return {
      ...best,
      lat: Number(parsedLat.toFixed(5)),
      lng: Number(parsedLng.toFixed(5)),
      label: labelParam && labelParam.trim() ? labelParam.trim().slice(0, 80) : `Pin Kustom (${best.label})`,
    };
  }
  return REGIONAL_BENCHMARKS[0];
}

function isGoogleHost(host: string): boolean {
  const h = host.toLowerCase();
  return h === 'maps.app.goo.gl' || h === 'goo.gl' || h === 'google.com' || h.endsWith('.google.com');
}

function extractCoordsFromMapsUrl(target: string): { lat: number; lng: number } | null {
  for (const pat of [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/i,
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|ll|query|center)=(-?\d+(?:\.\d+)?)(?:,|%2C)(-?\d+(?:\.\d+)?)/i,
  ]) {
    const m = target.match(pat);
    if (m) {
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) };
      }
    }
  }
  return null;
}

export const onRequestGet = async (context: { request: Request; waitUntil?: (p: Promise<unknown>) => void }) => {
  const startedAt = Date.now();
  const url = new URL(context.request.url);
  let paramRegion = url.searchParams.get('region');
  let paramLat = url.searchParams.get('lat');
  let paramLng = url.searchParams.get('lng');
  const paramLabel = url.searchParams.get('label');
  const rawMapsUrl = (url.searchParams.get('maps_url') ?? '').trim();
  const nocache = url.searchParams.get('nocache') === '1' || url.searchParams.has('_cb');
  let resolvedMapsCoords: { lat: number; lng: number } | null = null;
  const edgeCache = getEdgeCache();

  if (rawMapsUrl) {
    try {
      const parsedMaps = new URL(rawMapsUrl);
      const host = parsedMaps.hostname.toLowerCase();
      const allowed =
        (parsedMaps.protocol === 'https:' || parsedMaps.protocol === 'http:') &&
        (host === 'maps.app.goo.gl' ||
          (host === 'goo.gl' && parsedMaps.pathname.startsWith('/maps')) ||
          host === 'maps.google.com' ||
          (host === 'www.google.com' && parsedMaps.pathname.startsWith('/maps')));
      if (allowed) {
        resolvedMapsCoords = extractCoordsFromMapsUrl(rawMapsUrl);
        if (!resolvedMapsCoords && edgeCache && !nocache) {
          try {
            const shortCacheReq = new Request(
              `https://maps-cache.riuph.internal/v1?u=${encodeURIComponent(rawMapsUrl)}`
            );
            const cachedShort = await edgeCache.match(shortCacheReq);
            if (cachedShort) {
              const hit = (await cachedShort.json()) as { lat?: number; lng?: number };
              if (typeof hit.lat === 'number' && typeof hit.lng === 'number') {
                resolvedMapsCoords = { lat: hit.lat, lng: hit.lng };
              }
            }
          } catch {
            // ignore short cache miss/error
          }
        }
        if (!resolvedMapsCoords) {
          const rMaps = await fetchWithTimeout(
            rawMapsUrl,
            { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KostKu-Resolver/1.0)' } },
            3200
          );
          const finalUrl = rMaps.url || '';
          const finalParsed = finalUrl ? new URL(finalUrl) : null;
          if (finalParsed && isGoogleHost(finalParsed.hostname)) {
            resolvedMapsCoords = extractCoordsFromMapsUrl(finalUrl);
            if (!resolvedMapsCoords) {
              const contParam = finalParsed.searchParams.get('continue');
              if (contParam) {
                try {
                  const contParsed = new URL(contParam);
                  if (isGoogleHost(contParsed.hostname)) {
                    resolvedMapsCoords = extractCoordsFromMapsUrl(contParam);
                  }
                } catch {
                  // Ignore malformed continue param
                }
              }
            }
            if (!resolvedMapsCoords && rMaps.ok) {
              const htmlSnippet = (await rMaps.text()).slice(0, 65536);
              resolvedMapsCoords = extractCoordsFromMapsUrl(htmlSnippet);
            }
          }
          if (resolvedMapsCoords && edgeCache) {
            try {
              const shortCacheReq = new Request(
                `https://maps-cache.riuph.internal/v1?u=${encodeURIComponent(rawMapsUrl)}`
              );
              const p = edgeCache.put(
                shortCacheReq,
                new Response(JSON.stringify(resolvedMapsCoords), {
                  headers: {
                    'Content-Type': 'application/json',
                    'Cache-Control': 'public, max-age=600',
                  },
                })
              );
              if (context.waitUntil) context.waitUntil(p);
            } catch {
              // ignore cache write error
            }
          }
        }
        if (resolvedMapsCoords) {
          paramRegion = null;
          paramLat = String(resolvedMapsCoords.lat);
          paramLng = String(resolvedMapsCoords.lng);
        }
      }
    } catch {
      // Ignore invalid or unreachable share link
    }
  }

  const loc = resolveLocationProfile(paramRegion, paramLat, paramLng, paramLabel);
  const rawCityIdParam = url.searchParams.get('city_id');
  const resolvedCityId: number | undefined =
    rawCityIdParam && Number.isFinite(Number(rawCityIdParam)) ? Number(rawCityIdParam) : loc.city_id;
  const resolvedCityName: string | undefined = loc.city_name;
  loc.city_id = resolvedCityId;
  loc.city_name = resolvedCityName;

  const canonicalCacheReq = new Request(
    `https://macro-cache.riuph.internal/v2?key=${encodeURIComponent(loc.key)}&lat=${loc.lat.toFixed(3)}&lng=${loc.lng.toFixed(3)}&city=${resolvedCityId ?? ''}`
  );
  if (edgeCache && !nocache) {
    try {
      const cachedResp = await edgeCache.match(canonicalCacheReq);
      if (cachedResp) {
        const cachedPayload = (await cachedResp.json()) as Record<string, unknown>;
        return new Response(
          JSON.stringify({
            ...cachedPayload,
            resolved_maps_coords: resolvedMapsCoords,
            location: loc,
            meta: {
              latency_ms: Date.now() - startedAt,
              cache_status: 'HIT',
            },
          }),
          {
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'public, max-age=120',
              'Access-Control-Allow-Origin': '*',
              'X-Macro-Cache': 'HIT',
            },
          }
        );
      }
    } catch {
      // Fall through to live parallel fetch wave
    }
  }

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

  const livingBenchmark: LivingBenchmark & {
    province_id?: number;
    city_id?: number;
    city_name?: string;
    price_date?: string;
  } = {
    province_id: loc.province_id,
    city_id: resolvedCityId,
    city_name: resolvedCityName,
    region: `${loc.province} · ${resolvedCityName ?? loc.label}`,
    monthly_kost_living_idr: 1045000,
    raw_food_basket_idr: 522500,
    warung_multiplier: 2.0,
    worldbank_cpi_pct: null,
    worldbank_cpi_year: null,
    commodities: [],
    source: `Cached KHL Baseline (${resolvedCityName ?? loc.province})`,
    live: false,
    updated_at: new Date().toISOString(),
  };

  let weather: Record<string, unknown> = {
    location: loc.label,
    latitude: loc.lat,
    longitude: loc.lng,
    temperature_c: 29.0,
    apparent_temp_c: 32.5,
    humidity_pct: 80,
    precipitation_mm: 0,
    ac_heat_stress: true,
    source: `Cached Weather Baseline (${loc.label})`,
    live: false,
    updated_at: new Date().toISOString(),
  };

  let nearbyProperties: unknown[] = [];

  const cityUrl = `https://api-panelhargav2.badanpangan.go.id/api/front/harga-pangan-informasi?province_id=${loc.province_id}&city_id=${resolvedCityId ?? ''}&level_harga_id=3`;
  const relayParams = new URLSearchParams({
    region: loc.key,
    lat: String(loc.lat),
    lng: String(loc.lng),
    label: loc.label,
  });

  const bapanasCtrl = new AbortController();
  const bapanasHardStop = setTimeout(() => bapanasCtrl.abort(), 1200);

  // Single parallel upstream wave (Yahoo + Frankfurter + Open-Meteo + World Bank + Fast Bapanas-vs-Relay Race)
  const yahooPromise = Promise.all(
    symbols.map(async ([key, sym]) => {
      try {
        const chartUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1mo&interval=1d`;
        const resp = await fetchWithTimeout(
          chartUrl,
          { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RIUPH-Telemetry/1.0)' } },
          2200
        );
        if (!resp.ok) return;
        const payload = (await resp.json()) as {
          chart?: {
            result?: Array<{
              meta?: { regularMarketPrice?: number; chartPreviousClose?: number };
              indicators?: { quote?: Array<{ close?: Array<number | null> }> };
            }>;
          };
        };
        const item = payload.chart?.result?.[0];
        if (!item) return;
        const closes = (item.indicators?.quote?.[0]?.close ?? []).filter(
          (c): c is number => typeof c === 'number' && c > 0
        );
        const price = item.meta?.regularMarketPrice ?? closes[closes.length - 1];
        const prev = item.meta?.chartPreviousClose ?? closes[0] ?? price;
        if (typeof price !== 'number') return;

        result.fetched_symbols.push(sym);
        const changePct =
          typeof prev === 'number' && prev > 0
            ? Number((((price - prev) / prev) * 100).toFixed(2))
            : 0;
        const detail: MacroDetail = {
          symbol: sym,
          price: Number(price.toFixed(2)),
          prev: typeof prev === 'number' ? Number(prev.toFixed(2)) : null,
          change_pct: changePct,
        };
        if (key === 'dxy') result.DXY_Index = detail.price;
        if (key === 'usdidr') result.USD_IDR_Rate = detail.price;
        if (key === 'ihsg') result.IHSG_Composite = detail.price;
        if (key === 'jpy') {
          result.JPY_Rate = detail.price;
          if (closes.length >= 5) {
            const rets: number[] = [];
            for (let i = 1; i < closes.length; i++) {
              rets.push(Math.log(closes[i] / closes[i - 1]));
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

  const frankfurterPromise = fetchWithTimeout(
    'https://api.frankfurter.app/latest?from=USD&to=IDR,JPY,EUR,SGD',
    { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RIUPH-Telemetry/1.0)' } },
    2200
  ).catch(() => null);

  const weatherPromise = fetchWithTimeout(
    `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lng}&current=temperature_2m,relative_humidity_2m,precipitation,apparent_temperature&timezone=Asia%2FJakarta`,
    { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RIUPH-Telemetry/1.0)' } },
    2200
  ).catch(() => null);

  const wbPromise = fetchWithTimeout(
    'https://api.worldbank.org/v2/country/IDN/indicator/FP.CPI.TOTL.ZG?format=json&mrv=3',
    { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RIUPH-Telemetry/1.0)', Accept: 'application/json' } },
    2200
  ).catch(() => null);

  const bapanasPromise = fetchWithTimeout(
    cityUrl,
    {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RIUPH-Telemetry/1.0)', Accept: 'application/json' },
      signal: bapanasCtrl.signal,
    },
    1200
  ).catch(() => null);

  const relayPromise = fetchWithTimeout(
    `https://api-ml.riuph.me/api/macro/live?${relayParams.toString()}`,
    { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RIUPH-EdgeRelay/1.0)', Accept: 'application/json' } },
    2400
  )
    .then(async (r) => {
      if (!r.ok) return null;
      const relayJson = (await r.json()) as {
        living_benchmark?: LivingBenchmark & { province_id?: number; city_id?: number; city_name?: string; price_date?: string };
        nearby_properties?: unknown[];
      };
      if (relayJson.living_benchmark?.live && (relayJson.living_benchmark.commodities?.length ?? 0) >= 4) {
        bapanasCtrl.abort();
      }
      return relayJson;
    })
    .catch(() => null);

  const [, fxResp, wResp, wbResp, bpResp, relayJson] = await Promise.all([
    yahooPromise,
    frankfurterPromise,
    weatherPromise,
    wbPromise,
    bapanasPromise,
    relayPromise,
  ]);
  clearTimeout(bapanasHardStop);

  let fkOk = false;
  if (fxResp && fxResp.ok) {
    try {
      const fxJson = (await fxResp.json()) as {
        rates?: { IDR?: number; JPY?: number; EUR?: number; SGD?: number };
      };
      const rates = fxJson.rates;
      if (!result.fetched_symbols.includes('USDIDR=X') && typeof rates?.IDR === 'number') {
        result.USD_IDR_Rate = Number(rates.IDR.toFixed(2));
        result.fetched_symbols.push('frankfurter:USDIDR');
      }
      if (!result.fetched_symbols.includes('JPY=X') && typeof rates?.JPY === 'number') {
        result.JPY_Rate = Number(rates.JPY.toFixed(2));
      }
      if (typeof rates?.EUR === 'number' && rates.EUR > 0) {
        result.EUR_IDR_Rate = Number((result.USD_IDR_Rate / rates.EUR).toFixed(2));
      }
      if (typeof rates?.SGD === 'number' && rates.SGD > 0) {
        result.SGD_IDR_Rate = Number((result.USD_IDR_Rate / rates.SGD).toFixed(2));
      }
      const jpyRate = result.JPY_Rate || rates?.JPY || 0;
      if (jpyRate > 0) {
        result.JPY_IDR_Rate = Number((result.USD_IDR_Rate / jpyRate).toFixed(2));
      }
      fkOk = Boolean(rates);
    } catch {
      // ignore backup failure
    }
  }

  result.live = result.fetched_symbols.length >= 2;
  result.fx_provider =
    result.live && fkOk
      ? 'Cloudflare Edge · Yahoo Finance & Frankfurter ECB'
      : result.live
        ? 'Cloudflare Edge · Yahoo Finance Live'
        : 'Cached Market Baseline';
  result.source = result.fx_provider;

  if (wResp && wResp.ok) {
    try {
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
          location: loc.label,
          latitude: loc.lat,
          longitude: loc.lng,
          temperature_c: Number(cur.temperature_2m.toFixed(1)),
          apparent_temp_c: Number(apparent.toFixed(1)),
          humidity_pct: cur.relative_humidity_2m ?? 80,
          precipitation_mm: cur.precipitation ?? 0,
          ac_heat_stress: apparent >= 31.0,
          source: `Open-Meteo Live (${loc.label})`,
          live: true,
          updated_at: new Date().toISOString(),
        };
      }
    } catch {
      // Retain cached weather fallback
    }
  }

  try {
    if (wbResp && wbResp.ok) {
      const wbJson = (await wbResp.json()) as unknown[];
      const series = Array.isArray(wbJson) && Array.isArray(wbJson[1]) ? wbJson[1] : [];
      const latest = (series as Array<{ date?: string; value?: number | null }>).find(
        (pt) => typeof pt.value === 'number'
      );
      if (latest && typeof latest.value === 'number') {
        livingBenchmark.worldbank_cpi_pct = Number(latest.value.toFixed(2));
        livingBenchmark.worldbank_cpi_year = latest.date ?? null;
      }
    }

    const extractItems = (bpJson: {
      data?: Array<{
        id?: number;
        name?: string;
        satuan?: string;
        today?: number;
        yesterday?: number;
        yesterday_date?: string;
        gap_percentage?: number;
      }>;
    }) => {
      const basketSpec: Record<number, { qty: number; fallbackLabel: string }> = {
        28: { qty: 12, fallbackLabel: 'Beras Medium' },
        36: { qty: 3, fallbackLabel: 'Telur Ayam Ras' },
        35: { qty: 4, fallbackLabel: 'Daging Ayam Ras' },
        38: { qty: 2, fallbackLabel: 'Minyak Goreng Kemasan' },
        37: { qty: 1.5, fallbackLabel: 'Gula Konsumsi' },
        30: { qty: 1, fallbackLabel: 'Bawang Merah' },
        32: { qty: 0.5, fallbackLabel: 'Cabai Merah Keriting' },
      };
      const items: LivingCommodityItem[] = [];
      let rawSum = 0;
      let priceDate: string | undefined;
      for (const row of bpJson.data ?? []) {
        if (!row.id || !(row.id in basketSpec)) continue;
        const unitPrice = Number(row.today || row.yesterday || 0);
        if (unitPrice <= 0) continue;
        if (!priceDate && row.yesterday_date) priceDate = row.yesterday_date;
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
      return { items, rawSum, priceDate };
    };

    if (bpResp && bpResp.ok) {
      const bpJson = (await bpResp.json()) as { data?: Array<Record<string, unknown>> };
      const parsed = extractItems(bpJson as never);
      if (parsed.items.length >= 4 && parsed.rawSum > 100000) {
        livingBenchmark.commodities = parsed.items;
        livingBenchmark.raw_food_basket_idr = Math.round(parsed.rawSum);
        livingBenchmark.monthly_kost_living_idr =
          Math.round((parsed.rawSum * livingBenchmark.warung_multiplier) / 5000) * 5000;
        livingBenchmark.price_date = parsed.priceDate;
        livingBenchmark.live = true;
        livingBenchmark.source = `Badan Pangan Nasional RI Live (${resolvedCityName ?? loc.province}) + World Bank CPI`;
      }
    }

    if (relayJson) {
      if (Array.isArray(relayJson.nearby_properties)) {
        nearbyProperties = relayJson.nearby_properties;
      }
      if (
        !livingBenchmark.live &&
        relayJson.living_benchmark?.live &&
        (relayJson.living_benchmark.commodities?.length ?? 0) >= 4
      ) {
        Object.assign(livingBenchmark, relayJson.living_benchmark);
      }
    }

    // Conditional fallbacks ONLY if neither direct Bapanas nor Indonesian Relay returned live city data
    if (!livingBenchmark.live) {
      const [provResp, riceChart] = await Promise.all([
        resolvedCityId
          ? fetchWithTimeout(
              `https://api-panelhargav2.badanpangan.go.id/api/front/harga-pangan-informasi?province_id=${loc.province_id}&city_id=&level_harga_id=3`,
              { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RIUPH-Telemetry/1.0)', Accept: 'application/json' } },
              1800
            ).catch(() => null)
          : Promise.resolve(null),
        fetchYahooChart('ZR=F').catch(() => null),
      ]);

      if (provResp && provResp.ok) {
        const provJson = (await provResp.json()) as { data?: Array<Record<string, unknown>> };
        const parsed = extractItems(provJson as never);
        if (parsed.items.length >= 4 && parsed.rawSum > 100000) {
          livingBenchmark.commodities = parsed.items;
          livingBenchmark.raw_food_basket_idr = Math.round(parsed.rawSum);
          livingBenchmark.monthly_kost_living_idr =
            Math.round((parsed.rawSum * livingBenchmark.warung_multiplier) / 5000) * 5000;
          livingBenchmark.price_date = parsed.priceDate;
          livingBenchmark.live = true;
          livingBenchmark.source = `Badan Pangan Nasional RI Live (${loc.province}) + World Bank CPI`;
        }
      }

      if (!livingBenchmark.live && (livingBenchmark.worldbank_cpi_pct !== null || result.live)) {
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
    }
  } catch {
    // Retain baseline KHL if all remote hosts fail
  }

  const years = Object.keys(UMK_SEMARANG_HISTORY).map(Number).sort((a, b) => a - b);
  const currentYear = new Date().getUTCFullYear();
  const activeYear = Math.min(Math.max(currentYear, years[0]), years[years.length - 1]);
  const isSemarangDefault = loc.key === 'semarang' && activeYear !== 2026;
  const umkSemarangIdr = isSemarangDefault ? UMK_SEMARANG_HISTORY[activeYear] : loc.umk_2026;
  const umpJatengIdr = isSemarangDefault ? UMP_JATENG_HISTORY[activeYear] : loc.ump_2026;
  const prevUmkIdr = UMK_SEMARANG_HISTORY[activeYear - 1] ?? umkSemarangIdr;
  const yoyGrowthPct = isSemarangDefault
    ? Number((((umkSemarangIdr - prevUmkIdr) / Math.max(prevUmkIdr, 1)) * 100).toFixed(2))
    : loc.yoy_pct;
  const cpiPct = Number((livingBenchmark.worldbank_cpi_pct ?? 2.35).toFixed(2));
  const usdIdr = Number(result.USD_IDR_Rate.toFixed(2));
  const umkBenchmark: UmkBenchmark & {
    region_key: string;
    city_label: string;
    province_name: string;
    province_id: number;
    latitude: number;
    longitude: number;
    umk_regional_idr: number;
    ump_regional_idr: number;
  } = {
    region: `${loc.label}, ${loc.province}`,
    region_key: loc.key,
    city_label: loc.label,
    province_name: loc.province,
    province_id: loc.province_id,
    latitude: loc.lat,
    longitude: loc.lng,
    active_year: activeYear,
    umk_semarang_idr: umkSemarangIdr,
    ump_jateng_idr: umpJatengIdr,
    umk_regional_idr: umkSemarangIdr,
    ump_regional_idr: umpJatengIdr,
    yoy_growth_pct: yoyGrowthPct,
    usd_idr_rate: usdIdr,
    umk_usd_equivalent: Number((umkSemarangIdr / Math.max(usdIdr, 1)).toFixed(2)),
    cpi_pct: cpiPct,
    real_purchasing_power_idr: Math.round(umkSemarangIdr / (1 + Math.max(cpiPct, 0) / 100)),
    khl_coverage_ratio: Number(
      (umkSemarangIdr / Math.max(livingBenchmark.monthly_kost_living_idr, 1)).toFixed(2)
    ),
    history: years.map((yr) => {
      const curr = UMK_SEMARANG_HISTORY[yr];
      const prev = UMK_SEMARANG_HISTORY[yr - 1];
      return {
        year: yr,
        umk_semarang_idr: curr,
        ump_jateng_idr: UMP_JATENG_HISTORY[yr],
        yoy_pct: prev ? Number((((curr - prev) / prev) * 100).toFixed(2)) : null,
      };
    }),
    legal_basis: loc.legal_basis,
    live: result.live,
    source: `Kepgub UMK ${loc.province} + Live FX & World Bank CPI`,
    updated_at: new Date().toISOString(),
  };

  const basePayload = {
    status: 'success',
    location: loc,
    macro: result,
    weather,
    living_benchmark: livingBenchmark,
    umk_benchmark: umkBenchmark,
    nearby_properties: nearbyProperties,
  };

  if (edgeCache) {
    try {
      const cachePutPromise = edgeCache.put(
        canonicalCacheReq,
        new Response(JSON.stringify(basePayload), {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=120',
          },
        })
      );
      if (context.waitUntil) context.waitUntil(cachePutPromise);
    } catch {
      // Ignore cache write error
    }
  }

  return new Response(
    JSON.stringify({
      ...basePayload,
      resolved_maps_coords: resolvedMapsCoords,
      meta: {
        latency_ms: Date.now() - startedAt,
        cache_status: 'MISS',
      },
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=120',
        'Access-Control-Allow-Origin': '*',
        'X-Macro-Cache': 'MISS',
      },
    }
  );
};
