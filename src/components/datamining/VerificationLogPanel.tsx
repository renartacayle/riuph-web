import React from 'react';
import { Trash2 } from 'lucide-react';
import { formatIdr } from '../../utils/dataminingEngine';

export interface VerificationLogRow {
  id: string;
  timestamp: string;
  testerNameMasked: string;
  subjectLabelMasked: string;
  monthlyRent: number;
  depositIdr: number;
  daysPastDue: number;
  paymentChannel: string;
  syncStatus?: string;
  probDefaultPct: number;
  tierTitle: string;
  tierBadge: 'danger' | 'warning' | 'success';
  engine: string;
  actualOutcome?: 0 | 1 | null;
}

export interface VerificationLogPanelProps {
  logs: VerificationLogRow[];
  pastelBadge: Record<'danger' | 'warning' | 'success', string>;
  onClear: () => void;
  onRecordOutcome: (logId: string, outcome: 0 | 1) => void;
}

export const VerificationLogPanel: React.FC<VerificationLogPanelProps> = ({
  logs,
  pastelBadge,
  onClear,
  onRecordOutcome,
}) => {
  if (logs.length === 0) return null;

  const labeled = logs.filter((l) => l.actualOutcome === 0 || l.actualOutcome === 1);
  const matchedCount = labeled.filter((l) => {
    const predPos = l.tierBadge === 'danger' || l.tierBadge === 'warning' ? 1 : 0;
    return predPos === l.actualOutcome;
  }).length;

  return (
    <section className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#161615]">
            Catatan Uji Sesi Browser Anda (Privat Lokal · Identitas Diblur · {logs.length} Tes)
          </h3>
          <p className="text-xs text-[#787774]">
            Hanya terlihat di sesi browser Anda; catat outcome aktual (Lunas / Nunggak) untuk membangun dataset ground-truth nyata.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {labeled.length > 0 && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-[#EDF3EC] text-[#346538] border border-[#BFE0C2]">
              Ground-Truth Lapangan: {matchedCount}/{labeled.length} tepat (
              {Math.round((matchedCount / labeled.length) * 100)}%)
            </span>
          )}
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#D8D7D2] hover:border-[#9F2F2D] text-xs font-mono text-[#5C5B57] hover:text-[#9F2F2D] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Bersihkan Catatan</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E5E5E0] text-[11px] font-mono uppercase tracking-[0.04em] text-[#787774]">
              <th className="py-2 pr-3">Waktu</th>
              <th className="py-2 px-3">Penguji (Diblur)</th>
              <th className="py-2 px-3">Skenario (Diblur)</th>
              <th className="py-2 px-3 text-right">Sewa / Deposit / Overdue</th>
              <th className="py-2 px-3 text-right">Skor Risiko</th>
              <th className="py-2 px-3">Kanal &amp; Sinkron</th>
              <th className="py-2 px-3">Hasil Tier SLA</th>
              <th className="py-2 pl-3 text-right">Outcome Aktual</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAEAEA]">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-[#FBFBFA]">
                <td className="py-3 pr-3 font-mono text-[#787774] whitespace-nowrap">{log.timestamp}</td>
                <td className="py-3 px-3">
                  <span className="font-mono font-semibold text-[#161615] blur-[7px] select-none pointer-events-none inline-block bg-[#EAEAEA] px-1.5 py-0.5 rounded">
                    {log.testerNameMasked}
                  </span>
                </td>
                <td className="py-3 px-3">
                  <span className="font-mono text-[#5C5B57] blur-[7px] select-none pointer-events-none inline-block bg-[#EAEAEA] px-1.5 py-0.5 rounded">
                    {log.subjectLabelMasked}
                  </span>
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-[#5C5B57] whitespace-nowrap">
                  {formatIdr(log.monthlyRent)} · Dep {formatIdr(log.depositIdr)} · {log.daysPastDue}hr
                </td>
                <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#161615]">
                  {log.probDefaultPct.toFixed(2)}%
                </td>
                <td className="py-3 px-3 text-[11px] font-mono text-[#5C5B57]">
                  <div>{log.paymentChannel}</div>
                  <div className="text-[10px] text-[#787774]">{log.syncStatus || 'Privat Lokal'}</div>
                </td>
                <td className="py-3 px-3">
                  <span
                    className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-mono border whitespace-nowrap ${pastelBadge[log.tierBadge]}`}
                  >
                    {log.tierTitle.split('(')[0].trim()}
                  </span>
                </td>
                <td className="py-3 pl-3 text-right whitespace-nowrap">
                  <div className="inline-flex gap-1 font-mono text-[10px]">
                    <button
                      type="button"
                      onClick={() => onRecordOutcome(log.id, 0)}
                      className={`px-2 py-0.5 rounded border cursor-pointer ${
                        log.actualOutcome === 0
                          ? 'bg-[#346538] text-white border-[#346538]'
                          : 'bg-white text-[#5C5B57] border-[#D8D7D2] hover:border-[#346538]'
                      }`}
                    >
                      ✓ Lunas
                    </button>
                    <button
                      type="button"
                      onClick={() => onRecordOutcome(log.id, 1)}
                      className={`px-2 py-0.5 rounded border cursor-pointer ${
                        log.actualOutcome === 1
                          ? 'bg-[#9F2F2D] text-white border-[#9F2F2D]'
                          : 'bg-white text-[#5C5B57] border-[#D8D7D2] hover:border-[#9F2F2D]'
                      }`}
                    >
                      ✕ Nunggak
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
