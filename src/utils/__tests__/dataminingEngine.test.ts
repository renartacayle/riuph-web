import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  type DataminingArtifacts,
  type PredictionInput,
  formatIdr,
  parseAndEvaluateCsv,
  predictEdgeCalibrated,
} from '../dataminingEngine.ts';
import {
  resolveMedicationPricelistTier,
  searchPopularMedications,
} from '../medicationPricelistHelper.ts';

const artifactsPath = path.resolve(import.meta.dirname, '../../data/dataminingArtifacts.json');
const artifacts = JSON.parse(fs.readFileSync(artifactsPath, 'utf-8')) as DataminingArtifacts;

const baseSafeInput: PredictionInput = {
  Water_Source: 'PDAM',
  Water_pH: 7.1,
  Water_Turbidity: 'Jernih',
  Health_Issue_Last3M: 0,
  Medical_Shock_Cost: 0,
  Medical_Visit_Count: 0,
  BPJS_Status: 'Ditanggung BPJS',
  Room_Type: 'Non-AC',
  Electricity_Model: 'All-in Tagihan Pemilik',
  Monthly_Rent: 800000,
  Basic_Living_Cost: 900000,
  Dependents_Count: 0,
  Support_Own_Family: 0,
  Support_InLaw_Family: 0,
  Support_Distant_Family: 0,
  Rent_to_Income_Ratio: 0.24,
  Late_History_Count: 0,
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
  it('scores a low-risk PDAM zero-late tenant below high-risk tenant', () => {
    const safeRes = predictEdgeCalibrated(baseSafeInput, artifacts);
    assert.equal(safeRes.status, 'success');
    assert.equal(safeRes.tier_badge, 'success');
    assert.ok(safeRes.prob_default_pct < 30, `Expected low prob, got ${safeRes.prob_default_pct}`);

    const highRiskInput: PredictionInput = {
      ...baseSafeInput,
      Water_Source: 'Sumur Gali',
      Water_pH: 5.5,
      Water_Turbidity: 'Berbau',
      Health_Issue_Last3M: 1,
      Medical_Shock_Cost: 1000000,
      Medical_Visit_Count: 3,
      BPJS_Status: 'Mandiri / Non-BPJS',
      Room_Type: 'Kamar AC',
      Electricity_Model: 'Token Mandiri',
      Monthly_Rent: 1500000,
      Basic_Living_Cost: 1200000,
      Dependents_Count: 3,
      Support_Own_Family: 1,
      Support_InLaw_Family: 1,
      Support_Distant_Family: 1,
      Rent_to_Income_Ratio: 0.65,
      Late_History_Count: 4,
    };
    const riskRes = predictEdgeCalibrated(highRiskInput, artifacts);
    assert.equal(riskRes.status, 'success');
    assert.ok(riskRes.prob_default_pct > safeRes.prob_default_pct);
    assert.ok(riskRes.prob_default_pct >= 65, `Expected high prob, got ${riskRes.prob_default_pct}`);
    assert.equal(riskRes.audit_metrics.acid_water_flag, 1);
    assert.equal(riskRes.audit_metrics.ac_token_flag, 1);
  });

  it('applies 100% JKN BPJS claim coverage (Rp 0 bill) while keeping separate non-claim personal expenses', () => {
    const nonBpjs = predictEdgeCalibrated(
      {
        ...baseSafeInput,
        Health_Issue_Last3M: 1,
        Medical_Shock_Cost: 1000000,
        Non_Claim_Personal_Cost: 50000,
        Medical_Visit_Count: 2,
        BPJS_Status: 'Mandiri / Non-BPJS',
        Dependents_Count: 1,
        Support_Own_Family: 1,
        Support_InLaw_Family: 1,
        Support_Distant_Family: 1,
      },
      artifacts
    );
    const bpjs = predictEdgeCalibrated(
      {
        ...baseSafeInput,
        Health_Issue_Last3M: 1,
        Medical_Shock_Cost: 1000000,
        Non_Claim_Personal_Cost: 50000,
        Medical_Visit_Count: 2,
        BPJS_Status: 'Ditanggung BPJS',
        Dependents_Count: 1,
        Support_Own_Family: 1,
        Support_InLaw_Family: 1,
        Support_Distant_Family: 1,
      },
      artifacts
    );
    const bpjsPure = predictEdgeCalibrated(
      {
        ...baseSafeInput,
        Health_Issue_Last3M: 1,
        Medical_Shock_Cost: 1000000,
        Non_Claim_Personal_Cost: 0,
        Medical_Visit_Count: 2,
        BPJS_Status: 'Ditanggung BPJS',
        Dependents_Count: 1,
      },
      artifacts
    );

    assert.equal(nonBpjs.audit_metrics.effective_medical_oop_idr, 1050000);
    assert.equal(nonBpjs.audit_metrics.bpjs_savings_idr, 0);
    assert.equal(bpjs.audit_metrics.effective_medical_oop_idr, 50000);
    assert.equal(bpjs.audit_metrics.non_claim_personal_cost_idr, 50000);
    assert.equal(bpjs.audit_metrics.bpjs_savings_idr, 1000000);
    assert.equal(bpjsPure.audit_metrics.effective_medical_oop_idr, 0);
    assert.equal(bpjsPure.audit_metrics.bpjs_savings_idr, 1000000);
    // Dependents_Count=1 must cap active family types at 1
    assert.equal(nonBpjs.audit_metrics.support_own_family, 1);
    assert.equal(nonBpjs.audit_metrics.support_inlaw_family, 0);
    assert.equal(nonBpjs.audit_metrics.support_distant_family, 0);
    assert.ok(nonBpjs.prob_default_pct >= bpjs.prob_default_pct);
  });
});

