export const UMK_SEMARANG_2026_IDR = 3701709;
export const UMP_JATENG_2026_IDR = 2327386;
export const KOSTKU_GRACE_PERIOD_DAYS = 2;
export const KOSTKU_DEFAULT_DAILY_LATE_FEE_IDR = 5000;
export const KOSTKU_GUEST_NIGHT_FEE_IDR = 25000;
export const PLN_TARIFFS_IDR_PER_KWH: Record<string, number> = {
  '900VA_Subsidi': 605.0,
  '900VA_RTM': 1352.0,
  '1300VA_R1': 1444.7,
  '2200VA_R1': 1444.7,
  '3500VA_R2': 1699.53,
};

export interface MacroDetail {
  symbol: string;
  price: number;
  prev: number | null;
  change_pct: number;
  annualized_vol_20d?: number;
}

export interface MacroSnapshot {
  DXY_Index: number;
  USD_IDR_Rate: number;
  JPY_Vol_Idx: number;
  IHSG_Composite: number;
  JPY_Rate?: number;
  EUR_IDR_Rate?: number;
  SGD_IDR_Rate?: number;
  JPY_IDR_Rate?: number;
  fx_provider?: string;
  source: string;
  live: boolean;
  fetched_symbols?: string[];
  details?: Record<string, MacroDetail>;
  updated_at?: string;
}

export interface WeatherSnapshot {
  location: string;
  temperature_c: number;
  apparent_temp_c: number;
  humidity_pct: number;
  precipitation_mm: number;
  ac_heat_stress: boolean;
  source: string;
  live: boolean;
  updated_at?: string;
}

export interface LivingCommodityItem {
  id: number;
  name: string;
  unit: string;
  monthly_qty: number;
  price_today_idr: number;
  gap_pct: number;
  monthly_spend_idr: number;
}

export interface LivingBenchmark {
  region: string;
  province_id?: number;
  city_id?: number;
  city_name?: string;
  price_date?: string;
  monthly_kost_living_idr: number;
  raw_food_basket_idr: number;
  warung_multiplier: number;
  worldbank_cpi_pct: number | null;
  worldbank_cpi_year: string | null;
  commodities: LivingCommodityItem[];
  source: string;
  live: boolean;
  updated_at?: string;
}

export interface KostKuPropertyItem {
  uid: string;
  kost_name: string;
  city: string;
  address: string;
  lat: number;
  lng: number;
  gmaps_url: string;
  source_db: string;
  is_production: boolean;
  room_count: number;
  prices_idr: number[];
  min_price_idr: number;
  max_price_idr: number;
  rating?: number;
  distance_km?: number;
}

export interface UmkHistoryItem {
  year: number;
  umk_semarang_idr: number;
  ump_jateng_idr: number;
  yoy_pct: number | null;
}

export interface LocationProfile {
  key: string;
  label: string;
  province: string;
  province_id: number;
  city_id: number;
  city_name: string;
  lat: number;
  lng: number;
  umk_2026: number;
  ump_2026: number;
  yoy_pct: number;
  legal_basis: string;
}

export const INDONESIA_LOCATION_PRESETS: LocationProfile[] = [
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

export function computeHaversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

export function findNearbyKostkuProperties(
  properties: KostKuPropertyItem[] | undefined,
  lat: number,
  lng: number,
  radiusKm = 35
): KostKuPropertyItem[] {
  if (!properties || properties.length === 0) return [];
  return properties
    .map((p) => ({
      ...p,
      distance_km: Number(computeHaversineKm(lat, lng, p.lat, p.lng).toFixed(1)),
    }))
    .filter((p) => p.distance_km <= radiusKm)
    .sort((a, b) => {
      if (a.distance_km !== b.distance_km) return a.distance_km - b.distance_km;
      return (b.is_production ? 1 : 0) - (a.is_production ? 1 : 0);
    });
}

export function resolveNearestLocationPreset(
  lat: number,
  lng: number,
  customLabel?: string
): LocationProfile {
  let best = INDONESIA_LOCATION_PRESETS[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const preset of INDONESIA_LOCATION_PRESETS) {
    const dist = (preset.lat - lat) ** 2 + (preset.lng - lng) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = preset;
    }
  }
  return {
    ...best,
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    label: customLabel && customLabel.trim() ? customLabel.trim().slice(0, 80) : `Pin Kustom (${best.label})`,
  };
}

export function isGoogleMapsShortUrl(raw: string): boolean {
  return /^https?:\/\/(maps\.app\.goo\.gl\/|goo\.gl\/maps\/)/i.test(raw.trim());
}

export function isGoogleMapsHost(host: string): boolean {
  const h = (host || '').trim().toLowerCase();
  return h === 'maps.app.goo.gl' || h === 'goo.gl' || h === 'google.com' || h.endsWith('.google.com');
}

export function extractGoogleMapsCoordsFromRedirect(
  finalUrl: string,
  htmlSnippet?: string
): { lat: number; lng: number } | null {
  try {
    const parsed = new URL(finalUrl);
    if (!isGoogleMapsHost(parsed.hostname)) {
      return null;
    }
    const direct = parseGoogleMapsInput(finalUrl);
    if (direct) return direct;

    const contParam = parsed.searchParams.get('continue');
    if (contParam) {
      try {
        const contParsed = new URL(contParam);
        if (isGoogleMapsHost(contParsed.hostname)) {
          const fromCont = parseGoogleMapsInput(contParam);
          if (fromCont) return fromCont;
        }
      } catch {
        // ignore malformed continue URL
      }
    }

    if (htmlSnippet) {
      return parseGoogleMapsInput(htmlSnippet.slice(0, 65536));
    }
  } catch {
    return null;
  }
  return null;
}

export function extractResolvedEdgeCoords(edgePayload: {
  resolved_maps_coords?: { lat?: number; lng?: number } | null;
}): { lat: number; lng: number } | null {
  const rc = edgePayload?.resolved_maps_coords;
  if (
    rc &&
    typeof rc.lat === 'number' &&
    typeof rc.lng === 'number' &&
    Number.isFinite(rc.lat) &&
    Number.isFinite(rc.lng)
  ) {
    return { lat: rc.lat, lng: rc.lng };
  }
  return null;
}

