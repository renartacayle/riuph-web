import React from 'react';
import { ChevronLeft, ChevronRight, Presentation, X } from 'lucide-react';

interface UasPresenterBarProps {
  open: boolean;
  activeStep: number;
  onSelectStep: (stepIndex: number) => void;
  onClose: () => void;
}

const PRESENTER_STEPS = [
  {
    time: '00:00 – 00:50',
    title: '1. Masalah, Tujuan & 42 Fitur',
    points:
      'Deteksi dini risiko gagal bayar H-10 & pre-screening tanpa zero-history trap (Cold-Start). Menggabungkan data kontrak/dunning, SmartLock/kWh, Bapanas, FX/IHSG, & UMK 17 kota.',
    citations: 'Berg et al. (2020, Review of Financial Studies) · Digital Footprints',
  },
  {
    time: '00:50 – 01:45',
    title: '2. Data Understanding & K-Means',
    points:
      '1.000.000 baris dijangkarkan ke 30.000 UCI Credit + 2.251 Ledger KostKu. Toggle K-Means Tanpa Label vs Berlabel (C0 7,65% -> C3 79,26% nunggak).',
    citations: 'Yeh & Lien (2009) · MacQueen (1967) K-Means',
  },
  {
    time: '01:45 – 02:55',
    title: '3. Hierarchy ML, ECE & Cost-Benefit',
    points:
      '3-Level OOF (Env 20% + Fin 80% -> Meta-RF + Platt): Precision 93,64%, AUC 0,9489, ECE 0,0249. Unggul presisi atas LightGBM (87,69%) & HistGradientBoosting (87,73%).',
    citations: 'Wolpert (1992) · Lessmann (2015) · Grinsztajn (2022) · Guo (2017) · Elkan (2001)',
  },
  {
    time: '02:55 – 04:10',
    title: '4. Live Demo: Defisit, Multi-Domain & XAI',
    points:
      'Demo 2jt/1,1jt (Merah ~80,7% meski DPD=0), lalu tunjukkan Suite XAI 4-Panel (Seandainya, 25 Kasus Serupa, Aturan Pohon, Shapley), Macro Shock, Kurva ICE/PDP, & Mode Iuran/Cicilan DSR.',
    citations: 'Bussmann et al. (2021) · Lundberg & Lee (2017) SHAP · Wachter et al. (2018)',
  },
  {
    time: '04:10 – 05:00',
    title: '5. Asisten AI v3, Sitasi & Penutup',
    points:
      'Uji Counterfactual Solver ("Berapa cicilan maksimal biar gaji 5jt aman?") + "Terapkan ke Form", tunjukkan Footer Sitasi Internasional, & 59/59 test PASS.',
    citations: 'Live: riuph.me/datamining · api-ml.riuph.me (p50 371ms / p95 604ms)',
  },
];

export const UasPresenterBar: React.FC<UasPresenterBarProps> = ({
  open,
  activeStep,
  onSelectStep,
  onClose,
}) => {
  if (!open) return null;
  const idx = Math.max(0, Math.min(PRESENTER_STEPS.length - 1, activeStep));
  const cur = PRESENTER_STEPS[idx];

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[95vw] max-w-4xl bg-[#161615] text-white border border-[#2F3437] rounded-xl shadow-2xl p-3.5 sm:p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Presentation className="w-4 h-4 text-[#F5C542]" />
          <span className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#F5C542] font-semibold">
            Mode Sidang UAS · {cur.time}
          </span>
          <span className="text-xs font-semibold text-white">{cur.title}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 mr-1">
            {PRESENTER_STEPS.map((s, sIdx) => (
              <button
                key={s.title}
                type="button"
                onClick={() => onSelectStep(sIdx)}
                className={`w-6 h-6 rounded text-[11px] font-mono cursor-pointer ${
                  sIdx === idx
                    ? 'bg-[#F5C542] text-[#161615] font-bold'
                    : 'bg-[#262624] text-[#D4D3CE] hover:bg-[#3A3A37]'
                }`}
              >
                {sIdx + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => onSelectStep(idx - 1)}
            className="p-1.5 rounded bg-[#262624] hover:bg-[#3A3A37] disabled:opacity-40 cursor-pointer"
            aria-label="Langkah sebelumnya"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={idx === PRESENTER_STEPS.length - 1}
            onClick={() => onSelectStep(idx + 1)}
            className="p-1.5 rounded bg-[#262624] hover:bg-[#3A3A37] disabled:opacity-40 cursor-pointer"
            aria-label="Langkah berikutnya"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded bg-[#262624] hover:bg-[#9F2F2D] cursor-pointer"
            aria-label="Tutup Mode Sidang"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div className="text-xs text-[#E5E5E0] leading-relaxed">{cur.points}</div>
      <div className="text-[10px] font-mono text-[#A8A7A1]">Sitasi Kunci: {cur.citations}</div>
    </div>
  );
};
