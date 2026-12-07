import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  EyeOff,
  FileSpreadsheet,
  FlaskConical,
  Layers,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Sliders,
  Thermometer,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import rawArtifacts from '../data/dataminingArtifacts.json';
import {
  CsvCohortEvaluation,
  DataminingArtifacts,
  KostKuTenantRecord,
  LivingBenchmark,
  MacroSnapshot,
  PredictionInput,
  PredictionResult,
  TEMPLATE_CSV_COLUMNS,
  WeatherSnapshot,
  formatIdr,
  parseAndEvaluateCsv,
  predictEdgeCalibrated,
} from '../utils/dataminingEngine';
import {
  FamilyRelationField,
  applyDependentsCountQuota,
  formatThousandDigits,
  maskAndBlurName,
  maskEmail,
  parseThousandDigitsInput,
  splitRealVsDummyTenants,
  toggleFamilyRelationQuota,
} from '../utils/dataminingInputHelpers';
import {
  resolveMedicationPricelistTier,
  searchPopularMedications,
} from '../utils/medicationPricelistHelper';

interface DataMiningDashboardProps {
  onBackHome: () => void;
}

type ActiveTab = 'overview' | 'dummy' | 'simulator' | 'diagnostics' | 'csv';

interface TesterLogEntry {
  id: string;
  timestamp: string;
  testerNameMasked: string;
  subjectLabelMasked: string;
  monthlyRent: number;
  dependentsCount: number;
  medicalShockCost: number;
  pricelistCategory?: string;
  syncStatus?: string;
  probDefaultPct: number;
  tierTitle: string;
  tierBadge: 'danger' | 'warning' | 'success';
  engine: string;
}

const TESTER_LOG_STORAGE_KEY = 'riuph_dm_tester_logs_v1';

const estimateMedicalVisitsFromCost = (costIdr: number): number => {
  if (!Number.isFinite(costIdr) || costIdr <= 0) return 0;
  if (costIdr <= 120000) return 1;
  if (costIdr <= 350000) return 2;
  if (costIdr <= 1500000) return 3;
  if (costIdr <= 12000000) return 4;
  if (costIdr <= 45000000) return 5;
  return 6;
};

const DEFAULT_PYTHON_API = 'https://api-ml.riuph.me';
const LOCAL_PYTHON_API = 'http://127.0.0.1:5050';

const PASTEL_BADGE: Record<'danger' | 'warning' | 'success', string> = {
  danger: 'bg-[#FDEBEC] text-[#9F2F2D] border-[#F5C2C4]',
  warning: 'bg-[#FBF3DB] text-[#956400] border-[#EDD99E]',
  success: 'bg-[#EDF3EC] text-[#346538] border-[#BFE0C2]',
};

interface ThousandNumberInputProps {
  value: number | string;
  onValueChange: (rawDigits: string, numericVal: number) => void;
  min?: number;
  max?: number;
  allowEmpty?: boolean;
  className?: string;
  placeholder?: string;
  ariaLabel?: string;
}

const ThousandNumberInput: React.FC<ThousandNumberInputProps> = ({
  value,
  onValueChange,
  min = 0,
  max,
  allowEmpty = false,
  className = '',
  placeholder,
  ariaLabel,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const formattedValue = formatThousandDigits(value, allowEmpty);

  const commitRaw = (raw: string, digitsBeforeCursor: number) => {
    const { digits, numericVal } = parseThousandDigitsInput(raw, min, max);
    const nextFormatted = formatThousandDigits(
      digits === '' ? (allowEmpty ? '' : min) : numericVal,
      allowEmpty
    );

    onValueChange(digits, numericVal);

    requestAnimationFrame(() => {
      const node = inputRef.current;
      if (!node || document.activeElement !== node) return;
      if (digits === '' && !allowEmpty) {
        node.setSelectionRange(nextFormatted.length, nextFormatted.length);
        return;
      }
      let seen = 0;
      let nextPos = nextFormatted.length;
      if (digitsBeforeCursor <= 0) {
        nextPos = 0;
      } else {
        for (let i = 0; i < nextFormatted.length; i++) {
          if (/\d/.test(nextFormatted[i])) seen++;
          if (seen >= digitsBeforeCursor) {
            nextPos = i + 1;
            break;
          }
        }
      }
      node.setSelectionRange(nextPos, nextPos);
    });
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={formattedValue}
      onChange={(e) => {
        const el = e.target;
        const selStart = el.selectionStart ?? el.value.length;
        const digitsBeforeCursor = el.value.slice(0, selStart).replace(/\D/g, '').length;
        commitRaw(el.value, digitsBeforeCursor);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Backspace') {
          const el = e.currentTarget;
          const s = el.selectionStart ?? 0;
          const end = el.selectionEnd ?? 0;
          if (s === end && s >= 2 && el.value[s - 1] === '.') {
            e.preventDefault();
            const nextRaw = el.value.slice(0, s - 2) + el.value.slice(s);
            const digitsBefore = Math.max(0, el.value.slice(0, s - 2).replace(/\D/g, '').length);
            commitRaw(nextRaw, digitsBefore);
          }
        }
      }}
      className={className}
    />
  );
};

