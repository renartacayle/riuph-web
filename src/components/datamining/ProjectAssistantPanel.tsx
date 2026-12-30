import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { DataminingArtifacts, PredictionInput, PredictionResult } from '../../utils/dataminingEngine';
import {
  answerProjectQuestionDetailed,
  type ProjectChatContext,
  type ProjectChatHistoryItem,
  type WhatIfApplyPayload,
} from '../../utils/projectAssistant';

interface ProjectAssistantPanelProps {
  pythonApiUrl: string;
  pythonOnline: boolean;
  artifacts: DataminingArtifacts;
  formInput: PredictionInput;
  prediction: PredictionResult;
  onApplyWhatIf: (ap: WhatIfApplyPayload) => void;
}

interface ChatMessageItem {
  role: 'user' | 'assistant';
  text: string;
  engine?: string;
  intent?: string;
  suggestions?: string[];
  apply_payload?: WhatIfApplyPayload;
}

const INITIAL_CHAT_MESSAGE: ChatMessageItem = {
  role: 'assistant',
  text:
    'Halo! Saya Asisten AI Proyek KostKu (Grounded RAG + Live ML, gratis tanpa API key).\n' +
    'Coba tanya santai seperti "Cara pakai web ini gimana?", uji langsung "Berapa sewa maksimal biar gaji 4jt aman?", atau tanya teknis sidang UAS seperti "Kenapa pakai Hierarchy ML?".',
  engine: 'KostKu Grounded Project Assistant',
  intent: 'greeting_only',
  suggestions: [
    'Cara pakai web ini gimana?',
    'Berapa sewa maksimal biar gaji 4jt aman?',
    'Apa bedanya hijau, kuning, dan merah?',
  ],
};

