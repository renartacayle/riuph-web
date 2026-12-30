import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  TEMPLATE_CSV_COLUMNS,
  UMK_SEMARANG_2026_IDR,
  type DataminingArtifacts,
  type PredictionInput,
  formatIdr,
  computeEngineeredFeatures,
  computeCounterfactualWhatIfs,
  computeHumanRiskDrivers,
  computeShapleyCrossCheck,
  evaluateDistilledTrees,
  extractGoogleMapsCoordsFromRedirect,
  extractResolvedEdgeCoords,
  findSimilarReferenceCases,
  traceFrequentTreeRules,
  parseAndEvaluateCsv,
  predictEdgeCalibrated,
  resolveNearestLocationPreset,
} from '../dataminingEngine.ts';

const artifactsPath = path.resolve(import.meta.dirname, '../../data/dataminingArtifacts.json');
const artifacts = JSON.parse(fs.readFileSync(artifactsPath, 'utf-8')) as DataminingArtifacts;

const baseSafeInput: PredictionInput = {
  Monthly_Rent: 800000,
  Deposit_IDR: 800000,
  Contract_Duration_Months: 12,
  Contract_Signed: 1,
  Income_Est: UMK_SEMARANG_2026_IDR,
  Paid_Invoices_Count: 10,
  Late_History_Count: 0,
  Days_Past_Due: 0,
  Daily_Late_Fee_IDR: 5000,
  Tenure_Months: 12,
  Occupation_Status: 'Pekerja Tetap',
  Room_Type: 'Non-AC',
  Room_Size_Sqm: 10.5,
  Electricity_Model: 'All-in Tagihan Pemilik',
  PLN_Tariff_Group: '900VA_Subsidi',
  Monthly_Kwh_Estimate: 55,
  Declared_Appliances_Count: 0,
  Appliance_Extra_Fee_IDR: 0,
  Open_Complaints_Count: 0,
  Facility_Review_Score: 4.8,
  SmartLock_Access_Count: 55,
  Overnight_Guest_Nights: 0,
  Inspection_Damage_Est_IDR: 0,
  Payment_Channel: 'QRIS',
  Kantin_Tx_Count: 4,
  Kantin_Spend_IDR: 75000,
  Basic_Living_Cost: 900000,
  DXY_Index: artifacts.macro_snapshot.DXY_Index,
  USD_IDR_Rate: artifacts.macro_snapshot.USD_IDR_Rate,
  JPY_Vol_Idx: artifacts.macro_snapshot.JPY_Vol_Idx,
  IHSG_Composite: artifacts.macro_snapshot.IHSG_Composite,
};

describe('formatIdr', () => {
  it('formats IDR values with Rp prefix and dot thousand separators', () => {
    assert.equal(formatIdr(1000), 'Rp 1.000');
    assert.equal(formatIdr(1000000), 'Rp 1.000.000');
    assert.equal(formatIdr(0), 'Rp 0');
  });
});

