import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { answerProjectQuestion } from '../projectAssistant.ts';
import type { DataminingArtifacts } from '../dataminingEngine.ts';

const artifacts = JSON.parse(
  fs.readFileSync(new URL('../../data/dataminingArtifacts.json', import.meta.url), 'utf8')
) as DataminingArtifacts;

describe('answerProjectQuestion (14-intent Grounded RAG router)', () => {
  it('diagnoses the active simulation when asked why the simulation score is high (not Hierarchy ML)', () => {
    const reply = answerProjectQuestion('Kenapa skor simulasi saya tinggi?', artifacts, {
      prob_default_pct: 82.14,
      tier_title: 'Tier 3: Merah',
      scoring_mode_used: 'full_db',
      Monthly_Rent: 1100000,
      Income_Est: 2000000,
      Deposit_IDR: 500000,
      Basic_Living_Cost: 1155000,
      total_room_bill_idr: 1367270,
      bill_to_income_ratio: 0.6836,
      discretionary_cash_idr: -877270,
      Late_History_Count: 0,
      Days_Past_Due: 0,
      stage_breakdown: {
        level1_env_expert_pct: 52.1,
        level1_fin_expert_pct: 78.4,
        level2_soft_vote_pct: 73.1,
        level3_rf_final_pct: 82.14,
      },
      top_drivers: [{ key: 'Bill_to_Income_Ratio', raw: 0.6836, z_score: 2.1 }],
    });
    assert.match(reply, /82\.14%/);
    assert.match(reply, /1\.100\.000/);
    assert.match(reply, /2\.000\.000/);
    assert.match(reply, /877\.270/);
    assert.doesNotMatch(reply, /Alasan utamanya \(Wolpert 1992\)/);
  });

  it('explains Hierarchy ML architecture when asked why Hierarchy ML is used', () => {
    const reply = answerProjectQuestion('Kenapa pakai Hierarchy ML?', artifacts);
    assert.match(reply, /Hierarchical Level Voting/);
    assert.match(reply, /XGBoost/);
    assert.match(reply, /Random Forest/);
    assert.match(reply, /Wolpert/);
  });

  it('explains K-Means unlabeled vs labeled clusters with Silhouette and C0–C3', () => {
    const reply = answerProjectQuestion('Jelaskan K-Means tanpa label vs berlabel', artifacts);
    assert.match(reply, /K-Means/);
    assert.match(reply, /Silhouette/);
    assert.match(reply, /C0/);
    assert.match(reply, /C3/);
  });

  it('compares model accuracy with ROC-AUC, CART, Logistic Regression, and Random Forest', () => {
    const reply = answerProjectQuestion('Bandingkan akurasi model', artifacts);
    assert.match(reply, /ROC-AUC/);
    assert.match(reply, /CART/);
    assert.match(reply, /Logistic Regression/);
    assert.match(reply, /Random Forest/);
  });

  it('explains self-learning poisoning prevention with actual_outcome and X-Admin-Token', () => {
    const reply = answerProjectQuestion('Bagaimana self-learning mencegah data poisoning?', artifacts);
    assert.match(reply, /actual_outcome/);
    assert.match(reply, /X-Admin-Token/);
  });

  it('returns an honest out-of-scope response instead of unrelated ROC-AUC metrics', () => {
    const reply = answerProjectQuestion('Resep nasi goreng enak', artifacts);
    assert.match(reply, /di luar cakupan/i);
    assert.doesNotMatch(reply, /ROC-AUC 0\.9/);
  });
});