export const ProjectAssistantPanel: React.FC<ProjectAssistantPanelProps> = ({
  pythonApiUrl,
  pythonOnline,
  artifacts,
  formInput,
  prediction,
  onApplyWhatIf,
}) => {
  const [chatInput, setChatInput] = useState<string>('');
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [chatCategory, setChatCategory] = useState<'umum' | 'whatif' | 'dosen'>('umum');
  const [showChatStats, setShowChatStats] = useState<boolean>(false);
  const [chatStatsLoading, setChatStatsLoading] = useState<boolean>(false);
  const [chatStats, setChatStats] = useState<{
    total_queries: number;
    avg_latency_ms: number;
    oos_rate_pct: number;
    whatif_rate_pct: number;
    privacy_mode: string;
    top_intents: Array<{ intent: string; count: number; share_pct: number }>;
  } | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([INITIAL_CHAT_MESSAGE]);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chatMessages, chatLoading]);

  const fetchChatStats = useCallback(() => {
    setChatStatsLoading(true);
    const baseApi = pythonApiUrl.replace(/\/$/, '');
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 5000);
    fetch(`${baseApi}/api/chat/stats`, { signal: ctrl.signal })
      .then(async (r) => {
        const ct = r.headers.get('content-type') ?? '';
        if (!r.ok || !ct.includes('application/json')) throw new Error(`HTTP ${r.status}`);
        const data = await r.json();
        if (data && data.status === 'ok') {
          setChatStats({
            total_queries: Number(data.total_queries ?? 0),
            avg_latency_ms: Number(data.avg_latency_ms ?? 0),
            oos_rate_pct: Number(data.oos_rate_pct ?? 0),
            whatif_rate_pct: Number(data.whatif_rate_pct ?? 0),
            privacy_mode: String(data.privacy_mode ?? 'anonymous_aggregate_no_pii'),
            top_intents: Array.isArray(data.top_intents) ? data.top_intents.slice(0, 6) : [],
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        window.clearTimeout(timer);
        setChatStatsLoading(false);
      });
  }, [pythonApiUrl]);

  const handleAskProjectAssistant = useCallback(
    (rawQuestion: string) => {
      const cleanQ = rawQuestion.trim();
      if (!cleanQ || chatLoading) return;
      setChatMessages((prev) => [...prev, { role: 'user', text: cleanQ }]);
      setChatLoading(true);
      const baseApi = pythonApiUrl.replace(/\/$/, '');
      const ctx: ProjectChatContext = {
        prob_default_pct: prediction.prob_default_pct,
        tier_title: prediction.tier_title,
        tier_badge: prediction.tier_badge,
        scoring_mode_used: prediction.scoring_mode_used,
        engine: prediction.engine,
        discretionary_cash_idr: prediction.audit_metrics.discretionary_cash_idr,
        total_room_bill_idr: prediction.audit_metrics.total_room_bill_idr,
        bill_to_income_ratio: prediction.audit_metrics.bill_to_income_ratio,
        rent_to_income_ratio: prediction.audit_metrics.rent_to_income_ratio,
        Monthly_Rent: formInput.Monthly_Rent,
        Income_Est: formInput.Income_Est,
        Deposit_IDR: formInput.Deposit_IDR,
        Basic_Living_Cost: formInput.Basic_Living_Cost,
        Late_History_Count: formInput.Late_History_Count,
        Days_Past_Due: formInput.Days_Past_Due,
        Room_Type: formInput.Room_Type,
        Dependents_Count: formInput.Dependents_Count,
        Commute_Distance_Km: formInput.Commute_Distance_Km,
        stage_breakdown: prediction.stage_breakdown,
        top_drivers: prediction.audit_metrics.normalized_top_features?.slice(0, 3),
      };
      const recentHistory: ProjectChatHistoryItem[] = chatMessages.slice(-6).map((m) => ({
        role: m.role,
        text: m.text.slice(0, 400),
        intent: m.intent,
        apply_payload: m.apply_payload,
      }));
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 6000);
      fetch(`${baseApi}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: cleanQ, context: ctx, history: recentHistory }),
        signal: ctrl.signal,
      })
        .then(async (r) => {
          const contentType = r.headers.get('content-type') ?? '';
          if (!r.ok || !contentType.includes('application/json')) {
            throw new Error(`Invalid response HTTP ${r.status}`);
          }
          const data = (await r.json()) as {
            status?: string;
            answer?: string;
            engine?: string;
            intent?: string;
            suggestions?: string[];
            apply_payload?: WhatIfApplyPayload;
          };
          if (!data.answer) throw new Error('Empty answer');
          setChatMessages((prev) => [
            ...prev,
            {
              role: 'assistant',
              text: data.answer!,
              engine: data.engine || 'KostKu API Assistant',
              intent: data.intent,
              suggestions: Array.isArray(data.suggestions) ? data.suggestions.slice(0, 3) : undefined,
              apply_payload: data.apply_payload,
            },
          ]);
          if (showChatStats) fetchChatStats();
        })
        .catch(() => {
          const fallbackRes = answerProjectQuestionDetailed(cleanQ, artifacts, ctx, recentHistory);
          setChatMessages((prev) => [
            ...prev,
            {
              role: 'assistant',
              text: fallbackRes.answer,
              engine: fallbackRes.engine,
              intent: fallbackRes.intent,
              suggestions: fallbackRes.suggestions,
              apply_payload: fallbackRes.apply_payload,
            },
          ]);
        })
        .finally(() => {
          window.clearTimeout(timer);
          setChatLoading(false);
        });
    },
    [artifacts, chatLoading, chatMessages, fetchChatStats, formInput, prediction, pythonApiUrl, showChatStats]
  );

  return (
    <section
      data-fox-surface="true"
      className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#346538]">
            Asisten AI KostKu · Grounded RAG + Counterfactual &amp; Live What-If ML
          </div>
          <h3 className="text-base font-semibold text-[#161615]">
            Tanya Jawab Interaktif untuk Pemilik Kost, Penyewa &amp; Dosen UAS
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-[#EEF5EE] text-[#346538] border border-[#CFE3D0]">
            {pythonOnline ? 'API /api/chat Live' : 'Local Edge RAG'}
          </span>
          <button
            type="button"
            onClick={() => {
              const next = !showChatStats;
              setShowChatStats(next);
              if (next) fetchChatStats();
            }}
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border cursor-pointer ${
              showChatStats
                ? 'bg-[#161615] text-white border-[#161615]'
                : 'bg-[#F7F6F3] text-[#5C5B57] border-[#E5E5E0] hover:border-[#161615] hover:text-[#161615]'
            }`}
          >
            Statistik AI
          </button>
          <button
            type="button"
            onClick={() => {
              setChatMessages([INITIAL_CHAT_MESSAGE]);
              setChatInput('');
            }}
            className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-[#F7F6F3] text-[#5C5B57] border border-[#E5E5E0] hover:border-[#161615] hover:text-[#161615] cursor-pointer"
          >
            Reset Chat
          </button>
        </div>
      </div>

      {showChatStats && (
        <div className="rounded-md bg-[#FBFBFA] border border-[#E5E5E0] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-[#161615]">
                Statistik Tanya Jawab Anonim (Live /api/chat/stats)
              </span>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-[#EEF5EE] text-[#346538] border border-[#CFE3D0]">
                Anonim · Zero PII
              </span>
            </div>
            <button
              type="button"
              disabled={chatStatsLoading}
              onClick={fetchChatStats}
              className="px-2 py-0.5 rounded text-[10px] font-mono bg-white border border-[#D8D7D2] text-[#161615] hover:border-[#161615] cursor-pointer disabled:opacity-50"
            >
              {chatStatsLoading ? 'Memuat...' : 'Refresh'}
            </button>
          </div>
          {chatStats ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                <div className="bg-white border border-[#E5E5E0] rounded p-2">
                  <div className="text-[9px] text-[#787774]">Total Pertanyaan</div>
                  <div className="text-sm font-semibold text-[#161615]">{chatStats.total_queries}</div>
                </div>
                <div className="bg-white border border-[#E5E5E0] rounded p-2">
                  <div className="text-[9px] text-[#787774]">Avg Latensi</div>
                  <div className="text-sm font-semibold text-[#161615]">{chatStats.avg_latency_ms} ms</div>
                </div>
                <div className="bg-white border border-[#E5E5E0] rounded p-2">
                  <div className="text-[9px] text-[#787774]">Simulasi What-If</div>
                  <div className="text-sm font-semibold text-[#346538]">{chatStats.whatif_rate_pct}%</div>
                </div>
                <div className="bg-white border border-[#E5E5E0] rounded p-2">
                  <div className="text-[9px] text-[#787774]">Out-of-Scope</div>
                  <div className="text-sm font-semibold text-[#5C5B57]">{chatStats.oos_rate_pct}%</div>
                </div>
              </div>
              {chatStats.top_intents.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {chatStats.top_intents.map((item) => (
                    <span
                      key={item.intent}
                      className="px-2 py-0.5 rounded bg-white border border-[#E5E5E0] text-[10px] font-mono text-[#161615]"
                    >
                      {item.intent} ({item.count} · {item.share_pct}%)
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-[10px] font-mono text-[#787774]">
                  Belum ada riwayat tanya jawab live (counter bersih di 0).
                </div>
              )}
            </>
          ) : (
            <div className="text-[10px] font-mono text-[#787774]">
              {pythonOnline
                ? 'Memuat ringkasan agregat anonim dari API...'
                : 'Mode offline lokal: statistik live tersedia saat API Python online.'}
            </div>
          )}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'umum', label: 'Umum & Pemilik Kost' },
              { id: 'whatif', label: 'Uji What-If & Solver' },
              { id: 'dosen', label: 'Tanya Dosen UAS' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setChatCategory(tab.id)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono border cursor-pointer ${
                chatCategory === tab.id
                  ? 'bg-[#161615] text-white border-[#161615]'
                  : 'bg-white text-[#5C5B57] border-[#E5E5E0] hover:border-[#161615]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(chatCategory === 'umum'
            ? [
                'Cara pakai web ini gimana?',
                'Apa bedanya hijau, kuning, dan merah?',
                'Bagaimana cara menurunkan skor risiko saya?',
                'Kota mana saja yang didukung?',
              ]
            : chatCategory === 'whatif'
            ? [
                'Berapa sewa maksimal biar gaji 4jt aman?',
                'Berapa cicilan maksimal biar gaji 5jt aman?',
                'Mending gaji 4jt ambil sewa 1jt atau sewa 1,8jt ya?',
                'Kalau gaji 5jt sewa 1jt deposit 1jt aman gak?',
              ]
            : [
                'Kenapa pakai Hierarchy ML?',
                'Apa sitasi riset internasional yang mendukung proyek ini?',
                'Berapa nilai ECE kalibrasi Platt Sigmoid?',
                'Bandingkan LightGBM, HistGradientBoosting, dan Hierarchy ML',
              ]
          ).map((q) => (
            <button
              key={q}
              type="button"
              disabled={chatLoading}
              onClick={() => handleAskProjectAssistant(q)}
              className="px-2.5 py-1 rounded bg-[#F7F6F3] border border-[#E5E5E0] hover:border-[#161615] text-[11px] font-mono text-[#161615] cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={chatScrollRef}
        className="max-h-96 min-h-[220px] overflow-y-auto space-y-2.5 p-3.5 rounded-md bg-[#FBFBFA] border border-[#E5E5E0]"
      >
        {chatMessages.map((m, idx) => {
          const isLatestAssistant =
            m.role === 'assistant' &&
            idx === chatMessages.length - 1 &&
            Array.isArray(m.suggestions) &&
            m.suggestions.length > 0;
          return (
            <div key={idx} className="space-y-1.5">
              <div
                className={`p-3 rounded-md text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#161615] text-white ml-8'
                    : 'bg-white border border-[#E5E5E0] text-[#161615] mr-6'
                }`}
              >
                <div className="whitespace-pre-line">{m.text}</div>
                <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5">
                  {m.engine && <span className="text-[9px] font-mono text-[#787774]">{m.engine}</span>}
                  {m.role === 'assistant' && m.apply_payload && (
                    <button
                      type="button"
                      onClick={() => onApplyWhatIf(m.apply_payload!)}
                      className="px-2.5 py-0.5 rounded bg-[#161615] hover:bg-[#346538] text-white text-[10px] font-mono cursor-pointer"
                    >
                      Terapkan ke Form Kalkulasi
                    </button>
                  )}
                </div>
              </div>
              {isLatestAssistant && (
                <div className="flex flex-wrap gap-1.5 mr-6 pl-1">
                  {m.suggestions!.map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={chatLoading}
                      onClick={() => handleAskProjectAssistant(s)}
                      className="px-2 py-0.5 rounded-full bg-[#EEF5EE] border border-[#CFE3D0] hover:border-[#346538] text-[10px] font-mono text-[#346538] cursor-pointer disabled:opacity-50"
                    >
                      ↳ {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {chatLoading && (
          <div className="p-2.5 rounded-md bg-white border border-[#E5E5E0] text-xs font-mono text-[#787774] mr-6">
            Menganalisis pertanyaan &amp; konteks simulasi...
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const cleanQ = chatInput.trim();
          if (!cleanQ || chatLoading) return;
          setChatInput('');
          handleAskProjectAssistant(cleanQ);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder="Contoh: Berapa sewa maksimal biar gaji 4jt aman? / Kalau pindah ke Jakarta?"
          className="flex-1 px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono focus:border-[#161615] outline-none"
        />
        <button
          type="submit"
          disabled={chatLoading || !chatInput.trim()}
          className="px-4 py-2 rounded-md bg-[#161615] hover:bg-[#2F3437] text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
        >
          {chatLoading ? 'Menjawab...' : 'Tanya AI'}
        </button>
      </form>
    </section>
  );
};
