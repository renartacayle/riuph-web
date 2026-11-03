import React, { useState } from 'react';
import { 
  Search, 
  MapPin, 
  ExternalLink, 
  ArrowRight, 
  Sparkles, 
  Layers,
  ChevronRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { HEADQUARTERS_DATA } from '../data/ecosystemData';
import { Headquarters, DivisionCategory } from '../types';
import { ProjectLogo } from './ProjectLogo';

interface ProjectGridProps {
  onSelectProject: (hq: Headquarters) => void;
}

export const ProjectGrid: React.FC<ProjectGridProps> = ({ onSelectProject }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const categories = [
    'All',
    'Commercial IoT',
    'PropTech',
    'FinTech Quant',
    'EdTech AI',
    'HRTech',
    'Cloud & Media',
    'Knowledge Vault',
  ];

  const filteredProjects = HEADQUARTERS_DATA.filter(hq => {
    const matchesCategory = selectedCategory === 'All' || hq.category === selectedCategory;
    const matchesSearch = 
      hq.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hq.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hq.codename.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hq.branches.some(b => b.name.toLowerCase().includes(searchQuery.toLowerCase()) || b.city.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <section id="projects-grid" className="py-12 sm:py-16 bg-obsidian-950 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Top Header & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-800/80">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest">
              <Layers className="w-4 h-4" />
              <span>RIUPH ECOSYSTEM LAUNCHPAD</span>
            </div>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Direktori Proyek & Headquarters
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              Pilih logo proyek di bawah untuk membuka panel kendali arsitektur, daftar cabang, dan telemetri langsung.
            </p>
          </div>

          {/* Search Box */}
          <div className="relative min-w-[280px]">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama proyek atau cabang..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl bg-obsidian-900 border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all font-sans"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-6 flex flex-wrap items-center gap-2 pb-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                selectedCategory === cat
                  ? 'bg-cyan-500 text-obsidian-950 font-bold shadow-md shadow-cyan-500/20'
                  : 'bg-obsidian-900 text-slate-400 hover:text-slate-200 border border-slate-800/80 hover:bg-slate-800/50'
              }`}
            >
              {cat === 'All' ? `Semua Proyek (${HEADQUARTERS_DATA.length})` : cat}
            </button>
          ))}
        </div>

        {/* Project Logo Cards Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((hq) => {
            const branchSummary = hq.branches.map(b => b.city.split(' ')[0]).slice(0, 3).join(', ');
            return (
              <div
                key={hq.id}
                onClick={() => onSelectProject(hq)}
                className="group relative rounded-2xl p-6 bg-obsidian-900/80 border border-slate-800/90 hover:border-cyan-500/50 hover:bg-obsidian-850 cursor-pointer transition-all duration-300 shadow-xl hover:shadow-cyan-500/10 flex flex-col justify-between"
              >
                {/* Top Section: Logo + Badges */}
                <div>
                  <div className="flex items-start justify-between gap-4 mb-4">
                    {/* Brand Logo Box */}
                    <div className="group-hover:scale-105 transition-transform duration-300">
                      <ProjectLogo id={hq.id} size="md" />
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800/60">
                        {hq.category}
                      </span>
                      <span className={`text-[10px] font-mono flex items-center gap-1 font-semibold ${
                        hq.badgeText.toLowerCase().includes('pengembangan')
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          hq.badgeText.toLowerCase().includes('pengembangan')
                            ? 'bg-amber-400'
                            : 'bg-emerald-400'
                        } animate-pulse`}></span>
                        {hq.badgeText}
                      </span>
                    </div>
                  </div>

                  {/* Project Title & Short Tag */}
                  <div>
                    <h3 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors">
                      {hq.name}
                    </h3>
                    <div className="text-xs font-mono text-cyan-400/90 font-medium mt-0.5">
                      {hq.shortTag || hq.codename}
                    </div>
                  </div>

                  {/* Short Description */}
                  <p className="mt-3 text-xs text-slate-300 leading-relaxed line-clamp-2">
                    {hq.tagline}
                  </p>
                </div>

                {/* Bottom Section: Branch Counter & Click CTA */}
                <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1 text-slate-400 font-mono text-[11px] truncate max-w-[190px]">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">{hq.branches.length} Cabang ({branchSummary})</span>
                  </div>

                  <div className="flex items-center gap-1 text-cyan-400 font-medium text-xs group-hover:translate-x-0.5 transition-transform">
                    <span>Detail</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
