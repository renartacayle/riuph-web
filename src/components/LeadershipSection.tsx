import React from 'react';
import { 
  User, 
  Award, 
  BookOpen, 
  Code2, 
  CheckCircle2, 
  ExternalLink, 
  Mail, 
  GitBranch, 
  Globe,
  MapPin,
  ShieldCheck,
  BrainCircuit
} from 'lucide-react';
import { EXECUTIVE_PROFILE } from '../data/ecosystemData';

export const LeadershipSection: React.FC = () => {
  return (
    <section id="executive" className="py-16 sm:py-20 border-b border-slate-800 bg-obsidian-900/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="pb-8 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest">
            <User className="w-4 h-4" />
            <span>EXECUTIVE GOVERNANCE & ARCHITECT</span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Tentang Entitas RIUPH & Pimpinan Arsitektur
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-400 max-w-2xl">
            Di balik seluruh inovasi sistem web, platform multi-cabang, dan kecerdasan kuantitatif terdistribusi.
          </p>
        </div>

        {/* Profile Card & Credentials */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Executive Card */}
          <div className="lg:col-span-5 glass-panel p-6 sm:p-8 rounded-2xl border border-slate-700/80 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 via-indigo-600 to-emerald-400 p-0.5 shadow-xl shadow-cyan-950/80">
                <div className="w-full h-full bg-obsidian-950 rounded-[14px] flex items-center justify-center font-mono font-extrabold text-2xl text-cyan-300">
                  OH
                </div>
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-white">
                  {EXECUTIVE_PROFILE.name}
                </h3>
                <p className="text-xs font-mono text-cyan-400 font-medium">
                  {EXECUTIVE_PROFILE.alias}
                </p>
                <p className="text-xs text-slate-300 mt-1 font-medium">
                  {EXECUTIVE_PROFILE.role}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-slate-300 border-t border-b border-slate-800/80 py-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Entitas Developer: <strong className="text-white">{EXECUTIVE_PROFILE.developerEntity}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Akademik: <strong className="text-white">{EXECUTIVE_PROFILE.academicAffiliation}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>NIM Mahasiswa: <span className="font-mono text-cyan-300">{EXECUTIVE_PROFILE.nim}</span></span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Domisili: <span className="text-slate-300">{EXECUTIVE_PROFILE.location}</span></span>
              </div>
            </div>

            {/* IBM Certificate Callout */}
            <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-800/60">
              <div className="flex items-center justify-between text-xs font-mono font-bold text-indigo-300 mb-1">
                <span className="flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>Sertifikasi Resmi IBM</span>
                </span>
                <span className="text-[10px] bg-indigo-900/60 px-2 py-0.5 rounded text-indigo-200">
                  VERIFIED
                </span>
              </div>
              <div className="text-xs font-bold text-white mt-1">
                Exploratory Data Analysis for Machine Learning
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Penerbit: IBM via Coursera | ID: <span className="font-mono text-cyan-300">QNY0HX6GWAWE</span>
              </div>
            </div>

            {/* Social Links */}
            <div className="flex items-center gap-3 pt-2">
              <a
                href={EXECUTIVE_PROFILE.github}
                target="_blank"
                rel="noreferrer"
                className="flex-1 flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold rounded-lg bg-obsidian-900 hover:bg-slate-800 border border-slate-700 text-slate-200 transition-all"
              >
                <GitBranch className="w-4 h-4 text-cyan-400" />
                <span>GitHub renartacayle</span>
              </a>
              <a
                href={`mailto:${EXECUTIVE_PROFILE.email}`}
                className="flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-obsidian-950 transition-all"
              >
                <Mail className="w-4 h-4" />
                <span>Kontak</span>
              </a>
            </div>
          </div>

          {/* Vision & Methodology Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="glass-panel p-6 sm:p-8 rounded-2xl border border-slate-800 space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest">
                <BrainCircuit className="w-4 h-4" />
                <span>CORE ENGINEERING PHILOSOPHY</span>
              </div>
              <h4 className="text-xl font-bold text-white tracking-tight">
                Sinergi Dual-Core: Deep-Think & Unlazy Execution
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {EXECUTIVE_PROFILE.summary}
              </p>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Setiap modul sistem di bawah naungan <strong>RIUPH</strong> menolak keras penggunaan kode setengah matang, 
                mock fiktif, atau placeholder tertunda. Mulai dari formulasi fraksional deret waktu pasar hingga render denah vektor 
                SVG arsitektural 1:50, semuanya dibuktikan melalui pengujian empiris nyata (*Observable Verification Gates*).
              </p>

              <div className="pt-4 border-t border-slate-800/80">
                <div className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-3">
                  Kompetensi Inti Arsitektur:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
                  {EXECUTIVE_PROFILE.coreSkills.map((skill, sIdx) => (
                    <div key={sIdx} className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>{skill}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Multi-Branch Legal Entity Info */}
            <div className="p-6 rounded-2xl bg-obsidian-950/80 border border-slate-800 text-xs text-slate-400 space-y-2">
              <div className="font-mono text-cyan-300 font-bold text-xs uppercase">
                Legal & Developer Identity Notice:
              </div>
              <p>
                <strong>RIUPH</strong> terdaftar secara sah sebagai entitas akun developer Google Play Console dan 
                organisasi holding teknologi terpusat. Mengelola hak cipta, distribusi arsitektur Web PWA & Cloud Services, 
                serta relasi tenant multi-cabang terdistribusi.
              </p>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
