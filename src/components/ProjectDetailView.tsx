import React, { useState, useEffect } from 'react';
import { 
  X, 
  ExternalLink, 
  Download, 
  MapPin, 
  User, 
  Clock, 
  Zap, 
  CheckCircle2, 
  Activity, 
  Layers, 
  Cpu, 
  TrendingUp, 
  FileText, 
  Calculator,
  Play,
  Sparkles,
  ShieldCheck,
  Radio,
  AlertTriangle
} from 'lucide-react';
import { Headquarters, Branch } from '../types';
import { ProjectLogo } from './ProjectLogo';
import confetti from 'canvas-confetti';

interface ProjectDetailViewProps {
  project: Headquarters | null;
  onClose: () => void;
}

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({
  project,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'branches' | 'simulator'>('overview');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');

  // Simulator states
  const [simText, setSimText] = useState('Sistem informasi ini dirancang untuk mengelola arsip rekam medis klinik secara digital.');
  const [simScore, setSimScore] = useState(42.5);
  const [simTransformed, setSimTransformed] = useState('');
  const [simRunning, setSimRunning] = useState(false);

  // KostKu calc
  const [rooms, setRooms] = useState(50);
  const [rentPrice, setRentPrice] = useState(1200000);

  // Quant
  const [quantRegime, setQuantRegime] = useState<'London' | 'NewYork' | 'Tokyo'>('London');

  useEffect(() => {
    if (project && project.branches.length > 0) {
      setSelectedBranchId(project.branches[0].id);
      setActiveTab('overview');
    }
  }, [project]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!project) return null;

  const activeBranch = project.branches.find(b => b.id === selectedBranchId) || project.branches[0];

  const handleRunDinusLib = () => {
    setSimRunning(true);
    setTimeout(() => {
      setSimRunning(false);
      setSimScore(8.4);
      setSimTransformed('Penerapan perangkat lunak ini diorientasikan guna mereduksi redundansi arsip klinik dan meningkatkan akurasi data pasien.');
      confetti({ particleCount: 35, spread: 60, origin: { y: 0.6 } });
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-4xl rounded-2xl sm:rounded-3xl border border-slate-700 bg-obsidian-950 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Modal Top Banner with Project Branding */}
        <div className="p-6 sm:p-8 bg-gradient-to-r from-obsidian-900 via-obsidian-850 to-obsidian-900 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6 relative">
          
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl bg-obsidian-950/80 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
            title="Tutup (ESC)"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Logo & Identity */}
          <div className="flex items-center gap-5">
            <ProjectLogo id={project.id} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800/60">
                  {project.category}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  CODE: {project.codename}
                </span>
                <span className={`text-[10px] font-mono flex items-center gap-1 font-semibold ${
                  project.badgeText.toLowerCase().includes('pengembangan')
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    project.badgeText.toLowerCase().includes('pengembangan')
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                  } animate-pulse`}></span>
                  {project.badgeText}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                {project.name}
              </h2>
              <p className="text-xs sm:text-sm text-cyan-300 font-medium mt-0.5">
                {project.tagline}
              </p>
            </div>
          </div>

          {/* Action Links */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 md:pt-0">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-cyan-500 hover:bg-cyan-400 text-obsidian-950 shadow-md shadow-cyan-500/20 transition-all"
              >
                <span>{project.id === 'laundryhub' ? 'Buka LaundryHub (Dalam Pengembangan)' : 'Buka Web Aplikasi'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {project.downloadUrl && (
              <a
                href={project.downloadUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-obsidian-900 hover:bg-obsidian-850 text-slate-200 border border-slate-700 transition-all"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>Akses Web PWA</span>
              </a>
            )}
          </div>

        </div>

        {/* Modal Navigation Tabs */}
        <div className="flex items-center gap-2 px-6 sm:px-8 border-b border-slate-800/80 bg-obsidian-900/60 overflow-x-auto">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'overview'
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Ikhtisar & Arsitektur</span>
          </button>

          <button
            onClick={() => setActiveTab('branches')}
            className={`py-3 px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'branches'
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Cabang & Desk ({project.branches.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('simulator')}
            className={`py-3 px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'simulator'
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>Engine & Simulator</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 text-slate-300">
          
          {/* TAB 1: OVERVIEW & ARCHITECTURE */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {project.id === 'laundryhub' && (
                <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200">
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-amber-300 font-bold block text-sm mb-1">
                      Status: Modul Masih Dalam Pengembangan Aktif
                    </strong>
                    <p className="text-amber-200/90 leading-relaxed">
                      Sistem LaundryHub POS, integrasi mesin cuci IoT ESC/POS thermal printer, dan sinkronisasi rantai pasok dropship B2B saat ini masih dalam fase pengujian internal & pengembangan intensif oleh tim RIUPH.
                    </p>
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Deskripsi Sistem & Ruang Lingkup:
                </h4>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed bg-obsidian-900/70 p-4 rounded-xl border border-slate-800/80">
                  {project.description}
                </p>
              </div>

              {/* Stats Counters Grid */}
              <div>
                <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                  Metrik Kunci & Rapor Produksi:
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {project.stats.map((s, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-obsidian-900 border border-slate-800">
                      <div className="text-[11px] text-slate-400">{s.label}</div>
                      <div className="text-base sm:text-lg font-bold font-mono text-white mt-0.5">{s.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Key Technical Innovations */}
              <div>
                <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                  Inovasi Teknis Unggulan:
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-slate-200">
                  {project.keyInnovations.map((inno, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-2.5 rounded-xl bg-obsidian-900/60 border border-slate-800/60">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{inno}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tech Stack */}
              <div>
                <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                  Framework & Teknologi Utama:
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {project.techStack.map((tech, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {/* Architect & Vault Footprint */}
              <div className="p-4 rounded-xl bg-obsidian-900/80 border border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
                <div>
                  Lead Architect: <strong className="text-white">{project.leadArchitect}</strong>
                </div>
                <div>
                  Obsidian Note: <span className="font-mono text-cyan-400">{project.obsidianPath}</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BRANCHES & OPERATIONAL DESKS */}
          {activeTab === 'branches' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <span className="text-xs font-mono text-slate-400">
                  Pilih cabang di bawah untuk memeriksa telemetri, PIC, dan kondisi operasional:
                </span>
                <span className="text-xs font-mono text-cyan-400 font-bold">
                  {project.branches.length} CABANG TERKONEKSI
                </span>
              </div>

              {/* Branch Selector Chips */}
              <div className="flex flex-wrap gap-2">
                {project.branches.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBranchId(b.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-mono font-medium transition-all flex items-center gap-2 ${
                      selectedBranchId === b.id
                        ? 'bg-cyan-500 text-obsidian-950 font-bold shadow-md shadow-cyan-500/20'
                        : 'bg-obsidian-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    <span>{b.code}</span>
                    <span className="font-sans font-semibold">• {b.name.split('Cabang ')[1] || b.name}</span>
                  </button>
                ))}
              </div>

              {/* Selected Branch Inspection Card */}
              {activeBranch && (
                <div className="glass-panel p-6 rounded-2xl border border-slate-700/80 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                    <div>
                      <div className="text-xs font-mono text-cyan-400 font-bold">
                        {activeBranch.code}
                      </div>
                      <h4 className="text-xl font-bold text-white mt-0.5">
                        {activeBranch.name}
                      </h4>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-950/80 text-emerald-400 border border-emerald-800 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                      STATUS: {activeBranch.status.toUpperCase()}
                    </span>
                  </div>

                  {/* Branch Details Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-obsidian-950/80 border border-slate-800 space-y-1">
                      <div className="text-slate-400 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="font-semibold">Lokasi Alamat:</span>
                      </div>
                      <div className="text-slate-200 pl-5">{activeBranch.address}</div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-obsidian-950/80 border border-slate-800 space-y-1">
                      <div className="text-slate-400 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="font-semibold">Penanggung Jawab (PIC):</span>
                      </div>
                      <div className="text-slate-200 pl-5 font-bold">{activeBranch.picName}</div>
                      <div className="text-[11px] text-slate-400 pl-5">{activeBranch.picRole}</div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-obsidian-950/80 border border-slate-800 space-y-1">
                      <div className="text-slate-400 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        <span className="font-semibold">Jam Operasional:</span>
                      </div>
                      <div className="text-slate-200 pl-5">{activeBranch.operatingHours}</div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-obsidian-950/80 border border-slate-800 space-y-1">
                      <div className="text-slate-400 flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-purple-400" />
                        <span className="font-semibold">Perangkat / IoT Terpasang:</span>
                      </div>
                      <div className="text-slate-200 pl-5">{activeBranch.activeUnitsOrDevices}</div>
                    </div>
                  </div>

                  {/* Metrics */}
                  <div>
                    <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Key Performance Indicators (KPI Cabang):
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {activeBranch.metrics.map((m, idx) => (
                        <div key={idx} className="p-3.5 rounded-xl bg-obsidian-950 border border-slate-800">
                          <div className="text-[11px] text-slate-400">{m.label}</div>
                          <div className="text-base font-bold font-mono text-white mt-0.5">{m.value}</div>
                          {m.change && (
                            <div className="text-[10px] text-emerald-400 font-mono mt-0.5">{m.change}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Telemetry Stream */}
                  <div>
                    <div className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                      <span>Telemetri Operasional Terkini:</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-obsidian-950 border border-slate-800 text-xs font-mono text-slate-300">
                      {">"} {activeBranch.telemetrySummary}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SIMULATOR / INTERACTIVE ENGINE */}
          {activeTab === 'simulator' && (
            <div className="space-y-6">
              {project.id === 'laundryhub' && (
                <div className="glass-panel p-6 rounded-2xl border border-cyan-500/30 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div>
                      <div className="text-xs font-mono text-cyan-400 font-bold uppercase">Simulator IoT Mesin Cuci & Kasir</div>
                      <h4 className="text-lg font-bold text-white">Monitoring Mesin Laundry & Cetak Bluetooth Thermal ESC/POS</h4>
                    </div>
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                      ESC/POS 58mm/80mm
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-obsidian-900 border border-slate-800">
                      <div className="text-slate-400">Washer #01 (Front Load)</div>
                      <div className="text-emerald-400 font-bold font-mono mt-1">RUNNING (18m sisa)</div>
                    </div>
                    <div className="p-3 rounded-xl bg-obsidian-900 border border-slate-800">
                      <div className="text-slate-400">Washer #02 (Front Load)</div>
                      <div className="text-slate-300 font-bold font-mono mt-1">IDLE / READY</div>
                    </div>
                    <div className="p-3 rounded-xl bg-obsidian-900 border border-slate-800">
                      <div className="text-slate-400">Dryer #01 (Gas Heavy)</div>
                      <div className="text-amber-400 font-bold font-mono mt-1">HEATING (25m sisa)</div>
                    </div>
                    <div className="p-3 rounded-xl bg-obsidian-900 border border-slate-800">
                      <div className="text-slate-400">Dryer #02 (Gas Heavy)</div>
                      <div className="text-emerald-400 font-bold font-mono mt-1">COMPLETED</div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-obsidian-900 border border-slate-800 text-xs font-mono space-y-1">
                    <div className="text-cyan-400 font-bold">Struk Kasir Sample:</div>
                    <div className="text-slate-300">ORDER #LHB-9824 • 5.0 Kg Cuci Kering Setrika • Rp 45.000 (QRIS LUNAS)</div>
                  </div>
                </div>
              )}

              {project.id === 'kostku' && (
                <div className="glass-panel p-6 rounded-2xl border border-emerald-500/30 space-y-4">
                  <div className="pb-3 border-b border-slate-800">
                    <div className="text-xs font-mono text-emerald-400 font-bold uppercase">Kalkulator Penghematan Pemilik Kos</div>
                    <h4 className="text-lg font-bold text-white">0% Komisi KostKu vs Potongan 15% Marketplace Konvensional</h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-mono text-slate-300 block mb-1">
                        Jumlah Kamar: <strong className="text-emerald-400">{rooms} Kamar</strong>
                      </label>
                      <input
                        type="range"
                        min="10"
                        max="100"
                        value={rooms}
                        onChange={(e) => setRooms(parseInt(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-mono text-slate-300 block mb-1">
                        Harga Sewa / Kamar: <strong className="text-emerald-400">Rp {rentPrice.toLocaleString('id-ID')}</strong>
                      </label>
                      <input
                        type="range"
                        min="800000"
                        max="3000000"
                        step="100000"
                        value={rentPrice}
                        onChange={(e) => setRentPrice(parseInt(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-800 flex items-center justify-between">
                    <div>
                      <div className="text-xs text-slate-400">Penghematan Pemilik Kos Setiap Bulan:</div>
                      <div className="text-xl font-bold font-mono text-emerald-300">
                        + Rp {(rooms * rentPrice * 0.15 - 99000).toLocaleString('id-ID')}
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded bg-emerald-500 text-obsidian-950 font-bold text-xs font-mono">
                      HEMAT 99.8%
                    </span>
                  </div>
                </div>
              )}

              {project.id === 'ares-quant' && (
                <div className="glass-panel p-6 rounded-2xl border border-amber-500/30 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div>
                      <div className="text-xs font-mono text-amber-400 font-bold uppercase">DRL Inference Backtester</div>
                      <h4 className="text-lg font-bold text-white">Gen-34 Pyramid Net pada 363.810 M1 Candle XAUUSD</h4>
                    </div>
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                      Sharpe 4.93 | RF 33.09x
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(['London', 'NewYork', 'Tokyo'] as const).map(session => (
                      <button
                        key={session}
                        onClick={() => setQuantRegime(session)}
                        className={`py-2 px-3 rounded-lg text-xs font-mono font-semibold transition-all ${
                          quantRegime === session
                            ? 'bg-amber-500 text-obsidian-950'
                            : 'bg-obsidian-900 text-slate-400 border border-slate-800'
                        }`}
                      >
                        {session} Desk
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                    <div className="p-3 rounded-xl bg-obsidian-900 border border-slate-800">
                      <div className="text-slate-400">Win Rate:</div>
                      <div className="text-amber-400 font-bold text-base mt-0.5">68.4%</div>
                    </div>
                    <div className="p-3 rounded-xl bg-obsidian-900 border border-slate-800">
                      <div className="text-slate-400">Profit Factor:</div>
                      <div className="text-emerald-400 font-bold text-base mt-0.5">2.14</div>
                    </div>
                    <div className="p-3 rounded-xl bg-obsidian-900 border border-slate-800">
                      <div className="text-slate-400">Expectancy / Trade:</div>
                      <div className="text-cyan-400 font-bold text-base mt-0.5">+$5.40</div>
                    </div>
                    <div className="p-3 rounded-xl bg-obsidian-900 border border-slate-800">
                      <div className="text-slate-400">Auto-BEP Triggers:</div>
                      <div className="text-white font-bold text-base mt-0.5">142 Posisi</div>
                    </div>
                  </div>
                </div>
              )}

              {project.id === 'dinuslib-ai' && (
                <div className="glass-panel p-6 rounded-2xl border border-indigo-500/30 space-y-4">
                  <div className="pb-3 border-b border-slate-800">
                    <div className="text-xs font-mono text-indigo-400 font-bold uppercase">DinusLib 4S Paraphrase Engine</div>
                    <h4 className="text-lg font-bold text-white">Replikasi Standar Similarity Akademik UDINUS (Target &lt; 15%)</h4>
                  </div>

                  <div className="space-y-3">
                    <textarea
                      rows={3}
                      value={simText}
                      onChange={(e) => setSimText(e.target.value)}
                      className="w-full p-3 rounded-xl bg-obsidian-900 border border-slate-800 text-xs sm:text-sm text-slate-200"
                    />
                    <button
                      onClick={handleRunDinusLib}
                      disabled={simRunning}
                      className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-2"
                    >
                      <Sparkles className="w-4 h-4 text-cyan-300" />
                      <span>{simRunning ? 'Memproses 4S...' : 'Jalankan Uji 4S Humanizer'}</span>
                    </button>
                    {simTransformed && (
                      <div className="p-3.5 rounded-xl bg-obsidian-900 border border-slate-800 text-xs leading-relaxed text-emerald-300">
                        Hasil: {simTransformed} (Similarity: <strong className="text-emerald-400">{simScore}% - LOLOS</strong>)
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Default for other projects */}
              {!['laundryhub', 'kostku', 'ares-quant', 'dinuslib-ai'].includes(project.id) && (
                <div className="p-6 rounded-2xl bg-obsidian-900 border border-slate-800 text-xs space-y-2">
                  <div className="text-cyan-400 font-bold font-mono">Status Node Operasional:</div>
                  <p>
                    Node dan pipeline untuk {project.name} berjalan di cluster serverless Vercel dan Tailscale Mesh. 
                    Seluruh telemetri disinkronkan secara kontinu ke Obsidian Vault.
                  </p>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 bg-obsidian-900 border-t border-slate-800 flex items-center justify-between text-xs">
          <div className="text-slate-400 font-mono text-[11px] hidden sm:block">
            Entity: <strong>RIUPH Holding</strong> • Architect: {project.leadArchitect.split(' ')[0]}
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-obsidian-950 font-bold transition-all ml-auto"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
