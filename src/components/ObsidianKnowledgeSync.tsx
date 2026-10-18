import React from 'react';
import { 
  BookOpen, 
  Share2, 
  ExternalLink, 
  FileText, 
  GitFork, 
  Sparkles, 
  CheckCircle2,
  Database,
  Search
} from 'lucide-react';

export const ObsidianKnowledgeSync: React.FC = () => {
  const documents = [
    {
      title: 'KostKu — Master MOC & Knowledge Base',
      type: 'Product & Architecture MOC',
      path: 'KostKu/00 - KostKu MOC & Master Index.md',
      desc: 'Blueprint lengkap platform kos dua sisi, SOP enterprise, skema database SQLite/db.json, and spatial AI room dimension analyzer.',
      badge: 'v1.0.4 Enterprise'
    },
    {
      title: 'AI Trading XAUUSD: Master MOC Gen-16 s/d Gen-34',
      type: 'Quantitative Deep RL MOC',
      path: 'AI Trading - XAUUSD Generations/00 - MASTER MOC.md',
      desc: 'Evolusi arsitektur PPO, MicroTransformer, Dilated TCN, Fractional Differentiation (d=0.38), dan audit 363.810 M1 bar out-of-sample.',
      badge: 'Sharpe 4.93 | RF 33x'
    },
    {
      title: 'Sistem Uji Plagiarisme & Deteksi AI Skripsi UDINUS',
      type: 'Academic Integrity Research',
      path: 'Sistem Uji Plagiarisme & Deteksi AI Skripsi UDINUS.md',
      desc: 'Replikasi resmi algoritma Turnitin DinusLib UDINUS dengan Metode 4S (Struktur, Sinonim, Perspektif, Sintesis) dan kalibrasi 30 skripsi.',
      badge: 'Similarity < 15%'
    },
    {
      title: 'Sistem Deteksi CV ATS HRD & Panduan Screening',
      type: 'HRTech & NLP Parser',
      path: 'Sistem Deteksi CV ATS HRD & Panduan Lolos Screening.md',
      desc: '7 Core Engine pengecekan resume pelamar kerja, verifikasi formula Google XYZ, dan emulasi sistem ATS multinasional.',
      badge: 'Google XYZ Compliant'
    },
    {
      title: 'Setup Profil LinkedIn & Milestone Belajar Terstruktur',
      type: 'Career & Professional Log',
      path: 'Setup LinkedIn - Profil & Learning Log.md',
      desc: 'Log kronologis pembelajaran machine learning, sertifikasi resmi IBM Coursera, dan rekam jejak rekayasa sistem perangkat lunak.',
      badge: 'IBM Certified ML'
    },
    {
      title: 'Makalah PKn: Harmoni Hak & Kewajiban di Era Digital',
      type: 'Academic Publication',
      path: 'Makalah PKn - Harmoni Hak dan Kewajiban Warga Negara di Era Digital.md',
      desc: 'Kajian kritis 11 halaman tugas individu PKn UDINUS (Oscar H. Wijaya - A11.2025.16309), analisis UU ITE, doxxing, dan UUD NRI 1945.',
      badge: 'UDINUS FIK'
    }
  ];

  return (
    <section id="governance" className="py-16 sm:py-20 border-b border-slate-800 bg-obsidian-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest">
              <BookOpen className="w-4 h-4" />
              <span>SINGLE SOURCE OF TRUTH (SSOT)</span>
            </div>
            <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Pusat Pengetahuan Obsidian & Digital Garden
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-400 max-w-2xl">
              Seluruh fondasi teknologi, rumus matematis, SOP manajemen cabang, dan arsitektur produk RIUPH berakar langsung 
              dari 680+ catatan di dalam Obsidian Knowledge Vault.
            </p>
          </div>

          <a
            href="https://antigravity-vault-sand.vercel.app"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-obsidian-950 font-bold text-xs shadow-lg shadow-cyan-500/20 transition-all shrink-0"
          >
            <Share2 className="w-4 h-4 text-obsidian-950" />
            <span>Buka Quartz Digital Garden Online</span>
            <ExternalLink className="w-3.5 h-3.5 text-obsidian-950" />
          </a>
        </div>

        {/* Vault Stats Banner */}
        <div className="mt-8 p-6 rounded-2xl bg-obsidian-900/80 border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-slate-400">Total Berkas Riset Vault:</div>
            <div className="text-2xl font-bold font-mono text-cyan-400 mt-1">680+ Dokumen</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Percakapan Pair-Programming:</div>
            <div className="text-2xl font-bold font-mono text-white mt-1">505 Sesi AI</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Sistem Publikasi Web:</div>
            <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">Quartz 4.0</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Konektivitas Graf Dua Arah:</div>
            <div className="text-2xl font-bold font-mono text-purple-400 mt-1">Bi-Directional</div>
          </div>
        </div>

        {/* Key Documents Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {documents.map((doc, idx) => (
            <div
              key={idx}
              className="glass-panel p-5 rounded-2xl border border-slate-800 hover:border-cyan-500/40 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[10px] font-mono font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800/60">
                    {doc.badge}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {doc.type}
                  </span>
                </div>

                <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                  {doc.title}
                </h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  {doc.desc}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span className="truncate max-w-[200px] text-slate-500">{doc.path}</span>
                <a
                  href={`https://antigravity-vault-sand.vercel.app`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-cyan-400 hover:underline shrink-0"
                >
                  <span>Baca</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
