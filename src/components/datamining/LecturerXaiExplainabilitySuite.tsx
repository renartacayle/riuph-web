import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  computeCounterfactualWhatIfs,
  computeShapleyCrossCheck,
  findSimilarReferenceCases,
  formatIdr,
  traceFrequentTreeRules,
  type DataminingArtifacts,
  type PredictionInput,
  type PredictionResult,
} from '../../utils/dataminingEngine';

interface LecturerXaiExplainabilitySuiteProps {
  formInput: PredictionInput;
  prediction: PredictionResult;
  artifacts: DataminingArtifacts;
  fallbackUmkIdr: number;
  locationLabel: string;
  onApplyPatch: (patch: Partial<PredictionInput>) => void;
}

export const LecturerXaiExplainabilitySuite: React.FC<LecturerXaiExplainabilitySuiteProps> = ({
  formInput,
  prediction,
  artifacts,
  fallbackUmkIdr,
  locationLabel,
  onApplyPatch,
}) => {
  const [copiedWa, setCopiedWa] = useState(false);

  const counterfactuals = useMemo(
    () => computeCounterfactualWhatIfs(formInput, artifacts, fallbackUmkIdr),
    [formInput, artifacts, fallbackUmkIdr]
  );

  const similarCases = useMemo(
    () => findSimilarReferenceCases(formInput, artifacts, 25, fallbackUmkIdr),
    [formInput, artifacts, fallbackUmkIdr]
  );

  const treeRules = useMemo(
    () => traceFrequentTreeRules(formInput, artifacts, fallbackUmkIdr),
    [formInput, artifacts, fallbackUmkIdr]
  );

  const shapleyCheck = useMemo(
    () => computeShapleyCrossCheck(formInput, artifacts, fallbackUmkIdr),
    [formInput, artifacts, fallbackUmkIdr]
  );

  const handleCopyWhatsApp = async () => {
    const inc = Number(formInput.Income_Est ?? fallbackUmkIdr);
    const rent = Number(formInput.Monthly_Rent ?? 0);
    const dep = Number(formInput.Deposit_IDR ?? 0);
    const cash = prediction.audit_metrics.discretionary_cash_idr;
    const bti = (prediction.audit_metrics.bill_to_income_ratio * 100).toFixed(1);
    const text = [
      `*RINGKASAN SCREENING KOSTKU RISK INTELLIGENCE*`,
      `Lokasi: ${locationLabel}`,
      `Status Risiko: *${prediction.tier_title}* (${prediction.prob_default_pct.toFixed(1)}%)`,
      `Mode Skor: ${prediction.scoring_mode_used} (${prediction.engine})`,
      `Pendapatan: ${formatIdr(inc)} | Sewa: ${formatIdr(rent)} | Deposit: ${formatIdr(dep)}`,
      `Total Tagihan Kamar: ${formatIdr(prediction.audit_metrics.total_room_bill_idr)} (${bti}% gaji)`,
      `Sisa Kas Bebas/Bln: ${cash < 0 ? '-' : ''}${formatIdr(Math.abs(cash))}`,
      `Rekomendasi SLA: ${prediction.action_recommendation}`,
      `(Ringkasan ini bebas PII / tanpa nama lengkap penghuni)`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWa(true);
      window.setTimeout(() => setCopiedWa(false), 2500);
    } catch {
      // ignore clipboard errors in headless environments
    }
  };

  const handleDownloadHtml = () => {
    const cfRows = counterfactuals
      .map(
        (c) =>
          `<tr><td>${c.label}</td><td>${c.beforePct.toFixed(1)}% &rarr; ${c.afterPct.toFixed(1)}%</td><td>${
            c.deltaPoints < -0.1
              ? `turun ${Math.abs(c.deltaPoints).toFixed(1)} poin`
              : c.deltaPoints > 0.1
              ? `naik ${c.deltaPoints.toFixed(1)} poin`
              : 'tidak berubah'
          }</td></tr>`
      )
      .join('');
    const simRows = similarCases.topNeighbors
      .map(
        (n) =>
          `<tr><td>${n.s === 1 ? 'Nunggak' : 'Lunas'}</td><td>${formatIdr(n.inc)}</td><td>${formatIdr(
            n.rent
          )}</td><td>${(n.bti * 100).toFixed(0)}%</td><td>${n.dpd} hr</td><td>${n.distance.toFixed(2)}</td></tr>`
      )
      .join('');
    const ruleRows = treeRules.rules
      .map((r) => `<li>${r.label} — <b>${r.count}/${treeRules.totalTrees} pohon (${r.pct}%)</b></li>`)
      .join('');
    const shapRows = shapleyCheck.rows
      .map(
        (s) =>
          `<tr><td>${s.label}</td><td>${s.shapleyDeltaPct >= 0 ? '+' : ''}${s.shapleyDeltaPct.toFixed(
            2
          )}%</td><td>${s.linearContribution >= 0 ? '+' : ''}${s.linearContribution.toFixed(3)}</td></tr>`
      )
      .join('');

    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan XAI KostKu</title>
<style>body{font-family:system-ui,sans-serif;max-width:960px;margin:24px auto;padding:0 16px;color:#161615;background:#fbfbfa}
.card{background:#fff;border:1px solid #e5e5e0;border-radius:8px;padding:16px;margin-bottom:14px}
table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:6px 8px;border-bottom:1px solid #eee;text-align:left}
h1{font-size:18px;margin:0 0 6px}h2{font-size:14px;margin:0 0 8px}.muted{color:#787774;font-size:12px}</style></head><body>
<div class="card"><h1>KostKu Risk Intelligence — Laporan Audit Explainable AI (XAI)</h1>
<div class="muted">Lokasi: ${locationLabel} · Mode: ${prediction.scoring_mode_used} · ${prediction.engine}</div>
<p><b>Keluaran model:</b> ${prediction.prob_default_pct.toFixed(1)}% (${prediction.tier_title})</p>
<p class="muted">${prediction.action_recommendation}</p></div>
<div class="card"><h2>Seandainya... (Counterfactual)</h2><table><tr><th>Skenario</th><th>Perubahan</th><th>Dampak</th></tr>${cfRows}</table></div>
<div class="card"><h2>Kasus serupa (${similarCases.totalNeighbors} data latih terdekat: ${similarCases.defaultPct}% Nunggak · ${similarCases.safePct}% Lunas)</h2>
<table><tr><th>Status</th><th>Gaji</th><th>Sewa</th><th>Bill/Inc</th><th>DPD</th><th>Jarak</th></tr>${simRows}</table></div>
<div class="card"><h2>Aturan yang paling sering dilewati (${treeRules.totalTrees} pohon)</h2><ul>${ruleRows}</ul></div>
<div class="card"><h2>Periksa silang dengan nilai Shapley (${shapleyCheck.agreementCount}/${shapleyCheck.totalChecked} fitur konsisten)</h2>
<table><tr><th>Fitur</th><th>Shapley Delta</th><th>Z-Score Linear</th></tr>${shapRows}</table></div></body></html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-xai-kostku-${prediction.tier_badge}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mt-4 pt-4 border-t border-[#E5E5E0] space-y-3">
      {/* Top Academic Header Bar matching Pak Junta's Reference Style */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F7F6F3] border border-[#E5E5E0] rounded-md px-3.5 py-2.5">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-[#5C5B57]">Keluaran model</span>
          <span className="text-base font-mono font-semibold text-[#161615] tabular-nums">
            {prediction.prob_default_pct.toFixed(1)}%
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#D8D7D2] hover:border-[#161615] text-[11px] font-mono text-[#161615] cursor-pointer"
          >
            {copiedWa ? <Check className="w-3 h-3 text-[#346538]" /> : <Copy className="w-3 h-3" />}
            {copiedWa ? 'Tersalin WA!' : 'Salin Ringkasan WA'}
          </button>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#F5C542] hover:bg-[#eab629] border border-[#D9A726] text-[11px] font-semibold text-[#161615] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            Unduh HTML
          </button>
        </div>
      </div>

      {/* 2x2 Explainable AI Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Card 1: Seandainya... */}
        <div className="bg-white border border-[#E5E5E0] rounded-lg p-4 space-y-2.5">
          <div>
            <h4 className="text-xs font-semibold text-[#161615]">Seandainya...</h4>
            <p className="text-[11px] text-[#787774]">
              Risiko gagal bayar menurut model bila satu keadaan berubah. Ini perilaku model, bukan janji sebab akibat.
            </p>
          </div>
          <div className="divide-y divide-[#F2F1EC]">
            {counterfactuals.map((c) => (
              <div key={c.label} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="text-[#161615] font-medium leading-snug">{c.label}</div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right font-mono">
                    <div className="text-[11px] font-semibold text-[#161615] tabular-nums">
                      {c.beforePct.toFixed(0)}% → {c.afterPct.toFixed(0)}%
                    </div>
                    <div
                      className={`text-[10px] ${
                        c.deltaPoints < -0.5
                          ? 'text-[#346538] font-semibold'
                          : c.deltaPoints > 0.5
                          ? 'text-[#B44332]'
                          : 'text-[#787774]'
                      }`}
                    >
                      {c.deltaPoints < -0.5
                        ? `turun ${Math.abs(c.deltaPoints).toFixed(1)} poin`
                        : c.deltaPoints > 0.5
                        ? `naik ${c.deltaPoints.toFixed(1)} poin`
                        : 'tidak berubah'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onApplyPatch(c.applyPatch)}
                    className="px-2 py-0.5 rounded bg-[#F7F6F3] hover:bg-[#161615] hover:text-white border border-[#E5E5E0] text-[10px] font-mono text-[#161615] cursor-pointer"
                  >
                    Terapkan
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Kasus serupa */}
        <div className="bg-white border border-[#E5E5E0] rounded-lg p-4 space-y-2.5">
          <div>
            <h4 className="text-xs font-semibold text-[#161615]">Kasus serupa</h4>
            <p className="text-[11px] text-[#787774]">
              {similarCases.totalNeighbors} penghuni data latih yang paling mirip profilnya.
            </p>
          </div>
          {similarCases.totalNeighbors > 0 ? (
            <>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#5C5B57]">
                    Nasib mereka ({similarCases.totalNeighbors} orang):
                  </span>
                  <span className="font-mono text-[10px]">
                    <span className="text-[#B44332] font-semibold">● Nunggak {similarCases.defaultPct}%</span>{' '}
                    · <span className="text-[#346538] font-semibold">● Lunas {similarCases.safePct}%</span>
                  </span>
                </div>
                <div className="h-3.5 w-full rounded overflow-hidden flex bg-[#F2F1EC]">
                  {similarCases.defaultPct > 0 && (
                    <div
                      className="h-full bg-[#D94862] text-[9px] font-mono text-white flex items-center justify-center"
                      style={{ width: `${similarCases.defaultPct}%` }}
                    >
                      {similarCases.defaultPct >= 15 ? `${Math.round(similarCases.defaultPct)}%` : ''}
                    </div>
                  )}
                  {similarCases.safePct > 0 && (
                    <div
                      className="h-full bg-[#346538] text-[9px] font-mono text-white flex items-center justify-center"
                      style={{ width: `${similarCases.safePct}%` }}
                    >
                      {similarCases.safePct >= 15 ? `${Math.round(similarCases.safePct)}%` : ''}
                    </div>
                  )}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[10.5px] font-mono">
                  <thead>
                    <tr className="text-[#787774] border-b border-[#E5E5E0]">
                      <th className="py-1 text-left font-normal">Status</th>
                      <th className="py-1 text-right font-normal">Gaji</th>
                      <th className="py-1 text-right font-normal">Sewa</th>
                      <th className="py-1 text-right font-normal">Bill/Inc</th>
                      <th className="py-1 text-right font-normal">DPD</th>
                      <th className="py-1 text-right font-normal">Jarak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F1EC]">
                    {similarCases.topNeighbors.map((n, idx) => (
                      <tr key={idx}>
                        <td className={`py-1 font-semibold ${n.s === 1 ? 'text-[#B44332]' : 'text-[#346538]'}`}>
                          {n.s === 1 ? 'Nunggak' : 'Lunas'}
                        </td>
                        <td className="py-1 text-right tabular-nums">{(n.inc / 1_000_000).toFixed(1)}jt</td>
                        <td className="py-1 text-right tabular-nums">{(n.rent / 1_000_000).toFixed(1)}jt</td>
                        <td className="py-1 text-right tabular-nums">{(n.bti * 100).toFixed(0)}%</td>
                        <td className="py-1 text-right tabular-nums">{n.dpd}h</td>
                        <td className="py-1 text-right tabular-nums text-[#787774]">{n.distance.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="text-[11px] font-mono text-[#787774]">Kohort referensi sedang dimuat.</div>
          )}
        </div>

        {/* Card 3: Aturan yang paling sering dilewati */}
        <div className="bg-white border border-[#E5E5E0] rounded-lg p-4 space-y-2.5">
          <div>
            <h4 className="text-xs font-semibold text-[#161615]">Aturan yang paling sering dilewati</h4>
            <p className="text-[11px] text-[#787774]">
              Dari {treeRules.totalTrees} pohon keputusan terdistilasi pada jalur prediksi input ini.
            </p>
          </div>
          {treeRules.rules.length > 0 ? (
            <div className="space-y-2">
              {treeRules.rules.map((r) => (
                <div key={r.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#161615] font-mono truncate">{r.label}</span>
                    <span className="font-mono text-[#5C5B57] shrink-0 tabular-nums">
                      {r.count}/{treeRules.totalTrees} ({r.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded bg-[#F2F1EC] overflow-hidden">
                    <div
                      className="h-full bg-[#161615] rounded"
                      style={{ width: `${Math.min(100, r.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-[11px] font-mono text-[#787774]">
              Penelusuran aturan pohon tersedia pada mode Edge Tiny-GBDT.
            </div>
          )}
        </div>

        {/* Card 4: Periksa silang dengan nilai Shapley */}
        <div className="bg-white border border-[#E5E5E0] rounded-lg p-4 space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold text-[#161615]">Periksa silang dengan nilai Shapley</h4>
              <p className="text-[11px] text-[#787774]">
                Metode kedua menghitung sumbangan tiap fitur secara marginal. Bila urutannya sejalan, penjelasan lebih layak dipercaya.
              </p>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono border shrink-0 ${
                shapleyCheck.isConsistent
                  ? 'bg-[#EEF5EE] text-[#346538] border-[#CFE3D0]'
                  : 'bg-[#FBF3DB] text-[#956400] border-[#EDD99E]'
              }`}
            >
              {shapleyCheck.isConsistent ? 'Sejalan' : 'Moderasi'} ({shapleyCheck.agreementCount}/{shapleyCheck.totalChecked})
            </span>
          </div>
          <div className="space-y-1.5">
            {shapleyCheck.rows.map((r) => {
              const widthPct = Math.min(100, Math.abs(r.shapleyDeltaPct) * 2.2);
              return (
                <div key={r.key} className="space-y-0.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#161615]">{r.label}</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        r.direction === 'risk_up'
                          ? 'text-[#B44332]'
                          : r.direction === 'risk_down'
                          ? 'text-[#346538]'
                          : 'text-[#787774]'
                      }`}
                    >
                      {r.shapleyDeltaPct >= 0 ? '+' : ''}
                      {r.shapleyDeltaPct.toFixed(1)}% · z×w {r.linearContribution >= 0 ? '+' : ''}
                      {r.linearContribution.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded bg-[#F2F1EC] overflow-hidden">
                    <div
                      className={`h-full rounded ${
                        r.direction === 'risk_up'
                          ? 'bg-[#B44332]'
                          : r.direction === 'risk_down'
                          ? 'bg-[#346538]'
                          : 'bg-[#A09E98]'
                      }`}
                      style={{ width: `${Math.max(4, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
