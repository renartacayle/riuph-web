import type { DataminingArtifacts } from './dataminingEngine.ts';

export interface ProjectChatContext {
  prob_default_pct?: number;
  tier_title?: string;
  tier_badge?: 'danger' | 'warning' | 'success';
  scoring_mode_used?: 'full_db' | 'cold_start';
  engine?: string;
  discretionary_cash_idr?: number;
  total_room_bill_idr?: number;
  bill_to_income_ratio?: number;
  rent_to_income_ratio?: number;
  Monthly_Rent?: number;
  Income_Est?: number;
  Deposit_IDR?: number;
  Basic_Living_Cost?: number;
  Late_History_Count?: number;
  Days_Past_Due?: number;
  Room_Type?: string;
  Dependents_Count?: number;
  Commute_Distance_Km?: number;
  stage_breakdown?: {
    level1_env_expert_pct: number;
    level1_fin_expert_pct: number;
    level2_soft_vote_pct: number;
    level3_rf_final_pct: number;
  };
  top_drivers?: Array<{ key: string; raw: number; z_score: number }>;
}

function formatIdrLocal(val: number | undefined): string {
  if (val === undefined || !Number.isFinite(val)) return 'Rp 0';
  const rounded = Math.round(val);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}Rp ${Math.abs(rounded).toLocaleString('id-ID')}`;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function scoreIntentPhrases(qNorm: string, weightedTerms: Array<[string, number]>): number {
  let total = 0;
  for (const [term, weight] of weightedTerms) {
    if (term.includes(' ') || term.includes('-')) {
      if (qNorm.includes(term)) total += weight;
    } else if (term.length <= 4) {
      if (new RegExp(`\\b${escapeRegExp(term)}\\b`).test(qNorm)) total += weight;
    } else {
      if (new RegExp(`\\b${escapeRegExp(term)}`).test(qNorm)) total += weight;
    }
  }
  return total;
}

function buildSimulationExplanation(
  simCtx: ProjectChatContext,
  artifacts: DataminingArtifacts
): string {
  if (simCtx.prob_default_pct === undefined) {
    return (
      'Belum ada konteks simulasi aktif yang dikirim. Silakan klik tombol Calculate di tab Kalkulasi ' +
      'lalu tanyakan kembali agar saya bisa membedah alasan skor risikonya secara spesifik.'
    );
  }
  const pm = artifacts.primary_model;
  const tier = simCtx.tier_title || simCtx.tier_badge || 'Tidak diketahui';
  const modeUsed = simCtx.scoring_mode_used || 'full_db';
  const lines: string[] = [
    `Hasil simulasi aktif saat ini: probabilitas gagal bayar ${simCtx.prob_default_pct.toFixed(2)}% (${tier}) · mode ${modeUsed}.`,
  ];
  const reasons: string[] = [];

  if (simCtx.discretionary_cash_idr !== undefined) {
    if (simCtx.discretionary_cash_idr < 0) {
      reasons.push(
        `Kas bebas riil defisit ${formatIdrLocal(simCtx.discretionary_cash_idr)} (pengeluaran pokok + tagihan melebihi pendapatan)`
      );
    } else {
      reasons.push(`Kas bebas riil tersisa ${formatIdrLocal(simCtx.discretionary_cash_idr)} per bulan`);
    }
  }
  if (simCtx.bill_to_income_ratio !== undefined) {
    const bti = simCtx.bill_to_income_ratio;
    const label = bti > 0.5 ? 'sangat berat (>50%)' : bti > 0.35 ? 'moderat (35%–50%)' : 'aman (≤35%)';
    reasons.push(`Rasio tagihan kamar/pendapatan = ${(bti * 100).toFixed(1)}% (${label})`);
  }
  if (simCtx.Late_History_Count !== undefined || simCtx.Days_Past_Due !== undefined) {
    const lateN = Math.round(simCtx.Late_History_Count ?? 0);
    const dpdN = Math.round(simCtx.Days_Past_Due ?? 0);
    if (lateN > 0 || dpdN > 0) {
      reasons.push(`Ada riwayat telat ${lateN}x dan keterlambatan berjalan ${dpdN} hari (DPD)`);
    } else {
      reasons.push(
        'Riwayat telat 0x & DPD 0 hari (jika skor tetap tinggi, pemicu utamanya adalah tekanan rasio tagihan/defisit kas)'
      );
    }
  }
  if (simCtx.Deposit_IDR !== undefined && simCtx.Monthly_Rent !== undefined && simCtx.Monthly_Rent > 0) {
    const cov = simCtx.Deposit_IDR / Math.max(simCtx.Monthly_Rent, 1);
    reasons.push(
      `Deposit ${formatIdrLocal(simCtx.Deposit_IDR)} menutup ${cov.toFixed(2)}x sewa bulanan (${formatIdrLocal(simCtx.Monthly_Rent)})`
    );
  }
  if (simCtx.Income_Est !== undefined) {
    const bits: string[] = [`Pendapatan ${formatIdrLocal(simCtx.Income_Est)}`];
    if (simCtx.total_room_bill_idr !== undefined) {
      bits.push(`Total tagihan kamar ${formatIdrLocal(simCtx.total_room_bill_idr)}`);
    }
    if (simCtx.Basic_Living_Cost !== undefined) {
      bits.push(`KHL Bapanas ${formatIdrLocal(simCtx.Basic_Living_Cost)}`);
    }
    reasons.push(bits.join(', '));
  }

  if (reasons.length > 0) {
    lines.push('Faktor utama yang menjelaskan skor ini:\n' + reasons.map((r) => `- ${r}`).join('\n'));
  }

  const sb = simCtx.stage_breakdown;
  if (sb && sb.level1_env_expert_pct !== undefined && sb.level1_fin_expert_pct !== undefined) {
    const wEnv = Math.round((pm.w_env ?? 0.2) * 100);
    const wFin = Math.round((pm.w_fin ?? 0.8) * 100);
    const warnPct = ((pm.warning_threshold ?? 0.38) * 100).toFixed(1);
    const critPct = ((pm.calibrated_threshold ?? 0.805) * 100).toFixed(1);
    lines.push(
      `Alur otak Hierarchy: Env Expert ${sb.level1_env_expert_pct}% (w=${wEnv}%) + Fin Expert ${sb.level1_fin_expert_pct}% (w=${wFin}%) → Soft-Vote ${sb.level2_soft_vote_pct}% → Final ${sb.level3_rf_final_pct}% (Ambang Kuning ${warnPct}%, Merah ${critPct}%).`
    );
  }
  if (simCtx.top_drivers && simCtx.top_drivers.length > 0) {
    const drv = simCtx.top_drivers
      .slice(0, 3)
      .filter((d) => Boolean(d.key))
      .map((d) => `${d.key} (z=${d.z_score >= 0 ? '+' : ''}${d.z_score.toFixed(2)})`)
      .join(', ');
    if (drv) lines.push(`Fitur paling menonjol (z-score): ${drv}.`);
  }
  return lines.join('\n');
}

export function answerProjectQuestion(
  question: string,
  artifacts: DataminingArtifacts,
  context: ProjectChatContext = {}
): string {
  const pm = artifacts.primary_model;
  const pmM = pm.metrics;
  const csM = artifacts.cold_start_model?.metrics;
  const km = artifacts.kmeans_clusters;
  const benchmarks = artifacts.benchmarks ?? [];
  const ablation = artifacts.ablation ?? [];

  const qNorm = question.toLowerCase().trim().replace(/\s+/g, ' ');
  const qClean = qNorm.replace(/[^\w\s-]/g, ' ');

  const bmLines = benchmarks
    .slice(0, 6)
    .map(
      (b) =>
        `- ${b.name}: ROC-AUC ${b.roc_auc}, PR-AUC ${b.pr_auc}, P ${(b.precision * 100).toFixed(1)}%, R ${(b.recall * 100).toFixed(1)}%`
    );
  const abLines = ablation
    .slice(0, 4)
    .map((a) => `- ${a.stage}: AUC ${a.roc_auc}, PR-AUC ${a.pr_auc}`);
  const clLines = (km?.clusters ?? []).map(
    (c) =>
      `- ${c.label}: ${c.share_pct}% populasi, default ${c.default_rate_pct}%, rata-rata Bill/Income ${c.avg_bill_to_income}x, kas bebas ${formatIdrLocal(c.avg_discretionary_cash_idr)}`
  );

  const wEnv = Math.round((pm.w_env ?? 0.2) * 100);
  const wFin = Math.round((pm.w_fin ?? 0.8) * 100);
  const warnPct = ((pm.warning_threshold ?? 0.38) * 100).toFixed(1);
  const critPct = ((pm.calibrated_threshold ?? 0.805) * 100).toFixed(1);
  const critUpperWarn = ((pm.calibrated_threshold ?? 0.805) * 100 - 0.1).toFixed(1);

  const intents: Array<{ name: string; terms: Array<[string, number]>; build: () => string }> = [
    {
      name: 'greeting',
      terms: [
        ['selamat pagi', 3], ['selamat siang', 3], ['selamat sore', 3], ['selamat malam', 3],
        ['terima kasih', 3], ['siapa kamu', 3], ['kamu siapa', 3], ['apa kabar', 3],
        ['halo', 2], ['hai', 2], ['hello', 2], ['hi', 2], ['makasih', 2], ['tes', 2], ['test', 2], ['p', 1],
      ],
      build: () =>
        'Halo! Saya Asisten Proyek KostKu Risk Intelligence (Grounded Project RAG, tanpa API key eksternal). ' +
        'Anda bisa menanyakan:\n' +
        '- Kenapa skor simulasi aktif tinggi/rendah?\n' +
        '- Arsitektur Hierarchy ML (XGBoost → Soft-Voting → Meta-RF)\n' +
        '- Visualisasi K-Means tanpa label vs berlabel\n' +
        '- Perbandingan akurasi antar model & ablation study\n' +
        '- Sumber data asli, sintetis, API live, Self-Learning, atau sitasi ilmiah',
    },
    {
      name: 'simulation_explain',
      terms: [
        ['kenapa tinggi', 3], ['kenapa rendah', 3], ['kenapa merah', 3], ['kenapa kuning', 3],
        ['kenapa hijau', 3], ['kenapa aman', 3], ['kenapa bahaya', 3], ['kenapa nunggak', 3],
        ['status saat ini', 3], ['prediksi aktif', 3], ['kas bebas', 3], ['simulasi aktif', 3],
        ['simulasi', 2], ['hasil', 2], ['skor', 2], ['probabilitas', 2], ['defisit', 2],
        ['gaji', 2], ['sewa', 2], ['calculate', 2], ['hitung', 2], ['prediksi', 1],
      ],
      build: () => buildSimulationExplanation(context, artifacts),
    },
    {
      name: 'hierarchy_architecture',
      terms: [
        ['hierarchy ml', 3], ['level 1', 3], ['level 2', 3], ['level 3', 3],
        ['random forest', 3], ['soft-voting', 3], ['soft voting', 3], ['meta-rf', 3],
        ['modelnya apa', 3], ['pakai hierarchy', 3], ['otak ai', 3],
        ['hierar', 2], ['arsitektur', 2], ['xgboost', 2], ['stacking', 2],
        ['monoton', 2], ['platt', 2], ['kalibrasi', 2], ['algoritma', 2], ['otak', 2], ['voting', 2], ['ml', 1],
      ],
      build: () =>
        `Arsitektur utama memakai Hierarchical Level Voting (3 level), bukan model tunggal:\n` +
        `1) Level 1 (2 Pakar XGBoost + Monotonic Constraints, 3-Fold OOF): Pakar Lingkungan/IoT/Makro (w=${wEnv}%) dan Pakar Keuangan/Tagihan (w=${wFin}%).\n` +
        `2) Level 2 (Dynamic Soft-Voting): menggabungkan kedua skor OOF membentuk 6 meta-fitur (termasuk interaksi meta_env_x_fin & gap konflik meta_expert_gap).\n` +
        `3) Level 3 (Meta Random Forest + Platt Sigmoid): mengkalibrasi probabilitas akhir sehingga mencapai ROC-AUC ${pmM.roc_auc.toFixed(4)} dan Precision ${(pmM.precision * 100).toFixed(2)}%.\n` +
        'Alasan utamanya (Wolpert 1992): agar fitur dunning tidak menenggelamkan sinyal perilaku kamar/IoT dan tekanan makro.',
    },
    {
      name: 'kmeans_clustering',
      terms: [
        ['tanpa label', 3], ['unsupervised', 3], ['berlabel', 3],
        ['k-means', 3], ['kmeans', 3], ['silhouette', 3],
        ['cluster', 2], ['klaster', 2], ['pca', 2], ['segmentasi', 2],
      ],
      build: () =>
        `Visualisasi K-Means (k=4, PCA 2D, Silhouette Score ${km?.silhouette_score ?? 0.1778}) memetakan data dalam 2 mode:\n` +
        '1) Tanpa Label: mengelompokkan penghuni murni dari kemiripan 8 fitur likuiditas & perilaku.\n' +
        '2) Berlabel (Payment_Status): menimpa warna kelas Lunas vs Nunggak untuk menguji separasi risiko alami:\n' +
        (clLines.length > 0 ? clLines.join('\n') : 'Data cluster aktif di tab Data Input AI.'),
    },
    {
      name: 'model_comparison_eval',
      terms: [
        ['perbandingan model', 3], ['bandingkan model', 3], ['ablation study', 3],
        ['pr-auc', 3], ['roc-auc', 3], ['confusion matrix', 3], ['logistic regression', 3],
        ['evaluasi', 2], ['akurasi', 2], ['roc', 2], ['auc', 2], ['precision', 2],
        ['presisi', 2], ['recall', 2], ['f1', 2], ['brier', 2], ['benchmark', 2],
        ['banding', 2], ['perbandingan', 2], ['cart', 2], ['logistic', 2],
        ['ablation', 2], ['ablasi', 2], ['threshold', 2], ['ambang', 2], ['confusion', 2], ['holdout', 2],
      ],
      build: () =>
        `Hasil evaluasi Holdout 200.000 baris (dari 1.000.000 data):\n` +
        `- Model Utama Hierarchical XGBoost→RF: ROC-AUC ${pmM.roc_auc.toFixed(4)}, PR-AUC ${pmM.pr_auc.toFixed(4)}, Precision ${(pmM.precision * 100).toFixed(2)}%, Recall ${(pmM.recall * 100).toFixed(2)}%, F1 ${pmM.f1_score.toFixed(4)}, Brier ${((pmM as { brier_score?: number }).brier_score ?? 0.0882).toFixed(4)}.\n` +
        (bmLines.length > 0 ? `Perbandingan antar model:\n${bmLines.join('\n')}\n` : '') +
        (abLines.length > 0 ? `Ablation 4 tahap:\n${abLines.join('\n')}` : ''),
    },
    {
      name: 'data_sources_synthetic',
      terms: [
        ['data sintetis', 3], ['1 juta', 3], ['data asli', 3], ['data dummy', 3], ['empirical anchored', 3],
        ['sintetis', 2], ['synthe', 2], ['dummy', 2], ['asli', 2], ['empiris', 2],
        ['dataset', 2], ['1m', 2], ['uci', 2], ['ledger', 2], ['valid', 2], ['anchored', 2], ['backtest', 2],
      ],
      build: () =>
        'Transparansi Data Asli vs Sintetis (Empirical-Anchored Synthesis):\n' +
        '- Data Empiris Asli: 30.000 debitur UCI Default Credit (Yeh & Lien, 2009), 2.251 record ledger, dan 23 record DB KostKu (5 berlabel untuk backtest).\n' +
        '- Data Latih (1.000.000 baris): disintesis secara kausal dengan menjangkarkan distribusi ke data empiris & seri makro 5 tahun karena label produksi KostKu masih sedikit.\n' +
        '- Validasi Out-of-Sample: model diuji terpisah pada data UCI asli dan backtest DB KostKu, ditambah loop Self-Learning agar makin banyak data nyata masuk.',
    },
    {
      name: 'live_api_macro',
      terms: [
        ['sumber data', 3], ['harga pangan', 3], ['open-meteo', 3], ['api live', 3], ['google maps', 3],
        ['bapanas', 2], ['pangan', 2], ['beras', 2], ['telur', 2], ['kedelai', 2], ['tepung', 2],
        ['khl', 2], ['makro', 2], ['ihsg', 2], ['dxy', 2], ['kurs', 2], ['usd', 2], ['dolar', 2],
        ['cpi', 2], ['inflasi', 2], ['cuaca', 2], ['suhu', 2], ['umk', 2], ['ump', 2],
        ['gmaps', 2], ['maps', 2], ['gps', 2], ['lokasi', 2], ['wilayah', 2], ['sumber', 1], ['api', 1],
      ],
      build: () =>
        'Seluruh telemetri eksternal (panel kiri AUTO FILL · API) ditarik real-time dari sumber resmi:\n' +
        '- Pangan & KHL: Panel Harga Bapanas RI (Beras, Telur, Daging Ayam, Minyak, Gula, Bawang, Cabai, Kedelai, & Tepung).\n' +
        '- Makro & FX: Yahoo Finance (^JKSE IHSG, USDIDR=X, DX-Y.NYB, JPY 20D Vol) & Frankfurter ECB.\n' +
        '- Inflasi: World Bank CPI Indonesia (FP.CPI.TOTL.ZG).\n' +
        '- Cuaca & Lokasi: Open-Meteo (Suhu & RH) berbasis koordinat Google Maps tanpa melacak GPS pribadi.\n' +
        '- Upah & Listrik: Kepgub UMK/UMP 2026 (17 wilayah) & Tarif PLN Permen ESDM No. 7/2024.',
    },
    {
      name: 'inputs_features',
      terms: [
        ['sumber dana', 3], ['input utama', 3], ['input opsional', 3], ['42 input', 3], ['36 fitur', 3],
        ['input', 2], ['fitur', 2], ['kolom', 2], ['42', 2], ['36', 2], ['utama', 1], ['opsional', 1],
        ['variabel', 2], ['elektronik', 2], ['pln', 2], ['kwh', 2], ['smartlock', 2],
        ['kantin', 2], ['komuter', 2], ['tanggungan', 2],
      ],
      build: () =>
        'Model menggunakan 42 input (36 kanonik + 6 extended) yang di UI dipisah 3 kelompok:\n' +
        '- AUTO FILL · API (Read-Only): KHL Bapanas, harga pangan, CPI, DXY, kurs FX, IHSG, JPY Vol, UMK 2026, dan cuaca.\n' +
        '- FILL MANUAL · UTAMA (15 field inti di Full-DB): sewa, pendapatan, deposit, pekerjaan, sumber dana, tipe kamar/kontrak, skema/golongan PLN, riwayat telat, DPD, invoice lunas, kanal bayar, durasi kontrak, lama huni, tanggungan, jarak komuter.\n' +
        '- OPSIONAL (11 field lanjutan + katalog elektronik custom): denda harian, kerusakan, keluhan, rating, beban kWh, SmartLock, tamu menginap, kantin, serta 3 tren delta bulanan.',
    },
    {
      name: 'cold_start_non_kost',
      terms: [
        ['cold-start', 3], ['cold start', 3], ['calon baru', 3], ['0 histori', 3],
        ['tanpa data kost', 3], ['non-kost', 3], ['non kost', 3], ['sewa 0', 3],
      ],
      build: () =>
        'Router otomatis menangani kasus tanpa riwayat DB KostKu:\n' +
        `- Cold-Start (calon penghuni baru / 0 histori): fitur invoice, dunning, dan SmartLock dimatikan; model beralih ke Platt Monotonic XGBoost (ROC-AUC ${(csM?.roc_auc ?? 0.8269).toFixed(4)}, Precision ${((csM?.precision ?? 0.8453) * 100).toFixed(2)}%) berbasis gaji vs sewa, deposit, sumber dana, tanggungan, komuter, KHL, dan makro.\n` +
        '- Non-Kost (Sewa = Rp 0): seluruh biaya listrik kamar, denda, dan kantin otomatis di-nolkan agar tidak menimbulkan beban fiktif.',
    },
    {
      name: 'self_learning_security',
      terms: [
        ['self-learning', 3], ['self learning', 3], ['belajar sendiri', 3], ['data poisoning', 3],
        ['x-admin-token', 3], ['input asal', 3], ['outcome', 2], ['poisoning', 2],
        ['iseng', 2], ['verifikasi', 2], ['firebase', 2], ['privasi', 2],
        ['sensor', 2], ['blur', 2], ['admin', 2], ['retrain', 2],
      ],
      build: () =>
        'Mekanisme Self-Learning memakai Human-in-the-Loop Verified Retraining (aman dari data poisoning):\n' +
        '1) Setiap kalkulasi hanya dicatat sebagai log audit tersensor (tanpa PII, nama diblur) ke ml_verification_logs.jsonl & Firebase /kostku_db/ml_verification_logs bersama input_payload.\n' +
        '2) Input simulasi tanpa label TIDAK langsung melatih ulang model — hanya rekaman yang sudah dikonfirmasi outcome nyatanya (actual_outcome = 0 Lunas atau 1 Nunggak) yang ditarik ke extra_train_df.\n' +
        '3) Endpoint retrain (/api/train/realtime & /api/train/csv) diproteksi header X-Admin-Token (HTTP 401 jika kosong) serta rate-limiter.',
    },
    {
      name: 'deposit_contract_sla',
      terms: [
        ['kontrak digital', 3], ['grace period', 3], ['rekomendasi sla', 3],
        ['deposit', 2], ['jaminan', 2], ['kontrak', 2], ['ttd', 2], ['denda', 2],
        ['dunning', 2], ['grace', 2], ['sla', 2], ['tier', 2], ['rekomendasi', 2], ['tindakan', 2],
      ],
      build: () =>
        'Proteksi Deposit, Kontrak & 3-Tier SLA KostKu:\n' +
        '- Deposit & TTD Kontrak Digital dihitung sebagai Deposit_Coverage_Ratio dan Net_Deposit_IDR untuk menekan risiko skip/gagal bayar (perbandingan head-to-head tersedia di tab Data Input AI).\n' +
        '- Dunning memakai grace period 2 hari, lalu denda harian sesuai kebijakan KostKu.\n' +
        `- Ambang 3-Tier SLA: Hijau/Aman (< ${warnPct}%), Kuning/Waspada (${warnPct}%–${critUpperWarn}%), Merah/Kritis (≥ ${critPct}%).`,
    },
    {
      name: 'edge_deploy_code',
      terms: [
        ['tiny-gbdt', 3], ['source code', 3], ['full code', 3],
        ['edge', 2], ['distil', 2], ['offline', 2], ['browser', 2], ['deploy', 2],
        ['github', 2], ['code', 2], ['kode', 2], ['repo', 2], ['cloudflare', 2],
        ['tunnel', 2], ['api-ml', 2],
      ],
      build: () =>
        'Deploy Online, Edge AI & Full Source Code:\n' +
        '- Web Live: https://riuph.me/datamining (Cloudflare Pages) · API Live: https://api-ml.riuph.me (Cloudflare Tunnel → Flask port 5050).\n' +
        '- Browser Offline Fallback: Edge Tiny-GBDT hasil distilasi (85 pohon Full-DB + 30 pohon Cold-Start) dengan 7/7 tier parity terhadap backend Python.\n' +
        '- Repositori GitHub (Public): renartacayle/riuph-web (Frontend) & renartacayle/uts_penambangan_data_kostku (Pipeline ML, API & Generator PDF).',
    },
    {
      name: 'citations_papers',
      terms: [
        ['daftar pustaka', 3], ['sitasi ilmiah', 3], ['makalah ilmiah', 3],
        ['sitasi', 2], ['referensi', 2], ['makalah', 2], ['jurnal', 2], ['paper', 2],
        ['pustaka', 2], ['kutipan', 2], ['teori', 2], ['wolpert', 2], ['breiman', 2],
        ['chen', 2], ['yeh', 2], ['macqueen', 2], ['guestrin', 2],
      ],
      build: () =>
        'Sitasi ilmiah utama yang menopang proyek (total 16 referensi di PDF):\n' +
        '- Wolpert (1992) — Stacked Generalization (landasan Hierarchy ML OOF).\n' +
        '- Chen & Guestrin (2016) — XGBoost: A Scalable Tree Boosting System (KDD).\n' +
        '- Breiman (2001) — Random Forests (hakim akhir Level-3 Meta-RF).\n' +
        '- Platt (1999) — Kalibrasi Probabilitas Sigmoid.\n' +
        '- Yeh & Lien (2009) — Benchmark 30.000 debitur UCI Default Credit.\n' +
        '- MacQueen (1967) — K-Means Clustering.',
    },
    {
      name: 'project_identity_goal',
      terms: [
        ['tujuan proyek', 3], ['latar belakang', 3], ['rumusan masalah', 3], ['siapa pembuat', 3],
        ['tujuan', 2], ['pembuat', 2], ['penulis', 2], ['oscar', 2], ['dosen', 2],
        ['junta', 2], ['udinus', 2], ['ftik', 2], ['uas', 2], ['uts', 2], ['manfaat', 2],
      ],
      build: () =>
        'Identitas & Tujuan Proyek KostKu Risk Intelligence:\n' +
        '- Mahasiswa: Oscar Herdian Wijaya (A11.2025.16309) · Dosen: Junta Zeniarja, M.Kom (Penambangan Data FTIK UDINUS).\n' +
        '- Tujuan: mendeteksi dini risiko keterlambatan/gagal bayar sewa kost (H-10 hingga pre-screening calon penghuni baru) ' +
        'dengan menggabungkan tagihan/kontrak KostKu, perilaku kamar/IoT, dan tekanan makro-pangan real-time, lalu memetakan tindakan ke 3-Tier SLA.',
    },
  ];

  const scored = intents
    .map((intent) => ({
      score: scoreIntentPhrases(qClean, intent.terms),
      name: intent.name,
      build: intent.build,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return (
      `Maaf, pertanyaan "${question.slice(0, 120)}" berada di luar cakupan basis pengetahuan proyek KostKu ` +
      '(Asisten ini berjalan mode Grounded Project RAG tanpa API LLM eksternal agar bebas halusinasi).\n\n' +
      'Topik yang bisa saya jawab akurat:\n' +
      '- Diagnosa hasil simulasi aktif (contoh: "Kenapa skor simulasi saya tinggi?")\n' +
      '- Arsitektur Hierarchy ML (XGBoost → Soft-Voting → Meta-RF)\n' +
      '- K-Means clustering (tanpa label vs berlabel)\n' +
      '- Perbandingan akurasi model & ablation study\n' +
      '- Data asli vs sintetis, API live Bapanas/Makro, 42 input\n' +
      '- Cold-Start, Self-Learning anti-poisoning, deposit/SLA, deploy/GitHub, & sitasi makalah'
    );
  }

  const top = scored[0];
  const parts = [top.build().trim()];
  if (scored.length > 1 && top.name !== 'greeting') {
    const sec = scored[1];
    if (sec.name !== 'greeting' && sec.score >= 3 && sec.score >= top.score * 0.6) {
      parts.push(sec.build().trim());
    }
  }
  return parts.join('\n\n');
}
