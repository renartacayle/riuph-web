import React from 'react';
import { type RiskDriverItem } from '../../utils/dataminingEngine';

export interface ExplainabilityCardProps {
  drivers: RiskDriverItem[];
  normalizedFeatures?: Array<{ key: string; raw: number; z_score: number }>;
  advancedMode: boolean;
  scoringModeUsed?: 'full_db' | 'cold_start';
  thresholdCalibrated: number;
  isDistilledEdge: boolean;
}

export const ExplainabilityCard: React.FC<ExplainabilityCardProps> = ({
  drivers,
  normalizedFeatures,
  advancedMode,
  scoringModeUsed,
  thresholdCalibrated,
  isDistilledEdge,
}) => {
  const maxAbs = Math.max(
    5,
    ...drivers.map((d) => Math.abs(d.impact_pct))
  );

  return (
    <div className="pt-3 border-t border-[#EAEAEA] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-[0.05em] text-[#787774]">
          Faktor Penggerak Risiko (Bahasa Indonesia · Terkalibrasi)
        </span>
        <div className="flex flex-wrap gap-1 text-[9px] font-mono">
          <span className="px-2 py-0.5 rounded-full bg-[#EDF3EC] text-[#346538] border border-[#BFE0C2]">
            {scoringModeUsed === 'cold_start'
              ? `Cold-Start Monotonic · th=${thresholdCalibrated}`
              : `F0.5 Calibrated · th=${thresholdCalibrated}`}
          </span>
          {isDistilledEdge && (
            <span className="px-2 py-0.5 rounded-full bg-[#E1F3FE] text-[#1F6C9F] border border-[#B7DEF9]">
              Edge Tiny-GBDT Parity
            </span>
          )}
        </div>
      </div>

      {drivers.length > 0 ? (
        <div className="space-y-1.5">
          {drivers.map((d) => {
            const widthPct = Math.min(100, Math.max(8, Math.round((Math.abs(d.impact_pct) / maxAbs) * 100)));
            const isRisk = d.direction === 'risk';
            return (
              <div
                key={d.key}
                className="p-2 rounded bg-[#F7F6F3] border border-[#E5E5E0] space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-medium text-[#161615] truncate">{d.label}</span>
                  <span
                    className={`font-mono font-semibold tabular-nums shrink-0 ${
                      isRisk ? 'text-[#9F2F2D]' : 'text-[#346538]'
                    }`}
                  >
                    {d.impact_pct >= 0 ? `+${d.impact_pct.toFixed(1)}%` : `${d.impact_pct.toFixed(1)}%`}{' '}
                    {isRisk ? 'risiko' : 'proteksi'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-[#787774] truncate">{d.detail}</span>
                  <div className="w-20 h-1.5 rounded-full bg-[#E5E5E0] overflow-hidden shrink-0">
                    <div
                      className={`h-full rounded-full ${isRisk ? 'bg-[#9F2F2D]' : 'bg-[#346538]'}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-[11px] font-mono text-[#787774]">
          Profil sewa, pendapatan, dan histori berada dekat garis baseline netral model.
        </div>
      )}

      {advancedMode && normalizedFeatures && normalizedFeatures.length > 0 && (
        <div className="pt-2 border-t border-[#EAEAEA] space-y-1.5">
          <div className="text-[10px] font-mono uppercase tracking-[0.05em] text-[#787774]">
            Vektor Ternormalisasi Input Ini (StandardScaler Z-Score)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-mono">
            {normalizedFeatures.map((nf) => (
              <div
                key={nf.key}
                className="px-2.5 py-1.5 rounded bg-[#F7F6F3] border border-[#E5E5E0] flex items-center justify-between gap-1"
              >
                <span className="text-[#5C5B57] truncate">{nf.key}</span>
                <span
                  className={`font-semibold tabular-nums ${
                    Math.abs(nf.z_score) >= 1.5 ? 'text-[#9F2F2D]' : 'text-[#161615]'
                  }`}
                >
                  {nf.z_score >= 0 ? `+${nf.z_score}σ` : `${nf.z_score}σ`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