describe('predictEdgeCalibrated', () => {
  it('scores a low-risk on-time tenant with deposit below high-risk tenant with dunning overdue & damage', () => {
    const safeRes = predictEdgeCalibrated(baseSafeInput, artifacts);
    assert.equal(safeRes.status, 'success');
    assert.equal(safeRes.tier_badge, 'success');
    assert.ok(safeRes.prob_default_pct < 30, `Expected low prob, got ${safeRes.prob_default_pct}`);

    const highRiskInput: PredictionInput = {
      ...baseSafeInput,
      Monthly_Rent: 1650000,
      Deposit_IDR: 0,
      Contract_Duration_Months: 1,
      Contract_Signed: 0,
      Income_Est: 2327386,
      Paid_Invoices_Count: 0,
      Late_History_Count: 4,
      Days_Past_Due: 12,
      Daily_Late_Fee_IDR: 5000,
      Tenure_Months: 2,
      Occupation_Status: 'Freelance / Gig',
      Room_Type: 'Kamar AC',
      Room_Size_Sqm: 14,
      Electricity_Model: 'Token Mandiri',
      PLN_Tariff_Group: '1300VA_R1',
      Monthly_Kwh_Estimate: 260,
      Declared_Appliances_Count: 3,
      Appliance_Extra_Fee_IDR: 185000,
      Open_Complaints_Count: 2,
      Facility_Review_Score: 3.1,
      SmartLock_Access_Count: 5,
      Overnight_Guest_Nights: 4,
      Inspection_Damage_Est_IDR: 300000,
      Payment_Channel: 'Tunai / Kasir',
      Basic_Living_Cost: 1150000,
    };
    const riskRes = predictEdgeCalibrated(highRiskInput, artifacts);
    assert.equal(riskRes.status, 'success');
    assert.ok(riskRes.prob_default_pct > safeRes.prob_default_pct);
    assert.ok(riskRes.prob_default_pct >= 65, `Expected high prob, got ${riskRes.prob_default_pct}`);
    assert.equal(riskRes.tier_badge, 'danger');
    assert.equal(riskRes.audit_metrics.ac_token_flag, 1);
    // 12 days past due - 2 days grace = 10 days * Rp 5.000 = Rp 50.000
    assert.equal(riskRes.audit_metrics.accrued_late_fee_idr, 50000);
    // 4 overnight guest nights * Rp 25.000 = Rp 100.000
    assert.equal(riskRes.audit_metrics.guest_extra_fee_idr, 100000);
  });

  it('applies Permen ESDM 7/2024 PLN tariffs, dunning grace period, and net deposit coverage accurately', () => {
    const res = predictEdgeCalibrated(
      {
        ...baseSafeInput,
        Monthly_Rent: 1500000,
        Deposit_IDR: 500000,
        Inspection_Damage_Est_IDR: 100000,
        Room_Type: 'Kamar AC',
        Electricity_Model: 'Token Mandiri',
        PLN_Tariff_Group: '1300VA_R1',
        Monthly_Kwh_Estimate: 100,
        Declared_Appliances_Count: 2,
        Appliance_Extra_Fee_IDR: 65000,
        Days_Past_Due: 5,
        Daily_Late_Fee_IDR: 5000,
      },
      artifacts
    );

    // 100 kWh * Rp 1.444,70 = Rp 144.470
    assert.equal(res.audit_metrics.electricity_cost_idr, 144470);
    // (5 - 2 grace days) * Rp 5.000 = Rp 15.000
    assert.equal(res.audit_metrics.accrued_late_fee_idr, 15000);
    // Net deposit: 500.000 - 100.000 = 400.000
    assert.equal(res.audit_metrics.net_deposit_idr, 400000);
    // Total room bill = 1.500.000 + 144.470 + 65.000 + 15.000 = 1.724.470
    assert.equal(res.audit_metrics.total_room_bill_idr, 1724470);
  });

  it('zeros room electricity, dunning fees, kantin spend, and tenure on Non-Kost & Cold-Start 0-history inputs', () => {
    const nonKostEng = computeEngineeredFeatures({
      ...baseSafeInput,
      Monthly_Rent: 0,
      Deposit_IDR: 0,
      Tenure_Months: 0,
      Paid_Invoices_Count: 0,
      Late_History_Count: 0,
      Days_Past_Due: 5,
      SmartLock_Access_Count: 0,
      Monthly_Kwh_Estimate: 185,
      Kantin_Spend_IDR: 120000,
      Basic_Living_Cost: 1050000,
    });
    assert.equal(nonKostEng.Tenure_Months, 0);
    assert.equal(nonKostEng.Electricity_Cost_IDR, 0);
    assert.equal(nonKostEng.Accrued_Late_Fee_IDR, 0);
    assert.equal(nonKostEng.Total_Room_Bill_IDR, 0);
    assert.equal(nonKostEng.Deposit_Coverage_Ratio, 0);
    assert.equal(
      nonKostEng.Discretionary_Cash,
      UMK_SEMARANG_2026_IDR - 1050000 - nonKostEng.Commute_Cost_IDR
    );

    const coldStartInput: PredictionInput = {
      ...baseSafeInput,
      Monthly_Rent: 1500000,
      Deposit_IDR: 500000,
      Paid_Invoices_Count: 0,
      Late_History_Count: 0,
      Tenure_Months: 0,
      SmartLock_Access_Count: 0,
      Kantin_Tx_Count: 0,
      Kantin_Spend_IDR: 0,
      scoring_mode: 'cold_start',
    };
    const coldRes = predictEdgeCalibrated(coldStartInput, artifacts);
    assert.equal(coldRes.status, 'success');
    assert.ok(coldRes.prob_default_pct >= 0 && coldRes.prob_default_pct <= 100);
    if (artifacts.cold_start_model) {
      assert.equal(coldRes.scoring_mode_used, 'cold_start');
      assert.match(coldRes.engine, /Fallback Macro & Affordability/);
    }
  });

  it('prunes high-collinearity twin features in surrogate and exports correlation + KostKu DB backtest audits when present', () => {
    const sur = artifacts.edge_surrogate;
    if (sur.pruned_collinear_cols && sur.pruned_collinear_cols.length > 0) {
      assert.ok(!sur.num_cols.includes('Guest_Extra_Fee_IDR'));
      assert.ok(!sur.num_cols.includes('Late_Rent_Interact'));
      assert.ok(sur.num_cols.includes('Days_Past_Due'));
      const dpdIdx = sur.feature_names.indexOf('num__Days_Past_Due');
      const lateIdx = sur.feature_names.indexOf('num__Late_History_Count');
      assert.ok(dpdIdx >= 0 && sur.weights[dpdIdx] > 0, 'Days_Past_Due beta must remain positive');
      assert.ok(lateIdx >= 0 && sur.weights[lateIdx] > 0, 'Late_History_Count beta must remain positive');
    }
    if (artifacts.correlation_audit) {
      assert.ok(artifacts.correlation_audit.target_correlations.length >= 10);
      assert.ok(artifacts.correlation_audit.multicollinearity_pairs.length >= 5);
    }
    if (artifacts.kostku_db_backtest) {
      assert.ok(artifacts.kostku_db_backtest.labeled_rows >= 5);
      assert.ok(artifacts.kostku_db_backtest.multi_table_settlement_audit.combined_ledger_records >= 1000);
    }
  });
});

