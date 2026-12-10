# riuph-web

Dashboard web interaktif dan portofolio proyek untuk sistem prediksi risiko keterlambatan/gagal bayar penghuni kost **KostKu AI** (`https://riuph.me/datamining`).

## Fitur Utama
- **Dual-Mode AI Dashboard**: Terhubung langsung ke Python Hierarchical API (`https://api-ml.riuph.me`) dengan fallback otomatis ke **Edge Tiny-GBDT Distilled** (`85` Full-DB trees + `30` Cold-Start trees) di browser.
- **Pemilahan Input 3 Tingkat**:
  - `UTAMA · WAJIB`: Tarif sewa, pendapatan/UMK 2026, deposit, status pekerjaan, sumber dana, tipe kamar/kontrak, skema & golongan PLN, serta histori telat/DPD.
  - `AUTO API` (Read-Only): KHL Bapanas RI (termasuk Beras, Telur, Kedelai, dan Tepung All-Type), CPI World Bank, FX (`USD/IDR`, `EUR`, `SGD`), `DXY`, `IHSG`, `JPY Vol`, UMK regional 2026, dan cuaca Open-Meteo.
  - `OPSIONAL`: 17 parameter lanjutan + katalog elektronik bawaan (tertutup default dengan nilai default aman).
- **Verifikasi & Simulasi**: Mendukung simulasi manual via tombol `Calculate` (adaptive loading berdasarkan kecepatan jaringan), evaluasi CSV batch, serta Google Maps URL / coordinate resolver untuk 17 wilayah UMK Indonesia.

## Pengembangan & Pengujian
```bash
npm install
npx tsc --noEmit
npm test
npm run build
```
