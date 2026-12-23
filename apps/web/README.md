# Web istemcisi (`apps/web`)

[← Depo ana sayfası](../../README.md)

HATTI BUL: İzmir'in oyun arayüzü: React, Vite, TypeScript ve MapLibre GL. Masaüstünde ve telefonda aynı duyarlı yerleşimi kullanır.

- Veriyi `src/data/izmirBundle.json` dosyasından okur; canlı API çağırmaz.
- Rota, bulmaca ve puan mantığı kökteki `src/` içindedir ve yalnız `src/domain.ts` üzerinden alınır.
- Renk ve ölçüler [`design/tokens.css`](../../design/tokens.css) dosyasından gelir. Oyun arayüzü [Peron](../../docs/VISUAL_DESIGN_SYSTEM.md#game-ui-peron) yönünü izler.

Klasör yapısı ve katman kuralları: [Technical Architecture](../../docs/TECHNICAL_ARCHITECTURE.md#4-code-structure).

## Komutlar

| Komut | İş |
| :--- | :--- |
| `npm ci` | Bağımlılıkları kurar |
| `npm run dev` | Geliştirme sunucusu, `http://localhost:5173/` |
| `npm run typecheck` | Tip denetimi |
| `npm run build` | Üretim paketi |
| `npm run preview` | Üretim paketini yerelde sunar |
| `npm run e2e:install` | Test tarayıcılarını kurar (bir kez) |
| `npm run e2e` | Tarayıcı testleri; önce `npm run build` gerekir |
| `npm run media` | Belge görsellerini gerçek oyundan yeniler (ffmpeg gerekir) |
| `npm run smoke:prod` | Canlı siteyi denetler |
