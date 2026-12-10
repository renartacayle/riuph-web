export interface MedicationPricelistItem {
  id: string;
  name: string;
  category: string;
  min_price_idr: number;
  max_price_idr: number;
  default_price_idr: number;
  typical_visits?: number;
}

export interface PopularMedicationOption {
  id: string;
  drugName: string;
  aliases: string[];
  tierId: string;
  category: string;
  dosageInfo: string;
  estimatedPriceIdr: number;
  typicalVisits: number;
  bpjsEligible: boolean;
}

export const POPULAR_MEDICATIONS: PopularMedicationOption[] = [
  {
    id: 'paracetamol',
    drugName: 'Paracetamol 500mg / Sanmol / Panadol (Demam & Nyeri)',
    aliases: ['paracetamol', 'sanmol', 'panadol', 'demam', 'pusing', 'otc', 'biogesic'],
    tierId: 'obat_otc_ringan',
    category: 'OTC / Pertolongan Pertama',
    dosageInfo: '3×500 mg/hari (maks 4 g)',
    estimatedPriceIdr: 15000,
    typicalVisits: 1,
    bpjsEligible: false,
  },
  {
    id: 'ibuprofen_mefenamat',
    drugName: 'Ibuprofen 400mg / Asam Mefenamat / Ponstan (Nyeri Sedang)',
    aliases: ['ibuprofen', 'asam mefenamat', 'ponstan', 'proris', 'nyeri gigi', 'sakit gigi'],
    tierId: 'obat_otc_ringan',
    category: 'OTC / Analgesik Apotek',
    dosageInfo: '3×400 mg sesudah makan',
    estimatedPriceIdr: 22000,
    typicalVisits: 1,
    bpjsEligible: false,
  },
  {
    id: 'antasida_oralit',
    drugName: 'Antasida Doen / Promag / Oralit / Diapet (Maag & Diare)',
    aliases: ['antasida', 'promag', 'mylanta', 'oralit', 'diapet', 'maag', 'diare', 'asam lambung'],
    tierId: 'obat_otc_ringan',
    category: 'OTC / Pertolongan Pertama',
    dosageInfo: '3×1 tab kunyah / 1 sachet per BAB',
    estimatedPriceIdr: 20000,
    typicalVisits: 1,
    bpjsEligible: false,
  },
  {
    id: 'obh_ambroxol',
    drugName: 'OBH Combi / Ambroxol / Komix / Tolak Angin (Batuk Berdahak)',
    aliases: ['obh', 'ambroxol', 'komix', 'tolak angin', 'batuk', 'pilek', 'flu', 'mucohexin'],
    tierId: 'obat_otc_ringan',
    category: 'OTC / Pernapasan Ringan',
    dosageInfo: '3×30 mg atau 3×15 ml/hari',
    estimatedPriceIdr: 28000,
    typicalVisits: 1,
    bpjsEligible: false,
  },
  {
    id: 'cetirizine_hydrocortisone',
    drugName: 'Cetirizine 10mg + Salep Hydrocortisone 2.5% (Gatal Air Sumur)',
    aliases: ['cetirizine', 'incidal', 'ctm', 'loratadine', 'hydrocortisone', 'salep', 'gatal', 'alergi', 'kulit'],
    tierId: 'obat_alergi_kulit',
    category: 'Dermatitis / Iritasi Air',
    dosageInfo: '1×10 mg malam + oles 2×/hari',
    estimatedPriceIdr: 75000,
    typicalVisits: 1,
    bpjsEligible: true,
  },
  {
    id: 'ketoconazole_miconazole',
    drugName: 'Ketoconazole / Miconazole Krim + Vitamin C (Jamur Kulit Kost)',
    aliases: ['ketoconazole', 'miconazole', 'kalpanax', 'daktarin', 'jamur', 'panu', 'kurap'],
    tierId: 'obat_alergi_kulit',
    category: 'Antifungal Topikal & Oral',
    dosageInfo: 'Oles 2×/hari selama 14 hari',
    estimatedPriceIdr: 85000,
    typicalVisits: 1,
    bpjsEligible: true,
  },
  {
    id: 'amoxicillin_klinik',
    drugName: 'Amoxicillin 500mg / Azithromycin + Vitamin & Konsultasi Klinik',
    aliases: ['amoxicillin', 'azithromycin', 'cefixime', 'cefadroxil', 'antibiotik', 'klinik', 'radang'],
    tierId: 'paket_klinik_antibiotik',
    category: 'Rawat Jalan Klinik',
    dosageInfo: '3×500 mg habiskan 5–7 hari',
    estimatedPriceIdr: 185000,
    typicalVisits: 2,
    bpjsEligible: true,
  },
  {
    id: 'omeprazole_sukralfat',
    drugName: 'Omeprazole 20mg + Sukralfat Suspensi (GERD & Tukak Lambung)',
    aliases: ['omeprazole', 'lansoprazole', 'sukralfat', 'gerd', 'lambung', 'tukak', 'maag kronis'],
    tierId: 'paket_klinik_antibiotik',
    category: 'Gastroenterologi Klinik',
    dosageInfo: '2×20 mg sebelum makan + 3×15 ml',
    estimatedPriceIdr: 210000,
    typicalVisits: 2,
    bpjsEligible: true,
  },
  {
    id: 'salbutamol_nebulizer',
    drugName: 'Inhaler Salbutamol / Ventolin + Nebulizer Klinik (Sesak / Asma)',
    aliases: ['salbutamol', 'ventolin', 'nebulizer', 'inhaler', 'asma', 'sesak', 'bronkitis'],
    tierId: 'paket_klinik_antibiotik',
    category: 'Respirasi / Nebulizer Klinik',
    dosageInfo: '2 puff saat sesak (maks 8/hari)',
    estimatedPriceIdr: 260000,
    typicalVisits: 2,
    bpjsEligible: true,
  },
  {
    id: 'hipertensi_diabetes_puskesmas',
    drugName: 'Metformin 500mg / Amlodipine 5mg Paket Kontrol Bulanan (PRB)',
    aliases: ['metformin', 'glimepiride', 'amlodipine', 'captopril', 'hipertensi', 'darah tinggi', 'diabetes', 'puskesmas'],
    tierId: 'paket_klinik_antibiotik',
    category: 'Formularium Puskesmas Kronis',
    dosageInfo: '2×500 mg (DM) / 1×5 mg (HT)',
    estimatedPriceIdr: 165000,
    typicalVisits: 2,
    bpjsEligible: true,
  },
  {
    id: 'tifus_dbd_lab',
    drugName: 'Tifus / DBD Rawat Jalan (Cek Lab NS1/Widal + Ciprofloxacin)',
    aliases: ['tifus', 'typhus', 'dbd', 'demam berdarah', 'ns1', 'widal', 'ciprofloxacin', 'lab darah'],
    tierId: 'lab_tifus_dbd',
    category: 'Diagnostik & Infeksi Akut',
    dosageInfo: '2×500 mg selama 7–10 hari + cek lab',
    estimatedPriceIdr: 750000,
    typicalVisits: 3,
    bpjsEligible: true,
  },
  {
    id: 'panel_lab_tbc_infeksi',
    drugName: 'Paket Obat TB / Rontgen Thorax + Tes Darah Lengkap RS',
    aliases: ['tbc', 'tb', 'rontgen', 'oat', 'rifampicin', 'batuk berdarah', 'lab lengkap'],
    tierId: 'lab_tifus_dbd',
    category: 'Diagnostik Paru & Infeksi',
    dosageInfo: '1×1 FDC sesuai BB/hari (2–6 bln)',
    estimatedPriceIdr: 1150000,
    typicalVisits: 3,
    bpjsEligible: true,
  },
  {
    id: 'rawat_inap_dbd_tifus',
    drugName: 'Rawat Inap RS Kelas 3/2 (3–5 Hari · Infus RL & Antibiotik IV)',
    aliases: ['rawat inap', 'infus', 'opname', 'rs', 'rumah sakit', 'antibiotik iv', 'ceftriaxone'],
    tierId: 'rawat_inap_rs',
    category: 'Rawat Inap Rumah Sakit',
    dosageInfo: 'Infus IV 20 tpm + ceftriaxone 1 g/12j',
    estimatedPriceIdr: 6500000,
    typicalVisits: 4,
    bpjsEligible: true,
  },
  {
    id: 'spesialis_kronis_operasi',
    drugName: 'Tindakan Spesialis / Operasi Sedang / Insulin & Cuci Darah Bulanan',
    aliases: ['operasi', 'spesialis', 'insulin', 'cuci darah', 'hemodialisa', 'usus buntu', 'kronis'],
    tierId: 'spesialis_operasi',
    category: 'Spesialis & Penyakit Kronis',
    dosageInfo: 'Sesuai protokol spesialis (2–3×/mgg)',
    estimatedPriceIdr: 25000000,
    typicalVisits: 5,
    bpjsEligible: true,
  },
  {
    id: 'terapi_biologis_autoimun',
    drugName: 'Terapi Biologis / Imunosupresan Khusus & Kontrol Sub-Spesialis',
    aliases: ['biologis', 'imunosupresan', 'autoimun', 'lupus', 'rheumatoid', 'infus khusus'],
    tierId: 'spesialis_operasi',
    category: 'Sub-Spesialis Lanjutan',
    dosageInfo: 'Siklus injeksi/infus tiap 2–4 mgg',
    estimatedPriceIdr: 38000000,
    typicalVisits: 5,
    bpjsEligible: true,
  },
  {
    id: 'icu_kemoterapi',
    drugName: 'Perawatan Intensif ICU / Kemoterapi & Obat Paten Khusus',
    aliases: ['icu', 'hcu', 'kemoterapi', 'kanker', 'jantung', 'paten', 'kritis', 'ventilator'],
    tierId: 'tindakan_berat_icu',
    category: 'Terapi Intensif / Kritis Full',
    dosageInfo: 'Monitoring ICU 24 jam + protokol kemo',
    estimatedPriceIdr: 150000000,
    typicalVisits: 6,
    bpjsEligible: true,
  },
];

export function searchPopularMedications(query: string): PopularMedicationOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return POPULAR_MEDICATIONS.slice(0, 5);
  return POPULAR_MEDICATIONS.filter((item) => {
    if (item.drugName.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)) {
      return true;
    }
    return item.aliases.some((alias) => alias.includes(q) || q.includes(alias));
  });
}

export function resolveMedicationPricelistTier(
  costIdr: number,
  pricelist: MedicationPricelistItem[] | undefined
): MedicationPricelistItem | null {
  if (!pricelist || pricelist.length === 0 || costIdr <= 0) return null;
  for (let i = 0; i < pricelist.length; i++) {
    const tier = pricelist[i];
    if (i === 0 && costIdr <= tier.max_price_idr) return tier;
    if (i === pricelist.length - 1 && costIdr >= tier.min_price_idr) return tier;
    if (costIdr >= tier.min_price_idr && costIdr <= tier.max_price_idr) return tier;
    if (i > 0 && costIdr > pricelist[i - 1].max_price_idr && costIdr <= tier.max_price_idr) {
      return tier;
    }
  }
  return pricelist[pricelist.length - 1];
}
