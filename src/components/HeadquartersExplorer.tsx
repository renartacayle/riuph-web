import React, { useState } from 'react';
import { 
  Building2, 
  Layers, 
  ExternalLink, 
  Cpu, 
  MapPin, 
  CheckCircle2, 
  ArrowUpRight, 
  Search,
  Filter,
  Sparkles,
  Smartphone,
  Download,
  Share2
} from 'lucide-react';
import { HEADQUARTERS_DATA } from '../data/ecosystemData';
import { Headquarters, DivisionCategory, Branch } from '../types';

interface HeadquartersExplorerProps {
  onSelectBranch: (branch: Branch, hq: Headquarters) => void;
}

export const HeadquartersExplorer: React.FC<HeadquartersExplorerProps> = ({
  onSelectBranch
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const categories = [
    'All',
    'PropTech',
    'Commercial IoT',
    'FinTech Quant',
    'EdTech AI',
    'HRTech',
    'Cloud & Media',
  ];

  const filteredHQs = HEADQUARTERS_DATA.filter(hq => {
    const matchesCategory = selectedCategory === 'All' || hq.category === selectedCategory;
    const matchesSearch = 
      hq.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hq.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hq.codename.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hq.branches.some(b => b.name.toLowerCase().includes(searchQuery.toLowerCase()) || b.city.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const getAccentBadge = (color: string) => {
    switch (color) {
      case 'emerald':
        return 'bg-emerald-950/80 text-emerald-400 border-emerald-800/60';
      case 'cyan':
        return 'bg-cyan-950/80 text-cyan-400 border-cyan-800/60';
      case 'amber':
        return 'bg-amber-950/80 text-amber-400 border-amber-800/60';
      case 'indigo':
        return 'bg-indigo-950/80 text-indigo-400 border-indigo-800/60';
      case 'violet':
        return 'bg-violet-950/80 text-violet-400 border-violet-800/60';
      case 'rose':
        return 'bg-rose-950/80 text-rose-400 border-rose-800/60';
      default:
        return 'bg-slate-900 text-slate-300 border-slate-700';
    }
  };

  return (
    <section id="headquarters" className="py-16 sm:py-20 border-b border-slate-800 bg-obsidian-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest">
              <Building2 className="w-4 h-4" />
              <span>DIVISION & HEADQUARTERS DIRECTORY</span>
            </div>
            <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              6 Divisi Induk & Pusat Komando Teknologi
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-400 max-w-2xl">
              Setiap divisi HQ beroperasi sebagai entitas independen yang dipersatukan oleh protokol manajemen terpusat RIUPH, 
              dengan kepemimpinan arsitektur dan rekam jejak riset mendalam.
            </p>
          </div>

          {/* Search Bar */}
          <div className="relative min-w-[280px]">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari divisi, cabang, atau kota..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-obsidian-900 border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all font-sans"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-6 flex flex-wrap items-center gap-2 pb-4 overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                selectedCategory === cat
                  ? 'bg-cyan-500 text-obsidian-950 font-bold shadow-sm shadow-cyan-500/20'
                  : 'bg-obsidian-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Headquarters Cards Grid */}
        <div className="mt-8 space-y-8">
          {filteredHQs.map((hq) => (
            <div
              key={hq.id}
              className="glass-panel rounded-2xl border border-slate-800/90 overflow-hidden hover:border-slate-700 transition-all"
            >
              {/* Card Header Top */}
              <div className="p-6 sm:p-8 bg-gradient-to-r from-obsidian-900/90 to-obsidian-850/60 border-b border-slate-800/80">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  
                  <div className="space-y-3 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className={`px-2.5 py-1 text-xs font-mono font-bold rounded-md border ${getAccentBadge(hq.accentColor)}`}>
                        {hq.category}
                      </span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
                        CODE: {hq.codename}
                      </span>
                      <span className={`text-xs font-mono px-2 py-0.5 rounded border flex items-center gap-1 ${
                        hq.badgeText.toLowerCase().includes('pengembangan')
                          ? 'bg-amber-950/70 border-amber-800 text-amber-300 font-semibold'
                          : 'bg-emerald-950/70 border-emerald-800 text-emerald-400'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          hq.badgeText.toLowerCase().includes('pengembangan')
                            ? 'bg-amber-400'
                            : 'bg-emerald-400'
                        } animate-pulse`}></span>
                        {hq.badgeText}
                      </span>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                      {hq.name}
                    </h3>
                    <p className="text-sm font-medium text-cyan-300/90">
                      {hq.tagline}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {hq.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                      <div>
                        Arsitek: <strong className="text-slate-200">{hq.leadArchitect}</strong>
                      </div>
                      <span className="text-slate-600">•</span>
                      <div>
                        Versi: <strong className="text-slate-200">{hq.version}</strong>
                      </div>
                      <span className="text-slate-600">•</span>
                      <div>
                        Vault Path: <span className="font-mono text-cyan-400/90 text-[11px]">{hq.obsidianPath}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions / Live Links */}
                  <div className="flex flex-wrap lg:flex-col items-stretch gap-2.5 min-w-[200px]">
                    {hq.liveUrl && (
                      <a
                        href={hq.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-cyan-500 hover:bg-cyan-400 text-obsidian-950 shadow-md shadow-cyan-500/20 transition-all text-center"
                      >
                        <span>Kunjungi Web Publik</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {hq.downloadUrl && (
                      <a
                        href={hq.downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-obsidian-900 hover:bg-obsidian-850 text-slate-200 border border-slate-700/80 transition-all text-center"
                      >
                        <Download className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Akses Web App (PWA)</span>
                      </a>
                    )}
                  </div>

                </div>

                {/* Stat Counters Banner */}
                <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {hq.stats.map((stat, sIdx) => (
                    <div key={sIdx} className="bg-obsidian-950/70 p-3 rounded-xl border border-slate-800/60">
                      <div className="text-[11px] text-slate-400 font-medium">{stat.label}</div>
                      <div className="text-base sm:text-lg font-bold text-white font-mono mt-0.5">{stat.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card Body - Tech Stack & Key Innovations */}
              <div className="p-6 sm:p-8 space-y-6">
                <div>
                  <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                    Teknologi & Framework Utama:
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {hq.techStack.map((tech, tIdx) => (
                      <span
                        key={tIdx}
                        className="px-2.5 py-1 rounded-md text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                    Inovasi Teknis Unggulan:
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-300">
                    {hq.keyInnovations.map((inno, iIdx) => (
                      <div key={iIdx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{inno}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Branches Preview in HQ Card */}
                <div className="pt-4 border-t border-slate-800/80">
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider">
                      Cabang & Desk Operasional ({hq.branches.length} Cabang Aktif):
                    </div>
                    <span className="text-[11px] text-slate-400">Klik cabang untuk inspeksi telemetri</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {hq.branches.map((branch) => (
                      <div
                        key={branch.id}
                        onClick={() => onSelectBranch(branch, hq)}
                        className="p-3.5 rounded-xl bg-obsidian-900/90 border border-slate-800 hover:border-cyan-500/50 hover:bg-obsidian-850 cursor-pointer transition-all group"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] font-bold text-cyan-400 px-1.5 py-0.5 bg-cyan-950/60 rounded border border-cyan-800/50">
                            {branch.code}
                          </span>
                          <span className="text-[10px] font-mono text-emerald-400 font-semibold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                            {branch.status}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-white mt-2 group-hover:text-cyan-300 transition-colors">
                          {branch.name}
                        </div>
                        <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                          <span className="truncate">{branch.city}</span>
                        </div>
                        <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                          <span>{branch.metrics[0]?.label}: <strong className="text-slate-200">{branch.metrics[0]?.value}</strong></span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