describe('parseAndEvaluateCsv', () => {
  it('evaluates canonical 36-column KostKu CSV rows with Payment_Status ground truth', () => {
    assert.equal(TEMPLATE_CSV_COLUMNS.length, 36);
    const makeRow = (id: string, vals: Record<string, string | number>, status: number) =>
      [id, ...TEMPLATE_CSV_COLUMNS.map((c) => vals[c] ?? ''), status].join(',');

    const header = ['Tenant_ID', ...TEMPLATE_CSV_COLUMNS, 'Payment_Status'].join(',');
    const csv = [
      header,
      makeRow(
        'KST-OK',
        {
          Monthly_Rent: 800000,
          Deposit_IDR: 800000,
          Contract_Duration_Months: 12,
          Contract_Signed: 1,
          Income_Est: UMK_SEMARANG_2026_IDR,
          Paid_Invoices_Count: 8,
          Late_History_Count: 0,
          Days_Past_Due: 0,
          Daily_Late_Fee_IDR: 5000,
          Tenure_Months: 8,
          Occupation_Status: 'Pekerja Tetap',
          Room_Type: 'Non-AC',
          Room_Size_Sqm: 10.5,
          Electricity_Model: 'All-in Tagihan Pemilik',
          PLN_Tariff_Group: '900VA_Subsidi',
          Monthly_Kwh_Estimate: 55,
          Declared_Appliances_Count: 0,
          Appliance_Extra_Fee_IDR: 0,
          Open_Complaints_Count: 0,
          Facility_Review_Score: 4.8,
          SmartLock_Access_Count: 55,
          Overnight_Guest_Nights: 0,
          Inspection_Damage_Est_IDR: 0,
          Payment_Channel: 'QRIS',
          Kantin_Tx_Count: 3,
          Kantin_Spend_IDR: 60000,
          Basic_Living_Cost: 950000,
          DXY_Index: 104.5,
          USD_IDR_Rate: 16200,
          JPY_Vol_Idx: 4.5,
          IHSG_Composite: 7300,
          Local_Temp_C: 28.5,
          Local_Humidity_Pct: 75,
          Rice_Price_IDR: 13200,
          Egg_Price_IDR: 28000,
          Inflation_CPI_Pct: 2.1,
        },
        0
      ),
      makeRow(
        'KST-RISK',
        {
          Monthly_Rent: 1650000,
          Deposit_IDR: 0,
          Contract_Duration_Months: 1,
          Contract_Signed: 0,
          Income_Est: 2400000,
          Paid_Invoices_Count: 0,
          Late_History_Count: 4,
          Days_Past_Due: 14,
          Daily_Late_Fee_IDR: 5000,
          Tenure_Months: 2,
          Occupation_Status: 'Freelance / Gig',
          Room_Type: 'Kamar AC',
          Room_Size_Sqm: 14,
          Electricity_Model: 'Token Mandiri',
          PLN_Tariff_Group: '1300VA_R1',
          Monthly_Kwh_Estimate: 265,
          Declared_Appliances_Count: 3,
          Appliance_Extra_Fee_IDR: 185000,
          Open_Complaints_Count: 2,
          Facility_Review_Score: 3.0,
          SmartLock_Access_Count: 6,
          Overnight_Guest_Nights: 4,
          Inspection_Damage_Est_IDR: 250000,
          Payment_Channel: 'Tunai / Kasir',
          Kantin_Tx_Count: 1,
          Kantin_Spend_IDR: 50000,
          Basic_Living_Cost: 1150000,
          DXY_Index: 107.0,
          USD_IDR_Rate: 18400,
          JPY_Vol_Idx: 8.5,
          IHSG_Composite: 5300,
          Local_Temp_C: 33.0,
          Local_Humidity_Pct: 82,
          Rice_Price_IDR: 14200,
          Egg_Price_IDR: 31000,
          Inflation_CPI_Pct: 3.1,
        },
        1
      ),
    ].join('\n');

    const evalRes = parseAndEvaluateCsv(csv, 'kostku_36col_test.csv', artifacts);
    assert.equal(evalRes.totalRows, 2);
    assert.equal(evalRes.skippedRows, 0);
    assert.equal(evalRes.hasGroundTruth, true);
    assert.equal(evalRes.defaultRatePct, 50);
    assert.ok(evalRes.confusion);
    assert.equal(evalRes.sampleRows.length, 2);
    assert.ok(evalRes.sampleRows[0].probDefaultPct >= evalRes.sampleRows[1].probDefaultPct);
  });

  it('tracks skippedRows and clamps negative numbers on malformed/outlier CSV rows', () => {
    const header = ['Tenant_ID', ...TEMPLATE_CSV_COLUMNS, 'Payment_Status'].join(',');
    const badRow = [
      'KST-NEG',
      -500000, -100000, 0, 1, -200, 3, -5, -10, -5000, 2,
      'Pekerja Tetap', 'Kamar AC', 14, 'Token Mandiri', '1300VA_R1', -50,
      0, 0, -1, 9.9, -10, -2, -50000, 'QRIS', -1, -1000, 950000,
      104, 16000, 4, 7200, 28, 75, 13000, 28000, 2, 0,
    ].join(',');
    const malformedShortRow = 'BROKEN,1000';
    const res = parseAndEvaluateCsv([header, badRow, malformedShortRow].join('\n'), 'mixed.csv', artifacts);
    assert.equal(res.totalRows, 1);
    assert.equal(res.skippedRows, 1);
    assert.equal(res.sampleRows[0].monthlyRent, 0);
    assert.equal(res.sampleRows[0].lateHistory, 0);
    assert.equal(res.sampleRows[0].daysPastDue, 0);
  });

  it('throws clear validation error when required columns are missing', () => {
    assert.throws(
      () => parseAndEvaluateCsv('Tenant_ID,Monthly_Rent\nT-1,1000000', 'bad.csv', artifacts),
      /Kolom wajib tidak lengkap/
    );
  });

  it('exports real KostKu appliance catalog and 36-feature AI importance weights', () => {
    assert.ok(Array.isArray(artifacts.appliance_catalog));
    assert.ok(artifacts.appliance_catalog.length >= 6);
    assert.ok(artifacts.appliance_catalog.some((a) => a.id === 'kulkas_mini'));

    const dpdWeight = artifacts.feature_importance.find(
      (fi) => fi.key === 'num__Days_Past_Due'
    );
    assert.ok(dpdWeight, 'Days_Past_Due should exist in feature_importance');
    assert.ok(
      typeof dpdWeight.surrogate_weight === 'number' && Number.isFinite(dpdWeight.surrogate_weight),
      'Days_Past_Due should carry finite surrogate_weight'
    );
  });
});