describe('parseAndEvaluateCsv', () => {
  it('evaluates valid CSV rows with ground-truth Payment_Status and builds confusion stats', () => {
    const csv = [
      'Tenant_ID,Water_Source,Water_pH,Water_Turbidity,Health_Issue_Last3M,Medical_Shock_Cost,Medical_Visit_Count,BPJS_Status,Room_Type,Electricity_Model,Monthly_Rent,Basic_Living_Cost,Dependents_Count,Support_Own_Family,Support_InLaw_Family,Support_Distant_Family,Rent_to_Income_Ratio,Late_History_Count,DXY_Index,USD_IDR_Rate,JPY_Vol_Idx,IHSG_Composite,Payment_Status',
      'T-01,PDAM,7.2,Jernih,0,0,0,Ditanggung BPJS,Non-AC,All-in Tagihan Pemilik,800000,850000,0,0,0,0,0.22,0,104.9,16400,14.5,7300,0',
      'T-02,Sumur Gali,5.4,Berbau,1,950000,3,Mandiri / Non-BPJS,Kamar AC,Token Mandiri,1800000,1300000,3,1,1,1,0.68,4,107.0,17500,19.0,6800,1',
    ].join('\n');

    const evalRes = parseAndEvaluateCsv(csv, 'cohort_test.csv', artifacts);
    assert.equal(evalRes.totalRows, 2);
    assert.equal(evalRes.hasGroundTruth, true);
    assert.equal(evalRes.defaultRatePct, 50);
    assert.ok(evalRes.confusion);
    assert.equal(evalRes.sampleRows.length, 2);
    assert.ok(evalRes.sampleRows[0].probDefaultPct >= evalRes.sampleRows[1].probDefaultPct);
  });

  it('throws clear validation error when required columns are missing', () => {
    assert.throws(
      () => parseAndEvaluateCsv('Tenant_ID,Monthly_Rent\nT-1,1000000', 'bad.csv', artifacts),
      /Kolom wajib tidak lengkap/
    );
  });

  it('exports 7 medication pricelist tiers and full AI weights from 1M training cohort', () => {
    assert.ok(Array.isArray(artifacts.medication_pricelist));
    assert.equal(artifacts.medication_pricelist.length, 7);
    assert.ok(artifacts.medication_pricelist.every((item) => item.train_count > 0));
    assert.equal(artifacts.medication_pricelist[0].min_price_idr, 8000);
    assert.equal(artifacts.medication_pricelist[6].max_price_idr, 150000000);

    const medOopWeight = artifacts.feature_importance.find(
      (fi) => fi.key === 'num__Effective_Medical_OOP'
    );
    assert.ok(medOopWeight, 'Effective_Medical_OOP should exist in feature_importance');
    assert.ok(
      typeof medOopWeight.surrogate_weight === 'number' && Number.isFinite(medOopWeight.surrogate_weight),
      'Effective_Medical_OOP should carry finite surrogate_weight'
    );
  });

  it('searches popular Indonesian drugs and resolves pricelist tiers cleanly', () => {
    const amox = searchPopularMedications('Amoxicillin');
    assert.ok(amox.length >= 1);
    assert.equal(amox[0].estimatedPriceIdr, 185000);
    assert.equal(amox[0].tierId, 'paket_klinik_antibiotik');

    const paracetamol = searchPopularMedications('paracetamol');
    assert.ok(paracetamol.length >= 1);
    assert.equal(paracetamol[0].estimatedPriceIdr, 15000);
    assert.equal(paracetamol[0].bpjsEligible, false);

    const tifus = searchPopularMedications('Tifus');
    assert.ok(tifus.some((item) => item.estimatedPriceIdr >= 750000));

    const metformin = searchPopularMedications('Metformin');
    assert.ok(metformin.length >= 1);
    assert.ok(metformin[0].dosageInfo.length > 0);
    assert.equal(metformin[0].tierId, 'paket_klinik_antibiotik');

    const icuTier = resolveMedicationPricelistTier(150000000, artifacts.medication_pricelist);
    assert.equal(icuTier?.id, 'tindakan_berat_icu');

    const icuBpjsCovered = predictEdgeCalibrated(
      {
        ...baseSafeInput,
        Monthly_Rent: 1500000,
        Rent_to_Income_Ratio: 0.5,
        Health_Issue_Last3M: 1,
        Medical_Shock_Cost: 150000000,
        Non_Claim_Personal_Cost: 0,
        Medical_Visit_Count: 6,
        BPJS_Status: 'Ditanggung BPJS',
      },
      artifacts
    );
    const icuMandiri = predictEdgeCalibrated(
      {
        ...baseSafeInput,
        Monthly_Rent: 1500000,
        Rent_to_Income_Ratio: 0.5,
        Health_Issue_Last3M: 1,
        Medical_Shock_Cost: 150000000,
        Non_Claim_Personal_Cost: 0,
        Medical_Visit_Count: 6,
        BPJS_Status: 'Mandiri / Non-BPJS',
      },
      artifacts
    );
    assert.equal(icuBpjsCovered.audit_metrics.effective_medical_oop_idr, 0);
    assert.equal(icuBpjsCovered.audit_metrics.bpjs_savings_idr, 150000000);
    assert.ok(icuMandiri.prob_default_pct >= 50, `Expected elevated risk for 150M Mandiri OOP, got ${icuMandiri.prob_default_pct}`);
    assert.ok(icuMandiri.prob_default_pct > icuBpjsCovered.prob_default_pct);

    const nonKostUser = predictEdgeCalibrated(
      {
        ...baseSafeInput,
        Monthly_Rent: 0,
        Income_Est: 4500000,
        Side_Income_IDR: 500000,
        Emergency_Savings_IDR: 3000000,
        Monthly_Debt_Installment_IDR: 200000,
        Internet_Utility_IDR: 150000,
        Rent_to_Income_Ratio: 0,
        Medical_Shock_Cost: 0,
      },
      artifacts
    );
    assert.equal(nonKostUser.audit_metrics.income_est_idr, 4500000);
    assert.equal(nonKostUser.audit_metrics.total_income_idr, 5000000);
    assert.equal(nonKostUser.audit_metrics.monthly_debt_installment_idr, 200000);
    assert.ok(nonKostUser.audit_metrics.discretionary_cash_idr > 2800000);
  });
});
