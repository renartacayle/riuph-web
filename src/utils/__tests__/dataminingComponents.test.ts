import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import rawArtifacts from '../../data/dataminingArtifacts.json' with { type: 'json' };
import { predictEdgeCalibrated, type DataminingArtifacts, type PredictionInput } from '../dataminingEngine.ts';
import { LecturerXaiExplainabilitySuite } from '../../components/datamining/LecturerXaiExplainabilitySuite.tsx';
import { ThresholdCostBenefitCard } from '../../components/datamining/ThresholdCostBenefitCard.tsx';
import { UasPresenterBar } from '../../components/datamining/UasPresenterBar.tsx';
import { DataminingFooterCitations } from '../../components/datamining/DataminingFooterCitations.tsx';

const artifacts = rawArtifacts as unknown as DataminingArtifacts;

describe('React UI Components (XAI Suite, Cost-Benefit Simulator, UAS Presenter)', () => {
  it('renders LecturerXaiExplainabilitySuite with 4 XAI panels, Macro Shock, ICE/PDP, and Multi-Domain DSR', () => {
    const sampleInput: PredictionInput = {
      Monthly_Rent: 2_200_000,
      Deposit_IDR: 500_000,
      Income_Est: 4_500_000,
      Paid_Invoices_Count: 1,
      Late_History_Count: 2,
      Days_Past_Due: 8,
      Tenure_Months: 2,
      Room_Type: 'Non-AC',
      Electricity_Model: 'Included',
      Monthly_Kwh_Estimate: 0,
      Appliance_Extra_Fee_IDR: 0,
    };
    const prediction = predictEdgeCalibrated(sampleInput, artifacts);
    const html = renderToStaticMarkup(
      React.createElement(LecturerXaiExplainabilitySuite, {
        formInput: sampleInput,
        prediction,
        artifacts,
        fallbackUmkIdr: 3_454_827,
        locationLabel: 'Kota Semarang',
        obligationDomain: 'utang',
        onApplyPatch: () => {},
      })
    );
    assert.match(html, /Seandainya\.\.\./);
    assert.match(html, /Kasus serupa/);
    assert.match(html, /Aturan yang paling sering dilewati/);
    assert.match(html, /Periksa silang dengan nilai Shapley/);
    assert.match(html, /Macro Shock Stress-Test/);
    assert.match(html, /Kurva Sensitivitas Risiko \(ICE \/ PDP\)/);
    assert.match(html, /Cicilan/);
    assert.match(html, /Unduh HTML/);
  });

  it('renders ThresholdCostBenefitCard with Elkan (2001) cost-minimizing threshold analysis', () => {
    assert.ok(artifacts.calibration_audit);
    const html = renderToStaticMarkup(
      React.createElement(ThresholdCostBenefitCard, {
        calibrationAudit: artifacts.calibration_audit!,
      })
    );
    assert.match(html, /Cost-Sensitive Learning/);
    assert.match(html, /Baseline Tanpa AI/);
    assert.match(html, /Optimal Cost-Minimizing/);
  });

  it('renders UasPresenterBar when open with 5-step guidance and citations', () => {
    const html = renderToStaticMarkup(
      React.createElement(UasPresenterBar, {
        open: true,
        activeStep: 0,
        onSelectStep: () => {},
        onClose: () => {},
      })
    );
    assert.match(html, /Mode Sidang UAS/);
    assert.match(html, /00:00/);
    assert.match(html, /Berg et al\./);
  });

  it('renders DataminingFooterCitations with 11 verified DOI/arXiv research links and summaries', () => {
    const html = renderToStaticMarkup(React.createElement(DataminingFooterCitations));
    const expectedUrls = [
      'https://doi.org/10.1016/S0893-6080(05)80023-1',
      'https://doi.org/10.1145/2939672.2939785',
      'https://doi.org/10.1023/A:1010933404324',
      'https://doi.org/10.1016/j.ejor.2015.05.030',
      'https://arxiv.org/abs/2207.08815',
      'https://doi.org/10.1093/rfs/hhz099',
      'https://doi.org/10.1016/j.eswa.2007.12.020',
      'https://arxiv.org/abs/1706.04599',
      'https://doi.org/10.1007/s10614-020-10042-0',
      'https://doi.org/10.48550/arXiv.1705.07874',
      'https://doi.org/10.48550/arXiv.1711.00399',
    ];
    for (const url of expectedUrls) {
      assert.ok(html.includes(url), `Missing research paper URL: ${url}`);
    }
    assert.match(html, /panelharga\.badanpangan\.go\.id/);
    assert.match(html, /archive\.ics\.uci\.edu/);
    assert.match(html, /Stacked Generalization/);
  });
});