describe('Regional Presets (Kediri, Mataram, Sleman, Depok, Sumedang) and Maps Redirect Security Regression', () => {
  it('maps UDINUS Kediri, Lombok, UGM Sleman, UI Depok, and Jatinangor Sumedang coordinates and syncs 17 artifact presets', () => {
    const kediriLoc = resolveNearestLocationPreset(-7.81806, 111.99944);
    assert.equal(kediriLoc.key, 'kediri');
    assert.equal(kediriLoc.city_id, 255);
    assert.equal(kediriLoc.umk_2026, 2742806);
    assert.equal(kediriLoc.province_id, 15);

    const mataramLoc = resolveNearestLocationPreset(-8.61742, 116.09744);
    assert.equal(mataramLoc.key, 'mataram');
    assert.equal(mataramLoc.city_id, 289);
    assert.equal(mataramLoc.umk_2026, 3019015);
    assert.equal(mataramLoc.province_id, 18);

    const slemanLoc = resolveNearestLocationPreset(-7.7714, 110.3775);
    assert.equal(slemanLoc.key, 'sleman');
    assert.equal(slemanLoc.city_id, 224);
    assert.equal(slemanLoc.umk_2026, 2624387);

    const depokLoc = resolveNearestLocationPreset(-6.3606, 106.8272);
    assert.equal(depokLoc.key, 'depok');
    assert.equal(depokLoc.city_id, 182);
    assert.equal(depokLoc.umk_2026, 5522662);

    const sumedangLoc = resolveNearestLocationPreset(-6.9261, 107.7747);
    assert.equal(sumedangLoc.key, 'sumedang');
    assert.equal(sumedangLoc.city_id, 169);
    assert.equal(sumedangLoc.umk_2026, 3949856);

    assert.ok(Array.isArray(artifacts.regional_benchmarks));
    assert.equal(artifacts.regional_benchmarks.length, 17);
    const syncedKeys = new Set(artifacts.regional_benchmarks.map((r) => r.key));
    for (const expectedKey of ['kediri', 'mataram', 'sleman', 'depok', 'sumedang']) {
      assert.ok(syncedKeys.has(expectedKey), `Missing ${expectedKey} in dataminingArtifacts.regional_benchmarks`);
    }
  });

  it('extracts coordinates from consent.google.com continue param and HTML center fallback while rejecting non-Google redirects', () => {
    const consentCoords = extractGoogleMapsCoordsFromRedirect(
      'https://consent.google.com/m?continue=https%3A%2F%2Fwww.google.com%2Fmaps%2Fplace%2FMonas%2F%40-6.17539%2C106.82715%2C17z'
    );
    assert.deepEqual(consentCoords, { lat: -6.17539, lng: 106.82715 });

    const htmlCoords = extractGoogleMapsCoordsFromRedirect(
      'https://www.google.com/maps/place/Test',
      '<meta property="og:image" content="https://maps.google.com/maps/api/staticmap?center=-7.84802%2C112.01783&zoom=15">'
    );
    assert.deepEqual(htmlCoords, { lat: -7.84802, lng: 112.01783 });

    const blocked = extractGoogleMapsCoordsFromRedirect('https://evil.example.com/@-6.9,110.4');
    assert.equal(blocked, null);
  });

  it('uses explicit resolved_maps_coords from Edge even when coordinates match default Semarang UDINUS', () => {
    const exactSemarang = extractResolvedEdgeCoords({
      resolved_maps_coords: { lat: -6.9826, lng: 110.4091 },
    });
    assert.deepEqual(exactSemarang, { lat: -6.9826, lng: 110.4091 });

    assert.equal(extractResolvedEdgeCoords({ resolved_maps_coords: null }), null);
    assert.equal(extractResolvedEdgeCoords({}), null);
  });

  it('includes Local_Humidity_Pct in Thermal_AC_Load, widens Rent_to_Income_Ratio > 1.0, and honors custom fallbackUmkIdr', () => {
    const dryEng = computeEngineeredFeatures({
      ...baseSafeInput,
      Monthly_Kwh_Estimate: 200,
      Local_Temp_C: 30,
      Local_Humidity_Pct: 70,
    });
    const humidEng = computeEngineeredFeatures({
      ...baseSafeInput,
      Monthly_Kwh_Estimate: 200,
      Local_Temp_C: 30,
      Local_Humidity_Pct: 95,
    });
    assert.ok(humidEng.Thermal_AC_Load > dryEng.Thermal_AC_Load);

    const overIncome = computeEngineeredFeatures({
      ...baseSafeInput,
      Monthly_Rent: 4500000,
      Income_Est: 2500000,
    });
    assert.equal(overIncome.Rent_to_Income_Ratio, 1.8);

    const jakartaFallback = computeEngineeredFeatures(
      { ...baseSafeInput, Income_Est: 0 },
      5729876
    );
    assert.equal(jakartaFallback.Income_Est, 5729876);

    const riskDrivers = computeHumanRiskDrivers(
      {
        ...baseSafeInput,
        Late_History_Count: 3,
        Days_Past_Due: 10,
        Deposit_IDR: 0,
      },
      artifacts
    );
    assert.ok(riskDrivers.length >= 2);
    assert.ok(riskDrivers.some((d) => d.direction === 'risk' && d.impact_pct > 0));

    const synthProb = evaluateDistilledTrees(
      {
        base_score: 0,
        lr: 0.5,
        trees: [{ f: [0, -1, -1], t: [0.5, 0, 0], l: [1, -1, -1], r: [2, -1, -1], v: [0, -2, 2] }],
      },
      [1.0]
    );
    assert.ok(synthProb > 0.7 && synthProb < 0.76);
  });
});

