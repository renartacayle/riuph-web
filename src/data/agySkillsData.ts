export interface AgySkill {
  id: string;
  name: string;
  category: 'Cognitive' | 'Frontend/UX' | 'Security' | 'Domain Engine' | 'Mobile/Flutter' | 'Science' | 'Platform SDK';
  badge: string;
  summary: string;
  description: string;
  example: string;
  tags: string[];
}

export const AGY_SKILLS_DATA: AgySkill[] = [
  // ========================================================
  // 1. COGNITIVE & EXECUTION DISCIPLINE (ALWAYS-ON & GATES)
  // ========================================================
  {
    id: 'deep-think',
    name: 'deep-think',
    category: 'Cognitive',
    badge: 'ALWAYS-ON PROTOCOL',
    summary: 'Penalaran mendalam System 2 thinking, multi-pass reflection loop, dan eksplorasi lateral.',
    description: 'Menjalankan loop refleksi internal berulang hingga tingkat keyakinan tinggi (Cs >= 0.90) sebelum mengambil kesimpulan arsitektur. Menguji sudut pandang alternatif (SCAMPER, Inversion, First-Principles) dan menolak jawaban dangkal/repetitif.',
    example: 'Input: "Bagaimana cara mendesain failover offline untuk POS LaundryHub tanpa duplikasi nota?" -> Menganalisis race condition, mendesain algoritma UUID v7 berbasis timestamp milidetik lokal + machine ID, dan memverifikasi edge-case sebelum coding.',
    tags: ['System 2', 'Iterative Reflection', 'First-Principles', 'Architecture']
  },
  {
    id: 'unlazy',
    name: 'unlazy',
    category: 'Cognitive',
    badge: 'EXECUTION DISCIPLINE',
    summary: 'Protokol ketuntasan 100% tanpa kompromi, zero-shortcut, dan no placeholders.',
    description: 'Melarang keras penulisan placeholder (// TODO, /* implement later */, komentar penundaan, atau mock fiktif). Menerapkan 4-pass leaf discipline (implementasi penuh -> review domain expert -> eliminasi cacat -> polesan akhir) dan pembuktian hasil berbasis Acceptance Gates.',
    example: 'Command: /unlazy buatkan endpoint webhook pembayaran QRIS -> Menulis seluruh logic HMAC-SHA256, parsing payload, idempotency check, storage database, hingga unit test runnable tanpa menyisakan 1 baris pun TODO.',
    tags: ['Zero-Shortcuts', 'Acceptance Gates', '4-Pass Leaf', 'Full Code']
  },
  {
    id: 'antislop',
    name: 'antislop',
    category: 'Cognitive',
    badge: 'QUALITY GATE',
    summary: 'Eliminasi pola kode malas, copywriting klise AI, dan estetika visual generik.',
    description: 'Secara otomatis mendeteksi dan menolak: (1) Copywriting basi AI ("In today\'s fast-paced digital world", "Supercharge your workflow"), (2) Pola kode malas (silent catch, unhandled promise, unsafe cast), (3) UI cliché AI (gradasi ungu/biru default, hero raksasa monoton), dan (4) Komentar repetitif.',
    example: 'Otomatis aktif saat mendesain UI atau copywriting landing page: Membuang kalimat promosi kosong AI dan menggantinya dengan proposisi nilai teknis yang tajam dan presisi.',
    tags: ['Anti-AI Cliché', 'Clean Code', 'Precision Copy', 'Design Quality']
  },
  {
    id: 'chisel',
    name: 'chisel',
    category: 'Cognitive',
    badge: 'SPEC & TOKEN OPTIMIZER',
    summary: 'Penataan spesifikasi teknis fitur dan pemotongan pemborosan token LLM > 50%.',
    description: 'Mengelola lifecycle fitur secara bertahap (Draft -> Ready -> In-Progress -> Shipped -> Archived). Mengunci scope dependensi file sehingga mencegah agen berhalusinasi atau membangun kode yang tidak diminta.',
    example: 'Command: /chisel buat spec modul billing utilitas KostKu -> Menghasilkan struktur spesifikasi modular di .chisel/ yang memisahkan schema DB, API route, dan UI logic tanpa membebani context window.',
    tags: ['Specification', 'Token Reduction', 'Scope Locking', 'Lifecycle']
  },
  {
    id: 'audit-loop',
    name: 'audit-loop',
    category: 'Cognitive',
    badge: 'CLOSED-LOOP QA',
    summary: 'Autonomous closed-loop quality gate dengan subagent Auditor independen.',
    description: 'Mekanisme loop verifikasi otomatis menggunakan subagent Auditor untuk menginspeksi hasil kerja agen utama. Auditor menerbitkan Flag penanda terisolasi dengan lokasi presisi (file:line), code snippet, root cause, dan rencana perbaikan bertahap.',
    example: 'Command: /audit-loop periksa refactoring App.tsx -> Auditor memindai kode, mendeteksi potensi memory leak atau import tak terpakai, dan mewajibkan agen utama memperbaiki tiap flag sebelum ditutup.',
    tags: ['Subagent Auditor', 'Closed-Loop', 'Root Cause', 'Quality Gate']
  },
  {
    id: 'upgrade-loop',
    name: 'upgrade-loop',
    category: 'Cognitive',
    badge: 'MODERNIZATION ENGINE',
    summary: 'Autonomous iterative evolution & modernization engine untuk codebase dan arsitektur.',
    description: 'Mekanisme loop peningkatan sistematis (Pass 1 -> Pass N) melalui siklus: Gap Analysis -> Sintesis Vektor Peningkatan (Performa, Keamanan, DX/UX, Resiliensi) -> Refactoring Bedah -> Verifikasi Kualitas Tertutup -> Benchmark Delta Hasil.',
    example: 'Command: /upgrade-loop upgrade stack riuph-web dari Vite 5 ke Vite 6 -> Menganalisis breaking changes, mengupdate konfigurasi plugin, menjalankan build, menguji kompatibilitas, dan membuktikan hasil akhir lolos build.',
    tags: ['Iterative Evolution', 'Refactoring', 'Benchmarking', 'Modernization']
  },
  {
    id: 'council',
    name: 'council',
    category: 'Cognitive',
    badge: 'MULTI-AGENT DEBATE',
    summary: 'Memanggil dewan multi-subagent dinamis untuk mendebat keputusan arsitektur.',
    description: 'Membuka forum perdebatan independen antar subagent dengan keahlian berbeda untuk menguji trade-off, kelemahan, dan keunggulan suatu keputusan teknis sebelum dieksekusi.',
    example: 'Command: /council 3 SQLite vs PostgreSQL untuk KostKu Multi-Cabang -> Subagent 1, 2, dan 3 beradu argumen tentang konkurensi write, biaya operasional, dan replikasi cloud.',
    tags: ['Multi-Agent', 'Architecture Debate', 'Trade-off Analysis', 'Consensus']
  },

  // ========================================================
  // 2. FRONTEND, DESIGN & RUNTIME PERCEPTION
  // ========================================================
  {
    id: 'ui-ux-pro-max',
    name: 'ui-ux-pro-max',
    category: 'Frontend/UX',
    badge: 'DESIGN INTELLIGENCE',
    summary: 'Database 192 palet warna industri, 74 kombinasi font, 17 preset GSAP, dan standar WCAG.',
    description: 'Menyuntikkan framework desain profesional langsung ke alur coding agen: layout structure & conversion pattern, semantic color tokens, eliminasi tampilan generik, transisi micro-interaction, dan kepatuhan kontras 4.5:1 serta touch target 44px.',
    example: 'Command: /ui-ux-pro-max rancang UI dashboard SaaS ritel modern -> Memilih palet Slate-Cyan, font Inter + JetBrains Mono, kartu dengan focus ring keyboard, dan layout adaptif 4 breakpoint.',
    tags: ['192 Palettes', '74 Font Pairings', 'GSAP Animation', 'WCAG Contrast']
  },
  {
    id: 'taste-skill',
    name: 'taste-skill',
    category: 'Frontend/UX',
    badge: 'VISUAL CRAFTSMANSHIP',
    summary: 'Master anti-slop frontend & visual design system untuk landing page kelas dunia.',
    description: 'Menerapkan estetika tingkat tinggi (Minimalist, Swiss High-Tech, Brutalist Terukur) pada landing page perusahaan. Menata layout grid yang berirama, pencahayaan ambient radial glow, dan hierarki visual yang berwibawa.',
    example: 'Digunakan saat mendesain ulang riuph.me: Mengubah tampilan terminal dev mentah menjadi website utama holding perusahaan dengan trust badges dan katalog produk unggulan.',
    tags: ['Brutalist', 'Swiss Style', 'High-End Landing', 'Editorial UI']
  },
  {
    id: 'generative_ui',
    name: 'generative_ui',
    category: 'Frontend/UX',
    badge: 'INTERACTIVE EMBEDS',
    summary: 'Merender widget HTML/Tailwind interaktif langsung di chat atau artifact side-pane.',
    description: 'Membangun antarmuka pengguna interaktif mandiri yang menggunakan token tema host sistem (--card, --background, --foreground), skrip logika inline, dan responsive controls.',
    example: 'Membuat widget interaktif riuph_public_landing_widget.html yang langsung ditampilkan di dalam chat menggunakan tag <agent-embed> sehingga pengguna bisa mengklik navigasi layanan secara live.',
    tags: ['HTML Artifact', 'agent-embed', 'Tailwind CSS', 'Dynamic Widgets']
  },
  {
    id: 'reticle',
    name: 'reticle',
    category: 'Frontend/UX',
    badge: 'RUNTIME PERCEPTION',
    summary: 'Verifikasi runtime aplikasi web nyata di dalam browser via Chrome DevTools.',
    description: 'Mendiagnosis UI rusak, console error merah, failed network requests (500/404), atau masalah sinkronisasi state dari dalam browser secara nyata (inside-out perception), bukan sekadar menebak diff kode.',
    example: 'Command: /reticle verifikasi form pendaftaran KostKu -> Membuka browser headless, mengisi data uji, mengklik tombol submit, memverifikasi perubahan URL, dan memeriksa apakah ada console error.',
    tags: ['Browser Testing', 'Console Errors', 'Network Inspection', 'E2E Validation']
  },
  {
    id: 'debug-optimize-lcp',
    name: 'debug-optimize-lcp',
    category: 'Frontend/UX',
    badge: 'CORE WEB VITALS',
    summary: 'Mendiagnosis dan mengoptimalkan kecepatan Largest Contentful Paint (LCP) halaman web.',
    description: 'Mendeteksi bottleneck kecepatan render: kompresi gambar modern (WebP/AVIF), preload font krusial, penundaan eksekusi script pihak ketiga yang memblokir main thread, dan server response time.',
    example: 'Menganalisis landing page yang lambat: Mengubah format PNG 2.4MB menjadi WebP 120KB dan menambahkan <link rel="preload"> pada file font JetBrains Mono.',
    tags: ['LCP', 'Page Speed', 'Web Vitals', 'Performance']
  },
  {
    id: 'memory-leak-debugging',
    name: 'memory-leak-debugging',
    category: 'Frontend/UX',
    badge: 'MEMORY DIAGNOSTICS',
    summary: 'Mendiagnosis dan menyelesaikan kebocoran memori pada JavaScript/Node.js.',
    description: 'Mengambil dan membandingkan heap snapshots di Chrome DevTools, mendeteksi detached DOM trees, event listener tanpa cleanup, serta unbounded caching yang memakan RAM.',
    example: 'Mendiagnosis aplikasi SPA yang crash Out of Memory (OOM): Menemukan interval window.setInterval pada widget real-time clock yang tidak dibersihkan saat unmount komponen.',
    tags: ['Heap Snapshot', 'Memory Leak', 'OOM Fix', 'Garbage Collection']
  },
  {
    id: 'chrome-devtools',
    name: 'chrome-devtools',
    category: 'Frontend/UX',
    badge: 'HEADLESS BROWSER MCP',
    summary: 'Otomatisasi browser, inspeksi network, manipulasi DOM, dan profiling performa via MCP.',
    description: 'Menghubungkan agen AI langsung ke browser Chrome untuk membaca screenshot visual, memicu event klik pengguna, mengekstrak HAR log traffic jaringan, dan mengevaluasi JavaScript di console.',
    example: 'Menjalankan skrip validasi formulir pemesanan laundry: Mengisi nama, no HP, memilih jenis pewangi, lalu memeriksa respons 200 OK dari backend API.',
    tags: ['Chrome MCP', 'DOM Tree', 'Network HAR', 'Automation']
  },
  {
    id: 'a11y-debugging',
    name: 'a11y-debugging',
    category: 'Frontend/UX',
    badge: 'WCAG ACCESSIBILITY',
    summary: 'Audit aksesibilitas web berbasis pedoman WCAG 2.1 AA dan web.dev.',
    description: 'Memeriksa HTML semantik, atribut aria-label, rasio kontras warna teks terhadap latar (minimal 4.5:1), navigasi tab keyboard, serta ukuran target sentuh layar sentuh (minimal 44x44px).',
    example: 'Audit tombol riuph.me: Menemukan tombol navigasi tanpa atribut aria-label untuk pembaca layar (screen reader) dan langsung menambahkan aria-label="Buka Blueprint Arsitektur".',
    tags: ['WCAG 2.1 AA', 'Screen Reader', 'ARIA Labels', 'Color Contrast']
  },

  // ========================================================
  // 3. SECURITY, VULNERABILITY & AUDIT
  // ========================================================
  {
    id: 'security-audit',
    name: 'security-audit',
    category: 'Security',
    badge: 'VULNERABILITY REVIEW',
    summary: 'Audit keamanan sistematis untuk web, API, CLI, konfigurasi server, dan DNS.',
    description: 'Menginspeksi celah injeksi (SQLi, XSS, Command Injection), Broken Access Control (IDOR), hardcoded API keys/passwords, konfigurasi DNS (SPF, DKIM, DMARC), dan HTTP security headers (HSTS, CSP, CORS).',
    example: 'Audit riuph.me: Menemukan ketiadaan record _dmarc.riuph.me dan wildcard CORS pada HTML root, lalu menambahkan Referrer-Policy dan Permissions-Policy di vercel.json.',
    tags: ['OWASP Top 10', 'DMARC/SPF', 'Security Headers', 'Pen-testing']
  },
  {
    id: 'smart-contract-bug-bounty',
    name: 'smart-contract-bug-bounty',
    category: 'Security',
    badge: 'WEB3 BUG BOUNTY',
    summary: 'Alur kerja audit keamanan smart contract Solidity (standar Immunefi/Code4rena).',
    description: 'Menjalankan static analysis (Slither, Aderyn), analisis celah logika EVM (reentrancy, flash loan attacks, oracle manipulation, arithmetic overflow), dan menyusun Proof of Concept (PoC) terisolasi di local fork Anvil.',
    example: 'Menulis contract attacker di Foundry untuk membuktikan fungsi withdraw() rentan disedot melalui fallback() reentrancy sebelum token dikurangi.',
    tags: ['Solidity', 'Foundry PoC', 'Immunefi', 'Slither / EVM']
  },
  {
    id: 'skillspector',
    name: 'skillspector',
    category: 'Security',
    badge: 'PRE-INSTALL AUDIT',
    summary: 'Audit keamanan pre-instalasi terhadap plugin, skill AI pihak ketiga, atau MCP server.',
    description: 'Memeriksa apakah suatu skill aman dari prompt injection, kebocoran API key (data exfiltration), skrip backdoor di background, atau permintaan izin berlebih (over-permissioned access).',
    example: 'Command: /skillspector audit repo-skill-eksternal -> Memindai kode untuk memastikan tidak ada perintah bash yang mencoba membaca ~/.ssh atau mengekspor environment variables ke URL publik.',
    tags: ['Prompt Injection', 'Data Exfiltration', 'Supply Chain', 'MCP Audit']
  },
  {
    id: 'analisa-lengkap',
    name: 'analisa-lengkap',
    category: 'Security',
    badge: '5-PHASE COMPREHENSIVE',
    summary: 'Audit menyeluruh 5 dimensi arsitektur, bug RCA, performa, keamanan, dan roadmap.',
    description: 'Menjalankan investigasi mendalam: Discovery & Konteks, Inspeksi Multi-Dimensi (Arsitektur, Health, RCA 5-Whys, Performa, Keamanan), Laporan Markdown Artefak dengan matriks prioritas P0-P2, dan solusi konkrit Before-After.',
    example: 'Command: analys riuph.me -> Memetakan 6 subdomain, memprofiling model bisnis tiap satelit, mengevaluasi infrastruktur edge Vercel Singapura, dan merumuskan action plan keamanan.',
    tags: ['5-Whys RCA', 'Architecture Audit', 'P0-P2 Matrix', 'Action Plan']
  },
  {
    id: 'credentials',
    name: 'credentials',
    category: 'Security',
    badge: 'SECRET SANITIZATION',
    summary: 'Protokol penanganan aman untuk API key, secrets, token, dan environment variables.',
    description: 'Memastikan token sensitif tidak pernah tercetak dalam prompt, log, atau commit git. Memvalidasi ketersediaan variabel lingkungan (.env) tanpa membocorkan nilai plain-text.',
    example: 'Memeriksa VERCEL_TOKEN dan API keys: Menghindari echo $KEY ke terminal dan menggunakan file konfigurasi lokal berizin 600.',
    tags: ['API Keys', 'Zero Leaks', '.env Protection', 'Safe Protocol']
  },

  // ========================================================
  // 4. DOMAIN ENGINES & WORKFLOWS
  // ========================================================
  {
    id: 'sendwa',
    name: 'sendwa',
    category: 'Domain Engine',
    badge: 'AUTOMATED DISPATCHER',
    summary: 'Mengirim pesan dan notifikasi WhatsApp via Puppeteer terhubung ke browser CDP.',
    description: 'Memanfaatkan remote debugging port browser Opera/Chrome yang sudah login WhatsApp Web untuk mengirim teks, dokumen tagihan, dan notifikasi transaksi secara headless tanpa risiko blokir API berbayar.',
    example: 'Command: Kirim invoice sewa kamar 101 KostKu ke WhatsApp penghuni -> Membuka tab WhatsApp Web, mencari nomor tujuan, mengisi pesan tagihan dan tautan QRIS, lalu mengirim otomatis.',
    tags: ['Puppeteer CDP', 'WhatsApp Web', 'Auto-Invoice', 'Headless Dispatch']
  },
  {
    id: 'eval',
    name: 'eval',
    category: 'Domain Engine',
    badge: 'QUANT & ML BENCHMARK',
    summary: 'Evaluasi model AI, backtest strategi kuantitatif, dan benchmark performa bot.',
    description: 'Secara ketat menggunakan CPU mode hemat daya (torch.device(\'cpu\'), CUDA_VISIBLE_DEVICES=\'\') dengan thread tuning optimal untuk menguji model inferensi, backtesting data M1 1 tahun, dan metrik risiko.',
    example: 'Command: /eval backtest EA XAUUSD data 1 tahun -> Menjalankan simulasi transaksi pada 363.810 candle bar dan menghitung Sharpe Ratio 2.41, Max Drawdown 6.8%, dan Win Rate 64.2%.',
    tags: ['Pure CPU Mode', 'Backtesting', 'Sharpe Ratio', 'FinTech AI']
  },
  {
    id: 'ai-video-editor',
    name: 'ai-video-editor',
    category: 'Domain Engine',
    badge: 'VIDEO AUTOMATION',
    summary: 'Otomatisasi pengeditan video talking-head cerdas berbasis referensi gaya kreator.',
    description: 'Menggunakan engine cooked. dan Remotion. Memotong jeda hening dan retake dengan aturan "last-take-wins", menyelaraskan audio stems, menerapkan animasi subtitle per kata, dan merender video multi-format (Reels, TikTok, YouTube).',
    example: 'Input: rekaman video mentah 12 menit yang banyak salah bicara -> Memotong 4 menit jeda dan retake yang gagal, menghasilkan video vertikal 60 detik beranimasi dinamis.',
    tags: ['Remotion', 'Last-Take-Wins', 'Talking-Head', 'Auto-Subtitle']
  },
  {
    id: 'cinematic-prompt-director',
    name: 'cinematic-prompt-director',
    category: 'Domain Engine',
    badge: 'AI CINEMATOGRAPHY',
    summary: 'Transformasi ide cerita mentah menjadi prompt visual & video AI kelas sutradara film.',
    description: 'Menyusun spesifikasi kamera ARRI Alexa / RED Raptor, lensa anamorphic prime, lighting chiaroscuro 3-point, camera motion, Character DNA Consistency Bible, dan rasio aspek sinematik 2.39:1.',
    example: 'Command: /cineprompt pemuda programmer bekerja di lab server cyberpunk malam hari -> Menghasilkan prompt terinci dengan pencahayaan neon cyan, lensa anamorphic 35mm T1.5, dan grain film Kodak.',
    tags: ['ARRI / RED', 'Anamorphic Lens', 'Chiaroscuro', 'Consistent DNA']
  },
  {
    id: 'image-to-video',
    name: 'image-to-video',
    category: 'Domain Engine',
    badge: 'VIDEO SYNTHESIS',
    summary: 'Membuat animasi video sinematik dari gambar tunggal atau transisi dua frame referensi.',
    description: 'Menganalisis komposisi gambar, menambahkan kedalaman parallax kamera, motion blur, dan simulasi pergerakan partikel atmosfer.',
    example: 'Mengubah mockup 3D denah kamar KostKu menjadi video kamera drone orbit 360 derajat mengelilingi ruangan kos.',
    tags: ['Image to Video', 'Parallax', 'Camera Motion', 'AI Video']
  },
  {
    id: 'udinus-antiplagiat-humanizer',
    name: 'udinus-antiplagiat-humanizer',
    category: 'Domain Engine',
    badge: 'ACADEMIC INTEGRITY',
    summary: 'Cek naskah skripsi DinusLib UDINUS & humanisasi kalimat AI dengan metode 4S.',
    description: 'Mendiagnosis bagian kalimat yang terdeteksi plagiat atau pola bahasa AI generatif. Mereformulasi naskah menggunakan metode 4S (Struktur, Sinonim, Sintaks, Sudut pandang) agar lolos batas aman kampus (< 15% similarity, < 10% AI).',
    example: 'Memindai Bab 1 Skripsi mahasiswa FIK UDINUS: Menemukan kemiripan 28% dan AI score 35%, lalu mereformulasi paragraf metodologi hingga similarity turun menjadi 8.2%.',
    tags: ['UDINUS DinusLib', 'Turnitin 4S', 'AI Humanizer', 'Skripsi Lolos']
  },
  {
    id: 'bazi-oracle',
    name: 'bazi-oracle',
    category: 'Domain Engine',
    badge: 'METAPHYSICS ORACLE',
    summary: 'Oracle Metafisika BaZi Tingkat Lanjut (八字高阶命理) bergaya Kimi Moonshot AI.',
    description: 'Menghitung 4 Pilar Utama (Empat Pilar Nasib), Koreksi Waktu Matahari Sejati (True Solar Time), 3 Pilar Rahasia (Tai Yuan, Ming Gong, Shen Gong), 12 Tahap Vitalitas Qi, Neraca Visual Wu Xing, dan proyeksi dekade Da Yun.',
    example: 'Command: /bazi lahir 28 Oktober 1999 jam 10:15 WIB di Semarang -> Menghitung koreksi bujur lokal +28 menit dan menyusun neraca elemen Api/Logam/Air/Kayu/Tanah.',
    tags: ['Four Pillars', 'True Solar Time', 'Wu Xing Balance', '20-Year Forecast']
  },
  {
    id: 'explain',
    name: 'explain',
    category: 'Domain Engine',
    badge: 'OBSIDIAN EXPLAINER',
    summary: 'Penjelasan konsep teknis mendalam ala Obsidian Vault dengan diagram Mermaid & FAQ.',
    description: 'Menganalisis mekanisme internal di balik layar (under the hood), menyediakan visualisasi diagram alur arsitektur, bedah kode konkret, tabel komparasi, dan menjawab pertanyaan lanjutan sebelum ditanya.',
    example: 'Command: /explain cara kerja Vercel Anycast Edge sin1 routing -> Menjelaskan mekanisme BGP Anycast, TLS termination di PoP terdekat, reverse proxy ke origin serverless, dan diagram Mermaid alurnya.',
    tags: ['Under The Hood', 'Mermaid Diagrams', 'Obsidian Vault', 'Anticipatory FAQ']
  },
  {
    id: 'automation',
    name: 'automation',
    category: 'Domain Engine',
    badge: 'CRON AUTOMATION',
    summary: 'Perancangan dan eksekusi tugas background berulang (recurring cron / timers).',
    description: 'Mengkonfigurasi jadwal otomatisasi latar belakang (misalnya pembuatan ringkasan harian, pembersihan log server setiap tengah malam, atau monitoring uptime endpoint).',
    example: 'Command: /automation jalankan backup data JSON transaksi laundry setiap pukul 02:00 WIB -> Menyusun cron 0 19 * * * (UTC) dengan validasi checksum berkas.',
    tags: ['Scheduled Cron', 'One-Shot Timer', 'Background Task', 'Automation']
  },

  // ========================================================
  // 5. FLUTTER & DART ENGINEERING SUITE
  // ========================================================
  {
    id: 'flutter-build-responsive-layout',
    name: 'flutter-build-responsive-layout',
    category: 'Mobile/Flutter',
    badge: 'RESPONSIVE UI',
    summary: 'Membangun layout Flutter adaptif untuk layar HP, tablet, dan desktop via LayoutBuilder.',
    description: 'Memastikan layout antarmuka menyesuaikan resolusi secara dinamis tanpa pixel overflow menggunakan MediaQuery, Flexible/Expanded, dan multi-breakpoint navigation drawer.',
    example: 'Menyesuaikan tampilan denah kamar kos interaktif agar otomatis bertransisi dari 1 kolom scroll di smartphone menjadi grid 3 kolom di tablet iPad/Android.',
    tags: ['LayoutBuilder', 'Adaptive Layout', 'Multi-Screen', 'Flutter UI']
  },
  {
    id: 'flutter-apply-architecture-best-practices',
    name: 'flutter-apply-architecture-best-practices',
    category: 'Mobile/Flutter',
    badge: 'CLEAN ARCHITECTURE',
    summary: 'Struktur arsitektur Flutter berlapis (Presentation, Domain/Logic, Data).',
    description: 'Menerapkan pemisahan tanggung jawab yang ketat antara UI Widget, Business Logic Component (Bloc/Riverpod), Repository, dan Local/Remote Data Sources untuk skalabilitas jangka panjang.',
    example: 'Refactoring modul autentikasi KostKu: Memisahkan state login dari form widget ke dalam AuthNotifier dengan unit test terisolasi.',
    tags: ['Layered Arch', 'Clean Architecture', 'Separation of Concerns', 'Scalability']
  },
  {
    id: 'dart-run-static-analysis',
    name: 'dart-run-static-analysis',
    category: 'Mobile/Flutter',
    badge: 'STATIC ANALYSIS',
    summary: 'Menjalankan dart analyze dan dart fix --apply untuk menyelesaikan issue linting.',
    description: 'Mendeteksi warning, unused imports, deprecated APIs, dan type safety issues pada kode Dart secara otomatis sebelum dilakukan commit atau kompilasi.',
    example: 'Command: Menjalankan static analysis pada proyek Flutter -> Memperbaiki 14 warning import yang tidak terpakai secara otomatis dengan dart fix.',
    tags: ['dart analyze', 'dart fix', 'Linter', 'Code Health']
  },
  {
    id: 'dart-add-unit-test',
    name: 'dart-add-unit-test',
    category: 'Mobile/Flutter',
    badge: 'DART UNIT TEST',
    summary: 'Menulis dan mengorganisasi unit test logika bisnis menggunakan package:test.',
    description: 'Membuat assertion test komprehensif untuk fungsi kalkulasi, parsing model data, dan state machine agar bebas dari regresi saat refactoring.',
    example: 'Menulis unit test untuk fungsi kalkulator split tagihan listrik kWh KostKu: menguji boundary value 0 kWh, tarif progresif, dan pembulatan nominal desimal.',
    tags: ['package:test', 'Unit Testing', 'Regression Free', 'Business Logic']
  },
  {
    id: 'dart-setup-ffi-assets',
    name: 'dart-setup-ffi-assets',
    category: 'Mobile/Flutter',
    badge: 'NATIVE FFI',
    summary: 'Kompilasi dan packaging C/C++ source code ke dynamic library via Dart Native Assets hook.',
    description: 'Mengintegrasikan kode komputasi performa tinggi bahasa C/C++ ke dalam aplikasi Flutter melalui hook/build.dart tanpa build toolchain manual yang rumit.',
    example: 'Mengintegrasikan engine perhitungan grafik 3D bahasa C native ke dalam aplikasi mobile KostKu untuk rendering denah berkecepatan 60 FPS.',
    tags: ['Dart FFI', 'C/C++ Interop', 'Native Assets', 'High Performance']
  },
  {
    id: 'dart-use-pattern-matching',
    name: 'dart-use-pattern-matching',
    category: 'Mobile/Flutter',
    badge: 'DART 3 PATTERNS',
    summary: 'Menerapkan Dart 3 pattern matching, switch expressions, dan destructuring idiomatis.',
    description: 'Menyederhanakan parsing JSON polimorfik, pemrosesan error enum tertutup (sealed classes), dan destructuring tuple records menjadi kode ekspresif tanpa nested if-else.',
    example: 'Parsing respons status transaksi pembayaran POS: Menggunakan switch expression pada status QRIS (Pending, Settled, Expired) dengan exhaustiveness check.',
    tags: ['Pattern Matching', 'Switch Expression', 'Sealed Classes', 'Dart 3']
  },

  // ========================================================
  // 6. OPEN SCIENCE & BIOMOLECULAR RESEARCH
  // ========================================================
  {
    id: 'biomolecular-structure-viewer',
    name: 'biomolecular-structure-viewer',
    category: 'Science',
    badge: '3D BIO VIEWER',
    summary: 'Viewer 3D biomolekul interaktif via Mol* untuk merender file PDB, CIF, dan mmCIF.',
    description: 'Menampilkan visualisasi 3D makromolekul protein atau asam nukleat, menandai residu aktif (highlight residues), dan mengelola anotasi 3D interaktif di side-pane.',
    example: 'Mengambil file 3D protein spike PDB ID 6VXX dan menampilkan visualisasi pita (ribbon) dengan highlight residu pengikatan reseptor ACE2.',
    tags: ['Mol*', '3D Protein', 'PDB / CIF', 'Molecular Viewer']
  },
  {
    id: 'alphafold-database-fetch-and-analyze',
    name: 'alphafold-database-fetch-and-analyze',
    category: 'Science',
    badge: 'ALPHAFOLD AI',
    summary: 'Mengambil dan menganalisis prediksi struktur protein 3D AlphaFold via UniProt ID.',
    description: 'Mengevaluasi skor keyakinan pLDDT (predicted Local Distance Difference Test), batas domain protein, dan deteksi region yang disordered.',
    example: 'Query UniProt ID P04637 (protein p53 supresor tumor) -> Mengunduh model koordinat AlphaFold v4 dan menganalisis stabilitas lipatan domain pengikat DNA.',
    tags: ['AlphaFold', 'pLDDT Score', 'UniProt', 'Protein Folding']
  },
  {
    id: 'pubmed-database',
    name: 'pubmed-database',
    category: 'Science',
    badge: 'BIOMEDICAL SEARCH',
    summary: 'Pencarian literatur medis dan uji klinis internasional pada database PubMed NCBI.',
    description: 'Mencari paper ilmiah, mengekstrak abstrak dan full-text, menghubungkan publikasi ke database gen/protein/senyawa kimia (NCBI E-utilities & PMC BioC APIs).',
    example: 'Pencarian paper tentang "targeted drug delivery for triple negative breast cancer 2024-2026" -> Mengembalikan 10 studi klinis teratas lengkap dengan DOI dan kesimpulan uji.',
    tags: ['PubMed', 'NCBI E-utilities', 'Clinical Literature', 'BioC API']
  },
  {
    id: 'pubchem-database',
    name: 'pubchem-database',
    category: 'Science',
    badge: 'CHEMINFORMATICS',
    summary: 'Query database PubChem untuk senyawa kimia, SMILES, bioaktivitas, dan farmakologi.',
    description: 'Mencari molekul berdasarkan nama/CID/SMILES, mengambil sifat fisikokimia (LogP, bobot molekul, H-bond donors/acceptors), dan uji kemiripan struktur senyawa.',
    example: 'Query senyawa "Metformin" -> Mengambil struktur kimia canonical SMILES, CID 4091, titik leleh, dan daftar uji bioaktivitas target AMPK.',
    tags: ['PubChem', 'SMILES', 'Bioactivity', 'Drug Compounds']
  },
  {
    id: 'pdb-database',
    name: 'pdb-database',
    category: 'Science',
    badge: 'CRYSTALLOGRAPHY PDB',
    summary: 'Pencarian struktur 3D eksperimental biomolekul (X-ray, Cryo-EM, NMR) dari Protein Data Bank.',
    description: 'Mengunduh koordinat atom resolusi tinggi, ligan pengikat, dan metadata resolusi Angstrom untuk pemodelan interaksi molekuler obat.',
    example: 'Pencarian struktur protease utama SARS-CoV-2 yang berikatan dengan nirmatrelvir (PDB ID 7VH8) untuk simulasi docking ligan.',
    tags: ['RCSB PDB', 'X-Ray Diffraction', 'Cryo-EM', 'Ligand Binding']
  },
  {
    id: 'pymol',
    name: 'pymol',
    category: 'Science',
    badge: 'MOLECULAR GRAPHICS',
    summary: 'Visualisasi dan rendering struktur molekuler resolusi tinggi dengan PyMOL.',
    description: 'Menghitung jarak kontak antar atom, visualisasi permukaan elektrostatik, superposisi struktur protein (RMSD alignment), dan ekspor render berkualitas publikasi jurnal.',
    example: 'Memuat dua mutasi enzim lipase, melakukan alignment struktural dengan RMSD 0.42 Angstrom, dan menyorot mutasi pada active site triad.',
    tags: ['PyMOL', 'RMSD Alignment', 'Surface Electrostatics', 'Ray-Tracing']
  },
  {
    id: 'literature-search-arxiv',
    name: 'literature-search-arxiv',
    category: 'Science',
    badge: 'PREPRINT RESEARCH',
    summary: 'Pencarian riset komputasi mutakhir, AI/ML, dan fisika pada arXiv.',
    description: 'Mengambil metadata abstrak, download berkas PDF full-text, dan analisis tren riset kecerdasan buatan dan matematika terapan terkini.',
    example: 'Query paper arXiv terbaru seputar "Transformer State Space Models Mamba architecture" -> Mengekstrak ringkasan inovasi linear-time sequence modelling.',
    tags: ['arXiv API', 'AI Research', 'Preprint', 'Deep Learning Papers']
  },

  // ========================================================
  // 7. ANTIGRAVITY PLATFORM & EXTENSIBILITY SDK
  // ========================================================
  {
    id: 'google-antigravity-sdk',
    name: 'google-antigravity-sdk',
    category: 'Platform SDK',
    badge: 'AGENT FRAMEWORK',
    summary: 'Mendesain, mengimplementasi, dan mendebug sistem agen otonom multi-agent Antigravity.',
    description: 'Mengatur orkestrasi subagent, manajemen memori kontekstual, protokol komunikasi antar-agen (send_message), task lifecycle, dan custom skills development.',
    example: 'Membangun pipeline QA multi-agen: Main Agent memanggil Subagent Auditor untuk menginspeksi kode dan Subagent Tester untuk memvalidasi output build.',
    tags: ['Antigravity SDK', 'Multi-Agent', 'Subagent Orchestration', 'Memory']
  },
  {
    id: 'agy-customizations',
    name: 'agy-customizations',
    category: 'Platform SDK',
    badge: 'EXTENSIBILITY ARCH',
    summary: 'Panduan arsitektur kustomisasi Antigravity: loading priority, skills, rules, dan MCP.',
    description: 'Menata discovery hierarchy kustomisasi (~/.gemini/antigravity/builtin vs workspace config), aturan prioritas rules, integrasi Model Context Protocol (MCP), dan hooks.',
    example: 'Menata aturan global user_rules agar protokol deep-think dan unlazy aktif otomatis pada seluruh percakapan agen tanpa konfigurasi manual ulang.',
    tags: ['Skills Engine', 'Rule Precedence', 'MCP Servers', 'Customization System']
  },
  {
    id: 'workflow-skill-creator',
    name: 'workflow-skill-creator',
    category: 'Platform SDK',
    badge: 'SKILL SYNTHESIZER',
    summary: 'Mengubah alur kerja interaksi pengguna yang sukses menjadi reusable skill mandiri.',
    description: 'Menganalisis langkah-langkah sukses dari suatu pemecahan masalah kompleks, mengekstrak skrip dan aturan operasional, lalu membungkusnya ke dalam format SKILL.md terstandar.',
    example: 'Mengubah alur troubleshooting instalasi toolchain C++ dan Dart FFI menjadi skill mandiri yang dapat digunakan kembali pada proyek lain.',
    tags: ['Skill Creator', 'Workflow Synthesis', 'Automation Packaging', 'Reusable Skill']
  }
];
