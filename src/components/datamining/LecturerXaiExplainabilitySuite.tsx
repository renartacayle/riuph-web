import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  computeCounterfactualWhatIfs,
  computeShapleyCrossCheck,
  findSimilarReferenceCases,
  formatIdr,
  predictEdgeCalibrated,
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
  obligationDomain?: 'kost' | 'iuran' | 'utang';
  onApplyPatch: (patch: Partial<PredictionInput>) => void;
}

export const LecturerXaiExplainabilitySuite: React.FC<LecturerXaiExplainabilitySuiteProps> = ({
  formInput,
  prediction,
  artifacts,
  fallbackUmkIdr,
  locationLabel,
  obligationDomain = 'kost',
  onApplyPatch,
}) => {
  const [copiedWa, setCopiedWa] = useState(false);

  const billLabel =
    obligationDomain === 'iuran' ? 'Iuran' : obligationDomain === 'utang' ? 'Cicilan' : 'Sewa';
  const collateralLabel =
    obligationDomain === 'iuran' ? 'Buffer' : obligationDomain === 'utang' ? 'Agunan' : 'Deposit';
  const subjectLabel =
    obligationDomain === 'iuran' ? 'peserta' : obligationDomain === 'utang' ? 'debitur' : 'penghuni';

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

  const macroShockScenarios = useMemo(() => {
    const baseEdge = predictEdgeCalibrated(formInput, artifacts, fallbackUmkIdr);
    const baseProb = baseEdge.prob_default_pct;
    const baseLiving = Number(formInput.Basic_Living_Cost ?? 1_450_000);
    const baseRice = Number(formInput.Rice_Price_IDR ?? 14_500);
    const baseEgg = Number(formInput.Egg_Price_IDR ?? 28_500);
    const baseIhsg = Number(formInput.IHSG_Composite ?? artifacts.macro_snapshot.IHSG_Composite ?? 7200);
    const baseTemp = Number(formInput.Local_Temp_C ?? artifacts.weather_snapshot?.temperature_c ?? 29);

    const specs: Array<{ id: string; title: string; subtitle: string; patch: Partial<PredictionInput> }> = [
      {
        id: 'normal',
        title: 'Normal (Live Telemetri)',
        subtitle: 'Kondisi makro, pangan Bapanas, & cuaca saat ini',
        patch: {},
      },
      {
        id: 'inflation',
        title: 'Inflasi Pangan +15% & USD/IDR Rp 18.000',
        subtitle: 'Simulasi kenaikan KHL beras/telur +15%, CPI 5,5%, kurs melemah',
        patch: {
          Rice_Price_IDR: Math.round(baseRice * 1.15),
          Egg_Price_IDR: Math.round(baseEgg * 1.15),
          Basic_Living_Cost: Math.round(baseLiving * 1.15),
          USD_IDR_Rate: 18_000,
          Inflation_CPI_Pct: 5.5,
        },
      },
      {
        id: 'crisis',
        title: 'Krisis Makro + Gelombang Panas (+3°C & IHSG -15%)',
        subtitle: 'Tekanan IHSG -15%, kurs Rp 18.800, KHL +25%, suhu +3°C & RH 88%',
        patch: {
          Rice_Price_IDR: Math.round(baseRice * 1.25),
          Egg_Price_IDR: Math.round(baseEgg * 1.25),
          Basic_Living_Cost: Math.round(baseLiving * 1.25),
          USD_IDR_Rate: 18_800,
          Inflation_CPI_Pct: 6.8,
          IHSG_Composite: Math.round(baseIhsg * 0.85),
          Local_Temp_C: Number((baseTemp + 3).toFixed(1)),
          Local_Humidity_Pct: 88,
        },
      },
    ];

    return specs.map((s) => {
      const res = s.id === 'normal' ? baseEdge : predictEdgeCalibrated({ ...formInput, ...s.patch }, artifacts, fallbackUmkIdr);
      const afterPct = res.prob_default_pct;
      const deltaPoints = Number((afterPct - baseProb).toFixed(1));
      return {
        ...s,
        beforePct: baseProb,
        afterPct,
        deltaPoints,
        tierBadge: res.tier_badge,
      };
    });
  }, [artifacts, fallbackUmkIdr, formInput]);

  const sensitivityCurve = useMemo(() => {
    const inc = Math.max(500_000, Number(formInput.Income_Est ?? fallbackUmkIdr));
    const ratios = [0.1, 0.2, 0.3, 0.35, 0.45, 0.55, 0.65, 0.8];
    const points = ratios.map((r) => {
      const amount = Math.round(inc * r);
      const res = predictEdgeCalibrated(
        { ...formInput, Monthly_Rent: amount },
        artifacts,
        fallbackUmkIdr
      );
      return {
        ratio: r,
        ratioPct: Math.round(r * 100),
        amount,
        probPct: res.prob_default_pct,
        tierBadge: res.tier_badge,
      };
    });
    const curRent = Number(formInput.Monthly_Rent ?? 0);
    const curRatio = Math.max(0.05, Math.min(0.85, curRent / inc));
    const warnPct = Number(((artifacts.primary_model.warning_threshold ?? 0.38) * 100).toFixed(1));
    const critPct = Number(((artifacts.primary_model.calibrated_threshold ?? 0.8) * 100).toFixed(1));
    const maxSafePoint = [...points].reverse().find((p) => p.probPct < warnPct) ?? null;
    return { inc, points, curRent, curRatio, warnPct, critPct, maxSafePoint };
  }, [artifacts, fallbackUmkIdr, formInput]);

  const handleCopyWhatsApp = async () => {
    const inc = Number(formInput.Income_Est ?? fallbackUmkIdr);
    const rent = Number(formInput.Monthly_Rent ?? 0);
    const dep = Number(formInput.Deposit_IDR ?? 0);
    const cash = prediction.audit_metrics.discretionary_cash_idr;
    const bti = (prediction.audit_metrics.bill_to_income_ratio * 100).toFixed(1);
    const dsr = ((rent / Math.max(1, inc)) * 100).toFixed(1);
    const text = [
      `*RINGKASAN SCREENING KOSTKU RISK INTELLIGENCE (${billLabel.toUpperCase()})*`,
      `Lokasi: ${locationLabel}`,
      `Status Risiko: *${prediction.tier_title}* (${prediction.prob_default_pct.toFixed(1)}%)`,
      `Mode Skor: ${prediction.scoring_mode_used} (${prediction.engine})`,
      `Pendapatan: ${formatIdr(inc)} | ${billLabel}: ${formatIdr(rent)} | ${collateralLabel}: ${formatIdr(dep)}`,
      ...(obligationDomain === 'utang' ? [`Debt Service Ratio (DSR): ${dsr}% (Ideal OJK ≤ 35%)`] : []),
      `Total Beban Bulanan: ${formatIdr(prediction.audit_metrics.total_room_bill_idr)} (${bti}% gaji)`,
      `Sisa Kas Bebas/Bln: ${cash < 0 ? '-' : ''}${formatIdr(Math.abs(cash))}`,
      `Rekomendasi SLA: ${prediction.action_recommendation}`,
      `(Ringkasan ini bebas PII / tanpa nama lengkap ${subjectLabel})`,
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

    const macroRows = macroShockScenarios
      .map(
        (m) =>
          `<tr><td>${m.title}</td><td>${m.beforePct.toFixed(1)}% &rarr; ${m.afterPct.toFixed(1)}%</td><td>${
            m.deltaPoints > 0.1 ? `+${m.deltaPoints.toFixed(1)} poin` : m.deltaPoints < -0.1 ? `${m.deltaPoints.toFixed(1)} poin` : 'baseline'
          }</td></tr>`
      )
      .join('');
    const iceRows = sensitivityCurve.points
      .map(
        (p) =>
          `<tr><td>${p.ratioPct}% gaji (${formatIdr(p.amount)})</td><td>${p.probPct.toFixed(1)}%</td><td>${p.tierBadge.toUpperCase()}</td></tr>`
      )
      .join('');
    const dsrNote =
      obligationDomain === 'utang'
        ? `<p><b>Debt Service Ratio (DSR):</b> ${(
            ((Number(formInput.Monthly_Rent ?? 0)) / Math.max(1, Number(formInput.Income_Est ?? fallbackUmkIdr))) *
            100
          ).toFixed(1)}% (Ideal OJK &le; 35%)</p>`
        : '';

    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan XAI KostKu (${billLabel})</title>
<style>body{font-family:system-ui,sans-serif;max-width:960px;margin:24px auto;padding:0 16px;color:#161615;background:#fbfbfa}
.card{background:#fff;border:1px solid #e5e5e0;border-radius:8px;padding:16px;margin-bottom:14px}
table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:6px 8px;border-bottom:1px solid #eee;text-align:left}
h1{font-size:18px;margin:0 0 6px}h2{font-size:14px;margin:0 0 8px}.muted{color:#787774;font-size:12px}</style></head><body>
<div class="card"><h1>KostKu Risk Intelligence — Laporan Audit Explainable AI (${billLabel})</h1>
<div class="muted">Lokasi: ${locationLabel} · Domain: ${billLabel} · Mode: ${prediction.scoring_mode_used} · ${prediction.engine}</div>
<p><b>Keluaran model:</b> ${prediction.prob_default_pct.toFixed(1)}% (${prediction.tier_title})</p>${dsrNote}
<p class="muted">${prediction.action_recommendation}</p></div>
<div class="card"><h2>Seandainya... (Counterfactual)</h2><table><tr><th>Skenario</th><th>Perubahan</th><th>Dampak</th></tr>${cfRows}</table></div>
<div class="card"><h2>Kasus serupa (${similarCases.totalNeighbors} data latih terdekat: ${similarCases.defaultPct}% Nunggak · ${similarCases.safePct}% Lunas)</h2>
<table><tr><th>Status</th><th>Gaji</th><th>${billLabel}</th><th>Bill/Inc</th><th>DPD</th><th>Jarak</th></tr>${simRows}</table></div>
<div class="card"><h2>Aturan yang paling sering dilewati (${treeRules.totalTrees} pohon)</h2><ul>${ruleRows}</ul></div>
<div class="card"><h2>Periksa silang dengan nilai Shapley (${shapleyCheck.agreementCount}/${shapleyCheck.totalChecked} fitur konsisten)</h2>
<table><tr><th>Fitur</th><th>Shapley Delta</th><th>Z-Score Linear</th></tr>${shapRows}</table></div>
<div class="card"><h2>Macro Shock Stress-Test (Pakar Lingkungan &amp; Makro 20%)</h2>
<table><tr><th>Skenario Kejutan</th><th>Probabilitas</th><th>Delta</th></tr>${macroRows}</table></div>
<div class="card"><h2>Kurva Sensitivitas Risiko (ICE / PDP vs Nominal ${billLabel})</h2>
<table><tr><th>Rasio ${billLabel} / Gaji</th><th>Probabilitas Risiko</th><th>Zona</th></tr>${iceRows}</table></div></body></html>`;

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
              {similarCases.totalNeighbors} {subjectLabel} data latih yang paling mirip profilnya.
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
                      <th className="py-1 text-right font-normal">{billLabel}</th>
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

      {/* Macro Shock Stress-Test Card */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-semibold text-[#161615]">
              Macro Shock Stress-Test (Sensitivitas Pakar Makro &amp; Lingkungan 20%)
            </h4>
            <p className="text-[11px] text-[#787774]">
              Uji ketahanan profil {subjectLabel} terhadap guncangan inflasi pangan Bapanas, kurs USD/IDR, IHSG, dan suhu ekstrem.
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#F7F6F3] text-[#5C5B57] border border-[#E5E5E0]">
            3 Skenario Live Edge
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {macroShockScenarios.map((m) => (
            <div
              key={m.id}
              className="rounded-md bg-[#FBFBFA] border border-[#E5E5E0] p-3 flex flex-col justify-between gap-1.5"
            >
              <div>
                <div className="text-[11px] font-semibold text-[#161615]">{m.title}</div>
                <div className="text-[10px] text-[#787774] leading-snug mt-0.5">{m.subtitle}</div>
              </div>
              <div className="flex items-baseline justify-between pt-1.5 border-t border-[#EAEAEA] font-mono">
                <span className="text-xs font-semibold text-[#161615] tabular-nums">
                  {m.id === 'normal'
                    ? `${m.afterPct.toFixed(1)}%`
                    : `${m.beforePct.toFixed(1)}% → ${m.afterPct.toFixed(1)}%`}
                </span>
                <span
                  className={`text-[10px] font-semibold ${
                    m.deltaPoints > 0.5
                      ? 'text-[#B44332]'
                      : m.deltaPoints < -0.5
                      ? 'text-[#346538]'
                      : 'text-[#787774]'
                  }`}
                >
                  {m.id === 'normal'
                    ? 'Baseline'
                    : m.deltaPoints > 0
                    ? `+${m.deltaPoints.toFixed(1)} poin`
                    : `${m.deltaPoints.toFixed(1)} poin`}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live ICE / PDP Sensitivity Curve */}
      <div className="bg-white border border-[#E5E5E0] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h4 className="text-xs font-semibold text-[#161615]">
              Kurva Sensitivitas Risiko (ICE / PDP) vs Nominal {billLabel}
            </h4>
            <p className="text-[11px] text-[#787774]">
              Sapuan 8 titik beban {billLabel.toLowerCase()} (10%–80% dari pendapatan {formatIdr(sensitivityCurve.inc)}) dengan seluruh fitur lain tetap konstan.
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#EEF5EE] text-[#346538] border border-[#CFE3D0] shrink-0">
            {sensitivityCurve.maxSafePoint
              ? `Batas Hijau ≤ ${sensitivityCurve.maxSafePoint.ratioPct}% (${formatIdr(sensitivityCurve.maxSafePoint.amount)})`
              : 'Perlu Turunkan Beban / Tambah Buffer'}
          </span>
        </div>

        <div className="rounded-md bg-[#FBFBFA] border border-[#E5E5E0] p-2.5">
          {(() => {
            const W = 540;
            const H = 175;
            const PAD_L = 38;
            const PAD_R = 16;
            const PAD_T = 14;
            const PAD_B = 26;
            const innerW = W - PAD_L - PAD_R;
            const innerH = H - PAD_T - PAD_B;
            const toX = (ratio: number) => PAD_L + ((ratio - 0.1) / 0.7) * innerW;
            const toY = (pct: number) => PAD_T + (1 - Math.max(0, Math.min(100, pct)) / 100) * innerH;
            const polyPts = sensitivityCurve.points
              .map((p) => `${toX(p.ratio).toFixed(1)},${toY(p.probPct).toFixed(1)}`)
              .join(' ');
            const curX = toX(Math.max(0.1, Math.min(0.8, sensitivityCurve.curRatio)));
            const curY = toY(prediction.prob_default_pct);
            const warnY = toY(sensitivityCurve.warnPct);
            const critY = toY(sensitivityCurve.critPct);

            return (
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44">
                <line x1={PAD_L} y1={PAD_T + innerH} x2={W - PAD_R} y2={PAD_T + innerH} stroke="#D8D7D2" strokeWidth="1" />
                <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={PAD_T + innerH} stroke="#D8D7D2" strokeWidth="1" />
                <line x1={PAD_L} y1={warnY} x2={W - PAD_R} y2={warnY} stroke="#346538" strokeDasharray="4 4" strokeWidth="1" />
                <text x={W - PAD_R - 2} y={warnY - 3} textAnchor="end" fontSize="8.5" fill="#346538">
                  Batas Hijau ({sensitivityCurve.warnPct}%)
                </text>
                <line x1={PAD_L} y1={critY} x2={W - PAD_R} y2={critY} stroke="#B44332" strokeDasharray="4 4" strokeWidth="1" />
                <text x={W - PAD_R - 2} y={critY - 3} textAnchor="end" fontSize="8.5" fill="#B44332">
                  Kritis ({sensitivityCurve.critPct}%)
                </text>
                <polyline fill="none" stroke="#161615" strokeWidth="2.2" points={polyPts} />
                {sensitivityCurve.points.map((p) => (
                  <circle
                    key={p.ratioPct}
                    cx={toX(p.ratio)}
                    cy={toY(p.probPct)}
                    r="3.2"
                    fill="#161615"
                  >
                    <title>{`${p.ratioPct}% gaji (${formatIdr(p.amount)}): ${p.probPct.toFixed(1)}%`}</title>
                  </circle>
                ))}
                <circle cx={curX} cy={curY} r="5.5" fill="#F5C542" stroke="#161615" strokeWidth="1.5">
                  <title>{`Posisi Saat Ini: ${formatIdr(sensitivityCurve.curRent)} -> ${prediction.prob_default_pct.toFixed(1)}%`}</title>
                </circle>
                {[10, 20, 35, 50, 65, 80].map((pct) => (
                  <text
                    key={pct}
                    x={toX(pct / 100)}
                    y={H - 6}
                    textAnchor="middle"
                    fontSize="8.5"
                    fill="#5C5B57"
                  >
                    {pct}%
                  </text>
                ))}
                <text x="12" y={PAD_T + innerH / 2} transform={`rotate(-90 12,${PAD_T + innerH / 2})`} textAnchor="middle" fontSize="8.5" fill="#5C5B57">
                  Risiko (%)
                </text>
              </svg>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
