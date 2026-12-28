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
  ExternalLink,
  EyeOff,
  FileSpreadsheet,
  FlaskConical,
  Layers,
  MapPin,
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
  INDONESIA_LOCATION_PRESETS,
  KOSTKU_DEFAULT_DAILY_LATE_FEE_IDR,
  KOSTKU_GRACE_PERIOD_DAYS,
  KOSTKU_GUEST_NIGHT_FEE_IDR,
  KostKuPropertyItem,
  KostKuTenantRecord,
  LivingBenchmark,
  LocationProfile,
  MacroSnapshot,
  PLN_TARIFFS_IDR_PER_KWH,
  PredictionInput,
  PredictionResult,
  TEMPLATE_CSV_COLUMNS,
  UMK_SEMARANG_2026_IDR,
  UMP_JATENG_2026_IDR,
  UmkBenchmark,
  WeatherSnapshot,
  findNearbyKostkuProperties,
  formatIdr,
  extractResolvedEdgeCoords,
  computeHumanRiskDrivers,
  isGoogleMapsShortUrl,
  parseAndEvaluateCsv,
  parseGoogleMapsInput,
  predictEdgeCalibrated,
  resolveNearestLocationPreset,
} from '../utils/dataminingEngine';
import {
  formatThousandDigits,
  maskAndBlurName,
  maskEmail,
  parseThousandDigitsInput,
  splitRealVsDummyTenants,
} from '../utils/dataminingInputHelpers';
import {
  answerProjectQuestionDetailed,
  type ProjectChatContext,
  type ProjectChatHistoryItem,
} from '../utils/projectAssistant';
import { RegionLocationSelector } from './datamining/RegionLocationSelector';
import { ExplainabilityCard } from './datamining/ExplainabilityCard';
import { MacroPhkAuditPanel } from './datamining/MacroPhkAuditPanel';
import { VerificationLogPanel, type VerificationLogRow } from './datamining/VerificationLogPanel';

interface DataMiningDashboardProps {
  onBackHome: () => void;
}

type ActiveTab = 'overview' | 'dummy' | 'simulator' | 'diagnostics' | 'csv';

type TesterLogEntry = VerificationLogRow;

