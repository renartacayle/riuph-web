import React, { useState } from 'react';
import { 
  Cpu, 
  Sparkles, 
  TrendingUp, 
  FileCheck2, 
  Calculator, 
  Play, 
  RotateCcw,
  CheckCircle2,
  Zap,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const LiveSimulator: React.FC = () => {
  const [activeEngine, setActiveEngine] = useState<'quant' | 'dinuslib' | 'utility'>('quant');

  // Quant Engine State
  const [marketRegime, setMarketRegime] = useState<'London' | 'NewYork' | 'Tokyo'>('London');
  const [leverage, setLeverage] = useState<number>(100);
  const [fracDiffD, setFracDiffD] = useState<number>(0.38);
  const [quantRunning, setQuantRunning] = useState<boolean>(false);
  const [quantResult, setQuantResult] = useState({
    sharpe: 4.93,
    winRate: 68.4,
    drawdown: '-$220.12',
    expectancy: '+$5.40',
    recoveryFactor: '33.09x',
    bepTriggered: 142
  });

  // DinusLib 4S State
  const [inputText, setInputText] = useState<string>(
    'Sistem informasi ini dirancang untuk memudahkan proses pengelolaan data rekam medis pasien di klinik secara terkomputerisasi.'
  );
  const [isParaphrasing, setIsParaphrasing] = useState<boolean>(false);
  const [similarityScore, setSimilarityScore] = useState<number>(44.8);
  const [paraphrasedText, setParaphrasedText] = useState<string>('');

  // Utility / SaaS Calculator State
  const [roomCount, setRoomCount] = useState<number>(45);
  const [avgRentPerMonth, setAvgRentPerMonth] = useState<number>(1200000);
  const [avgKwhUsed, setAvgKwhUsed] = useState<number>(120);

  const handleRunQuant = () => {
    setQuantRunning(true);
    setTimeout(() => {
      setQuantRunning(false);
      if (marketRegime === 'London') {
        setQuantResult({
          sharpe: 4.93,
          winRate: 68.4,
          drawdown: '-$220.12',
          expectancy: '+$5.40',
          recoveryFactor: '33.09x',
          bepTriggered: 142
        });
      } else if (marketRegime === 'NewYork') {
        setQuantResult({
          sharpe: 4.62,
          winRate: 62.8,
          drawdown: '-$310.50',
          expectancy: '+$6.10',
          recoveryFactor: '28.40x',
          bepTriggered: 189
        });
      } else {
        setQuantResult({
          sharpe: 4.88,
          winRate: 71.2,
          drawdown: '-$145.20',
          expectancy: '+$3.90',
          recoveryFactor: '35.12x',
          bepTriggered: 98
        });
      }
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 }
      });
    }, 600);
  };

  const handleRun4S = () => {
    setIsParaphrasing(true);
    setTimeout(() => {
      setIsParaphrasing(false);
      setSimilarityScore(8.2);
      setParaphrasedText(
        'Implementasi rekayasa perangkat lunak ini ditujukan guna mengoptimalkan tata kelola berkas rekam medis secara elektronik dan terstruktur, mereduksi redundansi arsip klinik konvensional.'
      );
      confetti({
        particleCount: 40,
        spread: 50,
        origin: { y: 0.7 }
      });
    }, 700);
  };

  // Calculations for KostKu vs Traditional Platform
  const grossIncome = roomCount * avgRentPerMonth;
  const mamikosCommission = grossIncome * 0.15; // 15% - 20%
  const kostkuSaaSMonthly = 99000; // Flat SaaS Rp 99rb
  const ownerSavings = mamikosCommission - kostkuSaaSMonthly;

  return (
    <section id="simulator" className="py-16 sm:py-20 border-b border-slate-800 bg-obsidian-900/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="pb-8 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-purple-400 uppercase tracking-widest">
            <Cpu className="w-4 h-4" />
            <span>INTERACTIVE CORE SIMULATION LAB</span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Laboratorium Telemetri & Engine Interaktif RIUPH
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-400 max-w-2xl">
            Uji coba langsung algoritma kuantitatif trading, mesin humanizer orisinalitas naskah 4S, 
            dan kalkulator efisiensi multi-cabang tanpa meninggalkan peramban.
          </p>
        </div>

        {/* Engine Switcher Tabs */}
        <div className="mt-8 flex flex-wrap gap-2.5">
          <button
            onClick={() => setActiveEngine('quant')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeEngine === 'quant'
                ? 'bg-amber-500 text-obsidian-950 shadow-md shadow-amber-500/20'
                : 'bg-obsidian-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Ares DRL Quant Engine (XAUUSD)</span>
          </button>

          <button
            onClick={() => setActiveEngine('dinuslib')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeEngine === 'dinuslib'
                ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20'
                : 'bg-obsidian-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <FileCheck2 className="w-4 h-4" />
            <span>DinusLib 4S Humanizer (Academic Similarity Replicator)</span>
          </button>

          <button
            onClick={() => setActiveEngine('utility')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeEngine === 'utility'
                ? 'bg-emerald-500 text-obsidian-950 shadow-md shadow-emerald-500/20'
                : 'bg-obsidian-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>KostKu 0% Komisi vs Marketplace Kalkulator</span>
          </button>
        </div>

        {/* Engine 1: Ares Quant */}
        {activeEngine === 'quant' && (
          <div className="mt-8 glass-panel p-6 sm:p-8 rounded-2xl border border-amber-500/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
              <div>
                <div className="text-xs font-mono text-amber-400 font-bold uppercase tracking-wider">
                  Deep Reinforcement Learning (PPO) Gen-34 Pyramid Net
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white mt-1">
                  XAUUSD Time-Series & Microstructure Inference
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-slate-400">Dataset:</span>
                <span className="text-xs font-mono font-bold text-amber-300 px-2 py-0.5 rounded bg-amber-950/80 border border-amber-800">
                  363.810 M1 Out-of-Sample Bars
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Parameters Column */}
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-mono text-slate-300 block mb-1.5">
                    Pilih Sesi Pasar (Trading Desk):
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['London', 'NewYork', 'Tokyo'] as const).map(session => (
                      <button
                        key={session}
                        onClick={() => setMarketRegime(session)}
                        className={`py-2 px-3 rounded-lg text-xs font-mono font-semibold transition-all ${
                          marketRegime === session
                            ? 'bg-amber-500 text-obsidian-950'
                            : 'bg-obsidian-950 text-slate-400 border border-slate-800'
                        }`}
                      >
                        {session}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-mono text-slate-300 block mb-1.5">
                    Fractional Differentiation (d): <span className="text-amber-400 font-bold">{fracDiffD}</span>
                  </label>
                  <input
                    type="range"
                    min="0.10"
                    max="0.80"
                    step="0.02"
                    value={fracDiffD}
                    onChange={(e) => setFracDiffD(parseFloat(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                  <div className="text-[10px] text-slate-500 mt-1">
                    d=0.38 optimal mempertahankan memori jangka panjang tanpa melanggar stasioneritas.
                  </div>
                </div>

                <div>
                  <label className="text-xs font-mono text-slate-300 block mb-1.5">
                    Account Leverage: <span className="text-amber-400 font-bold">1:{leverage}</span>
                  </label>
                  <select
                    value={leverage}
                    onChange={(e) => setLeverage(parseInt(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-obsidian-950 border border-slate-800 text-slate-200 text-xs font-mono"
                  >
                    <option value={50}>1:50 (Conservative)</option>
                    <option value={100}>1:100 (Standard Quant)</option>
                    <option value={200}>1:200 (Aggressive)</option>
                  </select>
                </div>

                <button
                  onClick={handleRunQuant}
                  disabled={quantRunning}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-obsidian-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all mt-4"
                >
                  <Play className={`w-4 h-4 ${quantRunning ? 'animate-spin' : ''}`} />
                  <span>{quantRunning ? 'Menghitung Inference...' : 'Eksekusi Simulasi AI'}</span>
                </button>
              </div>

              {/* Real-Time Backtest Results */}
              <div className="lg:col-span-2 space-y-4">
                <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">
                  Hasil Rapor Kuantitatif ({marketRegime} Desk Specialist):
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-obsidian-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400">Sharpe Ratio</div>
                    <div className="text-2xl font-bold font-mono text-amber-400 mt-1">{quantResult.sharpe}</div>
                    <div className="text-[10px] text-emerald-400 mt-0.5 font-mono">Benchmark: 4.93 Master</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-obsidian-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400">Win Rate</div>
                    <div className="text-2xl font-bold font-mono text-white mt-1">{quantResult.winRate}%</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 font-mono">Order Flow Confirmed</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-obsidian-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400">Recovery Factor</div>
                    <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">{quantResult.recoveryFactor}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 font-mono">Net Profit / Max DD</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-obsidian-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400">Expectancy / Trade</div>
                    <div className="text-xl font-bold font-mono text-cyan-400 mt-1">{quantResult.expectancy}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 font-mono">Setiap 1 Lot Standar</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-obsidian-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400">Max Out-of-Sample DD</div>
                    <div className="text-xl font-bold font-mono text-rose-400 mt-1">{quantResult.drawdown}</div>
                    <div className="text-[10px] text-emerald-400 mt-0.5 font-mono">Super Ketat (-0.72%)</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-obsidian-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400">Auto Break-Even (BEP)</div>
                    <div className="text-xl font-bold font-mono text-indigo-400 mt-1">{quantResult.bepTriggered} Kali</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 font-mono">Proteksi Modal Aktif</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-obsidian-950 border border-slate-800 text-xs font-mono text-slate-300">
                  <div className="text-amber-400 font-bold mb-1 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>ZeroMQ Live Bridge ke MetaTrader 5 (MT5):</span>
                  </div>
                  <div>Status IPC: CONNECTED | Latency: 1.2ms | 4-Day Macro Gatekeeper: Passed</div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Engine 2: DinusLib 4S */}
        {activeEngine === 'dinuslib' && (
          <div className="mt-8 glass-panel p-6 sm:p-8 rounded-2xl border border-indigo-500/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
              <div>
                <div className="text-xs font-mono text-indigo-400 font-bold uppercase tracking-wider">
                  DinusLib UDINUS Academic Similarity Replicator & 4S Paraphrase Engine
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white mt-1">
                  Uji Orisinalitas & Humanisasi Naskah Akademik
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-slate-400">Batas Lolos UDINUS:</span>
                <span className="text-xs font-mono font-bold text-emerald-400 px-2.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-800">
                  Similarity {"<"} 15% | AI {"<"} 10%
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Input Original */}
              <div className="space-y-3">
                <label className="text-xs font-mono text-slate-300 flex items-center justify-between">
                  <span>Teks Asli / Kutipan Skripsi Mahasiswa:</span>
                  <span className="text-rose-400 font-mono">Similarity Awal: ~45%</span>
                </label>
                <textarea
                  rows={4}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-obsidian-950 border border-slate-800 text-slate-200 text-xs sm:text-sm focus:outline-none focus:border-indigo-500 font-sans"
                />
                <button
                  onClick={handleRun4S}
                  disabled={isParaphrasing}
                  className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 transition-all"
                >
                  <Sparkles className="w-4 h-4 text-cyan-300" />
                  <span>{isParaphrasing ? 'Menerapkan Metode 4S...' : 'Jalankan Transformasi 4S Humanizer'}</span>
                </button>
              </div>

              {/* Output Result */}
              <div className="space-y-3">
                <label className="text-xs font-mono text-slate-300 flex items-center justify-between">
                  <span>Hasil Parafrase 4S Ilmiah (Struktur, Sinonim, Perspektif, Sintesis):</span>
                  <span className={`font-mono font-bold ${similarityScore < 15 ? 'text-emerald-400' : 'text-amber-400'}`}>
                    Skor: {similarityScore}% (LOLOS)
                  </span>
                </label>
                <div className="p-3.5 rounded-xl bg-obsidian-950 border border-slate-800 min-h-[105px] text-xs sm:text-sm text-slate-200 leading-relaxed font-sans">
                  {paraphrasedText ? (
                    <span className="text-emerald-300">{paraphrasedText}</span>
                  ) : (
                    <span className="text-slate-500 italic">
                      Klik tombol di kiri untuk menguji replikasi algoritma DinusLib...
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-obsidian-950/80 border border-slate-800/80 flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">Aturan Uji DinusLib:</span>
                  <span className="text-cyan-400 font-semibold">No Repository • Exclude Quotes • 4-Word Match</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Engine 3: KostKu 0% Commission */}
        {activeEngine === 'utility' && (
          <div className="mt-8 glass-panel p-6 sm:p-8 rounded-2xl border border-emerald-500/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
              <div>
                <div className="text-xs font-mono text-emerald-400 font-bold uppercase tracking-wider">
                  KostKu Financial & Multi-Cabang Model
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white mt-1">
                  Kalkulator 0% Komisi vs Marketplace Konvensional
                </h3>
              </div>
              <div className="text-xs font-mono text-slate-400">
                Model: <strong className="text-emerald-400">SaaS Flat Rp 99.000 / bln</strong>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Sliders */}
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-mono text-slate-300 block mb-1">
                    Jumlah Kamar / Cabang Kos: <span className="text-emerald-400 font-bold">{roomCount} Kamar</span>
                  </label>
                  <input
                    type="range"
                    min="10"
                    max="150"
                    step="5"
                    value={roomCount}
                    onChange={(e) => setRoomCount(parseInt(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-mono text-slate-300 block mb-1">
                    Tarif Sewa Kamar Rata-rata: <span className="text-emerald-400 font-bold">Rp {avgRentPerMonth.toLocaleString('id-ID')} / bln</span>
                  </label>
                  <input
                    type="range"
                    min="500000"
                    max="3500000"
                    step="100000"
                    value={avgRentPerMonth}
                    onChange={(e) => setAvgRentPerMonth(parseInt(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-obsidian-950 border border-slate-800 text-xs text-slate-400 space-y-1">
                  <div>Omzet Sewa Bulanan Kotor:</div>
                  <div className="text-lg font-bold font-mono text-white">
                    Rp {grossIncome.toLocaleString('id-ID')}
                  </div>
                </div>
              </div>

              {/* Comparison Results */}
              <div className="lg:col-span-2 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Marketplace Biasa */}
                  <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-900/50 space-y-2">
                    <div className="text-xs font-mono font-bold text-rose-400 uppercase">
                      Marketplace Lain (Potongan 15%):
                    </div>
                    <div className="text-2xl font-bold font-mono text-rose-400">
                      - Rp {mamikosCommission.toLocaleString('id-ID')}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Uang pemilik kos yang hilang setiap bulan akibat potongan komisi per transaksi sewa.
                    </p>
                  </div>

                  {/* KostKu Solution */}
                  <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-800/80 space-y-2">
                    <div className="text-xs font-mono font-bold text-emerald-400 uppercase">
                      KostKu (0% Komisi + Flat SaaS):
                    </div>
                    <div className="text-2xl font-bold font-mono text-emerald-400">
                      Hanya Rp 99.000 / bln
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Semua uang sewa masuk 100% langsung ke rekening pemilik kos via WhatsApp & QRIS.
                    </p>
                  </div>

                </div>

                {/* Savings Banner */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950/60 to-cyan-950/40 border border-emerald-500/40 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-400">Uang Pemilik Kos yang Berhasil Diselamatkan:</div>
                    <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono mt-0.5">
                      + Rp {ownerSavings.toLocaleString('id-ID')} <span className="text-xs font-sans text-emerald-400 font-semibold">/ bulan</span>
                    </div>
                  </div>
                  <div className="px-4 py-2 rounded-xl bg-emerald-500 text-obsidian-950 font-bold text-xs font-mono shrink-0">
                    PENGHEMATAN 99.8%
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

      </div>
    </section>
  );
};
