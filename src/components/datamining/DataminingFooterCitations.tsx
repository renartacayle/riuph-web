import React from 'react';

export const DataminingFooterCitations: React.FC = () => {
  return (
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
              <a
                href="https://panelharga.badanpangan.go.id/"
                target="_blank"
                rel="noreferrer"
                className="underline text-[#161615]"
              >
                Panel Harga Badan Pangan Nasional (Bapanas RI)
              </a>
            </li>
            <li>
              • Kurs FX, DXY &amp; IHSG:{' '}
              <a
                href="https://finance.yahoo.com/quote/%5EJKSE/"
                target="_blank"
                rel="noreferrer"
                className="underline text-[#161615]"
              >
                Yahoo Finance (^JKSE, USDIDR=X, DX-Y.NYB)
              </a>{' '}
              &amp;{' '}
              <a
                href="https://api.frankfurter.app/latest?from=USD&to=IDR,EUR,SGD"
                target="_blank"
                rel="noreferrer"
                className="underline text-[#161615]"
              >
                Frankfurter ECB
              </a>
            </li>
            <li>
              • Inflasi CPI Indonesia:{' '}
              <a
                href="https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=ID"
                target="_blank"
                rel="noreferrer"
                className="underline text-[#161615]"
              >
                World Bank Open Data (FP.CPI.TOTL.ZG)
              </a>
            </li>
            <li>
              • Cuaca &amp; Kelembapan Lokal:{' '}
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noreferrer"
                className="underline text-[#161615]"
              >
                Open-Meteo Forecast API
              </a>
            </li>
            <li>
              • Benchmark Kredit Riil (30.000 Baris):{' '}
              <a
                href="https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients"
                target="_blank"
                rel="noreferrer"
                className="underline text-[#161615]"
              >
                UCI Machine Learning Repository · Default of Credit Card Clients
              </a>
            </li>
            <li>
              • Tarif PLN &amp; Upah Minimum:{' '}
              <span className="text-[#161615]">
                Permen ESDM No. 7/2024 &amp; Kepgub UMK/UMP 2026 (17 Wilayah)
              </span>
            </li>
            <li>
              • Full Source Code:{' '}
              <a
                href="https://github.com/renartacayle/riuph-web"
                target="_blank"
                rel="noreferrer"
                className="underline text-[#161615]"
              >
                GitHub Frontend (riuph-web)
              </a>{' '}
              ·{' '}
              <a
                href="https://github.com/renartacayle/uts_penambangan_data_kostku"
                target="_blank"
                rel="noreferrer"
                className="underline text-[#161615]"
              >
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
              • <strong>Stacked Generalization (Hierarchy ML):</strong> Wolpert, D. H. (1992).{' '}
              <em>Stacked Generalization</em>. Neural Networks, 5(2), 241–259. (Dasar pemisahan pakar
              Level-1 OOF sebelum Meta-Arbitrator).
            </li>
            <li>
              • <strong>XGBoost &amp; Monotonic Constraints:</strong> Chen, T., &amp; Guestrin, C.
              (2016). <em>XGBoost: A Scalable Tree Boosting System</em>. ACM KDD, 785–794.
            </li>
            <li>
              • <strong>Random Forest Meta-Arbitrator:</strong> Breiman, L. (2001).{' '}
              <em>Random Forests</em>. Machine Learning, 45(1), 5–32.
            </li>
            <li>
              • <strong>Kalibrasi Probabilitas:</strong> Platt, J. C. (1999).{' '}
              <em>
                Probabilistic Outputs for Support Vector Machines and Comparisons to Regularized
                Likelihood Methods
              </em>
              .
            </li>
            <li>
              • <strong>Benchmark Risiko Kredit Riil:</strong> Yeh, I.-C., &amp; Lien, C.-H. (2009).{' '}
              <em>
                The Comparisons of Data Mining Techniques for the Predictive Accuracy of Probability
                of Default of Credit Card Clients
              </em>
              . Expert Systems with Applications, 36(2), 2473–2480.
            </li>
            <li>
              • <strong>Klasterisasi K-Means:</strong> MacQueen, J. (1967).{' '}
              <em>Some Methods for Classification and Analysis of Multivariate Observations</em>.
              Berkeley Symposium, 1, 281–297.
            </li>
            <li>
              • <strong>Digital Footprints (Cold-Start &amp; Non-Finansial):</strong> Berg, T., Burg,
              V., Gombović, A., &amp; Puri, M. (2020).{' '}
              <em>On the Rise of FinTechs: Credit Scoring Using Digital Footprints</em>. Review of
              Financial Studies, 33(7), 2845–2897.
            </li>
            <li>
              • <strong>Ensemble Credit Scoring Benchmark:</strong> Lessmann, S., Baesens, B., Seow,
              H.-V., &amp; Thomas, L. C. (2015).{' '}
              <em>Benchmarking state-of-the-art classification algorithms for credit scoring</em>.
              European Journal of Operational Research, 247(1), 124–136.
            </li>
            <li>
              • <strong>Tabular Tree vs Deep Learning:</strong> Grinsztajn, L., Oyallon, E., &amp;
              Varoquaux, G. (2022).{' '}
              <em>Why do tree-based models still outperform deep learning on typical tabular data?</em>{' '}
              NeurIPS, 35, 507–520.
            </li>
            <li>
              • <strong>Explainable Credit Risk &amp; SHAP:</strong> Bussmann, N., Giudici, P.,
              Marinelli, D., &amp; Papenbrock, J. (2021).{' '}
              <em>Explainable Machine Learning in Credit Risk Management</em>. Computational Economics,
              57(1), 203–216; Lundberg, S. M., &amp; Lee, S.-I. (2017). <em>NIPS</em>, 30, 4765–4774.
            </li>
            <li>
              • <strong>Counterfactual XAI &amp; Kalibrasi ECE:</strong> Wachter, S., Mittelstadt, B.,
              &amp; Russell, C. (2018). <em>Harvard J. Law &amp; Tech</em>, 31(2), 841–887; Guo, C.,
              Pleiss, G., Sun, Y., &amp; Weinberger, K. Q. (2017). <em>ICML</em>, 1321–1330; Elkan, C.
              (2001). <em>IJCAI</em>, 973–978.
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
};
