import React from 'react';
import { 
  Building2, 
  Network, 
  Activity, 
  BookOpen, 
  Cpu, 
  Layers, 
  ArrowRight, 
  ShieldCheck, 
  ExternalLink,
  ChevronRight,
  Sparkles,
  Command
} from 'lucide-react';
import { RIUPH_METRICS } from '../data/ecosystemData';

interface HeroSectionProps {
  onExploreHQ: () => void;
  onExploreBranches: () => void;
  onViewPortals: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreHQ,
  onExploreBranches,
  onViewPortals,
}) => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Building2': return <Building2 className="w-5 h-5 text-cyan-400" />;
      case 'Network': return <Network className="w-5 h-5 text-emerald-400" />;
      case 'Activity': return <Activity className="w-5 h-5 text-amber-400" />;
      case 'BookOpen': return <BookOpen className="w-5 h-5 text-indigo-400" />;
      case 'Cpu': return <Cpu className="w-5 h-5 text-purple-400" />;
      case 'Layers': return <Layers className="w-5 h-5 text-rose-400" />;
      default: return <Activity className="w-5 h-5 text-cyan-400" />;
    }
  };

  return (
    <section className="relative overflow-hidden pt-8 pb-16 sm:pt-14 sm:pb-24 border-b border-slate-800/80 bg-radial-glow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Top Tag & Entity Badge */}
        <div className="flex flex-wrap items-center gap-2.5 mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium bg-cyan-950/70 border border-cyan-800/60 text-cyan-300">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
            <span>ENTERPRISE MANAGEMENT & RESEARCH HOLDING</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-slate-900/80 border border-slate-800 text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Google Play Registered Developer: <strong>RIUPH</strong></span>
          </div>
        </div>

        {/* Hero Title & Value Proposition */}
        <div className="max-w-4xl">
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.15]">
            Atasan Manajemen Eksekutif & Pembuat Ekosistem{' '}
            <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-indigo-400 bg-clip-text text-transparent">
              Teknologi Web Online Terpadu
            </span>
          </h1>
          <p className="mt-5 text-base sm:text-lg lg:text-xl text-slate-300 leading-relaxed font-normal">
            <strong>RIUPH</strong> adalah pusat kendali dan induk inovasi teknologi yang menaungi seluruh lini 
            <span className="text-cyan-300 font-semibold"> Headquarters (HQ)</span>, produk aplikasi web SaaS, 
            sistem FinTech kuantitatif, otomasi retail IoT, serta portofolio multi-cabang terdistribusi yang telah 
            diriset dan didokumentasikan secara menyeluruh di <strong>Obsidian Knowledge Vault</strong>.
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
          <button
            onClick={onExploreHQ}
            className="flex items-center gap-2 px-5 py-3 rounded-xl font-medium text-sm sm:text-base bg-cyan-500 hover:bg-cyan-400 text-obsidian-950 shadow-lg shadow-cyan-500/25 transition-all hover:scale-[1.02]"
          >
            <span>Jelajahi 6 Divisi HQ</span>
            <ArrowRight className="w-4 h-4 text-obsidian-950" />
          </button>

          <button
            onClick={onExploreBranches}
            className="flex items-center gap-2 px-5 py-3 rounded-xl font-medium text-sm sm:text-base bg-obsidian-900 hover:bg-obsidian-850 text-slate-200 border border-slate-700/80 hover:border-cyan-500/50 transition-all"
          >
            <Network className="w-4 h-4 text-cyan-400" />
            <span>Peta & Matriks 16 Cabang</span>
          </button>

          <button
            onClick={onViewPortals}
            className="flex items-center gap-2 px-5 py-3 rounded-xl font-medium text-sm sm:text-base bg-slate-900/60 hover:bg-slate-800/80 text-slate-300 border border-slate-800 transition-all"
          >
            <ExternalLink className="w-4 h-4 text-slate-400" />
            <span>Aplikasi Web Publik</span>
          </button>
        </div>

        {/* Live Metrics Grid */}
        <div className="mt-12 sm:mt-16 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {RIUPH_METRICS.map((metric, idx) => (
            <div 
              key={idx}
              className="glass-panel p-4 rounded-xl border border-slate-800/80 hover:border-cyan-500/30 transition-all group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="p-2 rounded-lg bg-obsidian-900/90 border border-slate-800/80 group-hover:scale-105 transition-transform">
                  {getIcon(metric.iconName)}
                </span>
                <span className="text-[10px] font-mono font-semibold text-emerald-400 px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-900/50">
                  LIVE
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-white font-mono tracking-tight">
                {metric.value}
              </div>
              <div className="text-xs font-semibold text-slate-200 mt-1">
                {metric.title}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 leading-snug line-clamp-2">
                {metric.subtext}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Highlights Strip */}
        <div className="mt-8 p-4 rounded-xl bg-obsidian-900/70 border border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white font-mono uppercase tracking-wide">Pilar Arsitektur RIUPH:</span>
            <span className="text-slate-400">Multi-Tenant Isolation (RLS)</span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400">Local-First Resilience</span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400">Zero-Downtime Telemetry</span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400">Multi-Cabang POS & Spatial AI</span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px] text-cyan-400">
            <Command className="w-3.5 h-3.5" />
            <span>Ketik [CLI] di pojok kanan atas untuk konsol interaktif</span>
          </div>
        </div>

      </div>
    </section>
  );
};
