# HATTI BUL: İzmir Web Client (`apps/web`)

[← Kök Depoya Dön](../../README.md)

React, Vite, TypeScript ve MapLibre GL JS ile geliştirilen masaüstü öncelikli KÖRFEZ oyun arayüzü.

## Kapsam

- `src/data/izmirBundle.json` çevrimdışı veri paketini yükler; oyun döngüsünde canlı API çağrısı yapmaz.
- Yönlendirme, graf ve puanlama mantığını doğrudan kök `src/` paketlerinden içe aktarır.
- Tüm renk, tipografi, boşluk ve köşe kırılım değerlerini [`design/tokens.css`](../../design/tokens.css) dosyasından alır.

## Komutlar

```bash
npm ci
npm run dev
npm run typecheck
npm run build
```

## Klavye Kısayolları

| Tuş | İşlev |
| :--- | :--- |
| `1`..`9` | Sıradaki durak listesinden ilgili bağlantıyı seçer. |
| `Ctrl+Z` / `Cmd+Z` | Son seçilen adımı geri alır. |
| `Esc` | Oyun sırasında duraklatma menüsünü açar veya kapatır. |
