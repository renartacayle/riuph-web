import React, { useState } from 'react';
import { 
  Network, 
  MapPin, 
  User, 
  Clock, 
  Activity, 
  Zap, 
  CheckCircle2, 
  AlertCircle,
  TrendingUp,
  Cpu,
  Layers,
  ChevronRight,
  Shield,
  FileText
} from 'lucide-react';
import { HEADQUARTERS_DATA } from '../data/ecosystemData';
import { Branch, Headquarters } from '../types';

export const BranchSwitcherMatrix: React.FC = () => {
  // Collect all branches flattened with their parent HQ
  const allBranchesWithHQ = HEADQUARTERS_DATA.flatMap(hq => 
    hq.branches.map(branch => ({ branch, hq }))
  );

  const [selectedBranchId, setSelectedBranchId] = useState<string>('laundry-kemang');

  const activeItem = allBranchesWithHQ.find(item => item.branch.id === selectedBranchId) || allBranchesWithHQ[0];
  const { branch, hq } = activeItem;

  return (
    <section id="branches" className="py-16 sm:py-20 border-b border-slate-800 bg-obsidian-900/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="pb-8 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-400 uppercase tracking-widest">
            <Network className="w-4 h-4" />
            <span>DISTRIBUTED NETWORK MATRIX</span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Matriks Multi-Cabang & Pusat Kendali Jarak Jauh
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-400 max-w-3xl">
            Satu layar kendali eksekutif untuk memonitor, mengalihkan kendali, dan memeriksa telemetri dari seluruh cabang 
            operasional fisik maupun virtual desk di seluruh Indonesia dan cloud node internasional.
          </p>
        </div>

        {/* Interactive Layout: Left Branch List, Right Telemetry Dashboard */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Branch Switcher Navigation */}
          <div className="lg:col-span-5 space-y-3 max-h-[750px] overflow-y-auto pr-1">
            <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Daftar Cabang Aktif ({allBranchesWithHQ.length} Titik)</span>
              <span className="text-[11px] text-cyan-400">Pilih untuk beralih</span>
            </div>

            {allBranchesWithHQ.map(({ branch: b, hq: parentHq }) => {
              const isSelected = b.id === selectedBranchId;
              return (
                <div
                  key={b.id}
                  onClick={() => setSelectedBranchId(b.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-cyan-950/80 via-obsidian-900 to-obsidian-850 border-cyan-500/80 shadow-lg shadow-cyan-950/60 ring-1 ring-cyan-500/30'
                      : 'bg-obsidian-950/70 border-slate-800/80 hover:border-slate-700 hover:bg-obsidian-900/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800/60">
                      {b.code}
                    </span>
                    <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      {b.status}
                    </span>
                  </div>

                  <div className="text-sm font-bold text-white mt-2 flex items-center justify-between">
                    <span>{b.name}</span>
                    {isSelected && <ChevronRight className="w-4 h-4 text-cyan-400" />}
                  </div>

                  <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                    <span className="truncate">{b.city}</span>
                    <span className="text-slate-600">•</span>
                    <span className="text-slate-300 font-mono text-[11px] truncate">{parentHq.name.split(' ')[0]}</span>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-800/70 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>{b.metrics[0]?.label}: <strong className="text-cyan-300">{b.metrics[0]?.value}</strong></span>
                    <span className="text-slate-500">{b.operatingHours.split(' ')[0]}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Live Branch Telemetry Dashboard */}
          <div className="lg:col-span-7 glass-panel p-6 sm:p-8 rounded-2xl border border-slate-700/80 relative overflow-hidden">
            
            {/* Top Indicator */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 text-xs font-mono font-bold rounded bg-cyan-950 border border-cyan-800 text-cyan-300">
                    KODE: {branch.code}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    DIVISI: <strong className="text-slate-200">{hq.category}</strong>
                  </span>
                </div>
                <h3 className="text-2xl font-extrabold text-white mt-1.5 tracking-tight">
                  {branch.name}
                </h3>
              </div>

              <div className="px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-800/80 text-emerald-300 text-xs font-mono flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                <span>STATUS: {branch.status.toUpperCase()}</span>
              </div>
            </div>

            {/* Branch Details Grid */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-obsidian-950/80 border border-slate-800/80 space-y-1">
                <div className="text-slate-400 flex items-center gap-1.5 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Alamat Fisik / Lokasi Node:</span>
                </div>
                <div className="text-slate-200 font-medium pl-5">{branch.address}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-obsidian-950/80 border border-slate-800/80 space-y-1">
                <div className="text-slate-400 flex items-center gap-1.5 font-medium">
                  <User className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Penanggung Jawab / PIC Cabang:</span>
                </div>
                <div className="text-slate-200 font-semibold pl-5">{branch.picName}</div>
                <div className="text-[11px] text-slate-400 pl-5">{branch.picRole}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-obsidian-950/80 border border-slate-800/80 space-y-1">
                <div className="text-slate-400 flex items-center gap-1.5 font-medium">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Jam Operasional & Shift:</span>
                </div>
                <div className="text-slate-200 font-medium pl-5">{branch.operatingHours}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-obsidian-950/80 border border-slate-800/80 space-y-1">
                <div className="text-slate-400 flex items-center gap-1.5 font-medium">
                  <Zap className="w-3.5 h-3.5 text-purple-400" />
                  <span>Unit / Perangkat IoT Terpasang:</span>
                </div>
                <div className="text-slate-200 font-medium pl-5">{branch.activeUnitsOrDevices}</div>
              </div>
            </div>

            {/* Metrics KPI Cards */}
            <div className="mt-6">
              <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-3">
                Key Performance Indicators (KPI Real-Time Cabang):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {branch.metrics.map((metric, mIdx) => (
                  <div key={mIdx} className="p-4 rounded-xl bg-obsidian-950 border border-slate-800 flex flex-col justify-between">
                    <span className="text-[11px] text-slate-400">{metric.label}</span>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-lg font-bold text-white font-mono">{metric.value}</span>
                      {metric.change && (
                        <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/60 px-1 rounded">
                          {metric.change}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Operational Telemetry Stream */}
            <div className="mt-6 p-4 rounded-xl bg-obsidian-950 border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400">
                  <Activity className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                  <span>TELEMETRI KONDISI OPERASIONAL CABANG:</span>
                </div>
                <span className="text-[10px] font-mono text-slate-500">SYNC INTERVAL: 3.0s</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 font-mono bg-obsidian-900 p-3 rounded-lg border border-slate-800/80">
                {">"} {branch.telemetrySummary}
              </p>
            </div>

            {/* Branch Features / Capabilities */}
            <div className="mt-6">
              <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                Fitur & Layanan Aktif di Cabang Ini:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
                {branch.features.map((feat, fIdx) => (
                  <div key={fIdx} className="flex items-center gap-2 p-2 rounded-lg bg-obsidian-950/60 border border-slate-800/60">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Parent HQ Link Back */}
            <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>Induk Divisi: <strong className="text-white">{hq.name}</strong></span>
              <span className="font-mono text-[11px] text-cyan-400">{hq.codename}</span>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
