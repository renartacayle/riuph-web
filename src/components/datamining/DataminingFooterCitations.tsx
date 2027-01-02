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
            Landasan Teori &amp; Riset Internasional Terkait
          </div>
          <h3 className="text-sm font-semibold text-[#161615]">
            Makalah Ilmiah Pendukung (Tautan Resmi &amp; Ringkasan Isi)
          </h3>
          <p className="text-[11px] text-[#5C5B57] leading-relaxed">
            Setiap keputusan arsitektur — mulai dari pemisahan pakar 3-Level (<em>Hierarchy ML</em>), sinyal non-finansial (<em>Cold-Start</em>), kalibrasi probabilitas (<em>ECE</em>), hingga <em>Counterfactual XAI</em> — berlandaskan publikasi peer-reviewed berikut:
          </p>
          <div className="grid grid-cols-1 gap-2.5 pt-1">
            {[
              {
                title: 'Stacked Generalization (Hierarchy ML)',
                authors: 'Wolpert, D. H. (1992) · Neural Networks, 5(2), 241–259',
                url: 'https://doi.org/10.1016/S0893-6080(05)80023-1',
                linkLabel: 'DOI 10.1016/S0893-6080(05)80023-1',
                summary:
                  'Membuktikan bahwa menggabungkan prediksi beberapa model dasar melalui meta-learner Level-2 berbasis out-of-fold mampu mengoreksi bias tiap model tunggal lebih baik daripada voting sederhana. Menjadi dasar pemisahan Pakar Lingkungan & Pakar Keuangan sebelum Random Forest Arbitrator.',
              },
              {
                title: 'XGBoost: A Scalable Tree Boosting System',
                authors: 'Chen, T., & Guestrin, C. (2016) · ACM SIGKDD, 785–794',
                url: 'https://doi.org/10.1145/2939672.2939785',
                linkLabel: 'DOI 10.1145/2939672.2939785',
                summary:
                  'Memperkenalkan regularisasi L1/L2, sparsity-aware split untuk data kosong, serta weighted quantile sketch. Digunakan pada Pakar Level-1 KostKu beserta monotonic constraints agar kenaikan beban tagihan selalu menaikkan risiko secara konsisten.',
              },
              {
                title: 'Random Forests (Meta-Arbitrator)',
                authors: 'Breiman, L. (2001) · Machine Learning, 45(1), 5–32',
                url: 'https://doi.org/10.1023/A:1010933404324',
                linkLabel: 'DOI 10.1023/A:1010933404324',
                summary:
                  'Menunjukkan bahwa ensemble pohon keputusan acak dengan bagging konvergen stabil terhadap noise dan menghindari overfitting. Dipakai sebagai Level-3 Arbitrator yang menggabungkan output kedua pakar dan 6 meta-fitur interaksi.',
              },
              {
                title: 'Benchmarking Classification Algorithms for Credit Scoring',
                authors: 'Lessmann, S., Baesens, B., Seow, H.-V., & Thomas, L. C. (2015) · EJOR, 247(1), 124–136',
                url: 'https://doi.org/10.1016/j.ejor.2015.05.030',
                linkLabel: 'DOI 10.1016/j.ejor.2015.05.030',
                summary:
                  'Studi pembandingan 41 algoritma pada berbagai dataset kredit riil membuktikan bahwa arsitektur ensemble (Random Forest & Gradient Boosting) konsisten mengungguli model tunggal klasik seperti Logistic Regression dan CART dalam akurasi serta pengendalian biaya kesalahan.',
              },
              {
                title: 'Why Do Tree-Based Models Still Outperform Deep Learning on Tabular Data?',
                authors: 'Grinsztajn, L., Oyallon, E., & Varoquaux, G. (2022) · NeurIPS 35, 507–520',
                url: 'https://arxiv.org/abs/2207.08815',
                linkLabel: 'arXiv:2207.08815',
                summary:
                  'Uji empiris pada 45 dataset tabular menemukan bahwa model berbasis pohon unggul atas deep learning karena mampu memodelkan fungsi tidak mulus (non-smooth), tahan fitur noise, dan menjaga orientasi sumbu fitur yang bermakna secara fisik/finansial.',
              },
              {
                title: 'Credit Scoring Using Digital Footprints (Cold-Start & Non-Finansial)',
                authors: 'Berg, T., Burg, V., Gombović, A., & Puri, M. (2020) · Review of Financial Studies, 33(7), 2845–2897',
                url: 'https://doi.org/10.1093/rfs/hhz099',
                linkLabel: 'DOI 10.1093/rfs/hhz099',
                summary:
                  'Membuktikan secara empiris bahwa jejak digital dan perilaku non-finansial memiliki daya prediksi gagal bayar yang kuat bahkan bagi individu tanpa riwayat kredit (thin-file/Cold-Start), serta melengkapi skor biro kredit tradisional.',
              },
              {
                title: 'Credit Card Default Benchmark (Dataset Empiris 30.000 Baris)',
                authors: 'Yeh, I.-C., & Lien, C.-H. (2009) · Expert Systems with Applications, 36(2), 2473–2480',
                url: 'https://doi.org/10.1016/j.eswa.2007.12.020',
                linkLabel: 'DOI 10.1016/j.eswa.2007.12.020',
                summary:
                  'Menjadi tolok ukur standar evaluasi probabilitas gagal bayar (bukan sekadar klasifikasi biner) pada 30.000 debitur riil. Dataset inilah yang menjadi jangkar empiris dan uji validasi eksternal tanpa baris sintetis pada tab Data Backtest.',
              },
              {
                title: 'On Calibration of Modern Neural Networks (Reliability Diagram & ECE)',
                authors: 'Guo, C., Pleiss, G., Sun, Y., & Weinberger, K. Q. (2017) · ICML, 1321–1330',
                url: 'https://arxiv.org/abs/1706.04599',
                linkLabel: 'arXiv:1706.04599',
                summary:
                  'Menunjukkan bahwa model berakurasi tinggi tetap bisa overconfident jika tidak dikalibrasi, serta merumuskan metrik Expected Calibration Error (ECE) dan Reliability Diagram — yang kami gunakan untuk memvalidasi ECE 0,0249 dan kalibrasi Platt Sigmoid.',
              },
              {
                title: 'Explainable ML in Credit Risk (SHAP & Similarity Clustering)',
                authors: 'Bussmann, N., Giudici, P., Marinelli, D., & Papenbrock, J. (2021) · Computational Economics, 57(1), 203–216',
                url: 'https://doi.org/10.1007/s10614-020-10042-0',
                linkLabel: 'DOI 10.1007/s10614-020-10042-0',
                summary:
                  'Menggabungkan nilai Shapley (Lundberg & Lee, 2017) dengan jaringan kemiripan kasus untuk menjelaskan skor risiko kredit secara transparan dan dapat diaudit. Menginspirasi Suite XAI 4-Panel (25 Kasus Serupa + Periksa Silang Shapley).',
              },
              {
                title: 'A Unified Approach to Interpreting Model Predictions (SHAP)',
                authors: 'Lundberg, S. M., & Lee, S.-I. (2017) · NIPS 30, 4765–4774',
                url: 'https://doi.org/10.48550/arXiv.1705.07874',
                linkLabel: 'DOI 10.48550/arXiv.1705.07874',
                summary:
                  'Membuktikan bahwa Shapley values adalah satu-satunya metode atribusi fitur aditif yang memenuhi aksioma local accuracy, missingness, dan consistency untuk mengurai kontribusi setiap fitur terhadap probabilitas akhir.',
              },
              {
                title: 'Counterfactual Explanations without Opening the Black Box',
                authors: 'Wachter, S., Mittelstadt, B., & Russell, C. (2018) · Harvard J. Law & Tech, 31(2), 841–887',
                url: 'https://doi.org/10.48550/arXiv.1711.00399',
                linkLabel: 'DOI 10.48550/arXiv.1711.00399',
                summary:
                  'Merumuskan penjelasan kontrafaktual ("perubahan input minimal agar keputusan berubah menjadi aman") untuk membantu pengguna bertindak memperbaiki status risikonya. Menjadi dasar fitur "Seandainya..." dan Counterfactual Solver di Asisten AI v3.',
              },
            ].map((paper) => (
              <div
                key={paper.url}
                className="p-2.5 rounded-md bg-[#F7F6F3] border border-[#E5E5E0] space-y-1"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold text-[#161615] text-[11px]">{paper.title}</span>
                  <a
                    href={paper.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-[10px] underline text-[#1F6C9F] hover:text-[#161615] shrink-0"
                  >
                    {paper.linkLabel} ↗
                  </a>
                </div>
                <div className="text-[10px] font-mono text-[#787774]">{paper.authors}</div>
                <p className="text-[11px] text-[#5C5B57] leading-relaxed">{paper.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};
