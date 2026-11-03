import React from 'react';
import { Building2, GitBranch, ExternalLink, Heart, ShieldCheck, Terminal } from 'lucide-react';
import { EXECUTIVE_PROFILE } from '../data/ecosystemData';

interface FooterProps {
  onOpenTerminal: () => void;
  setActiveTab: (tab: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenTerminal, setActiveTab }) => {
  return (
    <footer className="border-t border-slate-800 bg-obsidian-950 text-slate-400 py-12 text-xs font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-12 border-b border-slate-800/80">
          
          {/* Brand Info */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xl font-extrabold text-white tracking-wider">
                RIUPH
              </span>
              <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase bg-cyan-950 text-cyan-400 border border-cyan-800 rounded">
                HOLDING
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Atasan Manajemen Eksekutif & Pembuat Ekosistem Teknologi Web Online Terpadu Multi-Headquarters & Multi-Cabang.
            </p>
            <div className="text-[11px] text-slate-500 font-mono">
              Developer Entity: <strong className="text-slate-300">RIUPH</strong>
            </div>
          </div>

          {/* Navigasi Utama */}
          <div className="space-y-2">
            <div className="text-xs font-mono font-bold text-white uppercase tracking-wider">
              Navigasi Ekosistem
            </div>
            <ul className="space-y-1.5">
              <li>
                <button onClick={() => setActiveTab('overview')} className="hover:text-cyan-400 transition-colors">
                  Ringkasan Eksekutif
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('headquarters')} className="hover:text-cyan-400 transition-colors">
                  6 Divisi Headquarters
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('branches')} className="hover:text-cyan-400 transition-colors">
                  Matriks 16 Cabang
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('portals')} className="hover:text-cyan-400 transition-colors">
                  Aplikasi Web Publik
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('simulator')} className="hover:text-cyan-400 transition-colors">
                  Laboratorium Telemetri
                </button>
              </li>
            </ul>
          </div>

          {/* Web Apps Publik */}
          <div className="space-y-2">
            <div className="text-xs font-mono font-bold text-white uppercase tracking-wider">
              Live Cloud Applications
            </div>
            <ul className="space-y-1.5">
              <li>
                <a href="https://laundryhub.riuph.me" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-cyan-400">
                  <span>LaundryHub POS Cloud</span>
                  <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">Dev</span>
                  <ExternalLink className="w-3 h-3 text-slate-600" />
                </a>
              </li>
              <li>
                <a href="https://kostku.riuph.me" target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-cyan-400">
                  <span>KostKu Spatial Living</span>
                  <ExternalLink className="w-3 h-3 text-slate-600" />
                </a>
              </li>
              <li>
                <a href="https://vault.riuph.me" target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-cyan-400">
                  <span>Obsidian Vault Garden (Quartz)</span>
                  <ExternalLink className="w-3 h-3 text-slate-600" />
                </a>
              </li>
            </ul>
          </div>

          {/* Vercel & GitHub Status */}
          <div className="space-y-2.5">
            <div className="text-xs font-mono font-bold text-white uppercase tracking-wider">
              Infrastruktur & Cloud
            </div>
            <div className="p-3 rounded-xl bg-obsidian-900 border border-slate-800 text-[11px] font-mono space-y-1 text-slate-300">
              <div className="flex items-center justify-between">
                <span>Vercel Production:</span>
                <span className="text-emerald-400 font-bold">DEPLOYED</span>
              </div>
              <div className="flex items-center justify-between">
                <span>GitHub Team:</span>
                <span className="text-cyan-400">renartacayle</span>
              </div>
              <div className="flex items-center justify-between">
                <span>System Status:</span>
                <span className="text-emerald-400 font-bold">100% HEALTHY</span>
              </div>
            </div>

            <button
              onClick={onOpenTerminal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-obsidian-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-cyan-400 w-full justify-center transition-colors"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Buka Terminal Eksekutif</span>
            </button>
          </div>

        </div>

        {/* Bottom Strip */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500 font-mono">
          <div>
            &copy; {new Date().getFullYear()} RIUPH Ecosystem & Management Corporation. All rights reserved.
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <span>Dirancang & Dikembangkan oleh</span>
            <strong className="text-slate-200">{EXECUTIVE_PROFILE.name} ({EXECUTIVE_PROFILE.alias})</strong>
          </div>
        </div>

      </div>
    </footer>
  );
};
