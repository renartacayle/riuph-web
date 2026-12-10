import React, { useEffect, useState } from 'react';

interface MacroPhkAuditData {
  audit_title: string;
  generated_date: string;
  feature_decisions: Record<string, string>;
  annual_observed_series_2022_2026: Array<{
    year: number;
    phk_kemnaker: number | null;
    umk_semarang_idr: number;
    umk_growth_pct: number;
    ihsg_end: number | null;
    usdidr_end: number | null;
  }>;
  monthly_5y_idx_stock_correlations: Array<{
    ticker: string;
    months: number;
    return_r_ihsg?: number;
    level_r_usdidr?: number;
    total_5y_pct?: number;
    status?: string;
  }>;
  kostku_100k_cpi_ihsg_ablation?: {
    cold_start_no_macro_roc: number;
    cold_start_plus_cpi_ihsg_roc: number;
    cold_start_delta: number;
    full_db_no_macro_roc: number;
    full_db_plus_cpi_ihsg_roc: number;
    full_db_delta: number;
  };
}

const FALLBACK_AUDIT: MacroPhkAuditData = {
  audit_title: 'Empirical Macro, FX Exchange, IDX Factory Stocks, Kemnaker PHK & UMK Audit',
  generated_date: '2026-12-09',
  feature_decisions: {
    fx_exchange_and_umk_realtime: 'ADOPTED_AND_STRENGTHENED',
    traffic_area_temporal_proxy: 'ARCHIVED_NOT_IN_PRODUCTION',
    gps_factory_shareholder_stock_proxy: 'REJECTED_ECOLOGICAL_FALLACY',
    cpi_ihsg_standalone: 'PASSIVE_MACRO_CONTEXT_ONLY',
  },
  annual_observed_series_2022_2026: [
    { year: 2022, phk_kemnaker: 25114, umk_semarang_idr: 2835021, umk_growth_pct: 0.89, ihsg_end: 6850.62, usdidr_end: 15502.2 },
    { year: 2023, phk_kemnaker: 64855, umk_semarang_idr: 3060349, umk_growth_pct: 7.95, ihsg_end: 7272.80, usdidr_end: 15383.1 },
    { year: 2024, phk_kemnaker: 77965, umk_semarang_idr: 3243969, umk_growth_pct: 6.00, ihsg_end: 7079.90, usdidr_end: 16085.6 },
    { year: 2025, phk_kemnaker: 88519, umk_semarang_idr: 3454827, umk_growth_pct: 6.50, ihsg_end: 8646.94, usdidr_end: 16709.0 },
    { year: 2026, phk_kemnaker: null, umk_semarang_idr: 3701709, umk_growth_pct: 7.15, ihsg_end: null, usdidr_end: null },
  ],
  monthly_5y_idx_stock_correlations: [
    { ticker: 'GOOD.JK', months: 59, return_r_ihsg: 0.2793, level_r_usdidr: -0.9066, total_5y_pct: -48.8 },
    { ticker: 'SIDO.JK', months: 59, return_r_ihsg: 0.1944, level_r_usdidr: -0.8571, total_5y_pct: -63.0 },
    { ticker: 'UNVR.JK', months: 59, return_r_ihsg: 0.3305, level_r_usdidr: -0.7808, total_5y_pct: -60.8 },
    { ticker: 'KIJA.JK', months: 59, return_r_ihsg: 0.5824, level_r_usdidr: -0.0265, total_5y_pct: -31.2 },
    { ticker: 'ASII.JK', months: 59, return_r_ihsg: 0.5725, level_r_usdidr: -0.5056, total_5y_pct: 1.8 },
    { ticker: 'SRIL.JK', months: 0, status: 'HTTP_404_DELISTED_BANKRUPT' },
  ],
};

export interface MacroPhkAuditPanelProps {
  pythonApiUrl: string;
  pythonOnline: boolean;
}

