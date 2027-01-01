# riuph-web

[![Release](https://img.shields.io/badge/release-v1.0.0-38BDF8?style=flat-square)](https://github.com/renartacayle/riuph-web/releases/tag/v1.0.0)
[![Live Demo](https://img.shields.io/badge/live-riuph.me-10B981?style=flat-square)](https://riuph.me/datamining)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

Interactive web dashboard and project portfolio for the **KostKu AI** tenant arrears/default risk prediction system ([riuph.me/datamining](https://riuph.me/datamining)).

## Key Features
- **Dual-Mode AI Dashboard**: Connects to the live Python Hierarchical API (`https://api-ml.riuph.me`) with automatic fallback to in-browser **Edge Tiny-GBDT Distilled** (`85` Full-DB trees + `30` Cold-Start trees).
- **3-Tier Input Design**:
  - `UTAMA · WAJIB`: Rent, income/UMK 2026, deposit, employment, room/contract type, PLN tier, and DPD/arrears history.
  - `AUTO API` (Read-Only): Bapanas RI food prices, World Bank CPI, FX (`USD/IDR`, `EUR`, `SGD`), `DXY`, `IHSG`, `JPY Vol`, regional UMK 2026, and Open-Meteo weather.
  - `OPSIONAL`: 17 advanced parameters + built-in electronics catalog (collapsed by default with safe defaults).
- **Verification & Batch Simulation**: Adaptive `Calculate` action, CSV batch evaluation, and Google Maps URL / coordinate resolver for 17 Indonesian UMK regions.

## Development & Verification

```bash
npm install
npx tsc --noEmit
npm test
npm run build
```

## License

MIT — see [LICENSE](LICENSE).
