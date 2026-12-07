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

export interface MedicationPricelistItem {
  id: string;
  name: string;
  category: string;
  min_price_idr: number;
  max_price_idr: number;
  default_price_idr: number;
  typical_visits: number;
  bpjs_prob: number;
  bpjs_eligible: boolean;
  cohort_weight: number;
  train_count: number;
  train_share_sick_pct: number;
  mean_train_cost_idr: number;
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
  Water_Source: string;
  Water_pH: number;
  Water_Turbidity: string;
  Health_Issue_Last3M: number;
  Medical_Shock_Cost: number;
  Medical_Visit_Count?: number;
  BPJS_Status?: 'Ditanggung BPJS' | 'Mandiri / Non-BPJS';
  Non_Claim_Personal_Cost?: number;
  Room_Type: string;
  Electricity_Model: string;
  Monthly_Kwh_Estimate?: number;
  Open_Complaints_Count?: number;
  Facility_Late_Fee_IDR?: number;
  Monthly_Rent: number;
  Income_Est?: number;
  Side_Income_IDR?: number;
  Emergency_Savings_IDR?: number;
  Monthly_Debt_Installment_IDR?: number;
  Internet_Utility_IDR?: number;
  Basic_Living_Cost?: number;
  Dependents_Count?: number;
  Support_Own_Family?: number;
  Support_InLaw_Family?: number;
  Support_Distant_Family?: number;
  Occupation_Status?: string;
  Tenure_Months?: number;
  Payday_Cycle?: string;
  Has_Vehicle?: string;
  Rent_to_Income_Ratio: number;
  Late_History_Count: number;
  DXY_Index: number;
  USD_IDR_Rate: number;
  JPY_Vol_Idx: number;
  IHSG_Composite: number;
  Local_Temp_C?: number;
  Local_Humidity_Pct?: number;
  Rice_Price_IDR?: number;
  Egg_Price_IDR?: number;
  Inflation_CPI_Pct?: number;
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

export interface EdgeSurrogate {
  intercept: number;
  num_cols: string[];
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
    hierarchical_metrics: Omit<EmpiricalUciBenchmarkItem, 'name'>;
    baseline_benchmarks: EmpiricalUciBenchmarkItem[];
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

export interface DataminingArtifacts {
  generated_at: string;
  dataset_source: string;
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
  medication_pricelist?: MedicationPricelistItem[];
  tier_summary: TierSummaryItem[];
  roc_curve: Array<{ fpr: number; tpr: number }>;
  macro_snapshot: MacroSnapshot;
  weather_snapshot?: WeatherSnapshot;
  living_benchmark?: LivingBenchmark;
  normalization_stats?: NormalizationStats;
  kostku_operational: KostKuTenantRecord[];
  edge_surrogate: EdgeSurrogate;
}

export interface PredictionResult {
  status: 'success' | 'error';
  engine: string;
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
    total_income_idr?: number;
    side_income_idr?: number;
    emergency_savings_idr?: number;
    savings_buffer_months?: number;
    monthly_debt_installment_idr?: number;
    debt_service_ratio?: number;
    internet_utility_idr?: number;
    facility_late_fee_idr?: number;
    monthly_kwh_estimate?: number;
    basic_living_cost_idr?: number;
    dependents_count?: number;
    support_own_family?: number;
    support_inlaw_family?: number;
    support_distant_family?: number;
    dependent_support_cost_idr?: number;
    per_capita_income_idr?: number;
    discretionary_cash_idr: number;
    macro_stress_idx: number;
    acid_water_flag: number;
    ac_token_flag: number;
    threshold_calibrated: number;
    warning_threshold?: number;
    medical_visit_count?: number;
    bpjs_status?: string;
    raw_medical_cost_idr?: number;
    non_claim_personal_cost_idr?: number;
    effective_medical_oop_idr?: number;
    bpjs_savings_idr?: number;
    normalized_top_features?: Array<{ key: string; raw: number; z_score: number }>;
  };
  message?: string;
}

export interface CsvCohortEvaluation {
  filename: string;
  totalRows: number;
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
    waterPh: number;
    probDefaultPct: number;
    tier: 'danger' | 'warning' | 'success';
    actual?: number;
  }>;
}

