# Bukti aktual

- `integration-results.json`: hasil `npm run test:integration` pada Docker Compose (14 skenario, expected/actual melalui assertion, status, dan durasi).
- `fase5-verification.json`: hasil verifikasi persistensi volume, endpoint `/docs`/`/openapi.json`/`/health`, keamanan 401/403, outage/recovery `menu-service` & `rabbitmq`, deduplikasi/DLQ, serta ekspor trace/log.
- `trace.json`: ekspor trace Jaeger dari satu request lintas service (`trace_id: 538f9bfbc9daacbf2ed38f694de53955`).
- `correlation-logs.jsonl`: log JSON dari `order-service`, `menu-service`, dan `notification-service` dengan `X-Correlation-ID` yang sama (`fadhlan-obs-1796709468433`).
- `jaeger-trace.png` (serta file asli `Screenshot 2026-12-08 140515.png` & `Screenshot 2026-12-08 140524.png`): screenshot UI Jaeger aktual yang diambil manual dari `http://localhost:16686`.
- `unit-tests.txt`: output test Node.js (`21/21` lulus) dengan tanggal dan environment.
- `quickstart-fadhlan.md`: laporan uji quickstart independen oleh Fadhlan pada perangkat Windows / Docker Desktop.

Video cadangan `demo-cadangan.mp4` belum dibuat pada sesi pengujian lokal karena `ffmpeg` belum terpasang di host Windows (dapat dibuat melalui `node tools/record-demo.mjs` bila `ffmpeg` tersedia). Jangan menyimpan token/password atau screenshot credential ke folder ini.
