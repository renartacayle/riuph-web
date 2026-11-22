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
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { Headquarters } from '../types';
import { ProjectLogo } from './ProjectLogo';
import confetti from 'canvas-confetti';

interface ProjectDetailViewProps {
  project: Headquarters | null;
  onClose: () => void;
}

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({
  project,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'branches' | 'simulator'>('overview');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');

  // Simulator states
  const [simText, setSimText] = useState(
    'Sistem informasi ini dirancang untuk mengelola arsip rekam medis klinik secara digital.'
  );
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
    if (!project) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const activeBranch =
    project.branches.find((b) => b.id === selectedBranchId) || project.branches[0];

  const isUnderDevelopment = project.badgeText.toLowerCase().includes('pengembangan');

  const handleRunDinusLib = () => {
    setSimRunning(true);
    setTimeout(() => {
      setSimRunning(false);
      setSimScore(8.4);
      setSimTransformed(
        'Penerapan perangkat lunak ini diorientasikan guna mereduksi redundansi arsip klinik dan meningkatkan akurasi data pasien.'
      );
      confetti({ particleCount: 35, spread: 60, origin: { y: 0.6 } });
    }, 600);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-modal-in"
    >
      {/* Outer Machined Bezel */}
      <div className="w-full max-w-4xl rounded-[2rem] p-1.5 bg-white/[0.03] border border-white/[0.1] shadow-[0_32px_90px_rgba(0,0,0,0.75)] flex flex-col max-h-[92dvh]">
        {/* Inner Core */}
        <div className="rounded-[calc(2rem-6px)] bg-[#0C0F14] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] overflow-hidden flex flex-col max-h-full">
          {/* Modal Top Banner */}
          <div className="p-6 sm:p-8 bg-[#0E131B] border-b border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-6 relative">
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal detail proyek"
              className="absolute top-4 right-4 p-2 rounded-full bg-[#121720] border border-white/[0.1] text-[#9FB0C4] hover:text-[#F4F6F9] hover:border-teal-400/40 transition-colors cursor-pointer"
              title="Tutup (ESC)"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>

            <div className="flex items-center gap-5 pr-8">
              <ProjectLogo id={project.id} size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="text-[10px] font-mono font-medium uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-white/[0.05] text-teal-300 border border-white/[0.09]">
                    {project.category}
                  </span>
                  <span className="text-[10px] font-mono text-[#7F8B9E]">
                    CODE: {project.codename}
                  </span>
                  <span
                    className={`text-[10px] font-mono flex items-center gap-1.5 font-semibold ${
                      isUnderDevelopment ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isUnderDevelopment ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
                      }`}
                    />
                    {project.badgeText}
                  </span>
                </div>

                <h2
                  id="project-modal-title"
                  className="font-display text-xl sm:text-2xl font-bold text-[#F4F6F9] tracking-tight"
                >
                  {project.name}
                </h2>
                <p className="text-xs sm:text-sm text-teal-300 font-medium mt-0.5">
                  {project.tagline}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full transition-all cursor-pointer active:scale-[0.98] ${
                    project.id === 'laundryhub'
                      ? 'bg-[#121720] hover:bg-[#171E2A] text-amber-200 border border-amber-400/35'
                      : 'bg-teal-400 hover:bg-teal-300 text-[#06070A]'
                  }`}
                >
                  <span>
                    {project.id === 'laundryhub'
                      ? 'Buka LaundryHub (Dalam Pengembangan)'
                      : 'Buka Web Aplikasi'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                </a>
              )}
              {project.downloadUrl && (
                <a
                  href={project.downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-full bg-[#121720] hover:bg-[#171E2A] text-[#E6ECF5] border border-white/[0.1] hover:border-teal-400/35 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                  <span>Akses Web PWA</span>
                </a>
              )}
            </div>
          </div>

          {/* Modal Navigation Tabs */}
          <div className="flex items-center gap-2 px-6 sm:px-8 border-b border-white/[0.08] bg-[#090C11] overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`py-3.5 px-4 text-xs sm:text-sm font-medium border-b-2 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'overview'
                  ? 'border-teal-400 text-teal-300'
                  : 'border-transparent text-[#8E9CB0] hover:text-[#E6ECF5]'
              }`}
            >
              <Layers className="w-4 h-4" strokeWidth={1.75} />
              <span>Ikhtisar &amp; Arsitektur</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('branches')}
              className={`py-3.5 px-4 text-xs sm:text-sm font-medium border-b-2 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'branches'
                  ? 'border-teal-400 text-teal-300'
                  : 'border-transparent text-[#8E9CB0] hover:text-[#E6ECF5]'
              }`}
            >
              <MapPin className="w-4 h-4" strokeWidth={1.75} />
              <span>Cabang &amp; Desk ({project.branches.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('simulator')}
              className={`py-3.5 px-4 text-xs sm:text-sm font-medium border-b-2 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                activeTab === 'simulator'
                  ? 'border-teal-400 text-teal-300'
                  : 'border-transparent text-[#8E9CB0] hover:text-[#E6ECF5]'
              }`}
            >
              <Cpu className="w-4 h-4" strokeWidth={1.75} />
              <span>Engine &amp; Simulator</span>
            </button>
          </div>

          {/* Modal Scrollable Body */}
          <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 text-[#C8D2DF]">
            {/* TAB 1: OVERVIEW & ARCHITECTURE */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {project.id === 'laundryhub' && (
                  <div className="p-4 rounded-2xl bg-amber-500/[0.07] border border-amber-400/25 flex items-start gap-3 text-xs text-amber-200">
                    <AlertTriangle
                      className="w-5 h-5 text-amber-400 shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <div>
                      <strong className="text-amber-300 font-semibold block text-sm mb-1">
                        Status: Modul Masih Dalam Pengembangan Aktif
                      </strong>
                      <p className="text-amber-200/90 leading-relaxed">
                        Sistem LaundryHub POS, integrasi mesin cuci IoT ESC/POS thermal printer, dan
                        sinkronisasi rantai pasok dropship B2B saat ini masih dalam fase pengujian
                        internal &amp; pengembangan intensif oleh tim RIUPH.
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="text-[11px] font-mono font-semibold text-[#7F8B9E] uppercase tracking-wider mb-2">
                    Deskripsi Sistem &amp; Ruang Lingkup
                  </h4>
                  <p className="text-xs sm:text-sm text-[#E6ECF5] leading-relaxed bg-[#121720] p-4 rounded-2xl border border-white/[0.07]">
                    {project.description}
                  </p>
                </div>

                <div>
                  <h4 className="text-[11px] font-mono font-semibold text-[#7F8B9E] uppercase tracking-wider mb-2.5">
                    Metrik Kunci &amp; Rapor Produksi
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {project.stats.map((s, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl bg-[#121720] border border-white/[0.07]"
                      >
                        <div className="text-[11px] text-[#8E9CB0]">{s.label}</div>
                        <div className="text-base sm:text-lg font-bold font-mono text-[#F4F6F9] mt-0.5 tabular-nums">
                          {s.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-[11px] font-mono font-semibold text-[#7F8B9E] uppercase tracking-wider mb-2.5">
                    Inovasi Teknis Unggulan
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-[#E6ECF5]">
                    {project.keyInnovations.map((inno, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 p-3 rounded-xl bg-[#121720]/70 border border-white/[0.06]"
                      >
                        <CheckCircle2
                          className="w-4 h-4 text-teal-400 shrink-0 mt-0.5"
                          strokeWidth={1.75}
                        />
                        <span>{inno}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-[11px] font-mono font-semibold text-[#7F8B9E] uppercase tracking-wider mb-2.5">
                    Framework &amp; Teknologi Utama
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {project.techStack.map((tech, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg text-xs font-mono bg-white/[0.04] border border-white/[0.08] text-[#D0DAE6]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#090C11] border border-white/[0.07] flex flex-wrap items-center justify-between gap-3 text-xs text-[#8E9CB0]">
                  <div>
                    Lead Architect:{' '}
                    <strong className="text-[#F4F6F9]">{project.leadArchitect}</strong>
                  </div>
                  <div>
                    Obsidian Note:{' '}
                    <span className="font-mono text-teal-300">{project.obsidianPath}</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: BRANCHES & OPERATIONAL DESKS */}
            {activeTab === 'branches' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#8E9CB0]">
                    Pilih cabang untuk memeriksa telemetri, PIC, dan KPI operasional:
                  </span>
                  <span className="text-xs font-mono text-teal-300 font-semibold tabular-nums">
                    {project.branches.length} CABANG TERKONEKSI
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {project.branches.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBranchId(b.id)}
                      className={`px-3.5 py-2 rounded-full text-xs font-mono font-medium transition-all flex items-center gap-2 cursor-pointer ${
                        selectedBranchId === b.id
                          ? 'bg-teal-400 text-[#06070A] font-semibold'
                          : 'bg-[#121720] text-[#D0DAE6] border border-white/[0.08] hover:border-teal-400/35'
                      }`}
                    >
                      <span>{b.code}</span>
                      <span className="font-sans font-semibold">
                        • {b.name.split('Cabang ')[1] || b.name}
                      </span>
                    </button>
                  ))}
                </div>

                {activeBranch && (
                  <div className="p-6 rounded-2xl bg-[#121720] border border-white/[0.09] space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
                      <div>
                        <div className="text-xs font-mono text-teal-400 font-semibold">
                          {activeBranch.code}
                        </div>
                        <h4 className="font-display text-xl font-bold text-[#F4F6F9] mt-0.5">
                          {activeBranch.name}
                        </h4>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-400/25 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        STATUS: {activeBranch.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-[#090C11] border border-white/[0.07] space-y-1">
                        <div className="text-[#8E9CB0] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                          <span className="font-semibold">Lokasi Alamat:</span>
                        </div>
                        <div className="text-[#E6ECF5] pl-5">{activeBranch.address}</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#090C11] border border-white/[0.07] space-y-1">
                        <div className="text-[#8E9CB0] flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.75} />
                          <span className="font-semibold">Penanggung Jawab (PIC):</span>
                        </div>
                        <div className="text-[#E6ECF5] pl-5 font-semibold">
                          {activeBranch.picName}
                        </div>
                        <div className="text-[11px] text-[#8E9CB0] pl-5">{activeBranch.picRole}</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#090C11] border border-white/[0.07] space-y-1">
                        <div className="text-[#8E9CB0] flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                          <span className="font-semibold">Jam Operasional:</span>
                        </div>
                        <div className="text-[#E6ECF5] pl-5">{activeBranch.operatingHours}</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#090C11] border border-white/[0.07] space-y-1">
                        <div className="text-[#8E9CB0] flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                          <span className="font-semibold">Perangkat / IoT Terpasang:</span>
                        </div>
                        <div className="text-[#E6ECF5] pl-5">
                          {activeBranch.activeUnitsOrDevices}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-mono font-semibold text-[#7F8B9E] uppercase tracking-wider mb-2">
                        Key Performance Indicators (KPI Cabang)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {activeBranch.metrics.map((m, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-xl bg-[#090C11] border border-white/[0.07]"
                          >
                            <div className="text-[11px] text-[#8E9CB0]">{m.label}</div>
                            <div className="text-base font-bold font-mono text-[#F4F6F9] mt-0.5 tabular-nums">
                              {m.value}
                            </div>
                            {m.change && (
                              <div className="text-[10px] text-emerald-400 font-mono mt-0.5 tabular-nums">
                                {m.change}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-mono font-semibold text-teal-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Telemetri Operasional Terkini</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#090C11] border border-white/[0.07] text-xs font-mono text-[#D0DAE6]">
                        {'>'} {activeBranch.telemetrySummary}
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
                  <div className="p-6 rounded-2xl bg-[#121720] border border-white/[0.09] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
                      <div>
                        <div className="text-[11px] font-mono text-teal-400 font-semibold uppercase">
                          Simulator IoT Mesin Cuci &amp; Kasir
                        </div>
                        <h4 className="font-display text-lg font-bold text-[#F4F6F9]">
                          Monitoring Mesin Laundry &amp; Cetak Bluetooth Thermal ESC/POS
                        </h4>
                      </div>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-white/[0.05] text-teal-300 border border-white/[0.08]">
                        ESC/POS 58mm/80mm
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-[#090C11] border border-white/[0.07]">
                        <div className="text-[#8E9CB0]">Washer #01 (Front Load)</div>
                        <div className="text-emerald-300 font-bold font-mono mt-1 tabular-nums">
                          RUNNING (18m sisa)
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#090C11] border border-white/[0.07]">
                        <div className="text-[#8E9CB0]">Washer #02 (Front Load)</div>
                        <div className="text-[#D0DAE6] font-bold font-mono mt-1">IDLE / READY</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#090C11] border border-white/[0.07]">
                        <div className="text-[#8E9CB0]">Dryer #01 (Gas Heavy)</div>
                        <div className="text-amber-300 font-bold font-mono mt-1 tabular-nums">
                          HEATING (25m sisa)
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#090C11] border border-white/[0.07]">
                        <div className="text-[#8E9CB0]">Dryer #02 (Gas Heavy)</div>
                        <div className="text-emerald-300 font-bold font-mono mt-1">COMPLETED</div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#090C11] border border-white/[0.07] text-xs font-mono space-y-1">
                      <div className="text-teal-400 font-bold">Struk Kasir Sample:</div>
                      <div className="text-[#D0DAE6] tabular-nums">
                        ORDER #LHB-9824 • 5.0 Kg Cuci Kering Setrika • Rp 45.000 (QRIS LUNAS)
                      </div>
                    </div>
                  </div>
                )}

                {project.id === 'kostku' && (
                  <div className="p-6 rounded-2xl bg-[#121720] border border-white/[0.09] space-y-4">
                    <div className="pb-3 border-b border-white/[0.08]">
                      <div className="text-[11px] font-mono text-teal-400 font-semibold uppercase">
                        Kalkulator Penghematan Pemilik Kos
                      </div>
                      <h4 className="font-display text-lg font-bold text-[#F4F6F9]">
                        0% Komisi KostKu vs Potongan 15% Marketplace Konvensional
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-mono text-[#D0DAE6] block mb-1.5 tabular-nums">
                          Jumlah Kamar: <strong className="text-teal-300">{rooms} Kamar</strong>
                        </label>
                        <input
                          type="range"
                          min="10"
                          max="100"
                          value={rooms}
                          onChange={(e) => setRooms(parseInt(e.target.value, 10))}
                          className="w-full accent-teal-400 cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-mono text-[#D0DAE6] block mb-1.5 tabular-nums">
                          Harga Sewa / Kamar:{' '}
                          <strong className="text-teal-300">
                            Rp {rentPrice.toLocaleString('id-ID')}
                          </strong>
                        </label>
                        <input
                          type="range"
                          min="800000"
                          max="3000000"
                          step="100000"
                          value={rentPrice}
                          onChange={(e) => setRentPrice(parseInt(e.target.value, 10))}
                          className="w-full accent-teal-400 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-teal-400/[0.07] border border-teal-400/25 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs text-[#9FB0C4]">
                          Penghematan Pemilik Kos Setiap Bulan:
                        </div>
                        <div className="text-xl font-bold font-mono text-teal-300 tabular-nums mt-0.5">
                          + Rp {(rooms * rentPrice * 0.15 - 99000).toLocaleString('id-ID')}
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-teal-400 text-[#06070A] font-bold text-xs font-mono tabular-nums">
                        HEMAT 99.8%
                      </span>
                    </div>
                  </div>
                )}

                {project.id === 'ares-quant' && (
                  <div className="p-6 rounded-2xl bg-[#121720] border border-white/[0.09] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
                      <div>
                        <div className="text-[11px] font-mono text-teal-400 font-semibold uppercase">
                          DRL Inference Backtester
                        </div>
                        <h4 className="font-display text-lg font-bold text-[#F4F6F9]">
                          Gen-34 Pyramid Net pada 363.810 M1 Candle XAUUSD
                        </h4>
                      </div>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded bg-white/[0.05] text-teal-300 border border-white/[0.08] tabular-nums">
                        Sharpe 4.93 | RF 33.09x
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(['London', 'NewYork', 'Tokyo'] as const).map((session) => (
                        <button
                          key={session}
                          type="button"
                          onClick={() => setQuantRegime(session)}
                          className={`py-2 px-3 rounded-xl text-xs font-mono font-semibold transition-colors cursor-pointer ${
                            quantRegime === session
                              ? 'bg-teal-400 text-[#06070A]'
                              : 'bg-[#090C11] text-[#9FB0C4] border border-white/[0.08] hover:text-[#F4F6F9]'
                          }`}
                        >
                          {session} Desk
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                      <div className="p-3 rounded-xl bg-[#090C11] border border-white/[0.07]">
                        <div className="text-[#8E9CB0]">Win Rate:</div>
                        <div className="text-teal-300 font-bold text-base mt-0.5 tabular-nums">
                          68.4%
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#090C11] border border-white/[0.07]">
                        <div className="text-[#8E9CB0]">Profit Factor:</div>
                        <div className="text-emerald-300 font-bold text-base mt-0.5 tabular-nums">
                          2.14
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#090C11] border border-white/[0.07]">
                        <div className="text-[#8E9CB0]">Expectancy / Trade:</div>
                        <div className="text-[#F4F6F9] font-bold text-base mt-0.5 tabular-nums">
                          +$5.40
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#090C11] border border-white/[0.07]">
                        <div className="text-[#8E9CB0]">Auto-BEP Triggers:</div>
                        <div className="text-[#F4F6F9] font-bold text-base mt-0.5 tabular-nums">
                          142 Posisi
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {project.id === 'dinuslib-ai' && (
                  <div className="p-6 rounded-2xl bg-[#121720] border border-white/[0.09] space-y-4">
                    <div className="pb-3 border-b border-white/[0.08]">
                      <div className="text-[11px] font-mono text-teal-400 font-semibold uppercase">
                        DinusLib 4S Paraphrase Engine
                      </div>
                      <h4 className="font-display text-lg font-bold text-[#F4F6F9]">
                        Replikasi Standar Similarity Akademik UDINUS (Target &lt; 15%)
                      </h4>
                    </div>

                    <div className="space-y-3">
                      <textarea
                        rows={3}
                        value={simText}
                        onChange={(e) => setSimText(e.target.value)}
                        aria-label="Teks input simulasi DinusLib"
                        className="w-full p-3.5 rounded-xl bg-[#090C11] border border-white/[0.1] text-xs sm:text-sm text-[#F4F6F9] focus:outline-none focus:border-teal-400/60"
                      />
                      <button
                        type="button"
                        onClick={handleRunDinusLib}
                        disabled={simRunning}
                        className="px-5 py-2.5 rounded-full bg-teal-400 hover:bg-teal-300 text-[#06070A] font-semibold text-xs flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <Sparkles className="w-4 h-4" strokeWidth={1.75} />
                        <span>{simRunning ? 'Memproses 4S...' : 'Jalankan Uji 4S Humanizer'}</span>
                      </button>
                      {simTransformed && (
                        <div className="p-3.5 rounded-xl bg-[#090C11] border border-emerald-400/25 text-xs leading-relaxed text-emerald-300 tabular-nums">
                          Hasil: {simTransformed} (Similarity:{' '}
                          <strong className="text-emerald-200">{simScore}% - LOLOS</strong>)
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {!['laundryhub', 'kostku', 'ares-quant', 'dinuslib-ai'].includes(project.id) && (
                  <div className="p-6 rounded-2xl bg-[#121720] border border-white/[0.08] text-xs sm:text-sm space-y-2">
                    <div className="text-teal-400 font-bold font-mono">Status Node Operasional:</div>
                    <p className="text-[#C8D2DF] leading-relaxed">
                      Node dan pipeline untuk {project.name} berjalan di cluster serverless Vercel
                      dan Tailscale Mesh. Seluruh telemetri disinkronkan secara kontinu ke Obsidian
                      Vault.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="p-4 sm:px-6 bg-[#090C11] border-t border-white/[0.08] flex items-center justify-between text-xs shrink-0">
            <div className="text-[#8E9CB0] font-mono text-[11px] hidden sm:block">
              Entity: <strong className="text-[#E6ECF5]">RIUPH Holding</strong> • Architect:{' '}
              {project.leadArchitect.split(' ')[0]}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full bg-teal-400 hover:bg-teal-300 text-[#06070A] font-semibold transition-colors ml-auto cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
