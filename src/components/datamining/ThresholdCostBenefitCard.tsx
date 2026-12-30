import React, { useMemo, useState } from 'react';
import { formatIdr, type DataminingArtifacts } from '../../utils/dataminingEngine';

interface ThresholdCostBenefitCardProps {
  calibrationAudit: NonNullable<DataminingArtifacts['calibration_audit']>;
}

const MITIGATION_EFFECTIVENESS = 0.65;

export const ThresholdCostBenefitCard: React.FC<ThresholdCostBenefitCardProps> = ({
  calibrationAudit,
}) => {
  const [thresholdPct, setThresholdPct] = useState<number>(40);
  const [defaultLossIdr, setDefaultLossIdr] = useState<number>(1_500_000);
  const [interventionCostIdr, setInterventionCostIdr] = useState<number>(75_000);

  const analysis = useMemo(() => {
    const bins = calibrationAudit.bins ?? [];
    const totalCount = Math.max(
      1,
      bins.reduce((acc, b) => acc + Number(b.count || 0), 0)
    );

    const evaluateAt = (thrPct: number) => {
      const thr = thrPct / 100;
      let tp = 0;
      let fp = 0;
      let fn = 0;
      for (const b of bins) {
        const cnt = (Number(b.count || 0) / totalCount) * 100;
        const pos = cnt * Number(b.empirical_default_rate || 0);
        const neg = Math.max(0, cnt - pos);
        if (b.mean_predicted_prob >= thr) {
          tp += pos;
          fp += neg;
        } else {
          fn += pos;
        }
      }
      const baselineLoss = (tp + fn) * defaultLossIdr;
      // Early intervention mitigates 65% of flagged defaults, while unflagged FN incur full loss and flagged cases incur intervention cost.
      const aiTotalCost =
        (tp + fp) * interventionCostIdr +
        tp * (1 - MITIGATION_EFFECTIVENESS) * defaultLossIdr +
        fn * defaultLossIdr;
      const netSavings = baselineLoss - aiTotalCost;
      return {
        thrPct,
        tp,
        fp,
        fn,
        baselineLoss,
        aiTotalCost,
        netSavings,
      };
    };

    const current = evaluateAt(thresholdPct);
    const candidates = [15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90].map(evaluateAt);
    const optimal = candidates.reduce((best, cur) => (cur.netSavings > best.netSavings ? cur : best), candidates[0]);

    return { current, optimal };
  }, [calibrationAudit.bins, defaultLossIdr, interventionCostIdr, thresholdPct]);

  return (
    <section
      data-fox-surface="true"
      className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#346538]">
            Cost-Sensitive Learning · Elkan (2001)
          </div>
          <h2 className="text-base font-semibold text-[#161615]">
            Simulator Cost-Benefit Threshold Intervensi (Rupiah / 100 Kasus)
          </h2>
          <p className="text-xs text-[#787774] mt-0.5">
            Menghitung penghematan bersih pemilik/pengelola dengan asumsi efektivitas mitigasi dini {Math.round(MITIGATION_EFFECTIVENESS * 100)}% pada kasus yang ditandai.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'τ_warn (38%)', val: 38 },
            { label: 'τ_crit (80%)', val: 80 },
            { label: `Optimal τ* (${analysis.optimal.thrPct}%)`, val: analysis.optimal.thrPct },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={() => setThresholdPct(btn.val)}
              className={`px-2.5 py-1 rounded text-[11px] font-mono border cursor-pointer ${
                thresholdPct === btn.val
                  ? 'bg-[#161615] text-white border-[#161615]'
                  : 'bg-[#F7F6F3] text-[#161615] border-[#E5E5E0] hover:border-[#161615]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-md bg-[#FBFBFA] border border-[#E5E5E0] p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#5C5B57]">Threshold Intervensi (τ)</span>
            <strong className="text-[#161615]">{thresholdPct}%</strong>
          </div>
          <input
            type="range"
            min={15}
            max={90}
            step={5}
            value={thresholdPct}
            onChange={(e) => setThresholdPct(Number(e.target.value))}
            className="w-full accent-[#161615] cursor-pointer"
          />
        </div>

        <div className="rounded-md bg-[#FBFBFA] border border-[#E5E5E0] p-3 space-y-1">
          <label className="block text-[11px] font-mono text-[#5C5B57]">
            Kerugian per Gagal Bayar (Rp)
          </label>
          <input
            type="number"
            min={100000}
            step={100000}
            value={defaultLossIdr}
            onChange={(e) => setDefaultLossIdr(Math.max(100000, Number(e.target.value) || 0))}
            className="w-full px-2.5 py-1 rounded bg-white border border-[#D8D7D2] text-xs font-mono text-[#161615]"
          />
        </div>

        <div className="rounded-md bg-[#FBFBFA] border border-[#E5E5E0] p-3 space-y-1">
          <label className="block text-[11px] font-mono text-[#5C5B57]">
            Biaya Intervensi / Alarm Palsu (Rp)
          </label>
          <input
            type="number"
            min={0}
            step={10000}
            value={interventionCostIdr}
            onChange={(e) => setInterventionCostIdr(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-2.5 py-1 rounded bg-white border border-[#D8D7D2] text-xs font-mono text-[#161615]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 font-mono">
        <div className="rounded-md bg-[#F7F6F3] border border-[#E5E5E0] p-3">
          <div className="text-[10px] uppercase text-[#787774]">Baseline Tanpa AI</div>
          <div className="text-sm font-semibold text-[#161615] mt-1 tabular-nums">
            {formatIdr(Math.round(analysis.current.baselineLoss))}
          </div>
          <div className="text-[10px] text-[#787774] mt-0.5">
            {(analysis.current.tp + analysis.current.fn).toFixed(1)} kasus default/100
          </div>
        </div>
        <div className="rounded-md bg-[#FBFBFA] border border-[#E5E5E0] p-3">
          <div className="text-[10px] uppercase text-[#787774]">Total Biaya Dengan AI</div>
          <div className="text-sm font-semibold text-[#161615] mt-1 tabular-nums">
            {formatIdr(Math.round(analysis.current.aiTotalCost))}
          </div>
          <div className="text-[10px] text-[#787774] mt-0.5">
            TP {analysis.current.tp.toFixed(1)} · FP {analysis.current.fp.toFixed(1)} · FN {analysis.current.fn.toFixed(1)}
          </div>
        </div>
        <div className="rounded-md bg-[#EDF3EC] border border-[#BFE0C2] p-3">
          <div className="text-[10px] uppercase text-[#346538]">Penghematan Bersih / 100</div>
          <div className="text-sm font-semibold text-[#346538] mt-1 tabular-nums">
            {analysis.current.netSavings >= 0 ? '+' : '-'}
            {formatIdr(Math.round(Math.abs(analysis.current.netSavings)))}
          </div>
          <div className="text-[10px] text-[#346538] mt-0.5">Pada τ = {thresholdPct}%</div>
        </div>
        <div className="rounded-md bg-[#EEF2FF] border border-[#C7D2FE] p-3">
          <div className="text-[10px] uppercase text-[#1E3A8A]">Optimal Cost-Minimizing τ*</div>
          <div className="text-sm font-semibold text-[#1E3A8A] mt-1 tabular-nums">
            τ* = {analysis.optimal.thrPct}%
          </div>
          <div className="text-[10px] text-[#1E3A8A] mt-0.5">
            Hemat {formatIdr(Math.round(analysis.optimal.netSavings))}
          </div>
        </div>
      </div>
    </section>
  );
};