export const DataMiningDashboard: React.FC<DataMiningDashboardProps> = ({ onBackHome }) => {
  const [artifacts, setArtifacts] = useState<DataminingArtifacts>(
    rawArtifacts as unknown as DataminingArtifacts
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [advancedMode, setAdvancedMode] = useState<boolean>(false);
  const [simulatorOpen, setSimulatorOpen] = useState<boolean>(false);
  const [selectedTenantLabel, setSelectedTenantLabel] = useState<string>(
    'Penghuni Real #01 · Kamar 122 (Disensor)'
  );
  const [testerNameInput, setTesterNameInput] = useState<string>('');
  const [testerLogs, setTesterLogs] = useState<TesterLogEntry[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(TESTER_LOG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TesterLogEntry[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore malformed localStorage
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(TESTER_LOG_STORAGE_KEY, JSON.stringify(testerLogs.slice(0, 30)));
    } catch {
      // Ignore storage quota errors
    }
  }, [testerLogs]);

  // Backend connection state
  const [pythonApiUrl, setPythonApiUrl] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_PYTHON_API;
    const saved = localStorage.getItem('riuph_dm_api_url');
    if (!saved || saved === LOCAL_PYTHON_API || saved.includes('.trycloudflare.com')) {
      return DEFAULT_PYTHON_API;
    }
    return saved;
  });
  const [showApiConfig, setShowApiConfig] = useState<boolean>(false);
  const [showAllAiWeights, setShowAllAiWeights] = useState<boolean>(false);
  const [drugSearchQuery, setDrugSearchQuery] = useState<string>('');
  const [lastSyncNotice, setLastSyncNotice] = useState<string | null>(null);
  const [verificationStats, setVerificationStats] = useState<{
    total_runs: number;
    firebase_rtdb_secret_configured: boolean;
    avg_prob_default_pct: number;
    tier_distribution: { danger: number; warning: number; success: number };
    bpjs_distribution: Record<string, number>;
    by_pricelist_category: Array<{
      category: string;
      count: number;
      avg_prob_default_pct: number;
      avg_cost_idr: number;
    }>;
    last_updated_iso: string | null;
  } | null>(null);
  const [pythonOnline, setPythonOnline] = useState<boolean>(false);
  const [engineLabel, setEngineLabel] = useState<string>('Edge Calibrated Engine');
  const [retrainingRealtime, setRetrainingRealtime] = useState<boolean>(false);

  // Live Macro & Weather state
  const [macro, setMacro] = useState<MacroSnapshot>(
    (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot
  );
  const [weather, setWeather] = useState<WeatherSnapshot | undefined>(
    (rawArtifacts as unknown as DataminingArtifacts).weather_snapshot
  );
  const [livingBenchmark, setLivingBenchmark] = useState<LivingBenchmark | undefined>(
    (rawArtifacts as unknown as DataminingArtifacts).living_benchmark
  );
  const [macroLoading, setMacroLoading] = useState<boolean>(false);

  // Inference Form State (All 21 ML features rendered openly & pre-filled/optional by default)
  const [autoSyncLive, setAutoSyncLive] = useState<boolean>(true);
  const autoSyncLiveRef = useRef<boolean>(true);
  useEffect(() => {
    autoSyncLiveRef.current = autoSyncLive;
  }, [autoSyncLive]);
  const liveRiceInit =
    (rawArtifacts as unknown as DataminingArtifacts).living_benchmark?.commodities?.find(
      (c) => c.id === 28
    )?.price_today_idr ?? 13450;
  const liveEggInit =
    (rawArtifacts as unknown as DataminingArtifacts).living_benchmark?.commodities?.find(
      (c) => c.id === 36
    )?.price_today_idr ?? 28600;
  const liveCpiInit =
    (rawArtifacts as unknown as DataminingArtifacts).living_benchmark?.worldbank_cpi_pct ?? 2.35;

  const defaultInput: PredictionInput =
    (rawArtifacts as unknown as DataminingArtifacts).kostku_operational?.[0]?.features ?? {
      Water_Source: 'Sumur Bor',
      Water_pH: 5.95,
      Water_Turbidity: 'Keruh',
      Health_Issue_Last3M: 1,
      Medical_Shock_Cost: 185000,
      Medical_Visit_Count: 1,
      BPJS_Status: 'Mandiri / Non-BPJS',
      Non_Claim_Personal_Cost: 0,
      Room_Type: 'Kamar AC',
      Electricity_Model: 'Token Mandiri',
      Monthly_Kwh_Estimate: 210,
      Open_Complaints_Count: 1,
      Facility_Late_Fee_IDR: 35000,
      Monthly_Rent: 1500000,
      Income_Est: 3000000,
      Side_Income_IDR: 0,
      Emergency_Savings_IDR: 750000,
      Monthly_Debt_Installment_IDR: 0,
      Internet_Utility_IDR: 150000,
      Basic_Living_Cost:
        (rawArtifacts as unknown as DataminingArtifacts).living_benchmark?.monthly_kost_living_idr ??
        1045000,
      Dependents_Count: 0,
      Support_Own_Family: 0,
      Support_InLaw_Family: 0,
      Support_Distant_Family: 0,
      Occupation_Status: 'Pekerja Tetap',
      Tenure_Months: 6,
      Payday_Cycle: 'Tanggal 25-31',
      Has_Vehicle: 'Motor Pribadi',
      Rent_to_Income_Ratio: 0.5,
      Late_History_Count: 1,
      DXY_Index: (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot.DXY_Index,
      USD_IDR_Rate: (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot.USD_IDR_Rate,
      JPY_Vol_Idx: (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot.JPY_Vol_Idx,
      IHSG_Composite: (rawArtifacts as unknown as DataminingArtifacts).macro_snapshot.IHSG_Composite,
      Local_Temp_C:
        (rawArtifacts as unknown as DataminingArtifacts).weather_snapshot?.temperature_c ?? 29.4,
      Local_Humidity_Pct:
        (rawArtifacts as unknown as DataminingArtifacts).weather_snapshot?.humidity_pct ?? 76,
      Rice_Price_IDR: liveRiceInit,
      Egg_Price_IDR: liveEggInit,
      Inflation_CPI_Pct: liveCpiInit,
    };

  const [formInput, setFormInput] = useState<PredictionInput>(defaultInput);
  const [customIncomeInput, setCustomIncomeInput] = useState<string>(() =>
    String(Math.round(defaultInput.Monthly_Rent / (defaultInput.Rent_to_Income_Ratio || 0.4)))
  );
  const [prediction, setPrediction] = useState<PredictionResult>(() =>
    predictEdgeCalibrated(defaultInput, rawArtifacts as unknown as DataminingArtifacts)
  );
  const [predicting, setPredicting] = useState<boolean>(false);

  const updateFormInput = (updater: (prev: PredictionInput) => PredictionInput) => {
    setSelectedTenantLabel('Input Custom Pengguna');
    setFormInput((prev) => {
      const next = updater(prev);
      setPrediction(predictEdgeCalibrated(next, artifacts));
      return next;
    });
  };

  useEffect(() => {
    if (!pythonOnline || activeTab !== 'simulator') return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      fetch(`${pythonApiUrl.replace(/\/$/, '')}/api/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formInput),
      })
        .then((r) => (r.ok ? (r.json() as Promise<PredictionResult>) : null))
        .then((res) => {
          if (!cancelled && res && res.status === 'success') {
            setPrediction(res);
          }
        })
        .catch(() => {
          // Retain synchronous edge prediction
        });
    }, 260);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeTab, formInput, pythonApiUrl, pythonOnline]);

  const setDependentsCountSmart = (rawVal: number) => {
    updateFormInput((p) => applyDependentsCountQuota(p, rawVal));
  };

  const toggleFamilyRelationCheckbox = (field: FamilyRelationField) => {
    updateFormInput((p) => toggleFamilyRelationQuota(p, field));
  };

  // Operational Table Filter & Search
  const [tierFilter, setTierFilter] = useState<'all' | 'danger' | 'warning' | 'success'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // CSV Upload State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [csvEval, setCsvEval] = useState<CsvCohortEvaluation | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvBusy, setCsvBusy] = useState<boolean>(false);
  const [csvTrainMessage, setCsvTrainMessage] = useState<string | null>(null);

  // Ensure light color-scheme while keeping floating Fox companion visible
  useEffect(() => {
    const prev = document.documentElement.style.colorScheme;
    document.documentElement.style.colorScheme = 'light';
    delete document.documentElement.dataset.hideFox;
    return () => {
      document.documentElement.style.colorScheme = prev || 'dark';
    };
  }, []);

  const probePythonBackend = useCallback(async (baseUrl: string) => {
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
          if (data.living_benchmark) setLivingBenchmark(data.living_benchmark);
          if (autoSyncLiveRef.current) {
            const rRice = data.living_benchmark?.commodities?.find((c) => c.id === 28)?.price_today_idr;
            const rEgg = data.living_benchmark?.commodities?.find((c) => c.id === 36)?.price_today_idr;
            setFormInput((prev) => ({
              ...prev,
              DXY_Index: data.macro_snapshot.DXY_Index,
              USD_IDR_Rate: data.macro_snapshot.USD_IDR_Rate,
              JPY_Vol_Idx: data.macro_snapshot.JPY_Vol_Idx,
              IHSG_Composite: data.macro_snapshot.IHSG_Composite,
              Basic_Living_Cost:
                data.living_benchmark?.monthly_kost_living_idr ?? prev.Basic_Living_Cost,
              Local_Temp_C: data.weather_snapshot?.temperature_c ?? prev.Local_Temp_C,
              Local_Humidity_Pct: data.weather_snapshot?.humidity_pct ?? prev.Local_Humidity_Pct,
              Rice_Price_IDR: rRice ?? prev.Rice_Price_IDR,
              Egg_Price_IDR: rEgg ?? prev.Egg_Price_IDR,
              Inflation_CPI_Pct:
                data.living_benchmark?.worldbank_cpi_pct ?? prev.Inflation_CPI_Pct,
            }));
          }
          if (candidate !== baseUrl) setPythonApiUrl(candidate);
          setPythonOnline(true);
          setEngineLabel('Python XGBoost-RF Live');
          return candidate;
        }
      } catch {
        // Try next candidate
      }
    }
    setPythonOnline(false);
    setEngineLabel('Edge Calibrated Engine');
    return null;
  }, []);

  const refreshLiveMacro = useCallback(
    async (force = false) => {
      setMacroLoading(true);
      try {
        if (pythonOnline) {
          const r = await fetch(
            `${pythonApiUrl.replace(/\/$/, '')}/api/macro/live?force=${force ? '1' : '0'}`
          );
          if (r.ok) {
            const payload = (await r.json()) as {
              macro?: MacroSnapshot;
              weather?: WeatherSnapshot;
              living_benchmark?: LivingBenchmark;
            };
            if (payload.macro) {
              setMacro(payload.macro);
              if (payload.weather) setWeather(payload.weather);
              if (payload.living_benchmark) setLivingBenchmark(payload.living_benchmark);
              const pRice =
                payload.living_benchmark?.commodities?.find((c) => c.id === 28)?.price_today_idr;
              const pEgg =
                payload.living_benchmark?.commodities?.find((c) => c.id === 36)?.price_today_idr;
              setFormInput((prev) => ({
                ...prev,
                DXY_Index: payload.macro!.DXY_Index,
                USD_IDR_Rate: payload.macro!.USD_IDR_Rate,
                JPY_Vol_Idx: payload.macro!.JPY_Vol_Idx,
                IHSG_Composite: payload.macro!.IHSG_Composite,
                Basic_Living_Cost: autoSyncLiveRef.current
                  ? (payload.living_benchmark?.monthly_kost_living_idr ?? prev.Basic_Living_Cost)
                  : prev.Basic_Living_Cost,
                Local_Temp_C: autoSyncLiveRef.current
                  ? (payload.weather?.temperature_c ?? prev.Local_Temp_C)
                  : prev.Local_Temp_C,
                Local_Humidity_Pct: autoSyncLiveRef.current
                  ? (payload.weather?.humidity_pct ?? prev.Local_Humidity_Pct)
                  : prev.Local_Humidity_Pct,
                Rice_Price_IDR: autoSyncLiveRef.current ? (pRice ?? prev.Rice_Price_IDR) : prev.Rice_Price_IDR,
                Egg_Price_IDR: autoSyncLiveRef.current ? (pEgg ?? prev.Egg_Price_IDR) : prev.Egg_Price_IDR,
                Inflation_CPI_Pct: autoSyncLiveRef.current
                  ? (payload.living_benchmark?.worldbank_cpi_pct ?? prev.Inflation_CPI_Pct)
                  : prev.Inflation_CPI_Pct,
              }));
              setMacroLoading(false);
              return;
            }
          }
        }
        const edgeResp = await fetch('/api/datamining/macro');
        if (edgeResp.ok) {
          const edgeJson = (await edgeResp.json()) as {
            macro?: MacroSnapshot;
            weather?: WeatherSnapshot;
            living_benchmark?: LivingBenchmark;
          };
          if (edgeJson.macro) {
            setMacro(edgeJson.macro);
            if (edgeJson.weather) setWeather(edgeJson.weather);
            if (edgeJson.living_benchmark) setLivingBenchmark(edgeJson.living_benchmark);
            const eRice =
              edgeJson.living_benchmark?.commodities?.find((c) => c.id === 28)?.price_today_idr;
            const eEgg =
              edgeJson.living_benchmark?.commodities?.find((c) => c.id === 36)?.price_today_idr;
            setFormInput((prev) => ({
              ...prev,
              DXY_Index: edgeJson.macro!.DXY_Index,
              USD_IDR_Rate: edgeJson.macro!.USD_IDR_Rate,
              JPY_Vol_Idx: edgeJson.macro!.JPY_Vol_Idx,
              IHSG_Composite: edgeJson.macro!.IHSG_Composite,
              Basic_Living_Cost: autoSyncLiveRef.current
                ? (edgeJson.living_benchmark?.monthly_kost_living_idr ?? prev.Basic_Living_Cost)
                : prev.Basic_Living_Cost,
              Local_Temp_C: autoSyncLiveRef.current
                ? (edgeJson.weather?.temperature_c ?? prev.Local_Temp_C)
                : prev.Local_Temp_C,
              Local_Humidity_Pct: autoSyncLiveRef.current
                ? (edgeJson.weather?.humidity_pct ?? prev.Local_Humidity_Pct)
                : prev.Local_Humidity_Pct,
              Rice_Price_IDR: autoSyncLiveRef.current ? (eRice ?? prev.Rice_Price_IDR) : prev.Rice_Price_IDR,
              Egg_Price_IDR: autoSyncLiveRef.current ? (eEgg ?? prev.Egg_Price_IDR) : prev.Egg_Price_IDR,
              Inflation_CPI_Pct: autoSyncLiveRef.current
                ? (edgeJson.living_benchmark?.worldbank_cpi_pct ?? prev.Inflation_CPI_Pct)
                : prev.Inflation_CPI_Pct,
            }));
          }
        }
      } catch {
        // Retain cached snapshot
      } finally {
        setMacroLoading(false);
      }
    },
    [pythonApiUrl, pythonOnline]
  );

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
      } else if (mounted) {
        await refreshLiveMacro(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [probePythonBackend, pythonApiUrl, refreshLiveMacro]);

  useEffect(() => {
    if (!advancedMode || activeTab !== 'diagnostics' || !pythonOnline) return;
    let cancelled = false;
    fetch(`${pythonApiUrl.replace(/\/$/, '')}/api/verification-stats`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && data.status === 'success') {
          setVerificationStats(data);
        }
      })
      .catch(() => {
        // Ignore transient offline error
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, advancedMode, pythonApiUrl, pythonOnline, testerLogs.length]);

  const matchedPopularDrugs = useMemo(
    () => searchPopularMedications(drugSearchQuery),
    [drugSearchQuery]
  );

  const edgeMandiriVsBpjs = useMemo(() => {
    const rawCost = Number(formInput.Medical_Shock_Cost) || 0;
    const basePayload: PredictionInput = {
      ...formInput,
      Health_Issue_Last3M: rawCost > 0 || (formInput.Medical_Visit_Count ?? 0) > 0 ? 1 : 0,
    };
    const mandiri = predictEdgeCalibrated(
      { ...basePayload, BPJS_Status: 'Mandiri / Non-BPJS' },
      artifacts
    );
    const bpjs = predictEdgeCalibrated(
      { ...basePayload, BPJS_Status: 'Ditanggung BPJS' },
      artifacts
    );
    return {
      rawCost,
      mandiri,
      bpjs,
      deltaRiskPct: Number((mandiri.prob_default_pct - bpjs.prob_default_pct).toFixed(2)),
    };
  }, [artifacts, formInput]);

  const [liveMandiriVsBpjs, setLiveMandiriVsBpjs] = useState<{
    rawCost: number;
    mandiri: PredictionResult;
    bpjs: PredictionResult;
    deltaRiskPct: number;
  } | null>(null);

  useEffect(() => {
    if (!pythonOnline) {
      setLiveMandiriVsBpjs(null);
      return;
    }
    let cancelled = false;
    const rawCost = Number(formInput.Medical_Shock_Cost) || 0;
    const basePayload: PredictionInput = {
      ...formInput,
      Health_Issue_Last3M: rawCost > 0 || (formInput.Medical_Visit_Count ?? 0) > 0 ? 1 : 0,
    };
    const timer = window.setTimeout(() => {
      const apiBase = pythonApiUrl.replace(/\/$/, '');
      void Promise.all([
        fetch(`${apiBase}/api/predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...basePayload, BPJS_Status: 'Mandiri / Non-BPJS' }),
        }).then((r) => (r.ok ? (r.json() as Promise<PredictionResult>) : null)),
        fetch(`${apiBase}/api/predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...basePayload, BPJS_Status: 'Ditanggung BPJS' }),
        }).then((r) => (r.ok ? (r.json() as Promise<PredictionResult>) : null)),
      ])
        .then(([mandiriRes, bpjsRes]) => {
          if (cancelled || !mandiriRes || !bpjsRes) return;
          if (mandiriRes.status === 'success' && bpjsRes.status === 'success') {
            setLiveMandiriVsBpjs({
              rawCost,
              mandiri: mandiriRes,
              bpjs: bpjsRes,
              deltaRiskPct: Number((mandiriRes.prob_default_pct - bpjsRes.prob_default_pct).toFixed(2)),
            });
          }
        })
        .catch(() => {
          // Keep synchronous edge comparison
        });
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [formInput, pythonApiUrl, pythonOnline]);

  const mandiriVsBpjsComparison = liveMandiriVsBpjs ?? edgeMandiriVsBpjs;

  const recordTesterRun = useCallback(
    (res: PredictionResult, payload: PredictionInput, subjectOverride?: string) => {
      const subjectRaw = subjectOverride || selectedTenantLabel || 'Input Custom Pengguna';
      const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const matchedTier = resolveMedicationPricelistTier(
        Number(payload.Medical_Shock_Cost) || 0,
        artifacts.medication_pricelist
      );
      const pricelistCategory = matchedTier ? matchedTier.category : 'Custom Nominal Obat';
      const testerMasked = maskAndBlurName(testerNameInput || 'Penguji Publik');
      const subjectMasked = maskAndBlurName(subjectRaw);
      const entry: TesterLogEntry = {
        id: entryId,
        timestamp: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        testerNameMasked: testerMasked,
        subjectLabelMasked: subjectMasked,
        monthlyRent: Number(payload.Monthly_Rent) || 0,
        dependentsCount: Math.max(0, Math.floor(Number(payload.Dependents_Count) || 0)),
        medicalShockCost: Number(payload.Medical_Shock_Cost) || 0,
        pricelistCategory,
        syncStatus: 'Menyimpan Privat...',
        probDefaultPct: res.prob_default_pct,
        tierTitle: res.tier_title,
        tierBadge: res.tier_badge,
        engine: res.engine,
      };
      setTesterLogs((prev) => [entry, ...prev].slice(0, 30));

      const baseApi = pythonApiUrl.replace(/\/$/, '');
      void fetch(`${baseApi}/api/verification-log`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tester_masked: testerMasked,
          subject_masked: subjectMasked,
          pricelist_tier_id: matchedTier ? matchedTier.id : 'custom',
          pricelist_category: pricelistCategory,
          medical_shock_cost_idr: Number(payload.Medical_Shock_Cost) || 0,
          non_claim_personal_cost_idr: Number(payload.Non_Claim_Personal_Cost) || 0,
          effective_medical_oop_idr:
            res.audit_metrics.effective_medical_oop_idr ?? (Number(payload.Medical_Shock_Cost) || 0),
          bpjs_status: payload.BPJS_Status ?? 'Mandiri / Non-BPJS',
          monthly_rent_idr: Number(payload.Monthly_Rent) || 0,
          dependents_count: Math.max(0, Math.floor(Number(payload.Dependents_Count) || 0)),
          prob_default_pct: res.prob_default_pct,
          tier_title: res.tier_title,
          tier_badge: res.tier_badge,
          engine: res.engine,
        }),
      })
        .then(async (resp) => {
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const data = (await resp.json()) as {
            firebase_synced?: boolean;
            firebase_status?: string;
            private_backend_logged?: boolean;
          };
          const statusText = data.firebase_synced
            ? 'Firebase RTDB Sync'
            : data.private_backend_logged
              ? `Privat ML Server (RTDB ${data.firebase_status || 'pending'})`
              : 'Privat Lokal Browser';
          setTesterLogs((prev) =>
            prev.map((item) => (item.id === entryId ? { ...item, syncStatus: statusText } : item))
          );
          setLastSyncNotice(
            data.firebase_synced
              ? 'Verifikasi ML tersensor tersinkron privat ke Firebase RTDB.'
              : `Log tersensor tersimpan privat di ML Verification Store (Firebase RTDB: ${data.firebase_status || 'auth_required'}).`
          );
        })
        .catch(() => {
          setTesterLogs((prev) =>
            prev.map((item) =>
              item.id === entryId ? { ...item, syncStatus: 'Privat Lokal Browser' } : item
            )
          );
        });
    },
    [artifacts.medication_pricelist, pythonApiUrl, selectedTenantLabel, testerNameInput]
  );

  const runPrediction = async (
    inputOverride?: PredictionInput,
    options?: { recordLog?: boolean; subjectLabel?: string }
  ) => {
    const payload = inputOverride || formInput;
    const shouldRecord = options?.recordLog ?? true;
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
            if (shouldRecord) recordTesterRun(res, payload, options?.subjectLabel);
            setPredicting(false);
            return;
          }
        }
      }
      const edgeRes = predictEdgeCalibrated(payload, artifacts);
      setPrediction(edgeRes);
      if (shouldRecord) recordTesterRun(edgeRes, payload, options?.subjectLabel);
    } catch {
      const edgeRes = predictEdgeCalibrated(payload, artifacts);
      setPrediction(edgeRes);
      if (shouldRecord) recordTesterRun(edgeRes, payload, options?.subjectLabel);
    } finally {
      setPredicting(false);
    }
  };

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
        if (body.artifacts.living_benchmark) setLivingBenchmark(body.artifacts.living_benchmark);
        setCsvTrainMessage(body.message || 'Retraining real-time berhasil.');
        await runPrediction(undefined, { recordLog: false });
      } else {
        setCsvError(body.message || 'Gagal menjalankan retraining real-time.');
      }
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'Error koneksi saat retraining real-time.');
    } finally {
      setRetrainingRealtime(false);
    }
  };

  const applyPreset = (preset: 'custom' | 'oscar' | 'critical' | 'safe') => {
    const liveRice =
      livingBenchmark?.commodities?.find((c) => c.id === 28)?.price_today_idr ?? 13450;
    const liveEgg =
      livingBenchmark?.commodities?.find((c) => c.id === 36)?.price_today_idr ?? 28600;
    const liveCpi = livingBenchmark?.worldbank_cpi_pct ?? 2.35;
    const liveTemp = weather?.temperature_c ?? 29.4;
    const liveHum = weather?.humidity_pct ?? 76;
    const liveTelemetryFields = {
      DXY_Index: macro.DXY_Index,
      USD_IDR_Rate: macro.USD_IDR_Rate,
      JPY_Vol_Idx: macro.JPY_Vol_Idx,
      IHSG_Composite: macro.IHSG_Composite,
      Local_Temp_C: liveTemp,
      Local_Humidity_Pct: liveHum,
      Rice_Price_IDR: liveRice,
      Egg_Price_IDR: liveEgg,
      Inflation_CPI_Pct: liveCpi,
    };

    let next: PredictionInput;
    if (preset === 'custom') {
      setSelectedTenantLabel('Input Custom Pengguna');
      next = {
        Water_Source: 'PDAM',
        Water_pH: 7.0,
        Water_Turbidity: 'Jernih',
        Health_Issue_Last3M: 0,
        Medical_Shock_Cost: 0,
        Medical_Visit_Count: 0,
        BPJS_Status: 'Mandiri / Non-BPJS',
        Non_Claim_Personal_Cost: 0,
        Room_Type: 'Kamar AC',
        Electricity_Model: 'Token Mandiri',
        Monthly_Kwh_Estimate: 165,
        Open_Complaints_Count: 0,
        Facility_Late_Fee_IDR: 0,
        Monthly_Rent: 1000000,
        Income_Est: 3000000,
        Side_Income_IDR: 0,
        Emergency_Savings_IDR: 750000,
        Monthly_Debt_Installment_IDR: 0,
        Internet_Utility_IDR: 150000,
        Basic_Living_Cost: livingBenchmark?.monthly_kost_living_idr ?? 1045000,
        Dependents_Count: 0,
        Support_Own_Family: 0,
        Support_InLaw_Family: 0,
        Support_Distant_Family: 0,
        Occupation_Status: 'Pekerja Tetap',
        Tenure_Months: 6,
        Payday_Cycle: 'Tanggal 25-31',
        Has_Vehicle: 'Motor Pribadi',
        Rent_to_Income_Ratio: 0.33,
        Late_History_Count: 0,
        ...liveTelemetryFields,
      };
    } else if (preset === 'oscar') {
      const oscar = artifacts.kostku_operational?.[0];
      setSelectedTenantLabel('Penghuni Real #01 · Kamar 122 (Disensor)');
      next = oscar
        ? {
            ...oscar.features,
            ...liveTelemetryFields,
          }
        : { ...defaultInput, ...liveTelemetryFields };
    } else if (preset === 'critical') {
      setSelectedTenantLabel('Simulasi Risiko Kritis');
      next = {
        Water_Source: 'Sumur Gali',
        Water_pH: 5.4,
        Water_Turbidity: 'Berbau',
        Health_Issue_Last3M: 1,
        Medical_Shock_Cost: 420000,
        Medical_Visit_Count: 3,
        BPJS_Status: 'Mandiri / Non-BPJS',
        Non_Claim_Personal_Cost: 50000,
        Room_Type: 'Kamar AC',
        Electricity_Model: 'Token Mandiri',
        Monthly_Kwh_Estimate: 265,
        Open_Complaints_Count: 2,
        Facility_Late_Fee_IDR: 150000,
        Monthly_Rent: 1450000,
        Income_Est: 2350000,
        Side_Income_IDR: 0,
        Emergency_Savings_IDR: 0,
        Monthly_Debt_Installment_IDR: 850000,
        Internet_Utility_IDR: 200000,
        Basic_Living_Cost: Math.max(livingBenchmark?.monthly_kost_living_idr ?? 1045000, 1175000),
        Dependents_Count: 2,
        Support_Own_Family: 1,
        Support_InLaw_Family: 1,
        Support_Distant_Family: 0,
        Occupation_Status: 'Freelance / Gig',
        Tenure_Months: 2,
        Payday_Cycle: 'Tidak Tetap',
        Has_Vehicle: 'Motor Pribadi',
        Rent_to_Income_Ratio: 0.62,
        Late_History_Count: 3,
        ...liveTelemetryFields,
      };
    } else {
      setSelectedTenantLabel('Simulasi Penghuni Stabil');
      next = {
        Water_Source: 'PDAM',
        Water_pH: 7.1,
        Water_Turbidity: 'Jernih',
        Health_Issue_Last3M: 0,
        Medical_Shock_Cost: 0,
        Medical_Visit_Count: 0,
        BPJS_Status: 'Ditanggung BPJS',
        Non_Claim_Personal_Cost: 0,
        Room_Type: 'Non-AC',
        Electricity_Model: 'All-in Tagihan Pemilik',
        Monthly_Kwh_Estimate: 55,
        Open_Complaints_Count: 0,
        Facility_Late_Fee_IDR: 0,
        Monthly_Rent: 800000,
        Income_Est: 3350000,
        Side_Income_IDR: 500000,
        Emergency_Savings_IDR: 4500000,
        Monthly_Debt_Installment_IDR: 0,
        Internet_Utility_IDR: 100000,
        Basic_Living_Cost: Math.round((livingBenchmark?.monthly_kost_living_idr ?? 1045000) * 0.85),
        Dependents_Count: 0,
        Support_Own_Family: 0,
        Support_InLaw_Family: 0,
        Support_Distant_Family: 0,
        Occupation_Status: 'Pekerja Tetap',
        Tenure_Months: 18,
        Payday_Cycle: 'Tanggal 25-31',
        Has_Vehicle: 'Jalan Kaki / Umum',
        Rent_to_Income_Ratio: 0.24,
        Late_History_Count: 0,
        ...liveTelemetryFields,
      };
    }
    setFormInput(next);
    setCustomIncomeInput(
      String(Math.round(next.Monthly_Rent / (next.Rent_to_Income_Ratio || 0.4)))
    );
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
    setSelectedTenantLabel(
      tenant.is_real_verified
        ? `Penghuni Real · Kamar ${tenant.room_number} (Disensor)`
        : `${tenant.name} · Kamar ${tenant.room_number}`
    );
    setFormInput(updated);
    setCustomIncomeInput(
      String(Math.round(updated.Monthly_Rent / (updated.Rent_to_Income_Ratio || 0.4)))
    );
    setSimulatorOpen(true);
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
          `Dievaluasi pada ${localEval.totalRows} baris CSV via Edge Calibrated Engine.`
        );
      }
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'Gagal membaca file CSV.');
    } finally {
      setCsvBusy(false);
    }
  };

  const downloadCsvTemplate = () => {
    const header = ['Tenant_ID', ...TEMPLATE_CSV_COLUMNS, 'Payment_Status'].join(',');
    const liveKhl = livingBenchmark?.monthly_kost_living_idr ?? 1045000;
    const liveRice =
      livingBenchmark?.commodities?.find((c) => c.id === 28)?.price_today_idr ?? 13450;
    const liveEgg =
      livingBenchmark?.commodities?.find((c) => c.id === 36)?.price_today_idr ?? 28600;
    const liveCpi = livingBenchmark?.worldbank_cpi_pct ?? 2.35;
    const liveTemp = weather?.temperature_c ?? 29.4;
    const liveHum = weather?.humidity_pct ?? 76;
    const rows = [
      `KST-REAL-01,Sumur Bor,5.85,Keruh,1,210000,1,Mandiri / Non-BPJS,0,Kamar AC,Token Mandiri,210,1,70000,1500000,2885000,0,250000,450000,150000,${Math.round(liveKhl * 1.1)},2,1,1,0,Mahasiswa,4,Tanggal 1-5,Motor Pribadi,0.52,2,${macro.DXY_Index},${macro.USD_IDR_Rate},${macro.JPY_Vol_Idx},${macro.IHSG_Composite},${liveTemp},${liveHum},${liveRice},${liveEgg},${liveCpi},1`,
      `KST-REAL-02,PDAM,7.05,Jernih,0,0,0,Ditanggung BPJS,0,Non-AC,All-in Tagihan Pemilik,60,0,0,850000,3035000,500000,3500000,0,100000,${Math.round(liveKhl * 0.9)},0,0,0,0,Pekerja Tetap,18,Tanggal 25-31,Jalan Kaki / Umum,0.28,0,${macro.DXY_Index},${macro.USD_IDR_Rate},${macro.JPY_Vol_Idx},${macro.IHSG_Composite},${liveTemp},${liveHum},${liveRice},${liveEgg},${liveCpi},0`,
    ];
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_kostku_datamining_real.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const { realTenants, dummyTenants, testerTenants } = useMemo(
    () => splitRealVsDummyTenants(artifacts.kostku_operational || []),
    [artifacts.kostku_operational]
  );

  const filterOperationalList = useCallback(
    (list: KostKuTenantRecord[]) =>
      list.filter((t) => {
        if (tierFilter !== 'all' && t.severity !== tierFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            t.name.toLowerCase().includes(q) ||
            t.kost_name.toLowerCase().includes(q) ||
            t.room_number.toLowerCase().includes(q) ||
            t.email.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [tierFilter, searchQuery]
  );

  const countByTier = (list: KostKuTenantRecord[]) => ({
    total: list.length,
    danger: list.filter((t) => t.severity === 'danger').length,
    warning: list.filter((t) => t.severity === 'warning').length,
    success: list.filter((t) => t.severity === 'success').length,
  });

  const filteredRealTenants = useMemo(
    () => filterOperationalList(realTenants),
    [filterOperationalList, realTenants]
  );
  const filteredDummyTenants = useMemo(
    () => filterOperationalList(dummyTenants),
    [filterOperationalList, dummyTenants]
  );
  const filteredTesterTenants = useMemo(
    () => filterOperationalList(testerTenants),
    [filterOperationalList, testerTenants]
  );
  const realTierCounts = useMemo(() => countByTier(realTenants), [realTenants]);
  const dummyTierCounts = useMemo(() => countByTier(dummyTenants), [dummyTenants]);
  const testerTierCounts = useMemo(() => countByTier(testerTenants), [testerTenants]);

  const renderOperationalCohortSection = ({
    title,
    subtitle,
    badgeLabel,
    badgeTone,
    list,
    counts,
    emptyMessage,
  }: {
    title: string;
    subtitle: React.ReactNode;
    badgeLabel: string;
    badgeTone: 'success' | 'warning';
    list: KostKuTenantRecord[];
    counts: { total: number; danger: number; warning: number; success: number };
    emptyMessage: string;
  }) => (
    <section className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-[#161615]">{title}</h2>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${PASTEL_BADGE[badgeTone]}`}>
              {badgeLabel}
            </span>
          </div>
          <p className="text-xs text-[#787774] mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#787774] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              aria-label="Cari penghuni, nama kost, atau nomor kamar"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, kost, kamar..."
              className="pl-8 pr-3 py-1.5 rounded-md bg-[#FBFBFA] border border-[#E5E5E0] text-xs text-[#161615] placeholder:text-[#8E8D88] focus:border-[#161615] outline-none w-48"
            />
          </div>

          <div className="inline-flex rounded-md border border-[#E5E5E0] bg-[#F7F6F3] p-0.5 text-[11px] font-mono">
            {(
              [
                { id: 'all', label: `Semua (${counts.total})` },
                { id: 'danger', label: `Tier 3 (${counts.danger})` },
                { id: 'warning', label: `Tier 2 (${counts.warning})` },
                { id: 'success', label: `Tier 1 (${counts.success})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTierFilter(f.id)}
                className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                  tierFilter === f.id
                    ? 'bg-white text-[#161615] font-semibold border border-[#E5E5E0]'
                    : 'text-[#5C5B57] hover:text-[#161615]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E5E5E0] text-[11px] font-mono uppercase tracking-[0.04em] text-[#787774]">
              <th className="py-2.5 pr-4 font-medium">Penghuni &amp; Properti</th>
              <th className="py-2.5 px-3 font-medium">Kamar &amp; Sewa</th>
              <th className="py-2.5 px-3 font-medium">
                {advancedMode ? 'Tagihan & Keluhan DB' : 'Status Data Privat'}
              </th>
              <th className="py-2.5 px-3 font-medium text-right">Skor Risiko</th>
              <th className="py-2.5 px-3 font-medium">Tier SLA</th>
              <th className="py-2.5 pl-3 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAEAEA]">
            {list.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs text-[#787774]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              list.map((t) => {
                const censorPii = t.is_real_verified;
                return (
                <tr key={t.Tenant_ID} className="hover:bg-[#FBFBFA] transition-colors">
                  <td className="py-3.5 pr-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {censorPii ? (
                        <span
                          aria-label="Nama penghuni real disensor untuk privasi"
                          className="font-mono font-semibold text-[#161615] blur-[7px] select-none pointer-events-none inline-block bg-[#EAEAEA] px-1.5 py-0.5 rounded"
                        >
                          {maskAndBlurName(t.name)}
                        </span>
                      ) : (
                        <span className="font-semibold text-[#161615]">{t.name}</span>
                      )}
                      {t.is_real_verified ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#EDF3EC] text-[#346538] border border-[#BFE0C2]">
                          Verified Real DB · Disensor
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#FBF3DB] text-[#956400] border border-[#EDD99E]">
                          Dummy Fiktif
                        </span>
                      )}
                      {t.db_source && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#F7F6F3] text-[#5C5B57] border border-[#E5E5E0]">
                          {t.db_source.split(' ')[0]}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-[#787774] mt-0.5">
                      {t.kost_name} ·{' '}
                      {censorPii ? (
                        <span className="blur-[5px] select-none pointer-events-none inline-block bg-[#F2F1EC] px-1 rounded">
                          {maskEmail(t.email)}
                        </span>
                      ) : (
                        t.email
                      )}
                      {typeof t.iot_kwh === 'number' ? ` · IoT ${t.iot_kwh} kWh` : ''}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 font-mono">
                    <div className="text-[#161615]">
                      Kamar {t.room_number} ({t.features.Room_Type})
                    </div>
                    <div className="text-[11px] text-[#787774]">
                      {formatIdr(t.features.Monthly_Rent)}/bln
                    </div>
                  </td>
                  <td className="py-3.5 px-3">
                    {censorPii && !advancedMode ? (
                      <>
                        <div className="text-[#346538] font-mono text-[11px] font-medium">
                          Terverifikasi Privat
                        </div>
                        <div className="text-[11px] text-[#787774] truncate max-w-[230px]">
                          Detail tunggakan &amp; keluhan disembunyikan di publik
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-[#161615]">
                          Belum Lunas:{' '}
                          <strong className={t.unpaid_invoices > 0 ? 'text-[#9F2F2D]' : 'text-[#346538]'}>
                            {t.unpaid_invoices}
                          </strong>{' '}
                          / {t.total_invoices} invoice
                        </div>
                        <div className="text-[11px] text-[#787774] truncate max-w-[230px]">
                          Keluhan ({t.complaints_count}): {t.complaint_summary}
                        </div>
                      </>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                    <div className="font-semibold text-[#161615]">{t.prob_default_pct.toFixed(2)}%</div>
                    <div className="w-20 ml-auto h-1.5 bg-[#F2F1EC] rounded-sm overflow-hidden mt-1">
                      <div
                        className={`h-full ${
                          t.severity === 'danger'
                            ? 'bg-[#9F2F2D]'
                            : t.severity === 'warning'
                            ? 'bg-[#956400]'
                            : 'bg-[#346538]'
                        }`}
                        style={{ width: `${Math.min(100, t.prob_default_pct)}%` }}
                      />
                    </div>
                  </td>
                  <td className="py-3.5 px-3">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-mono border whitespace-nowrap ${PASTEL_BADGE[t.severity]}`}
                    >
                      {t.tier}
                    </span>
                  </td>
                  <td className="py-3.5 pl-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleLoadTenantToSimulator(t)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F7F6F3] hover:bg-[#161615] border border-[#E5E5E0] hover:border-[#161615] text-[11px] font-mono text-[#161615] hover:text-white transition-colors cursor-pointer"
                    >
                      <span>Simulasikan</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );

  const macroStressIdx = useMemo(() => {
    const val =
      0.12 * (macro.DXY_Index - 104.0) +
      0.0004 * (macro.USD_IDR_Rate - 16000.0) +
      0.03 * (macro.JPY_Vol_Idx - 16.0) -
      0.0005 * (macro.IHSG_Composite - 7400.0);
    return Number(val.toFixed(3));
  }, [macro]);

  const primaryMetrics = artifacts.primary_model.metrics;

  const simulatorOutputPanel = (
    <div className="space-y-5">
      {/* Prediction Result Banner */}
      <div className={`rounded-lg border p-5 space-y-3 ${PASTEL_BADGE[prediction.tier_badge]}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase">
              {prediction.tier_badge === 'danger' && <AlertTriangle className="w-4 h-4" />}
              {prediction.tier_badge === 'warning' && <Activity className="w-4 h-4" />}
              {prediction.tier_badge === 'success' && <CheckCircle2 className="w-4 h-4" />}
              <span>{prediction.tier_title}</span>
            </div>
            <div className="text-[11px] font-mono opacity-85">
              Engine: {prediction.engine} · Waspada ≥{' '}
              {((prediction.audit_metrics.warning_threshold ?? artifacts.primary_model.warning_threshold ?? 0.27) * 100).toFixed(0)}
              % · Kritis ≥ {(prediction.audit_metrics.threshold_calibrated * 100).toFixed(0)}%
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-mono uppercase opacity-75">Probabilitas</div>
            <div className="text-3xl font-mono font-semibold tabular-nums">
              {prediction.prob_default_pct.toFixed(2)}%
            </div>
          </div>
        </div>
        <div className="pt-2.5 border-t border-current/15 text-xs leading-relaxed">
          <strong>Rekomendasi SLA:</strong> {prediction.action_recommendation}
        </div>
      </div>

      {/* Bobot AI, Dekomposisi Hierarkis & Ringkasan Keuangan */}
      <div
        data-fox-surface="true"
        className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#787774]">
            Bobot AI &amp; Dekomposisi Model ML (XGBoost → RF)
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#F7F6F3] text-[#161615] border border-[#E5E5E0]">
            Bobot Voting: Lingkungan {Math.round((artifacts.primary_model.w_env ?? artifacts.edge_surrogate?.w_env ?? 0.45) * 100)}% · Finansial{' '}
            {Math.round((artifacts.primary_model.w_fin ?? artifacts.edge_surrogate?.w_fin ?? 0.55) * 100)}%
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {[
            {
              label: 'Level 1A · XGBoost Environment',
              pct: prediction.stage_breakdown.level1_env_expert_pct,
            },
            {
              label: 'Level 1B · XGBoost Financial',
              pct: prediction.stage_breakdown.level1_fin_expert_pct,
            },
            {
              label: `Level 2 · Soft-Voting (${Math.round((artifacts.primary_model.w_env ?? artifacts.edge_surrogate?.w_env ?? 0.45) * 100)}/${Math.round((artifacts.primary_model.w_fin ?? artifacts.edge_surrogate?.w_fin ?? 0.55) * 100)})`,
              pct: prediction.stage_breakdown.level2_soft_vote_pct,
            },
            {
              label: 'Level 3 · RF Meta-Arbitrator',
              pct: prediction.stage_breakdown.level3_rf_final_pct,
            },
          ].map((s) => (
            <div key={s.label} className="p-3 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[#5C5B57] truncate">{s.label}</span>
                <span className="font-mono font-semibold text-[#161615] tabular-nums">
                  {s.pct.toFixed(1)}%
                </span>
              </div>
              <div className="h-1.5 rounded-sm bg-[#E5E5E0] overflow-hidden">
                <div
                  className="h-full bg-[#161615]"
                  style={{ width: `${Math.min(100, Math.max(2, s.pct))}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {artifacts.feature_importance && artifacts.feature_importance.length > 0 && (
          <div className="pt-2 border-t border-[#EAEAEA] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[10px] font-mono uppercase tracking-[0.05em] text-[#787774]">
                Bobot Fitur Teratas AI (RF Importance % · Log-Odds β)
              </div>
              {artifacts.feature_importance.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllAiWeights((prev) => !prev)}
                  className="text-[10px] font-mono text-[#161615] underline hover:no-underline cursor-pointer"
                >
                  {showAllAiWeights
                    ? 'Ringkas Top 6'
                    : `Lihat Semua (${artifacts.feature_importance.length})`}
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
              {(showAllAiWeights
                ? artifacts.feature_importance
                : artifacts.feature_importance.slice(0, 6)
              ).map((fi) => {
                const maxPct = artifacts.feature_importance[0]?.importance_pct || 30;
                const widthPct = Math.min(100, (fi.importance_pct / maxPct) * 100);
                const hasBeta = typeof fi.surrogate_weight === 'number';
                const betaColor =
                  hasBeta && (fi.surrogate_weight ?? 0) > 0
                    ? 'text-[#9F2F2D]'
                    : 'text-[#346538]';
                return (
                  <div key={fi.key} className="space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[#161615] truncate">{fi.feature}</span>
                      <span className="font-mono font-semibold text-[#5C5B57] tabular-nums shrink-0 flex items-center gap-1.5">
                        {hasBeta && (
                          <span className={`text-[10px] ${betaColor}`}>
                            {(fi.surrogate_weight ?? 0) >= 0 ? '+' : ''}
                            {(fi.surrogate_weight ?? 0).toFixed(2)}β
                          </span>
                        )}
                        <span>{fi.importance_pct.toFixed(2)}%</span>
                      </span>
                    </div>
                    <div className="h-1.5 rounded-sm bg-[#F2F1EC] overflow-hidden">
                      <div className="h-full bg-[#161615]" style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {(() => {
              const medKeys = new Set([
                'num__Effective_Medical_OOP',
                'num__Medical_Shock_Cost',
                'num__Medical_Visit_Count',
                'num__BPJS_Savings',
                'cat__BPJS_Status_Mandiri / Non-BPJS',
              ]);
              const medWeights = artifacts.feature_importance.filter((fi) => medKeys.has(fi.key));
              if (medWeights.length === 0) return null;
              return (
                <div className="mt-2 p-2.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-[0.04em] text-[#5C5B57]">
                    Bobot Variabel Pricelist Obat &amp; BPJS di Model AI
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px] font-mono">
                    {medWeights.map((mw) => (
                      <div
                        key={mw.key}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-white border border-[#EAEAEA]"
                      >
                        <span className="text-[#5C5B57] truncate">{mw.feature}</span>
                        <span className="text-[#161615] font-semibold tabular-nums shrink-0">
                          {mw.importance_pct.toFixed(2)}%
                          {typeof mw.surrogate_weight === 'number'
                            ? ` (${mw.surrogate_weight >= 0 ? '+' : ''}${mw.surrogate_weight.toFixed(2)}β)`
                            : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-[#EAEAEA] text-[11px] font-mono text-[#5C5B57]">
          <div>Est. Gaji: {formatIdr(prediction.audit_metrics.income_est_idr)}</div>
          <div>
            Per Kapita:{' '}
            {formatIdr(
              prediction.audit_metrics.per_capita_income_idr ?? prediction.audit_metrics.income_est_idr
            )}
          </div>
          <div>
            Pokok Hidup:{' '}
            {formatIdr(
              prediction.audit_metrics.basic_living_cost_idr ??
                formInput.Basic_Living_Cost ??
                livingBenchmark?.monthly_kost_living_idr ??
                1045000
            )}
          </div>
          <div>
            Tanggungan ({prediction.audit_metrics.dependents_count ?? formInput.Dependents_Count ?? 0}{' '}
            org): {formatIdr(prediction.audit_metrics.dependent_support_cost_idr ?? 0)}
          </div>
          <div>
            Kas Bebas Riil:{' '}
            <strong
              className={
                prediction.audit_metrics.discretionary_cash_idr < 0
                  ? 'text-[#9F2F2D]'
                  : 'text-[#161615]'
              }
            >
              {formatIdr(prediction.audit_metrics.discretionary_cash_idr)}
            </strong>
          </div>
          <div>
            Harga Obat Full:{' '}
            <strong className="text-[#161615]">
              {formatIdr(
                prediction.audit_metrics.raw_medical_cost_idr ?? formInput.Medical_Shock_Cost
              )}
            </strong>
          </div>
          <div>
            Beban Medis OOP:{' '}
            {formatIdr(
              prediction.audit_metrics.effective_medical_oop_idr ?? formInput.Medical_Shock_Cost
            )}
          </div>
          <div>
            Ditanggung BPJS:{' '}
            <strong className="text-[#346538]">
              {formatIdr(prediction.audit_metrics.bpjs_savings_idr ?? 0)}
            </strong>
          </div>
          <div>
            Non-Klaim Pribadi:{' '}
            <strong className="text-[#161615]">
              {formatIdr(
                prediction.audit_metrics.non_claim_personal_cost_idr ??
                  formInput.Non_Claim_Personal_Cost ??
                  0
              )}
            </strong>
          </div>
          <div>
            Dana Darurat:{' '}
            <strong className="text-[#161615]">
              {formatIdr(
                prediction.audit_metrics.emergency_savings_idr ??
                  formInput.Emergency_Savings_IDR ??
                  0
              )}
            </strong>{' '}
            ({(prediction.audit_metrics.savings_buffer_months ?? 0).toFixed(1)} bln)
          </div>
          <div>
            Cicilan / PayLater:{' '}
            <strong
              className={
                (prediction.audit_metrics.monthly_debt_installment_idr ?? 0) > 0
                  ? 'text-[#956400]'
                  : 'text-[#161615]'
              }
            >
              {formatIdr(
                prediction.audit_metrics.monthly_debt_installment_idr ??
                  formInput.Monthly_Debt_Installment_IDR ??
                  0
              )}
            </strong>
          </div>
          <div>Air Asam: {prediction.audit_metrics.acid_water_flag ? 'Ya (<6.2)' : 'Tidak'}</div>
          <div>AC+Token: {prediction.audit_metrics.ac_token_flag ? 'Ya' : 'Tidak'}</div>
        </div>
        {advancedMode &&
          prediction.audit_metrics.normalized_top_features &&
          prediction.audit_metrics.normalized_top_features.length > 0 && (
            <div className="pt-3 border-t border-[#EAEAEA] space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-[0.05em] text-[#787774]">
                Vektor Ternormalisasi Input Ini (StandardScaler Z-Score)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-mono">
                {prediction.audit_metrics.normalized_top_features.map((nf) => (
                  <div
                    key={nf.key}
                    className="px-2.5 py-1.5 rounded bg-[#F7F6F3] border border-[#E5E5E0] flex items-center justify-between gap-1"
                  >
                    <span className="text-[#5C5B57] truncate">{nf.key}</span>
                    <span
                      className={`font-semibold tabular-nums ${
                        Math.abs(nf.z_score) >= 1.5 ? 'text-[#9F2F2D]' : 'text-[#161615]'
                      }`}
                    >
                      {nf.z_score >= 0 ? `+${nf.z_score}σ` : `${nf.z_score}σ`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
      </div>
    </div>
  );

  const simulatorFormPanel = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void runPrediction();
      }}
      className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-4"
    >
      {(() => {
        const manualFilled = [
          testerNameInput.trim().length > 0,
          formInput.Monthly_Rent !== defaultInput.Monthly_Rent,
          customIncomeInput.trim().length > 0,
          (formInput.Side_Income_IDR ?? 0) > 0,
          (formInput.Emergency_Savings_IDR ?? 750000) !== 750000,
          (formInput.Monthly_Debt_Installment_IDR ?? 0) > 0,
          (formInput.Internet_Utility_IDR ?? 150000) !== 150000,
          (formInput.Dependents_Count ?? 0) > 0,
          formInput.Late_History_Count > 0,
          formInput.Medical_Shock_Cost > 0,
          (formInput.Non_Claim_Personal_Cost ?? 0) > 0,
          (formInput.Open_Complaints_Count ?? 0) > 0,
        ].filter(Boolean).length;
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-[#161615]">
                  Semua 39 Fitur Input Model ML (Terisi Otomatis &amp; Semua Boleh Dilewati)
                </span>
                <p className="text-[11px] text-[#787774]">
                  Seluruh 39 fitur (Keuangan, Cicilan, Profil Penghuni, BPJS, IoT Listrik &amp; Makro/Pangan Live) tampil terbuka; ubah hanya yang ingin diuji, sisanya auto-isi sistem.
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#EEF5EE] text-[#346538] border border-[#CFE3D0] tabular-nums">
                39/39 Fitur Tampil · {manualFilled} Diubah Manual · {Math.max(0, 39 - manualFilled)} Auto-Isi
              </span>
            </div>
            <div className="h-1.5 rounded-sm bg-[#EEF5EE] overflow-hidden">
              <div className="h-full bg-[#346538] w-full" />
            </div>
          </div>
        );
      })()}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[10px] font-mono uppercase tracking-[0.05em] text-[#787774]">
          Preset Cepat Skenario Uji:
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset('custom')}
            className="px-2 py-1 rounded bg-white border border-[#D8D7D2] hover:border-[#161615] text-[11px] font-mono text-[#161615] cursor-pointer"
          >
            Reset / Input Baru
          </button>
          <button
            type="button"
            onClick={() => applyPreset('oscar')}
            className="px-2 py-1 rounded bg-[#F7F6F3] border border-[#E5E5E0] hover:border-[#161615] text-[11px] font-mono text-[#161615] cursor-pointer"
          >
            Real #01 · 122
          </button>
          <button
            type="button"
            onClick={() => applyPreset('critical')}
            className="px-2 py-1 rounded bg-[#FDEBEC] border border-[#F5C2C4] text-[11px] font-mono text-[#9F2F2D] cursor-pointer"
          >
            Tier 3 Kritis
          </button>
          <button
            type="button"
            onClick={() => applyPreset('safe')}
            className="px-2 py-1 rounded bg-[#EDF3EC] border border-[#BFE0C2] text-[11px] font-mono text-[#346538] cursor-pointer"
          >
            Tier 1 Aman
          </button>
        </div>
      </div>

        <div className="p-3.5 rounded-md bg-[#EEF5EE] border border-[#CFE3D0] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#346538] animate-pulse" />
              <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.04em] text-[#346538]">
                Variabel Otomatis Sistem (Semua Live Sync &amp; Turunan AI)
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = !autoSyncLive;
                  setAutoSyncLive(next);
                  autoSyncLiveRef.current = next;
                  if (next) {
                    setFormInput((p) => ({
                      ...p,
                      DXY_Index: macro.DXY_Index,
                      USD_IDR_Rate: macro.USD_IDR_Rate,
                      JPY_Vol_Idx: macro.JPY_Vol_Idx,
                      IHSG_Composite: macro.IHSG_Composite,
                      Basic_Living_Cost:
                        livingBenchmark?.monthly_kost_living_idr ?? p.Basic_Living_Cost,
                    }));
                    void refreshLiveMacro(true);
                  }
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                  autoSyncLive
                    ? 'bg-[#346538] text-white border-[#346538]'
                    : 'bg-white text-[#5C5B57] border-[#D8D7D2]'
                }`}
              >
                {autoSyncLive ? 'Auto-Sync Live: ON' : 'Auto-Sync Live: Manual'}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono">
            <div className="p-2 rounded bg-white border border-[#DCEAD9]">
              <div className="text-[#787774]">Auto API · KHL Bapanas</div>
              <div className="font-semibold text-[#161615] tabular-nums">
                {formatIdr(formInput.Basic_Living_Cost ?? livingBenchmark?.monthly_kost_living_idr ?? 1045000)}
              </div>
            </div>
            <div className="p-2 rounded bg-white border border-[#DCEAD9]">
              <div className="text-[#787774]">Auto API · USD/IDR · DXY</div>
              <div className="font-semibold text-[#161615] tabular-nums">
                Rp {Math.round(formInput.USD_IDR_Rate).toLocaleString('id-ID')} · {formInput.DXY_Index.toFixed(2)}
              </div>
            </div>
            <div className="p-2 rounded bg-white border border-[#DCEAD9]">
              <div className="text-[#787774]">Auto API · JPY · IHSG</div>
              <div className="font-semibold text-[#161615] tabular-nums">
                {formInput.JPY_Vol_Idx.toFixed(2)}% · {Math.round(formInput.IHSG_Composite).toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-2 rounded bg-white border border-[#DCEAD9]">
              <div className="text-[#787774]">Auto API · Cuaca Semarang</div>
              <div className="font-semibold text-[#161615] tabular-nums">
                {weather ? `${weather.temperature_c}°C` : '30.9°C'} ·{' '}
                {weather?.ac_heat_stress ? 'Beban AC Tinggi' : 'Normal'}
              </div>
            </div>
            <div className="p-2 rounded bg-white border border-[#DCEAD9]">
              <div className="text-[#787774]">Auto Sensor · Air &amp; pH</div>
              <div className="font-semibold text-[#161615] tabular-nums truncate">
                {formInput.Water_Source} · pH {formInput.Water_pH} ({formInput.Water_Turbidity})
              </div>
            </div>
            <div className="p-2 rounded bg-white border border-[#DCEAD9]">
              <div className="text-[#787774]">Auto Kamar · Listrik</div>
              <div className="font-semibold text-[#161615] truncate">
                {formInput.Room_Type} · {formInput.Electricity_Model === 'Token Mandiri' ? 'Token' : 'All-in'}
              </div>
            </div>
            <div className="p-2 rounded bg-white border border-[#DCEAD9]">
              <div className="text-[#787774]">Auto Hitung · Rasio &amp; Gaji</div>
              <div className="font-semibold text-[#161615] tabular-nums">
                {(formInput.Rent_to_Income_Ratio * 100).toFixed(1)}% · {formatIdr(prediction.audit_metrics.income_est_idr)}
              </div>
            </div>
            <div className="p-2 rounded bg-white border border-[#DCEAD9]">
              <div className="text-[#787774]">Auto Klinis · OOP &amp; Kas</div>
              <div
                className={`font-semibold tabular-nums ${
                  prediction.audit_metrics.discretionary_cash_idr < 0
                    ? 'text-[#9F2F2D]'
                    : 'text-[#346538]'
                }`}
              >
                {formInput.Medical_Visit_Count ?? 0}x · OOP {formatIdr(prediction.audit_metrics.effective_medical_oop_idr ?? 0)}
              </div>
            </div>
          </div>
        </div>

      <div className="p-3 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-mono text-[#5C5B57] uppercase">
            Status Hunian &amp; Data Tempat (Semua Opsional · Boleh Tidak Lengkap)
          </span>
          <span className="text-[10px] font-mono text-[#346538]">
            {formInput.Monthly_Rent === 0 ? 'Non-Kost (Sewa Rp 0)' : 'Sewa Kost'} · {formInput.Water_Source} pH {formInput.Water_pH}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            {
              label: formInput.Monthly_Rent === 0 ? '✓ Tidak Sewa Kost (Rp 0)' : 'Tidak Sewa Kost (Rp 0)',
              active: formInput.Monthly_Rent === 0,
              onClick: () =>
                updateFormInput((p) => ({
                  ...p,
                  Monthly_Rent: 0,
                  Rent_to_Income_Ratio: 0,
                  Income_Est: Number(customIncomeInput) > 0 ? Number(customIncomeInput) : p.Income_Est ?? 3089888,
                })),
            },
            {
              label: formInput.Monthly_Rent > 0 ? '✓ Ngekost / Bayar Sewa' : 'Ngekost / Bayar Sewa',
              active: formInput.Monthly_Rent > 0,
              onClick: () => {
                const nextRent = formInput.Monthly_Rent > 0 ? formInput.Monthly_Rent : 1500000;
                const inc = Number(customIncomeInput) > 0 ? Number(customIncomeInput) : 3000000;
                updateFormInput((p) => ({
                  ...p,
                  Monthly_Rent: nextRent,
                  Income_Est: inc,
                  Rent_to_Income_Ratio: Math.min(1.0, Math.max(0.05, Number((nextRent / inc).toFixed(3)))),
                }));
              },
            },
          ].map((mode) => (
            <button
              key={mode.label}
              type="button"
              onClick={mode.onClick}
              className={`px-2.5 py-1 rounded text-[10px] font-mono border cursor-pointer transition-colors ${
                mode.active
                  ? 'bg-[#161615] text-white border-[#161615]'
                  : 'bg-white text-[#5C5B57] border-[#D8D7D2] hover:border-[#161615]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#EAEAEA]">
          {[
            {
              label: 'Data Tidak Lengkap / Netral (Auto Default AI)',
              room: 'Non-AC',
              elec: 'All-in Tagihan Pemilik',
              ws: 'PDAM',
              ph: 7.0,
              turb: 'Jernih',
            },
            {
              label: 'Kamar AC · Token · Sumur Bor (pH 5.95)',
              room: 'Kamar AC',
              elec: 'Token Mandiri',
              ws: 'Sumur Bor',
              ph: 5.95,
              turb: 'Keruh',
            },
            {
              label: 'Kamar AC · Token · Sumur Gali (pH 5.5 Berbau)',
              room: 'Kamar AC',
              elec: 'Token Mandiri',
              ws: 'Sumur Gali',
              ph: 5.5,
              turb: 'Berbau',
            },
          ].map((prof) => {
            const active =
              formInput.Water_Source === prof.ws &&
              formInput.Water_pH === prof.ph &&
              formInput.Room_Type === prof.room &&
              formInput.Electricity_Model === prof.elec;
            return (
              <button
                key={prof.label}
                type="button"
                onClick={() =>
                  updateFormInput((p) => ({
                    ...p,
                    Room_Type: prof.room,
                    Electricity_Model: prof.elec,
                    Water_Source: prof.ws,
                    Water_pH: prof.ph,
                    Water_Turbidity: prof.turb,
                  }))
                }
                className={`px-2.5 py-1 rounded text-[10px] font-mono border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#161615] text-white border-[#161615]'
                    : 'bg-white text-[#5C5B57] border-[#D8D7D2] hover:border-[#161615]'
                }`}
              >
                {prof.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="flex items-center justify-between gap-2 text-xs text-[#5C5B57] mb-1">
            <span>Tarif Sewa / Bulan (Rp)</span>
            <span className="text-[10px] font-mono text-[#787774]">Opsional · 0 = Non-Kost</span>
          </label>
          <ThousandNumberInput
            ariaLabel="Tarif Sewa per Bulan (Rp)"
            min={0}
            max={25000000}
            value={formInput.Monthly_Rent}
            onValueChange={(_, rent) => {
              const inc = Number(customIncomeInput);
              const nextRatio =
                rent <= 0
                  ? 0
                  : inc > 0
                  ? Math.min(1.0, Math.max(0.05, Number((rent / inc).toFixed(3))))
                  : formInput.Rent_to_Income_Ratio;
              updateFormInput((p) => ({
                ...p,
                Monthly_Rent: rent,
                Income_Est: inc > 0 ? inc : p.Income_Est ?? 3089888,
                Rent_to_Income_Ratio: nextRatio,
              }));
            }}
            className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
          />
        </div>
        <div>
          <label className="flex items-center justify-between gap-2 text-xs text-[#5C5B57] mb-1">
            <span>Pendapatan / Uang Saku / Bln (Rp)</span>
            <span className="text-[10px] font-mono text-[#787774]">Kosong = Auto Median</span>
          </label>
          <ThousandNumberInput
            ariaLabel="Pendapatan atau Uang Saku per Bulan (Rp)"
            min={0}
            max={100000000}
            allowEmpty
            placeholder="Kosong = Auto Rp 3.089.888"
            value={customIncomeInput}
            onValueChange={(rawDigits, inc) => {
              setCustomIncomeInput(rawDigits);
              const effectiveInc = Number.isFinite(inc) && inc > 0 ? inc : 3089888;
              const nextRatio =
                formInput.Monthly_Rent <= 0
                  ? 0
                  : Math.min(
                      1.0,
                      Math.max(0.05, Number((formInput.Monthly_Rent / effectiveInc).toFixed(3)))
                    );
              updateFormInput((p) => ({
                ...p,
                Income_Est: effectiveInc,
                Rent_to_Income_Ratio: nextRatio,
              }));
            }}
            className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
          />
        </div>
        <div>
          <label className="flex items-center justify-between gap-2 text-xs text-[#5C5B57] mb-1">
            <span>Penghasilan Sampingan / Kiriman (Rp)</span>
            <span className="text-[10px] font-mono text-[#787774]">Opsional · Default Rp 0</span>
          </label>
          <ThousandNumberInput
            ariaLabel="Penghasilan Sampingan atau Kiriman (Rp)"
            min={0}
            value={formInput.Side_Income_IDR ?? 0}
            onValueChange={(_, v) => updateFormInput((p) => ({ ...p, Side_Income_IDR: v }))}
            className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
          />
        </div>
        <div>
          <label className="flex items-center justify-between gap-2 text-xs text-[#5C5B57] mb-1">
            <span>Saldo Tabungan / Dana Darurat (Rp)</span>
            <span className="text-[10px] font-mono text-[#787774]">Auto Estimasi Rp 750rb</span>
          </label>
          <ThousandNumberInput
            ariaLabel="Saldo Tabungan dan Dana Darurat (Rp)"
            min={0}
            value={formInput.Emergency_Savings_IDR ?? 750000}
            onValueChange={(_, v) => updateFormInput((p) => ({ ...p, Emergency_Savings_IDR: v }))}
            className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
          />
        </div>
        <div>
          <label className="flex items-center justify-between gap-2 text-xs text-[#5C5B57] mb-1">
            <span>Cicilan Rutin / PayLater / Pinjol (Rp)</span>
            <span className="text-[10px] font-mono text-[#787774]">Opsional · Default Rp 0</span>
          </label>
          <ThousandNumberInput
            ariaLabel="Cicilan Rutin PayLater atau Pinjol per Bulan (Rp)"
            min={0}
            value={formInput.Monthly_Debt_Installment_IDR ?? 0}
            onValueChange={(_, v) =>
              updateFormInput((p) => ({ ...p, Monthly_Debt_Installment_IDR: v }))
            }
            className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
          />
        </div>
        <div>
          <label className="flex items-center justify-between gap-2 text-xs text-[#5C5B57] mb-1">
            <span>Tagihan Internet &amp; Utilitas Lain (Rp)</span>
            <span className="text-[10px] font-mono text-[#787774]">Auto Rp 150.000</span>
          </label>
          <ThousandNumberInput
            ariaLabel="Tagihan Internet dan Utilitas Lain (Rp)"
            min={0}
            value={formInput.Internet_Utility_IDR ?? 150000}
            onValueChange={(_, v) => updateFormInput((p) => ({ ...p, Internet_Utility_IDR: v }))}
            className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
          />
        </div>

        <div className="sm:col-span-2 p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-[0.04em] text-[#161615] font-semibold">
              Profil Penghuni, Pekerjaan &amp; Siklus Penghasilan (4 Input · Opsional)
            </span>
            <span className="text-[10px] font-mono text-[#787774]">Pre-filled otomatis</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Status Pekerjaan / Penghuni</label>
              <select
                aria-label="Status Pekerjaan Penghuni"
                value={formInput.Occupation_Status ?? 'Pekerja Tetap'}
                onChange={(e) =>
                  updateFormInput((p) => ({ ...p, Occupation_Status: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
              >
                <option value="Pekerja Tetap">Pekerja Tetap</option>
                <option value="Mahasiswa">Mahasiswa / Kuliah</option>
                <option value="Freelance / Gig">Freelance / Gig</option>
                <option value="Wirausaha">Wirausaha / UMKM</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Lama Huni / Masa Kerja (Bulan)</label>
              <input
                aria-label="Lama Huni atau Masa Kerja (Bulan)"
                type="number"
                min={1}
                max={120}
                step={1}
                value={formInput.Tenure_Months ?? 6}
                onChange={(e) =>
                  updateFormInput((p) => ({
                    ...p,
                    Tenure_Months: Math.max(1, Math.min(120, Math.floor(Number(e.target.value) || 6))),
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Siklus Gajian / Kiriman</label>
              <select
                aria-label="Siklus Gajian atau Kiriman"
                value={formInput.Payday_Cycle ?? 'Tanggal 25-31'}
                onChange={(e) => updateFormInput((p) => ({ ...p, Payday_Cycle: e.target.value }))}
                className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
              >
                <option value="Tanggal 25-31">Tanggal 25–31 (Akhir Bln)</option>
                <option value="Tanggal 1-5">Tanggal 1–5 (Awal Bln)</option>
                <option value="Mingguan / Harian">Mingguan / Harian</option>
                <option value="Tidak Tetap">Tidak Tetap</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Kendaraan Harian</label>
              <select
                aria-label="Kendaraan Harian"
                value={formInput.Has_Vehicle ?? 'Motor Pribadi'}
                onChange={(e) => updateFormInput((p) => ({ ...p, Has_Vehicle: e.target.value }))}
                className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
              >
                <option value="Jalan Kaki / Umum">Jalan Kaki / Umum</option>
                <option value="Motor Pribadi">Motor Pribadi</option>
                <option value="Mobil Pribadi">Mobil Pribadi</option>
              </select>
            </div>
          </div>
        </div>

        <div className="sm:col-span-2 p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="block text-xs font-medium text-[#161615]">
                Jumlah Tanggungan Saat Ngekost (Orang)
              </label>
              <p className="text-[11px] text-[#787774]">
                Jumlah anggota keluarga yang ikut dibiayai penghuni kost (maks. jenis centang mengikuti jumlah tanggungan).
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                aria-label="Jumlah Tanggungan Saat Ngekost (Orang)"
                type="number"
                min={0}
                step={1}
                value={formInput.Dependents_Count ?? 0}
                onChange={(e) => setDependentsCountSmart(Number(e.target.value))}
                className="w-20 px-2.5 py-1.5 rounded-md bg-white border border-[#D8D7D2] text-xs font-mono text-[#161615] text-right focus:border-[#161615] outline-none"
              />
              <span className="text-xs font-mono text-[#5C5B57]">org</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { label: '0 (Sendiri)', val: 0 },
              { label: '1 Orang', val: 1 },
              { label: '2 Orang', val: 2 },
              { label: '3 Orang', val: 3 },
              { label: '4+ Orang', val: 4 },
            ].map((chip) => {
              const active = (formInput.Dependents_Count ?? 0) === chip.val;
              return (
                <button
                  key={chip.val}
                  type="button"
                  onClick={() => setDependentsCountSmart(chip.val)}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#161615] text-white border-[#161615]'
                      : 'bg-white text-[#5C5B57] border-[#D8D7D2] hover:border-[#161615]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {(() => {
            const depCnt = Math.max(0, Math.floor(Number(formInput.Dependents_Count ?? 0)));
            const checkedCnt =
              (Number(formInput.Support_Own_Family ?? 0) > 0 ? 1 : 0) +
              (Number(formInput.Support_InLaw_Family ?? 0) > 0 ? 1 : 0) +
              (Number(formInput.Support_Distant_Family ?? 0) > 0 ? 1 : 0);
            const quotaReached = depCnt > 0 && checkedCnt >= depCnt;
            const maxAllowed = Math.min(3, depCnt);

            const boxes: Array<{
              key: 'Support_Own_Family' | 'Support_InLaw_Family' | 'Support_Distant_Family';
              label: string;
              hint: string;
            }> = [
              {
                key: 'Support_Own_Family',
                label: 'Keluarga Sendiri',
                hint: 'Orang tua, pasangan, atau anak kandung',
              },
              {
                key: 'Support_InLaw_Family',
                label: 'Keluarga Menantu / Ipar',
                hint: 'Mertua, menantu, atau kerabat ipar',
              },
              {
                key: 'Support_Distant_Family',
                label: 'Keluarga Jauh',
                hint: 'Saudara jauh / kerabat tambahan',
              },
            ];

            return (
              <div className="pt-2 border-t border-[#E5E5E0] space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#5C5B57]">
                  <span>Jenis Hubungan Tanggungan (Smart Kuota)</span>
                  <span className={quotaReached ? 'text-[#956400] font-semibold' : ''}>
                    {depCnt === 0
                      ? 'Centang salah satu → otomatis 1 org'
                      : `${checkedCnt}/${maxAllowed} jenis dipilih`}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {boxes.map((b) => {
                    const checked = Number(formInput[b.key] ?? 0) > 0;
                    const disabled = quotaReached && !checked;
                    return (
                      <label
                        key={b.key}
                        className={`flex items-start gap-2 p-2.5 rounded-md border text-xs transition-colors ${
                          disabled
                            ? 'bg-[#F2F1EC] border-[#E5E5E0] opacity-50 cursor-not-allowed'
                            : checked
                            ? 'bg-white border-[#161615] cursor-pointer'
                            : 'bg-white border-[#D8D7D2] hover:border-[#161615] cursor-pointer'
                        }`}
                        title={
                          disabled
                            ? `Maksimal ${maxAllowed} jenis keluarga untuk ${depCnt} tanggungan`
                            : b.hint
                        }
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled}
                          onChange={() => toggleFamilyRelationCheckbox(b.key)}
                          className="mt-0.5 accent-[#161615] cursor-pointer disabled:cursor-not-allowed"
                        />
                        <span className="leading-tight">
                          <span className="block font-medium text-[#161615]">{b.label}</span>
                          <span className="block text-[10px] text-[#787774] mt-0.5">{b.hint}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
        <div>
          <label className="block text-xs text-[#5C5B57] mb-1">Riwayat Telat Bayar (kali)</label>
          <input
            aria-label="Riwayat Telat Bayar (kali)"
            type="number"
            min={0}
            max={24}
            step={1}
            value={formInput.Late_History_Count}
            onChange={(e) =>
              updateFormInput((p) => ({
                ...p,
                Late_History_Count: Math.max(0, Math.floor(Number(e.target.value) || 0)),
              }))
            }
            className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
          />
        </div>
        <div>
          <label className="block text-xs text-[#5C5B57] mb-1">
            Cakupan Obat &amp; Berobat (BPJS)
          </label>
          <select
            aria-label="Cakupan Obat dan Berobat (BPJS)"
            value={formInput.BPJS_Status ?? 'Mandiri / Non-BPJS'}
            onChange={(e) =>
              updateFormInput((p) => ({
                ...p,
                BPJS_Status: e.target.value as 'Ditanggung BPJS' | 'Mandiri / Non-BPJS',
              }))
            }
            className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
          >
            <option value="Mandiri / Non-BPJS">Mandiri / Non-BPJS (Bayar 100%)</option>
            <option value="Ditanggung BPJS">Ditanggung BPJS (Rp 0 · Fornas)</option>
          </select>
        </div>
        <div>
          <label className="flex items-center justify-between gap-2 text-xs text-[#5C5B57] mb-1">
            <span>Biaya Pribadi Non-Klaim (Transport / OTC / Naik Kelas)</span>
            <span className="text-[10px] font-mono text-[#787774]">Opsional · Default Rp 0</span>
          </label>
          <ThousandNumberInput
            ariaLabel="Biaya Pribadi Non-Klaim BPJS (Rp)"
            min={0}
            value={formInput.Non_Claim_Personal_Cost ?? 0}
            onValueChange={(_, val) =>
              updateFormInput((p) => ({
                ...p,
                Non_Claim_Personal_Cost: val,
              }))
            }
            className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
          />
          <p className="mt-1 text-[10px] text-[#787774]">
            Sesuai Perpres 82/2018 &amp; 59/2024, klaim layanan &amp; obat Fornas BPJS ditanggung 100% (Rp 0). Isi kolom ini hanya jika ada ongkos transport, obat luar Fornas, atau selisih naik kelas.
          </p>
        </div>
        <div className="sm:col-span-2">
          <label className="flex items-center justify-between gap-2 text-xs text-[#5C5B57] mb-1">
            <span>Harga Obat &amp; Biaya Berobat Full (Rp · Bebas Min/Max)</span>
            <span className="px-1.5 py-0.5 rounded bg-[#F7F6F3] text-[#5C5B57] font-mono text-[9px] border border-[#E5E5E0]">
              Auto Kunjungan: {formInput.Medical_Visit_Count ?? 0}x
            </span>
          </label>
          <ThousandNumberInput
            ariaLabel="Harga Obat dan Biaya Berobat Full (Rp)"
            min={0}
            value={formInput.Medical_Shock_Cost}
            onValueChange={(_, cost) =>
              updateFormInput((p) => ({
                ...p,
                Medical_Shock_Cost: cost,
                Medical_Visit_Count: estimateMedicalVisitsFromCost(cost),
                Health_Issue_Last3M: cost > 0 ? 1 : 0,
              }))
            }
            className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
          />
          <div className="mt-2 p-2.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#787774] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                id="drug-search-input"
                type="text"
                aria-label="Cari nama obat populer di pricelist"
                value={drugSearchQuery}
                onChange={(e) => setDrugSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && matchedPopularDrugs.length > 0) {
                    e.preventDefault();
                    const top = matchedPopularDrugs[0];
                    updateFormInput((p) => ({
                      ...p,
                      Medical_Shock_Cost: top.estimatedPriceIdr,
                      Medical_Visit_Count: top.typicalVisits,
                      Health_Issue_Last3M: 1,
                      BPJS_Status: top.bpjsEligible ? p.BPJS_Status : 'Mandiri / Non-BPJS',
                    }));
                  }
                }}
                placeholder="Cari obat populer (Paracetamol, Amoxicillin, Tifus)..."
                className="w-full pl-7 pr-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-[11px] text-[#161615] focus:border-[#161615] outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {matchedPopularDrugs.slice(0, 4).map((drug) => (
                <button
                  key={drug.id}
                  type="button"
                  onClick={() =>
                    updateFormInput((p) => ({
                      ...p,
                      Medical_Shock_Cost: drug.estimatedPriceIdr,
                      Medical_Visit_Count: drug.typicalVisits,
                      Health_Issue_Last3M: 1,
                      BPJS_Status: drug.bpjsEligible ? p.BPJS_Status : 'Mandiri / Non-BPJS',
                    }))
                  }
                  className="px-2 py-0.5 rounded text-[10px] bg-white border border-[#E5E5E0] hover:border-[#161615] text-[#161615] cursor-pointer text-left"
                >
                  <span>{drug.drugName.split('(')[0].trim()} · </span>
                  <span className="font-mono font-semibold">{formatIdr(drug.estimatedPriceIdr)}</span>
                  <span className="text-[#787774]"> · {drug.dosageInfo}</span>
                </button>
              ))}
              {matchedPopularDrugs.length === 0 && (
                <span className="text-[10px] text-[#787774]">
                  Tidak ada preset cocok — ketik nominal penuh secara manual di atas.
                </span>
              )}
            </div>
          </div>
          {artifacts.medication_pricelist && artifacts.medication_pricelist.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {artifacts.medication_pricelist.map((item) => {
                const active = formInput.Medical_Shock_Cost === item.default_price_idr;
                const shortLabel =
                  item.default_price_idr >= 1000000
                    ? `Rp ${(item.default_price_idr / 1000000).toLocaleString('id-ID')}jt`
                    : `Rp ${(item.default_price_idr / 1000).toLocaleString('id-ID')}rb`;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={`${item.name} (${formatIdr(item.min_price_idr)}–${formatIdr(item.max_price_idr)})`}
                    onClick={() =>
                      updateFormInput((p) => ({
                        ...p,
                        Medical_Shock_Cost: item.default_price_idr,
                        Medical_Visit_Count: Math.max(p.Medical_Visit_Count ?? 0, item.typical_visits),
                        Health_Issue_Last3M: 1,
                        BPJS_Status: item.bpjs_eligible ? p.BPJS_Status : 'Mandiri / Non-BPJS',
                      }))
                    }
                    className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#161615] text-white border-[#161615]'
                        : 'bg-[#F7F6F3] text-[#5C5B57] border-[#E5E5E0] hover:border-[#161615]'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Seksi Fasilitas Kamar, Air & Listrik (5 Fitur · Semua Pre-Filled / Opsional) */}
      <div className="p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-[#161615] font-semibold">
            Parameter Fasilitas, Sensor Air &amp; Medis Lanjutan (Terisi Otomatis · Opsional)
          </div>
          <span className="text-[10px] font-mono text-[#787774]">Boleh dibiarkan default jika tidak ada alat ukur</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Harga Pokok Hidup / Bln (KHL · {autoSyncLive ? 'Auto Live' : 'Manual'})
            </label>
            <ThousandNumberInput
              ariaLabel="Harga Pokok Hidup per Bulan (Rp)"
              min={0}
              value={
                formInput.Basic_Living_Cost ??
                livingBenchmark?.monthly_kost_living_idr ??
                1045000
              }
              onValueChange={(_, cost) => {
                setAutoSyncLive(false);
                autoSyncLiveRef.current = false;
                updateFormInput((p) => ({ ...p, Basic_Living_Cost: cost }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Rent-to-Income Ratio (Auto Sewa/Gaji · 0.00–1.00)
            </label>
            <input
              aria-label="Rent-to-Income Ratio (0.00-1.00)"
              type="number"
              min={0.0}
              max={1.0}
              step={0.01}
              value={formInput.Rent_to_Income_Ratio}
              onChange={(e) => {
                const r = Math.min(1.0, Math.max(0.0, Number(e.target.value) || 0));
                if (r > 0 && formInput.Monthly_Rent > 0) {
                  setCustomIncomeInput(String(Math.round(formInput.Monthly_Rent / r)));
                }
                updateFormInput((p) => ({ ...p, Rent_to_Income_Ratio: r }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Riwayat Berobat 3 Bln (Auto dari Harga Obat)
            </label>
            <input
              aria-label="Riwayat Berobat 3 Bulan Terakhir (kali)"
              type="number"
              min={0}
              max={30}
              step={1}
              value={formInput.Medical_Visit_Count ?? (formInput.Health_Issue_Last3M ? 1 : 0)}
              onChange={(e) => {
                const visits = Math.max(0, Math.floor(Number(e.target.value) || 0));
                updateFormInput((p) => ({
                  ...p,
                  Medical_Visit_Count: visits,
                  Health_Issue_Last3M: visits > 0 ? 1 : 0,
                }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Tipe Kamar (Opsional)</label>
            <select
              aria-label="Tipe Kamar"
              value={formInput.Room_Type}
              onChange={(e) => updateFormInput((p) => ({ ...p, Room_Type: e.target.value }))}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            >
              <option value="Kamar AC">Kamar AC</option>
              <option value="Non-AC">Non-AC (Netral)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Sumber Air (Auto-Set pH)</label>
            <select
              aria-label="Sumber Air"
              value={formInput.Water_Source}
              onChange={(e) => {
                const ws = e.target.value;
                const defaults =
                  ws === 'PDAM'
                    ? { Water_pH: 7.2, Water_Turbidity: 'Jernih' }
                    : ws === 'Sumur Gali'
                      ? { Water_pH: 5.5, Water_Turbidity: 'Berbau' }
                      : { Water_pH: 5.95, Water_Turbidity: 'Keruh' };
                updateFormInput((p) => ({ ...p, Water_Source: ws, ...defaults }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            >
              <option value="Sumur Bor">Sumur Bor</option>
              <option value="Sumur Gali">Sumur Gali</option>
              <option value="PDAM">PDAM (Netral)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">pH Air (Auto / Opsional)</label>
            <input
              aria-label="pH Air"
              type="number"
              step={0.05}
              min={3.5}
              max={9.5}
              value={formInput.Water_pH}
              onChange={(e) =>
                updateFormInput((p) => ({ ...p, Water_pH: Number(e.target.value) || 7.0 }))
              }
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Kekeruhan Air (Auto / Opsional)</label>
            <select
              aria-label="Kekeruhan Air"
              value={formInput.Water_Turbidity}
              onChange={(e) =>
                updateFormInput((p) => ({ ...p, Water_Turbidity: e.target.value }))
              }
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            >
              <option value="Jernih">Jernih (Netral)</option>
              <option value="Keruh">Keruh</option>
              <option value="Berbau">Berbau</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Model Listrik (Auto / Opsional)</label>
            <select
              aria-label="Model Listrik"
              value={formInput.Electricity_Model}
              onChange={(e) =>
                updateFormInput((p) => ({ ...p, Electricity_Model: e.target.value }))
              }
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            >
              <option value="Token Mandiri">Token Mandiri</option>
              <option value="All-in Tagihan Pemilik">All-in Pemilik (Netral)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Keluhan Kesehatan 3 Bln (Auto 0/1)
            </label>
            <select
              aria-label="Keluhan Kesehatan 3 Bulan"
              value={formInput.Health_Issue_Last3M}
              onChange={(e) =>
                updateFormInput((p) => ({
                  ...p,
                  Health_Issue_Last3M: Number(e.target.value),
                }))
              }
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            >
              <option value={0}>0 (Sehat / Tidak Ada)</option>
              <option value={1}>1 (Ada Keluhan)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Beban Listrik Kamar (kWh/Bln · DB IoT)
            </label>
            <input
              aria-label="Estimasi Pemakaian Listrik Kamar (kWh)"
              type="number"
              min={10}
              max={900}
              step={5}
              value={formInput.Monthly_Kwh_Estimate ?? (formInput.Room_Type === 'Kamar AC' ? 210 : 65)}
              onChange={(e) =>
                updateFormInput((p) => ({
                  ...p,
                  Monthly_Kwh_Estimate: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
            <div className="mt-1 flex flex-wrap gap-1">
              {[
                { label: 'Lampu+Laptop (65kWh)', kwh: 65, room: 'Non-AC' },
                { label: '+AC Standar (185kWh)', kwh: 185, room: 'Kamar AC' },
                { label: 'AC+Kulkas+PC (260kWh)', kwh: 260, room: 'Kamar AC' },
              ].map((eq) => (
                <button
                  key={eq.label}
                  type="button"
                  onClick={() =>
                    updateFormInput((p) => ({
                      ...p,
                      Monthly_Kwh_Estimate: eq.kwh,
                      Room_Type: eq.room,
                    }))
                  }
                  className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-white border border-[#D8D7D2] hover:border-[#161615] text-[#5C5B57] cursor-pointer"
                >
                  {eq.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Keluhan Fasilitas DB (Aktif)
            </label>
            <input
              aria-label="Jumlah Keluhan Fasilitas Terbuka"
              type="number"
              min={0}
              max={10}
              step={1}
              value={formInput.Open_Complaints_Count ?? 0}
              onChange={(e) =>
                updateFormInput((p) => ({
                  ...p,
                  Open_Complaints_Count: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                }))
              }
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Denda Keterlambatan Kontrak (Rp/Bln)
            </label>
            <ThousandNumberInput
              ariaLabel="Denda Keterlambatan Kontrak (Rp)"
              min={0}
              value={formInput.Facility_Late_Fee_IDR ?? 0}
              onValueChange={(_, val) =>
                updateFormInput((p) => ({ ...p, Facility_Late_Fee_IDR: val }))
              }
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Suhu Semarang (°C · <span className="text-[#346538]">{autoSyncLive ? 'Auto Live' : 'Manual'}</span>)
            </label>
            <input
              aria-label="Suhu Semarang Celsius"
              type="number"
              step={0.1}
              value={formInput.Local_Temp_C ?? weather?.temperature_c ?? 29.4}
              onChange={(e) => {
                setAutoSyncLive(false);
                autoSyncLiveRef.current = false;
                updateFormInput((p) => ({ ...p, Local_Temp_C: Number(e.target.value) || 29.4 }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Kelembaban (% · <span className="text-[#346538]">{autoSyncLive ? 'Auto Live' : 'Manual'}</span>)
            </label>
            <input
              aria-label="Kelembaban Semarang Persen"
              type="number"
              step={1}
              value={formInput.Local_Humidity_Pct ?? weather?.humidity_pct ?? 76}
              onChange={(e) => {
                setAutoSyncLive(false);
                autoSyncLiveRef.current = false;
                updateFormInput((p) => ({ ...p, Local_Humidity_Pct: Number(e.target.value) || 76 }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Harga Beras Jateng (Rp/Kg · <span className="text-[#346538]">{autoSyncLive ? 'Auto Live' : 'Manual'}</span>)
            </label>
            <ThousandNumberInput
              ariaLabel="Harga Beras Medium Jateng (Rp per Kg)"
              min={0}
              value={formInput.Rice_Price_IDR ?? liveRiceInit}
              onValueChange={(_, val) => {
                setAutoSyncLive(false);
                autoSyncLiveRef.current = false;
                updateFormInput((p) => ({ ...p, Rice_Price_IDR: val }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Harga Telur Jateng (Rp/Kg · <span className="text-[#346538]">{autoSyncLive ? 'Auto Live' : 'Manual'}</span>)
            </label>
            <ThousandNumberInput
              ariaLabel="Harga Telur Ayam Ras Jateng (Rp per Kg)"
              min={0}
              value={formInput.Egg_Price_IDR ?? liveEggInit}
              onValueChange={(_, val) => {
                setAutoSyncLive(false);
                autoSyncLiveRef.current = false;
                updateFormInput((p) => ({ ...p, Egg_Price_IDR: val }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Inflasi CPI Indonesia (% · <span className="text-[#346538]">{autoSyncLive ? 'Auto Live' : 'Manual'}</span>)
            </label>
            <input
              aria-label="Inflasi CPI Indonesia Persen"
              type="number"
              step={0.05}
              value={formInput.Inflation_CPI_Pct ?? liveCpiInit}
              onChange={(e) => {
                setAutoSyncLive(false);
                autoSyncLiveRef.current = false;
                updateFormInput((p) => ({ ...p, Inflation_CPI_Pct: Number(e.target.value) || 2.35 }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              DXY Index <span className="text-[#346538]">({autoSyncLive ? 'Auto Live' : 'Manual'})</span>
            </label>
            <input
              aria-label="DXY Index"
              type="number"
              step={0.05}
              value={formInput.DXY_Index}
              onChange={(e) => {
                setAutoSyncLive(false);
                autoSyncLiveRef.current = false;
                updateFormInput((p) => ({ ...p, DXY_Index: Number(e.target.value) || 0 }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              Kurs USD/IDR (Rp) <span className="text-[#346538]">({autoSyncLive ? 'Auto Live' : 'Manual'})</span>
            </label>
            <ThousandNumberInput
              ariaLabel="Kurs USD/IDR (Rp)"
              min={0}
              value={formInput.USD_IDR_Rate}
              onValueChange={(_, rate) => {
                setAutoSyncLive(false);
                autoSyncLiveRef.current = false;
                updateFormInput((p) => ({ ...p, USD_IDR_Rate: rate }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              JPY Volatility (%) <span className="text-[#346538]">({autoSyncLive ? 'Auto Live' : 'Manual'})</span>
            </label>
            <input
              aria-label="JPY Volatility"
              type="number"
              step={0.05}
              value={formInput.JPY_Vol_Idx}
              onChange={(e) => {
                setAutoSyncLive(false);
                autoSyncLiveRef.current = false;
                updateFormInput((p) => ({ ...p, JPY_Vol_Idx: Number(e.target.value) || 0 }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
              IHSG Composite <span className="text-[#346538]">({autoSyncLive ? 'Auto Live' : 'Manual'})</span>
            </label>
            <input
              aria-label="IHSG Composite"
              type="number"
              step={1}
              value={formInput.IHSG_Composite}
              onChange={(e) => {
                setAutoSyncLive(false);
                autoSyncLiveRef.current = false;
                updateFormInput((p) => ({ ...p, IHSG_Composite: Number(e.target.value) || 0 }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setAutoSyncLive(true);
                autoSyncLiveRef.current = true;
                updateFormInput((p) => ({
                  ...p,
                  DXY_Index: macro.DXY_Index,
                  USD_IDR_Rate: macro.USD_IDR_Rate,
                  JPY_Vol_Idx: macro.JPY_Vol_Idx,
                  IHSG_Composite: macro.IHSG_Composite,
                  Basic_Living_Cost:
                    livingBenchmark?.monthly_kost_living_idr ?? p.Basic_Living_Cost,
                  Local_Temp_C: weather?.temperature_c ?? p.Local_Temp_C,
                  Local_Humidity_Pct: weather?.humidity_pct ?? p.Local_Humidity_Pct,
                  Rice_Price_IDR:
                    livingBenchmark?.commodities?.find((c) => c.id === 28)?.price_today_idr ??
                    p.Rice_Price_IDR,
                  Egg_Price_IDR:
                    livingBenchmark?.commodities?.find((c) => c.id === 36)?.price_today_idr ??
                    p.Egg_Price_IDR,
                  Inflation_CPI_Pct:
                    livingBenchmark?.worldbank_cpi_pct ?? p.Inflation_CPI_Pct,
                }));
              }}
              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] hover:border-[#161615] text-[11px] font-mono text-[#161615] cursor-pointer"
            >
              Sinkronkan Semua Telemetri Live
            </button>
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={predicting}
        className="w-full py-2.5 px-4 rounded-md bg-[#161615] hover:bg-[#2F3437] text-white font-medium text-xs transition-colors cursor-pointer disabled:opacity-50"
      >
        {predicting
          ? 'Menyimpan & Memverifikasi...'
          : pythonOnline
          ? 'Simpan & Catat Verifikasi Uji Privat (Python XGBoost-RF)'
          : 'Simpan & Catat Verifikasi Uji Privat'}
      </button>
    </form>
  );

  return (
    <div className="min-h-[100dvh] bg-[#FBFBFA] text-[#161615] font-sans antialiased selection:bg-[#161615] selection:text-white">
      {/* Top Editorial Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FBFBFA]/95 backdrop-blur-sm border-b border-[#E5E5E0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#5C5B57] hover:text-[#161615] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>riuph.me</span>
            </button>
            <span className="hidden sm:inline text-[#D4D3CE]">/</span>
            <span className="hidden sm:inline text-xs font-mono font-medium text-[#161615] truncate">
              datamining · KostKu Risk Intelligence
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowApiConfig((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-mono border cursor-pointer transition-colors ${
                pythonOnline
                  ? 'bg-[#EDF3EC] text-[#346538] border-[#BFE0C2]'
                  : 'bg-[#E1F3FE] text-[#1F6C9F] border-[#B7DEF9]'
              }`}
              title="Konfigurasi endpoint API Python"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  pythonOnline ? 'bg-[#346538]' : 'bg-[#1F6C9F]'
                }`}
              />
              <span className="hidden sm:inline">{engineLabel}</span>
              <span className="sm:hidden">{pythonOnline ? 'Python Live' : 'Edge'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAdvancedMode((prev) => {
                  const next = !prev;
                  if (!next && (activeTab === 'diagnostics' || activeTab === 'csv')) {
                    setActiveTab('overview');
                  }
                  return next;
                });
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-mono border cursor-pointer transition-colors ${
                advancedMode
                  ? 'bg-[#161615] text-white border-[#161615]'
                  : 'bg-white text-[#5C5B57] border-[#D8D7D2] hover:border-[#161615]'
              }`}
              title="Tampilkan tab teknis Diagnostik ML & Upload CSV"
            >
              <span>{advancedMode ? '✓ Mode Teknis' : 'Mode Teknis'}</span>
            </button>
          </div>
        </div>

        {/* Collapsible API Configuration Strip */}
        {showApiConfig && (
          <div className="border-t border-[#E5E5E0] bg-[#F7F6F3] px-4 sm:px-6 lg:px-8 py-3">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#5C5B57]">
                <Server className="w-3.5 h-3.5 text-[#161615]" />
                <span>
                  Endpoint Python Flask (<code className="font-mono text-[#161615]">api_server.py</code>):
                </span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="url"
                  value={pythonApiUrl}
                  onChange={(e) => setPythonApiUrl(e.target.value)}
                  className="flex-1 sm:w-80 px-2.5 py-1.5 rounded-md bg-white border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
                />
                <button
                  type="button"
                  onClick={() => void probePythonBackend(pythonApiUrl)}
                  className="px-3 py-1.5 rounded-md bg-[#161615] hover:bg-[#2F3437] text-white font-medium text-xs cursor-pointer"
                >
                  Hubungkan
                </button>
              </div>
            </div>

            {artifacts.normalization_stats && artifacts.normalization_stats.features.length > 0 && (
              <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[#161615]">
                      Normalisasi Fitur Pelatihan (StandardScaler Zero-Leakage)
                    </h2>
                    <p className="text-xs text-[#787774]">
                      {artifacts.normalization_stats.method} — {artifacts.normalization_stats.fit_scope}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-[#EDF3EC] text-[#346538] border border-[#BFE0C2]">
                    {artifacts.normalization_stats.feature_count} Fitur Ternormalisasi
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#E5E5E0] text-[11px] font-mono text-[#787774] uppercase">
                        <th className="py-2 pr-4">Fitur</th>
                        <th className="py-2 px-3 text-right">Mean <span className="normal-case">(μ)</span></th>
                        <th className="py-2 px-3 text-right">Std Dev <span className="normal-case">(σ)</span></th>
                        <th className="py-2 px-3 text-right">Median</th>
                        <th className="py-2 px-3 text-right">Min</th>
                        <th className="py-2 pl-3 text-right">Max</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAEAEA] font-mono tabular-nums">
                      {artifacts.normalization_stats.features.map((nf) => (
                        <tr key={nf.key}>
                          <td className="py-2.5 pr-4 font-sans text-[#161615]">{nf.label}</td>
                          <td className="py-2.5 px-3 text-right">{nf.mean.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</td>
                          <td className="py-2.5 px-3 text-right text-[#5C5B57]">{nf.std.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</td>
                          <td className="py-2.5 px-3 text-right text-[#5C5B57]">{nf.median.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</td>
                          <td className="py-2.5 px-3 text-right text-[#787774]">{nf.min.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</td>
                          <td className="py-2.5 pl-3 text-right text-[#787774]">{nf.max.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
        {/* Editorial Hero Header */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.06em] text-[#787774]">
            <span>Penambangan Data FTIK UDINUS</span>
            <span>·</span>
            <span>Oscar Herdian Wijaya (A11.2025.16309)</span>
            <span>·</span>
            <span>Dosen: Junta Zeniarja, M.Kom</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-8 space-y-3">
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-medium tracking-[-0.025em] leading-[1.12] text-[#161615]">
                Deteksi Dini Risiko Gagal Bayar Sewa Kost Berbasis Data Fasilitas &amp; Transmisi Makro.
              </h1>
              <p className="text-sm sm:text-base text-[#5C5B57] max-w-[65ch] leading-relaxed">
                Implementasi arsitektur <strong className="font-semibold text-[#161615]">Hierarchical Level Voting</strong> (XGBoost Environment &amp; Financial Experts → Soft-Voting → Random Forest Arbitrator) dengan kalibrasi presisi anti-leakage, terhubung langsung ke basis data operasional KostKu dan umpan makro-cuaca waktu nyata.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-2">
              <button
                type="button"
                onClick={() => void refreshLiveMacro(true)}
                disabled={macroLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white border border-[#E5E5E0] hover:border-[#C7C6C0] text-xs font-medium text-[#161615] cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${macroLoading ? 'animate-spin' : ''}`} />
                <span>Perbarui Data Live</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('simulator')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#161615] hover:bg-[#2F3437] text-white text-xs font-medium cursor-pointer"
              >
                <span>Input Nilai Sendiri</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Hairline Executive KPI Strip (Compact 4-card User View, 6-card in Technical Mode) */}
          <div
            className={`grid grid-cols-2 ${
              advancedMode ? 'sm:grid-cols-3 lg:grid-cols-6' : 'sm:grid-cols-4'
            } gap-5 py-5 border-y border-[#E5E5E0]`}
          >
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#787774]">
                Presisi Tier 3 Kritis
              </div>
              <div className="mt-1 text-xl font-semibold text-[#346538] font-mono tabular-nums whitespace-nowrap">
                {(primaryMetrics.precision * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-[#787774]">
                {primaryMetrics.fp} False Positive (τ ≥ {primaryMetrics.threshold})
              </div>
            </div>

            {advancedMode && (
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#787774]">
                  ROC-AUC Holdout
                </div>
                <div className="mt-1 text-xl font-semibold text-[#161615] font-mono tabular-nums whitespace-nowrap">
                  {primaryMetrics.roc_auc.toFixed(4)}
                </div>
                <div className="text-xs text-[#787774]">
                  N_test = {artifacts.dataset_stats.holdout_rows} (20% Stratified)
                </div>
              </div>
            )}

            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#787774]">
                Data Empiris Asli (UCI + DB)
              </div>
              <div className="mt-1 text-xl font-semibold text-[#161615] font-mono tabular-nums whitespace-nowrap">
                {(
                  (artifacts.empirical_provenance?.uci_benchmark.total_rows ?? 30000) +
                  (artifacts.empirical_provenance?.kostku_ledger_stats.combined_ledger_records ?? 2251)
                ).toLocaleString('id-ID')}
              </div>
              <div className="text-xs text-[#787774] truncate">
                {(artifacts.empirical_provenance?.uci_benchmark.total_rows ?? 30000).toLocaleString('id-ID')} UCI ·{' '}
                {(artifacts.empirical_provenance?.kostku_ledger_stats.combined_ledger_records ?? 2251).toLocaleString('id-ID')} Ledger DB
              </div>
            </div>

            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#787774]">
                KHL Pokok Hidup (Live)
              </div>
              <div className="mt-1 text-xl font-semibold text-[#161615] font-mono tabular-nums whitespace-nowrap">
                {formatIdr(livingBenchmark?.monthly_kost_living_idr ?? 1045000)}
              </div>
              <div className="text-xs text-[#787774] truncate">
                {livingBenchmark?.live ? 'Bapanas Jateng Live' : 'Bapanas Baseline'}
                {typeof livingBenchmark?.worldbank_cpi_pct === 'number'
                  ? ` · CPI ${livingBenchmark.worldbank_cpi_pct}%`
                  : ''}
              </div>
            </div>

            {advancedMode && (
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#787774]">
                  Kurs USD / IDR Live
                </div>
                <div className="mt-1 text-xl font-semibold text-[#161615] font-mono tabular-nums whitespace-nowrap">
                  Rp {Math.round(macro.USD_IDR_Rate).toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-[#787774]">
                  DXY {macro.DXY_Index.toFixed(2)} · IHSG {Math.round(macro.IHSG_Composite).toLocaleString('id-ID')}
                </div>
              </div>
            )}

            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#787774]">
                Cuaca Semarang Live
              </div>
              <div className="mt-1 text-xl font-semibold text-[#161615] font-mono tabular-nums whitespace-nowrap">
                {weather ? `${weather.temperature_c}°C` : '27.3°C'}
              </div>
              <div className="text-xs text-[#787774]">
                Terasa {weather ? `${weather.apparent_temp_c}°C` : '32°C'} ·{' '}
                <span className={weather?.ac_heat_stress ? 'text-[#956400] font-medium' : ''}>
                  {weather?.ac_heat_stress ? 'Beban AC Tinggi' : 'Normal'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Minimalist Single-Row Underline Tab Navigation */}
        <nav
          aria-label="Navigasi Dashboard"
          className="flex items-center gap-5 sm:gap-6 border-b border-[#E5E5E0] overflow-x-auto whitespace-nowrap"
        >
          {[
            {
              id: 'overview' as const,
              label: `Data & Input Real (${(
                artifacts.empirical_provenance?.kostku_ledger_stats.production.total_records ??
                realTierCounts.total
              ).toLocaleString('id-ID')})`,
              icon: Database,
            },
            { id: 'simulator' as const, label: 'User Input & Simulasi (Diblur)', icon: Sliders },
            { id: 'dummy' as const, label: `Data Dummy (${dummyTierCounts.total})`, icon: Layers },
            ...(advancedMode
              ? [
                  { id: 'diagnostics' as const, label: 'Diagnostik', icon: BarChart3 },
                  { id: 'csv' as const, label: 'CSV & Train', icon: FileSpreadsheet },
                ]
              : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 pb-3 text-sm font-medium border-b-2 -mb-px shrink-0 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'border-[#161615] text-[#161615]'
                    : 'border-transparent text-[#787774] hover:text-[#161615]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* ================= TAB 1: DEDICATED REAL INPUTS & LIVE DATA KOSTKU ================= */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Dedicated Real Inputs Architecture & Always-Visible Live External Telemetry */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 7 Cols: Complete Map of Real & Auto-Synced Model Inputs */}
              <div
                data-fox-surface="true"
                className="lg:col-span-7 bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#787774]">
                      Arsitektur Input Nyata · 39 Fitur ML + 10 Turunan Otomatis
                    </div>
                    <h2 className="text-base font-semibold text-[#161615]">
                      Daftar Seluruh 39 Input Data Real Model Machine Learning
                    </h2>
                    <p className="text-xs text-[#787774] mt-0.5">
                      Halaman ini khusus menampilkan input nyata dari API eksternal otomatis (Yahoo Finance, Open-Meteo, Bapanas, World Bank) dan basis data operasional KostKu (<code className="font-mono text-[#161615]">db.json</code>). Untuk uji coba manual ke-39 input, buka tab <strong className="text-[#161615]">User Input &amp; Simulasi (Diblur)</strong>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('simulator')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#161615] hover:bg-[#2F3437] text-white text-xs font-medium cursor-pointer shrink-0"
                  >
                    <span>User Input &amp; Simulasi</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-md bg-[#EEF5EE] border border-[#CFE3D0] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#161615]">1. Otomatis Live Eksternal (10 Input)</span>
                      <span className="px-1.5 py-0.5 rounded bg-white text-[#346538] font-mono text-[9px] border border-[#CFE3D0]">
                        Auto-Sync
                      </span>
                    </div>
                    <ul className="space-y-1 text-[11px] text-[#5C5B57] font-mono">
                      <li>• Makro (4): <strong className="text-[#161615]">DXY {macro.DXY_Index.toFixed(2)} · IDR {Math.round(macro.USD_IDR_Rate).toLocaleString('id-ID')} · JPY {macro.JPY_Vol_Idx.toFixed(2)}% · IHSG {Math.round(macro.IHSG_Composite).toLocaleString('id-ID')}</strong></li>
                      <li>• Pangan Bapanas (4): <strong className="text-[#161615]">KHL {formatIdr(livingBenchmark?.monthly_kost_living_idr ?? 1045000)} · Beras {formatIdr(liveRiceInit)} · Telur {formatIdr(liveEggInit)} · CPI {liveCpiInit}%</strong></li>
                      <li>• Cuaca Open-Meteo (2): <strong className="text-[#161615]">{weather ? `${weather.temperature_c}°C · RH ${weather.humidity_pct}%` : '29.4°C · RH 76%'}</strong></li>
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-md bg-[#EEF5EE] border border-[#CFE3D0] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#161615]">2. Otomatis Database db.json &amp; IoT (9 Input)</span>
                      <span className="px-1.5 py-0.5 rounded bg-white text-[#346538] font-mono text-[9px] border border-[#CFE3D0]">
                        Auto-DB
                      </span>
                    </div>
                    {(() => {
                      const realSample = realTenants[0]?.features;
                      return (
                        <ul className="space-y-1 text-[11px] text-[#5C5B57] font-mono">
                          <li>• Air &amp; pH (3): <strong className="text-[#161615]">{realSample ? `${realSample.Water_Source} · pH ${realSample.Water_pH} (${realSample.Water_Turbidity})` : 'Sumur Bor · pH 5.95'}</strong></li>
                          <li>• Kamar &amp; IoT kWh (3): <strong className="text-[#161615]">{realSample ? `${realSample.Room_Type} · ${realSample.Electricity_Model} · ${realSample.Monthly_Kwh_Estimate ?? 210} kWh` : 'Kamar AC · 210 kWh'}</strong></li>
                          <li>• Tunggakan &amp; Denda (3): <strong className="text-[#161615]">{realSample ? `${realSample.Late_History_Count}x telat · ${realSample.Open_Complaints_Count ?? 0} keluhan · ${formatIdr(realSample.Facility_Late_Fee_IDR ?? 0)}` : '1x telat · Rp 35.000'}</strong></li>
                        </ul>
                      );
                    })()}
                  </div>

                  <div className="p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#161615]">3. Keuangan, Cicilan &amp; Profil Penghuni (11 Input)</span>
                      <span className="px-1.5 py-0.5 rounded bg-white text-[#161615] font-mono text-[9px] border border-[#E5E5E0]">
                        Arus Kas Full
                      </span>
                    </div>
                    <ul className="space-y-1 text-[11px] text-[#5C5B57]">
                      <li>• Arus Kas (7): <strong className="text-[#161615]">Sewa, Gaji Utama, Sampingan, Dana Darurat, Cicilan/PayLater, Internet, Rasio Sewa</strong></li>
                      <li>• Profil Penghuni (4): <strong className="text-[#161615]">Pekerjaan, Lama Huni, Siklus Gajian, Kendaraan Harian</strong></li>
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#161615]">4. Klinis BPJS &amp; Tanggungan Keluarga (9 Input)</span>
                      <span className="px-1.5 py-0.5 rounded bg-white text-[#5C5B57] font-mono text-[9px] border border-[#E5E5E0]">
                        JKN + Kuota
                      </span>
                    </div>
                    <ul className="space-y-1 text-[11px] text-[#5C5B57]">
                      <li>• Medis &amp; JKN (5): <strong className="text-[#161615]">Keluhan, Visit, Pricelist 7 Tier, Status BPJS (Rp 0 Klaim), Biaya Non-Klaim</strong></li>
                      <li>• Tanggungan (4): <strong className="text-[#161615]">Jumlah Tanggungan + 3 Relasi Keluarga (Smart Kuota)</strong></li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Right 5 Cols: Real-Time Telemetry Ledger (Always Visible on Landing Page) */}
              <div className="lg:col-span-5 bg-white border border-[#E5E5E0] rounded-lg p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-[#161615]">
                        Telemetri Input Otomatis Real-Time
                      </h2>
                      <p className="text-xs text-[#787774]">
                        {macro.source} &amp; {weather?.source || 'Open-Meteo Semarang'}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border whitespace-nowrap shrink-0 ${
                        macro.live
                          ? 'bg-[#EDF3EC] text-[#346538] border-[#BFE0C2]'
                          : 'bg-[#FBF3DB] text-[#956400] border-[#EDD99E]'
                      }`}
                    >
                      {macro.live ? 'LIVE FEED' : 'CACHED'}
                    </span>
                  </div>

                  <div className="divide-y divide-[#EAEAEA] text-xs">
                    {[
                      {
                        label: 'Indeks Dolar AS (DXY)',
                        sub: 'DX-Y.NYB · Tekanan Arus Modal',
                        val: macro.DXY_Index.toFixed(2),
                        delta: macro.details?.dxy?.change_pct,
                      },
                      {
                        label: 'Nilai Tukar USD / IDR',
                        sub: 'USDIDR=X · Transmisi Inflasi Impor',
                        val: `Rp ${Math.round(macro.USD_IDR_Rate).toLocaleString('id-ID')}`,
                        delta: macro.details?.usdidr?.change_pct,
                      },
                      {
                        label: 'Volatilitas JPY (20 Hari)',
                        sub: `JPY=X (${macro.JPY_Rate ?? '-'}) · Carry Trade`,
                        val: `${macro.JPY_Vol_Idx.toFixed(2)}%`,
                        delta: macro.details?.jpy?.change_pct,
                      },
                      {
                        label: 'IHSG Composite (^JKSE)',
                        sub: 'Pasar Saham & Likuiditas Domestik',
                        val: macro.IHSG_Composite.toLocaleString('id-ID', {
                          maximumFractionDigits: 2,
                        }),
                        delta: macro.details?.ihsg?.change_pct,
                      },
                      {
                        label: 'Pokok Hidup KHL (Bapanas Jateng)',
                        sub:
                          livingBenchmark?.commodities && livingBenchmark.commodities.length > 0
                            ? livingBenchmark.commodities
                                .slice(0, 3)
                                .map((c) => `${c.name} ${formatIdr(c.price_today_idr)}`)
                                .join(' · ')
                            : livingBenchmark?.source || 'Badan Pangan Nasional RI Live',
                        val: `${formatIdr(livingBenchmark?.monthly_kost_living_idr ?? 1045000)}/bln`,
                        delta: livingBenchmark?.worldbank_cpi_pct ?? undefined,
                      },
                      {
                        label: 'Suhu & Kelembapan Semarang',
                        sub: weather?.location || 'Kostku Residence Udinus',
                        val: `${weather?.temperature_c ?? 27.3}°C · RH ${weather?.humidity_pct ?? 85}%`,
                        delta: undefined,
                      },
                    ].map((row) => (
                      <div key={row.label} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-medium text-[#161615]">{row.label}</div>
                          <div className="text-[11px] font-mono text-[#787774] truncate">
                            {row.sub}
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <div className="font-semibold text-[#161615]">{row.val}</div>
                          {typeof row.delta === 'number' && (
                            <div
                              className={`text-[11px] ${
                                row.delta >= 0 ? 'text-[#346538]' : 'text-[#9F2F2D]'
                              }`}
                            >
                              {row.delta >= 0 ? `+${row.delta}%` : `${row.delta}%`}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E5E5E0] flex items-center justify-between text-xs">
                  <span className="font-mono text-[#5C5B57]">
                    Macro Stress Index:{' '}
                    <strong className="text-[#161615]">
                      {macroStressIdx >= 0 ? `+${macroStressIdx}` : macroStressIdx}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#787774]">
                    <Thermometer className="w-3.5 h-3.5" />
                    <span>{weather?.ac_heat_stress ? 'Beban AC Tinggi' : 'Suhu Normal'}</span>
                  </span>
                </div>
              </div>
            </section>

            {advancedMode && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Technical Model Comparison + Ablation Visual */}
              <div className="lg:col-span-12 bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[#161615]">
                      Perbandingan Performa 5 Arsitektur (Holdout Test)
                    </h2>
                    <p className="text-xs text-[#787774] mt-0.5">
                      Perbandingan Presisi Kelas Kritis vs ROC-AUC — menegaskan eliminasi salah tuduh (FP = 0).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('diagnostics')}
                    className="text-xs font-mono text-[#5C5B57] hover:text-[#161615] underline cursor-pointer"
                  >
                    Lihat Matriks Lengkap →
                  </button>
                </div>

                <div className="space-y-3.5">
                  {artifacts.benchmarks.map((b) => (
                    <div key={b.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className={b.is_primary ? 'font-semibold text-[#161615]' : 'text-[#5C5B57]'}>
                          {b.name}
                        </span>
                        <div className="flex items-center gap-3 font-mono tabular-nums text-[11px]">
                          <span className={b.fp === 0 ? 'text-[#346538] font-semibold' : 'text-[#9F2F2D]'}>
                            FP: {b.fp}
                          </span>
                          <span className="text-[#161615] font-medium">
                            Prec {(b.precision * 100).toFixed(1)}%
                          </span>
                          <span className="text-[#787774]">AUC {b.roc_auc.toFixed(3)}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="h-2 rounded-sm bg-[#F2F1EC] overflow-hidden" title="Precision">
                          <div
                            className={`h-full ${b.is_primary ? 'bg-[#346538]' : 'bg-[#8E8D88]'}`}
                            style={{ width: `${Math.min(100, b.precision * 100)}%` }}
                          />
                        </div>
                        <div className="h-2 rounded-sm bg-[#F2F1EC] overflow-hidden" title="ROC-AUC">
                          <div
                            className={`h-full ${b.is_primary ? 'bg-[#161615]' : 'bg-[#C4C3BD]'}`}
                            style={{ width: `${Math.min(100, b.roc_auc * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center gap-4 pt-1 text-[11px] font-mono text-[#787774]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-[#346538] inline-block rounded-sm" />
                      Bar Kiri: Precision (%)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-[#161615] inline-block rounded-sm" />
                      Bar Kanan: ROC-AUC
                    </span>
                  </div>
                </div>

                {/* Inline Ablation Strip */}
                <div className="pt-4 border-t border-[#E5E5E0]">
                  <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#787774] mb-3">
                    Ablation Study · Kontribusi Fitur Bertahap
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {artifacts.ablation.map((a) => (
                      <div key={a.stage} className="p-3 rounded-md bg-[#F7F6F3] border border-[#E5E5E0]">
                        <div className="text-xs font-medium text-[#161615] leading-snug">{a.stage}</div>
                        <div className="mt-1 font-mono text-sm font-semibold text-[#161615] tabular-nums">
                          AUC {a.roc_auc.toFixed(4)}
                        </div>
                        <div className="text-[11px] font-mono text-[#787774]">
                          PR-AUC {a.pr_auc.toFixed(4)} · {a.feature_count} fitur
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
            )}

            {/* Aggregate Public Real Cohort Summary (zero individual row/arrears exposure) OR Detailed Admin Audit Table in Mode Teknis */}
            {!advancedMode ? (
              <div className="space-y-6">
                {/* Multi-Table Operational Ledger DB & 5Y Empirical Time Series */}
                <section
                  data-fox-surface="true"
                  className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#346538]">
                        Sumber Data Empiris Asli · Multi-Tabel KostKu DB &amp; Histori 5 Tahun (Privasi Publik)
                      </div>
                      <h2 className="text-base font-semibold text-[#161615]">
                        Audit Agregat{' '}
                        {(
                          artifacts.empirical_provenance?.kostku_ledger_stats.combined_ledger_records ??
                          2251
                        ).toLocaleString('id-ID')}{' '}
                        Transaksi &amp; Order DB +{' '}
                        {(
                          artifacts.empirical_provenance?.historical_series_stats.combined_daily_points ??
                          3128
                        ).toLocaleString('id-ID')}{' '}
                        Hari Seri Waktu Nyata
                      </h2>
                      <p className="text-xs text-[#787774] mt-0.5">
                        {artifacts.empirical_provenance?.honest_disclosure ??
                          'Seluruh data identitas per penghuni & daftar tunggakan disembunyikan penuh di tampilan publik dan hanya dapat diakses admin di Mode Teknis.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAdvancedMode(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#D8D7D2] hover:border-[#161615] text-xs font-mono text-[#161615] cursor-pointer shrink-0"
                    >
                      <span>Buka Audit Detail (Mode Teknis)</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {(() => {
                    const ep = artifacts.empirical_provenance;
                    const prod = ep?.kostku_ledger_stats.production;
                    const mitra = ep?.kostku_ledger_stats.mitra_network;
                    const hist = ep?.historical_series_stats;
                    const avgProb =
                      realTenants.length > 0
                        ? realTenants.reduce((acc, t) => acc + t.prob_default_pct, 0) / realTenants.length
                        : 0;
                    const avgRent =
                      realTenants.length > 0
                        ? Math.round(
                            realTenants.reduce((acc, t) => acc + t.features.Monthly_Rent, 0) /
                              realTenants.length
                          )
                        : 0;
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                        <div className="p-3.5 rounded-md bg-[#EEF5EE] border border-[#CFE3D0] space-y-1">
                          <div className="text-[10px] font-mono uppercase text-[#346538]">
                            Ledger Produksi db.json
                          </div>
                          <div className="text-lg font-mono font-semibold text-[#161615] tabular-nums">
                            {(prod?.total_records ?? 1013).toLocaleString('id-ID')} Record
                          </div>
                          <div className="text-[11px] text-[#5C5B57] font-mono">
                            {prod?.transactions ?? 649} TX ({prod?.unique_rooms ?? 101} kamar) · {prod?.pos_orders ?? 349} POS ({prod?.pos_paid ?? 323} Lunas) · {formatIdr(prod?.volume_idr ?? 31022255)}
                          </div>
                        </div>

                        <div className="p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-1">
                          <div className="text-[10px] font-mono uppercase text-[#787774]">
                            Jaringan Mitra demo_db.json
                          </div>
                          <div className="text-lg font-mono font-semibold text-[#161615] tabular-nums">
                            {(mitra?.total_records ?? 1238).toLocaleString('id-ID')} Record
                          </div>
                          <div className="text-[11px] text-[#5C5B57] font-mono">
                            {mitra?.transactions ?? 1228} TX · {mitra?.kosts ?? 17} Properti · {mitra?.iot_meters ?? 3} IoT · {formatIdr(mitra?.volume_idr ?? 54299050)}
                          </div>
                        </div>

                        <div className="p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-1">
                          <div className="text-[10px] font-mono uppercase text-[#787774]">
                            Histori Makro &amp; Cuaca 5 Thn
                          </div>
                          <div className="text-lg font-mono font-semibold text-[#161615] tabular-nums">
                            {(hist?.combined_daily_points ?? 3128).toLocaleString('id-ID')} Hari
                          </div>
                          <div className="text-[11px] text-[#5C5B57] font-mono">
                            {hist?.yahoo_trading_days ?? 1301} hari Yahoo Finance + {hist?.weather_archive_days ?? 1827} hari Open-Meteo Semarang
                          </div>
                        </div>

                        <div className="p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-1">
                          <div className="text-[10px] font-mono uppercase text-[#787774]">
                            Ringkasan Agregat Kohort Real ({realTierCounts.total} Unit Terverifikasi)
                          </div>
                          <div className="text-lg font-mono font-semibold text-[#161615] tabular-nums">
                            Risiko {avgProb.toFixed(2)}%
                          </div>
                          <div className="text-[11px] text-[#5C5B57] font-mono">
                            T3/T2/T1: {realTierCounts.danger}/{realTierCounts.warning}/{realTierCounts.success} · Sewa {formatIdr(avgRent)}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </section>

                {/* Pure Real-Data Benchmark on 30,000 UCI Credit Borrowers (Zero Synthetic Rows) */}
                {artifacts.empirical_provenance?.uci_benchmark && (
                  <section
                    data-fox-surface="true"
                    className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#787774]">
                          Benchmark Empiris Eksternal · Zero Baris Sintetis
                        </div>
                        <h2 className="text-base font-semibold text-[#161615]">
                          Validasi Murni pada{' '}
                          {artifacts.empirical_provenance.uci_benchmark.total_rows.toLocaleString('id-ID')}{' '}
                          Debitur Manusia Asli (UCI Default Credit)
                        </h2>
                        <p className="text-xs text-[#787774] mt-0.5">
                          Diuji langsung pada{' '}
                          {artifacts.empirical_provenance.uci_benchmark.holdout_rows.toLocaleString('id-ID')}{' '}
                          debitur uji yang belum pernah dilihat model ({artifacts.empirical_provenance.uci_benchmark.default_rate_pct}% tingkat gagal bayar historis). Menegaskan keunggulan presisi kalibrasi Hierarchical XGBoost → RF vs model standar agar tidak salah tuduh penagihan.
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#EEF5EE] text-[#346538] border border-[#CFE3D0] shrink-0">
                        UCI OpenML #42477 · 100% Real
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#E5E5E0] text-[10px] font-mono uppercase text-[#787774]">
                            <th className="py-2 pr-3">Model (Evaluasi Data Manusia Asli)</th>
                            <th className="py-2 px-3 text-right">Threshold</th>
                            <th className="py-2 px-3 text-right">Precision</th>
                            <th className="py-2 px-3 text-right">Salah Tuduh (FP)</th>
                            <th className="py-2 px-3 text-right">ROC-AUC</th>
                            <th className="py-2 pl-3 text-right">PR-AUC</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EAEAEA] font-mono">
                          {artifacts.empirical_provenance.uci_benchmark.baseline_benchmarks.map((row, idx) => (
                            <tr key={row.name} className={idx === 0 ? 'bg-[#EEF5EE]/60 font-semibold' : ''}>
                              <td className="py-2.5 pr-3 font-sans text-[#161615]">{row.name}</td>
                              <td className="py-2.5 px-3 text-right tabular-nums">τ ≥ {row.threshold}</td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#346538]">
                                {(row.precision * 100).toFixed(2)}%
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums">
                                <span className={row.fp <= 5 ? 'text-[#346538] font-bold' : 'text-[#9F2F2D]'}>
                                  {row.fp.toLocaleString('id-ID')}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums">{row.roc_auc.toFixed(4)}</td>
                              <td className="py-2.5 pl-3 text-right tabular-nums">{row.pr_auc.toFixed(4)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
              </div>
            ) : (
              renderOperationalCohortSection({
                title: `Data Real Penghuni & Kamar KostKu (${realTierCounts.total} Record Terverifikasi · Mode Teknis)`,
                subtitle: (
                  <>
                    Hanya menampilkan penghuni produksi terverifikasi dari{' '}
                    <code className="font-mono text-[#161615]">db.json</code> (invoice, keluhan fasilitas, dan pembacaan meter IoT). Data dummy &amp; seed dipisahkan ke tab{' '}
                    <button
                      type="button"
                      onClick={() => setActiveTab('dummy')}
                      className="underline text-[#161615] hover:text-[#346538] cursor-pointer font-medium"
                    >
                      Data Dummy ({dummyTierCounts.total})
                    </button>
                    .
                  </>
                ),
                badgeLabel: 'Verified Production Real',
                badgeTone: 'success',
                list: filteredRealTenants,
                counts: realTierCounts,
                emptyMessage: 'Tidak ada data penghuni real yang sesuai filter pencarian.',
              })
            )}
          </div>
        )}

        {/* ================= TAB 1B: DEDICATED DUMMY & SYNTHETIC COHORT PAGE ================= */}
        {activeTab === 'dummy' && (
          <div className="space-y-6">
            {advancedMode && (
            <section className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#161615]">
                    Ringkasan Cohort Dummy &amp; Data Latih Sintetik ({artifacts.dataset_stats.total_rows.toLocaleString('id-ID')} Baris)
                  </h2>
                  <p className="text-xs text-[#787774] mt-0.5">
                    Halaman khusus data dummy (<code className="font-mono text-[#161615]">demo_db.json</code>, akun seed testing, serta cohort sintetik kausal{' '}
                    <code className="font-mono text-[#161615]">dataset_kostku_1000000.csv</code>), terpisah sepenuhnya dari data operasional real.
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-[#FBF3DB] text-[#956400] border border-[#EDD99E]">
                  Dummy &amp; Simulasi Cohort
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                <div className="p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0]">
                  <div className="text-[10px] uppercase text-[#787774]">Total Observasi Sintetik</div>
                  <div className="text-lg font-semibold text-[#161615] tabular-nums mt-1">
                    {artifacts.dataset_stats.total_rows.toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0]">
                  <div className="text-[10px] uppercase text-[#787774]">Split Latih / Holdout</div>
                  <div className="text-sm font-semibold text-[#161615] tabular-nums mt-1">
                    {artifacts.dataset_stats.train_rows.toLocaleString('id-ID')} / {artifacts.dataset_stats.holdout_rows.toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="p-3.5 rounded-md bg-[#EDF3EC] border border-[#BFE0C2]">
                  <div className="text-[10px] uppercase text-[#346538]">Cohort Aman / Default</div>
                  <div className="text-sm font-semibold text-[#161615] tabular-nums mt-1">
                    {artifacts.dataset_stats.safe_count.toLocaleString('id-ID')} / {artifacts.dataset_stats.default_count.toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="p-3.5 rounded-md bg-[#FBF3DB] border border-[#EDD99E]">
                  <div className="text-[10px] uppercase text-[#956400]">Akun Dummy &amp; Seed DB</div>
                  <div className="text-lg font-semibold text-[#161615] tabular-nums mt-1">
                    {dummyTierCounts.total}
                  </div>
                </div>
              </div>
            </section>
            )}

            {renderOperationalCohortSection({
              title: `Daftar Penghuni Dummy & Akun Seed Testing (${dummyTierCounts.total} Record)`,
              subtitle: (
                <>
                  Diekstrak dari <code className="font-mono text-[#161615]">demo_db.json</code> &amp; akun uji/referral <code className="font-mono text-[#161615]">db.json</code> (<code className="font-mono text-[#161615]">is_real_verified = false</code>) untuk pengujian tanpa mencemari daftar real.
                </>
              ),
              badgeLabel: 'Dummy / Demo Data Only',
              badgeTone: 'warning',
              list: filteredDummyTenants,
              counts: dummyTierCounts,
              emptyMessage: 'Tidak ada data dummy yang sesuai filter pencarian.',
            })}
          </div>
        )}

        {/* ================= TAB 2: UNIFIED SIMULASI & PENGUJI PRIVAT (NAMA DIBLUR + FIREBASE DISCLAIMER) ================= */}
        {activeTab === 'simulator' && (
          <div className="space-y-6">
            <section
              data-fox-surface="true"
              className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.05em] text-[#346538]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Simulasi Risiko &amp; Pengujian Terproteksi · {selectedTenantLabel}</span>
                  </div>
                  <h2 className="font-serif text-2xl font-medium text-[#161615]">
                    Simulasi Risiko Gagal Bayar &amp; Uji Penguji (Identitas Diblur)
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#F7F6F3] text-[#161615] border border-[#E5E5E0]">
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>{pythonOnline ? 'Python XGBoost-RF Live' : 'Edge Surrogate Live'}</span>
                </span>
              </div>

              {/* Disclaimer Privasi & Penyimpanan Firebase (Non-Publik) */}
              <div
                role="note"
                aria-label="Disclaimer privasi penyimpanan data penguji di Firebase"
                className="p-4 rounded-md bg-[#FBF3DB] border border-[#EDD99E] text-xs text-[#161615] space-y-1"
              >
                <div className="font-mono font-semibold text-[#956400] uppercase text-[11px]">
                  Disclaimer Privasi &amp; Penyimpanan Internal Firebase (Non-Publik)
                </div>
                <p className="leading-relaxed text-[#5C5B57]">
                  Seluruh data uji dan identitas penguji disimpan secara privat di basis data{' '}
                  <strong className="text-[#161615]">Firebase KostKu (kostku-10966 · /kostku_db/ml_verification_logs)</strong> dan{' '}
                  <strong className="text-[#161615]">tidak ditampilkan secara publik</strong>. Nama penguji otomatis{' '}
                  <strong className="text-[#161615]">disensor (████) &amp; diblur</strong>, dan data hanya digunakan untuk{' '}
                  <strong className="text-[#161615]">keperluan verifikasi serta evaluasi akurasi Machine Learning</strong>.
                </p>
              </div>

              <div className="p-4 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1 space-y-1">
                  <label htmlFor="tester-name-input" className="block text-xs font-medium text-[#161615]">
                    Nama / Inisial Penguji (Otomatis Disensor &amp; Diblur · Tidak Dipublikasikan)
                  </label>
                  <input
                    id="tester-name-input"
                    aria-label="Nama atau Inisial Penguji (Otomatis Disensor)"
                    type="password"
                    autoComplete="off"
                    value={testerNameInput}
                    onChange={(e) => setTesterNameInput(e.target.value)}
                    placeholder="Ketik nama Anda (otomatis disensor ••• & diblur)"
                    className="w-full px-3 py-2 rounded-md bg-white border border-[#D8D7D2] text-xs text-[#161615] focus:border-[#161615] outline-none"
                  />
                </div>
                <div className="sm:w-64 p-3 rounded-md bg-white border border-[#E5E5E0] space-y-1">
                  <div className="text-[10px] font-mono uppercase text-[#787774]">Status Tampilan Identitas:</div>
                  <div className="flex items-center gap-2">
                    <span
                      aria-label="Nama penguji tersamar dan diblur"
                      className="text-xs font-mono font-semibold text-[#161615] blur-[7px] select-none pointer-events-none px-1.5 py-0.5 rounded bg-[#EAEAEA]"
                    >
                      {maskAndBlurName(testerNameInput || 'Penguji Anonim')}
                    </span>
                    <span className="text-[10px] font-mono text-[#346538]">Privat (Non-Publik)</span>
                  </div>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">{simulatorFormPanel}</div>
              <div className="lg:col-span-5 lg:sticky lg:top-20">{simulatorOutputPanel}</div>
            </div>

            {lastSyncNotice && (
              <div className="px-4 py-2.5 rounded-lg bg-[#EEF5EE] border border-[#CFE3D0] text-xs text-[#346538] font-mono flex items-center justify-between gap-2">
                <span>{lastSyncNotice}</span>
                <button
                  type="button"
                  onClick={() => setLastSyncNotice(null)}
                  className="text-[11px] underline cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            )}

            <section
              data-fox-surface="true"
              className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#787774]">
                    Simulasi Head-to-Head · Harga Obat Full {formatIdr(mandiriVsBpjsComparison.rawCost)}
                  </div>
                  <h3 className="text-base font-semibold text-[#161615]">
                    Perbandingan Risiko Mandiri vs Ditanggung BPJS (Rp 0 Klaim · Perpres 82/2018 &amp; 59/2024)
                  </h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Rawat Inap Rp 6,5jt', cost: 6500000, visits: 4 },
                    { label: 'Spesialis Rp 25jt', cost: 25000000, visits: 5 },
                    { label: 'ICU Rp 150jt', cost: 150000000, visits: 6 },
                  ].map((preset) => {
                    const active = formInput.Medical_Shock_Cost === preset.cost;
                    return (
                      <button
                        key={preset.cost}
                        type="button"
                        onClick={() =>
                          updateFormInput((p) => ({
                            ...p,
                            Medical_Shock_Cost: preset.cost,
                            Medical_Visit_Count: preset.visits,
                            Health_Issue_Last3M: 1,
                          }))
                        }
                        className={`px-2.5 py-1 rounded text-[11px] font-mono border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#161615] text-white border-[#161615]'
                            : 'bg-[#F7F6F3] text-[#5C5B57] border-[#E5E5E0] hover:border-[#161615]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    title: 'Mandiri / Non-BPJS (Bayar Full 100%)',
                    res: mandiriVsBpjsComparison.mandiri,
                    badgeNote: 'Tanggung Sendiri 100%',
                  },
                  {
                    title: 'Ditanggung BPJS (Klaim Rp 0 + Non-Klaim Terpisah)',
                    res: mandiriVsBpjsComparison.bpjs,
                    badgeNote: `Ditanggung ${formatIdr(mandiriVsBpjsComparison.bpjs.audit_metrics.bpjs_savings_idr ?? 0)}`,
                  },
                ].map((side) => (
                  <div
                    key={side.title}
                    className="p-4 rounded-lg bg-[#FBFBFA] border border-[#E5E5E0] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#161615]">{side.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${PASTEL_BADGE[side.res.tier_badge]}`}
                      >
                        {side.res.tier_title.split('(')[0].trim()}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-2xl font-semibold text-[#161615] tabular-nums">
                        {side.res.prob_default_pct.toFixed(2)}%
                      </span>
                      <span className="text-[11px] font-mono text-[#5C5B57]">{side.badgeNote}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EAEAEA] text-[11px] font-mono text-[#5C5B57]">
                      <div>
                        Beban Obat OOP:{' '}
                        <strong className="text-[#161615]">
                          {formatIdr(side.res.audit_metrics.effective_medical_oop_idr ?? 0)}
                        </strong>
                      </div>
                      <div>
                        Kas Bebas Riil:{' '}
                        <strong
                          className={
                            side.res.audit_metrics.discretionary_cash_idr < 0
                              ? 'text-[#9F2F2D]'
                              : 'text-[#346538]'
                          }
                        >
                          {formatIdr(side.res.audit_metrics.discretionary_cash_idr)}
                        </strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="px-3 py-2 rounded bg-[#F7F6F3] border border-[#E5E5E0] text-[11px] font-mono text-[#5C5B57] flex flex-wrap items-center justify-between gap-2">
                <span>
                  Efek Proteksi BPJS pada nominal {formatIdr(mandiriVsBpjsComparison.rawCost)}:
                </span>
                <strong className="text-[#346538]">
                  Reduksi Risiko {mandiriVsBpjsComparison.deltaRiskPct >= 0 ? '-' : '+'}
                  {Math.abs(mandiriVsBpjsComparison.deltaRiskPct).toFixed(2)}% poin · Hemat OOP{' '}
                  {formatIdr(mandiriVsBpjsComparison.bpjs.audit_metrics.bpjs_savings_idr ?? 0)}
                </strong>
              </div>
            </section>

            {artifacts.medication_pricelist && artifacts.medication_pricelist.length > 0 && (
              <section
                data-fox-surface="true"
                className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#787774]">
                      Pricelist Obat di Data Training · {artifacts.dataset_stats.total_rows.toLocaleString('id-ID')} Baris
                    </div>
                    <h3 className="text-base font-semibold text-[#161615]">
                      Referensi Pricelist Obat &amp; Penanganan Medis Full (Klik Baris untuk Uji AI)
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#F7F6F3] text-[#5C5B57] border border-[#E5E5E0]">
                    7 Tier Aktif · Rp 8.000 – Rp 150.000.000
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E5E0] text-[10px] font-mono uppercase text-[#787774]">
                        <th className="py-2 pr-3">Kategori &amp; Contoh Obat</th>
                        <th className="py-2 px-3 text-right">Rentang Harga Full</th>
                        <th className="py-2 px-3 text-right">Patokan Isi Cepat</th>
                        <th className="py-2 px-3 text-right">Sampel Training</th>
                        <th className="py-2 pl-3 text-right">Status BPJS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAEAEA]">
                      {artifacts.medication_pricelist.map((item) => {
                        const isSelected = formInput.Medical_Shock_Cost === item.default_price_idr;
                        return (
                          <tr
                            key={item.id}
                            onClick={() =>
                              updateFormInput((p) => ({
                                ...p,
                                Medical_Shock_Cost: item.default_price_idr,
                                Medical_Visit_Count: item.typical_visits,
                                Health_Issue_Last3M: 1,
                                BPJS_Status: item.bpjs_eligible ? p.BPJS_Status : 'Mandiri / Non-BPJS',
                              }))
                            }
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#F7F6F3]' : 'hover:bg-[#FBFBFA]'
                            }`}
                          >
                            <td className="py-2.5 pr-3">
                              <div className="font-medium text-[#161615]">{item.name}</div>
                              <div className="text-[11px] text-[#787774]">
                                {item.category} · ~{item.typical_visits}x berobat
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-[#5C5B57] tabular-nums whitespace-nowrap">
                              {formatIdr(item.min_price_idr)} – {formatIdr(item.max_price_idr)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#161615] tabular-nums whitespace-nowrap">
                              {formatIdr(item.default_price_idr)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-[#5C5B57] tabular-nums whitespace-nowrap">
                              {item.train_count.toLocaleString('id-ID')} ({item.train_share_sick_pct}%)
                            </td>
                            <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                                  item.bpjs_eligible
                                    ? 'bg-[#EEF5EE] text-[#346538] border-[#CFE3D0]'
                                    : 'bg-[#F7F6F3] text-[#787774] border-[#E5E5E0]'
                                }`}
                              >
                                {item.bpjs_eligible ? 'Bisa BPJS (Rp 0)' : 'OTC Non-BPJS'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {testerLogs.length > 0 && (
              <section className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#161615]">
                      Catatan Uji Sesi Browser Anda (Privat Lokal · Identitas Diblur · {testerLogs.length} Tes)
                    </h3>
                    <p className="text-xs text-[#787774]">
                      Hanya terlihat di sesi browser Anda sendiri; tidak dipublikasikan ke pengguna lain.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTesterLogs([])}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#D8D7D2] hover:border-[#9F2F2D] text-xs font-mono text-[#5C5B57] hover:text-[#9F2F2D] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Bersihkan Catatan</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E5E0] text-[11px] font-mono uppercase tracking-[0.04em] text-[#787774]">
                        <th className="py-2 pr-3">Waktu</th>
                        <th className="py-2 px-3">Penguji (Diblur)</th>
                        <th className="py-2 px-3">Skenario (Diblur)</th>
                        <th className="py-2 px-3 text-right">Sewa / Tanggungan / Obat Full</th>
                        <th className="py-2 px-3 text-right">Skor Risiko</th>
                        <th className="py-2 px-3">Kategori Obat &amp; Sinkron</th>
                        <th className="py-2 pl-3">Hasil Tier SLA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAEAEA]">
                      {testerLogs.map((log) => (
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
                            {formatIdr(log.monthlyRent)} · {log.dependentsCount} org · {formatIdr(log.medicalShockCost)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#161615]">
                            {log.probDefaultPct.toFixed(2)}%
                          </td>
                          <td className="py-3 px-3 text-[11px] font-mono text-[#5C5B57]">
                            <div>{log.pricelistCategory || 'Custom Nominal'}</div>
                            <div className="text-[10px] text-[#787774]">{log.syncStatus || 'Privat Lokal'}</div>
                          </td>
                          <td className="py-3 pl-3">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-mono border whitespace-nowrap ${PASTEL_BADGE[log.tierBadge]}`}>
                              {log.tierTitle.split('(')[0].trim()}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {advancedMode && filteredTesterTenants.length > 0 && (
              <section className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[#161615]">
                      Verifikasi ML Internal Firebase (Disensor &amp; Diblur · {filteredTesterTenants.length} Akun Uji · Khusus Mode Teknis)
                    </h3>
                    <p className="text-xs text-[#787774]">
                      Hanya tersedia pada Mode Teknis untuk verifikasi Machine Learning; seluruh nama dan email disensor penuh dan tidak ditampilkan secara publik.
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#F7F6F3] text-[#5C5B57] border border-[#E5E5E0]">
                    Sensor Blok █ + CSS Blur 7px
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E5E0] text-[11px] font-mono uppercase tracking-[0.04em] text-[#787774]">
                        <th className="py-2 pr-3">ID Verifikasi</th>
                        <th className="py-2 px-3">Nama Penguji (Disensor &amp; Diblur)</th>
                        <th className="py-2 px-3">Email (Disensor &amp; Diblur)</th>
                        <th className="py-2 px-3 text-right">Skor Risiko</th>
                        <th className="py-2 px-3">Tier SLA</th>
                        <th className="py-2 pl-3 text-right">Verifikasi Ulang</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAEAEA]">
                      {filteredTesterTenants.map((t, i) => (
                        <tr key={t.Tenant_ID} className="hover:bg-[#FBFBFA]">
                          <td className="py-2.5 pr-3 font-mono text-[#787774]">ML-VER-{String(i + 1).padStart(2, '0')}</td>
                          <td className="py-2.5 px-3">
                            <span className="font-mono font-semibold text-[#161615] blur-[7px] select-none pointer-events-none inline-block bg-[#EAEAEA] px-1.5 py-0.5 rounded">
                              {maskAndBlurName(t.name)}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-[#787774]">
                            <span className="blur-[6px] select-none pointer-events-none inline-block bg-[#EAEAEA] px-1.5 py-0.5 rounded">
                              {maskEmail(t.email)}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                            {t.prob_default_pct.toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-mono border whitespace-nowrap ${PASTEL_BADGE[t.severity]}`}>
                              {t.tier}
                            </span>
                          </td>
                          <td className="py-2.5 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                const updated: PredictionInput = {
                                  ...t.features,
                                  DXY_Index: macro.DXY_Index,
                                  USD_IDR_Rate: macro.USD_IDR_Rate,
                                  JPY_Vol_Idx: macro.JPY_Vol_Idx,
                                  IHSG_Composite: macro.IHSG_Composite,
                                };
                                setSelectedTenantLabel(`Verifikasi ML #${String(i + 1).padStart(2, '0')}`);
                                setFormInput(updated);
                                setCustomIncomeInput(
                                  String(Math.round(updated.Monthly_Rent / (updated.Rent_to_Income_Ratio || 0.4)))
                                );
                                void runPrediction(updated, {
                                  recordLog: true,
                                  subjectLabel: t.name,
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F7F6F3] hover:bg-[#161615] border border-[#E5E5E0] hover:border-[#161615] text-[11px] font-mono text-[#161615] hover:text-white transition-colors cursor-pointer"
                            >
                              <span>Tes Profil</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}

        {/* ================= TAB 3: DIAGNOSTICS, ROC & FEATURE IMPORTANCE ================= */}
        {activeTab === 'diagnostics' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Confusion Matrix */}
              <div className="lg:col-span-5 bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-[#161615]">
                    Confusion Matrix Holdout (N = {artifacts.dataset_stats.holdout_rows.toLocaleString('id-ID')})
                  </h2>
                  <p className="text-xs text-[#787774]">
                    Kalibrasi ambang OOF pada <code className="font-mono text-[#161615]">τ = {primaryMetrics.threshold}</code> mengunci Zero False Accusation.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 text-center font-mono">
                  <div className="rounded-md bg-[#EDF3EC] border border-[#BFE0C2] p-4">
                    <div className="text-[10px] uppercase text-[#346538]">TN · Aman Benar</div>
                    <div className="text-2xl font-semibold text-[#161615] tabular-nums mt-1">
                      {primaryMetrics.tn.toLocaleString('id-ID')}
                    </div>
                  </div>
                  <div className="rounded-md bg-[#FDEBEC] border border-[#F5C2C4] p-4">
                    <div className="text-[10px] uppercase text-[#9F2F2D]">FP · Salah Tuduh</div>
                    <div className="text-2xl font-semibold text-[#161615] tabular-nums mt-1">
                      {primaryMetrics.fp.toLocaleString('id-ID')}
                    </div>
                  </div>
                  <div className="rounded-md bg-[#FBF3DB] border border-[#EDD99E] p-4">
                    <div className="text-[10px] uppercase text-[#956400]">FN · Dialihkan Tier 2/1</div>
                    <div className="text-2xl font-semibold text-[#161615] tabular-nums mt-1">
                      {primaryMetrics.fn.toLocaleString('id-ID')}
                    </div>
                  </div>
                  <div className="rounded-md bg-[#E1F3FE] border border-[#B7DEF9] p-4">
                    <div className="text-[10px] uppercase text-[#1F6C9F]">TP · Kritis Tepat</div>
                    <div className="text-2xl font-semibold text-[#161615] tabular-nums mt-1">
                      {primaryMetrics.tp.toLocaleString('id-ID')}
                    </div>
                  </div>
                </div>

                {/* 3-Tier SLA Breakdown */}
                <div className="pt-3 border-t border-[#E5E5E0] space-y-2.5">
                  <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#787774]">
                    Distribusi 3-Tier Risk SLA Holdout
                  </div>
                  {artifacts.tier_summary.map((ts) => (
                    <div key={ts.tier} className="text-xs border-b border-[#F2F1EC] pb-2 last:border-0">
                      <div className="flex items-center justify-between font-mono">
                        <strong className="font-sans text-[#161615]">{ts.tier}</strong>
                        <span className="text-[#5C5B57]">
                          {ts.total.toLocaleString('id-ID')} kasus ({ts.actual_default.toLocaleString('id-ID')} default · {ts.precision_in_tier}%)
                        </span>
                      </div>
                      <div className="text-[11px] text-[#787774] mt-0.5">{ts.action}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ROC Curve + Top Feature Importance */}
              <div className="lg:col-span-7 bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-base font-semibold text-[#161615]">
                      Kurva ROC &amp; Kontribusi Fitur Utama
                    </h2>
                    <span className="font-mono text-xs text-[#346538] font-semibold">
                      ROC-AUC {primaryMetrics.roc_auc.toFixed(4)}
                    </span>
                  </div>
                  <div className="rounded-md bg-[#FBFBFA] border border-[#E5E5E0] p-3">
                    <svg viewBox="0 0 360 165" className="w-full h-44">
                      <line x1="32" y1="140" x2="340" y2="140" stroke="#D8D7D2" strokeWidth="1" />
                      <line x1="32" y1="14" x2="32" y2="140" stroke="#D8D7D2" strokeWidth="1" />
                      <line
                        x1="32"
                        y1="140"
                        x2="340"
                        y2="14"
                        stroke="#A8A7A1"
                        strokeDasharray="4 4"
                        strokeWidth="1"
                      />
                      <polyline
                        fill="none"
                        stroke="#161615"
                        strokeWidth="2.2"
                        points={artifacts.roc_curve
                          .map((pt) => `${32 + pt.fpr * 308},${140 - pt.tpr * 126}`)
                          .join(' ')}
                      />
                      <text x="186" y="158" fill="#787774" fontSize="9.5" textAnchor="middle">
                        False Positive Rate (FPR)
                      </text>
                      <text
                        x="12"
                        y="77"
                        fill="#787774"
                        fontSize="9.5"
                        transform="rotate(-90 12,77)"
                        textAnchor="middle"
                      >
                        TPR
                      </text>
                    </svg>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#787774]">
                    Top Feature Importance (Random Forest Meta-Arbitrator)
                  </div>
                  {artifacts.feature_importance.slice(0, 12).map((fi) => {
                    const maxPct = artifacts.feature_importance[0]?.importance_pct || 25;
                    const widthPct = Math.min(100, (fi.importance_pct / maxPct) * 100);
                    return (
                      <div key={fi.key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="text-[#161615] truncate">{fi.feature}</span>
                          <span className="font-mono text-[#5C5B57] tabular-nums shrink-0 flex items-center gap-1.5">
                            {typeof fi.surrogate_weight === 'number' && (
                              <span
                                className={`text-[10px] ${
                                  fi.surrogate_weight > 0 ? 'text-[#9F2F2D]' : 'text-[#346538]'
                                }`}
                              >
                                {fi.surrogate_weight >= 0 ? '+' : ''}
                                {fi.surrogate_weight.toFixed(2)}β
                              </span>
                            )}
                            <span>{fi.importance_pct.toFixed(2)}%</span>
                          </span>
                        </div>
                        <div className="h-1.5 rounded-sm bg-[#F2F1EC] overflow-hidden">
                          <div className="h-full bg-[#161615]" style={{ width: `${widthPct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Full Benchmark Table */}
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
              <div className="flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-[#161615]" />
                <h2 className="text-base font-semibold text-[#161615]">
                  Matriks Evaluasi Lengkap 5 Algoritma
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E5E0] text-[11px] font-mono text-[#787774] uppercase">
                      <th className="py-2.5 pr-4">Model</th>
                      <th className="py-2.5 px-3 text-right">Threshold</th>
                      <th className="py-2.5 px-3 text-right">Accuracy</th>
                      <th className="py-2.5 px-3 text-right">Precision</th>
                      <th className="py-2.5 px-3 text-right">Recall</th>
                      <th className="py-2.5 px-3 text-right">F1</th>
                      <th className="py-2.5 px-3 text-right">ROC-AUC</th>
                      <th className="py-2.5 px-3 text-right">PR-AUC</th>
                      <th className="py-2.5 pl-3 text-right">FP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAEAEA] font-mono tabular-nums">
                    {artifacts.benchmarks.map((b) => (
                      <tr key={b.name} className={b.is_primary ? 'bg-[#F7F6F3] font-semibold' : ''}>
                        <td className="py-3 pr-4 font-sans text-[#161615]">{b.name}</td>
                        <td className="py-3 px-3 text-right text-[#5C5B57]">{b.threshold}</td>
                        <td className="py-3 px-3 text-right">{(b.accuracy * 100).toFixed(2)}%</td>
                        <td className="py-3 px-3 text-right text-[#346538]">
                          {(b.precision * 100).toFixed(2)}%
                        </td>
                        <td className="py-3 px-3 text-right">{(b.recall * 100).toFixed(2)}%</td>
                        <td className="py-3 px-3 text-right">{(b.f1_score * 100).toFixed(2)}%</td>
                        <td className="py-3 px-3 text-right">{b.roc_auc.toFixed(4)}</td>
                        <td className="py-3 px-3 text-right">{b.pr_auc.toFixed(4)}</td>
                        <td
                          className={`py-3 pl-3 text-right ${
                            b.fp === 0 ? 'text-[#346538]' : 'text-[#9F2F2D]'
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

            {(artifacts.tier2_evaluation || (artifacts.learning_curve && artifacts.learning_curve.length > 0)) && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {artifacts.tier2_evaluation && (
                  <div className="lg:col-span-5 bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
                    <div>
                      <h2 className="text-base font-semibold text-[#161615]">
                        Evaluasi Batas Preventif Tier 2 (Waspada)
                      </h2>
                      <p className="text-xs text-[#787774]">
                        Kalibrasi Youden-J pada <code className="font-mono text-[#161615]">τ_warn = {artifacts.tier2_evaluation.warning_threshold}</code> untuk menangkap risiko gagal bayar lebih dini sebelum mencapai Tier 3 (<code className="font-mono text-[#161615]">τ = {artifacts.tier2_evaluation.critical_threshold}</code>).
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 font-mono">
                      <div className="rounded-md bg-[#FBF3DB] border border-[#EDD99E] p-3.5">
                        <div className="text-[10px] uppercase text-[#956400]">Recall Gabungan (T2+T3)</div>
                        <div className="text-xl font-semibold text-[#161615] tabular-nums mt-1">
                          {(artifacts.tier2_evaluation.combined_tier2_plus.recall * 100).toFixed(2)}%
                        </div>
                      </div>
                      <div className="rounded-md bg-[#F7F6F3] border border-[#E5E5E0] p-3.5">
                        <div className="text-[10px] uppercase text-[#5C5B57]">Presisi Gabungan (T2+T3)</div>
                        <div className="text-xl font-semibold text-[#161615] tabular-nums mt-1">
                          {(artifacts.tier2_evaluation.combined_tier2_plus.precision * 100).toFixed(2)}%
                        </div>
                      </div>
                      <div className="rounded-md bg-[#EDF3EC] border border-[#BFE0C2] p-3.5">
                        <div className="text-[10px] uppercase text-[#346538]">Spesifisitas Preventif</div>
                        <div className="text-xl font-semibold text-[#161615] tabular-nums mt-1">
                          {(artifacts.tier2_evaluation.combined_tier2_plus.specificity * 100).toFixed(2)}%
                        </div>
                      </div>
                      <div className="rounded-md bg-[#E1F3FE] border border-[#B7DEF9] p-3.5">
                        <div className="text-[10px] uppercase text-[#1F6C9F]">Pangsa Default Tier 2</div>
                        <div className="text-xl font-semibold text-[#161615] tabular-nums mt-1">
                          {artifacts.tier2_evaluation.tier2_only.capture_share_of_defaults_pct.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                    <div className="text-[11px] font-mono text-[#5C5B57] pt-2 border-t border-[#EAEAEA] flex flex-wrap justify-between gap-2">
                      <span>
                        Khusus Tier 2: {artifacts.tier2_evaluation.tier2_only.actual_default.toLocaleString('id-ID')}/{artifacts.tier2_evaluation.tier2_only.total.toLocaleString('id-ID')} kasus ({(artifacts.tier2_evaluation.tier2_only.precision * 100).toFixed(1)}% presisi)
                      </span>
                      <span>F1 Preventif: {(artifacts.tier2_evaluation.combined_tier2_plus.f1_score * 100).toFixed(2)}%</span>
                    </div>
                  </div>
                )}

                {artifacts.learning_curve && artifacts.learning_curve.length > 0 && (
                  <div className="lg:col-span-7 bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
                    <div>
                      <h2 className="text-base font-semibold text-[#161615]">
                        Kurva Pembelajaran Skala Data (2.400 → {artifacts.dataset_stats.train_rows.toLocaleString('id-ID')} Baris Latih)
                      </h2>
                      <p className="text-xs text-[#787774]">
                        Diukur pada himpunan uji holdout terkunci yang identik (N = {artifacts.dataset_stats.holdout_rows.toLocaleString('id-ID')}).
                      </p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-[#E5E5E0] text-[11px] font-mono text-[#787774] uppercase">
                            <th className="py-2 pr-3">N Latih</th>
                            <th className="py-2 px-2.5 text-right">ROC-AUC</th>
                            <th className="py-2 px-2.5 text-right">PR-AUC</th>
                            <th className="py-2 px-2.5 text-right">Presisi T3</th>
                            <th className="py-2 px-2.5 text-right">FP T3</th>
                            <th className="py-2 pl-2.5 text-right">Recall T2+T3</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EAEAEA] font-mono tabular-nums">
                          {artifacts.learning_curve.map((lc, idx) => {
                            const isMax = idx === artifacts.learning_curve!.length - 1;
                            return (
                              <tr key={lc.train_rows} className={isMax ? 'bg-[#F7F6F3] font-semibold' : ''}>
                                <td className="py-2.5 pr-3 text-[#161615]">{lc.train_rows.toLocaleString('id-ID')}</td>
                                <td className="py-2.5 px-2.5 text-right">{lc.roc_auc.toFixed(4)}</td>
                                <td className="py-2.5 px-2.5 text-right">{lc.pr_auc.toFixed(4)}</td>
                                <td className="py-2.5 px-2.5 text-right text-[#346538]">{(lc.tier3_precision * 100).toFixed(2)}%</td>
                                <td className={`py-2.5 px-2.5 text-right ${lc.tier3_fp === 0 ? 'text-[#346538]' : 'text-[#9F2F2D]'}`}>{lc.tier3_fp}</td>
                                <td className="py-2.5 pl-2.5 text-right">{(lc.tier2_plus_recall * 100).toFixed(2)}%</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {artifacts.normalization_stats && artifacts.normalization_stats.features.length > 0 && (
              <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[#161615]">
                      Normalisasi Fitur Pelatihan (StandardScaler Zero-Leakage)
                    </h2>
                    <p className="text-xs text-[#787774]">
                      {artifacts.normalization_stats.method} — {artifacts.normalization_stats.fit_scope}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-[#EDF3EC] text-[#346538] border border-[#BFE0C2]">
                    {artifacts.normalization_stats.feature_count} Fitur Ternormalisasi
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#E5E5E0] text-[11px] font-mono text-[#787774] uppercase">
                        <th className="py-2 pr-4">Fitur</th>
                        <th className="py-2 px-3 text-right">Mean <span className="normal-case">(μ)</span></th>
                        <th className="py-2 px-3 text-right">Std Dev <span className="normal-case">(σ)</span></th>
                        <th className="py-2 px-3 text-right">Median</th>
                        <th className="py-2 px-3 text-right">Min</th>
                        <th className="py-2 pl-3 text-right">Max</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAEAEA] font-mono tabular-nums">
                      {artifacts.normalization_stats.features.map((nf) => (
                        <tr key={nf.key}>
                          <td className="py-2.5 pr-4 font-sans text-[#161615]">{nf.label}</td>
                          <td className="py-2.5 px-3 text-right">{nf.mean.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</td>
                          <td className="py-2.5 px-3 text-right text-[#5C5B57]">{nf.std.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</td>
                          <td className="py-2.5 px-3 text-right text-[#5C5B57]">{nf.median.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</td>
                          <td className="py-2.5 px-3 text-right text-[#787774]">{nf.min.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</td>
                          <td className="py-2.5 pl-3 text-right text-[#787774]">{nf.max.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {verificationStats && (
              <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#787774]">
                      Mode Teknis · Statistik Privat Tanpa PII
                    </div>
                    <h2 className="text-base font-semibold text-[#161615]">
                      Agregasi Log Verifikasi ML (kostku-10966 · /kostku_db/ml_verification_logs)
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${
                        verificationStats.firebase_rtdb_secret_configured
                          ? 'bg-[#EDF3EC] text-[#346538] border-[#BFE0C2]'
                          : 'bg-[#FBF3DB] text-[#956400] border-[#EDD99E]'
                      }`}
                    >
                      {verificationStats.firebase_rtdb_secret_configured
                        ? 'Firebase RTDB Secret Aktif (HTTP 200)'
                        : 'Firebase RTDB: Menunggu FIREBASE_DATABASE_SECRET'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void fetch(`${pythonApiUrl.replace(/\/$/, '')}/api/verification-log/flush-firebase`, {
                          method: 'POST',
                        })
                          .then((r) => (r.ok ? r.json() : null))
                          .then((res) => {
                            if (res && res.status === 'success') {
                              setLastSyncNotice(
                                `Flush Firebase KostKu (kostku_db/ml_verification_logs): ${res.flushed} tersinkron, ${res.pending} antrean (${res.last_status}).`
                              );
                            }
                          })
                          .catch(() => {});
                      }}
                      className="px-2.5 py-1 rounded text-[10px] font-mono bg-[#F7F6F3] hover:bg-[#EAEAEA] text-[#161615] border border-[#D8D7D2] cursor-pointer"
                    >
                      Sync Antrean ke Firebase
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded bg-[#F7F6F3] border border-[#E5E5E0]">
                    <div className="text-[10px] font-mono text-[#787774] uppercase">Total Uji Verifikasi</div>
                    <div className="text-lg font-mono font-semibold text-[#161615]">
                      {verificationStats.total_runs}
                    </div>
                  </div>
                  <div className="p-3 rounded bg-[#F7F6F3] border border-[#E5E5E0]">
                    <div className="text-[10px] font-mono text-[#787774] uppercase">Rata-Rata Risiko</div>
                    <div className="text-lg font-mono font-semibold text-[#161615]">
                      {verificationStats.avg_prob_default_pct.toFixed(2)}%
                    </div>
                  </div>
                  <div className="p-3 rounded bg-[#F7F6F3] border border-[#E5E5E0]">
                    <div className="text-[10px] font-mono text-[#787774] uppercase">Tier 3 / Tier 2 / Tier 1</div>
                    <div className="text-sm font-mono font-semibold text-[#161615] mt-1">
                      {verificationStats.tier_distribution.danger} / {verificationStats.tier_distribution.warning} /{' '}
                      {verificationStats.tier_distribution.success}
                    </div>
                  </div>
                  <div className="p-3 rounded bg-[#F7F6F3] border border-[#E5E5E0]">
                    <div className="text-[10px] font-mono text-[#787774] uppercase">Mandiri vs BPJS</div>
                    <div className="text-sm font-mono font-semibold text-[#161615] mt-1">
                      {verificationStats.bpjs_distribution['Mandiri / Non-BPJS'] ?? 0} vs{' '}
                      {verificationStats.bpjs_distribution['Ditanggung BPJS'] ?? 0}
                    </div>
                  </div>
                </div>

                {verificationStats.by_pricelist_category.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[#E5E5E0] text-[10px] font-mono text-[#787774] uppercase">
                          <th className="py-2 pr-3">Kategori Pricelist Obat</th>
                          <th className="py-2 px-3 text-right">Jumlah Uji</th>
                          <th className="py-2 px-3 text-right">Rata-Rata Obat Full</th>
                          <th className="py-2 pl-3 text-right">Rata-Rata Risiko</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAEAEA] font-mono tabular-nums">
                        {verificationStats.by_pricelist_category.map((row) => (
                          <tr key={row.category}>
                            <td className="py-2 pr-3 font-sans text-[#161615]">{row.category}</td>
                            <td className="py-2 px-3 text-right">{row.count}</td>
                            <td className="py-2 px-3 text-right">{formatIdr(row.avg_cost_idr)}</td>
                            <td className="py-2 pl-3 text-right">{row.avg_prob_default_pct.toFixed(2)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 3: CSV UPLOAD & REALTIME RETRAINING ================= */}
        {activeTab === 'csv' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-[#161615]">
                    Pelatihan Ulang Real-Time &amp; Unggah Dataset Mitra Kost
                  </h2>
                  <p className="text-xs text-[#787774] mt-1 max-w-[65ch]">
                    Sinkronkan model <code className="font-mono text-[#161615]">Hierarchical XGBoost-RF</code> dengan data berlabel terbaru dari KostKu DB + telemetri makro/pangan/cuaca live (Bapanas RI &amp; Yahoo Finance), atau unggah CSV lapangan baru (39 fitur standar ternormalisasi termasuk arus kas, cicilan, dana darurat, pekerjaan, IoT kWh, pangan, cuaca, <code className="font-mono text-[#161615]">BPJS_Status</code> + kolom opsional <code className="font-mono text-[#161615]">Payment_Status</code>; CSV lama 14/21 kolom juga tetap didukung).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={retrainingRealtime}
                    onClick={() => void triggerRealtimeRetrain()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#161615] hover:bg-[#2F3437] text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${retrainingRealtime ? 'animate-spin' : ''}`} />
                    <span>
                      {retrainingRealtime
                        ? 'Melatih Ulang...'
                        : 'Sync & Retrain Realtime (DB + Makro)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={downloadCsvTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#F7F6F3] hover:bg-[#EFECE6] border border-[#E5E5E0] text-xs font-mono text-[#161615] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Template CSV</span>
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-dashed border-[#C7C6C0] bg-[#FBFBFA] p-8 text-center space-y-3">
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
                <Upload className="w-7 h-7 text-[#5C5B57] mx-auto" />
                <div className="text-sm text-[#161615]">
                  Unggah file CSV dari 5 mitra kost Semarang/Ungaran atau{' '}
                  <code className="font-mono text-xs bg-[#F2F1EC] px-1.5 py-0.5 rounded">
                    dataset_kostku_1000000.csv
                  </code>
                </div>
                <button
                  type="button"
                  disabled={csvBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-md bg-white border border-[#D8D7D2] hover:border-[#161615] text-xs font-medium text-[#161615] cursor-pointer disabled:opacity-50"
                >
                  {csvBusy ? 'Memproses CSV...' : 'Pilih File CSV'}
                </button>
              </div>

              {csvError && (
                <div className="p-3 rounded-md bg-[#FDEBEC] border border-[#F5C2C4] text-xs text-[#9F2F2D]">
                  {csvError}
                </div>
              )}

              {csvTrainMessage && (
                <div className="p-3 rounded-md bg-[#EDF3EC] border border-[#BFE0C2] text-xs text-[#346538]">
                  {csvTrainMessage}
                </div>
              )}
            </div>

            {csvEval && (
              <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#161615]">
                    Hasil Cohort: {csvEval.filename} ({csvEval.totalRows} baris)
                  </h3>
                  <span className="text-xs font-mono text-[#5C5B57]">
                    Rata-rata Probabilitas Risiko: {csvEval.avgProbPct}%
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-md bg-[#FDEBEC] border border-[#F5C2C4] p-3">
                    <div className="text-[10px] font-mono uppercase text-[#9F2F2D]">Tier 3 Kritis</div>
                    <div className="text-xl font-semibold text-[#161615] tabular-nums">
                      {csvEval.tierCounts.danger}
                    </div>
                  </div>
                  <div className="rounded-md bg-[#FBF3DB] border border-[#EDD99E] p-3">
                    <div className="text-[10px] font-mono uppercase text-[#956400]">Tier 2 Waspada</div>
                    <div className="text-xl font-semibold text-[#161615] tabular-nums">
                      {csvEval.tierCounts.warning}
                    </div>
                  </div>
                  <div className="rounded-md bg-[#EDF3EC] border border-[#BFE0C2] p-3">
                    <div className="text-[10px] font-mono uppercase text-[#346538]">Tier 1 Aman</div>
                    <div className="text-xl font-semibold text-[#161615] tabular-nums">
                      {csvEval.tierCounts.success}
                    </div>
                  </div>
                  {csvEval.confusion && (
                    <div className="rounded-md bg-[#F7F6F3] border border-[#E5E5E0] p-3">
                      <div className="text-[10px] font-mono uppercase text-[#5C5B57]">
                        Precision / Recall
                      </div>
                      <div className="text-sm font-mono font-semibold text-[#161615] tabular-nums mt-1">
                        {csvEval.confusion.precision}% / {csvEval.confusion.recall}%
                      </div>
                    </div>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#E5E5E0] text-[#787774] font-mono">
                        <th className="py-2 pr-3">Tenant ID</th>
                        <th className="py-2 px-3">Kamar</th>
                        <th className="py-2 px-3">Sewa</th>
                        <th className="py-2 px-3">Telat</th>
                        <th className="py-2 px-3">pH Air</th>
                        <th className="py-2 px-3 text-right">Probabilitas</th>
                        <th className="py-2 pl-3">Tier</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAEAEA]">
                      {csvEval.sampleRows.map((r) => (
                        <tr key={r.tenantId}>
                          <td className="py-2 pr-3 font-mono text-[#161615]">{r.tenantId}</td>
                          <td className="py-2 px-3">{r.roomType}</td>
                          <td className="py-2 px-3 font-mono">{formatIdr(r.monthlyRent)}</td>
                          <td className="py-2 px-3 font-mono">{r.lateHistory}x</td>
                          <td className="py-2 px-3 font-mono">{r.waterPh}</td>
                          <td className="py-2 px-3 text-right font-mono font-semibold">
                            {r.probDefaultPct}%
                          </td>
                          <td className="py-2 pl-3">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-mono border ${PASTEL_BADGE[r.tier]}`}
                            >
                              {r.tier}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ================= SLIDE-OVER INTERACTIVE SIMULATOR DRAWER ================= */}
      {simulatorOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Simulator Prediksi Risiko H-10"
        >
          <div className="w-full max-w-2xl bg-[#FBFBFA] h-full overflow-y-auto border-l border-[#E5E5E0] p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E0] pb-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#787774]">
                  Interactive H-10 Risk Simulator · {selectedTenantLabel}
                </div>
                <h2 className="font-serif text-2xl font-medium text-[#161615] mt-0.5">
                  Uji Prediksi Risiko Gagal Bayar
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSimulatorOpen(false)}
                className="p-2 rounded-md bg-white border border-[#E5E5E0] hover:border-[#161615] text-[#5C5B57] hover:text-[#161615] cursor-pointer"
                aria-label="Tutup simulator"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {simulatorOutputPanel}
            {simulatorFormPanel}
          </div>
        </div>
      )}
    </div>
  );
};
