import React, { useState, useEffect, useRef } from 'react';
import { Terminal as TerminalIcon, X, Maximize2, Minimize2, CornerDownLeft } from 'lucide-react';
import { HEADQUARTERS_DATA, EXECUTIVE_PROFILE } from '../data/ecosystemData';

interface InteractiveTerminalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CommandHistoryItem {
  command: string;
  output: string | React.ReactNode;
}

export const InteractiveTerminal: React.FC<InteractiveTerminalProps> = ({ isOpen, onClose }) => {
  const [inputVal, setInputVal] = useState<string>('');
  const [history, setHistory] = useState<CommandHistoryItem[]>([
    {
      command: 'riuph --version',
      output: 'RIUPH Executive CLI v4.2.0 (x86_64-linux-gnu). All systems operational.'
    },
    {
      command: 'help',
      output: 'Perintah yang tersedia: status, hqs, branches, whoami, vault, deploy, clear, exit'
    }
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [history, isOpen]);

  if (!isOpen) return null;

  const handleCommand = (cmd: string) => {
    const trimmed = cmd.trim().toLowerCase();
    let res: string | React.ReactNode = '';

    switch (trimmed) {
      case 'help':
        res = (
          <div className="space-y-1 text-slate-300">
            <div><strong>status</strong> - Periksa telemetri sistem & status seluruh HQ</div>
            <div><strong>hqs</strong> - Tampilkan 6 Divisi Induk Headquarters</div>
            <div><strong>branches</strong> - Tampilkan seluruh 16 cabang fisik & virtual desk</div>
            <div><strong>whoami</strong> - Tampilkan profil eksekutif & arsitek RIUPH</div>
            <div><strong>vault</strong> - Ringkasan basis pengetahuan 680+ catatan Obsidian</div>
            <div><strong>deploy</strong> - Informasi pipeline deployment Vercel & GitHub</div>
            <div><strong>clear</strong> - Bersihkan riwayat konsol</div>
            <div><strong>exit</strong> - Tutup terminal interaktif</div>
          </div>
        );
        break;

      case 'status':
        res = (
          <div className="space-y-1 text-emerald-400 font-mono text-xs">
            <div>[OK] RIUPH Holding Core: OPERATIONAL (99.98% Uptime)</div>
            <div>[OK] KostKu Spatial Living (Tembalang, Pleburan, Sekaran): ONLINE (184 Rooms)</div>
            <div>[OK] LaundryHub Multi-Outlet (Kemang, Bintaro, Tebet): ONLINE (24 Mesin IoT)</div>
            <div>[OK] Ares DRL Quant Lab (London, NY, Tokyo): ONLINE (Sharpe 4.93, RF 33.09x)</div>
            <div>[OK] DinusLib Academic 4S Engine (FIK & Library Hub): CALIBRATED (Sim &lt; 15%)</div>
            <div>[OK] HRD ATS Candidate Screener: ACTIVE (7 Core Engines)</div>
            <div>[OK] Creative Multimedia & Cloud Nodes: ACTIVE (Tailscale Mesh Connected)</div>
          </div>
        );
        break;

      case 'hqs':
        res = (
          <div className="space-y-1.5 text-xs text-slate-300">
            {HEADQUARTERS_DATA.map(h => (
              <div key={h.id} className="border-b border-slate-800/80 pb-1">
                <span className="text-cyan-400 font-bold font-mono">[{h.category}]</span> <strong>{h.name}</strong> ({h.codename}) - {h.branches.length} Cabang Aktif
              </div>
            ))}
          </div>
        );
        break;

      case 'branches':
        res = (
          <div className="space-y-1 text-xs text-slate-300">
            {HEADQUARTERS_DATA.flatMap(h => h.branches).map(b => (
              <div key={b.id} className="flex items-center justify-between border-b border-slate-800/60 pb-0.5">
                <span className="font-mono text-cyan-300">{b.code}</span>
                <span className="font-semibold text-white">{b.name}</span>
                <span className="text-slate-400">{b.city}</span>
                <span className="text-emerald-400 font-mono">[{b.status}]</span>
              </div>
            ))}
          </div>
        );
        break;

      case 'whoami':
        res = (
          <div className="space-y-1 text-xs text-slate-300">
            <div><strong>Nama:</strong> {EXECUTIVE_PROFILE.name} ({EXECUTIVE_PROFILE.alias})</div>
            <div><strong>Jabatan:</strong> {EXECUTIVE_PROFILE.role}</div>
            <div><strong>Entitas Legal:</strong> {EXECUTIVE_PROFILE.developerEntity}</div>
            <div><strong>Afiliasi:</strong> {EXECUTIVE_PROFILE.academicAffiliation} (NIM: {EXECUTIVE_PROFILE.nim})</div>
            <div><strong>Domisili:</strong> {EXECUTIVE_PROFILE.location}</div>
            <div><strong>Email:</strong> {EXECUTIVE_PROFILE.email}</div>
          </div>
        );
        break;

      case 'vault':
        res = (
          <div className="space-y-1 text-xs text-slate-300">
            <div>Obsidian Knowledge Garden URL: <a href="https://antigravity-vault-sand.vercel.app" target="_blank" rel="noreferrer" className="text-cyan-400 underline">https://antigravity-vault-sand.vercel.app</a></div>
            <div>Total Dokumen: 680+ Catatan Markdown terkurasi</div>
            <div>Percakapan Sinkron: 505 Dialog komprehensif</div>
            <div>Engine Publikasi: Quartz 4.0 Interactive Bi-Directional Graph</div>
          </div>
        );
        break;

      case 'deploy':
        res = (
          <div className="space-y-1 text-xs text-cyan-300 font-mono">
            <div>Deployment Target: Vercel Production Cloud</div>
            <div>Git Remote: git@github.com:renartacayle/laundryhub.git & kostku.git</div>
            <div>Live Vercel Apps:</div>
            <div>• LaundryHub: https://laundryhub-rho.vercel.app/</div>
            <div>• KostKu: https://kostku-kohl.vercel.app/</div>
            <div>• Vault Garden: https://antigravity-vault-sand.vercel.app/</div>
          </div>
        );
        break;

      case 'clear':
        setHistory([]);
        return;

      case 'exit':
        onClose();
        return;

      case '':
        return;

      default:
        res = `Perintah '${cmd}' tidak dikenali. Ketik 'help' untuk daftar perintah yang valid.`;
        break;
    }

    setHistory(prev => [...prev, { command: cmd, output: res }]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleCommand(inputVal);
      setInputVal('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-3xl rounded-2xl border border-slate-700 bg-obsidian-950 shadow-2xl flex flex-col h-[520px] overflow-hidden">
        
        {/* Terminal Title Bar */}
        <div className="flex items-center justify-between px-4 py-3 bg-obsidian-900 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-500 inline-block cursor-pointer" onClick={onClose}></span>
            <span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span>
            <span className="ml-3 font-mono text-xs text-slate-300 flex items-center gap-1.5 font-semibold">
              <TerminalIcon className="w-3.5 h-3.5 text-cyan-400" />
              <span>riuph-executive-command-console ~ bash</span>
            </span>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Terminal Body */}
        <div className="flex-1 p-4 overflow-y-auto font-mono text-xs space-y-3">
          <div className="text-slate-500 text-[11px]">
            Selamat datang di RIUPH Central Shell. Ketik <span className="text-cyan-400 font-bold">'help'</span> untuk melihat bantuan.
          </div>

          {history.map((item, idx) => (
            <div key={idx} className="space-y-1">
              <div className="flex items-center gap-2 text-cyan-400">
                <span className="text-emerald-400 font-bold">oscar@riuph-hq:~$</span>
                <span className="text-white">{item.command}</span>
              </div>
              <div className="pl-4 text-slate-300">{item.output}</div>
            </div>
          ))}

          <div ref={bottomRef} />
        </div>

        {/* Command Input Prompt */}
        <div className="p-3 bg-obsidian-900 border-t border-slate-800 flex items-center gap-2">
          <span className="font-mono text-xs text-emerald-400 font-bold">oscar@riuph-hq:~$</span>
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ketik perintah (status, hqs, branches, whoami, vault)..."
            autoFocus
            className="flex-1 bg-transparent text-xs font-mono text-white focus:outline-none placeholder-slate-600"
          />
          <button
            onClick={() => {
              handleCommand(inputVal);
              setInputVal('');
            }}
            className="p-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-obsidian-950 font-bold"
          >
            <CornerDownLeft className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>
    </div>
  );
};
