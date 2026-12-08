# Penggunaan AI

| Alat | Bantuan penting | Pemeriksaan dan tindak lanjut |
| --- | --- | --- |
| ChatGPT / OpenAI Codex | Menyusun implementasi awal tiga service, konfigurasi deployment, test, kontrak API/event, dokumentasi dan materi presentasi berdasarkan PDF tugas. | Lint, test otomatis, validasi kontrak dan pengujian integrasi digunakan untuk memeriksa hasil. Temuan/perubahan berikutnya dicatat pada commit dan PR. Anggota perlu melakukan review serta memahami kode yang dikumpulkan. |
| Antigravity (Gemini) | Mendampingi Fadhlan dalam verifikasi clean-clone Compose, audit deployment/secret/CI, skrip verifikasi Fase 5–6, penyusunan `docs/bukti/quickstart-fadhlan.md`, pembaruan evaluasi/dokumentasi, dan regenerasi slide. | Seluruh klaim pada dokumentasi diverifikasi langsung terhadap output perintah lokal (`npm run lint`, `npm test`, `node tools/validate-contracts.mjs`, `npm run test:integration`, dan verifikasi Fase 5–6). Screenshot UI Jaeger diambil langsung secara manual oleh Fadhlan. |

Catatan ini merangkum bantuan yang signifikan. Review anggota dan pengujian di laptop lain harus dicatat setelah benar-benar dilakukan; pembuatan awal dengan bantuan AI tidak dianggap sebagai bukti kontribusi individu anggota lain.