export const REQUIRED_CSV_COLUMNS = [
  'Water_Source',
  'Water_pH',
  'Water_Turbidity',
  'Health_Issue_Last3M',
  'Medical_Shock_Cost',
  'Room_Type',
  'Electricity_Model',
  'Monthly_Rent',
  'Rent_to_Income_Ratio',
  'Late_History_Count',
  'DXY_Index',
  'USD_IDR_Rate',
  'JPY_Vol_Idx',
  'IHSG_Composite',
];

export const TEMPLATE_CSV_COLUMNS = [
  'Water_Source',
  'Water_pH',
  'Water_Turbidity',
  'Health_Issue_Last3M',
  'Medical_Shock_Cost',
  'Medical_Visit_Count',
  'BPJS_Status',
  'Non_Claim_Personal_Cost',
  'Room_Type',
  'Electricity_Model',
  'Monthly_Kwh_Estimate',
  'Open_Complaints_Count',
  'Facility_Late_Fee_IDR',
  'Monthly_Rent',
  'Income_Est',
  'Side_Income_IDR',
  'Emergency_Savings_IDR',
  'Monthly_Debt_Installment_IDR',
  'Internet_Utility_IDR',
  'Basic_Living_Cost',
  'Dependents_Count',
  'Support_Own_Family',
  'Support_InLaw_Family',
  'Support_Distant_Family',
  'Occupation_Status',
  'Tenure_Months',
  'Payday_Cycle',
  'Has_Vehicle',
  'Rent_to_Income_Ratio',
  'Late_History_Count',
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

export function computeEngineeredFeatures(input: PredictionInput) {
  const rent =
    input.Monthly_Rent !== undefined && Number.isFinite(Number(input.Monthly_Rent))
      ? Math.max(0, Number(input.Monthly_Rent))
      : 850000;
  const explicitIncome =
    input.Income_Est !== undefined && Number.isFinite(Number(input.Income_Est)) && Number(input.Income_Est) > 0
      ? Number(input.Income_Est)
      : undefined;
  const ratio =
    rent === 0
      ? 0
      : explicitIncome !== undefined
      ? Math.min(Math.max(rent / explicitIncome, 0.05), 1.0)
      : Math.min(Math.max(Number(input.Rent_to_Income_Ratio) || 0.4, 0.05), 1.0);
  const healthFlag = Number(input.Health_Issue_Last3M) || 0;
  const visitCount =
    input.Medical_Visit_Count !== undefined
      ? Math.max(0, Number(input.Medical_Visit_Count) || 0)
      : healthFlag > 0
      ? 1
      : 0;
  const bpjsStatus = input.BPJS_Status || 'Mandiri / Non-BPJS';
  const rawBaseMed = Number(input.Medical_Shock_Cost) || 0;
  const rawMedCost = rawBaseMed > 0 ? rawBaseMed : visitCount * 95000;
  const nonClaimPersonal = Math.max(0, Number(input.Non_Claim_Personal_Cost) || 0);
  // Perpres 82/2018 & Perpres 59/2024: Klaim JKN sesuai prosedur & Fornas ditanggung 100% (Rp 0);
  // hanya biaya pribadi non-klaim (transport/OTC/selisih naik kelas) yang dihitung OOP.
  const effectiveMedCost =
    bpjsStatus === 'Ditanggung BPJS' ? nonClaimPersonal : rawMedCost + nonClaimPersonal;
  const bpjsSavings = bpjsStatus === 'Ditanggung BPJS' ? rawMedCost : 0;

  const late = Number(input.Late_History_Count) || 0;
  const ph = Number(input.Water_pH) || 6.8;
  const dxy = Number(input.DXY_Index) || 104.95;
  const usdIdr = Number(input.USD_IDR_Rate) || 18400;
  const jpyVol = Number(input.JPY_Vol_Idx) || 4.92;
  const ihsg = Number(input.IHSG_Composite) || 5410.69;
  const Local_Temp_C = Number(input.Local_Temp_C) || 29.4;
  const Local_Humidity_Pct = Number(input.Local_Humidity_Pct) || 76;
  const Rice_Price_IDR = Math.max(5000, Number(input.Rice_Price_IDR) || 13450);
  const Egg_Price_IDR = Math.max(10000, Number(input.Egg_Price_IDR) || 28600);
  const Inflation_CPI_Pct = Number(input.Inflation_CPI_Pct) || 2.35;

  const Income_Est =
    explicitIncome !== undefined
      ? explicitIncome
      : rent > 0
      ? rent / Math.max(ratio, 0.05)
      : 3089888;
  const Side_Income_IDR = Math.max(0, Number(input.Side_Income_IDR) || 0);
  const Total_Income_Est = Income_Est + Side_Income_IDR;
  const Emergency_Savings_IDR =
    input.Emergency_Savings_IDR !== undefined && Number.isFinite(Number(input.Emergency_Savings_IDR))
      ? Math.max(0, Number(input.Emergency_Savings_IDR))
      : 750000;
  const Monthly_Debt_Installment_IDR = Math.max(0, Number(input.Monthly_Debt_Installment_IDR) || 0);
  const Internet_Utility_IDR =
    input.Internet_Utility_IDR !== undefined && Number.isFinite(Number(input.Internet_Utility_IDR))
      ? Math.max(0, Number(input.Internet_Utility_IDR))
      : 150000;
  const Monthly_Kwh_Estimate =
    input.Monthly_Kwh_Estimate !== undefined && Number.isFinite(Number(input.Monthly_Kwh_Estimate))
      ? Math.max(0, Number(input.Monthly_Kwh_Estimate))
      : input.Room_Type === 'Kamar AC'
      ? 185
      : 65;
  const Open_Complaints_Count = Math.max(0, Math.floor(Number(input.Open_Complaints_Count) || 0));
  const Facility_Late_Fee_IDR =
    input.Facility_Late_Fee_IDR !== undefined && Number.isFinite(Number(input.Facility_Late_Fee_IDR))
      ? Math.max(0, Number(input.Facility_Late_Fee_IDR))
      : late > 0
      ? late * 35000
      : 0;
  const Occupation_Status = input.Occupation_Status || 'Pekerja Tetap';
  const Tenure_Months = Math.max(1, Math.min(120, Math.floor(Number(input.Tenure_Months) || 6)));
  const Payday_Cycle = input.Payday_Cycle || 'Tanggal 25-31';
  const Has_Vehicle = input.Has_Vehicle || 'Motor Pribadi';
  const Vehicle_Upkeep_Est =
    Has_Vehicle === 'Mobil Pribadi' ? 650000 : Has_Vehicle === 'Motor Pribadi' ? 175000 : 75000;

  const rawLiving =
    input.Basic_Living_Cost !== undefined && Number.isFinite(Number(input.Basic_Living_Cost))
      ? Math.max(0, Number(input.Basic_Living_Cost))
      : (() => {
          const baseLiving = input.Room_Type === 'Kamar AC' ? 1045000 : 850000;
          return Math.max(0, Math.round((0.6 * baseLiving + 0.4 * (Income_Est * 0.3)) / 25000) * 25000);
        })();
  const Living_Cost_Ratio = Math.max(0, rawLiving / Math.max(Total_Income_Est, 1));
  const Dependents_Count = Math.max(0, Math.floor(Number(input.Dependents_Count) || 0));
  let Support_Own_Family = Number(input.Support_Own_Family ?? 0) > 0 ? 1 : 0;
  let Support_InLaw_Family = Number(input.Support_InLaw_Family ?? 0) > 0 ? 1 : 0;
  let Support_Distant_Family = Number(input.Support_Distant_Family ?? 0) > 0 ? 1 : 0;
  if (Dependents_Count === 0) {
    Support_Own_Family = 0;
    Support_InLaw_Family = 0;
    Support_Distant_Family = 0;
  } else if (Support_Own_Family + Support_InLaw_Family + Support_Distant_Family > Dependents_Count) {
    let rem = Dependents_Count;
    Support_Own_Family = Support_Own_Family && rem > 0 ? (rem--, 1) : 0;
    Support_InLaw_Family = Support_InLaw_Family && rem > 0 ? (rem--, 1) : 0;
    Support_Distant_Family = Support_Distant_Family && rem > 0 ? (rem--, 1) : 0;
  }
  const checkedCnt = Support_Own_Family + Support_InLaw_Family + Support_Distant_Family;
  const weightedSum =
    Support_Own_Family * 500000 +
    Support_InLaw_Family * 350000 +
    Support_Distant_Family * 200000;
  const unitRate = checkedCnt > 0 ? weightedSum / checkedCnt : 450000;
  const Dependent_Support_Cost = Dependents_Count > 0 ? Dependents_Count * unitRate : 0;
  const Per_Capita_Income = Total_Income_Est / (1 + Dependents_Count);
  const Debt_Service_Ratio = Math.min(2.0, Monthly_Debt_Installment_IDR / Math.max(Total_Income_Est, 1));
  const monthlyObligations = Math.max(
    rent + rawLiving + Monthly_Debt_Installment_IDR + Internet_Utility_IDR,
    250000
  );
  const Savings_Buffer_Months = Math.min(12.0, Emergency_Savings_IDR / monthlyObligations);

  const Discretionary_Cash =
    Total_Income_Est -
    rent -
    effectiveMedCost -
    rawLiving -
    Dependent_Support_Cost -
    Monthly_Debt_Installment_IDR -
    Internet_Utility_IDR -
    Facility_Late_Fee_IDR -
    Vehicle_Upkeep_Est;
  const Late_Rent_Interact = late * ratio;
  const Acid_Water_Flag = ph < 6.2 ? 1 : 0;
  const AC_Token_Flag =
    input.Room_Type === 'Kamar AC' && input.Electricity_Model === 'Token Mandiri' ? 1 : 0;
  const Thermal_AC_Load = Monthly_Kwh_Estimate * (1.0 + Math.max(0.0, Local_Temp_C - 28.0) * 0.05);
  const Food_Inflation_Pressure =
    Rice_Price_IDR / 13200.0 - 1.0 + (Egg_Price_IDR / 28500.0 - 1.0) + Inflation_CPI_Pct / 100.0;
  const Macro_Stress_Idx =
    0.12 * (dxy - 104.0) +
    0.0004 * (usdIdr - 16000.0) +
    0.03 * (jpyVol - 16.0) -
    0.0005 * (ihsg - 7400.0) +
    0.45 * Food_Inflation_Pressure;

  return {
    Water_pH: ph,
    Medical_Shock_Cost: effectiveMedCost,
    Non_Claim_Personal_Cost: nonClaimPersonal,
    Effective_Medical_OOP: effectiveMedCost,
    Raw_Medical_Cost: rawMedCost,
    BPJS_Savings: bpjsSavings,
    Medical_Visit_Count: visitCount,
    BPJS_Status: bpjsStatus,
    Monthly_Kwh_Estimate,
    Open_Complaints_Count,
    Facility_Late_Fee_IDR,
    DXY_Index: dxy,
    USD_IDR_Rate: usdIdr,
    JPY_Vol_Idx: jpyVol,
    IHSG_Composite: ihsg,
    Local_Temp_C,
    Local_Humidity_Pct,
    Rice_Price_IDR,
    Egg_Price_IDR,
    Inflation_CPI_Pct,
    Thermal_AC_Load,
    Food_Inflation_Pressure,
    Acid_Water_Flag,
    AC_Token_Flag,
    Macro_Stress_Idx,
    Monthly_Rent: rent,
    Income_Est,
    Side_Income_IDR,
    Total_Income_Est,
    Emergency_Savings_IDR,
    Savings_Buffer_Months,
    Monthly_Debt_Installment_IDR,
    Debt_Service_Ratio,
    Internet_Utility_IDR,
    Occupation_Status,
    Tenure_Months,
    Payday_Cycle,
    Has_Vehicle,
    Vehicle_Upkeep_Est,
    Basic_Living_Cost: rawLiving,
    Living_Cost_Ratio,
    Dependents_Count,
    Support_Own_Family,
    Support_InLaw_Family,
    Support_Distant_Family,
    Dependent_Support_Cost,
    Per_Capita_Income,
    Rent_to_Income_Ratio: ratio,
    Late_History_Count: late,
    Discretionary_Cash,
    Late_Rent_Interact,
  };
}

function sigmoid(z: number): number {
  if (z > 30) return 1;
  if (z < -30) return 0;
  return 1 / (1 + Math.exp(-z));
}

export function predictEdgeCalibrated(
  input: PredictionInput,
  artifacts: DataminingArtifacts
): PredictionResult {
  const sur = artifacts.edge_surrogate;
  const eng = computeEngineeredFeatures(input);
  const threshold = artifacts.primary_model.calibrated_threshold || 0.74;
  const warningThreshold = artifacts.primary_model.warning_threshold ?? 0.27;

  const featureVec: number[] = [];
  const normVector: Array<{ key: string; raw: number; z_score: number }> = [];
  for (let i = 0; i < sur.num_cols.length; i++) {
    const col = sur.num_cols[i] as keyof typeof eng;
    const rawVal = Number(eng[col] ?? 0);
    const rawZ = (rawVal - sur.num_mean[i]) / (sur.num_scale[i] || 1);
    // Bound linear surrogate extrapolation to mirror decision-tree quantile saturation cleanly
    const clampedZ =
      col === 'BPJS_Savings'
        ? Math.max(-2.0, Math.min(2.0, rawZ))
        : Math.max(-3.5, Math.min(4.5, rawZ));
    featureVec.push(clampedZ);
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
      featureVec.push(val === cats[j] ? 1 : 0);
    }
  }

  const evalLinear = (intercept: number, weights: number[]) => {
    let acc = intercept;
    const n = Math.min(featureVec.length, weights.length);
    for (let i = 0; i < n; i++) acc += featureVec[i] * weights[i];
    return sigmoid(acc);
  };

  const prob = evalLinear(sur.intercept, sur.weights);
  const envProb = sur.env_surrogate
    ? evalLinear(sur.env_surrogate.intercept, sur.env_surrogate.weights)
    : sigmoid(
        -1.35 +
          (eng.Acid_Water_Flag ? 0.95 : 0) +
          (input.Water_Turbidity !== 'Jernih' ? 0.55 : 0) +
          Math.min(eng.Medical_Shock_Cost / 300000, 1.5) +
          eng.Macro_Stress_Idx * 0.45
      );
  const finProb = sur.fin_surrogate
    ? evalLinear(sur.fin_surrogate.intercept, sur.fin_surrogate.weights)
    : sigmoid(
        -1.65 +
          eng.Late_History_Count * 0.72 +
          (eng.Rent_to_Income_Ratio - 0.35) * 3.1 +
          (eng.Discretionary_Cash < 250000 ? 0.68 : -0.25)
      );

  const wEnv = sur.w_env ?? artifacts.primary_model.w_env ?? 0.5;
  const wFin = sur.w_fin ?? artifacts.primary_model.w_fin ?? 1 - wEnv;
  const voteComposite = wEnv * envProb + wFin * finProb;

  let tierBadge: 'danger' | 'warning' | 'success' = 'success';
  let tierTitle = 'Tier 1: Hijau (Aman / Likuiditas Lancar)';
  let actionRec = 'Kondisi Stabil: Pertahankan monitoring rutin H-10 tanpa penagihan intrusif.';

  if (prob >= threshold) {
    tierBadge = 'danger';
    tierTitle = 'Tier 3: Merah (Kritis / Potensi Gagal Bayar Tinggi)';
    actionRec =
      'Intervensi Tegas Segera: Negosiasi split-payment H-7 sebelum jatuh tempo dan kirim pengingat resmi.';
  } else if (prob >= warningThreshold) {
    tierBadge = 'warning';
    tierTitle = 'Tier 2: Kuning (Waspada / Preventif Fasilitas)';
    actionRec =
      'Intervensi Fasilitas Terarah: Audit pH air sumur/filter, cek kondisi AC, dan tawarkan subsidi token listrik.';
  }

  return {
    status: 'success',
    engine: sur.env_surrogate ? 'Edge Dynamic Surrogate (Stage 1/2/3 Calibrated)' : 'Edge TypeScript Calibrated Surrogate',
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
      total_income_idr: Math.round(eng.Total_Income_Est),
      side_income_idr: Math.round(eng.Side_Income_IDR),
      emergency_savings_idr: Math.round(eng.Emergency_Savings_IDR),
      savings_buffer_months: Number(eng.Savings_Buffer_Months.toFixed(2)),
      monthly_debt_installment_idr: Math.round(eng.Monthly_Debt_Installment_IDR),
      debt_service_ratio: Number(eng.Debt_Service_Ratio.toFixed(4)),
      internet_utility_idr: Math.round(eng.Internet_Utility_IDR),
      facility_late_fee_idr: Math.round(eng.Facility_Late_Fee_IDR),
      monthly_kwh_estimate: Number(eng.Monthly_Kwh_Estimate.toFixed(1)),
      basic_living_cost_idr: Math.round(eng.Basic_Living_Cost),
      dependents_count: eng.Dependents_Count,
      support_own_family: eng.Support_Own_Family,
      support_inlaw_family: eng.Support_InLaw_Family,
      support_distant_family: eng.Support_Distant_Family,
      dependent_support_cost_idr: Math.round(eng.Dependent_Support_Cost),
      per_capita_income_idr: Math.round(eng.Per_Capita_Income),
      discretionary_cash_idr: Math.round(eng.Discretionary_Cash),
      macro_stress_idx: Number(eng.Macro_Stress_Idx.toFixed(4)),
      acid_water_flag: eng.Acid_Water_Flag,
      ac_token_flag: eng.AC_Token_Flag,
      threshold_calibrated: threshold,
      warning_threshold: warningThreshold,
      bpjs_status: eng.BPJS_Status,
      raw_medical_cost_idr: Math.round(eng.Raw_Medical_Cost),
      non_claim_personal_cost_idr: Math.round(eng.Non_Claim_Personal_Cost),
      effective_medical_oop_idr: Math.round(eng.Medical_Shock_Cost),
      bpjs_savings_idr: Math.round(eng.BPJS_Savings),
      normalized_top_features: normVector.slice(0, 6),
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

  const sampleRows: CsvCohortEvaluation['sampleRows'] = [];

  for (let i = 1; i < lines.length; i++) {
    const vals = splitCsvLine(lines[i]);
    if (vals.length < headers.length) continue;

    const getStr = (k: string, fb = '') => vals[idxMap[k]] ?? fb;
    const getNum = (k: string, fb = 0) => {
      const n = Number(vals[idxMap[k]]);
      return Number.isFinite(n) ? n : fb;
    };

    const healthIssue = getNum('Health_Issue_Last3M', 0);
    const hasVisitCol = idxMap['Medical_Visit_Count'] !== undefined;
    const bpjsRaw = getStr('BPJS_Status', '').trim();

    const input: PredictionInput = {
      Water_Source: getStr('Water_Source', 'Sumur Bor'),
      Water_pH: getNum('Water_pH', 6.5),
      Water_Turbidity: getStr('Water_Turbidity', 'Jernih'),
      Health_Issue_Last3M: healthIssue,
      Medical_Shock_Cost: getNum('Medical_Shock_Cost', 0),
      Medical_Visit_Count: hasVisitCol
        ? getNum('Medical_Visit_Count', healthIssue > 0 ? 1 : 0)
        : healthIssue > 0
        ? 1
        : 0,
      BPJS_Status: bpjsRaw === 'Ditanggung BPJS' ? 'Ditanggung BPJS' : 'Mandiri / Non-BPJS',
      Non_Claim_Personal_Cost: idxMap['Non_Claim_Personal_Cost'] !== undefined ? Math.max(0, getNum('Non_Claim_Personal_Cost', 0)) : 0,
      Room_Type: getStr('Room_Type', 'Kamar AC'),
      Electricity_Model: getStr('Electricity_Model', 'Token Mandiri'),
      Monthly_Kwh_Estimate: idxMap['Monthly_Kwh_Estimate'] !== undefined ? getNum('Monthly_Kwh_Estimate', 150) : undefined,
      Open_Complaints_Count: idxMap['Open_Complaints_Count'] !== undefined ? getNum('Open_Complaints_Count', 0) : 0,
      Facility_Late_Fee_IDR: idxMap['Facility_Late_Fee_IDR'] !== undefined ? getNum('Facility_Late_Fee_IDR', 0) : undefined,
      Monthly_Rent: getNum('Monthly_Rent', 850000),
      Income_Est: idxMap['Income_Est'] !== undefined ? getNum('Income_Est', 0) : undefined,
      Side_Income_IDR: idxMap['Side_Income_IDR'] !== undefined ? getNum('Side_Income_IDR', 0) : 0,
      Emergency_Savings_IDR: idxMap['Emergency_Savings_IDR'] !== undefined ? getNum('Emergency_Savings_IDR', 750000) : 750000,
      Monthly_Debt_Installment_IDR: idxMap['Monthly_Debt_Installment_IDR'] !== undefined ? getNum('Monthly_Debt_Installment_IDR', 0) : 0,
      Internet_Utility_IDR: idxMap['Internet_Utility_IDR'] !== undefined ? getNum('Internet_Utility_IDR', 150000) : 150000,
      Basic_Living_Cost:
        idxMap['Basic_Living_Cost'] !== undefined
          ? getNum('Basic_Living_Cost', 1045000)
          : artifacts.living_benchmark?.monthly_kost_living_idr ?? 1045000,
      Dependents_Count:
        idxMap['Dependents_Count'] !== undefined ? Math.max(0, getNum('Dependents_Count', 0)) : 0,
      Support_Own_Family:
        idxMap['Support_Own_Family'] !== undefined ? (getNum('Support_Own_Family', 0) > 0 ? 1 : 0) : 0,
      Support_InLaw_Family:
        idxMap['Support_InLaw_Family'] !== undefined ? (getNum('Support_InLaw_Family', 0) > 0 ? 1 : 0) : 0,
      Support_Distant_Family:
        idxMap['Support_Distant_Family'] !== undefined ? (getNum('Support_Distant_Family', 0) > 0 ? 1 : 0) : 0,
      Occupation_Status: getStr('Occupation_Status', 'Pekerja Tetap'),
      Tenure_Months: idxMap['Tenure_Months'] !== undefined ? getNum('Tenure_Months', 6) : 6,
      Payday_Cycle: getStr('Payday_Cycle', 'Tanggal 25-31'),
      Has_Vehicle: getStr('Has_Vehicle', 'Motor Pribadi'),
      Rent_to_Income_Ratio: getNum('Rent_to_Income_Ratio', 0.4),
      Late_History_Count: getNum('Late_History_Count', 0),
      DXY_Index: getNum('DXY_Index', artifacts.macro_snapshot.DXY_Index),
      USD_IDR_Rate: getNum('USD_IDR_Rate', artifacts.macro_snapshot.USD_IDR_Rate),
      JPY_Vol_Idx: getNum('JPY_Vol_Idx', artifacts.macro_snapshot.JPY_Vol_Idx),
      IHSG_Composite: getNum('IHSG_Composite', artifacts.macro_snapshot.IHSG_Composite),
      Local_Temp_C: idxMap['Local_Temp_C'] !== undefined ? getNum('Local_Temp_C', 29.4) : 29.4,
      Local_Humidity_Pct: idxMap['Local_Humidity_Pct'] !== undefined ? getNum('Local_Humidity_Pct', 76) : 76,
      Rice_Price_IDR: idxMap['Rice_Price_IDR'] !== undefined ? getNum('Rice_Price_IDR', 13450) : 13450,
      Egg_Price_IDR: idxMap['Egg_Price_IDR'] !== undefined ? getNum('Egg_Price_IDR', 28600) : 28600,
      Inflation_CPI_Pct: idxMap['Inflation_CPI_Pct'] !== undefined ? getNum('Inflation_CPI_Pct', 2.35) : 2.35,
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
        tenantId: idxMap['Tenant_ID'] !== undefined ? getStr('Tenant_ID', `ROW-${i}`) : `ROW-${i}`,
        roomType: input.Room_Type,
        monthlyRent: input.Monthly_Rent,
        lateHistory: input.Late_History_Count,
        waterPh: input.Water_pH,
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
