import React, { useState } from 'react';
import { 
  Building2, 
  Terminal, 
  Layers, 
  ExternalLink, 
  Menu, 
  X, 
  Radio, 
  Sparkles,
  GitBranch,
  ShieldCheck
} from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenTerminal: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  activeTab, 
  setActiveTab, 
  onOpenTerminal 
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'overview', label: 'Ringkasan Eksekutif' },
    { id: 'headquarters', label: 'Divisi & HQ' },
    { id: 'branches', label: 'Multi-Cabang Matrix' },
    { id: 'portals', label: 'Web Portofolio' },
    { id: 'simulator', label: 'Live Telemetry' },
    { id: 'governance', label: 'Obsidian MOC' },
    { id: 'executive', label: 'About RIUPH' },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-obsidian-950/85 backdrop-blur-md">
      {/* Top Telemetry Strip */}
      <div className="hidden lg:flex items-center justify-between px-6 py-1.5 text-xs border-b border-slate-800/50 bg-obsidian-900/60 font-mono text-slate-400">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="font-semibold tracking-wider text-[11px]">RIUPH CENTRAL COMMAND: ONLINE</span>
          </div>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400">6 HEADQUARTERS ACTIVE</span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400">16 BRANCHES MONITORED</span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400">UPTIME: 99.98%</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-400">ENTITY: <strong className="text-cyan-400">RIUPH HOLDING CORP</strong></span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400">DEV LEAD: <strong className="text-slate-200">OSCAR H. WIJAYA</strong></span>
        </div>
      </div>

      {/* Main Nav */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('overview')}>
            <div className="relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-cyan-500/20 via-brand-600/10 to-indigo-600/20 border border-cyan-500/40 shadow-lg shadow-cyan-950/50 group">
              <Building2 className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-400 group-hover:scale-110 transition-transform duration-300" />
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 border-2 border-obsidian-950 rounded-full"></div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xl sm:text-2xl font-extrabold tracking-wider bg-gradient-to-r from-white via-cyan-200 to-cyan-400 bg-clip-text text-transparent">
                  RIUPH
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold tracking-widest uppercase bg-cyan-950/80 text-cyan-400 border border-cyan-800/60 rounded">
                  HOLDING
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-medium tracking-tight">
                Central Technology & Multi-Branch Management
              </p>
            </div>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs lg:text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-sm shadow-cyan-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden md:flex items-center gap-3">
            <button
              onClick={onOpenTerminal}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-lg bg-obsidian-900 hover:bg-obsidian-850 text-slate-300 border border-slate-700/60 hover:border-cyan-500/50 transition-all"
              title="Open RIUPH Interactive CLI Terminal"
            >
              <Terminal className="w-3.5 h-3.5 text-cyan-400" />
              <span>CLI [~/]</span>
            </button>

            <a
              href="https://antigravity-vault-sand.vercel.app"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-cyan-500 to-brand-600 hover:from-cyan-400 hover:to-brand-500 text-obsidian-950 shadow-md shadow-cyan-500/20 transition-all hover:scale-[1.02]"
            >
              <Radio className="w-3.5 h-3.5 text-obsidian-950 animate-pulse" />
              <span>Vault Garden</span>
              <ExternalLink className="w-3 h-3 text-obsidian-950" />
            </a>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={onOpenTerminal}
              className="p-2 rounded-lg bg-obsidian-900 border border-slate-700 text-slate-300"
              title="Open Terminal"
            >
              <Terminal className="w-4 h-4 text-cyan-400" />
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-800 bg-obsidian-950/95 px-4 pt-2 pb-6 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium ${
                activeTab === item.id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                  : 'text-slate-300 hover:bg-slate-800/60'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-4 border-t border-slate-800 flex flex-col gap-2">
            <a
              href="https://antigravity-vault-sand.vercel.app"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 w-full py-2.5 text-xs font-semibold rounded-lg bg-cyan-500 text-obsidian-950"
            >
              <Radio className="w-4 h-4" />
              <span>Buka Obsidian Vault Garden (Quartz)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
