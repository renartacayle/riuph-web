import React from 'react';
import { X, MapPin, User, Clock, Zap, CheckCircle2, Activity, ArrowRight, ShieldCheck } from 'lucide-react';
import { Branch, Headquarters } from '../types';

interface BranchDetailModalProps {
  branch: Branch | null;
  hq: Headquarters | null;
  onClose: () => void;
}

export const BranchDetailModal: React.FC<BranchDetailModalProps> = ({
  branch,
  hq,
  onClose,
}) => {
  if (!branch || !hq) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-obsidian-950 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-obsidian-900 to-obsidian-850 border-b border-slate-800 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-xs font-mono font-bold rounded bg-cyan-950 border border-cyan-800 text-cyan-300">
                {branch.code}
              </span>
              <span className="text-xs font-mono text-slate-400">
                DIVISI: <strong className="text-white">{hq.category}</strong>
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-white mt-1.5">
              {branch.name}
            </h3>
            <p className="text-xs text-cyan-400 font-mono mt-0.5">
              Induk: {hq.name} ({hq.codename})
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-obsidian-900 border border-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs sm:text-sm">
          
          {/* Status Banner */}
          <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800/60 flex items-center justify-between text-xs font-mono">
            <span className="flex items-center gap-2 text-emerald-300 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span>KONDISI CABANG: {branch.status.toUpperCase()}</span>
            </span>
            <span className="text-slate-400">Pusat Manajemen: RIUPH Central</span>
          </div>

          {/* Operational Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-obsidian-900/80 border border-slate-800 space-y-1">
              <div className="text-slate-400 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-semibold">Alamat Lokasi:</span>
              </div>
              <div className="text-slate-200 pl-5">{branch.address}</div>
            </div>

            <div className="p-3.5 rounded-xl bg-obsidian-900/80 border border-slate-800 space-y-1">
              <div className="text-slate-400 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-semibold">Penanggung Jawab (PIC):</span>
              </div>
              <div className="text-slate-200 pl-5 font-bold">{branch.picName}</div>
              <div className="text-[11px] text-slate-400 pl-5">{branch.picRole}</div>
            </div>

            <div className="p-3.5 rounded-xl bg-obsidian-900/80 border border-slate-800 space-y-1">
              <div className="text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-semibold">Waktu Operasional:</span>
              </div>
              <div className="text-slate-200 pl-5">{branch.operatingHours}</div>
            </div>

            <div className="p-3.5 rounded-xl bg-obsidian-900/80 border border-slate-800 space-y-1">
              <div className="text-slate-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-purple-400" />
                <span className="font-semibold">Unit IoT / Mesin Terhubung:</span>
              </div>
              <div className="text-slate-200 pl-5">{branch.activeUnitsOrDevices}</div>
            </div>
          </div>

          {/* Metrics */}
          <div>
            <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">
              Indikator Metrik Kunci:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {branch.metrics.map((m, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-obsidian-900 border border-slate-800">
                  <div className="text-[11px] text-slate-400">{m.label}</div>
                  <div className="text-base font-bold text-white font-mono mt-0.5">{m.value}</div>
                  {m.change && (
                    <div className="text-[10px] text-emerald-400 font-mono mt-0.5">{m.change}</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Telemetry Log */}
          <div>
            <div className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              <span>Laporan Telemetri Terakhir:</span>
            </div>
            <div className="p-3.5 rounded-xl bg-obsidian-900 border border-slate-800 text-xs font-mono text-slate-300">
              {branch.telemetrySummary}
            </div>
          </div>

          {/* Features */}
          <div>
            <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">
              Fitur & Layanan Aktif:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
              {branch.features.map((feat, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2 rounded-lg bg-obsidian-900/60 border border-slate-800/60">
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-obsidian-900 border-t border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-400 font-mono">RIUPH Multi-Branch Telemetry Engine</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-obsidian-950 font-bold transition-all"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