export const MacroPhkAuditPanel: React.FC<MacroPhkAuditPanelProps> = ({
  pythonApiUrl,
  pythonOnline,
}) => {
  const [audit, setAudit] = useState<MacroPhkAuditData>(FALLBACK_AUDIT);
  const [liveLoaded, setLiveLoaded] = useState(false);

  useEffect(() => {
    if (!pythonOnline) return;
    let cancelled = false;
    fetch(`${pythonApiUrl.replace(/\/$/, '')}/api/audit/macro-phk`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res: { status?: string; audit?: MacroPhkAuditData } | null) => {
        if (!cancelled && res?.status === 'success' && res.audit) {
          setAudit(res.audit);
          setLiveLoaded(true);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pythonApiUrl, pythonOnline]);

  return (
    <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#787774]">
            Audit Empiris Transmisi Makro · Kurs FX · Saham Pabrik IDX · PHK Kemnaker · Zero-GPS
          </div>
          <h2 className="text-base font-semibold text-[#161615]">
            Tata Kelola Seleksi Fitur (Diterima vs Diarsipkan vs Ditolak Ecological Fallacy)
          </h2>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-[#F7F6F3] text-[#161615] border border-[#E5E5E0]">
          {liveLoaded ? 'Live /api/audit/macro-phk' : 'Baseline Empiris 2022–2026'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px] font-mono">
        {Object.entries(audit.feature_decisions).map(([key, verdict]) => {
          const adopted = verdict.includes('ADOPTED');
          const rejected = verdict.includes('REJECTED');
          const cls = adopted
            ? 'bg-[#EDF3EC] border-[#BFE0C2] text-[#346538]'
            : rejected
              ? 'bg-[#FDEBEC] border-[#F5C2C4] text-[#9F2F2D]'
              : 'bg-[#FBF3DB] border-[#EDD99E] text-[#956400]';
          return (
            <div key={key} className={`p-2.5 rounded border ${cls}`}>
              <div className="text-[10px] opacity-80 truncate">{key}</div>
              <div className="font-semibold mt-0.5 truncate">{verdict}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="overflow-x-auto border border-[#E5E5E0] rounded-md p-3">
          <div className="text-[11px] font-mono uppercase text-[#787774] mb-2">
            PHK Nasional (Kemnaker) vs UMK Semarang vs IHSG &amp; USD/IDR
          </div>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E5E5E0] font-mono text-[10px] text-[#787774]">
                <th className="py-1.5 pr-2">Tahun</th>
                <th className="py-1.5 px-2 text-right">PHK Kemnaker</th>
                <th className="py-1.5 px-2 text-right">UMK Semarang</th>
                <th className="py-1.5 px-2 text-right">IHSG</th>
                <th className="py-1.5 pl-2 text-right">USD/IDR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEAEA] font-mono text-[11px]">
              {audit.annual_observed_series_2022_2026.map((row) => (
                <tr key={row.year}>
                  <td className="py-1.5 pr-2 font-semibold text-[#161615]">{row.year}</td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {row.phk_kemnaker !== null ? row.phk_kemnaker.toLocaleString('id-ID') : '—'}
                  </td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    Rp {Math.round(row.umk_semarang_idr).toLocaleString('id-ID')}
                  </td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {row.ihsg_end !== null ? row.ihsg_end.toFixed(0) : '—'}
                  </td>
                  <td className="py-1.5 pl-2 text-right tabular-nums">
                    {row.usdidr_end !== null ? Math.round(row.usdidr_end).toLocaleString('id-ID') : 'Live'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto border border-[#E5E5E0] rounded-md p-3">
          <div className="text-[11px] font-mono uppercase text-[#787774] mb-2">
            Korelasi 59 Bulan Saham Pabrik IDX vs USD/IDR &amp; IHSG
          </div>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E5E5E0] font-mono text-[10px] text-[#787774]">
                <th className="py-1.5 pr-2">Emiten</th>
                <th className="py-1.5 px-2 text-right">r(USD/IDR)</th>
                <th className="py-1.5 px-2 text-right">r(IHSG)</th>
                <th className="py-1.5 pl-2 text-right">Return 5Y / Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEAEA] font-mono text-[11px]">
              {audit.monthly_5y_idx_stock_correlations.map((st) => (
                <tr key={st.ticker}>
                  <td className="py-1.5 pr-2 font-semibold text-[#161615]">{st.ticker}</td>
                  <td className="py-1.5 px-2 text-right tabular-nums text-[#9F2F2D]">
                    {typeof st.level_r_usdidr === 'number' ? st.level_r_usdidr.toFixed(3) : '—'}
                  </td>
                  <td className="py-1.5 px-2 text-right tabular-nums">
                    {typeof st.return_r_ihsg === 'number' ? st.return_r_ihsg.toFixed(3) : '—'}
                  </td>
                  <td className="py-1.5 pl-2 text-right tabular-nums">
                    {st.status ? st.status : `${st.total_5y_pct?.toFixed(1)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
