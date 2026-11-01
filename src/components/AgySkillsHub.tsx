import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Terminal, 
  Cpu, 
  Zap, 
  Sparkles, 
  ShieldCheck, 
  Layers, 
  Code2, 
  Filter, 
  Check, 
  Copy, 
  ChevronRight, 
  ExternalLink,
  Smartphone,
  Microscope,
  Boxes,
  Eye,
  CheckCircle2
} from 'lucide-react';
import { AGY_SKILLS_DATA, AgySkill } from '../data/agySkillsData';

type CategoryFilter = 'Semua' | 'Cognitive' | 'Frontend/UX' | 'Security' | 'Domain Engine' | 'Mobile/Flutter' | 'Science' | 'Platform SDK';

export const AgySkillsHub: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('Semua');
  const [selectedSkill, setSelectedSkill] = useState<AgySkill | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories: { label: CategoryFilter; icon: React.ReactNode; count: number }[] = useMemo(() => {
    return [
      { label: 'Semua', icon: <Boxes className="w-3.5 h-3.5" />, count: AGY_SKILLS_DATA.length },
      { label: 'Cognitive', icon: <Cpu className="w-3.5 h-3.5" />, count: AGY_SKILLS_DATA.filter(s => s.category === 'Cognitive').length },
      { label: 'Frontend/UX', icon: <Layers className="w-3.5 h-3.5" />, count: AGY_SKILLS_DATA.filter(s => s.category === 'Frontend/UX').length },
      { label: 'Security', icon: <ShieldCheck className="w-3.5 h-3.5" />, count: AGY_SKILLS_DATA.filter(s => s.category === 'Security').length },
      { label: 'Domain Engine', icon: <Zap className="w-3.5 h-3.5" />, count: AGY_SKILLS_DATA.filter(s => s.category === 'Domain Engine').length },
      { label: 'Mobile/Flutter', icon: <Smartphone className="w-3.5 h-3.5" />, count: AGY_SKILLS_DATA.filter(s => s.category === 'Mobile/Flutter').length },
      { label: 'Science', icon: <Microscope className="w-3.5 h-3.5" />, count: AGY_SKILLS_DATA.filter(s => s.category === 'Science').length },
      { label: 'Platform SDK', icon: <Code2 className="w-3.5 h-3.5" />, count: AGY_SKILLS_DATA.filter(s => s.category === 'Platform SDK').length },
    ];
  }, []);

  const filteredSkills = useMemo(() => {
    return AGY_SKILLS_DATA.filter(skill => {
      const matchCategory = activeCategory === 'Semua' || skill.category === activeCategory;
      const query = searchQuery.toLowerCase().trim();
      if (!query) return matchCategory;

      const matchName = skill.name.toLowerCase().includes(query);
      const matchSummary = skill.summary.toLowerCase().includes(query);
      const matchDesc = skill.description.toLowerCase().includes(query);
      const matchExample = skill.example.toLowerCase().includes(query);
      const matchTags = skill.tags.some(t => t.toLowerCase().includes(query));

      return matchCategory && (matchName || matchSummary || matchDesc || matchExample || matchTags);
    });
  }, [activeCategory, searchQuery]);

  const handleCopyCommand = (skillName: string, id: string) => {
    const cmd = `/${skillName}`;
    navigator.clipboard.writeText(cmd);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Cognitive':
        return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20';
      case 'Frontend/UX':
        return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
      case 'Security':
        return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
      case 'Domain Engine':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'Mobile/Flutter':
        return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'Science':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'Platform SDK':
        return 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20';
      default:
        return 'text-slate-400 bg-slate-800 border-slate-700';
    }
  };

  return (
    <section id="skills" className="py-20 sm:py-28 bg-[#070b14] border-b border-slate-800/80 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-mono mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              ANTIGRAVITY (AGY) SKILLS SUITE
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Katalog Protokol & Keahlian AI AGY
            </h2>
            <p className="mt-3 text-sm text-slate-300 max-w-2xl leading-relaxed">
              Daftar komprehensif keahlian sistem, penalaran mendalam (*deep-think*), ketuntasan eksekusi (*unlazy*), dan rekayasa domain khusus yang menggerakkan seluruh ekosistem RIUPH — lengkap dengan deskripsi fungsi (<strong>isinya ngapain aja</strong>) dan bukti eksekusi nyata (<strong>exp</strong>).
            </p>
          </div>

          {/* Quick Metrics Bar */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
              <div className="text-2xl font-bold font-mono text-cyan-400">{AGY_SKILLS_DATA.length}</div>
              <div className="text-[11px] text-slate-400">Total Skills</div>
            </div>
            <div className="px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
              <div className="text-2xl font-bold font-mono text-emerald-400">100%</div>
              <div className="text-[11px] text-slate-400">Zero Shortcut</div>
            </div>
            <div className="px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
              <div className="text-2xl font-bold font-mono text-purple-400">7</div>
              <div className="text-[11px] text-slate-400">Kategori</div>
            </div>
          </div>
        </div>

        {/* Filter and Search Controls */}
        <div className="space-y-4 mb-10">
          
          {/* Search Box */}
          <div className="relative max-w-2xl">
            <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari skill (misal: unlazy, deep-think, web3, lcp, qris, flutter, pdb)..."
              className="w-full pl-11 pr-4 py-3 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors shadow-inner"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800"
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.label;
              return (
                <button
                  key={cat.label}
                  onClick={() => setActiveCategory(cat.label)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-2 border ${
                    isActive
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold shadow-md shadow-cyan-500/20'
                      : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive ? 'bg-slate-950/30 text-slate-950 font-mono' : 'bg-slate-800 text-slate-400 font-mono'
                  }`}>
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>

        </div>

        {/* Results Counter */}
        <div className="flex items-center justify-between text-xs text-slate-400 mb-6 font-mono">
          <div>
            Menampilkan <span className="text-cyan-400 font-bold">{filteredSkills.length}</span> dari {AGY_SKILLS_DATA.length} protokol & skill
          </div>
          {searchQuery && (
            <div>
              Filter: &ldquo;<span className="text-white">{searchQuery}</span>&rdquo;
            </div>
          )}
        </div>

        {/* Skills Cards Grid */}
        {filteredSkills.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-slate-900/50 border border-slate-800 text-slate-400">
            <Cpu className="w-8 h-8 text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-300">Tidak ada skill yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;</p>
            <p className="text-xs text-slate-500 mt-1">Coba gunakan kata kunci lain atau pilih tab kategori &ldquo;Semua&rdquo;.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSkills.map((skill) => {
              const isCopied = copiedId === skill.id;
              return (
                <div
                  key={skill.id}
                  className="group bg-[#0b101f] border border-slate-800 rounded-2xl p-6 hover:border-cyan-500/40 transition-all duration-300 flex flex-col justify-between hover:shadow-xl hover:shadow-cyan-950/20 relative"
                >
                  <div>
                    
                    {/* Top Row: Category Badge & Skill Badge */}
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-semibold border ${getCategoryColor(skill.category)}`}>
                        {skill.category}
                      </span>
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400 font-medium">
                        {skill.badge}
                      </span>
                    </div>

                    {/* Skill Name & Command Action */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-lg font-bold font-mono text-white group-hover:text-cyan-300 transition-colors flex items-center gap-1.5">
                        <Terminal className="w-4 h-4 text-cyan-400 shrink-0" />
                        <span>{skill.name}</span>
                      </h3>

                      <button
                        onClick={() => handleCopyCommand(skill.name, skill.id)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors text-xs"
                        title={`Salin command /${skill.name}`}
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {/* Summary ("Isinya ngapain aja - Ringkas") */}
                    <p className="text-xs text-slate-300 font-medium mt-1 leading-snug">
                      {skill.summary}
                    </p>

                    {/* Detailed Function ("Isinya ngapain aja - Detail") */}
                    <div className="mt-3.5 text-xs text-slate-400 leading-relaxed border-t border-slate-800/80 pt-3">
                      <span className="text-slate-500 font-semibold block text-[11px] uppercase tracking-wider mb-1">Mekanisme Kerja:</span>
                      {skill.description}
                    </div>

                    {/* Real-World Concrete Example ("Exp Nya") */}
                    <div className="mt-4 p-3.5 rounded-xl bg-[#060a14] border border-cyan-950/60 font-mono text-xs text-slate-300 space-y-1.5 shadow-inner">
                      <div className="flex items-center gap-1.5 text-cyan-400 text-[10px] uppercase font-bold tracking-wider">
                        <Sparkles className="w-3 h-3 text-cyan-400" />
                        <span>Contoh Nyata / Eksekusi (Exp):</span>
                      </div>
                      <p className="text-[11px] text-slate-300 font-sans leading-relaxed">
                        {skill.example}
                      </p>
                    </div>

                  </div>

                  {/* Bottom Tags Strip */}
                  <div className="mt-6 pt-4 border-t border-slate-800/80 flex flex-wrap gap-1.5">
                    {skill.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-900/90 border border-slate-800 text-slate-400"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                </div>
              );
            })}
          </div>
        )}

        {/* Global Protocol Adherence Banner */}
        <div className="mt-16 p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-slate-900 via-[#0b1329] to-slate-900 border border-cyan-500/30">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>STANDAR KETUNTASAN EKSEKUSI RIUPH</span>
              </div>
              <h3 className="text-xl font-bold text-white">
                Protokol Sinergi Ganda: <span className="text-cyan-300">deep-think</span> + <span className="text-emerald-300">unlazy</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Seluruh produk dalam ekosistem RIUPH dibangun dengan kepatuhan tanpa kompromi: dilarang keras meninggalkan kode setengah matang (// TODO), memotong tugas secara sepihak, atau menghasilkan jawaban generik. Setiap fitur diverifikasi secara nyata sebelum dideploy.
              </p>
            </div>

            <div className="shrink-0 flex items-center gap-3">
              <a
                href="https://github.com/renartacayle"
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-2"
              >
                <span>Inspeksi di GitHub</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};

export default AgySkillsHub;
