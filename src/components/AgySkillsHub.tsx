import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Terminal,
  Cpu,
  Zap,
  Sparkles,
  ShieldCheck,
  Layers,
  Code2,
  Check,
  Copy,
  ExternalLink,
  Smartphone,
  Microscope,
  Boxes,
  ArrowUpRight,
  X,
} from 'lucide-react';
import { AGY_SKILLS_DATA, AgySkill } from '../data/agySkillsData';
import { Reveal, SpotlightCard } from './Reveal';

type CategoryFilter =
  | 'Semua'
  | 'Cognitive'
  | 'Frontend/UX'
  | 'Security'
  | 'Domain Engine'
  | 'Mobile/Flutter'
  | 'Science'
  | 'Platform SDK';

const INITIAL_VISIBLE_COUNT = 9;

export const AgySkillsHub: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('Semua');
  const [selectedSkill, setSelectedSkill] = useState<AgySkill | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState<boolean>(false);

  useEffect(() => {
    if (!selectedSkill) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedSkill(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedSkill]);

  const categories: { label: CategoryFilter; icon: React.ReactNode; count: number }[] =
    useMemo(() => {
      return [
        { label: 'Semua', icon: <Boxes className="w-3.5 h-3.5" strokeWidth={1.75} />, count: AGY_SKILLS_DATA.length },
        {
          label: 'Cognitive',
          icon: <Cpu className="w-3.5 h-3.5" strokeWidth={1.75} />,
          count: AGY_SKILLS_DATA.filter((s) => s.category === 'Cognitive').length,
        },
        {
          label: 'Frontend/UX',
          icon: <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />,
          count: AGY_SKILLS_DATA.filter((s) => s.category === 'Frontend/UX').length,
        },
        {
          label: 'Security',
          icon: <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />,
          count: AGY_SKILLS_DATA.filter((s) => s.category === 'Security').length,
        },
        {
          label: 'Domain Engine',
          icon: <Zap className="w-3.5 h-3.5" strokeWidth={1.75} />,
          count: AGY_SKILLS_DATA.filter((s) => s.category === 'Domain Engine').length,
        },
        {
          label: 'Mobile/Flutter',
          icon: <Smartphone className="w-3.5 h-3.5" strokeWidth={1.75} />,
          count: AGY_SKILLS_DATA.filter((s) => s.category === 'Mobile/Flutter').length,
        },
        {
          label: 'Science',
          icon: <Microscope className="w-3.5 h-3.5" strokeWidth={1.75} />,
          count: AGY_SKILLS_DATA.filter((s) => s.category === 'Science').length,
        },
        {
          label: 'Platform SDK',
          icon: <Code2 className="w-3.5 h-3.5" strokeWidth={1.75} />,
          count: AGY_SKILLS_DATA.filter((s) => s.category === 'Platform SDK').length,
        },
      ];
    }, []);

  const filteredSkills = useMemo(() => {
    return AGY_SKILLS_DATA.filter((skill) => {
      const matchCategory = activeCategory === 'Semua' || skill.category === activeCategory;
      const query = searchQuery.toLowerCase().trim();
      if (!query) return matchCategory;

      const matchName = skill.name.toLowerCase().includes(query);
      const matchSummary = skill.summary.toLowerCase().includes(query);
      const matchDesc = skill.description.toLowerCase().includes(query);
      const matchExample = skill.example.toLowerCase().includes(query);
      const matchTags = skill.tags.some((t) => t.toLowerCase().includes(query));

      return matchCategory && (matchName || matchSummary || matchDesc || matchExample || matchTags);
    });
  }, [activeCategory, searchQuery]);

  const isFiltering = activeCategory !== 'Semua' || searchQuery.trim().length > 0;
  const visibleSkills =
    showAll || isFiltering ? filteredSkills : filteredSkills.slice(0, INITIAL_VISIBLE_COUNT);

  const handleCopyCommand = (skillName: string, id: string) => {
    const cmd = `/${skillName}`;
    navigator.clipboard.writeText(cmd);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  return (
    <section
      id="skills"
      className="py-24 sm:py-32 bg-[#07090E] border-b border-white/[0.07] relative"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between mb-12 gap-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/[0.04] text-teal-300 border border-white/[0.09] text-[11px] font-mono uppercase tracking-[0.16em]">
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>ANTIGRAVITY (AGY) SKILLS SUITE</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F6F9] tracking-[-0.03em] leading-[1.12]">
              Katalog Protokol &amp; Keahlian AI AGY
            </h2>
            <p className="text-sm text-[#9FB0C4] max-w-2xl leading-relaxed">
              Daftar terkurasi protokol sistem, penalaran{' '}
              <code className="px-1.5 py-0.5 rounded bg-white/[0.06] text-teal-300 font-mono text-xs border border-white/[0.08]">
                deep-think
              </code>
              , disiplin ketuntasan{' '}
              <code className="px-1.5 py-0.5 rounded bg-white/[0.06] text-teal-300 font-mono text-xs border border-white/[0.08]">
                unlazy
              </code>
              , dan rekayasa domain khusus yang menopang seluruh ekosistem RIUPH.
            </p>
          </div>

          {/* Tabular Metrics Strip */}
          <div className="grid grid-cols-3 divide-x divide-white/[0.08] rounded-2xl bg-[#0C0F14] border border-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] shrink-0">
            <div className="px-5 py-3.5 text-center">
              <div className="text-xl font-bold font-mono text-teal-300 tabular-nums">
                {AGY_SKILLS_DATA.length}
              </div>
              <div className="text-[11px] text-[#8E9CB0] mt-0.5">Total Skills</div>
            </div>
            <div className="px-5 py-3.5 text-center">
              <div className="text-xl font-bold font-mono text-[#F4F6F9] tabular-nums">100%</div>
              <div className="text-[11px] text-[#8E9CB0] mt-0.5">Zero Shortcut</div>
            </div>
            <div className="px-5 py-3.5 text-center">
              <div className="text-xl font-bold font-mono text-[#F4F6F9] tabular-nums">7</div>
              <div className="text-[11px] text-[#8E9CB0] mt-0.5">Kategori</div>
            </div>
          </div>
        </Reveal>

        {/* Filter & Search Bar */}
        <div className="space-y-4 mb-10">
          <div className="relative max-w-2xl">
            <Search
              className="w-4 h-4 text-[#7F8B9E] absolute left-4 top-1/2 -translate-y-1/2"
              strokeWidth={1.75}
            />
            <input
              id="agy-skill-search"
              name="skillSearch"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari skill (misal: unlazy, deep-think, web3, lcp, flutter, pdb)..."
              aria-label="Cari skill AGY"
              className="w-full pl-11 pr-20 py-3 bg-[#0C0F14] border border-white/[0.1] rounded-2xl text-sm text-[#F4F6F9] placeholder-[#6F7C8F] focus:outline-none focus:border-teal-400/60 transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-[#9FB0C4] hover:text-[#F4F6F9] px-2.5 py-1 rounded-lg bg-[#121720] border border-white/[0.08] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.label;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => setActiveCategory(cat.label)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 flex items-center gap-2 border cursor-pointer active:scale-[0.98] ${
                    isActive
                      ? 'bg-teal-400 text-[#06070A] border-teal-300 font-semibold'
                      : 'bg-[#0C0F14] hover:bg-[#121720] text-[#B8C1CE] border-white/[0.08] hover:border-white/[0.16]'
                  }`}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono tabular-nums ${
                      isActive
                        ? 'bg-[#06070A]/15 text-[#06070A] font-semibold'
                        : 'bg-white/[0.05] text-[#8E9CB0]'
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Counter */}
        <div className="flex items-center justify-between text-xs text-[#8E9CB0] mb-6 font-mono tabular-nums">
          <div>
            Menampilkan <span className="text-teal-300 font-semibold">{visibleSkills.length}</span>{' '}
            dari {filteredSkills.length} skill tersedia
          </div>
          {searchQuery && (
            <div>
              Filter: &ldquo;<span className="text-[#F4F6F9]">{searchQuery}</span>&rdquo;
            </div>
          )}
        </div>

        {/* Compact Scannable Skills Grid */}
        {visibleSkills.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-[#0C0F14] border border-white/[0.08] text-[#9FB0C4]">
            <Cpu className="w-8 h-8 text-[#657285] mx-auto mb-3" strokeWidth={1.65} />
            <p className="text-sm font-medium text-[#E6ECF5]">
              Tidak ada skill yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-xs text-[#7F8B9E] mt-1">
              Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleSkills.map((skill, idx) => {
              const isCopied = copiedId === skill.id;
              return (
                <Reveal key={skill.id} delayMs={Math.min(idx % 3, 2) * 50} className="flex">
                  <SpotlightCard className="w-full" innerClassName="p-5 sm:p-6">
                    {/* Top Row: Category & Badge */}
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-medium bg-teal-400/10 text-teal-300 border border-teal-400/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                        {skill.category}
                      </span>
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[#8E9CB0]">
                        {skill.badge}
                      </span>
                    </div>

                    {/* Skill Name & Copy Action */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <button
                        type="button"
                        onClick={() => setSelectedSkill(skill)}
                        className="text-left text-base sm:text-lg font-bold font-mono text-[#F4F6F9] hover:text-teal-300 transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <Terminal className="w-4 h-4 text-teal-400 shrink-0" strokeWidth={1.75} />
                        <span>/{skill.name}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyCommand(skill.name, skill.id)}
                        className="p-1.5 rounded-lg bg-[#121720] hover:bg-[#171E2A] border border-white/[0.09] text-[#9FB0C4] hover:text-[#F4F6F9] transition-colors cursor-pointer shrink-0"
                        title={`Salin command /${skill.name}`}
                        aria-label={`Salin command /${skill.name}`}
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" strokeWidth={2} />
                        ) : (
                          <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                        )}
                      </button>
                    </div>

                    {/* Crisp Summary */}
                    <p className="text-xs sm:text-sm text-[#B8C1CE] leading-relaxed line-clamp-3">
                      {skill.summary}
                    </p>

                    {/* Top 3 Tags */}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {skill.tags.slice(0, 3).map((tag, tagIdx) => (
                        <span
                          key={tagIdx}
                          className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.03] border border-white/[0.07] text-[#8E9CB0]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    {/* Bottom Action Bar */}
                    <div className="mt-auto pt-5 border-t border-white/[0.07] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedSkill(skill)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-300 hover:text-teal-200 transition-colors cursor-pointer"
                      >
                        <span>Detail &amp; Contoh</span>
                        <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <span className="text-[10px] font-mono text-[#6F7C8F]">
                        {isCopied ? 'Tersalin' : 'Klik untuk inspeksi'}
                      </span>
                    </div>
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        )}

        {/* Expand / Collapse Trigger */}
        {!isFiltering && filteredSkills.length > INITIAL_VISIBLE_COUNT && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="px-6 py-2.5 rounded-full bg-[#0C0F14] hover:bg-[#121720] border border-white/[0.11] hover:border-teal-400/40 text-xs font-mono text-[#E6ECF5] transition-all cursor-pointer active:scale-[0.98]"
            >
              {showAll
                ? `Ringkas Tampilan (${INITIAL_VISIBLE_COUNT} Skill Teratas)`
                : `Tampilkan Semua (${filteredSkills.length} Skill)`}
            </button>
          </div>
        )}

        {/* Global Protocol Adherence Banner */}
        <Reveal delayMs={100} className="mt-14">
          <SpotlightCard hoverLift={false} innerClassName="p-6 sm:p-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-3xl">
                <div className="flex items-center gap-2 text-teal-300 font-mono text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" strokeWidth={1.75} />
                  <span>STANDAR KETUNTASAN EKSEKUSI RIUPH</span>
                </div>
                <h3 className="font-display text-xl font-bold text-[#F4F6F9]">
                  Protokol Sinergi Ganda: <span className="text-teal-300">deep-think</span> +{' '}
                  <span className="text-emerald-300">unlazy</span>
                </h3>
                <p className="text-xs sm:text-sm text-[#9FB0C4] leading-relaxed">
                  Seluruh produk dalam ekosistem RIUPH dibangun dengan disiplin tanpa jalan pintas:
                  bebas placeholder <code className="font-mono text-[#D0DAE6]">// TODO</code>,
                  bebas potongan tugas sepihak, dan diverifikasi secara nyata sebelum deploy.
                </p>
              </div>

              <div className="shrink-0">
                <a
                  href="https://github.com/renartacayle"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2.5 pl-5 pr-2 py-2 rounded-full bg-teal-400 hover:bg-teal-300 text-[#06070A] font-semibold text-xs transition-all duration-300 cursor-pointer active:scale-[0.98]"
                >
                  <span>Inspeksi di GitHub</span>
                  <span className="w-6 h-6 rounded-full bg-[#06070A]/12 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ExternalLink className="w-3 h-3" strokeWidth={2} />
                  </span>
                </a>
              </div>
            </div>
          </SpotlightCard>
        </Reveal>
      </div>

      {/* Skill Detail Modal */}
      {selectedSkill && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="skill-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedSkill(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        >
          <div className="w-full max-w-2xl rounded-3xl p-1.5 bg-white/[0.03] border border-white/[0.1] shadow-[0_32px_90px_rgba(0,0,0,0.8)] animate-modal-in">
            <div className="rounded-[calc(1.5rem-6px)] bg-[#0C0F14] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] overflow-hidden">
              <div className="p-6 border-b border-white/[0.08] flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-medium bg-teal-400/10 text-teal-300 border border-teal-400/20">
                      {selectedSkill.category}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.04] border border-white/[0.08] text-[#8E9CB0]">
                      {selectedSkill.badge}
                    </span>
                  </div>
                  <h3
                    id="skill-modal-title"
                    className="font-mono text-xl sm:text-2xl font-bold text-[#F4F6F9] flex items-center gap-2"
                  >
                    <Terminal className="w-5 h-5 text-teal-400" strokeWidth={1.75} />
                    <span>/{selectedSkill.name}</span>
                  </h3>
                  <p className="text-sm text-[#B8C1CE]">{selectedSkill.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSkill(null)}
                  aria-label="Tutup detail skill"
                  className="p-2 rounded-full bg-[#121720] border border-white/[0.09] text-[#9FB0C4] hover:text-[#F4F6F9] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[65dvh] overflow-y-auto">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#7F8B9E] mb-1.5">
                    Mekanisme Kerja
                  </div>
                  <p className="text-sm text-[#D0DAE6] leading-relaxed bg-[#121720] p-4 rounded-2xl border border-white/[0.07]">
                    {selectedSkill.description}
                  </p>
                </div>

                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-teal-400 mb-1.5 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Contoh Nyata / Eksekusi (Exp)</span>
                  </div>
                  <p className="text-sm text-[#D0DAE6] leading-relaxed bg-[#090C11] p-4 rounded-2xl border border-teal-400/20 font-sans">
                    {selectedSkill.example}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {selectedSkill.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-white/[0.04] border border-white/[0.07] text-[#9FB0C4]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 sm:px-6 bg-[#090C11] border-t border-white/[0.08] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleCopyCommand(selectedSkill.name, selectedSkill.id)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#121720] hover:bg-[#171E2A] border border-white/[0.1] text-xs font-mono text-[#E6ECF5] transition-colors cursor-pointer"
                >
                  {copiedId === selectedSkill.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" strokeWidth={2} />
                      <span>Tersalin /{selectedSkill.name}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                      <span>Salin /{selectedSkill.name}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSkill(null)}
                  className="px-5 py-2 rounded-full bg-teal-400 hover:bg-teal-300 text-[#06070A] font-semibold text-xs transition-colors cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default AgySkillsHub;