describe('7-Scenario Edge Tiny-GBDT Parity & Macro Stress Regression', () => {
  const parityBase: PredictionInput = {
    Monthly_Rent: 1200000,
    Deposit_IDR: 500000,
    Contract_Duration_Months: 6,
    Contract_Signed: 1,
    Income_Est: 4200000,
    Paid_Invoices_Count: 6,
    Late_History_Count: 0,
    Days_Past_Due: 0,
    Daily_Late_Fee_IDR: 5000,
    Tenure_Months: 6,
    Occupation_Status: 'Pekerja Tetap',
    Room_Type: 'Kamar AC',
    Room_Size_Sqm: 12,
    Electricity_Model: 'Token Mandiri',
    PLN_Tariff_Group: '1300VA_R1',
    Monthly_Kwh_Estimate: 150,
    Declared_Appliances_Count: 1,
    Appliance_Extra_Fee_IDR: 50000,
    Open_Complaints_Count: 0,
    Facility_Review_Score: 4.7,
    SmartLock_Access_Count: 42,
    Overnight_Guest_Nights: 0,
    Inspection_Damage_Est_IDR: 0,
    Payment_Channel: 'QRIS',
    Kantin_Tx_Count: 3,
    Kantin_Spend_IDR: 75000,
    Basic_Living_Cost: 1100000,
    DXY_Index: 103.5,
    USD_IDR_Rate: 16500,
    JPY_Vol_Idx: 16.0,
    IHSG_Composite: 7000,
    Local_Temp_C: 29.0,
    Local_Humidity_Pct: 76,
    Rice_Price_IDR: 14000,
    Egg_Price_IDR: 28500,
    Inflation_CPI_Pct: 2.35,
    scoring_mode: 'full_db',
  };

  it('keeps extra_cols distilled in Tiny-GBDT while preserving Ridge collinear pruning contract', () => {
    const dt = artifacts.edge_surrogate.distilled_trees;
    const csDt = artifacts.cold_start_model?.edge_surrogate.distilled_trees;
    assert.ok(dt && dt.trees.length >= 60, 'Full-DB Tiny-GBDT must retain >= 60 trees');
    assert.ok(csDt && csDt.trees.length >= 25, 'Cold-Start Tiny-GBDT must retain >= 25 trees');
    assert.deepEqual(dt.extra_cols, ['Late_Rent_Interact', 'Thermal_AC_Load', 'Discretionary_Cash']);
    assert.ok(!artifacts.edge_surrogate.num_cols.includes('Late_Rent_Interact'));
    assert.ok(!artifacts.edge_surrogate.num_cols.includes('Discretionary_Cash'));
  });

  it('maintains 7/7 tier parity and Python-calibrated probability bounds across all canonical scenarios', () => {
    const borderline: PredictionInput = {
      ...parityBase,
      Monthly_Rent: 1650000,
      Deposit_IDR: 0,
      Contract_Duration_Months: 1,
      Income_Est: 3300000,
      Paid_Invoices_Count: 3,
      Late_History_Count: 1,
      Days_Past_Due: 4,
      Tenure_Months: 4,
      Occupation_Status: 'Mahasiswa',
      Monthly_Kwh_Estimate: 210,
      Declared_Appliances_Count: 1,
      Appliance_Extra_Fee_IDR: 50000,
      Open_Complaints_Count: 1,
      Facility_Review_Score: 3.8,
      SmartLock_Access_Count: 22,
      Overnight_Guest_Nights: 1,
      Payment_Channel: 'Transfer Bank / VA',
      Kantin_Tx_Count: 4,
      Kantin_Spend_IDR: 120000,
      Basic_Living_Cost: 1200000,
      Dependents_Count: 0,
      Commute_Distance_Km: 6.0,
      Funding_Source: 'Kiriman Orang Tua',
      Delta_SmartLock_30d: -5,
      Payment_Day_Drift: 2,
      Delta_Kwh_MoM: 15.0,
      DXY_Index: 104.5,
      USD_IDR_Rate: 16800,
      JPY_Vol_Idx: 17.5,
      IHSG_Composite: 6900,
      Local_Temp_C: 32.0,
      Local_Humidity_Pct: 82,
      Rice_Price_IDR: 14500,
      Egg_Price_IDR: 29500,
      Inflation_CPI_Pct: 2.8,
    };

    const cases: Array<{
      name: string;
      input: PredictionInput;
      expectedTier: 'success' | 'warning' | 'danger';
      minPct: number;
      maxPct: number;
    }> = [
      { name: '1. Safe AC Tenant', input: parityBase, expectedTier: 'success', minPct: 0, maxPct: 10 },
      { name: '2. Borderline AC + DPD 4', input: borderline, expectedTier: 'warning', minPct: 38, maxPct: 60 },
      {
        name: '3. Macro Crisis Borderline',
        input: {
          ...borderline,
          DXY_Index: 116.0,
          USD_IDR_Rate: 20000,
          JPY_Vol_Idx: 25.0,
          IHSG_Composite: 4800,
          Local_Temp_C: 35.0,
          Local_Humidity_Pct: 90,
          Rice_Price_IDR: 21000,
          Egg_Price_IDR: 42000,
          Inflation_CPI_Pct: 8.5,
        },
        expectedTier: 'warning',
        minPct: 55,
        maxPct: 80,
      },
      {
        name: '4. High Risk Default + Skip',
        input: {
          ...parityBase,
          Monthly_Rent: 1500000,
          Deposit_IDR: 0,
          Contract_Duration_Months: 1,
          Contract_Signed: 0,
          Income_Est: 2400000,
          Paid_Invoices_Count: 1,
          Late_History_Count: 4,
          Days_Past_Due: 18,
          Daily_Late_Fee_IDR: 10000,
          Tenure_Months: 5,
          Occupation_Status: 'Freelancer / Informal',
          Room_Size_Sqm: 9,
          Monthly_Kwh_Estimate: 210,
          Declared_Appliances_Count: 2,
          Appliance_Extra_Fee_IDR: 120000,
          Open_Complaints_Count: 2,
          Facility_Review_Score: 2.4,
          SmartLock_Access_Count: 5,
          Overnight_Guest_Nights: 3,
          Inspection_Damage_Est_IDR: 300000,
          Payment_Channel: 'Tunai / Kasir',
          Kantin_Tx_Count: 6,
          Kantin_Spend_IDR: 180000,
          Basic_Living_Cost: 1350000,
          DXY_Index: 106.0,
          USD_IDR_Rate: 17200,
          JPY_Vol_Idx: 18.0,
          IHSG_Composite: 6600,
          Local_Temp_C: 31.0,
          Local_Humidity_Pct: 80,
          Rice_Price_IDR: 15000,
          Egg_Price_IDR: 30000,
          Inflation_CPI_Pct: 3.2,
        },
        expectedTier: 'danger',
        minPct: 90,
        maxPct: 100,
      },
      {
        name: '5. Cold-Start Safe Tenant',
        input: {
          ...parityBase,
          Monthly_Rent: 1100000,
          Deposit_IDR: 1100000,
          Contract_Duration_Months: 12,
          Income_Est: 5500000,
          Paid_Invoices_Count: 0,
          Tenure_Months: 0,
          Room_Type: 'Kamar Standar',
          Electricity_Model: 'All-Inclusive',
          Monthly_Kwh_Estimate: 0,
          Declared_Appliances_Count: 0,
          Appliance_Extra_Fee_IDR: 0,
          SmartLock_Access_Count: 0,
          Kantin_Tx_Count: 0,
          Kantin_Spend_IDR: 0,
          Basic_Living_Cost: 1000000,
          Rice_Price_IDR: 13500,
          Egg_Price_IDR: 28000,
          Inflation_CPI_Pct: 2.2,
          scoring_mode: 'cold_start',
        },
        expectedTier: 'success',
        minPct: 0,
        maxPct: 22,
      },
      {
        name: '6. Cold-Start Stressed Prospect',
        input: {
          ...parityBase,
          Monthly_Rent: 2100000,
          Deposit_IDR: 0,
          Contract_Duration_Months: 1,
          Contract_Signed: 0,
          Income_Est: 2600000,
          Paid_Invoices_Count: 0,
          Tenure_Months: 0,
          Occupation_Status: 'Freelancer / Informal',
          Monthly_Kwh_Estimate: 180,
          SmartLock_Access_Count: 0,
          Payment_Channel: 'Tunai / Kasir',
          Kantin_Tx_Count: 0,
          Kantin_Spend_IDR: 0,
          Basic_Living_Cost: 1200000,
          DXY_Index: 115.0,
          USD_IDR_Rate: 19800,
          JPY_Vol_Idx: 24.0,
          IHSG_Composite: 5000,
          Local_Temp_C: 33.0,
          Local_Humidity_Pct: 88,
          Rice_Price_IDR: 19500,
          Egg_Price_IDR: 39000,
          Inflation_CPI_Pct: 7.5,
          scoring_mode: 'cold_start',
        },
        expectedTier: 'danger',
        minPct: 75,
        maxPct: 100,
      },
      {
        name: '7. Non-Kost Rp0 Sewa',
        input: {
          ...parityBase,
          Monthly_Rent: 0,
          Deposit_IDR: 0,
          Contract_Duration_Months: 0,
          Income_Est: 4000000,
          Paid_Invoices_Count: 0,
          Tenure_Months: 0,
          SmartLock_Access_Count: 0,
          Kantin_Tx_Count: 0,
          Kantin_Spend_IDR: 0,
          scoring_mode: 'auto',
        },
        expectedTier: 'success',
        minPct: 0,
        maxPct: 22,
      },
    ];

    for (const c of cases) {
      const res = predictEdgeCalibrated(c.input, artifacts);
      assert.equal(res.tier_badge, c.expectedTier, `${c.name} expected tier ${c.expectedTier}, got ${res.tier_badge} (${res.prob_default_pct}%)`);
      assert.ok(
        res.prob_default_pct >= c.minPct && res.prob_default_pct <= c.maxPct,
        `${c.name} probability ${res.prob_default_pct}% outside [${c.minPct}%, ${c.maxPct}%]`
      );
    }
  });

  it('enforces strong upward sensitivity under combined macro crisis in both Full-DB and Cold-Start', () => {
    const borderline: PredictionInput = {
      ...parityBase,
      Monthly_Rent: 1650000,
      Deposit_IDR: 0,
      Contract_Duration_Months: 1,
      Income_Est: 3550000,
      Paid_Invoices_Count: 3,
      Late_History_Count: 1,
      Days_Past_Due: 4,
      Tenure_Months: 4,
      Occupation_Status: 'Mahasiswa',
      Monthly_Kwh_Estimate: 210,
      Declared_Appliances_Count: 1,
      Appliance_Extra_Fee_IDR: 50000,
      Open_Complaints_Count: 1,
      Facility_Review_Score: 3.8,
      SmartLock_Access_Count: 22,
      Overnight_Guest_Nights: 1,
      Payment_Channel: 'Transfer Bank / VA',
      Kantin_Tx_Count: 4,
      Kantin_Spend_IDR: 120000,
      Basic_Living_Cost: 1200000,
      Commute_Distance_Km: 6.0,
      Funding_Source: 'Kiriman Orang Tua',
      Delta_SmartLock_30d: -5,
      Payment_Day_Drift: 2,
      Delta_Kwh_MoM: 15.0,
    };
    const baseBorder = predictEdgeCalibrated(borderline, artifacts);
    const macroCrisis = predictEdgeCalibrated(
      {
        ...borderline,
        DXY_Index: 116.0,
        USD_IDR_Rate: 20000,
        IHSG_Composite: 4800,
        Rice_Price_IDR: 21000,
        Egg_Price_IDR: 42000,
        Inflation_CPI_Pct: 8.5,
      },
      artifacts
    );
    assert.ok(
      macroCrisis.prob_default_pct - baseBorder.prob_default_pct >= 20,
      `Expected >= +20% lift under Full-DB crisis, got +${(macroCrisis.prob_default_pct - baseBorder.prob_default_pct).toFixed(2)}%`
    );

    const csSafe = predictEdgeCalibrated(
      { ...parityBase, Paid_Invoices_Count: 0, Tenure_Months: 0, SmartLock_Access_Count: 0, Income_Est: 5500000, scoring_mode: 'cold_start' },
      artifacts
    );
    const csStressed = predictEdgeCalibrated(
      {
        ...parityBase,
        Paid_Invoices_Count: 0,
        Tenure_Months: 0,
        SmartLock_Access_Count: 0,
        Monthly_Rent: 2100000,
        Deposit_IDR: 0,
        Income_Est: 2600000,
        USD_IDR_Rate: 19800,
        IHSG_Composite: 5000,
        Rice_Price_IDR: 19500,
        Inflation_CPI_Pct: 7.5,
        scoring_mode: 'cold_start',
      },
      artifacts
    );
    assert.ok(
      csStressed.prob_default_pct - csSafe.prob_default_pct >= 50,
      `Expected >= +50% spread in Cold-Start stress, got +${(csStressed.prob_default_pct - csSafe.prob_default_pct).toFixed(2)}%`
    );
  });
});