export function parseGoogleMapsInput(raw: string): { lat: number; lng: number } | null {
  const s = raw.trim();
  if (!s) return null;
  const isValidCoord = (lat: number, lng: number) =>
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180;

  // Match !3dLAT!4dLNG (Google Maps embed / place canonical)
  const bangMatch = s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (bangMatch) {
    const lat = Number(bangMatch[1]);
    const lng = Number(bangMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // Match @LAT,LNG in Google Maps URLs
  const atMatch = s.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // Match ?q=LAT,LNG or &ll=LAT,LNG or ?query=LAT,LNG
  const paramMatch = s.match(/[?&](?:q|ll|query|center)=(-?\d+(?:\.\d+)?)(?:,|%2C)(-?\d+(?:\.\d+)?)/i);
  if (paramMatch) {
    const lat = Number(paramMatch[1]);
    const lng = Number(paramMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // Match raw coordinate pair: "-6.9826, 110.4091"
  const rawMatch = s.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (rawMatch) {
    const lat = Number(rawMatch[1]);
    const lng = Number(rawMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  return null;
}

export interface UmkBenchmark {
  region: string;
  region_key?: string;
  city_label?: string;
  province_name?: string;
  province_id?: number;
  latitude?: number;
  longitude?: number;
  active_year: number;
  umk_semarang_idr: number;
  ump_jateng_idr: number;
  umk_regional_idr?: number;
  ump_regional_idr?: number;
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
  updated_at?: string;
}

export interface NormalizationFeatureStat {
  key: string;
  label: string;
  mean: number;
  std: number;
  min: number;
  max: number;
  median: number;
}

export interface NormalizationStats {
  method: string;
  fit_scope: string;
  feature_count: number;
  features: NormalizationFeatureStat[];
}

export interface ModelBenchmark {
  name: string;
  is_primary: boolean;
  is_cold_start_fallback?: boolean;
  threshold: number;
  tn: number;
  fp: number;
  fn: number;
  tp: number;
  accuracy: number;
  balanced_accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  pr_auc: number;
}

export interface AblationStage {
  stage: string;
  feature_count: number;
  roc_auc: number;
  pr_auc: number;
  f1_default_at_05: number;
}

export interface FeatureImportanceItem {
  key: string;
  feature: string;
  importance_pct: number;
  domain?: string;
  surrogate_weight?: number;
}

export interface ApplianceCatalogItem {
  id: string;
  name: string;
  watt: number;
  hours_per_day: number;
  duty_cycle: number;
  est_kwh_per_month: number;
  default_fee_monthly: number;
}

export interface TierSummaryItem {
  tier: string;
  total: number;
  actual_default: number;
  actual_safe: number;
  precision_in_tier: number;
  action: string;
}

export interface LearningCurvePoint {
  train_rows: number;
  calibrated_threshold: number;
  warning_threshold: number;
  roc_auc: number;
  pr_auc: number;
  tier3_precision: number;
  tier3_tp: number;
  tier3_fp: number;
  tier2_plus_recall: number;
  tier2_plus_precision: number;
  brier_score: number;
}

export interface Tier2Evaluation {
  warning_threshold: number;
  critical_threshold: number;
  combined_tier2_plus: {
    threshold: number;
    tn: number;
    fp: number;
    fn: number;
    tp: number;
    accuracy: number;
    balanced_accuracy: number;
    precision: number;
    recall: number;
    f1_score: number;
    roc_auc: number;
    pr_auc: number;
    specificity: number;
    alert_rate_pct: number;
  };
  tier2_only: {
    total: number;
    actual_default: number;
    actual_safe: number;
    precision: number;
    capture_share_of_defaults_pct: number;
  };
}

export interface PredictionInput {
  Monthly_Rent: number;
  Deposit_IDR?: number;
  Contract_Duration_Months?: number;
  Contract_Signed?: number;
  Income_Est?: number;
  Paid_Invoices_Count?: number;
  Late_History_Count: number;
  Days_Past_Due?: number;
  Daily_Late_Fee_IDR?: number;
  Tenure_Months?: number;
  Occupation_Status?: string;
  Room_Type: string;
  Room_Size_Sqm?: number;
  Electricity_Model: string;
  PLN_Tariff_Group?: string;
  Monthly_Kwh_Estimate?: number;
  Declared_Appliances_Count?: number;
  Appliance_Extra_Fee_IDR?: number;
  Open_Complaints_Count?: number;
  Facility_Review_Score?: number;
  SmartLock_Access_Count?: number;
  Overnight_Guest_Nights?: number;
  Inspection_Damage_Est_IDR?: number;
  Payment_Channel?: string;
  Kantin_Tx_Count?: number;
  Kantin_Spend_IDR?: number;
  Basic_Living_Cost?: number;
  Rent_to_Income_Ratio?: number;
  DXY_Index: number;
  USD_IDR_Rate: number;
  JPY_Vol_Idx: number;
  IHSG_Composite: number;
  Local_Temp_C?: number;
  Local_Humidity_Pct?: number;
  Rice_Price_IDR?: number;
  Egg_Price_IDR?: number;
  Inflation_CPI_Pct?: number;
  Dependents_Count?: number;
  Commute_Distance_Km?: number;
  Funding_Source?: string;
  Delta_SmartLock_30d?: number;
  Payment_Day_Drift?: number;
  Delta_Kwh_MoM?: number;
  scoring_mode?: 'auto' | 'full_db' | 'cold_start';
}

export interface KostKuTenantRecord {
  Tenant_ID: string;
  db_source?: string;
  name: string;
  email: string;
  kost_name: string;
  kost_uid: string;
  room_number: string;
  is_real_verified: boolean;
  observed_label?: number | null;
  unpaid_invoices: number;
  total_invoices: number;
  complaints_count: number;
  complaint_summary: string;
  iot_kwh?: number | null;
  high_kwh_load?: boolean;
  tx_count: number;
  has_ac_complaint: boolean;
  features: PredictionInput;
  prob_default_pct: number;
  p_env_pct: number;
  p_fin_pct: number;
  tier: string;
  severity: 'danger' | 'warning' | 'success';
  action: string;
}

export interface LinearSurrogateHead {
  intercept: number;
  weights: number[];
}

export interface SerializedDecisionTree {
  f: number[];
  t: number[];
  l: number[];
  r: number[];
  v: number[];
}

export interface DistilledTreeEnsemble {
  base_score: number;
  lr: number;
  trees: SerializedDecisionTree[];
  extra_cols?: string[];
}

export interface RiskDriverItem {
  key: string;
  label: string;
  detail: string;
  impact_pct: number;
  direction: 'risk' | 'protect';
}

export interface EdgeSurrogate {
  intercept: number;
  num_cols: string[];
  pruned_collinear_cols?: string[];
  num_mean: number[];
  num_scale: number[];
  cat_cols: string[];
  cat_categories: string[][];
  feature_names: string[];
  weights: number[];
  w_env?: number;
  w_fin?: number;
  env_surrogate?: LinearSurrogateHead | null;
  fin_surrogate?: LinearSurrogateHead | null;
  distilled_trees?: DistilledTreeEnsemble | null;
}

export interface EmpiricalUciBenchmarkItem {
  name: string;
  threshold: number;
  tn: number;
  fp: number;
  fn: number;
  tp: number;
  accuracy: number;
  balanced_accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  pr_auc: number;
  brier_score: number;
}

export interface KostKuLedgerSlice {
  transactions: number;
  tx_settled: number;
  tx_pending: number;
  unique_rooms: number;
  pos_orders: number;
  pos_paid: number;
  pos_unpaid: number;
  partner_orders: number;
  invoices: number;
  invoices_paid: number;
  invoices_unpaid: number;
  kosts: number;
  iot_meters: number;
  complaints: number;
  volume_idr: number;
  total_records: number;
}

export interface EmpiricalProvenance {
  honest_disclosure: string;
  uci_benchmark: {
    source: string;
    total_rows: number;
    train_rows: number;
    holdout_rows: number;
    default_count: number;
    safe_count: number;
    default_rate_pct: number;
    calibrated_threshold: number;
    top_feature_correlations?: Array<{ key: string; pearson_r: number }>;
    hierarchical_metrics: Omit<EmpiricalUciBenchmarkItem, 'name'>;
    baseline_benchmarks: EmpiricalUciBenchmarkItem[];
  };
  uci_vs_bootstrap_comparison?: {
    uci_roc_auc: number;
    bootstrap_roc_auc: number;
    roc_auc_gap: number;
    uci_pr_auc: number;
    bootstrap_pr_auc: number;
    uci_precision_calibrated: number;
    uci_fp_out_of_holdout: number;
    uci_holdout_rows: number;
    uci_top_corr_r: number;
    bootstrap_top_corr_r: number;
    summary: string;
  };
  kostku_ledger_stats: {
    production: KostKuLedgerSlice;
    mitra_network: KostKuLedgerSlice;
    combined_ledger_records: number;
    combined_transactions: number;
    combined_pos_orders: number;
    combined_invoices: number;
    combined_volume_idr: number;
  };
  historical_series_stats: {
    yahoo_trading_days: number;
    weather_archive_days: number;
    combined_daily_points: number;
    yahoo_date_range: string;
    weather_date_range: string;
    bapanas_live_commodities: number;
  };
  calibration_cohort_rows: number;
}

export interface RegulatoryBenchmarks {
  umk_semarang_2026_idr: number;
  ump_jateng_2026_idr: number;
  umk_legal_basis: string;
  pln_tariffs_idr_per_kwh: Record<string, number>;
  pln_legal_basis: string;
  dunning_grace_period_days?: number;
  dunning_daily_late_fee_idr?: number;
  guest_night_fee_idr?: number;
  kostku_policy_basis?: string;
}

export interface DataminingArtifacts {
  generated_at: string;
  dataset_source: string;
  regulatory_benchmarks?: RegulatoryBenchmarks;
  empirical_provenance?: EmpiricalProvenance;
  dataset_stats: {
    total_rows: number;
    train_rows: number;
    holdout_rows: number;
    default_rate_pct: number;
    safe_count: number;
    default_count: number;
    kostku_db_labeled_rows?: number;
  };
  primary_model: {
    architecture: string;
    calibrated_threshold: number;
    warning_threshold?: number;
    w_env?: number;
    w_fin?: number;
    metrics: ModelBenchmark extends infer T ? Omit<T, 'name' | 'is_primary'> : never;
  };
  benchmarks: ModelBenchmark[];
  ablation: AblationStage[];
  learning_curve?: LearningCurvePoint[];
  tier2_evaluation?: Tier2Evaluation;
  feature_importance: FeatureImportanceItem[];
  appliance_catalog?: ApplianceCatalogItem[];
  tier_summary: TierSummaryItem[];
  roc_curve: Array<{ fpr: number; tpr: number }>;
  macro_snapshot: MacroSnapshot;
  weather_snapshot?: WeatherSnapshot;
  living_benchmark?: LivingBenchmark;
  umk_benchmark?: UmkBenchmark;
  regional_benchmarks?: LocationProfile[];
  kostku_properties?: KostKuPropertyItem[];
  normalization_stats?: NormalizationStats;
  kostku_operational: KostKuTenantRecord[];
  edge_surrogate: EdgeSurrogate;
  calibration_audit?: {
    method: string;
    holdout_rows: number;
    ece: number;
    mce: number;
    brier_score: number;
    bins: Array<{
      bin_label: string;
      bin_low: number;
      bin_high: number;
      count: number;
      mean_predicted_prob: number;
      empirical_default_rate: number;
      abs_gap: number;
    }>;
    tier_calibration: Array<{
      tier: string;
      count: number;
      share_pct: number;
      mean_predicted_pct: number;
      empirical_default_pct: number;
    }>;
  };
  reference_cohort?: Array<{
    s: number;
    inc: number;
    rent: number;
    dep: number;
    dpd: number;
    late: number;
    cash: number;
    bti: number;
    room: string;
  }>;
  cold_start_model?: {
    architecture: string;
    feature_count: number;
    features_used: string[];
    calibrated_threshold: number;
    warning_threshold: number;
    metrics: ModelBenchmark extends infer T ? Omit<T, 'name' | 'is_primary' | 'is_cold_start_fallback'> : never;
    auc_delta_vs_full_db: number;
    pr_auc_delta_vs_full_db: number;
    top_features: FeatureImportanceItem[];
    edge_surrogate: EdgeSurrogate & {
      calibrated_threshold?: number;
      warning_threshold?: number;
    };
  };
  correlation_audit?: {
    fit_scope: string;
    pruned_collinear_twins: string[];
    target_correlations: Array<{
      key: string;
      label: string;
      pearson_r: number;
      spearman_rho: number;
      pruned_from_surrogate: boolean;
    }>;
    multicollinearity_pairs: Array<{
      feature_a: string;
      feature_b: string;
      pearson_r: number;
      pruned_from_surrogate: boolean;
    }>;
    categorical_default_rates: Record<
      string,
      Array<{ category: string; count: number; default_rate_pct: number }>
    >;
    data_provenance_ratio: {
      synthetic_bootstrap_rows: number;
      synthetic_train_rows: number;
      synthetic_holdout_rows: number;
      uci_real_human_rows: number;
      uci_holdout_rows: number;
      kostku_ledger_records: number;
      kostku_operational_tenants: number;
      kostku_real_verified_tenants: number;
      kostku_labeled_tenants: number;
      historical_daily_series: number;
    };
  };
  kostku_db_backtest?: {
    out_of_sample: boolean;
    total_operational_tenants: number;
    real_verified_tenants: number;
    labeled_rows: number;
    full_model_at_warn: (ModelBenchmark extends infer T ? Omit<T, 'name' | 'is_primary' | 'is_cold_start_fallback'> : never) | null;
    full_model_at_crit: (ModelBenchmark extends infer T ? Omit<T, 'name' | 'is_primary' | 'is_cold_start_fallback'> : never) | null;
    cold_start_at_warn: (ModelBenchmark extends infer T ? Omit<T, 'name' | 'is_primary' | 'is_cold_start_fallback'> : never) | null;
    records_masked: Array<{
      tenant_ref: string;
      db_source: string;
      is_real_verified: boolean;
      observed_label: number;
      full_prob_pct: number;
      cold_prob_pct: number;
      days_past_due: number;
      late_history_count: number;
    }>;
    multi_table_settlement_audit: {
      production: KostKuLedgerSlice;
      mitra_network: KostKuLedgerSlice;
      combined_ledger_records: number;
      combined_volume_idr: number;
    };
    caveat: string;
  };
  kmeans_clusters?: {
    algorithm: string;
    sample_size: number;
    features_used: string[];
    silhouette_score: number;
    pca_explained_variance_pct: number[];
    clusters: Array<{
      cluster_id: number;
      label: string;
      count: number;
      share_pct: number;
      default_rate_pct: number;
      avg_income_idr: number;
      avg_rent_idr: number;
      avg_bill_to_income: number;
      avg_discretionary_cash_idr: number;
      avg_dpd: number;
      avg_late_history: number;
      centroid_pca: [number, number];
    }>;
    points: Array<{
      x: number;
      y: number;
      cluster: number;
      payment_status: number;
    }>;
  };
}

export interface PredictionResult {
  status: 'success' | 'error';
  engine: string;
  scoring_mode_used?: 'full_db' | 'cold_start';
  prob_default_pct: number;
  prob_safe_pct: number;
  pred_binary: number;
  tier_title: string;
  tier_badge: 'danger' | 'warning' | 'success';
  action_recommendation: string;
  stage_breakdown: {
    level1_env_expert_pct: number;
    level1_fin_expert_pct: number;
    level2_soft_vote_pct: number;
    level3_rf_final_pct: number;
  };
  audit_metrics: {
    income_est_idr: number;
    deposit_idr?: number;
    net_deposit_idr?: number;
    deposit_coverage_ratio?: number;
    paid_invoice_ratio?: number;
    accrued_late_fee_idr?: number;
    guest_extra_fee_idr?: number;
    appliance_extra_fee_idr?: number;
    electricity_cost_idr?: number;
    total_room_bill_idr?: number;
    bill_to_income_ratio?: number;
    rent_to_income_ratio?: number;
    monthly_kwh_estimate?: number;
    basic_living_cost_idr?: number;
    kantin_spend_idr?: number;
    discretionary_cash_idr: number;
    macro_stress_idx: number;
    ac_token_flag: number;
    threshold_calibrated: number;
    warning_threshold?: number;
    normalized_top_features?: Array<{ key: string; raw: number; z_score: number }>;
    risk_drivers?: RiskDriverItem[];
    uncertainty_interval?: {
      lower_pct: number;
      upper_pct: number;
      margin_pct: number;
      coverage_target_pct: number;
      confidence_label: string;
    };
  };
  message?: string;
}

export interface CsvCohortEvaluation {
  filename: string;
  totalRows: number;
  skippedRows?: number;
  hasGroundTruth: boolean;
  defaultRatePct: number | null;
  tierCounts: { danger: number; warning: number; success: number };
  avgProbPct: number;
  confusion?: { tn: number; fp: number; fn: number; tp: number; precision: number; recall: number };
  sampleRows: Array<{
    tenantId: string;
    roomType: string;
    monthlyRent: number;
    lateHistory: number;
    daysPastDue: number;
    probDefaultPct: number;
    tier: 'danger' | 'warning' | 'success';
    actual?: number;
  }>;
}

export const REQUIRED_CSV_COLUMNS = [
  'Room_Type',
  'Electricity_Model',
  'Monthly_Rent',
  'Late_History_Count',
  'DXY_Index',
  'USD_IDR_Rate',
  'JPY_Vol_Idx',
  'IHSG_Composite',
];

export const TEMPLATE_CSV_COLUMNS = [
  'Monthly_Rent',
  'Deposit_IDR',
  'Contract_Duration_Months',
  'Contract_Signed',
  'Income_Est',
  'Paid_Invoices_Count',
  'Late_History_Count',
  'Days_Past_Due',
  'Daily_Late_Fee_IDR',
  'Tenure_Months',
  'Occupation_Status',
  'Room_Type',
  'Room_Size_Sqm',
  'Electricity_Model',
  'PLN_Tariff_Group',
  'Monthly_Kwh_Estimate',
  'Declared_Appliances_Count',
  'Appliance_Extra_Fee_IDR',
  'Open_Complaints_Count',
  'Facility_Review_Score',
  'SmartLock_Access_Count',
  'Overnight_Guest_Nights',
  'Inspection_Damage_Est_IDR',
  'Payment_Channel',
  'Kantin_Tx_Count',
  'Kantin_Spend_IDR',
  'Basic_Living_Cost',
  'DXY_Index',
  'USD_IDR_Rate',
  'JPY_Vol_Idx',
  'IHSG_Composite',
  'Local_Temp_C',
  'Local_Humidity_Pct',
  'Rice_Price_IDR',
  'Egg_Price_IDR',
  'Inflation_CPI_Pct',
];

export function computeEngineeredFeatures(
  input: PredictionInput,
  fallbackUmkIdr: number = UMK_SEMARANG_2026_IDR
) {
  const rent =
    input.Monthly_Rent !== undefined && Number.isFinite(Number(input.Monthly_Rent))
      ? Math.max(0, Number(input.Monthly_Rent))
      : 1500000;
  const Deposit_IDR =
    input.Deposit_IDR !== undefined && Number.isFinite(Number(input.Deposit_IDR))
      ? Math.max(0, Number(input.Deposit_IDR))
      : 500000;
  const Contract_Duration_Months = Math.max(
    1,
    Math.min(24, Math.floor(Number(input.Contract_Duration_Months) || 6))
  );
  const Contract_Signed = input.Contract_Signed !== undefined ? (Number(input.Contract_Signed) > 0 ? 1 : 0) : 1;
  const explicitIncome =
    input.Income_Est !== undefined && Number.isFinite(Number(input.Income_Est)) && Number(input.Income_Est) > 0
      ? Number(input.Income_Est)
      : undefined;
  const legacyRatio = Math.min(Math.max(Number(input.Rent_to_Income_Ratio) || 0.4, 0.05), 1.0);
  const Income_Est =
    explicitIncome !== undefined
      ? explicitIncome
      : rent > 0 && input.Rent_to_Income_Ratio !== undefined && Number(input.Rent_to_Income_Ratio) > 0
      ? Math.round(rent / legacyRatio)
      : fallbackUmkIdr;

  const Paid_Invoices_Count = Math.max(0, Math.floor(Number(input.Paid_Invoices_Count ?? 3) || 0));
  const Late_History_Count = Math.max(0, Math.floor(Number(input.Late_History_Count) || 0));
  const Days_Past_Due = Math.max(0, Math.min(60, Math.floor(Number(input.Days_Past_Due) || 0)));
  const Daily_Late_Fee_IDR =
    input.Daily_Late_Fee_IDR !== undefined && Number.isFinite(Number(input.Daily_Late_Fee_IDR))
      ? Math.max(0, Number(input.Daily_Late_Fee_IDR))
      : KOSTKU_DEFAULT_DAILY_LATE_FEE_IDR;
  const Tenure_Months =
    input.Tenure_Months !== undefined && Number.isFinite(Number(input.Tenure_Months))
      ? Math.max(0, Math.min(120, Math.floor(Number(input.Tenure_Months))))
      : 6;
  const Occupation_Status = input.Occupation_Status || 'Pekerja Tetap';
  const Room_Type = input.Room_Type || 'Kamar AC';
  const Room_Size_Sqm =
    input.Room_Size_Sqm !== undefined && Number.isFinite(Number(input.Room_Size_Sqm))
      ? Math.max(0, Number(input.Room_Size_Sqm))
      : Room_Type === 'Kamar AC'
      ? 14
      : 10.5;
  const Electricity_Model = input.Electricity_Model || 'Token Mandiri';
  const PLN_Tariff_Group = input.PLN_Tariff_Group || '1300VA_R1';
  const Monthly_Kwh_Estimate =
    input.Monthly_Kwh_Estimate !== undefined && Number.isFinite(Number(input.Monthly_Kwh_Estimate))
      ? Math.max(0, Number(input.Monthly_Kwh_Estimate))
      : Room_Type === 'Kamar AC'
      ? 185
      : 65;
  const Declared_Appliances_Count = Math.max(0, Math.floor(Number(input.Declared_Appliances_Count) || 0));
  const Appliance_Extra_Fee_IDR = Math.max(0, Number(input.Appliance_Extra_Fee_IDR) || 0);
  const Open_Complaints_Count = Math.max(0, Math.floor(Number(input.Open_Complaints_Count) || 0));
  const Facility_Review_Score = Math.min(
    5.0,
    Math.max(1.0, Number(input.Facility_Review_Score ?? 4.5) || 4.5)
  );
  const SmartLock_Access_Count = Math.max(
    0,
    Math.floor(Number(input.SmartLock_Access_Count ?? 45) || 0)
  );
  const Overnight_Guest_Nights = Math.max(
    0,
    Math.min(30, Math.floor(Number(input.Overnight_Guest_Nights) || 0))
  );
  const Inspection_Damage_Est_IDR = Math.max(0, Number(input.Inspection_Damage_Est_IDR) || 0);
  const Payment_Channel = input.Payment_Channel || 'QRIS';
  const Kantin_Tx_Count = Math.max(0, Math.floor(Number(input.Kantin_Tx_Count ?? 2) || 0));
  const Kantin_Spend_IDR = Math.max(0, Number(input.Kantin_Spend_IDR ?? 75000) || 0);

  const dxy = Number(input.DXY_Index) || 104.95;
  const usdIdr = Number(input.USD_IDR_Rate) || 18400;
  const jpyVol = Number(input.JPY_Vol_Idx) || 4.92;
  const ihsg = Number(input.IHSG_Composite) || 5410.69;
  const Local_Temp_C = Number(input.Local_Temp_C) || 29.4;
  const Local_Humidity_Pct = Number(input.Local_Humidity_Pct) || 76;
  const Rice_Price_IDR = Math.max(5000, Number(input.Rice_Price_IDR) || 13450);
  const Egg_Price_IDR = Math.max(10000, Number(input.Egg_Price_IDR) || 28600);
  const Inflation_CPI_Pct = Number(input.Inflation_CPI_Pct) || 2.35;

  const Basic_Living_Cost =
    input.Basic_Living_Cost !== undefined && Number.isFinite(Number(input.Basic_Living_Cost))
      ? Math.max(0, Number(input.Basic_Living_Cost))
      : 1050000;

  const isKost = rent > 0;
  const plnRate = PLN_TARIFFS_IDR_PER_KWH[PLN_Tariff_Group] ?? 1444.7;
  const Electricity_Cost_IDR =
    isKost && Electricity_Model === 'Token Mandiri' ? Math.round(Monthly_Kwh_Estimate * plnRate) : 0;
  const Accrued_Late_Fee_IDR = isKost
    ? Math.max(0, Days_Past_Due - KOSTKU_GRACE_PERIOD_DAYS) * Daily_Late_Fee_IDR
    : 0;
  const Guest_Extra_Fee_IDR = isKost ? Overnight_Guest_Nights * KOSTKU_GUEST_NIGHT_FEE_IDR : 0;
  const Total_Room_Bill_IDR = isKost
    ? rent +
      Electricity_Cost_IDR +
      Appliance_Extra_Fee_IDR +
      Accrued_Late_Fee_IDR +
      Guest_Extra_Fee_IDR
    : 0;

  const Net_Deposit_IDR = Math.max(0, Deposit_IDR - Inspection_Damage_Est_IDR);
  const Deposit_Coverage_Ratio = isKost
    ? Math.min(4.0, Math.max(0, Net_Deposit_IDR / Math.max(rent, 1)))
    : Net_Deposit_IDR > 0
    ? 1.0
    : 0.0;
  const Deposit_Quote_Ratio = isKost
    ? Math.min(4.0, Math.max(0, Deposit_IDR / Math.max(rent, 1)))
    : Deposit_IDR > 0
    ? 1.0
    : 0.0;
  const Paid_Invoice_Ratio =
    Paid_Invoices_Count / Math.max(Paid_Invoices_Count + Late_History_Count, 1);
  const Rent_to_Income_Ratio = !isKost
    ? 0
    : Math.min(Math.max(rent / Math.max(Income_Est, 1), 0.0), 2.5);
  const Bill_to_Income_Ratio = !isKost
    ? 0
    : Math.min(Math.max(Total_Room_Bill_IDR / Math.max(Income_Est, 1), 0.0), 3.0);
  const Living_Cost_Ratio = Math.max(0, Basic_Living_Cost / Math.max(Income_Est, 1));
  const Dependents_Count = Math.max(0, Math.min(8, Math.floor(Number(input.Dependents_Count ?? 0) || 0)));
  const Commute_Distance_Km = Math.max(0, Math.min(60, Number(input.Commute_Distance_Km ?? 4.0) || 0));
  const Commute_Cost_IDR = Math.round((Commute_Distance_Km * 2.0 * 22.0 * 1600.0) / 10000) * 10000;
  const Funding_Source = String(input.Funding_Source || 'Gaji Sendiri');
  const Delta_SmartLock_30d = Math.max(-80, Math.min(80, Math.round(Number(input.Delta_SmartLock_30d ?? 0) || 0)));
  const Payment_Day_Drift = Math.max(-15, Math.min(30, Math.round(Number(input.Payment_Day_Drift ?? 0) || 0)));
  const Delta_Kwh_MoM = Math.max(-150, Math.min(250, Number(input.Delta_Kwh_MoM ?? 0) || 0));
  const effKantinSpend = isKost ? Kantin_Spend_IDR : 0;
  const Discretionary_Cash =
    Income_Est - Total_Room_Bill_IDR - Basic_Living_Cost - effKantinSpend - Commute_Cost_IDR - Dependents_Count * 350000;
  const Cold_Start_Cash_Buffer =
    Income_Est - rent - Basic_Living_Cost - Commute_Cost_IDR - Dependents_Count * 350000;
  const Late_Rent_Interact = (Late_History_Count + Days_Past_Due / 7.0) * Bill_to_Income_Ratio;
  const AC_Token_Flag = Room_Type === 'Kamar AC' && Electricity_Model === 'Token Mandiri' ? 1 : 0;
  const Thermal_AC_Load =
    Monthly_Kwh_Estimate *
    (1.0 +
      Math.max(0.0, Local_Temp_C - 28.0) * 0.05 +
      Math.max(0.0, Local_Humidity_Pct - 70.0) * 0.008);
  const Food_Inflation_Pressure =
    Rice_Price_IDR / 13200.0 - 1.0 + (Egg_Price_IDR / 28500.0 - 1.0) + Inflation_CPI_Pct / 100.0;
  const Macro_Stress_Idx =
    0.12 * (dxy - 104.0) +
    0.0004 * (usdIdr - 16000.0) +
    0.03 * (jpyVol - 16.0) -
    0.0005 * (ihsg - 7400.0) +
    0.45 * Food_Inflation_Pressure;

  return {
    Monthly_Rent: rent,
    Deposit_IDR,
    Net_Deposit_IDR,
    Deposit_Coverage_Ratio,
    Deposit_Quote_Ratio,
    Contract_Duration_Months,
    Contract_Signed,
    Income_Est,
    Paid_Invoices_Count,
    Paid_Invoice_Ratio,
    Late_History_Count,
    Days_Past_Due,
    Daily_Late_Fee_IDR,
    Accrued_Late_Fee_IDR,
    Tenure_Months,
    Occupation_Status,
    Room_Type,
    Room_Size_Sqm,
    Electricity_Model,
    PLN_Tariff_Group,
    Monthly_Kwh_Estimate,
    Electricity_Cost_IDR,
    Declared_Appliances_Count,
    Appliance_Extra_Fee_IDR,
    Open_Complaints_Count,
    Facility_Review_Score,
    SmartLock_Access_Count,
    Overnight_Guest_Nights,
    Guest_Extra_Fee_IDR,
    Inspection_Damage_Est_IDR,
    Total_Room_Bill_IDR,
    Rent_to_Income_Ratio,
    Bill_to_Income_Ratio,
    Payment_Channel,
    Kantin_Tx_Count,
    Kantin_Spend_IDR,
    Basic_Living_Cost,
    Living_Cost_Ratio,
    Discretionary_Cash,
    Cold_Start_Cash_Buffer,
    Dependents_Count,
    Commute_Distance_Km,
    Commute_Cost_IDR,
    Funding_Source,
    Delta_SmartLock_30d,
    Payment_Day_Drift,
    Delta_Kwh_MoM,
    Late_Rent_Interact,
    AC_Token_Flag,
    Thermal_AC_Load,
    DXY_Index: dxy,
    USD_IDR_Rate: usdIdr,
    JPY_Vol_Idx: jpyVol,
    IHSG_Composite: ihsg,
    Local_Temp_C,
    Local_Humidity_Pct,
    Rice_Price_IDR,
    Egg_Price_IDR,
    Inflation_CPI_Pct,
    Food_Inflation_Pressure,
    Macro_Stress_Idx,
  };
}

function sigmoid(z: number): number {
  if (z > 30) return 1;
  if (z < -30) return 0;
  return 1 / (1 + Math.exp(-z));
}

export function evaluateDistilledTrees(
  ensemble: DistilledTreeEnsemble,
  featureVec: number[]
): number {
  let logit = ensemble.base_score;
  const lr = ensemble.lr || 0.14;
  for (let i = 0; i < ensemble.trees.length; i++) {
    const tr = ensemble.trees[i];
    let node = 0;
    let steps = 0;
    while (tr.f[node] >= 0 && steps < 12) {
      const fIdx = tr.f[node];
      const fVal = featureVec[fIdx] ?? 0;
      node = fVal <= tr.t[node] ? tr.l[node] : tr.r[node];
      steps++;
    }
    logit += lr * (tr.v[node] ?? 0);
  }
  return sigmoid(logit);
}

const HUMAN_DRIVER_META: Record<string, { label: string; detailFn: (eng: ReturnType<typeof computeEngineeredFeatures>) => string }> = {
  num__Late_History_Count: {
    label: 'Riwayat Tagihan Telat / Belum Lunas',
    detailFn: (e) => `${e.Late_History_Count}x riwayat tunggakan`,
  },
  num__Days_Past_Due: {
    label: 'Lewat Jatuh Tempo (Due Date)',
    detailFn: (e) => `${e.Days_Past_Due} hari lewat tempo (grace 2 hr)`,
  },
  num__Bill_to_Income_Ratio: {
    label: 'Beban Total Tagihan vs Pendapatan',
    detailFn: (e) => `${Math.round(e.Bill_to_Income_Ratio * 100)}% dari Rp ${Math.round(e.Income_Est).toLocaleString('id-ID')}`,
  },
  num__Rent_to_Income_Ratio: {
    label: 'Beban Sewa vs Pendapatan Wilayah',
    detailFn: (e) => `${Math.round(e.Rent_to_Income_Ratio * 100)}% terhadap pendapatan`,
  },
  num__Deposit_Coverage_Ratio: {
    label: 'Proteksi Deposit Bersih',
    detailFn: (e) => `Deposit bersih Rp ${Math.round(e.Net_Deposit_IDR).toLocaleString('id-ID')} (${e.Deposit_Coverage_Ratio.toFixed(1)}x sewa)`,
  },
  num__Deposit_Quote_Ratio: {
    label: 'Proteksi Deposit Pengajuan',
    detailFn: (e) => `Deposit Rp ${Math.round(e.Deposit_IDR).toLocaleString('id-ID')} (${e.Deposit_Quote_Ratio.toFixed(1)}x sewa)`,
  },
  num__SmartLock_Access_Count: {
    label: 'Aktivitas SmartLock Pintu (30 Hari)',
    detailFn: (e) => `${e.SmartLock_Access_Count}x tap akses pintu`,
  },
  num__Paid_Invoice_Ratio: {
    label: 'Konsistensi Pelunasan Invoice',
    detailFn: (e) => `${Math.round(e.Paid_Invoice_Ratio * 100)}% invoice lunas tepat waktu`,
  },
  num__Contract_Duration_Months: {
    label: 'Durasi Kontrak Sewa',
    detailFn: (e) => `Kontrak ${e.Contract_Duration_Months} bulan`,
  },
  num__Contract_Signed: {
    label: 'Status Tanda Tangan Kontrak Digital',
    detailFn: (e) => (e.Contract_Signed > 0 ? 'Sudah TTD kontrak digital' : 'Belum TTD kontrak'),
  },
  num__Open_Complaints_Count: {
    label: 'Keluhan Fasilitas Kamar Aktif',
    detailFn: (e) => `${e.Open_Complaints_Count} komplain terbuka`,
  },
  num__Living_Cost_Ratio: {
    label: 'Beban Biaya Pokok Hidup KHL',
    detailFn: (e) => `KHL ${Math.round(e.Living_Cost_Ratio * 100)}% dari pendapatan`,
  },
  num__Macro_Stress_Idx: {
    label: 'Tekanan Makro (Kurs IDR / DXY / IHSG)',
    detailFn: (e) => `Kurs Rp ${Math.round(e.USD_IDR_Rate).toLocaleString('id-ID')} · Stress ${e.Macro_Stress_Idx >= 0 ? '+' : ''}${e.Macro_Stress_Idx.toFixed(2)}`,
  },
  num__AC_Token_Flag: {
    label: 'Beban Kamar AC + Token Mandiri',
    detailFn: (e) => (e.AC_Token_Flag > 0 ? `${e.Monthly_Kwh_Estimate} kWh (Rp ${Math.round(e.Electricity_Cost_IDR).toLocaleString('id-ID')})` : 'Non-Token / Non-AC'),
  },
  num__Inspection_Damage_Est_IDR: {
    label: 'Taksiran Kerusakan Fasilitas Kamar',
    detailFn: (e) => `Rp ${Math.round(e.Inspection_Damage_Est_IDR).toLocaleString('id-ID')}`,
  },
};

export function computeHumanRiskDrivers(
  input: PredictionInput,
  artifacts: DataminingArtifacts,
  fallbackUmkIdr: number = UMK_SEMARANG_2026_IDR
): RiskDriverItem[] {
  const eng = computeEngineeredFeatures(input, fallbackUmkIdr);
  const requestedMode = input.scoring_mode ?? 'auto';
  const zeroKostkuHistory =
    eng.Paid_Invoices_Count === 0 &&
    eng.Late_History_Count === 0 &&
    eng.Tenure_Months === 0 &&
    eng.SmartLock_Access_Count === 0;
  const useColdStart =
    Boolean(artifacts.cold_start_model?.edge_surrogate) &&
    (requestedMode === 'cold_start' ||
      (requestedMode !== 'full_db' && (eng.Monthly_Rent <= 0 || zeroKostkuHistory)));
  const sur =
    useColdStart && artifacts.cold_start_model?.edge_surrogate
      ? artifacts.cold_start_model.edge_surrogate
      : artifacts.edge_surrogate;

  const drivers: RiskDriverItem[] = [];
  for (let i = 0; i < sur.num_cols.length; i++) {
    const col = sur.num_cols[i] as keyof typeof eng;
    const rawVal = Number(eng[col] ?? 0);
    const zVal = Math.max(-3.5, Math.min(4.5, (rawVal - sur.num_mean[i]) / (sur.num_scale[i] || 1)));
    const w = sur.weights[i] ?? 0;
    const contribLogit = zVal * w;
    if (Math.abs(contribLogit) < 0.015) continue;
    const featKey = `num__${String(col)}`;
    const meta = HUMAN_DRIVER_META[featKey];
    if (!meta) continue;
    drivers.push({
      key: featKey,
      label: meta.label,
      detail: meta.detailFn(eng),
      impact_pct: Number((contribLogit * 15).toFixed(1)),
      direction: contribLogit >= 0 ? 'risk' : 'protect',
    });
  }

  let catOffset = sur.num_cols.length;
  for (let c = 0; c < sur.cat_cols.length; c++) {
    const colName = sur.cat_cols[c] as keyof PredictionInput;
    const val = String(input[colName] ?? eng[colName as keyof typeof eng] ?? '');
    const cats = sur.cat_categories[c] || [];
    for (let j = 1; j < cats.length; j++) {
      const w = sur.weights[catOffset++] ?? 0;
      if (val === cats[j] && Math.abs(w) >= 0.03) {
        const label =
          colName === 'Occupation_Status'
            ? `Pekerjaan: ${val}`
            : colName === 'Payment_Channel'
              ? `Kanal Bayar: ${val}`
              : colName === 'Room_Type'
                ? `Tipe Kamar: ${val}`
                : `${String(colName)}: ${val}`;
        drivers.push({
          key: `cat__${String(colName)}_${val}`,
          label,
          detail: w >= 0 ? 'Segmen korelasi tunggakan lebih tinggi' : 'Segmen histori bayar lebih stabil',
          impact_pct: Number((w * 15).toFixed(1)),
          direction: w >= 0 ? 'risk' : 'protect',
        });
      }
    }
  }

  return drivers.sort((a, b) => Math.abs(b.impact_pct) - Math.abs(a.impact_pct)).slice(0, 6);
}

function evaluateSurrogateVector(
  sur: EdgeSurrogate,
  input: PredictionInput,
  eng: ReturnType<typeof computeEngineeredFeatures>,
  useRawZForTrees = true
) {
  const treeVec: number[] = [];
  const linearVec: number[] = [];
  const normVector: Array<{ key: string; raw: number; z_score: number }> = [];
  for (let i = 0; i < sur.num_cols.length; i++) {
    const col = sur.num_cols[i] as keyof typeof eng;
    const rawVal = Number(eng[col] ?? 0);
    const rawZ = (rawVal - sur.num_mean[i]) / (sur.num_scale[i] || 1);
    const clampedZ = Math.max(-3.5, Math.min(4.5, rawZ));
    treeVec.push(useRawZForTrees ? rawZ : clampedZ);
    linearVec.push(clampedZ);
    normVector.push({
      key: String(sur.num_cols[i]),
      raw: Number(rawVal.toFixed(2)),
      z_score: Number(rawZ.toFixed(3)),
    });
  }
  normVector.sort((a, b) => Math.abs(b.z_score) - Math.abs(a.z_score));

  for (let c = 0; c < sur.cat_cols.length; c++) {
    const colName = sur.cat_cols[c] as keyof PredictionInput;
    const val = String(input[colName] ?? eng[colName as keyof typeof eng] ?? '');
    const cats = sur.cat_categories[c] || [];
    for (let j = 1; j < cats.length; j++) {
      const bit = val === cats[j] ? 1 : 0;
      treeVec.push(bit);
      linearVec.push(bit);
    }
  }

  const evalLinear = (intercept: number, weights: number[]) => {
    let acc = intercept;
    const n = Math.min(linearVec.length, weights.length);
    for (let i = 0; i < n; i++) acc += linearVec[i] * weights[i];
    return sigmoid(acc);
  };

  const extraTreeVals =
    sur.distilled_trees?.extra_cols?.map((col) => Number(eng[col as keyof typeof eng] ?? 0)) ?? [];
  const finalTreeVec = extraTreeVals.length > 0 ? [...treeVec, ...extraTreeVals] : treeVec;

  const prob = sur.distilled_trees?.trees?.length
    ? evaluateDistilledTrees(sur.distilled_trees, finalTreeVec)
    : evalLinear(sur.intercept, sur.weights);

  return { prob, normVector, evalLinear, treeVec: finalTreeVec, linearVec };
}

export function computeConformalInterval(
  probPct: number,
  isColdStart: boolean
): NonNullable<PredictionResult['audit_metrics']['uncertainty_interval']> {
  const margins = [1.8, 7.4, 7.0, 4.5, 4.0, 4.5, 6.3, 10.4, 9.4, 1.8];
  const idx = Math.min(9, Math.max(0, Math.floor(probPct / 10)));
  const marginPct = Number((margins[idx] * (isColdStart ? 1.35 : 1.0)).toFixed(1));
  const confidenceLabel =
    marginPct <= 3.0 ? 'Tinggi (Stabil)' : marginPct <= 7.0 ? 'Sedang' : 'Lebar (Borderline)';
  return {
    lower_pct: Number(Math.max(0, probPct - marginPct).toFixed(2)),
    upper_pct: Number(Math.min(100, probPct + marginPct).toFixed(2)),
    margin_pct: marginPct,
    coverage_target_pct: 90,
    confidence_label: confidenceLabel,
  };
}

export function predictEdgeCalibrated(
  input: PredictionInput,
  artifacts: DataminingArtifacts,
  fallbackUmkIdr: number = UMK_SEMARANG_2026_IDR
): PredictionResult {
  const eng = computeEngineeredFeatures(input, fallbackUmkIdr);
  const requestedMode = input.scoring_mode ?? 'auto';
  const zeroKostkuHistory =
    eng.Paid_Invoices_Count === 0 &&
    eng.Late_History_Count === 0 &&
    eng.Tenure_Months === 0 &&
    eng.SmartLock_Access_Count === 0;
  const useColdStart =
    Boolean(artifacts.cold_start_model?.edge_surrogate) &&
    (requestedMode === 'cold_start' ||
      (requestedMode !== 'full_db' && (eng.Monthly_Rent <= 0 || zeroKostkuHistory)));

  if (useColdStart && artifacts.cold_start_model) {
    const csModel = artifacts.cold_start_model;
    const csSur = csModel.edge_surrogate;
    const threshold = csModel.calibrated_threshold || csSur.calibrated_threshold || 0.55;
    const warningThreshold = csModel.warning_threshold ?? csSur.warning_threshold ?? 0.25;
    const { prob, normVector } = evaluateSurrogateVector(csSur, input, eng);

    let tierBadge: 'danger' | 'warning' | 'success' = 'success';
    let tierTitle =
      eng.Monthly_Rent <= 0
        ? 'Tier 1: Hijau (Daya Beli KHL Sehat · Non-Kost)'
        : 'Tier 1: Hijau (Affordability Kuat · Calon Penghuni Baru)';
    let actionRec =
      eng.Monthly_Rent <= 0
        ? 'Kas bebas pasca biaya pokok hidup KHL sehat (Sewa Rp 0); profil aman untuk pengajuan sewa kamar baru.'
        : 'Screening awal (0 histori DB) aman berdasarkan rasio sewa/pendapatan, KHL, dan makro live.';

    if (prob >= threshold) {
      tierBadge = 'danger';
      tierTitle =
        eng.Monthly_Rent <= 0
          ? 'Tier 3: Merah (Tekanan Makro & Rasio KHL Tinggi · Non-Kost)'
          : 'Tier 3: Merah (Risiko Tinggi Cold-Start / 0 Riwayat DB)';
      actionRec =
        eng.Monthly_Rent <= 0
          ? 'Non-Kost (Sewa Rp 0): Tekanan biaya hidup & makro tinggi; jika mengajukan sewa kost baru, wajibkan deposit penuh 1 bulan.'
          : 'Calon Penghuni Baru (0 Histori KostKu): Wajibkan deposit penuh 1 bulan + tanda tangan kontrak digital sebelum serah kunci.';
    } else if (prob >= warningThreshold) {
      tierBadge = 'warning';
      tierTitle =
        eng.Monthly_Rent <= 0
          ? 'Tier 2: Kuning (Screening Awal Tanpa Data KostKu)'
          : 'Tier 2: Kuning (Screening Calon Penghuni Baru Tanpa Histori)';
      actionRec =
        eng.Monthly_Rent <= 0
          ? 'Mode Non-Kost / Cold-Start: Pantau likuiditas KHL vs pendapatan serta fluktuasi inflasi pangan Bapanas.'
          : 'Belum ada riwayat invoice/SmartLock KostKu; verifikasi bukti pendapatan & pastikan kontrak TTD + deposit minimal 50% sewa.';
    }

    const csDrivers = computeHumanRiskDrivers(input, artifacts, fallbackUmkIdr);
    return {
      status: 'success',
      engine: csSur.distilled_trees?.trees?.length
        ? 'Edge Fallback Macro & Affordability (0 Data KostKu · Tiny-GBDT)'
        : 'Edge Fallback Macro & Affordability (0 Data KostKu)',
      scoring_mode_used: 'cold_start',
      prob_default_pct: Number((prob * 100).toFixed(2)),
      prob_safe_pct: Number(((1 - prob) * 100).toFixed(2)),
      pred_binary: prob >= threshold ? 1 : 0,
      tier_title: tierTitle,
      tier_badge: tierBadge,
      action_recommendation: actionRec,
      stage_breakdown: {
        level1_env_expert_pct: Number((prob * 100).toFixed(2)),
        level1_fin_expert_pct: Number((prob * 100).toFixed(2)),
        level2_soft_vote_pct: Number((prob * 100).toFixed(2)),
        level3_rf_final_pct: Number((prob * 100).toFixed(2)),
      },
      audit_metrics: {
        income_est_idr: Math.round(eng.Income_Est),
        deposit_idr: Math.round(eng.Deposit_IDR),
        net_deposit_idr: Math.round(eng.Net_Deposit_IDR),
        deposit_coverage_ratio: Number(eng.Deposit_Coverage_Ratio.toFixed(2)),
        paid_invoice_ratio: Number(eng.Paid_Invoice_Ratio.toFixed(3)),
        accrued_late_fee_idr: Math.round(eng.Accrued_Late_Fee_IDR),
        guest_extra_fee_idr: Math.round(eng.Guest_Extra_Fee_IDR),
        appliance_extra_fee_idr: Math.round(eng.Appliance_Extra_Fee_IDR),
        electricity_cost_idr: Math.round(eng.Electricity_Cost_IDR),
        total_room_bill_idr: Math.round(eng.Total_Room_Bill_IDR),
        bill_to_income_ratio: Number(eng.Bill_to_Income_Ratio.toFixed(4)),
        rent_to_income_ratio: Number(eng.Rent_to_Income_Ratio.toFixed(4)),
        monthly_kwh_estimate: Number(eng.Monthly_Kwh_Estimate.toFixed(1)),
        basic_living_cost_idr: Math.round(eng.Basic_Living_Cost),
        kantin_spend_idr: eng.Monthly_Rent > 0 ? Math.round(eng.Kantin_Spend_IDR) : 0,
        discretionary_cash_idr: Math.round(eng.Cold_Start_Cash_Buffer),
        macro_stress_idx: Number(eng.Macro_Stress_Idx.toFixed(4)),
        ac_token_flag: eng.AC_Token_Flag,
        threshold_calibrated: threshold,
        warning_threshold: warningThreshold,
        normalized_top_features: normVector.slice(0, 6),
        risk_drivers: csDrivers,
        uncertainty_interval: computeConformalInterval(Number((prob * 100).toFixed(2)), true),
      },
    };
  }

  const sur = artifacts.edge_surrogate;
  const threshold = artifacts.primary_model.calibrated_threshold || 0.78;
  const warningThreshold = artifacts.primary_model.warning_threshold ?? 0.27;
  const { prob, normVector, evalLinear } = evaluateSurrogateVector(sur, input, eng);

  const envProb = sur.env_surrogate
    ? evalLinear(sur.env_surrogate.intercept, sur.env_surrogate.weights)
    : sigmoid(
        -1.4 +
          eng.Open_Complaints_Count * 0.45 +
          Math.max(0, 4.0 - eng.Facility_Review_Score) * 0.4 +
          (eng.SmartLock_Access_Count < 12 ? 0.65 : 0) +
          eng.Declared_Appliances_Count * 0.15 +
          eng.Macro_Stress_Idx * 0.35
      );
  const finProb = sur.fin_surrogate
    ? evalLinear(sur.fin_surrogate.intercept, sur.fin_surrogate.weights)
    : sigmoid(
        -1.65 +
          eng.Late_History_Count * 0.72 +
          Math.max(0, eng.Days_Past_Due - KOSTKU_GRACE_PERIOD_DAYS) * 0.18 +
          (eng.Bill_to_Income_Ratio - 0.38) * 2.4 -
          eng.Deposit_Coverage_Ratio * 0.5 +
          (eng.Discretionary_Cash < 250000 ? 0.65 : -0.25)
      );

  const wEnv = sur.w_env ?? artifacts.primary_model.w_env ?? 0.5;
  const wFin = sur.w_fin ?? artifacts.primary_model.w_fin ?? 1 - wEnv;
  const voteComposite = wEnv * envProb + wFin * finProb;

  let tierBadge: 'danger' | 'warning' | 'success' = 'success';
  let tierTitle = 'Tier 1: Hijau (Aman / Kontrak & Pembayaran Lancar)';
  let actionRec = 'Kondisi Stabil: Pertahankan monitoring rutin H-10 via aplikasi KostKu.';

  if (prob >= threshold) {
    tierBadge = 'danger';
    tierTitle = 'Tier 3: Merah (Kritis / Potensi Gagal Bayar Tinggi)';
    actionRec =
      'Intervensi Dunning H-3: Negosiasi split-payment sebelum jatuh tempo & review jaminan deposit.';
  } else if (prob >= warningThreshold) {
    tierBadge = 'warning';
    tierTitle = 'Tier 2: Kuning (Waspada / Preventif Fasilitas & Kontrak)';
    actionRec =
      'Tindak lanjuti keluhan fasilitas kamar, audit beban kWh/elektronik tambahan, dan kirim pengingat sebelum grace period.';
  }

  const fullDrivers = computeHumanRiskDrivers(input, artifacts, fallbackUmkIdr);
  return {
    status: 'success',
    engine: sur.distilled_trees?.trees?.length
      ? 'Edge Tiny-GBDT Distilled (Stage 1/2/3 Calibrated)'
      : sur.env_surrogate
        ? 'Edge Dynamic Surrogate (Stage 1/2/3 Calibrated)'
        : 'Edge TypeScript Calibrated Surrogate',
    scoring_mode_used: 'full_db',
    prob_default_pct: Number((prob * 100).toFixed(2)),
    prob_safe_pct: Number(((1 - prob) * 100).toFixed(2)),
    pred_binary: prob >= threshold ? 1 : 0,
    tier_title: tierTitle,
    tier_badge: tierBadge,
    action_recommendation: actionRec,
    stage_breakdown: {
      level1_env_expert_pct: Number((envProb * 100).toFixed(2)),
      level1_fin_expert_pct: Number((finProb * 100).toFixed(2)),
      level2_soft_vote_pct: Number((voteComposite * 100).toFixed(2)),
      level3_rf_final_pct: Number((prob * 100).toFixed(2)),
    },
    audit_metrics: {
      income_est_idr: Math.round(eng.Income_Est),
      deposit_idr: Math.round(eng.Deposit_IDR),
      net_deposit_idr: Math.round(eng.Net_Deposit_IDR),
      deposit_coverage_ratio: Number(eng.Deposit_Coverage_Ratio.toFixed(2)),
      paid_invoice_ratio: Number(eng.Paid_Invoice_Ratio.toFixed(3)),
      accrued_late_fee_idr: Math.round(eng.Accrued_Late_Fee_IDR),
      guest_extra_fee_idr: Math.round(eng.Guest_Extra_Fee_IDR),
      appliance_extra_fee_idr: Math.round(eng.Appliance_Extra_Fee_IDR),
      electricity_cost_idr: Math.round(eng.Electricity_Cost_IDR),
      total_room_bill_idr: Math.round(eng.Total_Room_Bill_IDR),
      bill_to_income_ratio: Number(eng.Bill_to_Income_Ratio.toFixed(4)),
      rent_to_income_ratio: Number(eng.Rent_to_Income_Ratio.toFixed(4)),
      monthly_kwh_estimate: Number(eng.Monthly_Kwh_Estimate.toFixed(1)),
      basic_living_cost_idr: Math.round(eng.Basic_Living_Cost),
      kantin_spend_idr: eng.Monthly_Rent > 0 ? Math.round(eng.Kantin_Spend_IDR) : 0,
      discretionary_cash_idr: Math.round(eng.Discretionary_Cash),
      macro_stress_idx: Number(eng.Macro_Stress_Idx.toFixed(4)),
      ac_token_flag: eng.AC_Token_Flag,
      threshold_calibrated: threshold,
      warning_threshold: warningThreshold,
      normalized_top_features: normVector.slice(0, 6),
      risk_drivers: fullDrivers,
      uncertainty_interval: computeConformalInterval(Number((prob * 100).toFixed(2)), false),
    },
  };
}

function splitCsvLine(line: string): string[] {
  const res: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      res.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  res.push(cur.trim());
  return res;
}

export function parseAndEvaluateCsv(
  csvText: string,
  filename: string,
  artifacts: DataminingArtifacts
): CsvCohortEvaluation {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error('File CSV harus memiliki header dan minimal 1 baris data.');
  }

  const headers = splitCsvLine(lines[0]);
  const missing = REQUIRED_CSV_COLUMNS.filter((col) => !headers.includes(col));
  if (missing.length > 0) {
    throw new Error(`Kolom wajib tidak lengkap: ${missing.join(', ')}`);
  }

  const idxMap: Record<string, number> = {};
  headers.forEach((h, i) => {
    idxMap[h] = i;
  });

  const hasGroundTruth = headers.includes('Payment_Status');
  const tierCounts = { danger: 0, warning: 0, success: 0 };
  let probSum = 0;
  let actualDefaults = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;
  let tp = 0;
  let skippedRows = 0;

  const sampleRows: CsvCohortEvaluation['sampleRows'] = [];

  for (let i = 1; i < lines.length; i++) {
    const vals = splitCsvLine(lines[i]);
    if (vals.length < headers.length) {
      skippedRows++;
      continue;
    }

    const getStr = (k: string, fb = '') =>
      idxMap[k] !== undefined ? vals[idxMap[k]] ?? fb : fb;
    const getNum = (k: string, fb = 0) => {
      if (idxMap[k] === undefined) return fb;
      const n = Number(vals[idxMap[k]]);
      return Number.isFinite(n) ? n : fb;
    };
    const getPos = (k: string, fb = 0, maxVal?: number) => {
      const clamped = Math.max(0, getNum(k, fb));
      return maxVal !== undefined ? Math.min(maxVal, clamped) : clamped;
    };

    const input: PredictionInput = {
      Monthly_Rent: getPos('Monthly_Rent', 1500000, 25000000),
      Deposit_IDR: getPos('Deposit_IDR', 500000, 50000000),
      Contract_Duration_Months: Math.min(24, Math.max(1, Math.round(getNum('Contract_Duration_Months', 6)))),
      Contract_Signed: getNum('Contract_Signed', 1) > 0 ? 1 : 0,
      Income_Est: idxMap['Income_Est'] !== undefined ? getPos('Income_Est', 0, 100000000) : undefined,
      Paid_Invoices_Count: Math.round(getPos('Paid_Invoices_Count', 3, 60)),
      Late_History_Count: Math.round(getPos('Late_History_Count', 0, 24)),
      Days_Past_Due: Math.round(getPos('Days_Past_Due', 0, 60)),
      Daily_Late_Fee_IDR: getPos('Daily_Late_Fee_IDR', KOSTKU_DEFAULT_DAILY_LATE_FEE_IDR, 250000),
      Tenure_Months: Math.round(getPos('Tenure_Months', 6, 120)),
      Occupation_Status: getStr('Occupation_Status', 'Pekerja Tetap'),
      Room_Type: getStr('Room_Type', 'Kamar AC'),
      Room_Size_Sqm: idxMap['Room_Size_Sqm'] !== undefined ? Math.max(4, Math.min(100, getNum('Room_Size_Sqm', 14))) : undefined,
      Electricity_Model: getStr('Electricity_Model', 'Token Mandiri'),
      PLN_Tariff_Group: getStr('PLN_Tariff_Group', '1300VA_R1'),
      Monthly_Kwh_Estimate:
        idxMap['Monthly_Kwh_Estimate'] !== undefined ? getPos('Monthly_Kwh_Estimate', 150, 900) : undefined,
      Declared_Appliances_Count: Math.round(getPos('Declared_Appliances_Count', 0, 20)),
      Appliance_Extra_Fee_IDR: getPos('Appliance_Extra_Fee_IDR', 0, 5000000),
      Open_Complaints_Count: Math.round(getPos('Open_Complaints_Count', 0, 10)),
      Facility_Review_Score: Math.min(5, Math.max(1, getNum('Facility_Review_Score', 4.5))),
      SmartLock_Access_Count: Math.round(getPos('SmartLock_Access_Count', 45, 200)),
      Overnight_Guest_Nights: Math.round(getPos('Overnight_Guest_Nights', 0, 30)),
      Inspection_Damage_Est_IDR: getPos('Inspection_Damage_Est_IDR', 0, 50000000),
      Payment_Channel: getStr('Payment_Channel', 'QRIS'),
      Kantin_Tx_Count: Math.round(getPos('Kantin_Tx_Count', 2, 100)),
      Kantin_Spend_IDR: getPos('Kantin_Spend_IDR', 75000, 10000000),
      Basic_Living_Cost:
        idxMap['Basic_Living_Cost'] !== undefined
          ? getPos('Basic_Living_Cost', 1050000, 20000000)
          : artifacts.living_benchmark?.monthly_kost_living_idr ?? 1050000,
      Rent_to_Income_Ratio: idxMap['Rent_to_Income_Ratio'] !== undefined ? Math.min(1, Math.max(0.05, getNum('Rent_to_Income_Ratio', 0.4))) : undefined,
      DXY_Index: getNum('DXY_Index', artifacts.macro_snapshot.DXY_Index),
      USD_IDR_Rate: getNum('USD_IDR_Rate', artifacts.macro_snapshot.USD_IDR_Rate),
      JPY_Vol_Idx: getNum('JPY_Vol_Idx', artifacts.macro_snapshot.JPY_Vol_Idx),
      IHSG_Composite: getNum('IHSG_Composite', artifacts.macro_snapshot.IHSG_Composite),
      Local_Temp_C: getNum('Local_Temp_C', 29.4),
      Local_Humidity_Pct: getNum('Local_Humidity_Pct', 76),
      Rice_Price_IDR: getNum('Rice_Price_IDR', 13450),
      Egg_Price_IDR: getNum('Egg_Price_IDR', 28600),
      Inflation_CPI_Pct: getNum('Inflation_CPI_Pct', 2.35),
    };

    const pred = predictEdgeCalibrated(input, artifacts);
    tierCounts[pred.tier_badge]++;
    probSum += pred.prob_default_pct;

    let actual: number | undefined;
    if (hasGroundTruth) {
      actual = getNum('Payment_Status', 0) >= 1 ? 1 : 0;
      if (actual === 1) actualDefaults++;
      if (pred.pred_binary === 1 && actual === 1) tp++;
      if (pred.pred_binary === 1 && actual === 0) fp++;
      if (pred.pred_binary === 0 && actual === 1) fn++;
      if (pred.pred_binary === 0 && actual === 0) tn++;
    }

    if (sampleRows.length < 25) {
      sampleRows.push({
        tenantId: getStr('Tenant_ID', `ROW-${i}`),
        roomType: input.Room_Type,
        monthlyRent: input.Monthly_Rent,
        lateHistory: input.Late_History_Count,
        daysPastDue: input.Days_Past_Due ?? 0,
        probDefaultPct: pred.prob_default_pct,
        tier: pred.tier_badge,
        actual,
      });
    }
  }

  const totalRows = tierCounts.danger + tierCounts.warning + tierCounts.success;
  if (totalRows === 0) {
    throw new Error('Tidak ada baris valid yang dapat diproses dari CSV.');
  }

  sampleRows.sort((a, b) => b.probDefaultPct - a.probDefaultPct);

  return {
    filename,
    totalRows,
    skippedRows,
    hasGroundTruth,
    defaultRatePct: hasGroundTruth ? Number(((actualDefaults / totalRows) * 100).toFixed(2)) : null,
    tierCounts,
    avgProbPct: Number((probSum / totalRows).toFixed(2)),
    confusion: hasGroundTruth
      ? {
          tn,
          fp,
          fn,
          tp,
          precision: tp + fp > 0 ? Number(((tp / (tp + fp)) * 100).toFixed(2)) : 100,
          recall: tp + fn > 0 ? Number(((tp / (tp + fn)) * 100).toFixed(2)) : 0,
        }
      : undefined,
    sampleRows,
  };
}

export function formatIdr(val: number): string {
  return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
}

export interface CounterfactualWhatIfItem {
  label: string;
  beforePct: number;
  afterPct: number;
  deltaPoints: number;
  applyPatch: Partial<PredictionInput>;
}

export function computeCounterfactualWhatIfs(
  input: PredictionInput,
  artifacts: DataminingArtifacts,
  fallbackUmkIdr: number = UMK_SEMARANG_2026_IDR
): CounterfactualWhatIfItem[] {
  const baseRes = predictEdgeCalibrated(input, artifacts, fallbackUmkIdr);
  const beforePct = baseRes.prob_default_pct;
  const inc = Math.max(Number(input.Income_Est ?? fallbackUmkIdr), 100_000);
  const rent = Math.max(Number(input.Monthly_Rent ?? 0), 0);

  const scenarios: Array<{ label: string; patch: Partial<PredictionInput> }> = [
    {
      label: 'Melunasi tunggakan & DPD → 0 hari',
      patch: { Late_History_Count: 0, Days_Past_Due: 0 },
    },
    {
      label: 'Naikkan deposit ke 1,5× sewa + TTD Kontrak',
      patch: { Deposit_IDR: Math.round(rent * 1.5), Contract_Signed: 1 },
    },
    {
      label: 'Turunkan sewa kamar ke ≤ 35% pendapatan',
      patch: {
        Monthly_Rent:
          rent > 0 ? Math.min(rent, Math.round((inc * 0.35) / 50_000) * 50_000) : rent,
      },
    },
    {
      label: 'Pindah ke kamar Non-AC / hemat listrik',
      patch: { Room_Type: 'Non-AC', Monthly_Kwh_Estimate: 70 },
    },
  ];

  return scenarios.map((sc) => {
    const nextRes = predictEdgeCalibrated({ ...input, ...sc.patch }, artifacts, fallbackUmkIdr);
    const afterPct = nextRes.prob_default_pct;
    return {
      label: sc.label,
      beforePct,
      afterPct,
      deltaPoints: Number((afterPct - beforePct).toFixed(2)),
      applyPatch: sc.patch,
    };
  });
}

export interface SimilarReferenceResult {
  totalNeighbors: number;
  defaultCount: number;
  safeCount: number;
  defaultPct: number;
  safePct: number;
  topNeighbors: Array<{
    s: number;
    inc: number;
    rent: number;
    dep: number;
    dpd: number;
    late: number;
    cash: number;
    bti: number;
    room: string;
    distance: number;
  }>;
}

export function findSimilarReferenceCases(
  input: PredictionInput,
  artifacts: DataminingArtifacts,
  k: number = 25,
  fallbackUmkIdr: number = UMK_SEMARANG_2026_IDR
): SimilarReferenceResult {
  const cohort = artifacts.reference_cohort ?? [];
  if (cohort.length === 0) {
    return {
      totalNeighbors: 0,
      defaultCount: 0,
      safeCount: 0,
      defaultPct: 0,
      safePct: 0,
      topNeighbors: [],
    };
  }
  const eng = computeEngineeredFeatures(input, fallbackUmkIdr);
  const inc = Number(input.Income_Est ?? fallbackUmkIdr);
  const rent = Number(input.Monthly_Rent ?? 0);
  const dep = Number(input.Deposit_IDR ?? 0);
  const dpd = Number(input.Days_Past_Due ?? 0);
  const late = Number(input.Late_History_Count ?? 0);

  const scored = cohort
    .map((c) => {
      const dInc = (inc - c.inc) / 2_500_000;
      const dRent = (rent - c.rent) / 800_000;
      const dDep = (dep - c.dep) / 1_000_000;
      const dDpd = (dpd - c.dpd) / 10;
      const dLate = (late - c.late) / 2;
      const dBti = (eng.Bill_to_Income_Ratio - c.bti) / 0.25;
      const dCash = (eng.Discretionary_Cash - c.cash) / 1_500_000;
      const dist = Math.sqrt(
        dInc * dInc +
          dRent * dRent +
          dDep * dDep +
          dDpd * dDpd * 1.4 +
          dLate * dLate * 1.6 +
          dBti * dBti * 1.5 +
          dCash * dCash * 1.5
      );
      return { ...c, distance: Number(dist.toFixed(2)) };
    })
    .sort((a, b) => a.distance - b.distance);

  const nearest = scored.slice(0, Math.min(k, scored.length));
  const defaultCount = nearest.filter((n) => n.s === 1).length;
  const safeCount = nearest.length - defaultCount;
  return {
    totalNeighbors: nearest.length,
    defaultCount,
    safeCount,
    defaultPct: nearest.length ? Number(((defaultCount / nearest.length) * 100).toFixed(1)) : 0,
    safePct: nearest.length ? Number(((safeCount / nearest.length) * 100).toFixed(1)) : 0,
    topNeighbors: nearest.slice(0, 6),
  };
}

export interface FrequentTreeRuleItem {
  label: string;
  feature: string;
  count: number;
  pct: number;
}

const HUMAN_FEATURE_LABELS: Record<string, string> = {
  Late_History_Count: 'Riwayat Telat (x)',
  Days_Past_Due: 'Keterlambatan DPD (Hari)',
  Bill_to_Income_Ratio: 'Rasio Tagihan / Gaji',
  Rent_to_Income_Ratio: 'Rasio Sewa / Gaji',
  Discretionary_Cash: 'Kas Bebas Bulanan (Rp)',
  Cash_Deficit_Ratio: 'Rasio Defisit Kas',
  Deposit_Coverage_Ratio: 'Rasio Tutupan Deposit',
  Late_Rent_Interact: 'Interaksi Tunggakan × Sewa',
  Paid_Invoices_Count: 'Invoice Lunas (x)',
  SmartLock_Access_Count: 'Akses SmartLock / Bln',
  Monthly_Rent: 'Harga Sewa Bulanan (Rp)',
  Income_Est: 'Pendapatan Bulanan (Rp)',
  Basic_Living_Cost: 'Biaya Hidup KHL (Rp)',
  Monthly_Kwh_Estimate: 'Estimasi Listrik (kWh)',
  Macro_Stress_Idx: 'Indeks Tekanan Makro',
};

function cleanFeatureKey(raw: string): string {
  return raw.replace(/^num__/, '').replace(/^cat__/, '');
}

export function traceFrequentTreeRules(
  input: PredictionInput,
  artifacts: DataminingArtifacts,
  fallbackUmkIdr: number = UMK_SEMARANG_2026_IDR
): { totalTrees: number; rules: FrequentTreeRuleItem[] } {
  const eng = computeEngineeredFeatures(input, fallbackUmkIdr);
  const requestedMode = input.scoring_mode ?? 'auto';
  const zeroKostkuHistory =
    eng.Paid_Invoices_Count === 0 &&
    eng.Late_History_Count === 0 &&
    eng.Tenure_Months === 0 &&
    eng.SmartLock_Access_Count === 0;
  const useColdStart =
    Boolean(artifacts.cold_start_model?.edge_surrogate?.distilled_trees?.trees?.length) &&
    (requestedMode === 'cold_start' ||
      (requestedMode !== 'full_db' && (eng.Monthly_Rent <= 0 || zeroKostkuHistory)));

  const sur = useColdStart ? artifacts.cold_start_model!.edge_surrogate : artifacts.edge_surrogate;
  const dt = sur.distilled_trees;
  if (!dt || !dt.trees || dt.trees.length === 0) {
    return { totalTrees: 0, rules: [] };
  }
  const { treeVec } = evaluateSurrogateVector(sur, input, eng);
  const featureNames = sur.feature_names;
  const extraNames = dt.extra_cols ?? [];
  const allNames = [...featureNames, ...extraNames];
  const fullVec = treeVec;

  const counts = new Map<string, { feature: string; label: string; count: number }>();
  for (const tree of dt.trees) {
    let idx = 0;
    while (idx >= 0 && idx < tree.f.length) {
      const fIdx = tree.f[idx];
      if (fIdx < 0) break;
      const val = fullVec[fIdx] ?? 0;
      const thr = tree.t[idx];
      const goLeft = val <= thr;
      const rawName = cleanFeatureKey(allNames[fIdx] || `F${fIdx}`);
      const friendly = HUMAN_FEATURE_LABELS[rawName] || rawName;
      const op = goLeft ? '≤' : '>';
      const ruleKey = `${rawName} ${op} ${thr.toFixed(2)}`;
      const prev = counts.get(ruleKey);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(ruleKey, {
          feature: rawName,
          label: `${friendly} (${op} ${thr.toFixed(2)} z/norm)`,
          count: 1,
        });
      }
      idx = goLeft ? tree.l[idx] : tree.r[idx];
    }
  }

  const totalTrees = dt.trees.length;
  const rules = Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((r) => ({
      label: r.label,
      feature: r.feature,
      count: r.count,
      pct: Number(((r.count / totalTrees) * 100).toFixed(1)),
    }));
  return { totalTrees, rules };
}

export interface ShapleyCrossCheckResult {
  rows: Array<{
    key: string;
    label: string;
    shapleyDeltaPct: number;
    linearContribution: number;
    direction: 'risk_up' | 'risk_down' | 'neutral';
  }>;
  agreementCount: number;
  totalChecked: number;
  isConsistent: boolean;
}

export function computeShapleyCrossCheck(
  input: PredictionInput,
  artifacts: DataminingArtifacts,
  fallbackUmkIdr: number = UMK_SEMARANG_2026_IDR
): ShapleyCrossCheckResult {
  const baseRes = predictEdgeCalibrated(input, artifacts, fallbackUmkIdr);
  const baseProb = baseRes.prob_default_pct;
  const eng = computeEngineeredFeatures(input, fallbackUmkIdr);
  const sur = artifacts.edge_surrogate;

  const probes: Array<{
    key: string;
    label: string;
    neutralPatch: Partial<PredictionInput>;
    surrogateCol: string;
  }> = [
    {
      key: 'Late_History_Count',
      label: 'Riwayat Telat (x)',
      neutralPatch: { Late_History_Count: 0 },
      surrogateCol: 'num__Late_History_Count',
    },
    {
      key: 'Days_Past_Due',
      label: 'Hari Telat Berjalan (DPD)',
      neutralPatch: { Days_Past_Due: 0 },
      surrogateCol: 'num__Days_Past_Due',
    },
    {
      key: 'Monthly_Rent',
      label: 'Tarif Sewa Bulanan',
      neutralPatch: { Monthly_Rent: Math.round((input.Income_Est ?? fallbackUmkIdr) * 0.25) },
      surrogateCol: 'num__Bill_to_Income_Ratio',
    },
    {
      key: 'Income_Est',
      label: 'Pendapatan Bulanan',
      neutralPatch: { Income_Est: Math.max(fallbackUmkIdr, Number(input.Monthly_Rent ?? 1_000_000) * 3.2) },
      surrogateCol: 'num__Discretionary_Cash',
    },
    {
      key: 'Deposit_IDR',
      label: 'Deposit Jaminan',
      neutralPatch: { Deposit_IDR: Math.round(Number(input.Monthly_Rent ?? 1_000_000) * 1.5) },
      surrogateCol: 'num__Deposit_Coverage_Ratio',
    },
    {
      key: 'Room_Type',
      label: 'Tipe Kamar & Listrik',
      neutralPatch: { Room_Type: 'Non-AC', Monthly_Kwh_Estimate: 70 },
      surrogateCol: 'num__Monthly_Kwh_Estimate',
    },
  ];

  const rows = probes.map((p) => {
    const cfRes = predictEdgeCalibrated({ ...input, ...p.neutralPatch }, artifacts, fallbackUmkIdr);
    const shapleyDeltaPct = Number((baseProb - cfRes.prob_default_pct).toFixed(2));

    const fIdx = sur.feature_names.indexOf(p.surrogateCol);
    let linearContribution = 0;
    if (fIdx >= 0) {
      const { linearVec } = evaluateSurrogateVector(sur, input, eng);
      linearContribution = Number(((linearVec[fIdx] ?? 0) * (sur.weights[fIdx] ?? 0)).toFixed(3));
    }

    const direction: 'risk_up' | 'risk_down' | 'neutral' =
      shapleyDeltaPct > 0.25 ? 'risk_up' : shapleyDeltaPct < -0.25 ? 'risk_down' : 'neutral';

    return {
      key: p.key,
      label: p.label,
      shapleyDeltaPct,
      linearContribution,
      direction,
    };
  });

  rows.sort((a, b) => Math.abs(b.shapleyDeltaPct) - Math.abs(a.shapleyDeltaPct));
  const top5 = rows.slice(0, 5);
  let agreementCount = 0;
  for (const r of top5) {
    const sameSign =
      (r.shapleyDeltaPct >= 0 && r.linearContribution >= 0) ||
      (r.shapleyDeltaPct <= 0 && r.linearContribution <= 0) ||
      Math.abs(r.shapleyDeltaPct) < 0.3;
    if (sameSign) agreementCount += 1;
  }

  return {
    rows,
    agreementCount,
    totalChecked: top5.length,
    isConsistent: agreementCount >= 3,
  };
}
