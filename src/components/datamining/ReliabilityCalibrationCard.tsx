import React from 'react';
import type { DataminingArtifacts } from '../../utils/dataminingEngine';

interface ReliabilityCalibrationCardProps {
  calibrationAudit: NonNullable<DataminingArtifacts['calibration_audit']>;
}

export const ReliabilityCalibrationCard: React.FC<ReliabilityCalibrationCardProps> = ({
  calibrationAudit,
}) => {
  const bins = calibrationAudit.bins ?? [];
  const W = 380;
  const H = 220;
  const PAD = 32;
  const innerW = W - PAD * 2;
  const innerH = H - PAD * 2;

  const toX = (p: number) => PAD + p * innerW;
  const toY = (p: number) => PAD + (1 - p) * innerH;

  const polylinePts = bins
    .map((b) => `${toX(b.mean_predicted_prob).toFixed(1)},${toY(b.empirical_default_rate).toFixed(1)}`)
    .join(' ');

  return (
    <section
      data-fox-surface="true"
      className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#346538]">
            Kalibrasi Probabilitas · 10-Bin Reliability Diagram
          </div>
          <h3 className="text-base font-semibold text-[#161615]">
            {calibrationAudit.method}
          </h3>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] font-mono">
          <span className="px-2.5 py-1 rounded bg-[#EEF5EE] text-[#346538] border border-[#CFE3D0]">
            ECE: {calibrationAudit.ece.toFixed(4)}
          </span>
          <span className="px-2.5 py-1 rounded bg-[#F7F6F3] text-[#161615] border border-[#E5E5E0]">
            Brier: {calibrationAudit.brier_score.toFixed(4)}
          </span>
          <span className="px-2.5 py-1 rounded bg-[#F7F6F3] text-[#5C5B57] border border-[#E5E5E0]">
            MCE: {calibrationAudit.mce.toFixed(4)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-6 bg-[#FBFBFA] border border-[#E5E5E0] rounded-md p-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Reliability Calibration Curve">
            {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
              <g key={tick}>
                <line
                  x1={PAD}
                  y1={toY(tick)}
                  x2={W - PAD}
                  y2={toY(tick)}
                  stroke="#EAEAE4"
                  strokeWidth="1"
                />
                <text x={PAD - 6} y={toY(tick) + 3} textAnchor="end" fontSize="9" fill="#787774">
                  {Math.round(tick * 100)}%
                </text>
              </g>
            ))}
            <line
              x1={toX(0)}
              y1={toY(0)}
              x2={toX(1)}
              y2={toY(1)}
              stroke="#9C9A92"
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />
            {polylinePts && (
              <polyline
                fill="none"
                stroke="#346538"
                strokeWidth="2.2"
                points={polylinePts}
              />
            )}
            {bins.map((b) => (
              <circle
                key={b.bin_label}
                cx={toX(b.mean_predicted_prob)}
                cy={toY(b.empirical_default_rate)}
                r="4"
                fill="#161615"
                stroke="#FFFFFF"
                strokeWidth="1.2"
              >
                <title>
                  {b.bin_label}: Pred {(b.mean_predicted_prob * 100).toFixed(1)}% vs Aktual {(b.empirical_default_rate * 100).toFixed(1)}% (n={b.count})
                </title>
              </circle>
            ))}
            <text x={W / 2} y={H - 6} textAnchor="middle" fontSize="9.5" fill="#5C5B57">
              Probabilitas Prediksi Model (Platt Sigmoid) — Garis Putus = Ideal (y = x)
            </text>
          </svg>
        </div>

        <div className="lg:col-span-6 space-y-2.5">
          <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#787774]">
            Kalibrasi Aktual per Zona 3-Tier SLA (N = {calibrationAudit.holdout_rows.toLocaleString('id-ID')})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="text-[#787774] border-b border-[#E5E5E0]">
                  <th className="py-1.5 text-left font-normal">Zona Tier</th>
                  <th className="py-1.5 text-right font-normal">Porsi</th>
                  <th className="py-1.5 text-right font-normal">Prediksi</th>
                  <th className="py-1.5 text-right font-normal">Aktual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F1EC]">
                {calibrationAudit.tier_calibration.map((t) => (
                  <tr key={t.tier}>
                    <td className="py-1.5 font-sans font-medium text-[#161615]">{t.tier}</td>
                    <td className="py-1.5 text-right text-[#5C5B57]">{t.share_pct}%</td>
                    <td className="py-1.5 text-right text-[#161615]">{t.mean_predicted_pct}%</td>
                    <td className="py-1.5 text-right font-semibold text-[#346538]">
                      {t.empirical_default_pct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-[#5C5B57] leading-relaxed">
            ECE rendah (<strong>{calibrationAudit.ece.toFixed(4)}</strong>) membuktikan probabilitas output tidak mengalami overconfidence ekstrem dan selaras dengan tingkat tunggakan nyata di tiap zona SLA.
          </p>
        </div>
      </div>
    </section>
  );
};