describe('Lecturer XAI Helpers (Counterfactuals, K-NN Similar Cases, Tree Rules, Shapley Cross-Check)', () => {
  it('computes counterfactual what-ifs, 25 nearest reference cases, tree rules, and Shapley consistency', () => {
    const riskyInput = {
      Monthly_Rent: 1500000,
      Deposit_IDR: 0,
      Income_Est: 2300000,
      Paid_Invoices_Count: 1,
      Late_History_Count: 3,
      Days_Past_Due: 12,
      Room_Type: 'Kamar AC',
      Electricity_Model: 'Token Mandiri',
      DXY_Index: 104.2,
      USD_IDR_Rate: 16400,
      JPY_Vol_Idx: 11.5,
      IHSG_Composite: 7150,
      Basic_Living_Cost: 1150000,
    };
    const cfs = computeCounterfactualWhatIfs(
      { ...riskyInput, Income_Est: 4500000, Monthly_Rent: 1100000, Deposit_IDR: 500000 },
      artifacts
    );
    assert.equal(cfs.length, 4);
    assert.ok(cfs.some((c) => c.deltaPoints < -10), 'Expected clearing overdue/DPD to lower risk significantly');

    const sim = findSimilarReferenceCases(riskyInput, artifacts, 25);
    assert.equal(sim.totalNeighbors, 25);
    assert.equal(sim.defaultCount + sim.safeCount, 25);
    assert.equal(sim.topNeighbors.length, 6);

    const rules = traceFrequentTreeRules(riskyInput, artifacts);
    assert.equal(rules.totalTrees, 85);
    assert.ok(rules.rules.length >= 1);

    const shap = computeShapleyCrossCheck(riskyInput, artifacts);
    assert.equal(shap.rows.length, 6);
    assert.equal(shap.totalChecked, 5);
    assert.ok(shap.agreementCount >= 3);

    // ICE / PDP sweep monotonicity: 80% obligation/income yields higher risk than 10%
    const lowObl = predictEdgeCalibrated(
      { ...riskyInput, Income_Est: 4_000_000, Monthly_Rent: 400_000, Late_History_Count: 0, Days_Past_Due: 0 },
      artifacts
    );
    const highObl = predictEdgeCalibrated(
      { ...riskyInput, Income_Est: 4_000_000, Monthly_Rent: 3_200_000, Late_History_Count: 0, Days_Past_Due: 0 },
      artifacts
    );
    assert.ok(highObl.prob_default_pct > lowObl.prob_default_pct);
    assert.ok(highObl.audit_metrics.uncertainty_interval);
    assert.ok(highObl.audit_metrics.uncertainty_interval!.lower_pct <= highObl.prob_default_pct);
    assert.ok(highObl.audit_metrics.uncertainty_interval!.upper_pct >= highObl.prob_default_pct);
  });
});
