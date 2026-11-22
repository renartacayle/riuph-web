import React, { useState, useEffect, useRef } from 'react';
import { Terminal as TerminalIcon, X, CornerDownLeft } from 'lucide-react';
import { HEADQUARTERS_DATA, EXECUTIVE_PROFILE } from '../data/ecosystemData';

interface InteractiveTerminalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CommandHistoryItem {
  command: string;
  output: string | React.ReactNode;
}

const QUICK_COMMANDS = ['status', 'hqs', 'branches', 'portfolio', 'whoami', 'vault', 'deploy', 'clear'];

export const InteractiveTerminal: React.FC<InteractiveTerminalProps> = ({ isOpen, onClose }) => {
  const [inputVal, setInputVal] = useState<string>('');
  const [history, setHistory] = useState<CommandHistoryItem[]>([
    {
      command: 'riuph --version',
      output: 'RIUPH Executive CLI v4.2.0 (x86_64-linux-gnu). All systems operational.',
    },
    {
      command: 'help',
      output: 'Perintah yang tersedia: status, hqs, branches, whoami, vault, deploy, clear, exit',
    },
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [history, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCommand = (cmd: string) => {
    const trimmed = cmd.trim().toLowerCase();
    let res: string | React.ReactNode = '';

    switch (trimmed) {
      case 'help':
        res = (
          <div className="space-y-1 text-[#D0DAE6]">
            <div>
              <strong className="text-teal-300">status</strong> - Periksa telemetri sistem &amp;
              status seluruh HQ
            </div>
            <div>
              <strong className="text-teal-300">hqs</strong> - Tampilkan 6 Divisi Induk Headquarters
            </div>
            <div>
              <strong className="text-teal-300">branches</strong> - Tampilkan seluruh cabang fisik
              &amp; virtual desk
            </div>
            <div>
              <strong className="text-cyan-300">portfolio</strong> - Buka terminal portofolio CRT Renarta di terminal.riuph.me
            </div>
            <div>
              <strong className="text-teal-300">whoami</strong> - Tampilkan profil eksekutif &amp;
              arsitek RIUPH
            </div>
            <div>
              <strong className="text-teal-300">vault</strong> - Ringkasan basis pengetahuan 680+
              catatan Obsidian
            </div>
            <div>
              <strong className="text-teal-300">deploy</strong> - Informasi pipeline deployment
              Vercel &amp; GitHub
            </div>
            <div>
              <strong className="text-teal-300">clear</strong> - Bersihkan riwayat konsol
            </div>
            <div>
              <strong className="text-teal-300">exit</strong> - Tutup terminal interaktif
            </div>
          </div>
        );
        break;

      case 'status':
        res = (
          <div className="space-y-1 text-emerald-300 font-mono text-xs tabular-nums">
            <div>[OK] RIUPH Holding Core: OPERATIONAL (99.98% Uptime)</div>
            <div>[OK] KostKu Spatial Living (Tembalang, Pleburan, Sekaran): ONLINE (184 Rooms)</div>
            <div className="text-amber-300">
              [DEV] LaundryHub Multi-Outlet (Kemang, Bintaro, Tebet): DALAM PENGEMBANGAN (24 Mesin
              IoT)
            </div>
            <div>[OK] Ares DRL Quant Lab (London, NY, Tokyo): ONLINE (Sharpe 4.93, RF 33.09x)</div>
            <div>[OK] DinusLib Academic 4S Engine (FIK &amp; Library Hub): CALIBRATED (Sim &lt; 15%)</div>
            <div>[OK] HRD ATS Candidate Screener: ACTIVE (7 Core Engines)</div>
            <div>[OK] Creative Multimedia &amp; Cloud Nodes: ACTIVE (Tailscale Mesh Connected)</div>
          </div>
        );
        break;

      case 'hqs':
        res = (
          <div className="space-y-1.5 text-xs text-[#D0DAE6]">
            {HEADQUARTERS_DATA.map((h) => (
              <div key={h.id} className="border-b border-white/[0.07] pb-1">
                <span className="text-teal-300 font-bold font-mono">[{h.category}]</span>{' '}
                <strong className="text-[#F4F6F9]">{h.name}</strong> ({h.codename}) -{' '}
                {h.branches.length} Cabang Aktif
              </div>
            ))}
          </div>
        );
        break;

      case 'branches':
        res = (
          <div className="space-y-1 text-xs text-[#D0DAE6]">
            {HEADQUARTERS_DATA.flatMap((h) => h.branches).map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-1"
              >
                <span className="font-mono text-teal-300">{b.code}</span>
                <span className="font-semibold text-[#F4F6F9]">{b.name}</span>
                <span className="text-[#8E9CB0]">{b.city}</span>
                <span className="text-emerald-300 font-mono">[{b.status}]</span>
              </div>
            ))}
          </div>
        );
        break;

      case 'portfolio':
      case 'terminal':
        res = (
          <div className="space-y-1 text-xs">
            <div className="text-cyan-300 font-bold">Portofolio Web Terminal Retro CRT Renarta:</div>
            <div>
              URL:{' '}
              <a
                href="https://terminal.riuph.me"
                target="_blank"
                rel="noreferrer"
                className="underline text-fuchsia-400 font-mono font-bold"
              >
                https://terminal.riuph.me
              </a>
            </div>
            <div className="text-slate-400">
              Dilengkapi Web Audio API mechanical synthesizer, scanline shaders, dan 5 repositori aktif.
            </div>
          </div>
        );
        break;

      case 'whoami':
        res = (
          <div className="space-y-1 text-xs text-[#D0DAE6]">
            <div>
              <strong className="text-[#F4F6F9]">Nama:</strong> {EXECUTIVE_PROFILE.name} (
              {EXECUTIVE_PROFILE.alias})
            </div>
            <div>
              <strong className="text-[#F4F6F9]">Jabatan:</strong> {EXECUTIVE_PROFILE.role}
            </div>
            <div>
              <strong className="text-[#F4F6F9]">Entitas Legal:</strong>{' '}
              {EXECUTIVE_PROFILE.developerEntity}
            </div>
            <div>
              <strong className="text-[#F4F6F9]">Afiliasi:</strong>{' '}
              {EXECUTIVE_PROFILE.academicAffiliation} (NIM: {EXECUTIVE_PROFILE.nim})
            </div>
            <div>
              <strong className="text-[#F4F6F9]">Domisili:</strong> {EXECUTIVE_PROFILE.location}
            </div>
            <div>
              <strong className="text-[#F4F6F9]">Email:</strong> {EXECUTIVE_PROFILE.email}
            </div>
          </div>
        );
        break;

      case 'vault':
        res = (
          <div className="space-y-1 text-xs text-[#D0DAE6]">
            <div>
              Obsidian Knowledge Garden URL:{' '}
              <a
                href="https://vault.riuph.me"
                target="_blank"
                rel="noreferrer"
                className="text-teal-300 underline"
              >
                https://vault.riuph.me
              </a>
            </div>
            <div>Total Dokumen: 680+ Catatan Markdown terkurasi</div>
            <div>Percakapan Sinkron: 505 Dialog komprehensif</div>
            <div>Engine Publikasi: Quartz 4.0 Interactive Bi-Directional Graph</div>
          </div>
        );
        break;

      case 'deploy':
        res = (
          <div className="space-y-1 text-xs text-teal-300 font-mono">
            <div>Deployment Target: Vercel Production Cloud</div>
            <div>Git Remote: git@github.com:renartacayle/laundryhub.git &amp; kostku.git</div>
            <div>Live Ecosystem Apps:</div>
            <div>• LaundryHub: https://laundryhub.riuph.me</div>
            <div>• KostKu: https://kostku.riuph.me</div>
            <div>• Vault Garden: https://vault.riuph.me</div>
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

    setHistory((prev) => [...prev, { command: cmd, output: res }]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleCommand(inputVal);
      setInputVal('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cli-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-modal-in"
    >
      <div className="w-full max-w-3xl rounded-3xl p-1.5 bg-white/[0.03] border border-white/[0.1] shadow-[0_32px_90px_rgba(0,0,0,0.8)]">
        <div className="rounded-[calc(1.5rem-6px)] bg-[#090C11] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] flex flex-col h-[540px] max-h-[85dvh] overflow-hidden">
          {/* Terminal Title Bar */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#0E131B] border-b border-white/[0.08]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup Terminal"
                className="w-3 h-3 rounded-full bg-rose-500/90 hover:bg-rose-400 inline-block cursor-pointer"
              />
              <span className="w-3 h-3 rounded-full bg-amber-400/80 inline-block" />
              <span className="w-3 h-3 rounded-full bg-emerald-400/80 inline-block" />
              <span
                id="cli-modal-title"
                className="ml-2.5 font-mono text-xs text-[#D0DAE6] flex items-center gap-1.5 font-medium"
              >
                <TerminalIcon className="w-3.5 h-3.5 text-teal-400" strokeWidth={1.75} />
                <span>riuph-executive-console ~ bash</span>
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup console"
              className="text-[#8E9CB0] hover:text-[#F4F6F9] p-1 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Terminal Body */}
          <div className="flex-1 p-4 sm:p-5 overflow-y-auto font-mono text-xs space-y-3.5">
            <div className="text-[#7F8B9E] text-[11px]">
              Selamat datang di RIUPH Central Shell. Ketik{' '}
              <span className="text-teal-300 font-semibold">&apos;help&apos;</span> atau pilih
              perintah cepat di bawah.
            </div>

            {history.map((item, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center gap-2 text-teal-400">
                  <span className="text-emerald-400 font-semibold">renarta@riuph-hq:~$</span>
                  <span className="text-[#F4F6F9]">{item.command}</span>
                </div>
                <div className="pl-4 text-[#C8D2DF] leading-relaxed">{item.output}</div>
              </div>
            ))}

            <div ref={bottomRef} />
          </div>

          {/* Quick Command Chips */}
          <div className="px-4 py-2 bg-[#0C1017] border-t border-white/[0.06] flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[10px] font-mono text-[#6F7C8F] mr-1 shrink-0">QUICK:</span>
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => handleCommand(cmd)}
                className="px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-teal-400/15 border border-white/[0.08] hover:border-teal-400/35 text-[11px] font-mono text-[#B8C1CE] hover:text-teal-300 transition-colors cursor-pointer shrink-0"
              >
                {cmd}
              </button>
            ))}
          </div>

          {/* Command Input Prompt */}
          <div className="p-3 bg-[#0E131B] border-t border-white/[0.08] flex items-center gap-2">
            <span className="font-mono text-xs text-emerald-400 font-semibold shrink-0">
              renarta@riuph-hq:~$
            </span>
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ketik perintah (status, hqs, branches, whoami, vault)..."
              autoFocus
              aria-label="Input perintah CLI RIUPH"
              className="flex-1 bg-transparent text-xs font-mono text-[#F4F6F9] focus:outline-none placeholder-[#657285]"
            />
            <button
              type="button"
              onClick={() => {
                handleCommand(inputVal);
                setInputVal('');
              }}
              aria-label="Eksekusi perintah"
              className="p-2 rounded-full bg-teal-400 hover:bg-teal-300 text-[#06070A] font-bold transition-colors cursor-pointer"
            >
              <CornerDownLeft className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
