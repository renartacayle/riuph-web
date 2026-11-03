import React from 'react';
import { 
  Globe, 
  ExternalLink, 
  Download, 
  CheckCircle2, 
  Layers, 
  ShieldCheck, 
  Sparkles,
  Radio,
  ArrowRight
} from 'lucide-react';
import { LIVE_PORTALS } from '../data/ecosystemData';
import { LivePortal } from '../types';

interface LiveWebPortalsProps {
  onOpenSimulator: () => void;
}

export const LiveWebPortals: React.FC<LiveWebPortalsProps> = ({ onOpenSimulator }) => {
  return (
    <section id="portals" className="py-16 sm:py-20 border-b border-slate-800 bg-obsidian-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest">
              <Globe className="w-4 h-4" />
              <span>LIVE WEB ECOSYSTEM & CLOUD APPS</span>
            </div>
            <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Aplikasi Web Online & Solusi Terintegrasi
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-400 max-w-2xl">
              Seluruh produk teknologi yang diciptakan dan dikelola oleh RIUPH telah dideploy secara aktif ke cloud Vercel 
              dan didukung oleh aplikasi native Android serta infrastruktur serverless berkecepatan tinggi.
            </p>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300">
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>Semua Endpoint Vercel Aktif</span>
          </div>
        </div>

        {/* Portals Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {LIVE_PORTALS.map((portal) => (
            <div
              key={portal.id}
              className="glass-panel rounded-2xl border border-slate-800 hover:border-cyan-500/50 transition-all flex flex-col justify-between group overflow-hidden"
            >
              <div className="p-6">
                {/* Top Badge Strip */}
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-mono font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800/60">
                    {portal.badge}
                  </span>
                  <span className={`text-[10px] font-mono flex items-center gap-1 ${
                    portal.statusText.toLowerCase().includes('pengembangan')
                      ? 'text-amber-400 font-semibold'
                      : 'text-emerald-400'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      portal.statusText.toLowerCase().includes('pengembangan')
                        ? 'bg-amber-400 animate-pulse'
                        : 'bg-emerald-400'
                    }`}></span>
                    {portal.statusText}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                  {portal.title}
                </h3>
                <p className="text-xs font-medium text-slate-400 mt-1">
                  {portal.subtitle}
                </p>

                <p className="text-xs text-slate-300 mt-4 leading-relaxed line-clamp-3">
                  {portal.description}
                </p>

                {/* Highlights */}
                <div className="mt-5 space-y-1.5 pt-4 border-t border-slate-800/80">
                  {portal.highlights.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <div className="p-4 bg-obsidian-900/80 border-t border-slate-800/80">
                {portal.external ? (
                  <a
                    href={portal.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-2.5 px-4 text-xs font-semibold rounded-xl bg-cyan-500 hover:bg-cyan-400 text-obsidian-950 shadow-md shadow-cyan-500/15 transition-all text-center"
                  >
                    <span>Buka Web Aplikasi</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <button
                    onClick={onOpenSimulator}
                    className="flex items-center justify-center gap-2 w-full py-2.5 px-4 text-xs font-semibold rounded-xl bg-obsidian-850 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 transition-all text-center"
                  >
                    <span>Inspeksi di Simulator RIUPH</span>
                    <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
