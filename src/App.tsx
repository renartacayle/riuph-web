import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  Building2,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Cpu,
  Zap,
  MapPin,
  Terminal,
  ChevronRight,
  Home,
  Shirt,
  FileCheck2,
  FileSearch,
  BookOpen,
  Boxes,
  AlertTriangle,
  BarChart3,
} from 'lucide-react';
import { HEADQUARTERS_DATA } from './data/ecosystemData';
import { Headquarters } from './types';
import { ProjectDetailView } from './components/ProjectDetailView';
import { InteractiveTerminal } from './components/InteractiveTerminal';
import { AgySkillsHub } from './components/AgySkillsHub';
const DataMiningDashboard = lazy(() =>
  import('./components/DataMiningDashboard').then((m) => ({ default: m.DataMiningDashboard }))
);
import { Reveal, SpotlightCard } from './components/Reveal';
import { playCyberClick, playGlitchZap } from './utils/cyberAudio';

interface EcosystemTopologyItem {
  id: string;
  hqId: string;
  title: string;
  domain: string;
  url: string;
  category: string;
  status: 'online' | 'dev';
  badge?: string;
}

const TOPOLOGY_ITEMS: EcosystemTopologyItem[] = [
  {
    id: 'kostku',
    hqId: 'kostku',
    title: 'KostKu Enterprise',
    domain: 'kostku.riuph.me',
    url: 'https://kostku.riuph.me',
    category: 'PropTech 2D/3D',
    status: 'online',
  },
  {
    id: 'laundryhub',
    hqId: 'laundryhub',
    title: 'LaundryHub POS',
    domain: 'laundryhub.riuph.me',
    url: 'https://laundryhub.riuph.me',
    category: 'Retail POS & IoT',
    status: 'dev',
    badge: 'Dev',
  },
  {
    id: 'ats',
    hqId: 'hrd-ats',
    title: 'ATS Master HRD',
    domain: 'ats.riuph.me',
    url: 'https://ats.riuph.me',
    category: 'HRTech Zero-Storage',
    status: 'online',
  },
  {
    id: 'checker',
    hqId: 'dinuslib-ai',
    title: 'RIUPH Checker Suite',
    domain: 'checker.riuph.me',
    url: 'https://checker.riuph.me',
    category: 'EdTech Integrity',
    status: 'online',
  },
  {
    id: 'vault',
    hqId: 'vault-garden',
    title: 'Antigravity Vault & Quant',
    domain: 'vault.riuph.me',
    url: 'https://vault.riuph.me',
    category: 'Quartz & DRL Lab',
    status: 'online',
  },
];

const ARCHITECTURAL_PILLARS = [
  {
    index: '01',
    tag: 'MODEL EKONOMI MIKRO',
    metric: 'Rp 25 / nota',
    title: 'Zero-Abonemen & Demokratisasi Akses',
    description:
      'Menghapus beban langganan bulanan yang mencekik pelaku usaha mikro. Melalui skema bayar per transaksi riil pada LaundryHub dan 0% komisi pemilik di KostKu, UMKM dapat langsung bertumbuh tanpa biaya tetap awal.',
    icon: Zap,
  },
  {
    index: '02',
    tag: 'TELEMETRI & PERANGKAT KERAS',
    metric: 'ESP32 · ESC/POS',
    title: 'Konvergensi Hardware IoT & Software',
    description:
      'Aplikasi web tidak terisolasi di layar kaca. Ekosistem RIUPH menjembatani komputasi awan ke perangkat fisik nyata: relay mesin cuci komersial, sensor listrik kWh kamar, dan printer struk thermal Bluetooth.',
    icon: Cpu,
  },
  {
    index: '03',
    tag: 'KEAMANAN & PRIVASI DATA',
    metric: '100% Client-Side',
    title: 'Privasi Berbasis Client-Side First',
    description:
      'Kepercayaan pengguna adalah prasyarat utama. Utilitas publik seperti ATS Master HRD memproses parsing PDF/DOCX dan pembobotan kata kunci langsung di memori browser pengguna tanpa mengunggah salinan ke server.',
    icon: ShieldCheck,
  },
];

const NAV_SECTIONS = [
  { id: 'ecosystem', label: 'Ekosistem' },
  { id: 'pillars', label: 'Arsitektur' },
  { id: 'skills', label: 'Skills AGY' },
  { id: 'about', label: 'Entitas' },
];

