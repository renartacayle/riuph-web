import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  FileSpreadsheet,
  Filter,
  FlaskConical,
  Globe,
  Layers,
  RefreshCw,
  Server,
  ShieldCheck,
  Sliders,
  Sparkles,
  Thermometer,
  TrendingUp,
  Upload,
  Zap,
} from 'lucide-react';
import rawArtifacts from '../data/dataminingArtifacts.json';
import {
  CsvCohortEvaluation,
  DataminingArtifacts,
  KostKuTenantRecord,
  MacroSnapshot,
  PredictionInput,
  PredictionResult,
  REQUIRED_CSV_COLUMNS,
  WeatherSnapshot,
  formatIdr,
  parseAndEvaluateCsv,
  predictEdgeCalibrated,
} from '../utils/dataminingEngine';

interface DataMiningDashboardProps {
  onBackHome: () => void;
}

type ActiveTab = 'inference' | 'kostku' | 'csv' | 'diagnostics';

const DEFAULT_PYTHON_API = 'https://bio-several-gel-metropolitan.trycloudflare.com';
const LOCAL_PYTHON_API = 'http://127.0.0.1:5050';

export const DataMiningDashboard: React.FC<DataMiningDashboardProps> = ({ onBackHome }) => {
  const [artifacts, setArtifacts] = useState<DataminingArtifacts>(
    rawArtifacts as unknown as DataminingArtifacts
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('inference');

  // Backend connection state
  const [pythonApiUrl, setPythonApiUrl] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_PYTHON_API;
    const saved = localStorage.getItem('riuph_dm_api_url');
    if (!saved || saved === LOCAL_PYTHON_API) return DEFAULT_PYTHON_API;
    return saved;
  });
  const [showApiConfig, setShowApiConfig] = useState<boolean>(false);
  const [pythonOnline, setPythonOnline] = useState<boolean>(false);
  const [engineLabel, setEngineLabel] = useState<string>('Cloudflare Edge + Calibrated Engine');
  const [retrainingRealtime, setRetrainingRealtime] = useState<boolean>(false);

  // Live Macro & Weather state
  const [macro, setMacro] = useState<MacroSnapshot>(
    (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot
  );
  const [weather, setWeather] = useState<WeatherSnapshot | undefined>(
    (rawArtifacts as unknown as DataminingArtifacts).weather_snapshot
  );
  const [macroLoading, setMacroLoading] = useState<boolean>(false);

  // Inference Form State
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [formInput, setFormInput] = useState<PredictionInput>(() => {
    const firstTenant = (rawArtifacts as unknown as DataminingArtifacts).kostku_operational?.[0];
    if (firstTenant) return { ...firstTenant.features };
    return {
      Water_Source: 'Sumur Bor',
      Water_pH: 5.95,
      Water_Turbidity: 'Keruh',
      Health_Issue_Last3M: 1,
      Medical_Shock_Cost: 185000,
      Room_Type: 'Kamar AC',
      Electricity_Model: 'Token Mandiri',
      Monthly_Rent: 1500000,
      Rent_to_Income_Ratio: 0.48,
      Late_History_Count: 1,
      DXY_Index: (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot.DXY_Index,
      USD_IDR_Rate: (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot.USD_IDR_Rate,
      JPY_Vol_Idx: (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot.JPY_Vol_Idx,
      IHSG_Composite: (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot.IHSG_Composite,
    };
  });
  const [prediction, setPrediction] = useState<PredictionResult>(() =>
    predictEdgeCalibrated(
      (rawArtifacts as unknown as DataminingArtifacts).kostku_operational?.[0]?.features ?? {
        Water_Source: 'Sumur Bor',
        Water_pH: 5.95,
        Water_Turbidity: 'Keruh',
        Health_Issue_Last3M: 1,
        Medical_Shock_Cost: 185000,
        Room_Type: 'Kamar AC',
        Electricity_Model: 'Token Mandiri',
        Monthly_Rent: 1500000,
        Rent_to_Income_Ratio: 0.48,
        Late_History_Count: 1,
        DXY_Index: (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot.DXY_Index,
        USD_IDR_Rate: (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot.USD_IDR_Rate,
        JPY_Vol_Idx: (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot.JPY_Vol_Idx,
        IHSG_Composite: (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot.IHSG_Composite,
      },
      rawArtifacts as unknown as DataminingArtifacts
    )
  );
  const [predicting, setPredicting] = useState<boolean>(false);

  // KostKu Operational Filter
  const [tierFilter, setTierFilter] = useState<'all' | 'danger' | 'warning' | 'success'>('all');

  // CSV Upload State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [csvEval, setCsvEval] = useState<CsvCohortEvaluation | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvBusy, setCsvBusy] = useState<boolean>(false);
  const [csvTrainMessage, setCsvTrainMessage] = useState<string | null>(null);

  const probePythonBackend = useCallback(
    async (baseUrl: string) => {
      const candidates = Array.from(new Set([baseUrl, DEFAULT_PYTHON_API, LOCAL_PYTHON_API]));
      for (const candidate of candidates) {
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 3200);
          const resp = await fetch(`${candidate.replace(/\/$/, '')}/api/diagnostics`, {
            signal: ctrl.signal,
          });
          clearTimeout(timer);
          if (!resp.ok) continue;
          const data = (await resp.json()) as DataminingArtifacts;
          if (data && data.benchmarks) {
            setArtifacts(data);
            setMacro(data.macro_snapshot);
            if (data.weather_snapshot) setWeather(data.weather_snapshot);
            if (candidate !== baseUrl) setPythonApiUrl(candidate);
            setPythonOnline(true);
            setEngineLabel('Python Hierarchical XGBoost-RF Live');
            return candidate;
          }
        } catch {
          // Try next candidate
        }
      }
      setPythonOnline(false);
      setEngineLabel('Cloudflare Edge + Calibrated Engine');
      return null;
    },
    []
  );

  const refreshLiveMacro = useCallback(
    async (force = false) => {
      setMacroLoading(true);
      try {
        if (pythonOnline) {
          const r = await fetch(
            `${pythonApiUrl.replace(/\/$/, '')}/api/macro/live?force=${force ? '1' : '0'}`
          );
          if (r.ok) {
            const payload = (await r.json()) as { macro?: MacroSnapshot; weather?: WeatherSnapshot };
            if (payload.macro) {
              setMacro(payload.macro);
              if (payload.weather) setWeather(payload.weather);
              setFormInput((prev) => ({
                ...prev,
                DXY_Index: payload.macro!.DXY_Index,
                USD_IDR_Rate: payload.macro!.USD_IDR_Rate,
                JPY_Vol_Idx: payload.macro!.JPY_Vol_Idx,
                IHSG_Composite: payload.macro!.IHSG_Composite,
              }));
              setMacroLoading(false);
              return;
            }
          }
        }
        const edgeResp = await fetch('/api/datamining/macro');
        if (edgeResp.ok) {
          const edgeJson = (await edgeResp.json()) as { macro?: MacroSnapshot; weather?: WeatherSnapshot };
          if (edgeJson.macro) {
            setMacro(edgeJson.macro);
            if (edgeJson.weather) setWeather(edgeJson.weather);
            setFormInput((prev) => ({
              ...prev,
              DXY_Index: edgeJson.macro!.DXY_Index,
              USD_IDR_Rate: edgeJson.macro!.USD_IDR_Rate,
              JPY_Vol_Idx: edgeJson.macro!.JPY_Vol_Idx,
              IHSG_Composite: edgeJson.macro!.IHSG_Composite,
            }));
          }
        }
      } catch {
        // Retain cached snapshot cleanly
      } finally {
        setMacroLoading(false);
      }
    },
    [pythonApiUrl, pythonOnline]
  );

  const triggerRealtimeRetrain = async () => {
    if (!pythonOnline) {
      setCsvError('Hubungkan API Python Tunnel terlebih dahulu untuk retraining XGBoost-RF real-time.');
      return;
    }
    setRetrainingRealtime(true);
    setCsvError(null);
    setCsvTrainMessage(null);
    try {
      const resp = await fetch(`${pythonApiUrl.replace(/\/$/, '')}/api/train/realtime`, {
        method: 'POST',
      });
      const body = (await resp.json()) as {
        status: string;
        message?: string;
        artifacts?: DataminingArtifacts;
      };
      if (resp.ok && body.status === 'success' && body.artifacts) {
        setArtifacts(body.artifacts);
        setMacro(body.artifacts.macro_snapshot);
        if (body.artifacts.weather_snapshot) setWeather(body.artifacts.weather_snapshot);
        setCsvTrainMessage(body.message || 'Retraining real-time berhasil.');
        await runPrediction();
      } else {
        setCsvError(body.message || 'Gagal menjalankan retraining real-time.');
      }
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'Error koneksi saat retraining real-time.');
    } finally {
      setRetrainingRealtime(false);
    }
  };

  useEffect(() => {
    localStorage.setItem('riuph_dm_api_url', pythonApiUrl);
  }, [pythonApiUrl]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const activeUrl = await probePythonBackend(pythonApiUrl);
      if (mounted && activeUrl) {
        try {
          const resp = await fetch(`${activeUrl.replace(/\/$/, '')}/api/predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formInput),
          });
          if (resp.ok) {
            const res = (await resp.json()) as PredictionResult;
            if (mounted && res.status === 'success') setPrediction(res);
          }
        } catch {
          // Retain edge prediction
        }
      } else if (mounted && !activeUrl) {
        await refreshLiveMacro(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [probePythonBackend, pythonApiUrl, refreshLiveMacro]);

  const runPrediction = async (inputOverride?: PredictionInput) => {
    const payload = inputOverride || formInput;
    setPredicting(true);
    try {
      if (pythonOnline) {
        const resp = await fetch(`${pythonApiUrl.replace(/\/$/, '')}/api/predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (resp.ok) {
          const res = (await resp.json()) as PredictionResult;
          if (res.status === 'success') {
            setPrediction(res);
            setPredicting(false);
            return;
          }
        }
      }
      setPrediction(predictEdgeCalibrated(payload, artifacts));
    } catch {
      setPrediction(predictEdgeCalibrated(payload, artifacts));
    } finally {
      setPredicting(false);
    }
  };

  const applyPreset = (preset: 'oscar' | 'critical' | 'safe') => {
    let next: PredictionInput;
    if (preset === 'oscar') {
      const oscar = artifacts.kostku_operational?.[0];
      next = oscar
        ? { ...oscar.features, DXY_Index: macro.DXY_Index, USD_IDR_Rate: macro.USD_IDR_Rate, JPY_Vol_Idx: macro.JPY_Vol_Idx, IHSG_Composite: macro.IHSG_Composite }
        : {
            ...formInput,
            Monthly_Rent: 1500000,
            Rent_to_Income_Ratio: 0.48,
            Late_History_Count: 1,
            Room_Type: 'Kamar AC',
            Water_pH: 5.95,
            Health_Issue_Last3M: 1,
            Medical_Shock_Cost: 185000,
          };
    } else if (preset === 'critical') {
      next = {
        Water_Source: 'Sumur Gali',
        Water_pH: 5.4,
        Water_Turbidity: 'Berbau',
        Health_Issue_Last3M: 1,
        Medical_Shock_Cost: 420000,
        Room_Type: 'Kamar AC',
        Electricity_Model: 'Token Mandiri',
        Monthly_Rent: 1450000,
        Rent_to_Income_Ratio: 0.62,
        Late_History_Count: 3,
        DXY_Index: macro.DXY_Index,
        USD_IDR_Rate: macro.USD_IDR_Rate,
        JPY_Vol_Idx: macro.JPY_Vol_Idx,
        IHSG_Composite: macro.IHSG_Composite,
      };
    } else {
      next = {
        Water_Source: 'PDAM',
        Water_pH: 7.1,
        Water_Turbidity: 'Jernih',
        Health_Issue_Last3M: 0,
        Medical_Shock_Cost: 0,
        Room_Type: 'Non-AC',
        Electricity_Model: 'All-in Tagihan Pemilik',
        Monthly_Rent: 800000,
        Rent_to_Income_Ratio: 0.24,
        Late_History_Count: 0,
        DXY_Index: macro.DXY_Index,
        USD_IDR_Rate: macro.USD_IDR_Rate,
        JPY_Vol_Idx: macro.JPY_Vol_Idx,
        IHSG_Composite: macro.IHSG_Composite,
      };
    }
    setFormInput(next);
    void runPrediction(next);
  };

  const handleLoadTenantToSimulator = (tenant: KostKuTenantRecord) => {
    const updated: PredictionInput = {
      ...tenant.features,
      DXY_Index: macro.DXY_Index,
      USD_IDR_Rate: macro.USD_IDR_Rate,
      JPY_Vol_Idx: macro.JPY_Vol_Idx,
      IHSG_Composite: macro.IHSG_Composite,
    };
    setFormInput(updated);
    setActiveTab('inference');
    void runPrediction(updated);
  };

  const handleCsvUpload = async (file: File) => {
    setCsvError(null);
    setCsvTrainMessage(null);
    setCsvBusy(true);
    try {
      const text = await file.text();
      const localEval = parseAndEvaluateCsv(text, file.name, artifacts);
      setCsvEval(localEval);

      if (pythonOnline) {
        const fd = new FormData();
        fd.append('file', file);
        const resp = await fetch(`${pythonApiUrl.replace(/\/$/, '')}/api/train/csv`, {
          method: 'POST',
          body: fd,
        });
        const body = (await resp.json()) as {
          status: string;
          message?: string;
          artifacts?: DataminingArtifacts;
        };
        if (resp.ok && body.status === 'success' && body.artifacts) {
          setArtifacts(body.artifacts);
          setCsvTrainMessage(
            body.message || `Pipeline XGBoost-RF dilatih ulang menggunakan ${file.name}.`
          );
        } else if (body.message) {
          setCsvTrainMessage(`Evaluasi cohort browser selesai. Catatan server: ${body.message}`);
        }
      } else {
        setCsvTrainMessage(
          `Dievaluasi pada ${localEval.totalRows} baris CSV via Edge Calibrated Engine. Hubungkan API Python lokal (port 5050) untuk retraining penuh XGBoost-RF.`
        );
      }
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'Gagal membaca file CSV.');
    } finally {
      setCsvBusy(false);
    }
  };

  const downloadCsvTemplate = () => {
    const header = ['Tenant_ID', ...REQUIRED_CSV_COLUMNS, 'Payment_Status'].join(',');
    const rows = [
      `KST-REAL-01,Sumur Bor,5.85,Keruh,1,210000,Kamar AC,Token Mandiri,1500000,0.52,2,${macro.DXY_Index},${macro.USD_IDR_Rate},${macro.JPY_Vol_Idx},${macro.IHSG_Composite},1`,
      `KST-REAL-02,PDAM,7.05,Jernih,0,0,Non-AC,All-in Tagihan Pemilik,850000,0.28,0,${macro.DXY_Index},${macro.USD_IDR_Rate},${macro.JPY_Vol_Idx},${macro.IHSG_Composite},0`,
    ];
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_kostku_datamining_real.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredTenants = useMemo(() => {
    const list = artifacts.kostku_operational || [];
    if (tierFilter === 'all') return list;
    return list.filter((t) => t.severity === tierFilter);
  }, [artifacts.kostku_operational, tierFilter]);

  const macroStressIdx = useMemo(() => {
    const val =
      0.12 * (macro.DXY_Index - 104.0) +
      0.0004 * (macro.USD_IDR_Rate - 16000.0) +
      0.03 * (macro.JPY_Vol_Idx - 16.0) -
      0.0005 * (macro.IHSG_Composite - 7400.0);
    return Number(val.toFixed(3));
  }, [macro]);

  const primaryMetrics = artifacts.primary_model.metrics;

  const tierColors = {
    danger: {
      border: 'border-rose-500/40',
      bg: 'bg-rose-500/10',
      text: 'text-rose-300',
      badge: 'bg-rose-500/20 text-rose-200 border-rose-500/40',
    },
    warning: {
      border: 'border-amber-500/40',
      bg: 'bg-amber-500/10',
      text: 'text-amber-300',
      badge: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
    },
    success: {
      border: 'border-emerald-500/40',
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-300',
      badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
    },
  }[prediction.tier_badge];

  return (
    <div className="min-h-[100dvh] bg-[#050811] text-[#E6ECF5] bg-architectural-grid relative">
      {/* Top Navigation & Engine Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#06070A]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#121720] border border-white/[0.1] hover:border-teal-400/50 text-xs font-mono text-[#D0DAE6] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-teal-400" />
              <span>riuph.me</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#F4F6F9]">
                  KostKu Risk Intelligence
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider bg-teal-500/10 text-teal-300 border border-teal-500/30">
                  UDINUS Data Mining
                </span>
              </div>
              <p className="text-[11px] font-mono text-[#8E9CB0]">
                Hierarchical XGBoost Experts &rarr; Level Voting &rarr; Random Forest Arbitrator
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-mono border ${
                pythonOnline
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                  : 'bg-cyan-950/50 border-cyan-500/35 text-cyan-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  pythonOnline ? 'bg-emerald-400 animate-pulse' : 'bg-cyan-400'
                }`}
              />
              <span>{engineLabel}</span>
            </div>

            <button
              type="button"
              onClick={() => setShowApiConfig((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#121720] border border-white/[0.1] hover:border-teal-400/40 text-xs font-mono text-[#B8C1CE] cursor-pointer"
            >
              <Server className="w-3.5 h-3.5 text-teal-400" />
              <span>API Python</span>
            </button>
          </div>
        </div>

        {/* Collapsible Python API Config Bar */}
        {showApiConfig && (
          <div className="border-t border-white/[0.07] bg-[#0C0F14] px-4 sm:px-6 lg:px-8 py-3">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-[#9FB0C4]">
                Hubungkan ke server Flask Python lokal (<code className="text-teal-300">api_server.py</code>) untuk inferensi XGBoost-RF langsung dan retraining CSV penuh:
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="url"
                  value={pythonApiUrl}
                  onChange={(e) => setPythonApiUrl(e.target.value)}
                  placeholder="http://127.0.0.1:5050"
                  className="flex-1 sm:w-64 px-3 py-1.5 rounded-lg bg-[#06070A] border border-white/[0.12] text-xs font-mono text-white focus:border-teal-400 outline-none"
                />
                <button
                  type="button"
                  onClick={() => void probePythonBackend(pythonApiUrl)}
                  className="px-3 py-1.5 rounded-lg bg-teal-400 hover:bg-teal-300 text-[#06070A] font-semibold text-xs cursor-pointer"
                >
                  Hubungkan
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Live Macro Telemetry Strip */}
        <section className="bezel-shell">
          <div className="bezel-core p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-teal-400" />
                <span className="text-xs font-mono uppercase tracking-wider text-[#F4F6F9] font-semibold">
                  Telemetri Makro-Ekonomi Real-Time (Level 1 Transmisi)
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                    macro.live
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  }`}
                >
                  {macro.source}
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-mono text-[#8E9CB0]">
                <span>
                  Macro Stress Index:{' '}
                  <strong className={macroStressIdx >= 0.5 ? 'text-rose-300' : 'text-teal-300'}>
                    {macroStressIdx >= 0 ? `+${macroStressIdx}` : macroStressIdx}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => void refreshLiveMacro(true)}
                  disabled={macroLoading}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#121720] border border-white/[0.1] hover:border-teal-400/50 text-[#D0DAE6] cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 text-teal-400 ${macroLoading ? 'animate-spin' : ''}`} />
                  <span>Sync Live</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              {[
                {
                  label: 'DXY Dollar Index',
                  val: macro.DXY_Index.toFixed(2),
                  chg: macro.details?.dxy?.change_pct,
                  sub: 'DX-Y.NYB · Tekanan Modal',
                },
                {
                  label: 'Kurs USD / IDR',
                  val: `Rp ${Math.round(macro.USD_IDR_Rate).toLocaleString('id-ID')}`,
                  chg: macro.details?.usdidr?.change_pct,
                  sub: 'USDIDR=X · Imported Inflation',
                },
                {
                  label: 'JPY 20D Volatility',
                  val: `${macro.JPY_Vol_Idx.toFixed(2)}%`,
                  chg: macro.details?.jpy?.change_pct,
                  sub: `JPY=X (${macro.JPY_Rate ?? '-'}) · Carry Trade`,
                },
                {
                  label: 'IHSG Composite',
                  val: macro.IHSG_Composite.toLocaleString('id-ID', { maximumFractionDigits: 2 }),
                  chg: macro.details?.ihsg?.change_pct,
                  sub: '^JKSE · Likuiditas Domestik',
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl bg-[#06070A] border border-white/[0.07] p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#8E9CB0]">
                    <span>{item.label}</span>
                    {typeof item.chg === 'number' && (
                      <span className={item.chg >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {item.chg >= 0 ? `+${item.chg}%` : `${item.chg}%`}
                      </span>
                    )}
                  </div>
                  <div className="text-lg sm:text-xl font-display font-bold text-white tabular-nums">
                    {item.val}
                  </div>
                  <div className="text-[10px] font-mono text-[#657285]">{item.sub}</div>
                </div>
              ))}

              {/* Semarang Real-Time Weather & Thermal AC Load */}
              <div className="col-span-2 lg:col-span-1 rounded-xl bg-[#06070A] border border-white/[0.07] p-3.5 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#8E9CB0]">
                  <span className="inline-flex items-center gap-1">
                    <Thermometer className="w-3 h-3 text-teal-400" />
                    <span>Cuaca Semarang</span>
                  </span>
                  <span className={weather?.ac_heat_stress ? 'text-amber-300' : 'text-emerald-400'}>
                    {weather?.ac_heat_stress ? 'AC Load Tinggi' : 'Normal'}
                  </span>
                </div>
                <div className="text-lg sm:text-xl font-display font-bold text-white tabular-nums">
                  {weather ? `${weather.temperature_c}°C` : '29.0°C'}{' '}
                  <span className="text-xs font-mono font-normal text-[#8E9CB0]">
                    (Terasa {weather ? `${weather.apparent_temp_c}°C` : '32°C'})
                  </span>
                </div>
                <div className="text-[10px] font-mono text-[#657285]">
                  {weather?.source || 'Open-Meteo Semarang'} · RH {weather?.humidity_pct ?? 80}%
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workspace Tab Navigation */}
        <nav className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3" aria-label="Tab Dashboard">
          {[
            { id: 'inference' as const, label: 'Simulator & Live Inference', icon: Cpu },
            {
              id: 'kostku' as const,
              label: `Data Operasional KostKu (${artifacts.kostku_operational?.length || 0})`,
              icon: Database,
            },
            { id: 'csv' as const, label: 'Upload CSV & Retraining', icon: FileSpreadsheet },
            { id: 'diagnostics' as const, label: 'Diagnostik, Ablation & Proposal', icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-teal-400 text-[#06070A] font-semibold shadow-sm'
                    : 'bg-[#0C0F14] text-[#9FB0C4] border border-white/[0.08] hover:text-white hover:border-white/[0.2]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* TAB 1: LIVE INFERENCE & H-10 SIMULATOR */}
        {activeTab === 'inference' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Form */}
            <div className="lg:col-span-5 bezel-shell">
              <div className="bezel-core p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-teal-400" />
                    <span>Input Penghuni (Minimal Friction)</span>
                  </h2>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.05] text-[#9FB0C4] border border-white/[0.08]">
                    4 Inti + 12 Auto
                  </span>
                </div>

                {/* Preset Scenario Chips */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyPreset('oscar')}
                    className="px-2.5 py-1 rounded-lg bg-[#121720] border border-teal-500/30 hover:border-teal-400 text-[11px] font-mono text-teal-300 cursor-pointer"
                  >
                    Oscar · Kamar 122 (DB)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('critical')}
                    className="px-2.5 py-1 rounded-lg bg-[#121720] border border-rose-500/30 hover:border-rose-400 text-[11px] font-mono text-rose-300 cursor-pointer"
                  >
                    Simulasi Tier 3 Kritis
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('safe')}
                    className="px-2.5 py-1 rounded-lg bg-[#121720] border border-emerald-500/30 hover:border-emerald-400 text-[11px] font-mono text-emerald-300 cursor-pointer"
                  >
                    Simulasi Tier 1 Aman
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runPrediction();
                  }}
                  className="space-y-3.5"
                >
                  <div>
                    <label className="block text-xs font-medium text-[#B8C1CE] mb-1">
                      Tarif Sewa Kamar / Bulan (Rp)
                    </label>
                    <input
                      type="number"
                      min={300000}
                      max={10000000}
                      step={50000}
                      value={formInput.Monthly_Rent}
                      onChange={(e) =>
                        setFormInput((p) => ({ ...p, Monthly_Rent: Number(e.target.value) }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#06070A] border border-white/[0.12] text-sm font-mono text-white focus:border-teal-400 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#B8C1CE] mb-1">
                        Rent-to-Income Ratio
                      </label>
                      <input
                        type="number"
                        min={0.05}
                        max={1.0}
                        step={0.01}
                        value={formInput.Rent_to_Income_Ratio}
                        onChange={(e) =>
                          setFormInput((p) => ({
                            ...p,
                            Rent_to_Income_Ratio: Number(e.target.value),
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#06070A] border border-white/[0.12] text-sm font-mono text-white focus:border-teal-400 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#B8C1CE] mb-1">
                        Riwayat Telat Bayar
                      </label>
                      <select
                        value={formInput.Late_History_Count}
                        onChange={(e) =>
                          setFormInput((p) => ({
                            ...p,
                            Late_History_Count: Number(e.target.value),
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#06070A] border border-white/[0.12] text-sm font-mono text-white focus:border-teal-400 outline-none"
                      >
                        <option value={0}>0x (Tepat Waktu)</option>
                        <option value={1}>1x Terlambat</option>
                        <option value={2}>2x Terlambat</option>
                        <option value={3}>3x+ Sering Telat</option>
                        <option value={4}>4x+ Kritis</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#B8C1CE] mb-1">
                      Tipe Kamar Hunian
                    </label>
                    <select
                      value={formInput.Room_Type}
                      onChange={(e) =>
                        setFormInput((p) => ({ ...p, Room_Type: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#06070A] border border-white/[0.12] text-sm font-mono text-white focus:border-teal-400 outline-none"
                    >
                      <option value="Kamar AC">Kamar AC</option>
                      <option value="Non-AC">Non-AC</option>
                    </select>
                  </div>

                  {/* Collapsible Facility & Health Telemetry Override */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAdvanced((v) => !v)}
                      className="text-xs font-mono text-teal-300 hover:text-teal-200 underline cursor-pointer"
                    >
                      {showAdvanced
                        ? 'Sembunyikan Parameter Fasilitas & Kesehatan'
                        : 'Override Parameter Fasilitas, Air & Kesehatan (12 Fitur)'}
                    </button>
                  </div>

                  {showAdvanced && (
                    <div className="p-3.5 rounded-xl bg-[#06070A] border border-white/[0.08] space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-mono text-[#8E9CB0] mb-1">
                            Sumber Air
                          </label>
                          <select
                            value={formInput.Water_Source}
                            onChange={(e) =>
                              setFormInput((p) => ({ ...p, Water_Source: e.target.value }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0C0F14] border border-white/[0.1] text-xs font-mono text-white"
                          >
                            <option value="Sumur Bor">Sumur Bor</option>
                            <option value="Sumur Gali">Sumur Gali</option>
                            <option value="PDAM">PDAM</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono text-[#8E9CB0] mb-1">
                            pH Air Sumur
                          </label>
                          <input
                            type="number"
                            step={0.05}
                            min={4.0}
                            max={9.0}
                            value={formInput.Water_pH}
                            onChange={(e) =>
                              setFormInput((p) => ({ ...p, Water_pH: Number(e.target.value) }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0C0F14] border border-white/[0.1] text-xs font-mono text-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-mono text-[#8E9CB0] mb-1">
                            Kekeruhan Air
                          </label>
                          <select
                            value={formInput.Water_Turbidity}
                            onChange={(e) =>
                              setFormInput((p) => ({ ...p, Water_Turbidity: e.target.value }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0C0F14] border border-white/[0.1] text-xs font-mono text-white"
                          >
                            <option value="Jernih">Jernih</option>
                            <option value="Keruh">Keruh</option>
                            <option value="Berbau">Berbau</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono text-[#8E9CB0] mb-1">
                            Model Listrik
                          </label>
                          <select
                            value={formInput.Electricity_Model}
                            onChange={(e) =>
                              setFormInput((p) => ({ ...p, Electricity_Model: e.target.value }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0C0F14] border border-white/[0.1] text-xs font-mono text-white"
                          >
                            <option value="Token Mandiri">Token Mandiri</option>
                            <option value="All-in Tagihan Pemilik">All-in Tagihan Pemilik</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-mono text-[#8E9CB0] mb-1">
                            Keluhan Kesehatan (3 Bln)
                          </label>
                          <select
                            value={formInput.Health_Issue_Last3M}
                            onChange={(e) =>
                              setFormInput((p) => ({
                                ...p,
                                Health_Issue_Last3M: Number(e.target.value),
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0C0F14] border border-white/[0.1] text-xs font-mono text-white"
                          >
                            <option value={0}>0 (Sehat)</option>
                            <option value={1}>1 (Ada Keluhan)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono text-[#8E9CB0] mb-1">
                            Medical Shock Cost (Rp)
                          </label>
                          <input
                            type="number"
                            step={25000}
                            min={0}
                            value={formInput.Medical_Shock_Cost}
                            onChange={(e) =>
                              setFormInput((p) => ({
                                ...p,
                                Medical_Shock_Cost: Number(e.target.value),
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0C0F14] border border-white/[0.1] text-xs font-mono text-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={predicting}
                    className="w-full py-2.5 px-4 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#06070A] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Zap className="w-4 h-4" />
                    <span>{predicting ? 'Menghitung Risiko...' : 'Jalankan Prediksi H-10'}</span>
                  </button>
                </form>
              </div>
            </div>

            {/* Right Prediction Result */}
            <div className="lg:col-span-7 space-y-5">
              <div className={`rounded-2xl border p-5 sm:p-6 ${tierColors.border} ${tierColors.bg}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border ${tierColors.badge}`}
                    >
                      {prediction.tier_badge === 'danger' && <AlertTriangle className="w-3.5 h-3.5" />}
                      {prediction.tier_badge === 'warning' && <Activity className="w-3.5 h-3.5" />}
                      {prediction.tier_badge === 'success' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>{prediction.tier_title}</span>
                    </span>
                    <div className="text-xs font-mono text-[#9FB0C4]">
                      Engine: <strong className="text-white">{prediction.engine}</strong> · Threshold Kritis:{' '}
                      <strong className="text-white">
                        {(prediction.audit_metrics.threshold_calibrated * 100).toFixed(0)}%
                      </strong>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-mono uppercase text-[#9FB0C4]">
                      Probabilitas Gagal Bayar
                    </div>
                    <div className={`font-display text-3xl sm:text-4xl font-bold tabular-nums ${tierColors.text}`}>
                      {prediction.prob_default_pct.toFixed(2)}%
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-white/[0.1] text-sm text-[#E6ECF5]">
                  <strong className="text-white">Rekomendasi Intervensi SLA:</strong>{' '}
                  {prediction.action_recommendation}
                </div>
              </div>

              {/* 3-Stage Hierarchical Breakdown */}
              <div className="bezel-shell">
                <div className="bezel-core p-5 space-y-4">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#F4F6F9] flex items-center gap-2">
                    <Layers className="w-4 h-4 text-teal-400" />
                    <span>Decomposisi Arsitektur Hierarkis 3-Tahap</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        stage: 'Level 1A · XGBoost Environment Expert',
                        desc: 'Sanitasi pH air, medis darurat, & tekanan makro',
                        pct: prediction.stage_breakdown.level1_env_expert_pct,
                      },
                      {
                        stage: 'Level 1B · XGBoost Financial Expert',
                        desc: 'Rent-to-Income, histori telat, & sisa kas bebas',
                        pct: prediction.stage_breakdown.level1_fin_expert_pct,
                      },
                      {
                        stage: 'Level 2 · Hierarchical Soft-Voting',
                        desc: 'Komposit 35% Fasilitas + 65% Finansial',
                        pct: prediction.stage_breakdown.level2_soft_vote_pct,
                      },
                      {
                        stage: 'Level 3 · Random Forest Meta-Decision',
                        desc: 'Kalibrasi varians akhir (Zero False Accusation)',
                        pct: prediction.stage_breakdown.level3_rf_final_pct,
                      },
                    ].map((s) => (
                      <div
                        key={s.stage}
                        className="rounded-xl bg-[#06070A] border border-white/[0.07] p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">{s.stage}</span>
                          <span className="text-xs font-mono font-bold text-teal-300 tabular-nums">
                            {s.pct.toFixed(2)}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-teal-400 to-cyan-400"
                            style={{ width: `${Math.min(100, Math.max(2, s.pct))}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-[#8E9CB0]">{s.desc}</p>
                      </div>
                    ))}
                  </div>

                  {/* Engineered Audit Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    <div className="rounded-xl bg-[#121720] border border-white/[0.07] p-3">
                      <div className="text-[10px] font-mono text-[#8E9CB0]">EST. PENDAPATAN</div>
                      <div className="text-sm font-mono font-bold text-white tabular-nums mt-0.5">
                        {formatIdr(prediction.audit_metrics.income_est_idr)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#121720] border border-white/[0.07] p-3">
                      <div className="text-[10px] font-mono text-[#8E9CB0]">DISCRETIONARY CASH</div>
                      <div
                        className={`text-sm font-mono font-bold tabular-nums mt-0.5 ${
                          prediction.audit_metrics.discretionary_cash_idr < 500000
                            ? 'text-rose-300'
                            : 'text-emerald-300'
                        }`}
                      >
                        {formatIdr(prediction.audit_metrics.discretionary_cash_idr)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#121720] border border-white/[0.07] p-3">
                      <div className="text-[10px] font-mono text-[#8E9CB0]">ACID WATER FLAG</div>
                      <div className="text-sm font-mono font-bold text-white mt-0.5">
                        {prediction.audit_metrics.acid_water_flag ? 'YA (pH < 6.2)' : 'NORMAL'}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#121720] border border-white/[0.07] p-3">
                      <div className="text-[10px] font-mono text-[#8E9CB0]">AC + TOKEN FLAG</div>
                      <div className="text-sm font-mono font-bold text-white mt-0.5">
                        {prediction.audit_metrics.ac_token_flag ? 'YA (Beban Tinggi)' : 'TIDAK'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: KOSTKU REAL OPERATIONAL DATA (db.json) */}
        {activeTab === 'kostku' && (
          <section className="bezel-shell">
            <div className="bezel-core p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    Penilaian Risiko Penghuni Operasional KostKu (Ekstraksi Real `db.json`)
                  </h2>
                  <p className="text-xs text-[#9FB0C4]">
                    Diekstrak langsung dari entitas penghuni, kamar (`floorPlan`), tagihan (`invoices`), dan keluhan (`complaints`) pada sistem KostKu + live makro hari ini.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-mono">
                  <Filter className="w-3.5 h-3.5 text-teal-400 mr-1" />
                  {(['all', 'danger', 'warning', 'success'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTierFilter(f)}
                      className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                        tierFilter === f
                          ? 'bg-teal-400 text-[#06070A] border-teal-400 font-semibold'
                          : 'bg-[#06070A] text-[#9FB0C4] border-white/[0.1] hover:text-white'
                      }`}
                    >
                      {f === 'all' ? 'Semua' : f === 'danger' ? 'Tier 3' : f === 'warning' ? 'Tier 2' : 'Tier 1'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.1] text-[#8E9CB0] font-mono uppercase">
                      <th className="py-2.5 pr-3">Penghuni &amp; Kost</th>
                      <th className="py-2.5 px-3">Kamar &amp; Sewa</th>
                      <th className="py-2.5 px-3">Tagihan &amp; Keluhan DB</th>
                      <th className="py-2.5 px-3 text-right">Skor Risiko</th>
                      <th className="py-2.5 px-3">Tier SLA</th>
                      <th className="py-2.5 pl-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredTenants.map((t) => (
                      <tr key={t.Tenant_ID} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white">{t.name}</span>
                            {t.is_real_verified && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-teal-500/15 text-teal-300 border border-teal-500/30">
                                Verified DB
                              </span>
                            )}
                            {t.db_source && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/[0.05] text-[#8E9CB0] border border-white/[0.08]">
                                {t.db_source.split(' ')[0]}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-[#657285]">
                            {t.kost_name} · {t.email}
                            {typeof t.iot_kwh === 'number' ? ` · IoT ${t.iot_kwh} kWh` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono">
                          <div className="text-white">
                            Kamar {t.room_number} ({t.features.Room_Type})
                          </div>
                          <div className="text-[11px] text-[#8E9CB0]">
                            {formatIdr(t.features.Monthly_Rent)}/bln
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="text-[#D0DAE6]">
                            Belum Lunas:{' '}
                            <strong className={t.unpaid_invoices > 0 ? 'text-rose-300' : 'text-emerald-300'}>
                              {t.unpaid_invoices}
                            </strong>{' '}
                            / {t.total_invoices} invoice
                          </div>
                          <div className="text-[11px] text-[#8E9CB0] truncate max-w-[220px]">
                            Keluhan ({t.complaints_count}): {t.complaint_summary}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-white">
                          {t.prob_default_pct.toFixed(2)}%
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                              t.severity === 'danger'
                                ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                : t.severity === 'warning'
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            }`}
                          >
                            {t.tier}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleLoadTenantToSimulator(t)}
                            className="px-2.5 py-1 rounded-lg bg-[#121720] border border-white/[0.12] hover:border-teal-400 text-[11px] font-mono text-teal-300 cursor-pointer"
                          >
                            Simulasikan
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: CSV UPLOAD & RETRAINING */}
        {activeTab === 'csv' && (
          <section className="space-y-6">
            <div className="bezel-shell">
              <div className="bezel-core p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                      <Upload className="w-4 h-4 text-teal-400" />
                      <span>Upload Dataset CSV Mitra Kost (Real Cohort &amp; Retraining)</span>
                    </h2>
                    <p className="text-xs text-[#9FB0C4] mt-1">
                      Unggah CSV berisi 14 fitur standar proposal (+ kolom opsional <code className="text-teal-300">Payment_Status</code>). Jika API Python terhubung, seluruh model XGBoost-RF akan dilatih ulang dari nol.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={retrainingRealtime}
                      onClick={() => void triggerRealtimeRetrain()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#06070A] font-semibold text-xs cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${retrainingRealtime ? 'animate-spin' : ''}`} />
                      <span>{retrainingRealtime ? 'Melatih Ulang...' : 'Sync & Retrain Realtime (DB + Makro)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={downloadCsvTemplate}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121720] border border-white/[0.12] hover:border-teal-400/50 text-xs font-mono text-teal-300 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh Template CSV</span>
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border-2 border-dashed border-white/[0.15] hover:border-teal-400/50 bg-[#06070A] p-6 text-center space-y-3 transition-colors">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleCsvUpload(f);
                    }}
                  />
                  <FileSpreadsheet className="w-8 h-8 text-teal-400 mx-auto" />
                  <div className="text-sm text-[#D0DAE6]">
                    Pilih file CSV dari 5 mitra kost Semarang/Ungaran atau{' '}
                    <code className="text-teal-300">dataset_kostku_2400.csv</code>
                  </div>
                  <button
                    type="button"
                    disabled={csvBusy}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#06070A] font-semibold text-xs cursor-pointer disabled:opacity-50"
                  >
                    {csvBusy ? 'Memproses CSV...' : 'Pilih File CSV'}
                  </button>
                </div>

                {csvError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
                    {csvError}
                  </div>
                )}

                {csvTrainMessage && (
                  <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/35 text-xs text-teal-200">
                    {csvTrainMessage}
                  </div>
                )}
              </div>
            </div>

            {csvEval && (
              <div className="bezel-shell">
                <div className="bezel-core p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-white">
                      Hasil Evaluasi Cohort: {csvEval.filename} ({csvEval.totalRows} baris)
                    </h3>
                    <span className="text-xs font-mono text-teal-300">
                      Rata-rata Skor Risiko: {csvEval.avgProbPct}%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-xl bg-[#06070A] border border-rose-500/30 p-3">
                      <div className="text-[10px] font-mono text-rose-300">TIER 3 KRITIS</div>
                      <div className="text-xl font-bold text-white tabular-nums">{csvEval.tierCounts.danger}</div>
                    </div>
                    <div className="rounded-xl bg-[#06070A] border border-amber-500/30 p-3">
                      <div className="text-[10px] font-mono text-amber-300">TIER 2 WASPADA</div>
                      <div className="text-xl font-bold text-white tabular-nums">{csvEval.tierCounts.warning}</div>
                    </div>
                    <div className="rounded-xl bg-[#06070A] border border-emerald-500/30 p-3">
                      <div className="text-[10px] font-mono text-emerald-300">TIER 1 AMAN</div>
                      <div className="text-xl font-bold text-white tabular-nums">{csvEval.tierCounts.success}</div>
                    </div>
                    {csvEval.confusion && (
                      <div className="rounded-xl bg-[#06070A] border border-teal-500/30 p-3">
                        <div className="text-[10px] font-mono text-teal-300">PRECISION / RECALL</div>
                        <div className="text-sm font-mono font-bold text-white tabular-nums mt-1">
                          {csvEval.confusion.precision}% / {csvEval.confusion.recall}%
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/[0.1] text-[#8E9CB0] font-mono">
                          <th className="py-2 pr-3">Tenant ID</th>
                          <th className="py-2 px-3">Kamar</th>
                          <th className="py-2 px-3">Sewa</th>
                          <th className="py-2 px-3">Telat</th>
                          <th className="py-2 px-3">pH Air</th>
                          <th className="py-2 px-3 text-right">Probabilitas</th>
                          <th className="py-2 pl-3">Tier</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {csvEval.sampleRows.map((r) => (
                          <tr key={r.tenantId}>
                            <td className="py-2 pr-3 font-mono text-white">{r.tenantId}</td>
                            <td className="py-2 px-3">{r.roomType}</td>
                            <td className="py-2 px-3 font-mono">{formatIdr(r.monthlyRent)}</td>
                            <td className="py-2 px-3 font-mono">{r.lateHistory}x</td>
                            <td className="py-2 px-3 font-mono">{r.waterPh}</td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-white">
                              {r.probDefaultPct}%
                            </td>
                            <td className="py-2 pl-3 font-mono uppercase">{r.tier}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB 4: DIAGNOSTICS, ABLATION & PROPOSAL SYNC */}
        {activeTab === 'diagnostics' && (
          <section className="space-y-6">
            {/* KPI Summary Row */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              {[
                {
                  label: 'Precision (Tier 3 Kritis)',
                  val: `${(primaryMetrics.precision * 100).toFixed(2)}%`,
                  sub: `FP = ${primaryMetrics.fp} (Zero False Accusation)`,
                  accent: 'text-emerald-300',
                },
                {
                  label: 'ROC-AUC Holdout',
                  val: primaryMetrics.roc_auc.toFixed(4),
                  sub: `N_test = ${artifacts.dataset_stats.holdout_rows} (20% Stratified)`,
                  accent: 'text-teal-300',
                },
                {
                  label: 'PR-AUC (Imbalanced)',
                  val: primaryMetrics.pr_auc.toFixed(4),
                  sub: `Default Rate: ${artifacts.dataset_stats.default_rate_pct}%`,
                  accent: 'text-cyan-300',
                },
                {
                  label: 'Akurasi Biner',
                  val: `${(primaryMetrics.accuracy * 100).toFixed(2)}%`,
                  sub: `Threshold Terkalibrasi: ${primaryMetrics.threshold}`,
                  accent: 'text-white',
                },
                {
                  label: 'Total Observasi',
                  val: artifacts.dataset_stats.total_rows.toLocaleString('id-ID'),
                  sub: artifacts.dataset_source,
                  accent: 'text-white',
                },
              ].map((kpi) => (
                <div key={kpi.label} className="bezel-shell">
                  <div className="bezel-core p-4 space-y-1">
                    <div className="text-[10px] font-mono uppercase text-[#8E9CB0]">{kpi.label}</div>
                    <div className={`font-display text-2xl font-bold tabular-nums ${kpi.accent}`}>
                      {kpi.val}
                    </div>
                    <div className="text-[11px] font-mono text-[#657285] truncate">{kpi.sub}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Benchmarks Table + Confusion Matrix */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bezel-shell">
                <div className="bezel-core p-5 space-y-3">
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-teal-400" />
                    <span>Komparasi 5 Arsitektur (Holdout Test Aktual)</span>
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/[0.1] text-[#8E9CB0] font-mono">
                          <th className="py-2 pr-3">Model</th>
                          <th className="py-2 px-2 text-right">Prec</th>
                          <th className="py-2 px-2 text-right">Rec</th>
                          <th className="py-2 px-2 text-right">F1</th>
                          <th className="py-2 px-2 text-right">ROC-AUC</th>
                          <th className="py-2 pl-2 text-right">FP</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] font-mono">
                        {artifacts.benchmarks.map((b) => (
                          <tr
                            key={b.name}
                            className={b.is_primary ? 'bg-teal-500/10 text-white font-semibold' : 'text-[#B8C1CE]'}
                          >
                            <td className="py-2.5 pr-3 font-sans">{b.name}</td>
                            <td className="py-2.5 px-2 text-right tabular-nums text-emerald-300">
                              {(b.precision * 100).toFixed(2)}%
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums">
                              {(b.recall * 100).toFixed(2)}%
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums">
                              {(b.f1_score * 100).toFixed(2)}%
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums text-cyan-300">
                              {b.roc_auc.toFixed(4)}
                            </td>
                            <td
                              className={`py-2.5 pl-2 text-right tabular-nums ${
                                b.fp === 0 ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {b.fp}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Confusion Matrix */}
              <div className="lg:col-span-4 bezel-shell">
                <div className="bezel-core p-5 space-y-3">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                    Confusion Matrix (Model Utama)
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5 text-center font-mono">
                    <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/35 p-3">
                      <div className="text-[10px] text-emerald-300">TN (Aman Benar)</div>
                      <div className="text-2xl font-bold text-white tabular-nums">{primaryMetrics.tn}</div>
                    </div>
                    <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 p-3">
                      <div className="text-[10px] text-rose-300">FP (Salah Tuduh)</div>
                      <div className="text-2xl font-bold text-white tabular-nums">{primaryMetrics.fp}</div>
                    </div>
                    <div className="rounded-xl bg-amber-500/15 border border-amber-500/35 p-3">
                      <div className="text-[10px] text-amber-300">FN (Masuk Tier 2/1)</div>
                      <div className="text-2xl font-bold text-white tabular-nums">{primaryMetrics.fn}</div>
                    </div>
                    <div className="rounded-xl bg-cyan-500/15 border border-cyan-500/35 p-3">
                      <div className="text-[10px] text-cyan-300">TP (Kritis Tepat)</div>
                      <div className="text-2xl font-bold text-white tabular-nums">{primaryMetrics.tp}</div>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#8E9CB0]">
                    Operasi konservatif (<code className="text-teal-300">&tau; = {primaryMetrics.threshold}</code>) memastikan 0 penghuni taat bayar dituduh menunggak di Tier 3.
                  </p>
                </div>
              </div>
            </div>

            {/* Ablation Study + Feature Importance + ROC Curve */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Ablation & 3-Tier Summary */}
              <div className="lg:col-span-6 bezel-shell">
                <div className="bezel-core p-5 space-y-4">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-teal-400" />
                    <span>Ablation Study (Kontribusi Fitur Bertahap)</span>
                  </h3>
                  <div className="space-y-2.5">
                    {artifacts.ablation.map((a) => (
                      <div
                        key={a.stage}
                        className="rounded-xl bg-[#06070A] border border-white/[0.08] p-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-semibold text-white">{a.stage}</div>
                          <div className="text-[11px] font-mono text-[#8E9CB0]">
                            {a.feature_count} Fitur Terproses
                          </div>
                        </div>
                        <div className="text-right font-mono text-xs">
                          <div className="text-teal-300 font-bold">AUC: {a.roc_auc.toFixed(4)}</div>
                          <div className="text-[#9FB0C4]">PR-AUC: {a.pr_auc.toFixed(4)}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white pt-2">
                    Distribusi 3-Tier Risk SLA (Holdout)
                  </h3>
                  <div className="space-y-2">
                    {artifacts.tier_summary.map((ts) => (
                      <div
                        key={ts.tier}
                        className="rounded-xl bg-[#06070A] border border-white/[0.07] p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between font-mono">
                          <strong className="text-white font-sans">{ts.tier}</strong>
                          <span className="text-teal-300">
                            {ts.total} kasus ({ts.actual_default} default · presisi {ts.precision_in_tier}%)
                          </span>
                        </div>
                        <div className="text-[11px] text-[#8E9CB0]">{ts.action}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Feature Importance + ROC Curve */}
              <div className="lg:col-span-6 bezel-shell">
                <div className="bezel-core p-5 space-y-4">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-teal-400" />
                    <span>Top Feature Importance (Meta Random Forest)</span>
                  </h3>
                  <div className="space-y-2">
                    {artifacts.feature_importance.slice(0, 8).map((fi) => {
                      const maxPct = artifacts.feature_importance[0]?.importance_pct || 25;
                      const widthPct = Math.min(100, (fi.importance_pct / maxPct) * 100);
                      return (
                        <div key={fi.key} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#D0DAE6] truncate pr-2">{fi.feature}</span>
                            <span className="font-mono text-teal-300 tabular-nums">
                              {fi.importance_pct.toFixed(2)}%
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-teal-400 to-cyan-400"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* ROC Curve SVG Chart */}
                  <div className="pt-2">
                    <div className="flex items-center justify-between text-xs font-mono text-[#8E9CB0] mb-2">
                      <span>Kurva ROC Holdout (Hierarchical XGBoost-RF)</span>
                      <span className="text-teal-300">AUC = {primaryMetrics.roc_auc.toFixed(4)}</span>
                    </div>
                    <div className="rounded-xl bg-[#06070A] border border-white/[0.08] p-3">
                      <svg viewBox="0 0 320 150" className="w-full h-36">
                        <line
                          x1="24"
                          y1="130"
                          x2="300"
                          y2="14"
                          stroke="rgba(255,255,255,0.18)"
                          strokeDasharray="4 4"
                          strokeWidth="1"
                        />
                        <polyline
                          fill="none"
                          stroke="#2dd4bf"
                          strokeWidth="2.5"
                          points={artifacts.roc_curve
                            .map((pt) => `${24 + pt.fpr * 276},${130 - pt.tpr * 116}`)
                            .join(' ')}
                        />
                        <text x="160" y="146" fill="#8E9CB0" fontSize="9" textAnchor="middle">
                          False Positive Rate (FPR)
                        </text>
                        <text x="10" y="75" fill="#8E9CB0" fontSize="9" transform="rotate(-90 10,75)" textAnchor="middle">
                          TPR
                        </text>
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Academic Identity & Proposal Alignment Card */}
            <div className="bezel-shell">
              <div className="bezel-core p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono text-teal-300">
                    <ShieldCheck className="w-4 h-4" />
                    <span>VALIDASI AKADEMIK &amp; SINKRONISASI PROPOSAL PENAMBANGAN DATA</span>
                  </div>
                  <div className="text-sm font-semibold text-white">
                    Oscar Herdian Wijaya (NIM: A11.2025.16309) · S1 Teknik Informatika FTIK UDINUS
                  </div>
                  <div className="text-xs text-[#9FB0C4]">
                    Dosen Pengampu: Junta Zeniarja, M.Kom · Seluruh metrik holdout, ablation study, dan skor operasional di dashboard ini tersinkronisasi 100% dengan naskah proposal revisi.
                  </div>
                </div>
                <div className="text-xs font-mono text-[#8E9CB0]">
                  Updated: {new Date(artifacts.generated_at).toLocaleString('id-ID')}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