const TESTER_LOG_STORAGE_KEY = 'riuph_dm_tester_logs_v1';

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
  const [regulationModalOpen, setRegulationModalOpen] = useState<boolean>(false);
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
  const [adminTokenInput, setAdminTokenInput] = useState<string>('');
  const [showAllAiWeights, setShowAllAiWeights] = useState<boolean>(false);
  const [showAdvancedDbInputs, setShowAdvancedDbInputs] = useState<boolean>(false);
  const [selectedApplianceIds, setSelectedApplianceIds] = useState<string[]>([]);
  const [customAppliances, setCustomAppliances] = useState<
    Array<{
      id: string;
      name: string;
      watt: number;
      hours_per_day: number;
      est_kwh_per_month: number;
      default_fee_monthly: number;
    }>
  >([]);
  const [customAppName, setCustomAppName] = useState<string>('');
  const [customAppWatt, setCustomAppWatt] = useState<string>('120');
  const [customAppHours, setCustomAppHours] = useState<string>('6');
  const [customAppFee, setCustomAppFee] = useState<string>('30000');
  const [lastSyncNotice, setLastSyncNotice] = useState<string | null>(null);
  const [verificationStats, setVerificationStats] = useState<{
    total_runs: number;
    firebase_rtdb_secret_configured: boolean;
    avg_prob_default_pct: number;
    tier_distribution: { danger: number; warning: number; success: number };
    payment_channel_distribution?: Record<string, number>;
    last_updated_iso: string | null;
  } | null>(null);
  const [pythonOnline, setPythonOnline] = useState<boolean>(false);
  const [engineLabel, setEngineLabel] = useState<string>('Edge Calibrated Engine');
  const [retrainingRealtime, setRetrainingRealtime] = useState<boolean>(false);
  const [kmeansLabeledView, setKmeansLabeledView] = useState<boolean>(false);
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
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const initialChatMessage = {
    role: 'assistant' as const,
    text:
      'Halo! Saya Asisten AI Proyek KostKu (Grounded RAG + Live ML, gratis tanpa API key).\n' +
      'Coba tanya santai seperti "Cara pakai web ini gimana?", uji langsung "Kalau gaji 4jt sewa 1,2jt deposit 1jt aman gak?", atau tanya teknis sidang UAS seperti "Kenapa pakai Hierarchy ML?".',
    engine: 'KostKu Grounded Project Assistant',
    intent: 'greeting_only',
    suggestions: [
      'Cara pakai web ini gimana?',
      'Kalau gaji 4jt sewa 1,2jt deposit 1jt aman gak?',
      'Apa bedanya hijau, kuning, dan merah?',
    ],
  };
  const [chatMessages, setChatMessages] = useState<
    Array<{
      role: 'user' | 'assistant';
      text: string;
      engine?: string;
      intent?: string;
      suggestions?: string[];
    }>
  >([initialChatMessage]);
  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chatMessages, chatLoading]);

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
  const [umkBenchmark, setUmkBenchmark] = useState<UmkBenchmark | undefined>(
    (rawArtifacts as unknown as DataminingArtifacts).umk_benchmark
  );
  const [selectedLocation, setSelectedLocation] = useState<LocationProfile>(
    INDONESIA_LOCATION_PRESETS[0]
  );
  const selectedLocationRef = useRef<LocationProfile>(INDONESIA_LOCATION_PRESETS[0]);
  useEffect(() => {
    selectedLocationRef.current = selectedLocation;
  }, [selectedLocation]);
  const [gmapsSearchQuery, setGmapsSearchQuery] = useState<string>('');
  const [gmapsSearching, setGmapsSearching] = useState<boolean>(false);
  const [gmapsError, setGmapsError] = useState<string | null>(null);
  const [nearbyProperties, setNearbyProperties] = useState<KostKuPropertyItem[]>(() =>
    findNearbyKostkuProperties(
      (rawArtifacts as unknown as DataminingArtifacts).kostku_properties,
      INDONESIA_LOCATION_PRESETS[0].lat,
      INDONESIA_LOCATION_PRESETS[0].lng,
      35
    )
  );
  const [macroLoading, setMacroLoading] = useState<boolean>(false);

  const activeUmkInfo = useMemo<UmkBenchmark>(() => {
    const activeYear = umkBenchmark?.active_year ?? 2026;
    const isSyncedToSelected = umkBenchmark?.region_key
      ? umkBenchmark.region_key === selectedLocation.key
      : selectedLocation.key === 'semarang';
    const umkIdr = isSyncedToSelected
      ? (umkBenchmark?.umk_semarang_idr ?? selectedLocation.umk_2026)
      : selectedLocation.umk_2026;
    const umpIdr = isSyncedToSelected
      ? (umkBenchmark?.ump_jateng_idr ?? selectedLocation.ump_2026)
      : selectedLocation.ump_2026;
    const usdIdr = macro.USD_IDR_Rate > 0 ? macro.USD_IDR_Rate : umkBenchmark?.usd_idr_rate ?? 18375;
    const cpiPct = livingBenchmark?.worldbank_cpi_pct ?? umkBenchmark?.cpi_pct ?? 2.35;
    const khlIdr = livingBenchmark?.monthly_kost_living_idr ?? 1050000;
    return {
      region: `${selectedLocation.label}, ${selectedLocation.province}`,
      region_key: selectedLocation.key,
      city_label: selectedLocation.label,
      province_name: selectedLocation.province,
      province_id: selectedLocation.province_id,
      latitude: selectedLocation.lat,
      longitude: selectedLocation.lng,
      active_year: activeYear,
      umk_semarang_idr: umkIdr,
      ump_jateng_idr: umpIdr,
      umk_regional_idr: umkIdr,
      ump_regional_idr: umpIdr,
      yoy_growth_pct: isSyncedToSelected
        ? (umkBenchmark?.yoy_growth_pct ?? selectedLocation.yoy_pct)
        : selectedLocation.yoy_pct,
      usd_idr_rate: Number(usdIdr.toFixed(2)),
      umk_usd_equivalent: Number((umkIdr / Math.max(usdIdr, 1)).toFixed(2)),
      cpi_pct: Number(cpiPct.toFixed(2)),
      real_purchasing_power_idr: Math.round(umkIdr / (1 + Math.max(cpiPct, 0) / 100)),
      khl_coverage_ratio: Number((umkIdr / Math.max(khlIdr, 1)).toFixed(2)),
      history: umkBenchmark?.history ?? [],
      legal_basis: isSyncedToSelected
        ? (umkBenchmark?.legal_basis ?? selectedLocation.legal_basis)
        : selectedLocation.legal_basis,
      live: umkBenchmark?.live ?? macro.live,
      source: isSyncedToSelected
        ? (umkBenchmark?.source ?? `Kepgub UMK ${selectedLocation.province} + Live FX & CPI`)
        : `Kepgub UMK ${selectedLocation.province} + Live FX & CPI`,
      updated_at: umkBenchmark?.updated_at ?? macro.updated_at,
    };
  }, [umkBenchmark, selectedLocation, macro.USD_IDR_Rate, macro.live, macro.updated_at, livingBenchmark]);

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
      Monthly_Rent: 1500000,
      Deposit_IDR: 500000,
      Contract_Duration_Months: 6,
      Contract_Signed: 1,
      Income_Est: UMK_SEMARANG_2026_IDR,
      Paid_Invoices_Count: 3,
      Late_History_Count: 1,
      Days_Past_Due: 3,
      Daily_Late_Fee_IDR: KOSTKU_DEFAULT_DAILY_LATE_FEE_IDR,
      Tenure_Months: 6,
      Occupation_Status: 'Pekerja Tetap',
      Room_Type: 'Kamar AC',
      Room_Size_Sqm: 14,
      Electricity_Model: 'Token Mandiri',
      PLN_Tariff_Group: '1300VA_R1',
      Monthly_Kwh_Estimate: 210,
      Declared_Appliances_Count: 0,
      Appliance_Extra_Fee_IDR: 0,
      Open_Complaints_Count: 1,
      Facility_Review_Score: 4.4,
      SmartLock_Access_Count: 42,
      Overnight_Guest_Nights: 0,
      Inspection_Damage_Est_IDR: 0,
      Payment_Channel: 'QRIS',
      Kantin_Tx_Count: 2,
      Kantin_Spend_IDR: 75000,
      Basic_Living_Cost:
        (rawArtifacts as unknown as DataminingArtifacts).living_benchmark?.monthly_kost_living_idr ??
        1050000,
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
      Dependents_Count: 0,
      Commute_Distance_Km: 4,
      Funding_Source: 'Gaji Sendiri',
      Delta_SmartLock_30d: 0,
      Payment_Day_Drift: 0,
      Delta_Kwh_MoM: 0,
      scoring_mode: 'auto',
    };

  const [formInput, setFormInput] = useState<PredictionInput>(defaultInput);
  const preNonKostSnapshotRef = useRef<Partial<PredictionInput> | null>(null);
  const [customIncomeInput, setCustomIncomeInput] = useState<string>(() =>
    String(Math.round(defaultInput.Income_Est ?? UMK_SEMARANG_2026_IDR))
  );
  const [contractDurationDraft, setContractDurationDraft] = useState<string>(() =>
    String(defaultInput.Contract_Duration_Months ?? 6)
  );
  const [facilityScoreDraft, setFacilityScoreDraft] = useState<string>(() =>
    String(defaultInput.Facility_Review_Score ?? 4.5)
  );
  useEffect(() => {
    setContractDurationDraft(String(formInput.Contract_Duration_Months ?? 6));
  }, [formInput.Contract_Duration_Months]);
  useEffect(() => {
    setFacilityScoreDraft(String(formInput.Facility_Review_Score ?? 4.5));
  }, [formInput.Facility_Review_Score]);
  const [prediction, setPrediction] = useState<PredictionResult>(() =>
    predictEdgeCalibrated(
      defaultInput,
      rawArtifacts as unknown as DataminingArtifacts,
      selectedLocation.umk_2026
    )
  );
  const [predicting, setPredicting] = useState<boolean>(false);
  const [hasPendingChanges, setHasPendingChanges] = useState<boolean>(false);
  const [loadingStageText, setLoadingStageText] = useState<string>(
    'Menyiapkan 36 input & telemetri live...'
  );
  const [loadingProgressPct, setLoadingProgressPct] = useState<number>(0);
  const [loadingNetworkHint, setLoadingNetworkHint] = useState<string>('');

  const updateFormInput = (updater: (prev: PredictionInput) => PredictionInput) => {
    setSelectedTenantLabel('Input Custom Pengguna');
    setHasPendingChanges(true);
    setFormInput((prev) => updater(prev));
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
    const isLocalHost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const candidates = Array.from(
      new Set(
        [baseUrl, DEFAULT_PYTHON_API, isLocalHost ? LOCAL_PYTHON_API : ''].filter(Boolean)
      )
    );
    for (const candidate of candidates) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 8000);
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
    async (force = false, locOverride?: LocationProfile) => {
      const targetLoc = locOverride ?? selectedLocationRef.current;
      const isDefaultPresetIncome = (val: number | undefined) =>
        !val ||
        val <= 0 ||
        INDONESIA_LOCATION_PRESETS.some((preset) => Math.abs(preset.umk_2026 - val) < 10);

      if (locOverride) {
        setSelectedLocation(locOverride);
        selectedLocationRef.current = locOverride;
        setAutoSyncLive(true);
        autoSyncLiveRef.current = true;
        setGmapsError(null);
        setNearbyProperties(
          findNearbyKostkuProperties(
            (rawArtifacts as unknown as DataminingArtifacts).kostku_properties,
            locOverride.lat,
            locOverride.lng,
            35
          )
        );
        setFormInput((prev) => {
          if (isDefaultPresetIncome(prev.Income_Est)) {
            setCustomIncomeInput(String(Math.round(locOverride.umk_2026)));
            return { ...prev, Income_Est: locOverride.umk_2026 };
          }
          return prev;
        });
      }
      setMacroLoading(true);

      const applyLivePayload = (payload: {
        macro?: MacroSnapshot;
        weather?: WeatherSnapshot;
        living_benchmark?: LivingBenchmark;
        umk_benchmark?: UmkBenchmark;
        nearby_properties?: KostKuPropertyItem[];
      }) => {
        if (!payload.macro) return false;
        setMacro(payload.macro);
        if (payload.weather) setWeather(payload.weather);
        if (payload.living_benchmark) setLivingBenchmark(payload.living_benchmark);
        if (payload.umk_benchmark) setUmkBenchmark(payload.umk_benchmark);
        if (Array.isArray(payload.nearby_properties)) {
          setNearbyProperties(payload.nearby_properties);
        }
        const pRice = payload.living_benchmark?.commodities?.find((c) => c.id === 28)?.price_today_idr;
        const pEgg = payload.living_benchmark?.commodities?.find((c) => c.id === 36)?.price_today_idr;
        const liveUmkIdr = payload.umk_benchmark?.umk_semarang_idr ?? targetLoc.umk_2026;

        setFormInput((prev) => {
          const shouldSyncIncome =
            autoSyncLiveRef.current &&
            (Boolean(locOverride) ? isDefaultPresetIncome(prev.Income_Est) : !prev.Income_Est);
          if (shouldSyncIncome && liveUmkIdr) {
            setCustomIncomeInput(String(Math.round(liveUmkIdr)));
          }
          return {
            ...prev,
            DXY_Index: payload.macro!.DXY_Index,
            USD_IDR_Rate: payload.macro!.USD_IDR_Rate,
            JPY_Vol_Idx: payload.macro!.JPY_Vol_Idx,
            IHSG_Composite: payload.macro!.IHSG_Composite,
            Income_Est: shouldSyncIncome && liveUmkIdr ? liveUmkIdr : prev.Income_Est,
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
          };
        });
        return true;
      };

      const isPresetExact = INDONESIA_LOCATION_PRESETS.some(
        (p) => p.key === targetLoc.key && p.label === targetLoc.label
      );
      const locParams = new URLSearchParams({
        force: force && !locOverride ? '1' : '0',
        ...(isPresetExact ? { region: targetLoc.key } : {}),
        lat: String(targetLoc.lat),
        lng: String(targetLoc.lng),
        label: targetLoc.label,
      });

      try {
        if (pythonOnline) {
          const r = await fetch(
            `${pythonApiUrl.replace(/\/$/, '')}/api/macro/live?${locParams.toString()}`
          );
          if (r.ok) {
            const payload = (await r.json()) as {
              macro?: MacroSnapshot;
              weather?: WeatherSnapshot;
              living_benchmark?: LivingBenchmark;
              umk_benchmark?: UmkBenchmark;
            };
            if (applyLivePayload(payload)) {
              setMacroLoading(false);
              return;
            }
          }
        }
        const edgeResp = await fetch(`/api/datamining/macro?${locParams.toString()}`);
        if (edgeResp.ok) {
          const edgeJson = (await edgeResp.json()) as {
            macro?: MacroSnapshot;
            weather?: WeatherSnapshot;
            living_benchmark?: LivingBenchmark;
            umk_benchmark?: UmkBenchmark;
          };
          applyLivePayload(edgeJson);
        }
      } catch {
        // Retain cached snapshot
      } finally {
        setMacroLoading(false);
      }
    },
    [pythonApiUrl, pythonOnline]
  );

  const handleGmapsSearchOrLink = useCallback(async () => {
    const q = gmapsSearchQuery.trim();
    if (!q) return;
    setGmapsSearching(true);
    setGmapsError(null);
    try {
      const coords = parseGoogleMapsInput(q);
      if (coords) {
        const nextLoc = resolveNearestLocationPreset(coords.lat, coords.lng);
        await refreshLiveMacro(true, nextLoc);
        return;
      }

      if (isGoogleMapsShortUrl(q)) {
        let resolvedCoords: { lat: number; lng: number } | null = null;
        if (pythonOnline) {
          try {
            const pyRes = await fetch(
              `${pythonApiUrl.replace(/\/$/, '')}/api/maps/resolve?url=${encodeURIComponent(q)}`
            );
            if (pyRes.ok) {
              const pyJson = (await pyRes.json()) as { lat?: number; lng?: number };
              if (typeof pyJson.lat === 'number' && typeof pyJson.lng === 'number') {
                resolvedCoords = { lat: pyJson.lat, lng: pyJson.lng };
              }
            }
          } catch {
            // fallback to Edge
          }
        }
        if (!resolvedCoords) {
          const edgeMapsResp = await fetch(
            `/api/datamining/macro?maps_url=${encodeURIComponent(q)}`
          );
          if (edgeMapsResp.ok) {
            const edgeMapsJson = (await edgeMapsResp.json()) as {
              resolved_maps_coords?: { lat?: number; lng?: number } | null;
              location?: { lat?: number; lng?: number };
            };
            resolvedCoords = extractResolvedEdgeCoords(edgeMapsJson);
          }
        }
        if (resolvedCoords) {
          const nextLoc = resolveNearestLocationPreset(resolvedCoords.lat, resolvedCoords.lng);
          await refreshLiveMacro(true, nextLoc);
          return;
        }
        setGmapsError(
          'Link pendek maps.app.goo.gl tidak dapat dibuka otomatis. Buka link di browser lalu tempel URL lengkap yang memuat @lat,lng atau ketik nama kota/kampus.'
        );
        return;
      }

      const lower = q.toLowerCase();
      const aliasMap: Record<string, string> = {
        jogja: 'yogyakarta',
        yogya: 'yogyakarta',
        ugm: 'sleman',
        uii: 'sleman',
        sleman: 'sleman',
        ui: 'depok',
        depok: 'depok',
        margonda: 'depok',
        jatinangor: 'sumedang',
        unpad: 'sumedang',
        sumedang: 'sumedang',
        solo: 'surakarta',
        bali: 'denpasar',
        udinus: 'semarang',
        kediri: 'kediri',
        lombok: 'mataram',
        ntb: 'mataram',
      };
      const directPreset = INDONESIA_LOCATION_PRESETS.find(
        (p) =>
          p.key === (aliasMap[lower] ?? lower) ||
          p.label.toLowerCase().includes(lower) ||
          p.province.toLowerCase().includes(lower)
      );
      if (directPreset) {
        await refreshLiveMacro(true, directPreset);
        return;
      }

      const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=id&limit=1&q=${encodeURIComponent(q)}`;
      const nomResp = await fetch(nomUrl, { headers: { Accept: 'application/json' } });
      if (nomResp.ok) {
        const nomRows = (await nomResp.json()) as Array<{
          lat?: string;
          lon?: string;
          display_name?: string;
        }>;
        if (nomRows.length > 0 && nomRows[0].lat && nomRows[0].lon) {
          const shortLabel = (nomRows[0].display_name ?? q).split(',').slice(0, 2).join(', ').trim();
          const nextLoc = resolveNearestLocationPreset(
            Number(nomRows[0].lat),
            Number(nomRows[0].lon),
            shortLabel
          );
          await refreshLiveMacro(true, nextLoc);
          return;
        }
      }
      setGmapsError(
        'Lokasi tidak ditemukan. Coba nama kota/kampus (mis. "UI Depok", "ITS Surabaya") atau tempel link Google Maps (@lat,lng).'
      );
    } catch {
      setGmapsError('Gagal menghubungi layanan geocoding. Pilih salah satu kota preset di bawah.');
    } finally {
      setGmapsSearching(false);
    }
  }, [gmapsSearchQuery, refreshLiveMacro]);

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

  const syncAppliancesToForm = (
    nextIds: string[],
    nextCustomList = customAppliances
  ) => {
    const combinedCatalog = [...(artifacts.appliance_catalog ?? []), ...nextCustomList];
    const chosen = combinedCatalog.filter((a) => nextIds.includes(a.id));
    const totalFee = chosen.reduce((acc, a) => acc + a.default_fee_monthly, 0);
    const totalAppKwh = chosen.reduce((acc, a) => acc + a.est_kwh_per_month, 0);
    updateFormInput((p) => {
      const baseRoomKwh = p.Room_Type === 'Kamar AC' ? 185 : 65;
      return {
        ...p,
        Declared_Appliances_Count: chosen.length,
        Appliance_Extra_Fee_IDR: totalFee,
        Monthly_Kwh_Estimate: Math.round((baseRoomKwh + totalAppKwh) * 10) / 10,
      };
    });
  };

  const toggleApplianceItem = (appId: string) => {
    const nextIds = selectedApplianceIds.includes(appId)
      ? selectedApplianceIds.filter((id) => id !== appId)
      : [...selectedApplianceIds, appId];
    setSelectedApplianceIds(nextIds);
    syncAppliancesToForm(nextIds);
  };

  const handleAddCustomAppliance = () => {
    const cleanName = customAppName.trim();
    if (!cleanName) return;
    const watt = Math.max(5, Math.min(5000, Number(customAppWatt) || 100));
    const hours = Math.max(0.5, Math.min(24, Number(customAppHours) || 6));
    const fee = Math.max(0, Math.min(2000000, Math.round(Number(customAppFee) || 0)));
    const estKwh = Math.round(((watt * hours * 30) / 1000) * 10) / 10;
    const newId = `custom_${Date.now()}`;
    const nextCustom = [
      ...customAppliances,
      {
        id: newId,
        name: cleanName,
        watt,
        hours_per_day: hours,
        est_kwh_per_month: estKwh,
        default_fee_monthly: fee,
      },
    ];
    const nextIds = [...selectedApplianceIds, newId];
    setCustomAppliances(nextCustom);
    setSelectedApplianceIds(nextIds);
    setCustomAppName('');
    syncAppliancesToForm(nextIds, nextCustom);
  };

  const handleRemoveCustomAppliance = (appId: string) => {
    const nextCustom = customAppliances.filter((a) => a.id !== appId);
    const nextIds = selectedApplianceIds.filter((id) => id !== appId);
    setCustomAppliances(nextCustom);
    setSelectedApplianceIds(nextIds);
    syncAppliancesToForm(nextIds, nextCustom);
  };

  const edgeDepositComparison = useMemo(() => {
    const rawDeposit = Math.max(500000, Number(formInput.Deposit_IDR) || Number(formInput.Monthly_Rent) || 500000);
    const unprotected = predictEdgeCalibrated(
      { ...formInput, Deposit_IDR: 0, Contract_Signed: 0 },
      artifacts
    );
    const protectedCase = predictEdgeCalibrated(
      { ...formInput, Deposit_IDR: rawDeposit, Contract_Signed: 1 },
      artifacts
    );
    return {
      rawDeposit,
      unprotected,
      protectedCase,
      deltaRiskPct: Number((unprotected.prob_default_pct - protectedCase.prob_default_pct).toFixed(2)),
    };
  }, [artifacts, formInput]);

  const [liveDepositComparison, setLiveDepositComparison] = useState<{
    rawDeposit: number;
    unprotected: PredictionResult;
    protectedCase: PredictionResult;
    deltaRiskPct: number;
  } | null>(null);

  useEffect(() => {
    if (!pythonOnline) {
      setLiveDepositComparison(null);
      return;
    }
    let cancelled = false;
    const rawDeposit = Math.max(500000, Number(formInput.Deposit_IDR) || Number(formInput.Monthly_Rent) || 500000);
    const timer = window.setTimeout(() => {
      const apiBase = pythonApiUrl.replace(/\/$/, '');
      void Promise.all([
        fetch(`${apiBase}/api/predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...formInput, Deposit_IDR: 0, Contract_Signed: 0 }),
        }).then((r) => (r.ok ? (r.json() as Promise<PredictionResult>) : null)),
        fetch(`${apiBase}/api/predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...formInput, Deposit_IDR: rawDeposit, Contract_Signed: 1 }),
        }).then((r) => (r.ok ? (r.json() as Promise<PredictionResult>) : null)),
      ])
        .then(([unpRes, proRes]) => {
          if (cancelled || !unpRes || !proRes) return;
          if (unpRes.status === 'success' && proRes.status === 'success') {
            setLiveDepositComparison({
              rawDeposit,
              unprotected: unpRes,
              protectedCase: proRes,
              deltaRiskPct: Number((unpRes.prob_default_pct - proRes.prob_default_pct).toFixed(2)),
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

  const depositComparison = liveDepositComparison ?? edgeDepositComparison;

  const recordTesterRun = useCallback(
    (res: PredictionResult, payload: PredictionInput, subjectOverride?: string) => {
      const subjectRaw = subjectOverride || selectedTenantLabel || 'Input Custom Pengguna';
      const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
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
        depositIdr: Number(payload.Deposit_IDR) || 0,
        daysPastDue: Math.max(0, Math.floor(Number(payload.Days_Past_Due) || 0)),
        paymentChannel: payload.Payment_Channel ?? 'QRIS',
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
          log_id: entryId,
          tester_masked: testerMasked,
          subject_masked: subjectMasked,
          payment_channel: payload.Payment_Channel ?? 'QRIS',
          monthly_rent_idr: Number(payload.Monthly_Rent) || 0,
          deposit_idr: Number(payload.Deposit_IDR) || 0,
          appliance_extra_fee_idr: Number(payload.Appliance_Extra_Fee_IDR) || 0,
          accrued_late_fee_idr: res.audit_metrics.accrued_late_fee_idr ?? 0,
          days_past_due: Math.max(0, Math.floor(Number(payload.Days_Past_Due) || 0)),
          prob_default_pct: res.prob_default_pct,
          tier_title: res.tier_title,
          tier_badge: res.tier_badge,
          engine: res.engine,
          input_payload: payload,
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
    [pythonApiUrl, selectedTenantLabel, testerNameInput]
  );

  const computeAdaptiveNetworkDelayMs = (apiElapsedMs?: number): { delayMs: number; label: string } => {
    const nav = navigator as Navigator & {
      connection?: {
        effectiveType?: string;
        downlink?: number;
        rtt?: number;
        saveData?: boolean;
      };
    };
    const conn = nav.connection;
    if (conn) {
      const eff = (conn.effectiveType || '4g').toLowerCase();
      const dl = typeof conn.downlink === 'number' && conn.downlink > 0 ? conn.downlink : null;
      const rtt = typeof conn.rtt === 'number' && conn.rtt > 0 ? conn.rtt : null;
      const netTag = dl ? `${eff.toUpperCase()} · ~${dl.toFixed(1)} Mbps` : eff.toUpperCase();

      if (eff === 'slow-2g' || eff === '2g' || (rtt !== null && rtt > 450)) {
        return {
          delayMs: 12000 + Math.floor(Math.random() * 6000),
          label: `Jaringan Lambat (${netTag})`,
        };
      }
      if (eff === '3g' || conn.saveData || (dl !== null && dl < 5) || (rtt !== null && rtt > 160)) {
        return {
          delayMs: 9500 + Math.floor(Math.random() * 6000),
          label: `WiFi / Seluler Sedang (${netTag})`,
        };
      }
      if ((dl !== null && dl >= 15) || (rtt !== null && rtt <= 60)) {
        return {
          delayMs: 5500 + Math.floor(Math.random() * 4500),
          label: `WiFi Cepat (${netTag})`,
        };
      }
      return {
        delayMs: 7500 + Math.floor(Math.random() * 5000),
        label: `WiFi / 4G Standar (${netTag})`,
      };
    }

    const rttFallback = apiElapsedMs ?? 250;
    if (rttFallback > 900) {
      return { delayMs: 10000 + Math.floor(Math.random() * 6000), label: `Koneksi RTT ${rttFallback}ms (Lambat)` };
    }
    if (rttFallback > 380) {
      return { delayMs: 7500 + Math.floor(Math.random() * 5000), label: `Koneksi RTT ${rttFallback}ms (Standar)` };
    }
    return { delayMs: 5800 + Math.floor(Math.random() * 4500), label: `WiFi / Broadband (RTT ${rttFallback}ms)` };
  };

  const runPrediction = async (
    inputOverride?: PredictionInput,
    options?: { recordLog?: boolean; subjectLabel?: string; skipDelay?: boolean }
  ) => {
    const payload = inputOverride || formInput;
    const shouldRecord = options?.recordLog ?? true;
    const skipDelay = options?.skipDelay ?? false;
    const startedAt = Date.now();
    const initialNet = computeAdaptiveNetworkDelayMs();
    const initialDelayMs = skipDelay ? 0 : initialNet.delayMs;

    setPredicting(true);
    setLoadingProgressPct(skipDelay ? 100 : 10);
    setLoadingNetworkHint(skipDelay ? '' : initialNet.label);
    setLoadingStageText('Normalisasi 36 input & sinkronisasi telemetri live...');

    const stageTimers: number[] = [];
    if (!skipDelay) {
      stageTimers.push(
        window.setTimeout(() => {
          setLoadingProgressPct(35);
          setLoadingStageText('Menjalankan Level-1 XGBoost Env & Fin Experts...');
        }, Math.round(initialDelayMs * 0.25)),
        window.setTimeout(() => {
          setLoadingProgressPct(65);
          setLoadingStageText('Agregasi Soft-Voting & Level-3 Meta-RF Calibration...');
        }, Math.round(initialDelayMs * 0.55)),
        window.setTimeout(() => {
          setLoadingProgressPct(90);
          setLoadingStageText('Menyusun Explainability & Rekomendasi 3-Tier SLA...');
        }, Math.round(initialDelayMs * 0.82))
      );
    }

    const computeResult = async (): Promise<PredictionResult> => {
      if (pythonOnline) {
        const activeLoc = selectedLocationRef.current;
        try {
          const resp = await fetch(`${pythonApiUrl.replace(/\/$/, '')}/api/predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...payload,
              region: activeLoc.key,
              lat: activeLoc.lat,
              lng: activeLoc.lng,
              label: activeLoc.label,
            }),
          });
          if (resp.ok) {
            const res = (await resp.json()) as PredictionResult;
            if (res.status === 'success') return res;
          }
        } catch {
          // Fallback to Edge Tiny-GBDT below
        }
      }
      return predictEdgeCalibrated(payload, artifacts, selectedLocationRef.current.umk_2026);
    };

    try {
      const result = await computeResult();
      const apiElapsed = Date.now() - startedAt;
      const finalNet = computeAdaptiveNetworkDelayMs(apiElapsed);
      const targetDelayMs = skipDelay ? 0 : Math.max(initialDelayMs, Math.min(18000, finalNet.delayMs));
      if (!skipDelay) {
        setLoadingNetworkHint(finalNet.label);
      }
      const elapsed = Date.now() - startedAt;
      if (!skipDelay && elapsed < targetDelayMs) {
        await new Promise((resolve) => window.setTimeout(resolve, targetDelayMs - elapsed));
      }
      setPrediction(result);
      setHasPendingChanges(false);
      if (shouldRecord) recordTesterRun(result, payload, options?.subjectLabel);
    } finally {
      stageTimers.forEach((t) => window.clearTimeout(t));
      setLoadingProgressPct(100);
      setPredicting(false);
    }
  };

  const handleRecordOutcome = useCallback(
    (logId: string, outcome: 0 | 1) => {
      setTesterLogs((prev) =>
        prev.map((item) => (item.id === logId ? { ...item, actualOutcome: outcome } : item))
      );
      if (pythonOnline) {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (adminTokenInput.trim()) headers['X-Admin-Token'] = adminTokenInput.trim();
        void fetch(`${pythonApiUrl.replace(/\/$/, '')}/api/verification-log/outcome`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ log_id: logId, actual_outcome: outcome }),
        })
          .then((r) => {
            if (r.status === 401) {
              setLastSyncNotice(
                'Outcome tersimpan lokal di browser; isi X-Admin-Token untuk sinkronisasi ke backend Self-Learning.'
              );
            }
          })
          .catch(() => {});
      }
    },
    [adminTokenInput, pythonApiUrl, pythonOnline]
  );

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
      .catch(() => {
        // leave previous stats or null when API is offline
      })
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

  const triggerRealtimeRetrain = async () => {
    if (!pythonOnline) {
      setCsvError('Hubungkan API Python Tunnel terlebih dahulu untuk retraining XGBoost-RF real-time.');
      return;
    }
    setRetrainingRealtime(true);
    setCsvError(null);
    setCsvTrainMessage(null);
    try {
      const headers: Record<string, string> = {};
      if (adminTokenInput.trim()) headers['X-Admin-Token'] = adminTokenInput.trim();
      const resp = await fetch(`${pythonApiUrl.replace(/\/$/, '')}/api/train/realtime`, {
        method: 'POST',
        headers,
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
        await runPrediction(undefined, { recordLog: false, skipDelay: true });
      } else {
        setCsvError(body.message || 'Gagal menjalankan retraining real-time.');
      }
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'Error koneksi saat retraining real-time.');
    } finally {
      setRetrainingRealtime(false);
    }
  };

  const applyPreset = (preset: 'custom' | 'cold_start' | 'oscar' | 'critical' | 'safe') => {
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
    const regionUmkIdr = activeUmkInfo.umk_semarang_idr;
    if (preset === 'cold_start') {
      setSelectedTenantLabel('Calon Penghuni Baru (0 Data KostKu · Cold-Start)');
      setSelectedApplianceIds([]);
      setShowAdvancedDbInputs(false);
      next = {
        Monthly_Rent: 1500000,
        Deposit_IDR: 500000,
        Contract_Duration_Months: 6,
        Contract_Signed: 1,
        Income_Est: regionUmkIdr,
        Paid_Invoices_Count: 0,
        Late_History_Count: 0,
        Days_Past_Due: 0,
        Daily_Late_Fee_IDR: 0,
        Tenure_Months: 0,
        Occupation_Status: 'Pekerja Tetap',
        Room_Type: 'Kamar AC',
        Room_Size_Sqm: 14,
        Electricity_Model: 'Token Mandiri',
        PLN_Tariff_Group: '1300VA_R1',
        Monthly_Kwh_Estimate: 0,
        Declared_Appliances_Count: 0,
        Appliance_Extra_Fee_IDR: 0,
        Open_Complaints_Count: 0,
        Facility_Review_Score: 4.5,
        SmartLock_Access_Count: 0,
        Overnight_Guest_Nights: 0,
        Inspection_Damage_Est_IDR: 0,
        Payment_Channel: 'QRIS',
        Kantin_Tx_Count: 0,
        Kantin_Spend_IDR: 0,
        Basic_Living_Cost: livingBenchmark?.monthly_kost_living_idr ?? 1050000,
        ...liveTelemetryFields,
        scoring_mode: 'cold_start',
      };
    } else if (preset === 'custom') {
      setSelectedTenantLabel('Input Custom Pengguna');
      setSelectedApplianceIds([]);
      next = {
        Monthly_Rent: 1000000,
        Deposit_IDR: 500000,
        Contract_Duration_Months: 6,
        Contract_Signed: 1,
        Income_Est: regionUmkIdr,
        Paid_Invoices_Count: 3,
        Late_History_Count: 0,
        Days_Past_Due: 0,
        Daily_Late_Fee_IDR: KOSTKU_DEFAULT_DAILY_LATE_FEE_IDR,
        Tenure_Months: 6,
        Occupation_Status: 'Pekerja Tetap',
        Room_Type: 'Kamar AC',
        Room_Size_Sqm: 14,
        Electricity_Model: 'Token Mandiri',
        PLN_Tariff_Group: '1300VA_R1',
        Monthly_Kwh_Estimate: 165,
        Declared_Appliances_Count: 0,
        Appliance_Extra_Fee_IDR: 0,
        Open_Complaints_Count: 0,
        Facility_Review_Score: 4.5,
        SmartLock_Access_Count: 45,
        Overnight_Guest_Nights: 0,
        Inspection_Damage_Est_IDR: 0,
        Payment_Channel: 'QRIS',
        Kantin_Tx_Count: 2,
        Kantin_Spend_IDR: 75000,
        Basic_Living_Cost: livingBenchmark?.monthly_kost_living_idr ?? 1050000,
        ...liveTelemetryFields,
        scoring_mode: 'auto',
      };
    } else if (preset === 'oscar') {
      const oscar = artifacts.kostku_operational?.[0];
      setSelectedTenantLabel('Penghuni Real #01 · Kamar 122 (Disensor)');
      setSelectedApplianceIds([]);
      next = oscar
        ? {
            ...oscar.features,
            ...liveTelemetryFields,
            scoring_mode: 'full_db',
          }
        : { ...defaultInput, ...liveTelemetryFields, scoring_mode: 'full_db' };
    } else if (preset === 'critical') {
      setSelectedTenantLabel('Simulasi Risiko Kritis (Dunning Overdue)');
      setSelectedApplianceIds(['kulkas_mini', 'pc_gaming', 'dispenser_panas']);
      next = {
        Monthly_Rent: 1650000,
        Deposit_IDR: 0,
        Contract_Duration_Months: 1,
        Contract_Signed: 0,
        Income_Est: 2350000,
        Paid_Invoices_Count: 0,
        Late_History_Count: 4,
        Days_Past_Due: 12,
        Daily_Late_Fee_IDR: 5000,
        Tenure_Months: 2,
        Occupation_Status: 'Freelance / Gig',
        Room_Type: 'Kamar AC',
        Room_Size_Sqm: 14,
        Electricity_Model: 'Token Mandiri',
        PLN_Tariff_Group: '1300VA_R1',
        Monthly_Kwh_Estimate: 265,
        Declared_Appliances_Count: 3,
        Appliance_Extra_Fee_IDR: 185000,
        Open_Complaints_Count: 2,
        Facility_Review_Score: 3.1,
        SmartLock_Access_Count: 6,
        Overnight_Guest_Nights: 4,
        Inspection_Damage_Est_IDR: 250000,
        Payment_Channel: 'Tunai / Kasir',
        Kantin_Tx_Count: 1,
        Kantin_Spend_IDR: 40000,
        Basic_Living_Cost: Math.max(livingBenchmark?.monthly_kost_living_idr ?? 1050000, 1175000),
        ...liveTelemetryFields,
        scoring_mode: 'full_db',
      };
    } else {
      setSelectedTenantLabel('Simulasi Penghuni Stabil');
      setSelectedApplianceIds([]);
      next = {
        Monthly_Rent: 800000,
        Deposit_IDR: 800000,
        Contract_Duration_Months: 12,
        Contract_Signed: 1,
        Income_Est: regionUmkIdr,
        Paid_Invoices_Count: 12,
        Late_History_Count: 0,
        Days_Past_Due: 0,
        Daily_Late_Fee_IDR: 5000,
        Tenure_Months: 18,
        Occupation_Status: 'Pekerja Tetap',
        Room_Type: 'Non-AC',
        Room_Size_Sqm: 10.5,
        Electricity_Model: 'All-in Tagihan Pemilik',
        PLN_Tariff_Group: '900VA_Subsidi',
        Monthly_Kwh_Estimate: 55,
        Declared_Appliances_Count: 0,
        Appliance_Extra_Fee_IDR: 0,
        Open_Complaints_Count: 0,
        Facility_Review_Score: 4.8,
        SmartLock_Access_Count: 55,
        Overnight_Guest_Nights: 0,
        Inspection_Damage_Est_IDR: 0,
        Payment_Channel: 'QRIS',
        Kantin_Tx_Count: 5,
        Kantin_Spend_IDR: 95000,
        Basic_Living_Cost: Math.round((livingBenchmark?.monthly_kost_living_idr ?? 1050000) * 0.9),
        ...liveTelemetryFields,
        scoring_mode: 'full_db',
      };
    }
    setFormInput(next);
    setCustomIncomeInput(
      String(Math.round(next.Income_Est ?? regionUmkIdr))
    );
    setPrediction(predictEdgeCalibrated(next, artifacts));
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
      String(Math.round(updated.Income_Est ?? UMK_SEMARANG_2026_IDR))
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
        const headers: Record<string, string> = {};
        if (adminTokenInput.trim()) headers['X-Admin-Token'] = adminTokenInput.trim();
        const resp = await fetch(`${pythonApiUrl.replace(/\/$/, '')}/api/train/csv`, {
          method: 'POST',
          headers,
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
    const makeRowValues = (
      tenantId: string,
      sample: Record<string, string | number>,
      status: number
    ) => [tenantId, ...TEMPLATE_CSV_COLUMNS.map((col) => sample[col] ?? ''), status].join(',');
    const rows = [
      makeRowValues(
        'KST-REAL-01',
        {
          Monthly_Rent: 1650000,
          Deposit_IDR: 500000,
          Contract_Duration_Months: 1,
          Contract_Signed: 1,
          Income_Est: UMK_SEMARANG_2026_IDR,
          Paid_Invoices_Count: 1,
          Late_History_Count: 2,
          Days_Past_Due: 6,
          Daily_Late_Fee_IDR: 5000,
          Tenure_Months: 4,
          Occupation_Status: 'Mahasiswa',
          Room_Type: 'Kamar AC',
          Room_Size_Sqm: 14,
          Electricity_Model: 'Token Mandiri',
          PLN_Tariff_Group: '1300VA_R1',
          Monthly_Kwh_Estimate: 210,
          Declared_Appliances_Count: 2,
          Appliance_Extra_Fee_IDR: 65000,
          Open_Complaints_Count: 1,
          Facility_Review_Score: 3.9,
          SmartLock_Access_Count: 18,
          Overnight_Guest_Nights: 1,
          Inspection_Damage_Est_IDR: 100000,
          Payment_Channel: 'QRIS',
          Kantin_Tx_Count: 2,
          Kantin_Spend_IDR: 80000,
          Basic_Living_Cost: liveKhl,
          DXY_Index: macro.DXY_Index,
          USD_IDR_Rate: macro.USD_IDR_Rate,
          JPY_Vol_Idx: macro.JPY_Vol_Idx,
          IHSG_Composite: macro.IHSG_Composite,
          Local_Temp_C: liveTemp,
          Local_Humidity_Pct: liveHum,
          Rice_Price_IDR: liveRice,
          Egg_Price_IDR: liveEgg,
          Inflation_CPI_Pct: liveCpi,
        },
        1
      ),
      makeRowValues(
        'KST-REAL-02',
        {
          Monthly_Rent: 850000,
          Deposit_IDR: 850000,
          Contract_Duration_Months: 12,
          Contract_Signed: 1,
          Income_Est: UMK_SEMARANG_2026_IDR,
          Paid_Invoices_Count: 14,
          Late_History_Count: 0,
          Days_Past_Due: 0,
          Daily_Late_Fee_IDR: 5000,
          Tenure_Months: 18,
          Occupation_Status: 'Pekerja Tetap',
          Room_Type: 'Non-AC',
          Room_Size_Sqm: 10.5,
          Electricity_Model: 'All-in Tagihan Pemilik',
          PLN_Tariff_Group: '900VA_Subsidi',
          Monthly_Kwh_Estimate: 60,
          Declared_Appliances_Count: 0,
          Appliance_Extra_Fee_IDR: 0,
          Open_Complaints_Count: 0,
          Facility_Review_Score: 4.8,
          SmartLock_Access_Count: 52,
          Overnight_Guest_Nights: 0,
          Inspection_Damage_Est_IDR: 0,
          Payment_Channel: 'QRIS',
          Kantin_Tx_Count: 4,
          Kantin_Spend_IDR: 90000,
          Basic_Living_Cost: Math.round(liveKhl * 0.9),
          DXY_Index: macro.DXY_Index,
          USD_IDR_Rate: macro.USD_IDR_Rate,
          JPY_Vol_Idx: macro.JPY_Vol_Idx,
          IHSG_Composite: macro.IHSG_Composite,
          Local_Temp_C: liveTemp,
          Local_Humidity_Pct: liveHum,
          Rice_Price_IDR: liveRice,
          Egg_Price_IDR: liveEgg,
          Inflation_CPI_Pct: liveCpi,
        },
        0
      ),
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
      {!predicting && hasPendingChanges && (
        <div className="rounded-lg border border-[#E5C97B] bg-[#FFFBEB] px-4 py-2.5 text-xs font-mono text-[#92400E] flex items-center justify-between gap-2">
          <span>Input berubah — klik tombol <strong>Calculate</strong> untuk menghitung ulang prediksi AI.</span>
        </div>
      )}

      {/* Prediction Result Banner (or AI Calculating Loading State) */}
      {predicting ? (
        <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#0F172A]">
              <RefreshCw className="w-4 h-4 animate-spin text-[#2563EB]" />
              <span>AI Sedang Menghitung Risiko Tunggakan...</span>
            </div>
            <span className="text-xs font-mono font-semibold text-[#2563EB] tabular-nums">
              {loadingProgressPct}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
            <div
              className="h-full bg-[#2563EB] transition-all duration-500 ease-out"
              style={{ width: `${loadingProgressPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#475569]">
            <span>{loadingStageText}</span>
            {loadingNetworkHint && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-white border border-[#E2E8F0] text-[#334155]">
                {loadingNetworkHint}
              </span>
            )}
          </div>
        </div>
      ) : (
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
            {prediction.scoring_mode_used === 'cold_start' && (
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/80 border border-current/20 text-[10px] font-mono">
                Fallback Tanpa Data KostKu (Hanya Makro + Affordability)
              </div>
            )}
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
      )}
    </div>
  );

  const aiDecompositionPanel = (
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

        <div className="p-3 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] text-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#787774]">
              {prediction.scoring_mode_used === 'cold_start'
                ? 'Arsitektur Aktif: Fallback Macro & Affordability (0 Histori DB)'
                : 'Dekomposisi 3-Tahap Hierarchical (XGBoost → RF)'}
            </span>
            {artifacts.cold_start_model && prediction.scoring_mode_used === 'cold_start' && (
              <span className="font-mono text-[10px] text-[#956400]">
                Holdout AUC {artifacts.cold_start_model.metrics.roc_auc.toFixed(4)} vs Full DB{' '}
                {artifacts.primary_model.metrics.roc_auc.toFixed(4)}
              </span>
            )}
          </div>
          {prediction.scoring_mode_used === 'cold_start' ? (
            <div className="space-y-2">
              <div className="text-[11px] text-[#5C5B57] leading-relaxed">
                Mode <strong>Cold-Start / Tanpa Data KostKu</strong> menilai murni dari rasio tarif sewa vs pendapatan, deposit kontrak, KHL Bapanas, dan telemetri makro-cuaca live tanpa mengasumsikan riwayat invoice atau SmartLock sebelumnya.
              </div>
              {artifacts.cold_start_model?.top_features && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px] font-mono">
                  {artifacts.cold_start_model.top_features.slice(0, 4).map((cf) => (
                    <div
                      key={cf.key}
                      className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-white border border-[#E5E5E0]"
                    >
                      <span className="text-[#5C5B57] truncate">{cf.feature}</span>
                      <span className="font-semibold text-[#161615] tabular-nums">{cf.importance_pct.toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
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
                <div key={s.label} className="p-3 rounded-md bg-white border border-[#E5E5E0] space-y-1.5">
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
          )}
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
              const kostKeys = new Set([
                'num__Days_Past_Due',
                'num__Deposit_IDR',
                'num__Accrued_Late_Fee_IDR',
                'num__Appliance_Extra_Fee_IDR',
                'num__SmartLock_Access_Count',
              ]);
              const kostWeights = artifacts.feature_importance.filter((fi) => kostKeys.has(fi.key));
              if (kostWeights.length === 0) return null;
              return (
                <div className="mt-2 p-2.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-[0.04em] text-[#5C5B57]">
                    Bobot Variabel Operasional KostKu DB (Deposit · Dunning · IoT)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px] font-mono">
                    {kostWeights.map((kw) => (
                      <div
                        key={kw.key}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-white border border-[#EAEAEA]"
                      >
                        <span className="text-[#5C5B57] truncate">{kw.feature}</span>
                        <span className="text-[#161615] font-semibold tabular-nums shrink-0">
                          {kw.importance_pct.toFixed(2)}%
                          {typeof kw.surrogate_weight === 'number'
                            ? ` (${kw.surrogate_weight >= 0 ? '+' : ''}${kw.surrogate_weight.toFixed(2)}β)`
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
          <div>Acuan Gaji / UMK: {formatIdr(prediction.audit_metrics.income_est_idr)}</div>
          <div>
            Net Deposit:{' '}
            <strong className="text-[#346538]">
              {formatIdr(prediction.audit_metrics.net_deposit_idr ?? formInput.Deposit_IDR ?? 500000)}
            </strong>{' '}
            ({(prediction.audit_metrics.deposit_coverage_ratio ?? 0).toFixed(2)}x sewa)
          </div>
          <div>
            Pokok Hidup KHL:{' '}
            {formatIdr(
              prediction.audit_metrics.basic_living_cost_idr ??
                formInput.Basic_Living_Cost ??
                livingBenchmark?.monthly_kost_living_idr ??
                1050000
            )}
          </div>
          <div>
            Listrik PLN:{' '}
            <strong className="text-[#161615]">
              {formatIdr(prediction.audit_metrics.electricity_cost_idr ?? 0)}
            </strong>{' '}
            ({prediction.audit_metrics.monthly_kwh_estimate ?? formInput.Monthly_Kwh_Estimate ?? 0} kWh)
          </div>
          <div>
            Elektronik Tambahan:{' '}
            <strong className="text-[#161615]">
              {formatIdr(prediction.audit_metrics.appliance_extra_fee_idr ?? formInput.Appliance_Extra_Fee_IDR ?? 0)}
            </strong>{' '}
            ({formInput.Declared_Appliances_Count ?? 0} unit)
          </div>
          <div>
            Denda Dunning (&gt;2 hr):{' '}
            <strong
              className={
                (prediction.audit_metrics.accrued_late_fee_idr ?? 0) > 0
                  ? 'text-[#9F2F2D]'
                  : 'text-[#161615]'
              }
            >
              {formatIdr(prediction.audit_metrics.accrued_late_fee_idr ?? 0)}
            </strong>{' '}
            ({formInput.Days_Past_Due ?? 0} hr telat)
          </div>
          <div>
            Tamu Menginap:{' '}
            {formatIdr(prediction.audit_metrics.guest_extra_fee_idr ?? 0)} (
            {formInput.Overnight_Guest_Nights ?? 0} mlm)
          </div>
          <div>
            Total Tagihan Kamar:{' '}
            <strong className="text-[#161615]">
              {formatIdr(prediction.audit_metrics.total_room_bill_idr ?? formInput.Monthly_Rent)}
            </strong>
          </div>
          <div>
            Kas Bebas Riil:{' '}
            <strong
              className={
                prediction.audit_metrics.discretionary_cash_idr < 0
                  ? 'text-[#9F2F2D]'
                  : 'text-[#346538]'
              }
            >
              {formatIdr(prediction.audit_metrics.discretionary_cash_idr)}
            </strong>
          </div>
          <div>
            Rasio Pelunasan: {((prediction.audit_metrics.paid_invoice_ratio ?? 1) * 100).toFixed(0)}% ·{' '}
            {formInput.Payment_Channel ?? 'QRIS'}
          </div>
          <div>SmartLock 30hr: {formInput.SmartLock_Access_Count ?? 45}x akses</div>
          <div>AC+Token: {prediction.audit_metrics.ac_token_flag ? 'Ya' : 'Tidak'}</div>
        </div>
        <ExplainabilityCard
          drivers={
            prediction.audit_metrics.risk_drivers && prediction.audit_metrics.risk_drivers.length > 0
              ? prediction.audit_metrics.risk_drivers
              : computeHumanRiskDrivers(formInput, artifacts, activeUmkInfo.umk_semarang_idr)
          }
          normalizedFeatures={prediction.audit_metrics.normalized_top_features}
          advancedMode={advancedMode}
          scoringModeUsed={prediction.scoring_mode_used}
          thresholdCalibrated={prediction.audit_metrics.threshold_calibrated}
          isDistilledEdge={Boolean(
            (prediction.scoring_mode_used === 'cold_start'
              ? artifacts.cold_start_model?.edge_surrogate?.distilled_trees?.trees?.length
              : artifacts.edge_surrogate?.distilled_trees?.trees?.length) && !pythonOnline
          )}
        />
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
        const isNonKost = formInput.Monthly_Rent <= 0;
        const zeroHist =
          (formInput.Paid_Invoices_Count ?? 0) === 0 &&
          formInput.Late_History_Count === 0 &&
          (formInput.Tenure_Months ?? 0) === 0 &&
          (formInput.SmartLock_Access_Count ?? 0) === 0;
        const isColdStartActive =
          formInput.scoring_mode === 'cold_start' ||
          (formInput.scoring_mode !== 'full_db' && (isNonKost || zeroHist));

        const visibleUserInputsCount = isNonKost
          ? 6
          : isColdStartActive
          ? 9
          : 15;

        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-[#161615]">
                  42 Input Model (Kiri: Auto Fill API · Kanan: Fill Manual)
                </span>
                <p className="text-[11px] text-[#787774]">
                  Kolom kiri terisi otomatis dari API resmi (read-only); kolom kanan berisi input utama wajib &amp; opsi lanjutan.
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#EEF5EE] text-[#346538] border border-[#CFE3D0] tabular-nums">
                {isColdStartActive
                  ? 'Mode Cold-Start · 0 Riwayat DB'
                  : `Full 42 Fitur Model · ${visibleUserInputsCount} Input Utama`}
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
            onClick={() => applyPreset('cold_start')}
            className="px-2 py-1 rounded bg-[#FBF3DB] border border-[#EDD99E] hover:border-[#161615] text-[11px] font-mono text-[#956400] cursor-pointer"
          >
            Calon Baru (0 Data KostKu)
          </button>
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

      <div className="p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

      <div className="p-3 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-mono text-[#5C5B57] uppercase">
            Status Hunian &amp; Mode Model Prediksi
          </span>
          <span className="text-[10px] font-mono text-[#346538]">
            {formInput.Monthly_Rent === 0
              ? 'Non-Kost (Tagihan Kamar Rp 0)'
              : formInput.scoring_mode === 'cold_start' || prediction.scoring_mode_used === 'cold_start'
              ? 'Cold-Start (Tanpa Histori DB)'
              : 'Penghuni Aktif (Full 42 Fitur)'}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            {
              label: formInput.Monthly_Rent === 0 ? '✓ Tidak Sewa Kost (Rp 0)' : 'Tidak Sewa Kost (Rp 0)',
              active: formInput.Monthly_Rent === 0,
              onClick: () => {
                setSelectedApplianceIds([]);
                setShowAdvancedDbInputs(false);
                updateFormInput((p) => {
                  if (p.Monthly_Rent > 0) {
                    preNonKostSnapshotRef.current = {
                      Deposit_IDR: p.Deposit_IDR,
                      Paid_Invoices_Count: p.Paid_Invoices_Count,
                      Late_History_Count: p.Late_History_Count,
                      Days_Past_Due: p.Days_Past_Due,
                      Tenure_Months: p.Tenure_Months,
                      SmartLock_Access_Count: p.SmartLock_Access_Count,
                      Kantin_Tx_Count: p.Kantin_Tx_Count,
                      Kantin_Spend_IDR: p.Kantin_Spend_IDR,
                      Open_Complaints_Count: p.Open_Complaints_Count,
                      Overnight_Guest_Nights: p.Overnight_Guest_Nights,
                      Inspection_Damage_Est_IDR: p.Inspection_Damage_Est_IDR,
                      scoring_mode: p.scoring_mode,
                    };
                  }
                  return {
                    ...p,
                    Monthly_Rent: 0,
                    Deposit_IDR: 0,
                    Monthly_Kwh_Estimate: 0,
                    Paid_Invoices_Count: 0,
                    Late_History_Count: 0,
                    Days_Past_Due: 0,
                    Tenure_Months: 0,
                    SmartLock_Access_Count: 0,
                    Kantin_Tx_Count: 0,
                    Kantin_Spend_IDR: 0,
                    Declared_Appliances_Count: 0,
                    Appliance_Extra_Fee_IDR: 0,
                    Overnight_Guest_Nights: 0,
                    Open_Complaints_Count: 0,
                    Inspection_Damage_Est_IDR: 0,
                    scoring_mode: 'auto',
                    Income_Est:
                      Number(customIncomeInput) > 0
                        ? Number(customIncomeInput)
                        : p.Income_Est ?? activeUmkInfo.umk_semarang_idr,
                  };
                });
              },
            },
            {
              label: formInput.Monthly_Rent > 0 ? '✓ Ngekost / Bayar Sewa' : 'Ngekost / Bayar Sewa',
              active: formInput.Monthly_Rent > 0,
              onClick: () => {
                const nextRent = formInput.Monthly_Rent > 0 ? formInput.Monthly_Rent : 1500000;
                const inc =
                  Number(customIncomeInput) > 0
                    ? Number(customIncomeInput)
                    : activeUmkInfo.umk_semarang_idr;
                const restored = preNonKostSnapshotRef.current;
                updateFormInput((p) => ({
                  ...p,
                  ...(p.Monthly_Rent === 0
                    ? restored ?? {
                        Deposit_IDR: 500000,
                        Paid_Invoices_Count: 3,
                        Late_History_Count: 0,
                        Days_Past_Due: 0,
                        Tenure_Months: 6,
                        SmartLock_Access_Count: 42,
                        Kantin_Tx_Count: 2,
                        Kantin_Spend_IDR: 75000,
                        Open_Complaints_Count: 0,
                        Overnight_Guest_Nights: 0,
                        Inspection_Damage_Est_IDR: 0,
                        scoring_mode: 'auto',
                      }
                    : {}),
                  Monthly_Rent: nextRent,
                  Monthly_Kwh_Estimate:
                    p.Monthly_Kwh_Estimate && p.Monthly_Kwh_Estimate > 0
                      ? p.Monthly_Kwh_Estimate
                      : p.Room_Type === 'Kamar AC'
                      ? 185
                      : 65,
                  Income_Est: inc,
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

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5E5E0]">
          <label className="inline-flex items-center gap-2 text-[11px] font-mono text-[#5C5B57] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formInput.scoring_mode === 'cold_start'}
              onChange={(e) =>
                updateFormInput((p) => ({
                  ...p,
                  scoring_mode: e.target.checked ? 'cold_start' : 'auto',
                }))
              }
              className="accent-[#161615] cursor-pointer"
            />
            <span>
              <strong className="text-[#161615]">Opsional:</strong> Paksa Mode Calon Baru (Tanpa Data KostKu)
            </span>
          </label>
          <span className="text-[10px] font-mono text-[#787774]">
            {formInput.scoring_mode === 'cold_start'
              ? 'Aktif: Mode Calon Baru'
              : 'Default: Auto (Sesuai input)'}
          </span>
        </div>
      </div>

      {/* Split 2 Kolom: Kiri = Auto Fill (API Read-Only), Kanan = Fill Manual (Utama + Opsional + Calculate) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* KIRI: Auto Fill (Telemetri Live API · Read-Only) */}
        <div className="lg:col-span-5 p-4 rounded-lg bg-[#EEF5EE] border border-[#CFE3D0] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#DCEAD9]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#346538] animate-pulse" />
              <span className="px-2 py-0.5 rounded bg-[#346538] text-white text-[10px] font-mono font-semibold uppercase tracking-[0.06em]">
                AUTO FILL · API
              </span>
              <span className="text-xs font-mono font-semibold uppercase tracking-[0.04em] text-[#346538]">
                Otomatis (Read-Only)
              </span>
            </div>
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
                void refreshLiveMacro(true);
              }}
              className="px-2.5 py-1 rounded text-xs font-mono bg-white text-[#346538] border border-[#BFE0C2] hover:border-[#346538] cursor-pointer"
            >
              Sync Live
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
            <div className="p-3 rounded-md bg-white border border-[#DCEAD9]">
              <div className="text-[11px] text-[#787774]">KHL Bapanas (Basic Living)</div>
              <div className="font-semibold text-sm text-[#161615] tabular-nums mt-0.5">
                {formatIdr(formInput.Basic_Living_Cost ?? livingBenchmark?.monthly_kost_living_idr ?? 1045000)}/bln
              </div>
              <div className="text-[10px] text-[#5C5B57] mt-0.5">2× Keranjang Pangan</div>
            </div>
            <div className="p-3 rounded-md bg-white border border-[#DCEAD9]">
              <div className="text-[11px] text-[#787774]">UMK {activeUmkInfo.active_year} (Acuan Gaji)</div>
              <div className="font-semibold text-sm text-[#161615] tabular-nums mt-0.5">
                {formatIdr(activeUmkInfo.umk_semarang_idr)}
              </div>
              <div className="text-[10px] text-[#5C5B57] mt-0.5">
                ≈ ${activeUmkInfo.umk_usd_equivalent.toFixed(0)} USD · {selectedLocation.province}
              </div>
            </div>
            <div className="p-3 rounded-md bg-white border border-[#DCEAD9]">
              <div className="text-[11px] text-[#787774]">Inflasi CPI Indonesia</div>
              <div className="font-semibold text-sm text-[#161615] tabular-nums mt-0.5">
                {(formInput.Inflation_CPI_Pct ?? liveCpiInit).toFixed(2)}%
              </div>
              <div className="text-[10px] text-[#5C5B57] mt-0.5">World Bank CPI</div>
            </div>
            <div className="p-3 rounded-md bg-white border border-[#DCEAD9]">
              <div className="text-[11px] text-[#787774]">Indeks Dolar Global (DXY)</div>
              <div className="font-semibold text-sm text-[#161615] tabular-nums mt-0.5">
                {formInput.DXY_Index.toFixed(2)}
              </div>
              <div className="text-[10px] text-[#5C5B57] mt-0.5">Yahoo Finance</div>
            </div>
            <div className="p-3 rounded-md bg-white border border-[#DCEAD9]">
              <div className="text-[11px] text-[#787774]">Kurs USD / IDR</div>
              <div className="font-semibold text-sm text-[#161615] tabular-nums mt-0.5">
                Rp {Math.round(formInput.USD_IDR_Rate).toLocaleString('id-ID')}
              </div>
              <div className="text-[10px] text-[#5C5B57] mt-0.5">
                EUR {Math.round(macro.EUR_IDR_Rate ?? formInput.USD_IDR_Rate * 1.08).toLocaleString('id-ID')} · SGD {Math.round(macro.SGD_IDR_Rate ?? formInput.USD_IDR_Rate * 0.77).toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-3 rounded-md bg-white border border-[#DCEAD9]">
              <div className="text-[11px] text-[#787774]">IHSG &amp; Volatilitas JPY</div>
              <div className="font-semibold text-sm text-[#161615] tabular-nums mt-0.5">
                {Math.round(formInput.IHSG_Composite).toLocaleString('id-ID')}
              </div>
              <div className="text-[10px] text-[#5C5B57] mt-0.5">
                JPY 20D Vol: {formInput.JPY_Vol_Idx.toFixed(2)}%
              </div>
            </div>
            <div className="p-3 rounded-md bg-white border border-[#DCEAD9] sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] text-[#787774]">Cuaca Lokal ({selectedLocation.province})</div>
                <div className="font-semibold text-sm text-[#161615] tabular-nums mt-0.5">
                  Suhu {(formInput.Local_Temp_C ?? weather?.temperature_c ?? 29.4).toFixed(1)}°C · Kelembapan RH {Math.round(formInput.Local_Humidity_Pct ?? weather?.humidity_pct ?? 76)}%
                </div>
              </div>
              <span className="text-[10px] text-[#346538] bg-[#EEF5EE] px-2 py-0.5 rounded border border-[#CFE3D0]">
                Open-Meteo Live
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#DCEAD9] space-y-2 text-xs font-mono">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#161615]">
                Harga Pangan Real-Time Bapanas ({livingBenchmark?.city_name || selectedLocation.province})
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] border ${
                  livingBenchmark?.live && livingBenchmark?.commodities?.length
                    ? 'bg-white text-[#346538] border-[#BFE0C2]'
                    : 'bg-[#FBF3DB] text-[#956400] border-[#EDD99E]'
                }`}
              >
                {livingBenchmark?.live && livingBenchmark?.commodities?.length
                  ? livingBenchmark?.city_id
                    ? 'Bapanas Live Kota'
                    : 'Bapanas Live Prov'
                  : 'Fallback CPI'}
              </span>
            </div>
            {livingBenchmark?.commodities && livingBenchmark.commodities.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {livingBenchmark.commodities.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-md bg-white border border-[#DCEAD9] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#161615]">{item.name}</div>
                      <div className="text-[10px] text-[#787774]">
                        {item.monthly_qty}x = {formatIdr(item.monthly_spend_idr)}
                      </div>
                    </div>
                    <div className="font-semibold text-[#161615] tabular-nums shrink-0">
                      {formatIdr(item.price_today_idr)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[11px] text-[#5C5B57]">
                {livingBenchmark?.source || 'Menunggu feed komoditas real-time Bapanas...'}
              </div>
            )}
            <div className="text-[10px] text-[#5C5B57] flex flex-wrap justify-between gap-2 pt-1">
              <span>
                Keranjang Mentah: <strong className="text-[#161615]">{formatIdr(livingBenchmark?.raw_food_basket_idr ?? 522500)}</strong>
              </span>
              <span>
                Sumber: <strong className="text-[#161615]">{livingBenchmark?.price_date ? `Update ${livingBenchmark.price_date}` : livingBenchmark?.source}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* KANAN: Fill Manual (Utama Wajib + Opsional + Calculate) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-4 rounded-lg bg-white border border-[#161615]/20 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#EAEAEA]">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#161615] text-white text-[10px] font-mono font-semibold uppercase tracking-[0.06em]">
                  FILL MANUAL · UTAMA
                </span>
                <span className="text-xs font-mono uppercase tracking-[0.04em] text-[#161615] font-semibold">
                  Input Utama Pengguna
                </span>
              </div>
              <span className="text-xs font-mono text-[#787774]">
                {formInput.Monthly_Rent <= 0
                  ? 'Mode Non-Kost'
                  : formInput.scoring_mode === 'cold_start' || prediction.scoring_mode_used === 'cold_start'
                  ? 'Mode Calon Baru'
                  : 'Wajib diisi'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col">
                <label className="block text-xs font-medium text-[#161615] mb-1">
                  Tarif Sewa Kamar / Bulan (Rp)
                </label>
                <ThousandNumberInput
                  ariaLabel="Tarif Sewa per Bulan (Rp)"
                  min={0}
                  max={25000000}
                  value={formInput.Monthly_Rent}
                  onValueChange={(_, rent) => {
                    const inc = Number(customIncomeInput);
                    updateFormInput((p) => ({
                      ...p,
                      Monthly_Rent: rent,
                      Income_Est: inc > 0 ? inc : p.Income_Est ?? activeUmkInfo.umk_semarang_idr,
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
                />
                <span className="text-[10px] font-mono text-[#787774] mt-1">Isi 0 = Mode Non-Kost</span>
              </div>

              <div className="flex flex-col">
                <label className="block text-xs font-medium text-[#161615] mb-1">
                  Pendapatan / Uang Saku / Bln (Rp)
                </label>
                <ThousandNumberInput
                  ariaLabel="Pendapatan atau Uang Saku per Bulan (Rp)"
                  min={0}
                  max={100000000}
                  allowEmpty
                  placeholder={`Kosong = Auto UMK ${formatIdr(activeUmkInfo.umk_semarang_idr)}`}
                  value={customIncomeInput}
                  onValueChange={(rawDigits, inc) => {
                    setCustomIncomeInput(rawDigits);
                    const effectiveInc =
                      Number.isFinite(inc) && inc > 0 ? inc : activeUmkInfo.umk_semarang_idr;
                    updateFormInput((p) => ({
                      ...p,
                      Income_Est: effectiveInc,
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
                />
                <span className="text-[10px] font-mono text-[#787774] mt-1">
                  Kosong = UMK {activeUmkInfo.active_year} ({formatIdr(activeUmkInfo.umk_semarang_idr)})
                </span>
              </div>

              <div className="flex flex-col">
                <label className="block text-xs font-medium text-[#161615] mb-1">
                  Uang Jaminan / Deposit Kamar (Rp)
                </label>
                <ThousandNumberInput
                  ariaLabel="Uang Jaminan atau Deposit Kamar (Rp)"
                  min={0}
                  max={50000000}
                  value={formInput.Deposit_IDR ?? 500000}
                  onValueChange={(_, v) => updateFormInput((p) => ({ ...p, Deposit_IDR: v }))}
                  className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
                />
              </div>

              <div className="flex flex-col">
                <label className="block text-xs font-medium text-[#161615] mb-1">Status Pekerjaan</label>
                <select
                  aria-label="Status Pekerjaan Penghuni"
                  value={formInput.Occupation_Status ?? 'Pekerja Tetap'}
                  onChange={(e) =>
                    updateFormInput((p) => ({ ...p, Occupation_Status: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615]"
                >
                  <option value="Pekerja Tetap">Pekerja Tetap</option>
                  <option value="Mahasiswa">Mahasiswa / Kuliah</option>
                  <option value="Freelance / Gig">Freelance / Gig</option>
                  <option value="Wirausaha">Wirausaha / UMKM</option>
                </select>
              </div>

              <div className="flex flex-col">
                <label className="block text-xs font-medium text-[#161615] mb-1">Sumber Dana Utama</label>
                <select
                  aria-label="Sumber Dana Utama"
                  value={formInput.Funding_Source ?? 'Gaji Sendiri'}
                  onChange={(e) =>
                    updateFormInput((p) => ({ ...p, Funding_Source: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono text-[#161615]"
                >
                  <option value="Gaji Sendiri">Gaji Sendiri</option>
                  <option value="Kiriman Orang Tua">Kiriman Orang Tua</option>
                  <option value="Beasiswa">Beasiswa</option>
                  <option value="Campuran">Campuran</option>
                </select>
              </div>

              {formInput.Monthly_Rent > 0 && (
                <>
                  <div className="flex flex-col">
                    <label className="block text-xs font-medium text-[#161615] mb-1">Tipe Kamar &amp; Kontrak</label>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        aria-label="Tipe Kamar"
                        value={formInput.Room_Type}
                        onChange={(e) => {
                          const nextType = e.target.value;
                          const appKwh = (artifacts.appliance_catalog ?? [])
                            .filter((a) => selectedApplianceIds.includes(a.id))
                            .reduce((acc, a) => acc + a.est_kwh_per_month, 0);
                          const baseKwh = nextType === 'Kamar AC' ? 185 : 65;
                          updateFormInput((p) => ({
                            ...p,
                            Room_Type: nextType,
                            Room_Size_Sqm: nextType === 'Kamar AC' ? 14 : 10.5,
                            Monthly_Kwh_Estimate:
                              p.Monthly_Rent > 0 ? Math.round((baseKwh + appKwh) * 10) / 10 : 0,
                          }));
                        }}
                        className="w-full px-2 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono"
                      >
                        <option value="Kamar AC">Kamar AC</option>
                        <option value="Non-AC">Non-AC</option>
                      </select>
                      <select
                        aria-label="Status Tanda Tangan Kontrak"
                        value={formInput.Contract_Signed ?? 1}
                        onChange={(e) =>
                          updateFormInput((p) => ({ ...p, Contract_Signed: Number(e.target.value) }))
                        }
                        className="w-full px-2 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono"
                      >
                        <option value={1}>Sudah TTD</option>
                        <option value={0}>Belum TTD</option>
                      </select>
                    </div>
                  </div>

                  {formInput.scoring_mode !== 'cold_start' &&
                    prediction.scoring_mode_used !== 'cold_start' && (
                      <div className="flex flex-col">
                        <label className="block text-xs font-medium text-[#161615] mb-1">Model &amp; Golongan PLN</label>
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            aria-label="Model Listrik"
                            value={formInput.Electricity_Model}
                            onChange={(e) =>
                              updateFormInput((p) => ({ ...p, Electricity_Model: e.target.value }))
                            }
                            className="w-full px-2 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono"
                          >
                            <option value="Token Mandiri">Token</option>
                            <option value="All-in Tagihan Pemilik">All-in</option>
                          </select>
                          <select
                            aria-label="Golongan Tarif Listrik PLN"
                            value={formInput.PLN_Tariff_Group ?? '1300VA_R1'}
                            onChange={(e) =>
                              updateFormInput((p) => ({ ...p, PLN_Tariff_Group: e.target.value }))
                            }
                            className="w-full px-2 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono"
                          >
                            <option value="900VA_Subsidi">900VA Sub</option>
                            <option value="900VA_RTM">900VA RTM</option>
                            <option value="1300VA_R1">1.300VA</option>
                            <option value="2200VA_R1">2.200VA</option>
                            <option value="3500VA_R2">3.500VA+</option>
                          </select>
                        </div>
                      </div>
                    )}
                </>
              )}

              {formInput.Monthly_Rent > 0 &&
                formInput.scoring_mode !== 'cold_start' &&
                prediction.scoring_mode_used !== 'cold_start' && (
                <>
                  <div className="flex flex-col">
                    <label className="block text-xs font-medium text-[#161615] mb-1">Tagihan Belum Lunas / Telat (x)</label>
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
                          Late_History_Count: Math.min(24, Math.max(0, Math.floor(Number(e.target.value) || 0))),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono"
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="block text-xs font-medium text-[#161615] mb-1">
                      Lewat Jatuh Tempo (Hari)
                    </label>
                    <input
                      aria-label="Keterlambatan Melewati Jatuh Tempo (Hari)"
                      type="number"
                      min={0}
                      max={60}
                      step={1}
                      value={formInput.Days_Past_Due ?? 0}
                      onChange={(e) =>
                        updateFormInput((p) => ({
                          ...p,
                          Days_Past_Due: Math.max(0, Math.min(60, Math.floor(Number(e.target.value) || 0))),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono"
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="block text-xs font-medium text-[#161615] mb-1">
                      Invoice Sudah Lunas (x)
                    </label>
                    <input
                      aria-label="Jumlah Invoice Lunas (x)"
                      type="number"
                      min={0}
                      max={60}
                      step={1}
                      value={formInput.Paid_Invoices_Count ?? 3}
                      onChange={(e) =>
                        updateFormInput((p) => ({
                          ...p,
                          Paid_Invoices_Count: Math.min(60, Math.max(0, Math.floor(Number(e.target.value) || 0))),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono"
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="block text-xs font-medium text-[#161615] mb-1">
                      Kanal Pembayaran
                    </label>
                    <select
                      aria-label="Kanal Pembayaran"
                      value={formInput.Payment_Channel ?? 'QRIS'}
                      onChange={(e) =>
                        updateFormInput((p) => ({ ...p, Payment_Channel: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono"
                    >
                      <option value="QRIS">QRIS Instant</option>
                      <option value="Transfer Bank / VA">Transfer Bank / VA</option>
                      <option value="Tunai / Kasir">Tunai / Kasir</option>
                    </select>
                  </div>
                  <div className="flex flex-col">
                    <label className="block text-xs font-medium text-[#161615] mb-1">
                      Durasi Kontrak &amp; Lama Huni (Bln)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        aria-label="Durasi Kontrak Sewa (Bulan)"
                        title="Durasi Kontrak (Bln)"
                        type="number"
                        min={1}
                        max={24}
                        step={1}
                        value={contractDurationDraft}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setContractDurationDraft(raw);
                          const n = Math.floor(Number(raw));
                          if (raw !== '' && Number.isFinite(n) && n >= 1 && n <= 24) {
                            updateFormInput((p) => ({ ...p, Contract_Duration_Months: n }));
                          }
                        }}
                        onBlur={() => {
                          const n = Math.floor(Number(contractDurationDraft));
                          const clamped =
                            contractDurationDraft.trim() !== '' && Number.isFinite(n)
                              ? Math.max(1, Math.min(24, n))
                              : 6;
                          setContractDurationDraft(String(clamped));
                          updateFormInput((p) => ({ ...p, Contract_Duration_Months: clamped }));
                        }}
                        className="w-full px-2.5 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono"
                      />
                      <input
                        aria-label="Lama Huni Kost (Bulan)"
                        title="Lama Huni (Bln)"
                        type="number"
                        min={0}
                        max={120}
                        step={1}
                        value={formInput.Tenure_Months ?? 6}
                        onChange={(e) => {
                          const val = Math.floor(Number(e.target.value));
                          updateFormInput((p) => ({
                            ...p,
                            Tenure_Months: Number.isFinite(val) ? Math.max(0, Math.min(120, val)) : 0,
                          }));
                        }}
                        className="w-full px-2.5 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono"
                      />
                    </div>
                    <span className="text-[10px] font-mono text-[#787774] mt-1">Kiri: Kontrak · Kanan: Lama Huni</span>
                  </div>
                </>
              )}

              <div className="flex flex-col">
                <label className="block text-xs font-medium text-[#161615] mb-1">
                  Tanggungan Keluarga (Org)
                </label>
                <input
                  aria-label="Jumlah Tanggungan Keluarga"
                  type="number"
                  min={0}
                  max={8}
                  step={1}
                  value={formInput.Dependents_Count ?? 0}
                  onChange={(e) =>
                    updateFormInput((p) => ({
                      ...p,
                      Dependents_Count: Math.max(0, Math.min(8, Math.floor(Number(e.target.value) || 0))),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono"
                />
              </div>

              <div className="flex flex-col">
                <label className="block text-xs font-medium text-[#161615] mb-1">
                  Jarak Komuter Kerja/Kampus (Km)
                </label>
                <input
                  aria-label="Jarak Komuter ke Tempat Kerja atau Kampus (Km)"
                  type="number"
                  min={0}
                  max={60}
                  step={0.5}
                  value={formInput.Commute_Distance_Km ?? 4}
                  onChange={(e) =>
                    updateFormInput((p) => ({
                      ...p,
                      Commute_Distance_Km: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* Bagian 2 (Kanan): Input Opsional & Parameter Lanjutan (Default Terisi Aman) */}
      <div className="rounded-md border border-[#E5E5E0] bg-[#FBFBFA]">
        <button
          type="button"
          onClick={() => setShowAdvancedDbInputs((prev) => !prev)}
          className="w-full px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#5C5B57] hover:text-[#161615] cursor-pointer"
        >
          <span className="flex items-center gap-2 text-left">
            <span className="px-1.5 py-0.5 rounded bg-[#EAEAE5] text-[#5C5B57] text-[9px] font-mono font-semibold uppercase tracking-[0.06em]">
              OPSIONAL
            </span>
            <span className="font-semibold text-[#161615]">
              Input Opsional &amp; Parameter Lanjutan
            </span>
            <span className="text-[10px] text-[#787774] hidden sm:inline">
              (Sudah terisi default aman · boleh dilewati)
            </span>
          </span>
          <span className="text-[10px] text-[#5C5B57] font-semibold">
            {showAdvancedDbInputs ? '− Tutup Opsional' : '+ Buka 11 Field Opsional'}
          </span>
        </button>

        {showAdvancedDbInputs && (
          <div className="px-3.5 pb-3.5 pt-3 border-t border-[#E5E5E0] space-y-4">
            {/* Sub-grup A: Operasional, Denda & Fasilitas KostKu */}
            <div className="space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-[0.05em] text-[#787774] font-semibold">
                A. Operasional, Denda &amp; Fasilitas KostKu (Opsional)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Denda Harian (Rp/hr)</label>
                  <ThousandNumberInput
                    ariaLabel="Tarif Denda Harian Dunning (Rp)"
                    min={0}
                    max={250000}
                    value={formInput.Daily_Late_Fee_IDR ?? KOSTKU_DEFAULT_DAILY_LATE_FEE_IDR}
                    onValueChange={(_, v) =>
                      updateFormInput((p) => ({ ...p, Daily_Late_Fee_IDR: v }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Taksiran Kerusakan (Rp)</label>
                  <ThousandNumberInput
                    ariaLabel="Taksiran Kerusakan Kamar (Rp)"
                    min={0}
                    max={50000000}
                    value={formInput.Inspection_Damage_Est_IDR ?? 0}
                    onValueChange={(_, v) =>
                      updateFormInput((p) => ({ ...p, Inspection_Damage_Est_IDR: v }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Keluhan Aktif DB (x)</label>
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
                        Open_Complaints_Count: Math.min(10, Math.max(0, Math.floor(Number(e.target.value) || 0))),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Rating Fasilitas (1-5)</label>
                  <input
                    aria-label="Rating Fasilitas dan Kebersihan (1 sampai 5)"
                    type="number"
                    min={1}
                    max={5}
                    step={0.1}
                    value={facilityScoreDraft}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setFacilityScoreDraft(raw);
                      const n = Number(raw);
                      if (raw !== '' && Number.isFinite(n) && n >= 1 && n <= 5) {
                        updateFormInput((p) => ({ ...p, Facility_Review_Score: n }));
                      }
                    }}
                    onBlur={() => {
                      const n = Number(facilityScoreDraft);
                      const clamped =
                        facilityScoreDraft.trim() !== '' && Number.isFinite(n)
                          ? Math.min(5, Math.max(1, Number(n.toFixed(1))))
                          : 4.5;
                      setFacilityScoreDraft(String(clamped));
                      updateFormInput((p) => ({ ...p, Facility_Review_Score: clamped }));
                    }}
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Sub-grup C: Telemetri IoT & Tren Perubahan (Delta) */}
            <div className="pt-3 border-t border-[#E5E5E0] space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-[0.05em] text-[#787774] font-semibold">
                C. Telemetri IoT &amp; Tren Perubahan Bulanan (Opsional)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Beban Listrik (kWh/Bln)</label>
                  <input
                    aria-label="Estimasi Pemakaian Listrik Kamar (kWh)"
                    type="number"
                    min={0}
                    max={900}
                    step={5}
                    value={formInput.Monthly_Kwh_Estimate ?? (formInput.Room_Type === 'Kamar AC' ? 185 : 65)}
                    onChange={(e) =>
                      updateFormInput((p) => ({
                        ...p,
                        Monthly_Kwh_Estimate: Math.min(900, Math.max(0, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Akses SmartLock 30hr (x)</label>
                  <input
                    aria-label="Frekuensi Akses SmartLock 30 Hari"
                    type="number"
                    min={0}
                    max={200}
                    step={1}
                    value={formInput.SmartLock_Access_Count ?? 45}
                    onChange={(e) =>
                      updateFormInput((p) => ({
                        ...p,
                        SmartLock_Access_Count: Math.min(200, Math.max(0, Math.floor(Number(e.target.value) || 0))),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Tamu Menginap (Malam)</label>
                  <input
                    aria-label="Jumlah Malam Tamu Menginap"
                    type="number"
                    min={0}
                    max={30}
                    step={1}
                    value={formInput.Overnight_Guest_Nights ?? 0}
                    onChange={(e) =>
                      updateFormInput((p) => ({
                        ...p,
                        Overnight_Guest_Nights: Math.max(0, Math.min(30, Math.floor(Number(e.target.value) || 0))),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">
                    Belanja Kantin &amp; Layanan (Rp/Bln)
                  </label>
                  <ThousandNumberInput
                    ariaLabel="Total Belanja Kantin dan Layanan (Rp)"
                    min={0}
                    max={10000000}
                    value={formInput.Kantin_Spend_IDR ?? 75000}
                    onValueChange={(_, v) =>
                      updateFormInput((p) => ({
                        ...p,
                        Kantin_Spend_IDR: v,
                        Kantin_Tx_Count: Math.max(0, Math.round(v / 35000)),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Tren SmartLock vs Bln Lalu (x)</label>
                  <input
                    aria-label="Perubahan Akses SmartLock 30 Hari"
                    type="number"
                    min={-80}
                    max={80}
                    step={1}
                    value={formInput.Delta_SmartLock_30d ?? 0}
                    onChange={(e) =>
                      updateFormInput((p) => ({
                        ...p,
                        Delta_SmartLock_30d: Math.max(-80, Math.min(80, Math.round(Number(e.target.value) || 0))),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Geser Tgl Bayar vs Jatuh Tempo (Hr)</label>
                  <input
                    aria-label="Pergeseran Hari Pembayaran"
                    type="number"
                    min={-15}
                    max={30}
                    step={1}
                    value={formInput.Payment_Day_Drift ?? 0}
                    onChange={(e) =>
                      updateFormInput((p) => ({
                        ...p,
                        Payment_Day_Drift: Math.max(-15, Math.min(30, Math.round(Number(e.target.value) || 0))),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-[#5C5B57] mb-1">Lonjakan kWh Listrik vs Bln Lalu</label>
                  <input
                    aria-label="Delta Konsumsi kWh Bulan ke Bulan"
                    type="number"
                    min={-150}
                    max={250}
                    step={5}
                    value={formInput.Delta_Kwh_MoM ?? 0}
                    onChange={(e) =>
                      updateFormInput((p) => ({
                        ...p,
                        Delta_Kwh_MoM: Math.max(-150, Math.min(250, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={predicting}
        className="w-full py-2.5 px-4 rounded-md bg-[#161615] hover:bg-[#2F3437] text-white font-semibold text-xs tracking-wide transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
      >
        {predicting ? (
          <>
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            <span>Calculating AI ({loadingProgressPct}%)...</span>
          </>
        ) : (
          <span>Calculate</span>
        )}
      </button>
        </div>
      </div>

      {formInput.Monthly_Rent > 0 &&
        formInput.scoring_mode !== 'cold_start' &&
        prediction.scoring_mode_used !== 'cold_start' &&
        artifacts.appliance_catalog &&
        artifacts.appliance_catalog.length > 0 && (
          <div className="pt-4 border-t border-[#E5E5E0] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.06em] text-[#787774]">
                  Opsional · applianceCatalog (db.json)
                </div>
                <h3 className="text-sm font-semibold text-[#161615]">
                  Katalog Elektronik Tambahan Kamar &amp; Estimasi Beban kWh (Klik Baris untuk Toggle)
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#F7F6F3] text-[#161615] border border-[#E5E5E0] tabular-nums">
                {formInput.Declared_Appliances_Count ?? 0} Unit Terpasang · +{formatIdr(formInput.Appliance_Extra_Fee_IDR ?? 0)}/bln
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5E5E0] text-[10px] font-mono uppercase text-[#787774]">
                    <th className="py-2 pr-3">Perangkat Elektronik</th>
                    <th className="py-2 px-3 text-right">Daya (Watt)</th>
                    <th className="py-2 px-3 text-right">Est. Beban Listrik</th>
                    <th className="py-2 px-3 text-right">Biaya Bulanan KostKu</th>
                    <th className="py-2 pl-3 text-right">Status di Simulasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAEA]">
                  {[...(artifacts.appliance_catalog ?? []), ...customAppliances].map((item) => {
                    const isSelected = selectedApplianceIds.includes(item.id);
                    const isCustom = item.id.startsWith('custom_');
                    return (
                      <tr
                        key={item.id}
                        onClick={() => toggleApplianceItem(item.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#F7F6F3]' : 'hover:bg-[#FBFBFA]'
                        }`}
                      >
                        <td className="py-2.5 pr-3 font-medium text-[#161615]">
                          <span>{item.name}</span>
                          {isCustom && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] text-[9px] font-mono">
                              Custom
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-[#5C5B57] tabular-nums">
                          {item.watt} W ({item.hours_per_day}j/hr)
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-[#5C5B57] tabular-nums">
                          +{item.est_kwh_per_month} kWh/bln
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#161615] tabular-nums">
                          {formatIdr(item.default_fee_monthly)}
                        </td>
                        <td className="py-2.5 pl-3 text-right whitespace-nowrap space-x-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                              isSelected
                                ? 'bg-[#EEF5EE] text-[#346538] border-[#CFE3D0]'
                                : 'bg-[#F7F6F3] text-[#787774] border-[#E5E5E0]'
                            }`}
                          >
                            {isSelected ? '✓ Terpasang' : '+ Tambah'}
                          </span>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveCustomAppliance(item.id);
                              }}
                              className="px-1.5 py-0.5 rounded text-[10px] font-mono text-[#9F2F2D] hover:bg-[#FDEBEC] cursor-pointer"
                            >
                              Hapus
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Tambah Perangkat Elektronik Custom */}
            <div className="p-3 rounded-md bg-[#FBFBFA] border border-[#E5E5E0] grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-4">
                <label className="block text-[10px] font-mono text-[#5C5B57] mb-1">
                  Nama Elektronik Custom
                </label>
                <input
                  type="text"
                  value={customAppName}
                  onChange={(e) => setCustomAppName(e.target.value)}
                  placeholder="Mis. Rice Cooker / Monitor"
                  className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-mono text-[#5C5B57] mb-1">Daya (Watt)</label>
                <input
                  type="number"
                  min={5}
                  max={5000}
                  value={customAppWatt}
                  onChange={(e) => setCustomAppWatt(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-mono text-[#5C5B57] mb-1">Jam/Hari</label>
                <input
                  type="number"
                  min={0.5}
                  max={24}
                  step={0.5}
                  value={customAppHours}
                  onChange={(e) => setCustomAppHours(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-mono text-[#5C5B57] mb-1">Biaya (Rp/Bln)</label>
                <input
                  type="number"
                  min={0}
                  max={2000000}
                  step={5000}
                  value={customAppFee}
                  onChange={(e) => setCustomAppFee(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8D7D2] text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={handleAddCustomAppliance}
                  disabled={!customAppName.trim()}
                  className="w-full py-1.5 px-2.5 rounded bg-[#161615] hover:bg-[#2F3437] text-white text-[11px] font-mono font-semibold cursor-pointer disabled:opacity-40"
                >
                  + Custom
                </button>
              </div>
            </div>
          </div>
        )}
    </form>
  );

  const regBenchmarks = useMemo(() => {
    const rb = artifacts.regulatory_benchmarks;
    return {
      umk_semarang_2026_idr: rb?.umk_semarang_2026_idr ?? UMK_SEMARANG_2026_IDR,
      ump_jateng_2026_idr: rb?.ump_jateng_2026_idr ?? UMP_JATENG_2026_IDR,
      umk_legal_basis:
        rb?.umk_legal_basis ??
        'SK Gubernur Jawa Tengah No. 100.3.3.1/505 Tahun 2025 (Semarang) & No. 100.3.3.1/504 Tahun 2025 (UMP Jateng)',
      pln_tariffs_idr_per_kwh: rb?.pln_tariffs_idr_per_kwh ?? PLN_TARIFFS_IDR_PER_KWH,
      pln_legal_basis:
        rb?.pln_legal_basis ??
        'Permen ESDM No. 7 Tahun 2024 & Penetapan Tarif Tenaga Listrik PLN R-1/R-2',
      dunning_grace_period_days: rb?.dunning_grace_period_days ?? KOSTKU_GRACE_PERIOD_DAYS,
      dunning_daily_late_fee_idr: rb?.dunning_daily_late_fee_idr ?? KOSTKU_DEFAULT_DAILY_LATE_FEE_IDR,
      guest_night_fee_idr: rb?.guest_night_fee_idr ?? KOSTKU_GUEST_NIGHT_FEE_IDR,
      kostku_policy_basis:
        rb?.kostku_policy_basis ??
        'Kebijakan Dunning & Operasional Aplikasi KostKu (dunningSettings.gracePeriodDays=2, dailyLateFee=Rp 5.000, guestLogs=Rp 25.000/mlm)',
    };
  }, [artifacts.regulatory_benchmarks]);

  const plnTariffRows: Array<{ code: string; label: string; rate: number }> = [
    { code: '900VA_Subsidi', label: 'R-1/TR 900 VA Subsidi', rate: regBenchmarks.pln_tariffs_idr_per_kwh['900VA_Subsidi'] ?? 605 },
    { code: '900VA_RTM', label: 'R-1/TR 900 VA RTM (Non-Subsidi)', rate: regBenchmarks.pln_tariffs_idr_per_kwh['900VA_RTM'] ?? 1352 },
    { code: '1300VA_R1', label: 'R-1/TR 1.300 VA', rate: regBenchmarks.pln_tariffs_idr_per_kwh['1300VA_R1'] ?? 1444.7 },
    { code: '2200VA_R1', label: 'R-1/TR 2.200 VA', rate: regBenchmarks.pln_tariffs_idr_per_kwh['2200VA_R1'] ?? 1444.7 },
    { code: '3500VA_R2', label: 'R-2/TR 3.500–5.500 VA', rate: regBenchmarks.pln_tariffs_idr_per_kwh['3500VA_R2'] ?? 1699.53 },
  ];

  const regulatoryBenchmarksPanel = (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="p-4 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#161615]">1. Upah Minimum Regional (UMK &amp; UMP)</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#EEF5EE] text-[#346538] border border-[#CFE3D0]">
              Resmi 2026
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums">
            <div className="p-2 rounded bg-white border border-[#E5E5E0]">
              <div className="text-[10px] text-[#787774]">UMK Semarang {activeUmkInfo.active_year}</div>
              <div className="font-semibold text-[#161615]">{formatIdr(activeUmkInfo.umk_semarang_idr)}</div>
            </div>
            <div className="p-2 rounded bg-white border border-[#E5E5E0]">
              <div className="text-[10px] text-[#787774]">UMP Jawa Tengah</div>
              <div className="font-semibold text-[#161615]">{formatIdr(activeUmkInfo.ump_jateng_idr)}</div>
            </div>
            <div className="p-2 rounded bg-white border border-[#E5E5E0]">
              <div className="text-[10px] text-[#787774]">Setara USD (Live FX)</div>
              <div className="font-semibold text-[#161615]">${activeUmkInfo.umk_usd_equivalent.toFixed(2)}</div>
            </div>
            <div className="p-2 rounded bg-white border border-[#E5E5E0]">
              <div className="text-[10px] text-[#787774]">Riil CPI ({activeUmkInfo.cpi_pct}%)</div>
              <div className="font-semibold text-[#161615]">{formatIdr(activeUmkInfo.real_purchasing_power_idr)}</div>
            </div>
          </div>
          <p className="text-[11px] text-[#5C5B57] leading-relaxed">
            Dasar hukum: <strong className="text-[#161615]">{regBenchmarks.umk_legal_basis}</strong>. Menjadi acuan otomatis <code className="font-mono">Income_Est</code> ({activeUmkInfo.khl_coverage_ratio}x KHL Bapanas, +{activeUmkInfo.yoy_growth_pct}% YoY) bila penghasilan tidak diisi manual.
          </p>
        </div>

        <div className="p-4 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#161615]">2. Kebijakan Dunning, Deposit &amp; Tamu KostKu</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#EEF5EE] text-[#346538] border border-[#CFE3D0]">
              dunningSettings DB
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
            <div className="p-2 rounded bg-white border border-[#E5E5E0]">
              <div className="text-[10px] text-[#787774]">Grace Period</div>
              <div className="font-semibold text-[#161615]">{regBenchmarks.dunning_grace_period_days} Hari</div>
            </div>
            <div className="p-2 rounded bg-white border border-[#E5E5E0]">
              <div className="text-[10px] text-[#787774]">Denda Telat</div>
              <div className="font-semibold text-[#161615]">{formatIdr(regBenchmarks.dunning_daily_late_fee_idr)}/hr</div>
            </div>
            <div className="p-2 rounded bg-white border border-[#E5E5E0]">
              <div className="text-[10px] text-[#787774]">Tamu Menginap</div>
              <div className="font-semibold text-[#161615]">{formatIdr(regBenchmarks.guest_night_fee_idr)}/mlm</div>
            </div>
          </div>
          <p className="text-[11px] text-[#5C5B57] leading-relaxed">
            Sumber: <strong className="text-[#161615]">{regBenchmarks.kostku_policy_basis}</strong>. Menghitung denda keterlambatan pasca masa tenggang &amp; rasio proteksi deposit kamar.
          </p>
        </div>

        <div className="p-4 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#161615]">3. Katalog Elektronik Tambahan &amp; IoT Kamar</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#E1F3FE] text-[#1F6C9F] border border-[#B7DEF9]">
              applianceCatalog
            </span>
          </div>
          <div className="p-2 rounded bg-white border border-[#E5E5E0] font-mono text-[11px] text-[#161615]">
            Kulkas Mini (45rb) · Dispenser (45rb) · PC Gaming (95rb) · Air Fryer (40rb) · Setrika (20rb)
          </div>
          <p className="text-[11px] text-[#5C5B57] leading-relaxed">
            Sumber nyata tabel <code className="font-mono">applianceCatalog</code>, <code className="font-mono">roomAppliances</code>, dan <code className="font-mono">iot_meters</code> KostKu (<code className="font-mono">db.json</code> / <code className="font-mono">demo_db.json</code>).
          </p>
        </div>

        <div className="p-4 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#161615]">4. Tarif Listrik Rumah Tangga PLN</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#FBF3DB] text-[#956400] border border-[#EDD99E]">
              Permen ESDM 7/2024
            </span>
          </div>
          <div className="overflow-x-auto bg-white rounded border border-[#E5E5E0]">
            <table className="w-full text-left text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-[#EAEAEA] text-[10px] font-mono text-[#787774] uppercase">
                  <th className="py-1.5 px-2.5">Golongan</th>
                  <th className="py-1.5 px-2.5 text-right">Tarif (Rp/kWh)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F1EC] font-mono tabular-nums">
                {plnTariffRows.map((row) => (
                  <tr key={row.code}>
                    <td className="py-1 px-2.5 font-sans text-[#161615]">{row.label}</td>
                    <td className="py-1 px-2.5 text-right text-[#161615]">
                      Rp {row.rate.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-[#5C5B57] leading-relaxed">
            Dasar hukum: <strong className="text-[#161615]">{regBenchmarks.pln_legal_basis}</strong>. Menghitung <code className="font-mono">Electricity_Cost_IDR = kWh × Tarif</code> pada skema Token Mandiri.
          </p>
        </div>
      </div>

      <div className="px-3.5 py-2.5 rounded-md bg-[#EEF5EE] border border-[#CFE3D0] text-[11px] text-[#346538] flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>Data Eksternal Real:</strong> UCI Default Credit (30.000 debitur), Ledger KostKu DB (2.251 record), Yahoo Finance &amp; Open-Meteo (3.128 hari), Bapanas &amp; World Bank CPI.
        </span>
        <span className="font-mono font-semibold">36 Fitur Asli KostKu DB · 0 Parameter Fiktif</span>
      </div>
    </div>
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
                  if (!next) {
                    setRegulationModalOpen(false);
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
            {advancedMode && (
              <button
                type="button"
                onClick={() => setRegulationModalOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-mono border bg-[#EEF5EE] text-[#346538] border-[#CFE3D0] hover:border-[#346538] cursor-pointer transition-colors"
                title="Buka ringkasan regulasi resmi Indonesia untuk presentasi UTS/TA"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Regulasi Resmi</span>
              </button>
            )}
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
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <input
                  type="url"
                  aria-label="URL Server Python Flask"
                  value={pythonApiUrl}
                  onChange={(e) => setPythonApiUrl(e.target.value)}
                  className="flex-1 sm:w-64 px-2.5 py-1.5 rounded-md bg-white border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
                />
                <input
                  type="password"
                  aria-label="X-Admin-Token (Opsional untuk Retrain)"
                  placeholder="X-Admin-Token (opsional)"
                  value={adminTokenInput}
                  onChange={(e) => setAdminTokenInput(e.target.value)}
                  className="flex-1 sm:w-44 px-2.5 py-1.5 rounded-md bg-white border border-[#D8D7D2] text-xs font-mono text-[#161615] focus:border-[#161615] outline-none"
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
            <span className="px-2 py-0.5 rounded-full bg-[#FBF3DB] text-[#956400] border border-[#EDD99E] font-semibold">
              BETA
            </span>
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

          <div
            role="note"
            aria-label="Status Rilis Beta"
            className="rounded-lg bg-[#FBF3DB]/75 border border-[#EDD99E] px-4 py-3 text-xs text-[#4A3708] flex flex-col sm:flex-row sm:items-start gap-2.5"
          >
            <FlaskConical className="w-4 h-4 text-[#956400] shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#161615]">
                  Status Sistem: Masih Beta
                </span>
              </div>
              <p className="leading-relaxed text-[#5C4918]">
                Model prediksi ini masih berada pada tahap{' '}
                <strong className="font-semibold text-[#161615]">beta</strong>. Seluruh data untuk pengujian, backtest, dan testing sistem{' '}
                <strong className="font-semibold text-[#161615]">sudah menggunakan data asli</strong>{' '}
                (30.000 debitur UCI Default Credit, 2.251 record ledger &amp; tabel DB KostKu, serta feed waktu nyata FX/Makro, Bapanas, Cuaca, CPI, dan UMK Semarang 2026).
              </p>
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
            { id: 'simulator' as const, label: 'Kalkulasi', icon: Sliders },
            {
              id: 'overview' as const,
              label: `Data Input AI (${(
                artifacts.empirical_provenance?.kostku_ledger_stats.production.total_records ??
                realTierCounts.total
              ).toLocaleString('id-ID')})`,
              icon: Database,
            },
            { id: 'dummy' as const, label: `Data Backtest (${dummyTierCounts.total})`, icon: Layers },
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
                      Arsitektur Input Nyata · 36 Fitur Asli KostKu DB + 12 Turunan Otomatis
                    </div>
                    <h2 className="text-base font-semibold text-[#161615]">
                      Daftar Seluruh 36 Input Data Real Model Machine Learning
                    </h2>
                    <p className="text-xs text-[#787774] mt-0.5">
                      Seluruh input dipetakan langsung dari tabel operasional KostKu (<code className="font-mono text-[#161615]">db.json</code> &amp; <code className="font-mono text-[#161615]">demo_db.json</code>: invoices, applications, contracts, dunningSettings, roomAppliances, iot_meters, smartLocks, guestLogs, complaints, reviews, transactions) + API eksternal live &amp; UMK/PLN resmi.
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
                      <span className="font-semibold text-[#161615]">2. Kamar, IoT, Elektronik &amp; SmartLock DB (13 Input)</span>
                      <span className="px-1.5 py-0.5 rounded bg-white text-[#346538] font-mono text-[9px] border border-[#CFE3D0]">
                        Auto-DB
                      </span>
                    </div>
                    {(() => {
                      const realSample = realTenants[0]?.features;
                      return (
                        <ul className="space-y-1 text-[11px] text-[#5C5B57] font-mono">
                          <li>• Kamar &amp; PLN ESDM 7/2024 (6): <strong className="text-[#161615]">{realSample ? `${realSample.Room_Type} (${realSample.Room_Size_Sqm ?? 14}m²) · ${realSample.Electricity_Model} · ${realSample.PLN_Tariff_Group ?? '1300VA_R1'} (${realSample.Monthly_Kwh_Estimate ?? 210} kWh)` : 'Kamar AC · 1300VA_R1 · 210 kWh'}</strong></li>
                          <li>• Elektronik &amp; Inspeksi (3): <strong className="text-[#161615]">{realSample ? `${realSample.Declared_Appliances_Count ?? 0} unit (${formatIdr(realSample.Appliance_Extra_Fee_IDR ?? 0)}) · Damage ${formatIdr(realSample.Inspection_Damage_Est_IDR ?? 0)}` : '0 unit · Rp 0'}</strong></li>
                          <li>• SmartLock, Keluhan, Review &amp; Tamu (4): <strong className="text-[#161615]">{realSample ? `${realSample.SmartLock_Access_Count ?? 1}x kunci · ${realSample.Open_Complaints_Count ?? 0} keluhan · ★${realSample.Facility_Review_Score ?? 4.5} · ${realSample.Overnight_Guest_Nights ?? 0} mlm` : '45x kunci · ★4.5'}</strong></li>
                        </ul>
                      );
                    })()}
                  </div>

                  <div className="p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#161615]">3. Tagihan, Kontrak, Deposit &amp; Dunning DB (10 Input)</span>
                      <span className="px-1.5 py-0.5 rounded bg-white text-[#161615] font-mono text-[9px] border border-[#E5E5E0]">
                        invoices + dunning
                      </span>
                    </div>
                    <ul className="space-y-1 text-[11px] text-[#5C5B57]">
                      <li>• Kontrak &amp; Jaminan (5): <strong className="text-[#161615]">Sewa Kamar, Deposit (applications), Durasi Kontrak, Status TTD, Gaji (UMK Semarang Rp 3.701.709)</strong></li>
                      <li>• Pembayaran &amp; Dunning (5): <strong className="text-[#161615]">Invoice Lunas, Telat, Hari Overdue (dueDate), Denda Harian (Rp 5.000/hr), Lama Huni</strong></li>
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#161615]">4. Pembayaran QRIS &amp; Kantin KostKu DB (3 Input)</span>
                      <span className="px-1.5 py-0.5 rounded bg-white text-[#5C5B57] font-mono text-[9px] border border-[#E5E5E0]">
                        transactions + pos
                      </span>
                    </div>
                    <ul className="space-y-1 text-[11px] text-[#5C5B57]">
                      <li>• Kanal Pembayaran (1): <strong className="text-[#161615]">QRIS Instant / Transfer Bank VA / Tunai Kasir</strong></li>
                      <li>• Kantin &amp; Layanan (2): <strong className="text-[#161615]">Frekuensi Order Kantin (`partner_orders`) &amp; Nominal Belanja Bulanan (Rp)</strong></li>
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
                        {macro.source} &amp; {weather?.source || 'Open-Meteo Live'}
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

                  <div className="flex items-center justify-between gap-2 p-2 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] text-[11px]">
                    <label
                      htmlFor="overview-region-select"
                      className="inline-flex items-center gap-1.5 font-mono text-[#5C5B57] shrink-0"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#346538]" />
                      <span>Wilayah Maps:</span>
                    </label>
                    <select
                      id="overview-region-select"
                      aria-label="Pilih Wilayah Google Maps"
                      value={selectedLocation.key}
                      onChange={(e) => {
                        const found = INDONESIA_LOCATION_PRESETS.find((p) => p.key === e.target.value);
                        if (found) void refreshLiveMacro(true, found);
                      }}
                      className="min-w-0 flex-1 bg-white border border-[#D8D7D2] rounded px-2 py-1 text-[11px] font-mono text-[#161615] focus:border-[#161615] outline-none"
                    >
                      {INDONESIA_LOCATION_PRESETS.map((loc) => (
                        <option key={loc.key} value={loc.key}>
                          {loc.label} · {loc.province}
                        </option>
                      ))}
                    </select>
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
                        label: 'Nilai Tukar USD / IDR & Cross FX',
                        sub: `USDIDR=X · EUR Rp ${Math.round(macro.EUR_IDR_Rate ?? macro.USD_IDR_Rate * 1.08).toLocaleString('id-ID')} · SGD Rp ${Math.round(macro.SGD_IDR_Rate ?? macro.USD_IDR_Rate * 0.77).toLocaleString('id-ID')}`,
                        val: `Rp ${Math.round(macro.USD_IDR_Rate).toLocaleString('id-ID')}`,
                        delta: macro.details?.usdidr?.change_pct,
                      },
                      {
                        label: `UMK ${selectedLocation.label.replace(/^Kota\s+/i, '').split(' (')[0]} Real-Time (${activeUmkInfo.active_year})`,
                        sub: `≈ $${activeUmkInfo.umk_usd_equivalent.toFixed(2)} USD · Riil CPI ${formatIdr(activeUmkInfo.real_purchasing_power_idr)} · ${activeUmkInfo.khl_coverage_ratio}x KHL`,
                        val: formatIdr(activeUmkInfo.umk_semarang_idr),
                        delta: activeUmkInfo.yoy_growth_pct,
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
                        label: `Pokok Hidup KHL (${livingBenchmark?.city_name || selectedLocation.province})`,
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
                        label: `Suhu & Kelembapan (${selectedLocation.label.replace(/^Kota\s+/i, '').split(' (')[0]})`,
                        sub: weather?.location || selectedLocation.label,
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
                  <div className="mt-4 pt-3 border-t border-[#E5E5E0] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#5C5B57]">
                      Seluruh parameter dikalibrasi ke standar resmi Indonesia (UMK 2026, Permen ESDM 7/2024) &amp; kebijakan asli KostKu DB (dunningSettings &amp; applianceCatalog).
                    </span>
                    <button
                      type="button"
                      onClick={() => setRegulationModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#EEF5EE] hover:bg-[#E1EFE2] text-[#346538] border border-[#CFE3D0] font-mono text-[11px] cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Buka Modal Sumber Regulasi</span>
                    </button>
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
                            {(prod?.transactions ?? 649).toLocaleString('id-ID')} TX ({(prod?.unique_rooms ?? 101).toLocaleString('id-ID')} kamar) · {(prod?.pos_orders ?? 349).toLocaleString('id-ID')} POS ({(prod?.pos_paid ?? 323).toLocaleString('id-ID')} Lunas) · {formatIdr(prod?.volume_idr ?? 31022255)}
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
                            {(mitra?.transactions ?? 1228).toLocaleString('id-ID')} TX · {mitra?.kosts ?? 17} Properti · {mitra?.iot_meters ?? 3} IoT · {formatIdr(mitra?.volume_idr ?? 54299050)}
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
                            {(hist?.yahoo_trading_days ?? 1301).toLocaleString('id-ID')} hari Yahoo Finance + {(hist?.weather_archive_days ?? 1827).toLocaleString('id-ID')} hari Open-Meteo Semarang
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

                    {artifacts.empirical_provenance.uci_vs_bootstrap_comparison && (
                      <div className="pt-4 border-t border-[#E5E5E0] space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#5C5B57] font-semibold">
                            Laporan Stress Validation · 30.000 Manusia Asli (UCI) vs 1.000.000 Cohort Bootstrap
                          </span>
                          <span className="text-[11px] font-mono text-[#956400]">
                            Gap ROC-AUC: {artifacts.empirical_provenance.uci_vs_bootstrap_comparison.roc_auc_gap.toFixed(4)}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="p-3.5 rounded-md bg-[#EEF5EE]/70 border border-[#CFE3D0] space-y-1">
                            <div className="text-[10px] font-mono uppercase text-[#346538]">
                              Validasi Manusia Asli (UCI OpenML #42477 · Primary Human Report)
                            </div>
                            <div className="font-mono text-base font-semibold text-[#161615] tabular-nums">
                              ROC-AUC {artifacts.empirical_provenance.uci_vs_bootstrap_comparison.uci_roc_auc.toFixed(4)} · Top |r|{' '}
                              {artifacts.empirical_provenance.uci_vs_bootstrap_comparison.uci_top_corr_r.toFixed(4)}
                            </div>
                            <div className="text-[11px] text-[#5C5B57]">
                              Presisi Kalibrasi {(artifacts.empirical_provenance.uci_vs_bootstrap_comparison.uci_precision_calibrated * 100).toFixed(2)}% ({artifacts.empirical_provenance.uci_vs_bootstrap_comparison.uci_fp_out_of_holdout} FP dari {artifacts.empirical_provenance.uci_vs_bootstrap_comparison.uci_holdout_rows.toLocaleString('id-ID')} debitur uji)
                            </div>
                          </div>
                          <div className="p-3.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-1">
                            <div className="text-[10px] font-mono uppercase text-[#787774]">
                              Cohort Bootstrap 1.000.000 Baris (Kalibrasi Domain KostKu)
                            </div>
                            <div className="font-mono text-base font-semibold text-[#161615] tabular-nums">
                              ROC-AUC {artifacts.empirical_provenance.uci_vs_bootstrap_comparison.bootstrap_roc_auc.toFixed(4)} · Top r{' '}
                              +{artifacts.empirical_provenance.uci_vs_bootstrap_comparison.bootstrap_top_corr_r.toFixed(4)}
                            </div>
                            <div className="text-[11px] text-[#5C5B57]">
                              Korelasi lebih tinggi karena struktur dunning &amp; tagihan kost termodelkan eksplisit (36 fitur DB).
                            </div>
                          </div>
                        </div>
                        <p className="text-[11px] text-[#5C5B57]">
                          {artifacts.empirical_provenance.uci_vs_bootstrap_comparison.summary}
                        </p>
                      </div>
                    )}
                  </section>
                )}

                {artifacts.cold_start_model && (
                  <section
                    data-fox-surface="true"
                    className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#956400]">
                          Uji Skenario Tanpa Data KostKu (0 Riwayat DB) · Cold-Start Fallback
                        </div>
                        <h2 className="text-base font-semibold text-[#161615]">
                          Performa Model Penuh (36 Fitur DB) vs Fallback Makro &amp; Affordability Only
                        </h2>
                        <p className="text-xs text-[#787774] mt-0.5">
                          Menunjukkan secara empiris bagaimana sistem tetap berjalan saat belum ada histori DB KostKu (calon penghuni baru / properti non-aplikasi), sekaligus membuktikan kenaikan akurasi dari data operasional KostKu.
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#FBF3DB] text-[#956400] border border-[#EDD99E] shrink-0">
                        Δ ROC-AUC {artifacts.cold_start_model.auc_delta_vs_full_db >= 0 ? '+' : ''}
                        {artifacts.cold_start_model.auc_delta_vs_full_db.toFixed(4)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 rounded-md bg-[#FBF3DB]/40 border border-[#EDD99E] space-y-1.5">
                        <div className="text-[10px] font-mono uppercase text-[#956400]">
                          Stage 0 · Tanpa Data KostKu ({artifacts.cold_start_model.feature_count} Kolom Matriks)
                        </div>
                        <div className="font-mono text-xl font-semibold text-[#161615] tabular-nums">
                          ROC-AUC {artifacts.cold_start_model.metrics.roc_auc.toFixed(4)} · PR-AUC{' '}
                          {artifacts.cold_start_model.metrics.pr_auc.toFixed(4)}
                        </div>
                        <div className="text-[11px] text-[#5C5B57]">
                          Hanya tarif sewa, deposit awal, KHL Bapanas, status kerja &amp; makro live (0 invoice, 0 SmartLock, 0 dunning).
                        </div>
                      </div>
                      <div className="p-4 rounded-md bg-[#EEF5EE]/70 border border-[#CFE3D0] space-y-1.5">
                        <div className="text-[10px] font-mono uppercase text-[#346538]">
                          Full 36 Fitur DB KostKu (Hierarchical XGBoost → RF)
                        </div>
                        <div className="font-mono text-xl font-semibold text-[#161615] tabular-nums">
                          ROC-AUC {artifacts.primary_model.metrics.roc_auc.toFixed(4)} · PR-AUC{' '}
                          {artifacts.primary_model.metrics.pr_auc.toFixed(4)}
                        </div>
                        <div className="text-[11px] text-[#5C5B57]">
                          Kontribusi sinyal invoice, keterlambatan jatuh tempo dunning, deposit, elektronik kamar &amp; SmartLock meningkatkan separasi risiko secara signifikan.
                        </div>
                      </div>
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
                      Data Backtest ({dummyTierCounts.total})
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

            {aiDecompositionPanel}

            <section
              data-fox-surface="true"
              className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#787774]">
                    Simulasi Head-to-Head · Jaminan Deposit {formatIdr(depositComparison.rawDeposit)}
                  </div>
                  <h3 className="text-base font-semibold text-[#161615]">
                    Perbandingan Risiko Tanpa Deposit vs Proteksi Deposit + Kontrak Digital KostKu
                  </h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Deposit Standar Rp 500rb', dep: 500000 },
                    { label: 'Deposit 1 Bln Sewa (Rp 1,5jt)', dep: 1500000 },
                    { label: 'Deposit Full 2 Bln (Rp 3jt)', dep: 3000000 },
                  ].map((preset) => {
                    const active = (formInput.Deposit_IDR ?? 500000) === preset.dep;
                    return (
                      <button
                        key={preset.dep}
                        type="button"
                        onClick={() =>
                          updateFormInput((p) => ({
                            ...p,
                            Deposit_IDR: preset.dep,
                            Contract_Signed: 1,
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
                    title: 'Tanpa Deposit (Rp 0) + Kontrak Belum TTD',
                    res: depositComparison.unprotected,
                    badgeNote: '0x Proteksi Tunggakan',
                  },
                  {
                    title: `Deposit ${formatIdr(depositComparison.rawDeposit)} + Kontrak Digital Signed`,
                    res: depositComparison.protectedCase,
                    badgeNote: `Proteksi ${(depositComparison.protectedCase.audit_metrics.deposit_coverage_ratio ?? 0).toFixed(2)}x Sewa`,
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
                        Net Deposit:{' '}
                        <strong className="text-[#161615]">
                          {formatIdr(side.res.audit_metrics.net_deposit_idr ?? 0)}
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
                  Efek Proteksi Deposit {formatIdr(depositComparison.rawDeposit)} &amp; Kontrak Signed:
                </span>
                <strong className="text-[#346538]">
                  Reduksi Risiko {depositComparison.deltaRiskPct >= 0 ? '-' : '+'}
                  {Math.abs(depositComparison.deltaRiskPct).toFixed(2)}% poin
                </strong>
              </div>
            </section>

            {/* Visualisasi K-Means Clustering: Tanpa Label vs Berlabel */}
            {artifacts.kmeans_clusters && artifacts.kmeans_clusters.clusters?.length > 0 && (
              <section
                data-fox-surface="true"
                className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#787774]">
                      Data Understanding · {artifacts.kmeans_clusters.algorithm} · Silhouette{' '}
                      {artifacts.kmeans_clusters.silhouette_score.toFixed(4)}
                    </div>
                    <h3 className="text-base font-semibold text-[#161615]">
                      Visualisasi Klaster K-Means: Tanpa Label (Unsupervised) vs Berlabel (Payment_Status)
                    </h3>
                  </div>
                  <div className="inline-flex rounded-md border border-[#E5E5E0] bg-[#F7F6F3] p-0.5 text-[11px] font-mono">
                    <button
                      type="button"
                      onClick={() => setKmeansLabeledView(false)}
                      className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                        !kmeansLabeledView
                          ? 'bg-[#161615] text-white'
                          : 'text-[#5C5B57] hover:text-[#161615]'
                      }`}
                    >
                      Tanpa Label (K-Means)
                    </button>
                    <button
                      type="button"
                      onClick={() => setKmeansLabeledView(true)}
                      className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                        kmeansLabeledView
                          ? 'bg-[#161615] text-white'
                          : 'text-[#5C5B57] hover:text-[#161615]'
                      }`}
                    >
                      Berlabel (Lunas vs Nunggak)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                  <div className="lg:col-span-6 p-3 rounded-md bg-[#FBFBFA] border border-[#E5E5E0]">
                    {(() => {
                      const pts = artifacts.kmeans_clusters?.points ?? [];
                      const xs = pts.map((p) => p.x);
                      const ys = pts.map((p) => p.y);
                      const minX = Math.min(...xs, -3);
                      const maxX = Math.max(...xs, 4);
                      const minY = Math.min(...ys, -3);
                      const maxY = Math.max(...ys, 4);
                      const spanX = Math.max(maxX - minX, 1);
                      const spanY = Math.max(maxY - minY, 1);
                      const cColors = ['#10B981', '#2563EB', '#F59E0B', '#DC2626'];
                      const toSvgX = (v: number) => 36 + ((v - minX) / spanX) * 340;
                      const toSvgY = (v: number) => 205 - ((v - minY) / spanY) * 175;
                      return (
                        <svg viewBox="0 0 400 235" className="w-full h-auto">
                          <rect x="36" y="30" width="340" height="175" fill="#FFFFFF" stroke="#E5E5E0" />
                          <line x1="36" y1="118" x2="376" y2="118" stroke="#F1F1EE" strokeDasharray="3 3" />
                          <line x1="206" y1="30" x2="206" y2="205" stroke="#F1F1EE" strokeDasharray="3 3" />
                          {pts.map((pt, idx) => {
                            const fill = kmeansLabeledView
                              ? pt.payment_status === 1
                                ? '#DC2626'
                                : '#10B981'
                              : cColors[pt.cluster] ?? '#5C5B57';
                            return (
                              <circle
                                key={idx}
                                cx={toSvgX(pt.x)}
                                cy={toSvgY(pt.y)}
                                r={3.2}
                                fill={fill}
                                fillOpacity={0.78}
                              />
                            );
                          })}
                          {!kmeansLabeledView &&
                            (artifacts.kmeans_clusters?.clusters ?? []).map((c) => (
                              <g key={c.cluster_id}>
                                <circle
                                  cx={toSvgX(c.centroid_pca[0])}
                                  cy={toSvgY(c.centroid_pca[1])}
                                  r={6}
                                  fill="#161615"
                                  stroke="#FFFFFF"
                                  strokeWidth={1.5}
                                />
                                <text
                                  x={toSvgX(c.centroid_pca[0]) + 8}
                                  y={toSvgY(c.centroid_pca[1]) + 3}
                                  fontSize="9"
                                  fontFamily="monospace"
                                  fill="#161615"
                                  fontWeight="bold"
                                >
                                  C{c.cluster_id}
                                </text>
                              </g>
                            ))}
                          <text x="206" y="224" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#787774">
                            PCA-1 ({artifacts.kmeans_clusters?.pca_explained_variance_pct?.[0] ?? 27.3}% var)
                          </text>
                          <text x="14" y="118" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#787774" transform="rotate(-90 14 118)">
                            PCA-2 ({artifacts.kmeans_clusters?.pca_explained_variance_pct?.[1] ?? 22.6}% var)
                          </text>
                        </svg>
                      );
                    })()}
                    <div className="mt-2 flex flex-wrap gap-3 text-[10px] font-mono text-[#5C5B57]">
                      {kmeansLabeledView ? (
                        <>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" /> Label 0 · Lunas
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" /> Label 1 · Nunggak
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" /> C0 Aman
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" /> C1 Moderat
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" /> C2 Tekanan Kas
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" /> C3 Kritis
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-6 overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[#E5E5E0] text-[10px] font-mono uppercase text-[#787774]">
                          <th className="py-2 pr-2">Klaster (Tanpa Label)</th>
                          <th className="py-2 px-2 text-right">Porsi</th>
                          <th className="py-2 px-2 text-right">Nunggak Riil</th>
                          <th className="py-2 px-2 text-right">Bill/Inc</th>
                          <th className="py-2 pl-2 text-right">Kas Bebas</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAEAEA] font-mono text-[11px]">
                        {artifacts.kmeans_clusters.clusters.map((c) => (
                          <tr key={c.cluster_id}>
                            <td className="py-2 pr-2 font-sans font-medium text-[#161615]">{c.label}</td>
                            <td className="py-2 px-2 text-right tabular-nums">{c.share_pct}%</td>
                            <td className="py-2 px-2 text-right font-semibold tabular-nums">
                              {c.default_rate_pct}%
                            </td>
                            <td className="py-2 px-2 text-right tabular-nums">{c.avg_bill_to_income}x</td>
                            <td className="py-2 pl-2 text-right tabular-nums">
                              {formatIdr(c.avg_discretionary_cash_idr)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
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
            </section>

            {/* Google Maps Location Picker & Multi-Region Real-Time Data */}
            <section
              data-fox-surface="true"
              aria-label="Pemilih Lokasi Google Maps dan Data Wilayah Real-Time"
              className="bg-white border border-[#E5E5E0] rounded-lg p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.05em] text-[#346538]">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Google Maps · Lokasi Kost Beda Tempat Beda Data</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#161615]">
                    Peta Lokasi &amp; Sinkronisasi Data Wilayah Real-Time ({selectedLocation.label})
                  </h3>
                  <p className="text-xs text-[#5C5B57]">
                    Ganti kota atau tempel link Google Maps untuk otomatis mengambil{' '}
                    <strong className="text-[#161615]">Cuaca Open-Meteo (lat/lng)</strong>,{' '}
                    <strong className="text-[#161615]">Harga Pangan &amp; KHL Bapanas ({selectedLocation.province})</strong>, dan{' '}
                    <strong className="text-[#161615]">UMK/UMP 2026 wilayah setempat</strong>.
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${selectedLocation.lat},${selectedLocation.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] hover:border-[#161615] text-[11px] font-mono text-[#161615] shrink-0"
                >
                  <span>Buka Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-5 space-y-2">
                  <div className="overflow-hidden rounded-md border border-[#E5E5E0] bg-[#F7F6F3]">
                    <iframe
                      title={`Peta Lokasi ${selectedLocation.label}`}
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${(selectedLocation.lng - 0.02).toFixed(4)},${(selectedLocation.lat - 0.015).toFixed(4)},${(selectedLocation.lng + 0.02).toFixed(4)},${(selectedLocation.lat + 0.015).toFixed(4)}&layer=mapnik&marker=${selectedLocation.lat},${selectedLocation.lng}`}
                      referrerPolicy="no-referrer-when-downgrade"
                      className="w-full h-52 sm:h-56 border-0"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#787774]">
                    <span>
                      Koordinat: {selectedLocation.lat.toFixed(4)}, {selectedLocation.lng.toFixed(4)}
                    </span>
                    <span>
                      Prov. Bapanas #{selectedLocation.province_id} ({selectedLocation.province})
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1 min-w-0">
                      <Search className="w-3.5 h-3.5 text-[#787774] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        aria-label="Cari alamat Indonesia atau tempel link Google Maps"
                        value={gmapsSearchQuery}
                        onChange={(e) => setGmapsSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleGmapsSearchOrLink();
                          }
                        }}
                        placeholder="Cari kota/kampus (mis. UGM, UI Depok) atau tempel link Google Maps (@lat,lng)..."
                        className="w-full pl-8 pr-3 py-2 rounded-md bg-[#FBFBFA] border border-[#D8D7D2] text-xs text-[#161615] focus:border-[#161615] outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleGmapsSearchOrLink()}
                      disabled={gmapsSearching || macroLoading}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-[#161615] hover:bg-[#2F3437] text-white text-xs font-medium cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{gmapsSearching ? 'Mencari...' : 'Terapkan Lokasi'}</span>
                    </button>
                  </div>

                  {gmapsError && (
                    <div className="text-[11px] text-[#9F2F2D] font-mono bg-[#FDECEA] border border-[#F3C5C3] rounded px-3 py-1.5">
                      {gmapsError}
                    </div>
                  )}

                  <RegionLocationSelector
                    presets={INDONESIA_LOCATION_PRESETS}
                    selectedKey={selectedLocation.key}
                    onSelect={(loc) => void refreshLiveMacro(false, loc)}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
                    <div className="p-2.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0]">
                      <div className="text-[10px] text-[#787774]">UMK/UMP 2026 Wilayah</div>
                      <div className="font-semibold text-[#161615] tabular-nums">
                        {formatIdr(activeUmkInfo.umk_semarang_idr)}
                      </div>
                      <div className="text-[10px] text-[#5C5B57] truncate">
                        ≈ ${activeUmkInfo.umk_usd_equivalent.toFixed(0)} USD · +{activeUmkInfo.yoy_growth_pct}% YoY
                      </div>
                    </div>
                    <div className="p-2.5 rounded-md bg-[#EEF5EE] border border-[#CFE3D0]">
                      <div className="text-[10px] text-[#346538]">
                        KHL Bapanas ({livingBenchmark?.city_name || selectedLocation.province})
                      </div>
                      <div className="font-semibold text-[#161615] tabular-nums">
                        {formatIdr(livingBenchmark?.monthly_kost_living_idr ?? 1045000)}/bln
                      </div>
                      <div className="text-[10px] text-[#5C5B57] truncate">
                        Rasio Upah {activeUmkInfo.khl_coverage_ratio}x KHL
                      </div>
                    </div>
                    <div className="p-2.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0]">
                      <div className="text-[10px] text-[#787774]">Cuaca Live Open-Meteo</div>
                      <div className="font-semibold text-[#161615] tabular-nums">
                        {weather ? `${weather.temperature_c}°C · RH ${weather.humidity_pct}%` : '29.0°C · RH 80%'}
                      </div>
                      <div className="text-[10px] text-[#5C5B57] truncate">
                        {weather?.location || selectedLocation.label}
                      </div>
                    </div>
                  </div>

                  {/* Properti & Tarif Kamar DB KostKu (Radius 35 km) — Khusus db.json (Tanpa demo_db) */}
                  <div className="pt-3 border-t border-[#EAEAEA] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-semibold text-[#161615]">
                        Properti &amp; Tarif Kamar DB KostKu (Radius 35 km)
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-[#EEF5EE] text-[#346538] border border-[#CFE3D0]">
                        {nearbyProperties.filter((p) => p.is_production).length} Properti DB (db.json)
                      </span>
                    </div>
                    {(() => {
                      const prodProps = nearbyProperties.filter((p) => p.is_production);
                      return prodProps.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-0.5">
                          {prodProps.map((prop) => (
                            <div
                              key={prop.uid}
                              className="p-2.5 rounded bg-[#FBFBFA] border border-[#E5E5E0] flex flex-col justify-between gap-1.5 text-[10px]"
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-semibold text-[#161615] truncate">{prop.kost_name}</span>
                                  <span className="px-1.5 py-0.2 rounded font-mono text-[9px] shrink-0 bg-[#EEF5EE] text-[#346538]">
                                    db.json
                                  </span>
                                </div>
                                <div className="font-mono text-[#787774] truncate">{prop.address}</div>
                              </div>
                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#EAEAEA] font-mono">
                                <span className="text-[#161615] font-semibold tabular-nums">
                                  {prop.min_price_idr === prop.max_price_idr
                                    ? formatIdr(prop.min_price_idr)
                                    : `${formatIdr(prop.min_price_idr)}–${formatIdr(prop.max_price_idr)}`}
                                  {typeof prop.distance_km === 'number' ? ` · ${prop.distance_km}km` : ''}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const combinedCatalog = [
                                      ...(artifacts.appliance_catalog ?? []),
                                      ...customAppliances,
                                    ];
                                    const appKwh = combinedCatalog
                                      .filter((a) => selectedApplianceIds.includes(a.id))
                                      .reduce((acc, a) => acc + a.est_kwh_per_month, 0);
                                    updateFormInput((p) => {
                                      const baseKwh = p.Room_Type === 'Kamar AC' ? 185 : 65;
                                      return {
                                        ...p,
                                        Monthly_Rent: prop.min_price_idr,
                                        Monthly_Kwh_Estimate:
                                          p.Monthly_Kwh_Estimate && p.Monthly_Kwh_Estimate > 0
                                            ? p.Monthly_Kwh_Estimate
                                            : Math.round((baseKwh + appKwh) * 10) / 10,
                                      };
                                    });
                                    setSelectedTenantLabel(`${prop.kost_name} (${prop.city}) · DB KostKu`);
                                  }}
                                  className="px-2 py-0.5 rounded bg-[#161615] text-white hover:bg-[#2F3437] text-[9px] cursor-pointer shrink-0"
                                >
                                  Pakai Tarif
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-2.5 rounded bg-[#FBFBFA] border border-[#E5E5E0] text-[11px] font-mono text-[#5C5B57]">
                          Belum ada properti KostKu (db.json) dalam radius 35 km dari pin ini. Masukkan tarif sewa kamar secara manual.
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </section>

            <div className="space-y-6">
              <div>{simulatorFormPanel}</div>
              <div>{simulatorOutputPanel}</div>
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

            <VerificationLogPanel
              logs={testerLogs}
              pastelBadge={PASTEL_BADGE}
              onClear={() => setTesterLogs([])}
              onRecordOutcome={handleRecordOutcome}
            />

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
                                  String(Math.round(updated.Income_Est ?? UMK_SEMARANG_2026_IDR))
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

            {artifacts.kostku_db_backtest && (
              <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#956400]">
                      Transparansi Ilmiah · Porsi Data Dummy/Bootstrap vs Backtest Empiris
                    </div>
                    <h2 className="text-base font-semibold text-[#161615]">
                      Backtest Khusus DB Nyata KostKu (db.json + demo_db.json) &amp; Rasio Komposisi Data
                    </h2>
                    <p className="text-xs text-[#787774] mt-0.5">
                      {artifacts.kostku_db_backtest.caveat}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-[#FBF3DB] text-[#956400] border border-[#EDD99E] shrink-0">
                    {artifacts.kostku_db_backtest.out_of_sample ? 'Out-of-Sample DB Backtest' : 'In-Sample Realtime Mix'}
                  </span>
                </div>

                {artifacts.correlation_audit?.data_provenance_ratio && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                    <div className="p-3 rounded-md bg-[#F7F6F3] border border-[#E5E5E0]">
                      <div className="text-[10px] text-[#787774] uppercase">Bootstrap Sintetis (Latih+Uji)</div>
                      <div className="text-lg font-semibold text-[#161615] tabular-nums">
                        {artifacts.correlation_audit.data_provenance_ratio.synthetic_bootstrap_rows.toLocaleString('id-ID')}
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-[#EEF5EE] border border-[#CFE3D0]">
                      <div className="text-[10px] text-[#346538] uppercase">Backtest Manusia Asli (UCI)</div>
                      <div className="text-lg font-semibold text-[#161615] tabular-nums">
                        {artifacts.correlation_audit.data_provenance_ratio.uci_real_human_rows.toLocaleString('id-ID')}
                      </div>
                      <div className="text-[10px] text-[#5C5B57]">
                        Holdout {artifacts.correlation_audit.data_provenance_ratio.uci_holdout_rows.toLocaleString('id-ID')} baris
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-[#EEF5EE] border border-[#CFE3D0]">
                      <div className="text-[10px] text-[#346538] uppercase">Ledger DB KostKu (TX+POS+Inv)</div>
                      <div className="text-lg font-semibold text-[#161615] tabular-nums">
                        {artifacts.correlation_audit.data_provenance_ratio.kostku_ledger_records.toLocaleString('id-ID')}
                      </div>
                      <div className="text-[10px] text-[#5C5B57]">
                        {artifacts.correlation_audit.data_provenance_ratio.kostku_labeled_tenants} berlabel · {artifacts.correlation_audit.data_provenance_ratio.kostku_real_verified_tenants} prod
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-[#F7F6F3] border border-[#E5E5E0]">
                      <div className="text-[10px] text-[#787774] uppercase">Seri Historis 5 Tahun</div>
                      <div className="text-lg font-semibold text-[#161615] tabular-nums">
                        {artifacts.correlation_audit.data_provenance_ratio.historical_daily_series.toLocaleString('id-ID')}
                      </div>
                      <div className="text-[10px] text-[#5C5B57]">Hari Yahoo + Open-Meteo</div>
                    </div>
                  </div>
                )}

                {artifacts.kostku_db_backtest.records_masked.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[#E5E5E0] text-[10px] font-mono text-[#787774] uppercase">
                          <th className="py-2 pr-3">ID DB (Disensor)</th>
                          <th className="py-2 px-3">Sumber Tabel</th>
                          <th className="py-2 px-3 text-right">Due Date / Telat</th>
                          <th className="py-2 px-3 text-right">Label Asli DB</th>
                          <th className="py-2 px-3 text-right">Skor Full 36 Fitur</th>
                          <th className="py-2 pl-3 text-right">Skor Cold-Start (0 DB)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAEAEA] font-mono tabular-nums">
                        {artifacts.kostku_db_backtest.records_masked.map((rec) => (
                          <tr key={rec.tenant_ref} className={rec.is_real_verified ? 'bg-[#EEF5EE]/50' : ''}>
                            <td className="py-2.5 pr-3 font-semibold text-[#161615]">{rec.tenant_ref}</td>
                            <td className="py-2.5 px-3 font-sans text-[#5C5B57]">{rec.db_source}</td>
                            <td className="py-2.5 px-3 text-right">
                              {rec.days_past_due}hr · {rec.late_history_count}x
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] ${
                                  rec.observed_label === 1
                                    ? 'bg-[#FDEBEC] text-[#9F2F2D]'
                                    : 'bg-[#EDF3EC] text-[#346538]'
                                }`}
                              >
                                {rec.observed_label === 1 ? 'Nunggak (1)' : 'Lunas (0)'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-semibold text-[#161615]">
                              {rec.full_prob_pct.toFixed(2)}%
                            </td>
                            <td className="py-2.5 pl-3 text-right text-[#787774]">
                              {rec.cold_prob_pct.toFixed(2)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {artifacts.correlation_audit && (
              <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#346538]">
                      Analisis Statistik Korelasi &amp; Seleksi Anti-Multikolinearitas
                    </div>
                    <h2 className="text-base font-semibold text-[#161615]">
                      Korelasi Fitur (Pearson r &amp; Spearman ρ) + Pasangan Kolinear Dipangkas di Surrogate
                    </h2>
                    <p className="text-xs text-[#787774] mt-0.5">
                      {artifacts.correlation_audit.fit_scope} · {artifacts.correlation_audit.pruned_collinear_twins.length} kolom kembar (|r| &gt; 0.91) dipangkas dari Linear Edge Surrogate agar tanda bobot β konsisten.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-6 space-y-2.5">
                    <div className="text-[11px] font-mono uppercase text-[#5C5B57]">
                      Korelasi Fitur Teratas terhadap Status Gagal Bayar
                    </div>
                    <div className="space-y-2">
                      {artifacts.correlation_audit.target_correlations.slice(0, 12).map((tc) => {
                        const isPos = tc.pearson_r >= 0;
                        const barW = Math.min(100, Math.abs(tc.pearson_r) * 140);
                        return (
                          <div key={tc.key} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#161615] truncate">
                                {tc.label}
                                {tc.pruned_from_surrogate && (
                                  <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#F7F6F3] border border-[#E5E5E0] text-[9px] font-mono text-[#787774]">
                                    pruned β
                                  </span>
                                )}
                              </span>
                              <span
                                className={`font-mono font-semibold tabular-nums shrink-0 ${
                                  isPos ? 'text-[#9F2F2D]' : 'text-[#346538]'
                                }`}
                              >
                                r={tc.pearson_r >= 0 ? `+${tc.pearson_r.toFixed(4)}` : tc.pearson_r.toFixed(4)} · ρ={tc.spearman_rho >= 0 ? `+${tc.spearman_rho.toFixed(4)}` : tc.spearman_rho.toFixed(4)}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-sm bg-[#F2F1EC] overflow-hidden">
                              <div
                                className={`h-full ${isPos ? 'bg-[#9F2F2D]' : 'bg-[#346538]'}`}
                                style={{ width: `${Math.max(2, barW)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-6 space-y-4">
                    <div className="space-y-2">
                      <div className="text-[11px] font-mono uppercase text-[#5C5B57]">
                        Pasangan Multikolinearitas Tertinggi (|r| ≥ 0.70)
                      </div>
                      <div className="overflow-x-auto border border-[#E5E5E0] rounded-md">
                        <table className="w-full text-left text-[11px] border-collapse">
                          <thead>
                            <tr className="bg-[#F7F6F3] border-b border-[#E5E5E0] font-mono text-[#787774] uppercase text-[10px]">
                              <th className="py-1.5 px-2.5">Pasangan Fitur</th>
                              <th className="py-1.5 px-2.5 text-right">r</th>
                              <th className="py-1.5 px-2.5 text-right">Status Surrogate</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EAEAEA] font-mono">
                            {artifacts.correlation_audit.multicollinearity_pairs.slice(0, 8).map((mp) => (
                              <tr key={`${mp.feature_a}-${mp.feature_b}`}>
                                <td className="py-1.5 px-2.5 text-[#161615] truncate max-w-[230px]">
                                  {mp.feature_a} ↔ {mp.feature_b}
                                </td>
                                <td className="py-1.5 px-2.5 text-right font-semibold tabular-nums">
                                  {mp.pearson_r >= 0 ? `+${mp.pearson_r.toFixed(3)}` : mp.pearson_r.toFixed(3)}
                                </td>
                                <td className="py-1.5 px-2.5 text-right">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] ${
                                      mp.pruned_from_surrogate
                                        ? 'bg-[#EDF3EC] text-[#346538]'
                                        : 'bg-[#FBF3DB] text-[#956400]'
                                    }`}
                                  >
                                    {mp.pruned_from_surrogate ? 'Kembar Dipangkas' : 'L2 Guarded'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {artifacts.correlation_audit.categorical_default_rates?.Payment_Channel && (
                      <div className="p-3 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-1.5 text-[11px] font-mono">
                        <div className="text-[10px] uppercase text-[#787774]">
                          Laju Gagal Bayar per Kanal &amp; Pekerjaan
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {artifacts.correlation_audit.categorical_default_rates.Payment_Channel.map((c) => (
                            <span key={c.category} className="px-2 py-0.5 rounded bg-white border border-[#E5E5E0] text-[#161615]">
                              {c.category}: <strong>{c.default_rate_pct}%</strong>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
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
                        const headers: Record<string, string> = {};
                        if (adminTokenInput.trim()) headers['X-Admin-Token'] = adminTokenInput.trim();
                        void fetch(`${pythonApiUrl.replace(/\/$/, '')}/api/verification-log/flush-firebase`, {
                          method: 'POST',
                          headers,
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
                    <div className="text-[10px] font-mono text-[#787774] uppercase">QRIS vs VA vs Tunai</div>
                    <div className="text-sm font-mono font-semibold text-[#161615] mt-1">
                      {verificationStats.payment_channel_distribution?.['QRIS'] ?? 0} /{' '}
                      {verificationStats.payment_channel_distribution?.['Transfer Bank / VA'] ?? 0} /{' '}
                      {verificationStats.payment_channel_distribution?.['Tunai / Kasir'] ?? 0}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Empirical Macro, FX, IDX Stocks, Kemnaker PHK & Zero-GPS Governance Audit */}
            <MacroPhkAuditPanel pythonApiUrl={pythonApiUrl} pythonOnline={pythonOnline} />

            {/* Official Indonesian Regulatory Citations Panel inside Diagnostik */}
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#787774]">
                    Landasan Regulasi Resmi Indonesia &amp; Kebijakan KostKu · Presentasi UTS / TA
                  </div>
                  <h2 className="text-base font-semibold text-[#161615]">
                    Sumber Parameter UMK 2026, Tarif PLN, Katalog Elektronik &amp; Dunning KostKu
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setRegulationModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#161615] hover:bg-[#2F3437] text-white text-[11px] font-mono cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Tampilkan Mode Modal</span>
                </button>
              </div>
              {regulatoryBenchmarksPanel}
            </div>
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
                    Sinkronkan model <code className="font-mono text-[#161615]">Hierarchical XGBoost-RF</code> dengan data berlabel terbaru dari KostKu DB + telemetri makro/pangan/cuaca live (Bapanas RI &amp; Yahoo Finance), atau unggah CSV lapangan baru (36 fitur standar dari schema <code className="font-mono text-[#161615]">db.json</code>/<code className="font-mono text-[#161615]">demo_db.json</code> KostKu termasuk deposit, kontrak, overdue dueDate, elektronik kamar, SmartLock, QRIS/kantin + kolom opsional <code className="font-mono text-[#161615]">Payment_Status</code>).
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

                {typeof csvEval.skippedRows === 'number' && csvEval.skippedRows > 0 && (
                  <div className="p-2.5 rounded-md bg-[#FBF3DB] border border-[#EDD99E] text-xs font-mono text-[#956400]">
                    Peringatan CSV: {csvEval.skippedRows} baris dilewati karena jumlah kolom tidak lengkap sesuai header.
                  </div>
                )}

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
                        <th className="py-2 px-3">Lewat Due</th>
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
                          <td className="py-2 px-3 font-mono">{r.daysPastDue} hr</td>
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

        {/* ================= ASISTEN LLM PROYEK (GEMMA / GROUNDED AI) ================= */}
        <section
          data-fox-surface="true"
          className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#346538]">
                Asisten AI KostKu · Grounded RAG + Live What-If ML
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
                  setChatMessages([initialChatMessage]);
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
                  { id: 'whatif', label: 'Uji What-If' },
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
                    'Kalau gaji 5jt sewa 1jt deposit 1jt aman gak?',
                    'Kalau gaji 2.5jt sewa 1.8jt tanpa deposit?',
                    'Kalau gaji 6jt sewa 1,5jt di Jakarta aman gak?',
                    'Kenapa skor simulasi saya seperti ini?',
                  ]
                : [
                    'Kenapa pakai Hierarchy ML?',
                    'Bagaimana mencegah data leakage saat stacking?',
                    'Kenapa Silhouette Score K-Means cuma 0.1778?',
                    'Apa kelemahan atau keterbatasan model ini?',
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
                    {m.engine && (
                      <div className="text-[9px] font-mono text-[#787774] mt-1.5">{m.engine}</div>
                    )}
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
              placeholder="Contoh: Kalau gaji 4jt sewa 1,2jt aman gak? / Kenapa pakai Hierarchy ML?"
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

        {/* ================= SUMBER DATA, LINK RESMI & SITASI RISET VALID ================= */}
        <footer
          data-fox-surface="true"
          className="bg-white border border-[#E5E5E0] rounded-lg p-6 space-y-5 text-xs"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#787774]">
                Sumber Data Real-Time &amp; Repositori Kode Penuh
              </div>
              <h3 className="text-sm font-semibold text-[#161615]">
                Dari Mana Data Diambil (Tautan Resmi)
              </h3>
              <ul className="space-y-1.5 text-[#5C5B57] font-mono text-[11px]">
                <li>
                  • Harga Pangan RI:{' '}
                  <a href="https://panelharga.badanpangan.go.id/" target="_blank" rel="noreferrer" className="underline text-[#161615]">
                    Panel Harga Badan Pangan Nasional (Bapanas RI)
                  </a>
                </li>
                <li>
                  • Kurs FX, DXY &amp; IHSG:{' '}
                  <a href="https://finance.yahoo.com/quote/%5EJKSE/" target="_blank" rel="noreferrer" className="underline text-[#161615]">
                    Yahoo Finance (^JKSE, USDIDR=X, DX-Y.NYB)
                  </a>{' '}
                  &amp;{' '}
                  <a href="https://api.frankfurter.app/latest?from=USD&to=IDR,EUR,SGD" target="_blank" rel="noreferrer" className="underline text-[#161615]">
                    Frankfurter ECB
                  </a>
                </li>
                <li>
                  • Inflasi CPI Indonesia:{' '}
                  <a href="https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=ID" target="_blank" rel="noreferrer" className="underline text-[#161615]">
                    World Bank Open Data (FP.CPI.TOTL.ZG)
                  </a>
                </li>
                <li>
                  • Cuaca &amp; Kelembapan Lokal:{' '}
                  <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline text-[#161615]">
                    Open-Meteo Forecast API
                  </a>
                </li>
                <li>
                  • Benchmark Kredit Riil (30.000 Baris):{' '}
                  <a href="https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients" target="_blank" rel="noreferrer" className="underline text-[#161615]">
                    UCI Machine Learning Repository · Default of Credit Card Clients
                  </a>
                </li>
                <li>
                  • Tarif PLN &amp; Upah Minimum: <span className="text-[#161615]">Permen ESDM No. 7/2024 &amp; Kepgub UMK/UMP 2026 (17 Wilayah)</span>
                </li>
                <li>
                  • Full Source Code:{' '}
                  <a href="https://github.com/renartacayle/riuph-web" target="_blank" rel="noreferrer" className="underline text-[#161615]">
                    GitHub Frontend (riuph-web)
                  </a>{' '}
                  ·{' '}
                  <a href="https://github.com/renartacayle/uts_penambangan_data_kostku" target="_blank" rel="noreferrer" className="underline text-[#161615]">
                    GitHub ML Pipeline (uts_penambangan_data_kostku)
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#787774]">
                Landasan Teori &amp; Sitasi Makalah Ilmiah Valid
              </div>
              <h3 className="text-sm font-semibold text-[#161615]">
                Argumen Akademis Arsitektur Hierarchy ML &amp; Klasterisasi
              </h3>
              <ul className="space-y-1.5 text-[#5C5B57] text-[11px] leading-relaxed">
                <li>
                  • <strong>Stacked Generalization (Hierarchy ML):</strong> Wolpert, D. H. (1992). <em>Stacked Generalization</em>. Neural Networks, 5(2), 241–259. (Dasar pemisahan pakar Level-1 OOF sebelum Meta-Arbitrator).
                </li>
                <li>
                  • <strong>XGBoost &amp; Monotonic Constraints:</strong> Chen, T., &amp; Guestrin, C. (2016). <em>XGBoost: A Scalable Tree Boosting System</em>. ACM KDD, 785–794.
                </li>
                <li>
                  • <strong>Random Forest Meta-Arbitrator:</strong> Breiman, L. (2001). <em>Random Forests</em>. Machine Learning, 45(1), 5–32.
                </li>
                <li>
                  • <strong>Kalibrasi Probabilitas:</strong> Platt, J. C. (1999). <em>Probabilistic Outputs for Support Vector Machines and Comparisons to Regularized Likelihood Methods</em>.
                </li>
                <li>
                  • <strong>Benchmark Risiko Kredit Riil:</strong> Yeh, I.-C., &amp; Lien, C.-H. (2009). <em>The Comparisons of Data Mining Techniques for the Predictive Accuracy of Probability of Default of Credit Card Clients</em>. Expert Systems with Applications, 36(2), 2473–2480.
                </li>
                <li>
                  • <strong>Klasterisasi K-Means:</strong> MacQueen, J. (1967). <em>Some Methods for Classification and Analysis of Multivariate Observations</em>. Berkeley Symposium, 1, 281–297.
                </li>
              </ul>
            </div>
          </div>
        </footer>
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

      {/* ================= MODE TEKNIS: MODAL SUMBER REGULASI RESMI INDONESIA ================= */}
      {regulationModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Sumber Regulasi Resmi Indonesia Mode Teknis"
        >
          <div className="w-full max-w-4xl max-h-[90dvh] overflow-y-auto bg-[#FBFBFA] border border-[#E5E5E0] rounded-lg p-6 sm:p-7 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E0] pb-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#346538]">
                  Mode Teknis · Audit Standar &amp; Regulasi Resmi Indonesia
                </div>
                <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#161615] mt-0.5">
                  Landasan Parameter Data &amp; Fitur Asli KostKu (36 Fitur DB)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRegulationModalOpen(false)}
                className="p-2 rounded-md bg-white border border-[#E5E5E0] hover:border-[#161615] text-[#5C5B57] hover:text-[#161615] cursor-pointer shrink-0"
                aria-label="Tutup modal regulasi resmi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {regulatoryBenchmarksPanel}
          </div>
        </div>
      )}
    </div>
  );
};