export const App: React.FC = () => {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [selectedProject, setSelectedProject] = useState<Headquarters | null>(null);
  const [terminalOpen, setTerminalOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<string>('ecosystem');

  const navigateTo = (path: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const onPopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Cyberpunk & CRT Glitch State Controls (Persisted in localStorage)
  const [crtEnabled, setCrtEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('riuph_crt');
    return saved !== null ? saved === 'true' : true;
  });
  const [glitchEnabled, setGlitchEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('riuph_glitch');
    return saved !== null ? saved === 'true' : true;
  });
  const [audioEnabled, setAudioEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('riuph_audio');
    return saved !== null ? saved === 'true' : true;
  });

  useEffect(() => {
    localStorage.setItem('riuph_crt', String(crtEnabled));
  }, [crtEnabled]);

  useEffect(() => {
    localStorage.setItem('riuph_glitch', String(glitchEnabled));
  }, [glitchEnabled]);

  useEffect(() => {
    localStorage.setItem('riuph_audio', String(audioEnabled));
  }, [audioEnabled]);

  const getHqById = (id: string) => HEADQUARTERS_DATA.find((h) => h.id === id);

  // Global Cmd/Ctrl + K shortcut to toggle CLI terminal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setTerminalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Active section spy for floating nav pill
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const sectionIds = NAV_SECTIONS.map((s) => s.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0 && visible[0].target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleMobileNavClick = () => {
    setMobileMenuOpen(false);
  };

  if (currentPath.startsWith('/datamining')) {
    return (
      <Suspense
        fallback={
          <div className="min-h-[100dvh] bg-[#FBFBFA] text-[#161615] flex items-center justify-center font-mono text-xs">
            Memuat KostKu Risk Intelligence...
          </div>
        }
      >
        <DataMiningDashboard onBackHome={() => navigateTo('/')} />
      </Suspense>
    );
  }

  return (
    <div className={`min-h-[100dvh] bg-[#050811] text-[#E6ECF5] flex flex-col font-sans selection:bg-cyan-400 selection:text-[#050811] ${crtEnabled ? 'cyber-grid-floor' : 'bg-architectural-grid'} relative`}>
      {/* Subtle fixed noise grain overlay */}
      <div className="noise-overlay" aria-hidden="true" />

      {/* CRT Scanlines, Vignette, & Phosphor Beam FX */}
      {crtEnabled && (
        <>
          <div className="crt-scanlines" aria-hidden="true" />
          <div className="crt-vignette" aria-hidden="true" />
          <div className="crt-beam" aria-hidden="true" />
        </>
      )}

      {/* Top Cyberpunk Telemetry HUD Bar */}
      <aside aria-label="Cyberpunk HUD Telemetry" className="relative z-50 bg-[#070b14]/95 border-b border-cyan-500/25 px-4 py-1.5 text-[11px] font-mono text-cyan-400/90 shadow-[0_2px_20px_rgba(0,240,255,0.12)]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400" />
            </span>
            <span className="font-bold tracking-wider text-cyan-300">
              [NODE: RIUPH-CYBER-01]
            </span>
            <span className="hidden sm:inline text-white/20">|</span>
            <span className="hidden sm:inline text-slate-400">
              SYS_PROTOCOL: NEURAL_MESH_v4.2
            </span>
            <span className="hidden md:inline text-white/20">|</span>
            <span className="hidden md:inline text-fuchsia-400">
              SEC_CIPHER: 4096-BIT QUANTUM
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playCyberClick(audioEnabled);
                setCrtEnabled((prev) => !prev);
              }}
              className={`px-2.5 py-0.5 rounded text-[10px] font-semibold border transition-all cursor-pointer ${
                crtEnabled
                  ? 'border-cyan-400/60 bg-cyan-950/60 text-cyan-300 shadow-[0_0_10px_rgba(0,240,255,0.3)]'
                  : 'border-white/10 bg-white/[0.04] text-slate-400 hover:text-white'
              }`}
            >
              CRT FX: {crtEnabled ? 'ON ⚡' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => {
                playGlitchZap(audioEnabled);
                setGlitchEnabled((prev) => !prev);
              }}
              className={`px-2.5 py-0.5 rounded text-[10px] font-semibold border transition-all cursor-pointer ${
                glitchEnabled
                  ? 'border-fuchsia-400/60 bg-fuchsia-950/60 text-fuchsia-300 shadow-[0_0_10px_rgba(255,0,127,0.3)]'
                  : 'border-white/10 bg-white/[0.04] text-slate-400 hover:text-white'
              }`}
            >
              GLITCH: {glitchEnabled ? 'ON 🔴' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => {
                const nextState = !audioEnabled;
                setAudioEnabled(nextState);
                if (nextState) playCyberClick(true);
              }}
              className={`px-2.5 py-0.5 rounded text-[10px] font-semibold border transition-all cursor-pointer ${
                audioEnabled
                  ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-300 shadow-[0_0_10px_rgba(0,255,102,0.3)]'
                  : 'border-white/10 bg-white/[0.04] text-slate-400 hover:text-white'
              }`}
            >
              {audioEnabled ? 'SFX 🔊' : 'MUTE 🔇'}
            </button>
          </div>
        </div>
      </aside>

      {/* Accessible Skip-to-Content Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-teal-400 focus:text-[#06070A] focus:font-semibold focus:text-xs"
      >
        Langsung ke konten utama
      </a>

      {/* ======================================================== */}
      {/* 1. FLOATING FLUID ISLAND HEADER */}
      {/* ======================================================== */}
      <header className="sticky top-3 z-40 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="rounded-2xl md:rounded-full bg-[#0C0F14]/85 backdrop-blur-xl border border-white/[0.09] shadow-[0_14px_40px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] px-4 sm:px-5 h-16 flex items-center justify-between gap-4">
            {/* Brand Mark */}
            <a
              href="#"
              className="flex items-center gap-3 group cursor-pointer shrink-0"
              aria-label="RIUPH HOLDING — Beranda"
            >
              <div className="w-9 h-9 rounded-xl bg-[#121720] border border-white/[0.1] flex items-center justify-center text-teal-400 group-hover:border-teal-400/40 transition-colors duration-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                <svg
                  className="w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="12 2 2 7 12 12 22 7 12 2" />
                  <polyline points="2 17 12 22 22 17" />
                  <polyline points="2 12 12 17 22 12" />
                </svg>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold tracking-tight text-base text-[#F4F6F9]">
                  RIUPH
                </span>
                <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-[0.16em] px-2 py-0.5 rounded-md bg-white/[0.04] text-[#9FB0C4] border border-white/[0.08]">
                  HOLDING
                </span>
              </div>
            </a>

            {/* Desktop Navigation Links */}
            <nav
              aria-label="Navigasi utama"
              className="hidden md:flex items-center gap-1 text-[13px] font-medium"
            >
              {NAV_SECTIONS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`px-3.5 py-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-white/[0.08] text-[#F4F6F9] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                        : 'text-[#9FB0C4] hover:text-[#F4F6F9] hover:bg-white/[0.04]'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
              <a
                href="/datamining"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/datamining');
                }}
                className="px-3.5 py-1.5 rounded-full text-teal-300 hover:text-teal-200 hover:bg-teal-400/10 transition-all duration-200 cursor-pointer flex items-center gap-1.5"
              >
                <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Data Mining</span>
              </a>
              <a
                href="/contact"
                className="px-3.5 py-1.5 rounded-full text-[#9FB0C4] hover:text-[#F4F6F9] hover:bg-white/[0.04] transition-all duration-200 cursor-pointer"
              >
                Kontak
              </a>
            </nav>

            {/* Right Actions + Mobile Toggle */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setTerminalOpen(true)}
                data-fox-notif="true"
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#121720] border border-white/[0.1] hover:border-teal-400/40 text-[#D0DAE6] hover:text-[#F4F6F9] text-xs font-mono transition-all duration-200 cursor-pointer active:scale-[0.98]"
                title="Buka Terminal CLI RIUPH (Ctrl+K)"
              >
                <Terminal className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                <span>CLI</span>
                <kbd className="hidden lg:inline-block text-[10px] px-1.5 py-0.5 rounded bg-white/[0.05] text-[#8E9CB0] border border-white/[0.07]">
                  ⌘K
                </kbd>
              </button>

              <a
                href="#ecosystem"
                className="group hidden sm:inline-flex items-center gap-2.5 pl-4 pr-1.5 py-1.5 rounded-full bg-teal-400 hover:bg-teal-300 text-[#06070A] font-semibold text-xs tracking-wide transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer active:scale-[0.98]"
              >
                <span>Jelajahi</span>
                <span className="w-6 h-6 rounded-full bg-[#06070A]/12 flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                </span>
              </a>

              {/* Morphing 2-bar Hamburger Button (< md) */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                className="md:hidden relative w-10 h-10 rounded-full bg-[#121720] border border-white/[0.1] flex items-center justify-center text-[#E6ECF5] hover:border-teal-400/40 transition-colors cursor-pointer"
              >
                <span className="sr-only">Menu</span>
                <span
                  className={`absolute w-4 h-[1.5px] bg-current rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                    mobileMenuOpen ? 'rotate-45 translate-y-0' : '-translate-y-1.5'
                  }`}
                />
                <span
                  className={`absolute w-4 h-[1.5px] bg-current rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                    mobileMenuOpen ? '-rotate-45 translate-y-0' : 'translate-y-1.5'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Mobile Drawer Panel */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-2 rounded-2xl bg-[#0C0F14]/95 backdrop-blur-xl border border-white/[0.1] shadow-[0_24px_60px_rgba(0,0,0,0.75)] p-3 space-y-1 animate-modal-in">
              {NAV_SECTIONS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={handleMobileNavClick}
                  className={`block px-4 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    activeSection === item.id
                      ? 'bg-teal-400/10 text-teal-300 border border-teal-400/20'
                      : 'text-[#B8C1CE] hover:bg-white/[0.05] hover:text-[#F4F6F9]'
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <a
                href="/datamining"
                onClick={(e) => {
                  e.preventDefault();
                  handleMobileNavClick();
                  navigateTo('/datamining');
                }}
                className="block px-4 py-2.5 rounded-xl text-sm font-medium text-teal-300 hover:bg-teal-400/10 transition-colors cursor-pointer"
              >
                Data Mining Risk AI (/datamining)
              </a>
              <a
                href="/contact"
                onClick={handleMobileNavClick}
                className="block px-4 py-2.5 rounded-xl text-sm font-medium text-[#B8C1CE] hover:bg-white/[0.05] hover:text-[#F4F6F9] transition-colors cursor-pointer"
              >
                Kontak
              </a>
              <div className="pt-2 mt-2 border-t border-white/[0.08] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setTerminalOpen(true);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#121720] border border-white/[0.1] text-[#E6ECF5] font-mono text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                  <span>Buka Terminal CLI</span>
                </button>
                <a
                  href="#ecosystem"
                  onClick={handleMobileNavClick}
                  className="py-2.5 px-4 rounded-xl bg-teal-400 text-[#06070A] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Produk</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                </a>
              </div>
            </div>
          )}
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* ======================================================== */}
        {/* 2. EDITORIAL ASYMMETRIC SPLIT HERO */}
        {/* ======================================================== */}
        <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 lg:min-h-[84dvh] lg:flex lg:items-center overflow-hidden bg-ambient-glow border-b border-white/[0.07]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left 7 Cols: Editorial Typography & Inline Telemetry */}
              <div className="lg:col-span-7 space-y-7 animate-fade-up">
                {/* Status Eyebrow */}
                <div
                  data-fox-notif="true"
                  className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#0C0F14] border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] text-[11px] font-mono"
                >
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                  </span>
                  <span className="text-[#8E9CB0] tracking-wider uppercase">
                    RIUPH CENTRAL COMMAND
                  </span>
                  <span className="text-white/20">·</span>
                  <span className="text-teal-300 font-medium">
                    Multi-Tenant Web &amp; IoT Systems
                  </span>
                </div>

                {/* Display H1 with Cyberpunk Glitch & Chromatic Aberration */}
                <h1
                  data-text="Arsitektur Induk untuk Otomasi Digital & Sistem Bisnis Riil."
                  className={`font-display text-4xl sm:text-5xl lg:text-[3.65rem] font-bold tracking-[-0.035em] leading-[1.06] text-[#F4F6F9] [text-wrap:balance] ${
                    glitchEnabled ? 'glitch-text' : ''
                  }`}
                >
                  Arsitektur Induk untuk{' '}
                  <span className="bg-gradient-to-r from-[#00f0ff] via-[#ff007f] to-[#00ff66] bg-clip-text text-transparent cyber-glow-cyan">
                    Otomasi Digital &amp; Sistem Bisnis Riil.
                  </span>
                </h1>

                {/* Value Proposition */}
                <p className="text-base sm:text-lg text-[#B8C1CE] max-w-[54ch] leading-relaxed">
                  <strong className="text-[#F4F6F9] font-semibold">RIUPH</strong> menyatukan
                  rekayasa perangkat lunak SaaS, telemetri perangkat keras IoT ritel, mesin
                  analisis dokumen client-side, dan riset kuantitatif ke dalam satu infrastruktur
                  operasional terukur.
                </p>

                {/* Primary CTA Cluster */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#ecosystem"
                    className="group inline-flex items-center gap-3 pl-6 pr-2 py-2.5 rounded-full bg-teal-400 hover:bg-teal-300 text-[#06070A] font-semibold text-sm tracking-wide transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer active:scale-[0.98]"
                  >
                    <span>Akses Ekosistem Produk</span>
                    <span className="w-8 h-8 rounded-full bg-[#06070A]/12 flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
                    </span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setTerminalOpen(true)}
                    className="inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-[#0C0F14] hover:bg-[#121720] text-[#E6ECF5] border border-white/[0.11] hover:border-teal-400/40 font-medium text-sm transition-all duration-300 cursor-pointer active:scale-[0.98]"
                  >
                    <Terminal className="w-4 h-4 text-teal-400" strokeWidth={1.75} />
                    <span>Buka CLI</span>
                    <kbd className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] text-[#8E9CB0] border border-white/[0.08]">
                      ⌘K
                    </kbd>
                  </button>

                  <a
                    href="#about"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#9FB0C4] hover:text-teal-300 transition-colors cursor-pointer"
                  >
                    <span>Profil Entitas</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </a>
                </div>

                {/* Inline Tabular Telemetry Strip */}
                <div className="pt-8 mt-4 border-t border-white/[0.08] grid grid-cols-2 sm:grid-cols-4 gap-y-5 sm:gap-y-0 sm:divide-x sm:divide-white/[0.08]">
                  <div className="sm:pr-5">
                    <div className="font-mono text-2xl font-bold text-[#F4F6F9] tabular-nums">
                      5+
                    </div>
                    <div className="text-xs text-[#8E9CB0] mt-1">Platform Vertikal Aktif</div>
                  </div>
                  <div className="sm:px-5">
                    <div className="font-mono text-2xl font-bold text-teal-300 tabular-nums">
                      Rp 25
                    </div>
                    <div className="text-xs text-[#8E9CB0] mt-1">POS Transaksi / Nota</div>
                  </div>
                  <div className="sm:px-5">
                    <div className="font-mono text-2xl font-bold text-[#F4F6F9] tabular-nums">
                      1:50
                    </div>
                    <div className="text-xs text-[#8E9CB0] mt-1">Skala Denah PropTech SVG</div>
                  </div>
                  <div className="sm:pl-5">
                    <div className="font-mono text-2xl font-bold text-teal-300 tabular-nums">
                      100%
                    </div>
                    <div className="text-xs text-[#8E9CB0] mt-1">Client-Side Zero Storage</div>
                  </div>
                </div>
              </div>

              {/* Right 5 Cols: Machined Double-Bezel Live Ecosystem Console */}
              <div className="lg:col-span-5">
                <SpotlightCard hoverLift={false} innerClassName="p-5 sm:p-6">
                  {/* Console Header */}
                  <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#8E9CB0]">
                        ECOSYSTEM TOPOLOGY
                      </div>
                      <div className="text-sm font-display font-semibold text-[#F4F6F9] mt-0.5">
                        Portal Aktif &amp; Status Layanan
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.08] font-mono text-[11px] text-emerald-300 tabular-nums">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      99.98%
                    </span>
                  </div>

                  {/* Interactive Portal Rows */}
                  <div className="divide-y divide-white/[0.06] my-2">
                    {TOPOLOGY_ITEMS.map((item) => {
                      const hq = getHqById(item.hqId);
                      return (
                        <div
                          key={item.id}
                          className="py-3 flex items-center justify-between gap-3 group"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedProject(hq || null)}
                            className="flex-1 text-left flex items-center gap-3 min-w-0 cursor-pointer rounded-lg py-1 -mx-1.5 px-1.5 hover:bg-white/[0.03] transition-colors"
                            title={`Inspeksi arsitektur ${item.title}`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                item.status === 'dev'
                                  ? 'bg-amber-400'
                                  : 'bg-emerald-400'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-[#F4F6F9] group-hover:text-teal-300 transition-colors truncate">
                                  {item.title}
                                </span>
                                {item.badge && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-amber-500/15 text-amber-300 border border-amber-400/30 shrink-0">
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-mono text-[#7F8B9E] truncate">
                                {item.domain} · {item.category}
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setSelectedProject(hq || null)}
                              className="px-2.5 py-1 rounded-lg bg-[#121720] hover:bg-[#171E2A] border border-white/[0.08] hover:border-teal-400/35 text-[11px] font-mono text-[#B8C1CE] hover:text-teal-300 transition-colors cursor-pointer"
                            >
                              Spec
                            </button>
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Buka ${item.title}`}
                              className="p-1.5 rounded-lg bg-[#121720] hover:bg-teal-400 border border-white/[0.08] hover:border-teal-400 text-[#9FB0C4] hover:text-[#06070A] transition-colors cursor-pointer"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Console Footer */}
                  <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#7F8B9E]">
                    <span>Lead: Renarta Caylen</span>
                    <button
                      type="button"
                      onClick={() => setTerminalOpen(true)}
                      className="text-teal-400 hover:text-teal-300 inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <span>riuph --status</span>
                      <ChevronRight className="w-3 h-3" strokeWidth={1.75} />
                    </button>
                  </div>
                </SpotlightCard>
              </div>
            </div>
          </div>
        </section>

        {/* ======================================================== */}
        {/* 3. ASYMMETRICAL BENTO PRODUCT ECOSYSTEM */}
        {/* ======================================================== */}
        <section
          id="ecosystem"
          className="py-24 sm:py-32 bg-[#080A0F] border-b border-white/[0.07] relative"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-teal-400 mb-3 font-medium">
                  PORTOFOLIO SOLUSI RIUPH
                </div>
                <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[#F4F6F9] tracking-[-0.03em] leading-[1.12] [text-wrap:balance]">
                  Ekosistem Produk &amp; Layanan Terpadu
                </h2>
              </div>
              <p className="text-sm text-[#9FB0C4] max-w-md leading-relaxed">
                Dibangun khusus untuk memecahkan hambatan operasional nyata di sektor hunian kos,
                ritel laundry, seleksi kerja ATS, hingga verifikasi naskah akademik.
              </p>
            </Reveal>

            {/* 12-Column Asymmetrical Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* PRODUCT 1: KOSTKU (Featured 7 cols) */}
              <Reveal className="md:col-span-7 flex">
                <SpotlightCard className="w-full" innerClassName="p-6 sm:p-8">
                  {/* Decorative Blueprint Vector Accent (1:50 schematic nod) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-6 -right-6 w-52 h-52 opacity-[0.07] text-teal-300"
                  >
                    <svg viewBox="0 0 160 160" fill="none" stroke="currentColor" strokeWidth="1">
                      <rect x="16" y="16" width="128" height="128" rx="4" />
                      <line x1="16" y1="68" x2="96" y2="68" />
                      <line x1="96" y1="16" x2="96" y2="144" />
                      <rect x="28" y="28" width="44" height="24" rx="2" />
                      <rect x="108" y="28" width="24" height="56" rx="2" />
                      <circle cx="58" cy="106" r="18" strokeDasharray="3 3" />
                    </svg>
                  </div>

                  <div className="flex items-center justify-between gap-3 mb-5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-white/[0.04] text-[#D0DAE6] border border-white/[0.08]">
                      <Home className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                      PROPTECH &amp; PROPERTY
                    </span>
                    <span className="text-xs font-mono text-[#7F8B9E]">kostku.riuph.me</span>
                  </div>

                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-2xl font-bold text-[#F4F6F9] tracking-tight">
                      KostKu Enterprise
                    </h3>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      Live Production
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#D0DAE6] font-medium mt-1">
                    Platform Manajemen Hunian &amp; Kos Pintar (0% Komisi Pemilik)
                  </p>

                  <p className="mt-4 text-sm text-[#9FB0C4] leading-relaxed max-w-[58ch]">
                    Pusat kendali hunian modern dengan denah arsitektur interaktif Pure SVG skala
                    1:50 (&lt; 15 KB), visualisasi cutaway 3D Three.js, kalkulasi pembagian kWh
                    utilitas listrik presisi, dan pengiriman invoice via WhatsApp.
                  </p>

                  <div className="mt-6 pt-5 border-t border-white/[0.07] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#C8D2DF]">
                    <div className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-4 h-4 text-teal-400 shrink-0 mt-0.5"
                        strokeWidth={1.75}
                      />
                      <span>Denah kamar SVG 1:50 interaktif</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-4 h-4 text-teal-400 shrink-0 mt-0.5"
                        strokeWidth={1.75}
                      />
                      <span>Automated WhatsApp invoice</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-4 h-4 text-teal-400 shrink-0 mt-0.5"
                        strokeWidth={1.75}
                      />
                      <span>Tembalang, Pleburan, Sekaran</span>
                    </div>
                  </div>

                  {/* Bottom-Aligned CTA Row */}
                  <div className="mt-auto pt-7 flex flex-wrap items-center gap-2.5">
                    <a
                      href="https://kostku.riuph.me"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex-1 sm:flex-initial inline-flex items-center justify-center gap-2.5 pl-5 pr-2 py-2 rounded-full bg-teal-400 hover:bg-teal-300 text-[#06070A] font-semibold text-xs transition-all duration-300 cursor-pointer active:scale-[0.98]"
                    >
                      <span>Buka Portal KostKu</span>
                      <span className="w-6 h-6 rounded-full bg-[#06070A]/12 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <ExternalLink className="w-3 h-3" strokeWidth={2} />
                      </span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelectedProject(getHqById('kostku') || null)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#121720] hover:bg-[#171E2A] border border-white/[0.1] hover:border-teal-400/40 text-[#D0DAE6] hover:text-[#F4F6F9] text-xs font-mono transition-colors cursor-pointer active:scale-[0.98]"
                      title="Lihat Blueprint Arsitektur"
                    >
                      <Cpu className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                      <span>Arsitektur</span>
                    </button>
                    <a
                      href="/datamining"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo('/datamining');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-teal-500/10 hover:bg-teal-500/20 border border-teal-400/35 text-teal-300 hover:text-teal-200 text-xs font-mono transition-colors cursor-pointer active:scale-[0.98]"
                      title="Buka Dashboard Risk Intelligence KostKu"
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                      <span>Risk AI</span>
                    </a>
                  </div>
                </SpotlightCard>
              </Reveal>

              {/* PRODUCT 2: LAUNDRYHUB (5 cols, preserving Dev Status) */}
              <Reveal delayMs={60} className="md:col-span-5 flex">
                <SpotlightCard className="w-full" innerClassName="p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-white/[0.04] text-[#D0DAE6] border border-white/[0.08]">
                      <Shirt className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                      RETAIL POS &amp; IOT
                    </span>
                    <span className="text-xs font-mono text-[#7F8B9E]">laundryhub.riuph.me</span>
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="font-display text-xl font-bold text-[#F4F6F9] tracking-tight">
                      LAUNDRYHUB POS
                    </h3>
                    <span
                      data-fox-notif="true"
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      Masih Dalam Pengembangan
                    </span>
                  </div>
                  <p className="text-xs text-[#D0DAE6] font-medium mt-1">
                    Aplikasi Kasir Laundry #1 Tanpa Abonemen
                  </p>

                  {/* Preserved Development Status Notice */}
                  <div className="mt-4 p-3 rounded-xl bg-amber-500/[0.07] border border-amber-400/25 flex items-start gap-2.5 text-xs text-amber-200/90 leading-relaxed">
                    <AlertTriangle
                      className="w-4 h-4 text-amber-400 shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <div>
                      <span className="font-semibold text-amber-300">Status Pengembangan:</span>{' '}
                      Modul POS &amp; integrasi mesin IoT LaundryHub saat ini masih dalam tahap
                      pengerjaan &amp; pengujian aktif.
                    </div>
                  </div>

                  <p className="mt-3.5 text-xs sm:text-sm text-[#9FB0C4] leading-relaxed">
                    Operasional ritel laundry modern hanya{' '}
                    <span className="font-mono text-[#F4F6F9] tabular-nums">Rp 25/nota</span>{' '}
                    tanpa biaya bulanan. Terhubung ke printer thermal Bluetooth ESC/POS dan relay
                    IoT mesin cuci.
                  </p>

                  <div className="mt-5 pt-4 border-t border-white/[0.07] space-y-2 text-xs text-[#C8D2DF]">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" strokeWidth={1.75} />
                      <span>Rp 25/nota (Bebas biaya bulanan)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" strokeWidth={1.75} />
                      <span>Cetak thermal ESC/POS Bluetooth &amp; Controller IoT</span>
                    </div>
                  </div>

                  <div className="mt-auto pt-6 flex items-center gap-2">
                    <a
                      href="https://laundryhub.riuph.me"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2.5 px-4 rounded-full bg-[#121720] hover:bg-[#171E2A] border border-amber-400/35 hover:border-amber-300/60 text-amber-200 font-semibold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
                    >
                      <span>Buka LaundryHub (Dalam Pengembangan)</span>
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelectedProject(getHqById('laundryhub') || null)}
                      className="p-2.5 rounded-full bg-[#121720] hover:bg-[#171E2A] border border-white/[0.1] hover:border-teal-400/40 text-[#D0DAE6] hover:text-teal-300 transition-colors cursor-pointer"
                      title="Lihat Blueprint Arsitektur"
                      aria-label="Lihat Blueprint Arsitektur LaundryHub"
                    >
                      <Cpu className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </SpotlightCard>
              </Reveal>

              {/* PRODUCT 3: ATS MASTER HRD (4 cols) */}
              <Reveal delayMs={100} className="md:col-span-4 flex">
                <SpotlightCard className="w-full" innerClassName="p-6">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-white/[0.04] text-[#D0DAE6] border border-white/[0.08]">
                      <FileSearch className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                      HRTECH
                    </span>
                    <span className="text-xs font-mono text-[#7F8B9E]">ats.riuph.me</span>
                  </div>

                  <h3 className="font-display text-xl font-bold text-[#F4F6F9] tracking-tight">
                    ATS Master HRD
                  </h3>
                  <p className="text-xs text-[#D0DAE6] font-medium mt-1">
                    Simulator Skor CV ATS Berstandar Global
                  </p>

                  <p className="mt-3.5 text-xs sm:text-sm text-[#9FB0C4] leading-relaxed">
                    Simulasi kelolosan screening resume terhadap parser ATS modern (Workday,
                    Greenhouse, Taleo, Glints) dengan privasi 100% lokal di browser tanpa database.
                  </p>

                  <div className="mt-5 pt-4 border-t border-white/[0.07] space-y-2 text-xs text-[#C8D2DF]">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" strokeWidth={1.75} />
                      <span>Zero Storage Guarantee (100% lokal)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" strokeWidth={1.75} />
                      <span>Audit kata kunci &amp; Google XYZ seketika</span>
                    </div>
                  </div>

                  <div className="mt-auto pt-6 flex items-center gap-2">
                    <a
                      href="https://ats.riuph.me"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2.5 px-4 rounded-full bg-[#121720] hover:bg-teal-400 border border-white/[0.12] hover:border-teal-400 text-[#F4F6F9] hover:text-[#06070A] font-semibold text-xs transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
                    >
                      <span>Uji Skor CV Gratis</span>
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelectedProject(getHqById('hrd-ats') || null)}
                      className="p-2.5 rounded-full bg-[#121720] hover:bg-[#171E2A] border border-white/[0.1] hover:border-teal-400/40 text-[#D0DAE6] hover:text-teal-300 transition-colors cursor-pointer"
                      title="Lihat Blueprint Arsitektur"
                      aria-label="Lihat Blueprint Arsitektur ATS Master HRD"
                    >
                      <Cpu className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </SpotlightCard>
              </Reveal>

              {/* PRODUCT 4: RIUPH CHECKER (4 cols) */}
              <Reveal delayMs={150} className="md:col-span-4 flex">
                <SpotlightCard className="w-full" innerClassName="p-6">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-white/[0.04] text-[#D0DAE6] border border-white/[0.08]">
                      <FileCheck2 className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                      EDTECH &amp; INTEGRITY
                    </span>
                    <span className="text-xs font-mono text-[#7F8B9E]">checker.riuph.me</span>
                  </div>

                  <h3 className="font-display text-xl font-bold text-[#F4F6F9] tracking-tight">
                    RIUPH Checker
                  </h3>
                  <p className="text-xs text-[#D0DAE6] font-medium mt-1">
                    Universal Academic &amp; AI Integrity Engine
                  </p>

                  <p className="mt-3.5 text-xs sm:text-sm text-[#9FB0C4] leading-relaxed">
                    Engine verifikasi orisinalitas naskah skripsi dan karya ilmiah dengan replikasi
                    ambang batas Turnitin/DinusLib serta deteksi teks generatif untuk pra-sidang.
                  </p>

                  <div className="mt-5 pt-4 border-t border-white/[0.07] space-y-2 text-xs text-[#C8D2DF]">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" strokeWidth={1.75} />
                      <span>Kalibrasi standar kampus Indonesia</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" strokeWidth={1.75} />
                      <span>Engine parafrase ilmiah Metode 4S</span>
                    </div>
                  </div>

                  <div className="mt-auto pt-6 flex items-center gap-2">
                    <a
                      href="https://checker.riuph.me"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2.5 px-4 rounded-full bg-[#121720] hover:bg-teal-400 border border-white/[0.12] hover:border-teal-400 text-[#F4F6F9] hover:text-[#06070A] font-semibold text-xs transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
                    >
                      <span>Buka RIUPH Checker</span>
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelectedProject(getHqById('dinuslib-ai') || null)}
                      className="p-2.5 rounded-full bg-[#121720] hover:bg-[#171E2A] border border-white/[0.1] hover:border-teal-400/40 text-[#D0DAE6] hover:text-teal-300 transition-colors cursor-pointer"
                      title="Lihat Blueprint Arsitektur"
                      aria-label="Lihat Blueprint Arsitektur RIUPH Checker"
                    >
                      <Cpu className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </SpotlightCard>
              </Reveal>

              {/* PRODUCT 5: ANTIGRAVITY VAULT & QUANT (4 cols) */}
              <Reveal delayMs={200} className="md:col-span-4 flex">
                <SpotlightCard className="w-full" innerClassName="p-6">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-white/[0.04] text-[#D0DAE6] border border-white/[0.08]">
                      <BookOpen className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                      RESEARCH &amp; QUANT
                    </span>
                    <span className="text-xs font-mono text-[#7F8B9E]">vault.riuph.me</span>
                  </div>

                  <h3 className="font-display text-xl font-bold text-[#F4F6F9] tracking-tight">
                    Antigravity Vault &amp; Quant
                  </h3>
                  <p className="text-xs text-[#D0DAE6] font-medium mt-1">
                    Obsidian Digital Garden &amp; Riset FinTech
                  </p>

                  <p className="mt-3.5 text-xs sm:text-sm text-[#9FB0C4] leading-relaxed">
                    Repositori pengetahuan berbasis Quartz 4.0 memuat Master MOC serta dokumentasi
                    empiris riset Deep RL XAUUSD (Gen-16 s/d Gen-34, FracDiff, &amp; MT5 Bridge).
                  </p>

                  <div className="mt-5 pt-4 border-t border-white/[0.07] space-y-2 text-xs text-[#C8D2DF]">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" strokeWidth={1.75} />
                      <span>Graf pengetahuan dua arah (680+ catatan)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" strokeWidth={1.75} />
                      <span>Sinkronisasi langsung dari Obsidian Vault</span>
                    </div>
                  </div>

                  <div className="mt-auto pt-6 flex items-center gap-2">
                    <a
                      href="https://vault.riuph.me"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2.5 px-4 rounded-full bg-[#121720] hover:bg-teal-400 border border-white/[0.12] hover:border-teal-400 text-[#F4F6F9] hover:text-[#06070A] font-semibold text-xs transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
                    >
                      <span>Buka Digital Garden</span>
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelectedProject(getHqById('vault-garden') || null)}
                      className="p-2.5 rounded-full bg-[#121720] hover:bg-[#171E2A] border border-white/[0.1] hover:border-teal-400/40 text-[#D0DAE6] hover:text-teal-300 transition-colors cursor-pointer"
                      title="Lihat Blueprint Arsitektur"
                      aria-label="Lihat Blueprint Arsitektur Antigravity Vault"
                    >
                      <Cpu className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </SpotlightCard>
              </Reveal>

              {/* PRODUCT 6: ENTERPRISE ENGINEERING BANNER (12 cols) */}
              <Reveal delayMs={120} className="md:col-span-12">
                <SpotlightCard hoverLift={false} innerClassName="p-6 sm:p-8">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="space-y-2.5 max-w-2xl">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-teal-400/10 text-teal-300 border border-teal-400/25">
                          <Boxes className="w-3.5 h-3.5" strokeWidth={1.75} />
                          RIUPH LABS · CUSTOM SOLUTIONS
                        </span>
                        <span className="text-xs font-mono text-[#7F8B9E]">
                          Distributed &amp; IoT Engineering
                        </span>
                      </div>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F4F6F9] tracking-tight">
                        Enterprise Engineering &amp; Konsultasi Arsitektur Kustom
                      </h3>
                      <p className="text-sm text-[#9FB0C4] leading-relaxed">
                        Butuh arsitektur multi-cabang terdistribusi, integrasi perangkat keras IoT
                        khusus, atau audit sistem berkinerja tinggi? Diskusikan blueprint dan
                        estimasi eksekusi langsung dengan tim inti.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <a
                        href="https://github.com/renartacayle"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-center gap-2.5 pl-5 pr-2 py-2 rounded-full bg-teal-400 hover:bg-teal-300 text-[#06070A] font-semibold text-xs transition-all duration-300 cursor-pointer active:scale-[0.98]"
                      >
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                        </svg>
                        <span>GitHub @renartacayle</span>
                        <span className="w-6 h-6 rounded-full bg-[#06070A]/12 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                        </span>
                      </a>
                      <a
                        href="/contact"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#121720] hover:bg-[#171E2A] border border-white/[0.11] hover:border-teal-400/40 text-[#E6ECF5] text-xs font-medium transition-colors cursor-pointer"
                      >
                        <span>Hubungi Tim</span>
                        <ChevronRight className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                      </a>
                    </div>
                  </div>
                </SpotlightCard>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ======================================================== */}
        {/* 4. EDITORIAL ASYMMETRIC ARCHITECTURAL PILLARS */}
        {/* ======================================================== */}
        <section
          id="pillars"
          className="py-24 sm:py-32 bg-[#06070A] border-b border-white/[0.07] relative"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* Left 4 Cols (Sticky on Desktop) */}
              <Reveal className="lg:col-span-4 lg:sticky lg:top-28 space-y-4">
                <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-teal-400 font-medium">
                  STANDAR REKAYASA KAMI
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F6F9] tracking-[-0.03em] leading-[1.12] [text-wrap:balance]">
                  Fondasi Teknologi Tanpa Kompromi
                </h2>
                <p className="text-sm text-[#9FB0C4] leading-relaxed">
                  Setiap produk di bawah naungan RIUPH dirancang dengan efisiensi biaya,
                  integrasi perangkat keras nyata, dan privasi client-side sebagai arsitektur
                  bawaan—bukan tempelan belakangan.
                </p>
              </Reveal>

              {/* Right 8 Cols: Structured Architectural Ledger */}
              <Reveal delayMs={80} className="lg:col-span-8">
                <SpotlightCard hoverLift={false} innerClassName="divide-y divide-white/[0.07]">
                  {ARCHITECTURAL_PILLARS.map((pillar) => {
                    const Icon = pillar.icon;
                    return (
                      <div
                        key={pillar.index}
                        className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-start gap-5 hover:bg-white/[0.015] transition-colors"
                      >
                        <div className="flex items-center gap-3.5 shrink-0">
                          <span className="font-mono text-xs font-semibold text-teal-400 tabular-nums">
                            {pillar.index}
                          </span>
                          <div className="w-11 h-11 rounded-2xl bg-[#121720] border border-white/[0.09] text-teal-400 flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
                            <Icon className="w-5 h-5" strokeWidth={1.65} />
                          </div>
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#7F8B9E]">
                              {pillar.tag}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08] font-mono text-[11px] text-teal-300 tabular-nums">
                              {pillar.metric}
                            </span>
                          </div>
                          <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4F6F9] tracking-tight">
                            {pillar.title}
                          </h3>
                          <p className="text-sm text-[#9FB0C4] leading-relaxed max-w-[60ch]">
                            {pillar.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </SpotlightCard>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ======================================================== */}
        {/* 5. ANTIGRAVITY (AGY) SKILLS SUITE */}
        {/* ======================================================== */}
        <AgySkillsHub />

        {/* ======================================================== */}
        {/* 6. ENTITY & LEADERSHIP DOSSIER */}
        {/* ======================================================== */}
        <section
          id="about"
          className="py-24 sm:py-32 bg-[#080A0F] border-b border-white/[0.07]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal>
              <SpotlightCard hoverLift={false} innerClassName="p-7 sm:p-10 lg:p-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                  <div className="lg:col-span-8 space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/[0.04] text-teal-300 border border-white/[0.09] text-[11px] font-mono uppercase tracking-[0.16em]">
                      IDENTITAS ENTITAS PENGEMBANG
                    </div>

                    <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#F4F6F9] tracking-[-0.025em]">
                      Renarta Caylen
                    </h2>

                    <p className="text-sm sm:text-base text-[#B8C1CE] leading-relaxed max-w-[60ch]">
                      Founder &amp; Principal Systems Architect di balik ekosistem{' '}
                      <strong className="text-[#F4F6F9]">RIUPH</strong>. Berfokus pada perancangan
                      arsitektur perangkat lunak terdistribusi, automasi bisnis multi-cabang,
                      integrasi perangkat keras IoT, dan sistem komputasi berkinerja tinggi.
                    </p>

                    <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-mono">
                      <span
                        data-fox-notif="true"
                        className="inline-flex items-center gap-1.5 text-emerald-300"
                      >
                        <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                        <span>Google Play Registered Developer: RIUPH</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[#9FB0C4]">
                        <Building2 className="w-4 h-4 text-teal-400" strokeWidth={1.75} />
                        <span>Master Holding Architecture</span>
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-4 flex flex-col gap-3">
                    <a
                      href="https://github.com/renartacayle"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-4 rounded-2xl bg-[#121720] border border-white/[0.09] hover:border-teal-400/40 flex items-center justify-between text-xs transition-colors group cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <svg
                          className="w-5 h-5 fill-current text-[#D0DAE6] group-hover:text-teal-300 transition-colors"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                        </svg>
                        <div>
                          <div className="font-semibold text-[#F4F6F9]">GitHub Profile</div>
                          <div className="text-[#8E9CB0] font-mono">@renartacayle</div>
                        </div>
                      </div>
                      <ChevronRight
                        className="w-4 h-4 text-[#7F8B9E] group-hover:text-teal-300 transition-colors"
                        strokeWidth={1.75}
                      />
                    </a>

                    <div className="p-4 rounded-2xl bg-[#121720]/70 border border-white/[0.07] text-xs font-mono flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[#7F8B9E] block text-[10px] uppercase tracking-wider mb-0.5">
                          PUSAT OPERASI
                        </span>
                        <span className="text-[#E6ECF5]">Semarang &amp; Yogyakarta, ID</span>
                      </div>
                      <a
                        href="/contact"
                        className="px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-teal-300 text-[11px] transition-colors cursor-pointer shrink-0"
                      >
                        Kontak
                      </a>
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>
          </div>
        </section>
      </main>

      {/* ======================================================== */}
      {/* 7. ENTERPRISE LEGAL & COMPLIANCE FOOTER */}
      {/* ======================================================== */}
      <footer className="bg-[#050608] border-t border-white/[0.08] pt-16 pb-12 text-xs text-[#8E9CB0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/[0.07]">
            {/* Col 1: Brand & Holding Mission */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#121720] border border-white/[0.1] flex items-center justify-center text-teal-400">
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="12 2 2 7 12 12 22 7 12 2" />
                    <polyline points="2 17 12 22 22 17" />
                    <polyline points="2 12 12 17 22 12" />
                  </svg>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-[#F4F6F9] text-base tracking-tight">
                    RIUPH
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.04] text-teal-300 border border-white/[0.08] font-medium uppercase tracking-wider">
                    MASTER HOLDING
                  </span>
                </div>
              </div>

              <p className="text-[#8E9CB0] leading-relaxed text-xs max-w-[40ch]">
                Master Holding &amp; Central Technology Command. Mengembangkan infrastruktur web
                multi-tenant terpadu, sistem POS cloud, otomasi properti hunian, telemetri IoT, dan
                evaluasi teks akademik.
              </p>

              <div className="pt-1 text-[11px] font-mono text-[#7F8B9E] space-y-1">
                <div>
                  Lead Architect:{' '}
                  <span className="text-[#D0DAE6] font-semibold">Renarta Caylen</span>
                </div>
                <div>
                  Pusat Operasional:{' '}
                  <span className="text-[#D0DAE6]">Semarang &amp; Yogyakarta, Indonesia</span>
                </div>
              </div>
            </div>

            {/* Col 2: Ekosistem Produk */}
            <div className="lg:col-span-3 space-y-3">
              <div className="text-xs font-mono font-semibold text-[#F4F6F9] uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                Ekosistem Produk
              </div>
              <ul className="space-y-2.5 text-[#9FB0C4] font-mono text-[11px]">
                <li>
                  <a
                    href="https://kostku.riuph.me"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-teal-300 transition-colors flex items-center justify-between group cursor-pointer"
                  >
                    <span>KostKu Spatial Living</span>
                    <ExternalLink
                      className="w-3 h-3 text-[#657285] group-hover:text-teal-300"
                      strokeWidth={1.75}
                    />
                  </a>
                </li>
                <li>
                  <a
                    href="https://laundryhub.riuph.me"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-teal-300 transition-colors flex items-center justify-between group cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <span>LaundryHub Cloud POS</span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">
                        Dev
                      </span>
                    </span>
                    <ExternalLink
                      className="w-3 h-3 text-[#657285] group-hover:text-teal-300"
                      strokeWidth={1.75}
                    />
                  </a>
                </li>
                <li>
                  <a
                    href="https://ats.riuph.me"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-teal-300 transition-colors flex items-center justify-between group cursor-pointer"
                  >
                    <span>ATS Master Gateway</span>
                    <ExternalLink
                      className="w-3 h-3 text-[#657285] group-hover:text-teal-300"
                      strokeWidth={1.75}
                    />
                  </a>
                </li>
                <li>
                  <a
                    href="https://checker.riuph.me"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-teal-300 transition-colors flex items-center justify-between group cursor-pointer"
                  >
                    <span>RIUPH Checker Suite</span>
                    <ExternalLink
                      className="w-3 h-3 text-[#657285] group-hover:text-teal-300"
                      strokeWidth={1.75}
                    />
                  </a>
                </li>
                <li>
                  <a
                    href="https://vault.riuph.me"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-teal-300 transition-colors flex items-center justify-between group cursor-pointer"
                  >
                    <span>Obsidian Vault Knowledge</span>
                    <ExternalLink
                      className="w-3 h-3 text-[#657285] group-hover:text-teal-300"
                      strokeWidth={1.75}
                    />
                  </a>
                </li>
              </ul>
            </div>

            {/* Col 3: Kepatuhan & Legalitas (AdSense Mandatory) */}
            <div className="lg:col-span-3 space-y-3">
              <div className="text-xs font-mono font-semibold text-[#F4F6F9] uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Kepatuhan &amp; Legal
              </div>
              <ul className="space-y-2.5 text-[#9FB0C4] font-sans text-xs">
                <li>
                  <a
                    href="/privacy"
                    className="hover:text-teal-300 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                    <span>Kebijakan Privasi (Privacy Policy)</span>
                  </a>
                </li>
                <li>
                  <a
                    href="/terms"
                    className="hover:text-teal-300 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileCheck2 className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                    <span>Syarat &amp; Ketentuan (Terms of Service)</span>
                  </a>
                </li>
                <li>
                  <a
                    href="/contact"
                    className="hover:text-teal-300 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                    <span>Hubungi Kami (Contact Official)</span>
                  </a>
                </li>
                <li className="pt-1 text-[11px] font-mono text-[#7F8B9E]">
                  <a
                    href="/ads.txt"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#D0DAE6] transition-colors cursor-pointer"
                  >
                    &bull; Verifikasi ads.txt (Authorized Digital Sellers)
                  </a>
                </li>
                <li className="text-[11px] font-mono text-[#7F8B9E]">
                  <a
                    href="https://policies.google.com/technologies/ads"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#D0DAE6] transition-colors cursor-pointer"
                  >
                    &bull; Kemitraan Google AdSense &amp; Cookie
                  </a>
                </li>
              </ul>
            </div>

            {/* Col 4: Kanal Developer */}
            <div className="lg:col-span-2 space-y-3">
              <div className="text-xs font-mono font-semibold text-[#F4F6F9] uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#9FB0C4]" />
                Kanal Developer
              </div>
              <ul className="space-y-2.5 text-[#9FB0C4] font-mono text-[11px]">
                <li>
                  <a href="#about" className="hover:text-teal-300 transition-colors cursor-pointer">
                    Tentang Entitas
                  </a>
                </li>
                <li>
                  <a href="#skills" className="hover:text-teal-300 transition-colors cursor-pointer">
                    Katalog Skill AGY
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/renartacayle"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-teal-300 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <span>GitHub Profile</span>
                    <ExternalLink className="w-3 h-3 text-[#657285]" strokeWidth={1.75} />
                  </a>
                </li>
                <li className="pt-1">
                  <button
                    type="button"
                    onClick={() => setTerminalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#121720] border border-white/[0.1] hover:border-teal-400/40 text-teal-300 text-xs transition-colors cursor-pointer"
                  >
                    <Terminal className="w-3 h-3" strokeWidth={1.75} />
                    <span>Buka CLI</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#7F8B9E] font-mono">
            <div>
              &copy; 2026 <strong className="text-[#D0DAE6]">RIUPH Holding</strong>. All rights
              reserved.
            </div>
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <a href="/privacy" className="hover:text-teal-300 transition-colors cursor-pointer">
                Privasi
              </a>
              <span className="text-white/15">&bull;</span>
              <a href="/terms" className="hover:text-teal-300 transition-colors cursor-pointer">
                Ketentuan
              </a>
              <span className="text-white/15">&bull;</span>
              <a href="/contact" className="hover:text-teal-300 transition-colors cursor-pointer">
                Kontak
              </a>
              <span className="text-white/15">&bull;</span>
              <span className="text-emerald-400/90 flex items-center gap-1.5 tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Sistem Online 99.98%
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* ======================================================== */}
      {/* 8. MODALS: PROJECT DETAIL & INTERACTIVE CLI */}
      {/* ======================================================== */}
      <ProjectDetailView project={selectedProject} onClose={() => setSelectedProject(null)} />
      <InteractiveTerminal isOpen={terminalOpen} onClose={() => setTerminalOpen(false)} />
    </div>
  );
};

export default App;
