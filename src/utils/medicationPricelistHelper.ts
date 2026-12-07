import { type MedicationPricelistItem } from './dataminingEngine.ts';

export interface PopularMedicationOption {
  id: string;
  drugName: string;
  aliases: string[];
  tierId: string;
  category: string;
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
    estimatedPriceIdr: 15000,
    typicalVisits: 1,
    bpjsEligible: false,
  },
  {
    id: 'antasida_oralit',
    drugName: 'Antasida Doen / Promag / Oralit / Diapet (Maag & Diare)',
    aliases: ['antasida', 'promag', 'mylanta', 'oralit', 'diapet', 'maag', 'diare', 'asam lambung'],
    tierId: 'obat_otc_ringan',
    category: 'OTC / Pertolongan Pertama',
    estimatedPriceIdr: 20000,
    typicalVisits: 1,
    bpjsEligible: false,
  },
  {
    id: 'obh_tolakangin',
    drugName: 'OBH Combi / Komix / Tolak Angin (Batuk Pilek)',
    aliases: ['obh', 'komix', 'tolak angin', 'batuk', 'pilek', 'flu'],
    tierId: 'obat_otc_ringan',
    category: 'OTC / Pertolongan Pertama',
    estimatedPriceIdr: 25000,
    typicalVisits: 1,
    bpjsEligible: false,
  },
  {
    id: 'cetirizine_hydrocortisone',
    drugName: 'Cetirizine + Salep Hydrocortisone / Ketoconazole (Gatal Air Sumur)',
    aliases: ['cetirizine', 'incidal', 'ctm', 'hydrocortisone', 'ketoconazole', 'kalpanax', 'salep', 'gatal', 'alergi', 'kulit'],
    tierId: 'obat_alergi_kulit',
    category: 'Dermatitis / Iritasi Air',
    estimatedPriceIdr: 75000,
    typicalVisits: 1,
    bpjsEligible: true,
  },
  {
    id: 'amoxicillin_klinik',
    drugName: 'Amoxicillin / Azithromycin + Vitamin & Konsultasi Klinik',
    aliases: ['amoxicillin', 'azithromycin', 'cefixime', 'antibiotik', 'klinik', 'radang', 'omeprazole', 'nebulizer'],
    tierId: 'paket_klinik_antibiotik',
    category: 'Rawat Jalan Klinik',
    estimatedPriceIdr: 185000,
    typicalVisits: 2,
    bpjsEligible: true,
  },
  {
    id: 'tifus_dbd_lab',
    drugName: 'Tifus / DBD Rawat Jalan (Cek Lab NS1/Widal + Ciprofloxacin)',
    aliases: ['tifus', 'typhus', 'dbd', 'demam berdarah', 'ns1', 'widal', 'ciprofloxacin', 'lab darah'],
    tierId: 'lab_tifus_dbd',
    category: 'Diagnostik & Infeksi Akut',
    estimatedPriceIdr: 750000,
    typicalVisits: 3,
    bpjsEligible: true,
  },
  {
    id: 'rawat_inap_dbd_tifus',
    drugName: 'Rawat Inap RS Kelas 3/2 (3–5 Hari · Infus RL & Antibiotik IV)',
    aliases: ['rawat inap', 'infus', 'opname', 'rs', 'rumah sakit', 'antibiotik iv'],
    tierId: 'rawat_inap_rs',
    category: 'Rawat Inap Rumah Sakit',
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
    estimatedPriceIdr: 25000000,
    typicalVisits: 5,
    bpjsEligible: true,
  },
  {
    id: 'icu_kemoterapi',
    drugName: 'Perawatan Intensif ICU / Kemoterapi & Obat Paten Khusus',
    aliases: ['icu', 'hcu', 'kemoterapi', 'kanker', 'jantung', 'paten', 'kritis', 'ventilator'],
    tierId: 'tindakan_berat_icu',
    category: 'Terapi Intensif / Kritis Full',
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
