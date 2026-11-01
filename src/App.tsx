import React, { useState } from 'react';
import { 
  Building2, 
  ArrowRight, 
  ExternalLink, 
  ShieldCheck, 
  CheckCircle2, 
  Layers, 
  Cpu, 
  Zap, 
  MapPin, 
  Terminal, 
  Sparkles,
  ChevronRight,
  Home,
  Shirt,
  FileCheck2,
  FileSearch,
  BookOpen,
  Boxes
} from 'lucide-react';
import { HEADQUARTERS_DATA } from './data/ecosystemData';
import { Headquarters } from './types';
import { ProjectDetailView } from './components/ProjectDetailView';
import { InteractiveTerminal } from './components/InteractiveTerminal';

export const App: React.FC = () => {
  const [selectedProject, setSelectedProject] = useState<Headquarters | null>(null);
  const [terminalOpen, setTerminalOpen] = useState<boolean>(false);

  const getHqById = (id: string) => HEADQUARTERS_DATA.find(h => h.id === id);

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950 bg-grid-pattern">
      
      {/* ======================================================== */}
      {/* 1. PUBLIC NAVIGATION HEADER */}
      {/* ======================================================== */}
      <header className="sticky top-0 z-50 bg-[#070b14]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 sm:h-20 flex items-center justify-between">
          
          {/* Logo & Brand Identity */}
          <a href="#" className="flex items-center gap-3 group">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:border-cyan-400 transition-all duration-300 shadow-sm shadow-cyan-950">
              <svg className="w-5 h-5 sm:w-6 sm:h-6 transition-transform duration-300 group-hover:scale-105" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                <polyline points="2 17 12 22 22 17"></polyline>
                <polyline points="2 12 12 17 22 12"></polyline>
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold tracking-wider text-base sm:text-lg text-white font-mono">RIUPH</span>
                <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-semibold">
                  MASTER HOLDING
                </span>
              </div>
              <p className="text-[11px] text-slate-400 tracking-tight">Central Technology Ecosystem</p>
            </div>
          </a>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#ecosystem" className="hover:text-cyan-400 transition-colors">Ekosistem Produk</a>
            <a href="#skills" className="hover:text-cyan-400 transition-colors">Daftar Keahlian</a>
            <a href="#pillars" className="hover:text-cyan-400 transition-colors">Keunggulan Teknologi</a>
            <a href="#about" className="hover:text-cyan-400 transition-colors">Tentang Entitas</a>
          </nav>

          {/* Quick CTA Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setTerminalOpen(true)}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 hover:border-cyan-500/40 text-slate-300 text-xs font-mono transition-all"
              title="Buka Terminal CLI RIUPH"
            >
              <Terminal className="w-3.5 h-3.5 text-cyan-400" />
              <span>CLI</span>
            </button>
            <a 
              href="#ecosystem" 
              className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-400 hover:from-cyan-400 hover:to-teal-300 text-slate-950 font-bold text-xs tracking-wide transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-2"
            >
              <span>Jelajahi Produk</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

        </div>
      </header>

      {/* ======================================================== */}
      {/* 2. PUBLIC HERO SECTION */}
      {/* ======================================================== */}
      <section className="relative pt-12 pb-20 sm:pt-20 sm:pb-28 overflow-hidden bg-radial-glow border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          
          {/* Top Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 text-xs text-slate-300 mb-8 shadow-inner">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-mono text-slate-400">RIUPH CENTRAL COMMAND:</span>
            <span className="text-cyan-300 font-medium">Ekosistem Teknologi Web & Solusi Multi-Tenant</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.15] max-w-4xl mx-auto">
            Membangun Masa Depan <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-indigo-400 bg-clip-text text-transparent">
              Otomasi Digital & Solusi Bisnis Riil
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mt-6 text-sm sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            <strong>RIUPH</strong> adalah payung induk rekayasa teknologi mandiri yang menghubungkan inovasi perangkat lunak SaaS, integrasi perangkat keras IoT ritel, serta utilitas digital publik berstandar industri.
          </p>

          {/* CTA Group */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <a 
              href="#ecosystem" 
              className="px-6 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm tracking-wide transition-all shadow-xl shadow-cyan-500/25 flex items-center gap-2"
            >
              <span>Akses Seluruh Produk</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <a 
              href="#about" 
              className="px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 font-medium text-sm transition-all flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Profil Entitas & Pengembang</span>
            </a>
          </div>

          {/* Trust Highlights Strip */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-8 border-t border-slate-800/80">
            <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/60 text-left">
              <div className="text-2xl font-bold font-mono text-cyan-400">5+</div>
              <div className="text-xs text-slate-400 mt-1">Platform Vertikal Aktif</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/60 text-left">
              <div className="text-2xl font-bold font-mono text-emerald-400">Rp 25</div>
              <div className="text-xs text-slate-400 mt-1">POS Transaksi Termurah</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/60 text-left">
              <div className="text-2xl font-bold font-mono text-cyan-400">1:50</div>
              <div className="text-xs text-slate-400 mt-1">Skala Denah PropTech SVG</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/60 text-left">
              <div className="text-2xl font-bold font-mono text-emerald-400">100%</div>
              <div className="text-xs text-slate-400 mt-1">Client-Side Zero Storage</div>
            </div>
          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* 3. FLAGSHIP PRODUCTS SHOWCASE */}
      {/* ======================================================== */}
      <section id="ecosystem" className="py-20 sm:py-28 bg-[#090e1c] border-b border-slate-800/80 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2 font-semibold">PORTOFOLIO SOLUSI RIUPH</div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Ekosistem Produk & Layanan Terpadu</h2>
            </div>
            <p className="text-sm text-slate-400 max-w-md">
              Dibangun khusus untuk memecahkan hambatan operasional nyata di sektor kos, ritel laundry, seleksi kerja, dan integritas akademik.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

            {/* PRODUCT 1: KOSTKU */}
            <div className="group bg-[#0d1427] border border-slate-800 rounded-2xl p-6 hover:border-emerald-500/50 transition-all duration-300 flex flex-col justify-between hover:shadow-xl hover:shadow-emerald-950/20">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                    <Home className="w-3.5 h-3.5" />
                    PROPTECH & PROPERTY
                  </span>
                  <span className="text-xs font-mono text-slate-500">kostku.riuph.me</span>
                </div>

                <h3 className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors">
                  KostKu Enterprise
                </h3>
                <p className="text-xs text-slate-300 font-medium mt-1">Platform Manajemen Hunian & Kos Pintar</p>
                
                <p className="mt-4 text-xs text-slate-400 leading-relaxed">
                  Pusat kendali hunian modern dengan denah arsitektur interaktif SVG 1:50, cutaway 3D Three.js, kalkulasi pembagian kWh utilitas listrik presisi, dan pengiriman invoice via WhatsApp.
                </p>

                <div className="mt-6 space-y-2 border-t border-slate-800/80 pt-4 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Visual denah kamar interaktif real-time</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Automated WhatsApp invoice dispatcher</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Multi-cabang: Tembalang, Pleburan, Sekaran</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-800/80 flex items-center gap-2">
                <a 
                  href="https://kostku.riuph.me" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-all flex items-center justify-center gap-1.5 shadow-md shadow-emerald-950"
                >
                  <span>Buka Portal KostKu</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => setSelectedProject(getHqById('kostku') || null)}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono transition-colors"
                  title="Lihat Blueprint Arsitektur"
                >
                  <Cpu className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* PRODUCT 2: LAUNDRYHUB */}
            <div className="group bg-[#0d1427] border border-slate-800 rounded-2xl p-6 hover:border-cyan-500/50 transition-all duration-300 flex flex-col justify-between hover:shadow-xl hover:shadow-cyan-950/20">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center gap-1.5">
                    <Shirt className="w-3.5 h-3.5" />
                    RETAIL POS & IOT
                  </span>
                  <span className="text-xs font-mono text-slate-500">laundryhub.riuph.me</span>
                </div>

                <h3 className="text-xl font-bold text-white group-hover:text-cyan-400 transition-colors">
                  LAUNDRYHUB POS
                </h3>
                <p className="text-xs text-slate-300 font-medium mt-1">Aplikasi Kasir Laundry #1 Tanpa Abonemen</p>
                
                <p className="mt-4 text-xs text-slate-400 leading-relaxed">
                  Operasional ritel laundry modern dengan biaya cuma Rp 25/nota tanpa biaya bulanan. Terhubung ke printer thermal Bluetooth ESC/POS dan trigger relay IoT mesin cuci komersial.
                </p>

                <div className="mt-6 space-y-2 border-t border-slate-800/80 pt-4 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Hanya Rp 25/nota (Bebas biaya bulanan)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Dukungan cetak thermal ESC/POS Bluetooth</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Integrasi Hardware IoT Washer Controller</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-800/80 flex items-center gap-2">
                <a 
                  href="https://laundryhub.riuph.me" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="flex-1 py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition-all flex items-center justify-center gap-1.5 shadow-md shadow-cyan-950"
                >
                  <span>Buka LaundryHub</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => setSelectedProject(getHqById('laundryhub') || null)}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono transition-colors"
                  title="Lihat Blueprint Arsitektur"
                >
                  <Cpu className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* PRODUCT 3: ATS MASTER HRD */}
            <div className="group bg-[#0d1427] border border-slate-800 rounded-2xl p-6 hover:border-purple-500/50 transition-all duration-300 flex flex-col justify-between hover:shadow-xl hover:shadow-purple-950/20">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1.5">
                    <FileSearch className="w-3.5 h-3.5" />
                    HRTECH & RECRUITMENT
                  </span>
                  <span className="text-xs font-mono text-slate-500">ats.riuph.me</span>
                </div>

                <h3 className="text-xl font-bold text-white group-hover:text-purple-400 transition-colors">
                  ATS Master HRD
                </h3>
                <p className="text-xs text-slate-300 font-medium mt-1">Simulator Skor CV ATS Berstandar Global</p>
                
                <p className="mt-4 text-xs text-slate-400 leading-relaxed">
                  Simulasi kelolosan screening resume terhadap algoritma ATS modern (Workday, Greenhouse, Taleo, Glints) dengan jaminan privasi 100% lokal tanpa upload ke database mana pun.
                </p>

                <div className="mt-6 space-y-2 border-t border-slate-800/80 pt-4 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Zero Storage Guarantee (Privasi 100% lokal)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Audit kata kunci & layout resume seketika</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Akses gratis untuk seluruh pencari kerja</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-800/80 flex items-center gap-2">
                <a 
                  href="https://ats.riuph.me" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="flex-1 py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs transition-all flex items-center justify-center gap-1.5 shadow-md shadow-purple-950"
                >
                  <span>Uji Skor CV Gratis</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => setSelectedProject(getHqById('hrd-ats') || null)}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono transition-colors"
                  title="Lihat Blueprint Arsitektur"
                >
                  <Cpu className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* PRODUCT 4: CHECKER */}
            <div className="group bg-[#0d1427] border border-slate-800 rounded-2xl p-6 hover:border-amber-500/50 transition-all duration-300 flex flex-col justify-between hover:shadow-xl hover:shadow-amber-950/20">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1.5">
                    <FileCheck2 className="w-3.5 h-3.5" />
                    EDTECH & INTEGRITY
                  </span>
                  <span className="text-xs font-mono text-slate-500">checker.riuph.me</span>
                </div>

                <h3 className="text-xl font-bold text-white group-hover:text-amber-400 transition-colors">
                  RIUPH Checker
                </h3>
                <p className="text-xs text-slate-300 font-medium mt-1">Universal Academic & AI Integrity Engine</p>
                
                <p className="mt-4 text-xs text-slate-400 leading-relaxed">
                  Engine verifikasi orisinalitas naskah skripsi dan karya ilmiah. Dilengkapi replikasi standar similarity Turnitin/DinusLib serta detektor AI generatif dengan ambang batas kustom.
                </p>

                <div className="mt-6 space-y-2 border-t border-slate-800/80 pt-4 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Kalibrasi ambang batas kampus Indonesia</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Deteksi probabilitas teks hasil AI</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Solusi pra-sidang mandiri mahasiswa</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-800/80 flex items-center gap-2">
                <a 
                  href="https://checker.riuph.me" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="flex-1 py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs transition-all flex items-center justify-center gap-1.5 shadow-md shadow-amber-950"
                >
                  <span>Buka RIUPH Checker</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => setSelectedProject(getHqById('dinuslib-ai') || null)}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono transition-colors"
                  title="Lihat Blueprint Arsitektur"
                >
                  <Cpu className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* PRODUCT 5: VAULT */}
            <div className="group bg-[#0d1427] border border-slate-800 rounded-2xl p-6 hover:border-pink-500/50 transition-all duration-300 flex flex-col justify-between hover:shadow-xl hover:shadow-pink-950/20">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-pink-500/10 text-pink-400 border border-pink-500/20 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    RESEARCH & QUANT
                  </span>
                  <span className="text-xs font-mono text-slate-500">vault.riuph.me</span>
                </div>

                <h3 className="text-xl font-bold text-white group-hover:text-pink-400 transition-colors">
                  Antigravity Vault & Quant
                </h3>
                <p className="text-xs text-slate-300 font-medium mt-1">Obsidian Digital Garden & Riset FinTech</p>
                
                <p className="mt-4 text-xs text-slate-400 leading-relaxed">
                  Repositori pengetahuan terbuka dan arsitektur sistem berbasis Quartz 4.0. Memuat dokumentasi Master MOC serta catatan riset komputasi kuantitatif AI Trading (XAUUSD Generations).
                </p>

                <div className="mt-6 space-y-2 border-t border-slate-800/80 pt-4 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0" />
                    <span>Jejaring graf pengetahuan dua arah</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0" />
                    <span>Dokumentasi transparan riset algoritmik</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0" />
                    <span>Sinkronisasi otomatis basis data Obsidian</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-800/80 flex items-center gap-2">
                <a 
                  href="https://vault.riuph.me" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="flex-1 py-2.5 px-4 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-semibold text-xs transition-all flex items-center justify-center gap-1.5 shadow-md shadow-pink-950"
                >
                  <span>Buka Digital Garden</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => setSelectedProject(getHqById('vault-garden') || null)}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono transition-colors"
                  title="Lihat Blueprint Arsitektur"
                >
                  <Cpu className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* PRODUCT 6: CUSTOM ENTERPRISE */}
            <div className="group bg-gradient-to-br from-[#0d1427] to-[#131d3d] border border-cyan-500/30 rounded-2xl p-6 transition-all duration-300 flex flex-col justify-between hover:shadow-xl hover:shadow-cyan-950/30">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-1.5">
                    <Boxes className="w-3.5 h-3.5" />
                    CUSTOM SOLUTIONS
                  </span>
                  <span className="text-xs font-mono text-cyan-400">RIUPH LABS</span>
                </div>

                <h3 className="text-xl font-bold text-white group-hover:text-cyan-400 transition-colors">
                  Enterprise Engineering
                </h3>
                <p className="text-xs text-slate-300 font-medium mt-1">Sistem Kustom Berkinerja Tinggi</p>
                
                <p className="mt-4 text-xs text-slate-400 leading-relaxed">
                  Membutuhkan arsitektur terdistribusi, integrasi perangkat keras IoT khusus, atau sistem manajemen multi-cabang skala besar untuk organisasi Anda?
                </p>

                <div className="mt-6 p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300 space-y-1.5">
                  <p className="font-semibold text-white">Konsultasi Arsitektur:</p>
                  <p className="text-slate-400">Hubungi tim pengembang inti untuk diskusi blueprint arsitektur dan estimasi waktu eksekusi.</p>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-800/80">
                <a 
                  href="https://github.com/renartacayle" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20"
                >
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                  <span>Hubungi Pengembang (GitHub)</span>
                </a>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* 4. ARCHITECTURAL PILLARS */}
      {/* ======================================================== */}
      <section id="pillars" className="py-20 sm:py-28 bg-[#070b14] border-b border-slate-800/80 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto mb-16">
            <div className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2 font-semibold">STANDAR REKAYASA KAMI</div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Fondasi Teknologi Tanpa Kompromi</h2>
            <p className="mt-4 text-sm text-slate-400">Mengapa sistem di dalam ekosistem RIUPH andal, hemat sumber daya, dan cepat diadopsi.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            <div className="bg-[#0b101f] border border-slate-800/90 rounded-2xl p-6 relative overflow-hidden">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mb-6">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Zero-Abonemen & Demokratisasi Akses</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Menghapus beban langganan bulanan yang mencekik pelaku usaha mikro. Dengan model bayar per transaksi riil (seperti Rp 25/nota di LaundryHub), UMKM dapat langsung bertumbuh tanpa risiko finansial awal.
              </p>
            </div>

            <div className="bg-[#0b101f] border border-slate-800/90 rounded-2xl p-6 relative overflow-hidden">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-6">
                <Cpu className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Konvergensi Hardware IoT & Software</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Aplikasi web tidak terisolasi di layar kaca. Ekosistem RIUPH menjembatani komputasi awan ke perangkat fisik nyata: relay mesin cuci komersial, sensor listrik kWh, dan printer struk thermal ESC/POS.
              </p>
            </div>

            <div className="bg-[#0b101f] border border-slate-800/90 rounded-2xl p-6 relative overflow-hidden">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mb-6">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Privasi Berbasis Client-Side First</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Kepercayaan pengguna adalah prioritas mutlak. Tool publik seperti ATS Master HRD dirancang memproses berkas sensitif langsung di memori browser pengguna, tanpa menyimpan salinan dokumen apa pun di server.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* 5. TECHNICAL SKILLS & STACK COMPETENCIES */}
      {/* ======================================================== */}
      <section id="skills" className="py-20 sm:py-28 bg-[#070b14] border-b border-slate-800/80 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2 font-semibold">ARSITEKTUR & STACK TEKNOLOGI</div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Daftar Keahlian & Kompetensi Rekayasa</h2>
            </div>
            <p className="text-sm text-slate-400 max-w-md">
              Keahlian teknis multi-disiplin yang menjadi pondasi operasional seluruh platform holding RIUPH — dari perangkat keras hingga kecerdasan kuantitatif.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

            {/* SKILL 1: FULLSTACK & SYSTEMS */}
            <div className="bg-[#0b101f] border border-slate-800 rounded-2xl p-6 hover:border-cyan-500/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center">
                    <Layers className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-semibold">
                    ENTERPRISE WEB
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">Full-Stack & Systems Architecture</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Perancangan sistem web multi-tenant dengan isolasi data tingkat tinggi, performa Edge terdistribusi, dan arsitektur modular.
                </p>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {['React 19', 'TypeScript', 'Next.js', 'Vite', 'Tailwind CSS', 'Node.js Express', 'REST & GraphQL', 'WebSocket', 'Vercel Edge', 'Microfrontends'].map((s, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-md text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* SKILL 2: PROPTECH & 3D SPATIAL */}
            <div className="bg-[#0b101f] border border-slate-800 rounded-2xl p-6 hover:border-emerald-500/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <Home className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                    SPATIAL GRAPHICS
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">PropTech & 3D Spatial Computing</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Visualisasi tata ruang presisi, denah arsitektural skala 1:50 berbasis vektor ultra-ringan, serta rendering cutaway 3D di browser.
                </p>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {['SVG 1:50 Blueprinting', 'Three.js / WebGL', '3D Isometric Cutaways', 'Spatial AI Vision', 'kWh Utility Logic', 'Capacitor Hybrid', 'Room Telemetry'].map((s, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-md text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* SKILL 3: IOT & HARDWARE POS */}
            <div className="bg-[#0b101f] border border-slate-800 rounded-2xl p-6 hover:border-blue-500/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-semibold">
                    HARDWARE IOT
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">IoT, Hardware & POS Engineering</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Menjembatani web langsung ke perangkat keras fisik nyata: controller mesin cuci komersial, thermal printer struk, dan trigger relay.
                </p>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {['ESP32 / NodeMCU', 'Arduino C++', 'MQTT Protocol', 'Optocoupler Relays', 'ESC/POS Bluetooth', 'Thermal Printing', 'Serial Communication'].map((s, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-md text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* SKILL 4: QUANTITATIVE AI & FINTECH */}
            <div className="bg-[#0b101f] border border-slate-800 rounded-2xl p-6 hover:border-amber-500/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                    <Zap className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                    FINTECH QUANT
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">Quantitative AI & FinTech Systems</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Riset dan automasi perdagangan berfrekuensi tinggi dengan Deep Reinforcement Learning (PPO), Fractional Differentiation, dan order flow.
                </p>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {['MQL5 Expert Advisors', 'Python (NumPy/Pandas)', 'Deep RL (PPO)', 'FracDiff (Stationary)', 'Order Flow / Footprint', 'MT5 Architecture', 'Statistical Backtesting'].map((s, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-md text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* SKILL 5: EDTECH & NLP INTEGRITY */}
            <div className="bg-[#0b101f] border border-slate-800 rounded-2xl p-6 hover:border-purple-500/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
                    <FileCheck2 className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 font-semibold">
                    TEXT & NLP
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">EdTech, NLP & Document Integrity</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Penyaringan naskah ilmiah, verifikasi similaritas karya akademik, dan deteksi probabilitas teks hasil AI generasi modern.
                </p>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {['Text Similarity Matcher', 'AI Writing Probability', 'Turnitin/DinusLib Calibration', 'Client-Side PDF Parsing', 'TF-IDF Keyword Density', 'N-gram Analysis'].map((s, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-md text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* SKILL 6: PRIVACY & INFRASTRUCTURE */}
            <div className="bg-[#0b101f] border border-slate-800 rounded-2xl p-6 hover:border-rose-500/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-semibold">
                    ZERO-TRUST & CLOUD
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">Security, Privacy & Infrastructure</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Standar privasi lokal murni tanpa penyimpanan berkas di server, pengerasan SSL/TLS & HSTS, serta jaringan privat terenkripsi.
                </p>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {['Zero-Storage Architecture', 'HSTS & TLS Hardening', 'Anti-Bot & NIK Regex', 'Tailscale Mesh VPN', 'Linux Tuning (cgroups)', 'Quartz 4.0 Garden', 'Obsidian Sync'].map((s, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-md text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* 6. ABOUT THE ENTITY & LEADERSHIP */}
      {/* ======================================================== */}
      <section id="about" className="py-20 sm:py-28 bg-[#090e1c] border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="bg-gradient-to-r from-[#0d1427] via-[#0f172e] to-[#0d1427] border border-slate-800 rounded-3xl p-8 sm:p-12 relative overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-mono">
                  IDENTITAS ENTITAS PENGEMBANG
                </div>
                
                <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Renarta Caylen
                </h2>
                
                <p className="text-sm text-slate-300 leading-relaxed">
                  Founder & Principal Systems Architect di balik ekosistem <strong>RIUPH</strong>. Berfokus pada perancangan arsitektur perangkat lunak terdistribusi, automasi bisnis multi-cabang, integrasi perangkat keras IoT, dan sistem komputasi berkinerja tinggi.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-mono text-slate-400">
                  <span className="flex items-center gap-1.5 text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    Google Play Registered Developer: RIUPH
                  </span>
                  <span className="flex items-center gap-1.5 text-cyan-400">
                    <Building2 className="w-4 h-4" />
                    Master Holding Architecture
                  </span>
                </div>
              </div>

              <div className="lg:col-span-4 flex flex-col gap-3">
                <a 
                  href="https://github.com/renartacayle" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="p-4 rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-cyan-500/50 flex items-center justify-between text-xs transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <svg className="w-5 h-5 fill-current text-slate-300 group-hover:text-cyan-400" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                    <div>
                      <div className="font-bold text-white">GitHub Profile</div>
                      <div className="text-slate-400 font-mono">@renartacayle</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400" />
                </a>

                <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 text-xs font-mono text-slate-400">
                  <span className="text-slate-500 block mb-1">PUSAT OPERASI:</span>
                  <span className="text-slate-200">Semarang & Yogyakarta, Indonesia</span>
                </div>
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* 6. ENTERPRISE FOOTER */}
      {/* ======================================================== */}
      <footer className="bg-[#05080f] py-12 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                <polyline points="2 17 12 22 22 17"></polyline>
                <polyline points="2 12 12 17 22 12"></polyline>
              </svg>
            </div>
            <div>
              <span className="font-bold text-slate-200 tracking-wider font-mono">RIUPH</span>
              <span className="text-slate-500 ml-2">&copy; 2026 RIUPH Holding. All rights reserved.</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-mono text-[11px]">
            <a href="https://kostku.riuph.me" target="_blank" className="hover:text-cyan-400 transition-colors">KostKu</a>
            <a href="https://laundryhub.riuph.me" target="_blank" className="hover:text-cyan-400 transition-colors">LaundryHub</a>
            <a href="https://ats.riuph.me" target="_blank" className="hover:text-cyan-400 transition-colors">ATS Master</a>
            <a href="https://checker.riuph.me" target="_blank" className="hover:text-cyan-400 transition-colors">RIUPH Checker</a>
            <a href="https://vault.riuph.me" target="_blank" className="hover:text-cyan-400 transition-colors">Vault</a>
            <a href="https://github.com/renartacayle" target="_blank" className="hover:text-cyan-400 transition-colors">GitHub</a>
            <button onClick={() => setTerminalOpen(true)} className="hover:text-cyan-400 transition-colors flex items-center gap-1">
              <Terminal className="w-3 h-3 text-cyan-400" />
              <span>CLI Terminal</span>
            </button>
          </div>

        </div>
      </footer>

      {/* ======================================================== */}
      {/* 7. MODALS: PROJECT DETAIL & TERMINAL */}
      {/* ======================================================== */}
      <ProjectDetailView
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <InteractiveTerminal
        isOpen={terminalOpen}
        onClose={() => setTerminalOpen(false)}
      />

    </div>
  );
};

export default App;
