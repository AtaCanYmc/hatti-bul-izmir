# HATTI BUL: İzmir

[![CI](https://github.com/AtaCanYmc/hatti-bul-izmir/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/hatti-bul-izmir/actions/workflows/ci.yml)
[![Pages](https://github.com/AtaCanYmc/hatti-bul-izmir/actions/workflows/pages.yml/badge.svg)](https://github.com/AtaCanYmc/hatti-bul-izmir/actions/workflows/pages.yml)
![Sürüm](https://img.shields.io/badge/s%C3%BCr%C3%BCm-0.9.0--beta.1-35173d)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-220c29)](LICENSE)

**İzmir'in gerçek metro, İZBAN, tramvay, vapur ve otobüs ağında rota bulmacası.** Başlangıçtan hedefe durak durak ilerle, aktarma bütçesine uy, kesintilerin etrafından dolaş ve en verimli rotayla ustalık damgasını al.

### ▶ [Tarayıcıda oyna](https://atacanymc.com.tr/hatti-bul-izmir/) · [Oyuncu Rehberi](docs/PLAYER_GUIDE.md) · [SSS](docs/FAQ.md) · [Beta geri bildirimi](https://github.com/AtaCanYmc/hatti-bul-izmir/issues/new?template=beta_feedback.yml)

![Oynanış: Günün Görevi'nde Narlıdere İtfaiye'den Köprü (Deniz)'e rota kurma](docs/media/gameplay.gif)

> Açık beta (`0.9.0-beta.1`). Kurulum, hesap veya reklam yok; ilerleme yalnızca tarayıcının yerel depolamasında tutulur.

| Ana menü | Rota planlama | Sonuç ve ustalık |
| :---: | :---: | :---: |
| ![Ana menü: İzmir Körfezi haritası ve oyun modları](docs/media/home-desktop.jpg) | ![Rota planlama: sıradaki duraklar ve haritada seçilen rota](docs/media/planning-desktop.jpg) | ![Sonuç: puan kırılımı ve 3/3 ustalık](docs/media/results-desktop.jpg) |

| Seferberlik | Mobil |
| :---: | :---: |
| ![Seferberlik: 5 bölüm, 30 aşama](docs/media/campaign-desktop.jpg) | ![Mobil rota planlama](docs/media/planning-mobile.jpg) |

## Özellikler

- **Gerçek ağ:** 5 ulaşım türü, 307 durak, 14 hat ve kanıtı kayıtlı 32 yönlü aktarma; veri paketi sürümlü ve SHA-256 doğrulamalı (`2026.12.21-izmir-m5`).
- **Dört mod:** 30 aşamalı **Seferberlik** (Konak, Karşıyaka, Bornova, Balçova, Körfez), Europe/Istanbul saatine göre herkes için aynı **Günün Görevi**, zorluk seçimli **Serbest Yolculuk** ve simüle hat kapanmalı **Kesinti Görevleri**.
- **Şeffaf puan:** geçerli tamamlama, rota verimliliği ve aktarma verimliliği kalemleri; tek bir "en hızlı" cevap yerine Pareto (süre × aktarma) dengesine göre 3 kademeli ustalık.
- **Kademeli ipucu:** 3 seviye; ipucu kullanmak ustalığı en fazla 2/3 ile sınırlar.
- **12 başarım,** günlük seri ve Yolculuk Günlüğü; spoiler içermeyen sonuç paylaşımı.
- **Erişilebilir:** tam klavye kontrolü, ekran okuyucu duyuruları, azaltılmış hareket desteği, WCAG 2.1 AA otomatik denetimi.

## Kontroller

| Eylem | Fare / dokunma | Klavye |
| :--- | :--- | :--- |
| Sıradaki durağa geç | Haritadaki sarı durağa veya paneldeki satıra dokun | `1`–`9` |
| Son adımı geri al | **Geri al** | `Ctrl`/`Cmd` + `Z` |
| Duraklat / menü | `≡` | `Esc` |
| Rotayı bitir | **Rotayı bitir** | `Tab` ile odakla, `Enter` |

## İçindekiler

- [Mimari](#mimari)
- [Hızlı Başlangıç](#hızlı-başlangıç)
- [Depo Yapısı](#depo-yapısı)
- [Veri ve Doğrulama Komutları](#veri-ve-doğrulama-komutları)
- [Belgeler](#belgeler)
- [Resmî Kurumlarla İlişki ve Lisans](#resmî-kurumlarla-ilişki-ve-lisans)

## Mimari

Çekirdek ulaşım şeması, graf inşası, rota motoru ve bulmaca üreticisi React ve MapLibre bağımlılıklarından tamamen izoledir. Oyun döngüsü canlı API çağrısı yapmaz; sürüm ve SHA-256 doğrulamalı çevrimdışı veri paketini tüketir.

```mermaid
flowchart LR
    A["data/sources/izmir/"] --> B["src/adapters/ (5 mod)"]
    B --> C["src/pipeline/ + data/transfers/"]
    C --> D["data/generated/izmir-dataset-bundle.json"]
    D --> E["src/graph/ + src/routing/"]
    E --> F["src/challenges/ (Kısıtlı Çözücü + Puanlama)"]
    F --> G["apps/web/ (React + MapLibre KÖRFEZ)"]
```

## Hızlı Başlangıç

Gereksinim: Node.js `>= 22.12.0`.

```bash
npm ci
cd apps/web && npm ci && cd ..
make check
make web-dev
```

Geliştirme sunucusu varsayılan olarak `http://localhost:5173/` adresinde açılır.

## Depo Yapısı

```text
hatti-bul-izmir/
├── apps/web/              # React, Vite ve MapLibre KÖRFEZ web arayüzü
├── data/
│   ├── generated/         # Sürümlü 5 modlu İzmir veri paketi (JSON)
│   ├── sources/izmir/     # Çevrimdışı kaynak anlık görüntüleri ve manifest
│   └── transfers/         # Kanıtlı aktarma kayıt defteri
├── design/                # KÖRFEZ tasarım tokenları (design/tokens.css)
├── docs/                  # Ürün, mimari, veri, yönlendirme ve tasarım belgeleri
├── src/
│   ├── adapters/          # ESHOT, İZBAN, Metro, Tramvay ve Vapur adaptörleri
│   ├── bundle/            # Sürümlü veri paketi üreticisi ve doğrulayıcı
│   ├── challenges/        # Deterministik bulmaca motoru, kısıtlı çözücü ve puanlama
│   ├── graph/             # Yönlü çoklu-kenar ulaşım grafı ve doğrulama raporu
│   ├── pipeline/          # Çevrimdışı 5 modlu veri işleme hattı CLI
│   ├── routing/           # BFS erişilebilirlik, Dijkstra ve oyuncu rota doğrulama
│   ├── snapshot/          # Deterministik mod birleştirici
│   ├── transfers/         # Aktarma doğrulama ve yönlü kenar açılımı
│   └── transit-schema/    # Kanonik veri modeli ve şema doğrulayıcı
├── tests/                 # Birim, bütünleştirme, graf ve bulmaca testleri
├── Makefile               # Kök ve web doğrulama hedefleri
└── ROADMAP.md             # Aşamalı geliştirme yol haritası
```

## Veri ve Doğrulama Komutları

| Komut | Açıklama |
| :--- | :--- |
| `make check` | Kök `typecheck`, `lint`, `test`, `build` ile `apps/web` `typecheck` ve `build` adımlarını çalıştırır. |
| `make dataset-build` | `data/sources/izmir/` ve `data/transfers/izmir-transfers.json` üzerinden 5 modlu veri paketini yeniden üretir. |
| `make benchmark` | 1.000 deterministik tohum üzerinde bulmaca üretimi, gecikme ve çeşitlilik raporu üretir. |
| `make e2e` | Üretim paketini GitHub Pages alt yolunda sunar ve Playwright E2E testlerini Chromium, Firefox, WebKit ve mobil öykünmede çalıştırır (ilk kurulum: `cd apps/web && npm run e2e:install`). |
| `npm run smoke:prod` (`apps/web`) | Canlı GitHub Pages sitesinde varlık, meta veri ve gerçek bir Günün Görevi adımını doğrular (`PROD_URL` ile değiştirilebilir). |
| `npm run media` (`apps/web`) | README ekran görüntülerini, oynanış GIF'ini ve sosyal paylaşım görsellerini gerçek üretim paketinden yeniden üretir (ffmpeg gerekir). |
| `make web-dev` | `apps/web` Vite geliştirme sunucusunu başlatır. |
| `make clean` | `dist/` ve `apps/web/dist/` derleme çıktılarını temizler. |

Mevcut 5 modlu veri paketi (`2026.12.21-izmir-m5`) 307 durak, 14 hat, 23 güzergah deseni, 422 hat kenarı ve 32 yönlü doğrulanmış aktarma kenarı içerir. 1.000 tohumlu `make benchmark` koşusunda çözülebilirlik oranı %100 ve ortalama üretim süresi 0,92 ms (p95 4,1 ms) olarak ölçülmüştür (2026-12-21).

## Belgeler

- [Oyuncu Rehberi](docs/PLAYER_GUIDE.md) ve [SSS](docs/FAQ.md): Oyuncular için Türkçe rehber.
- [Beta Test Protokolü](docs/BETA_TESTING_PROTOCOL.md): 15–30 oyunculuk beta oturum planı.
- [Lisans ve Atıf Denetimi](docs/LICENSE_AUDIT.md): Kod, veri, yazı tipi ve üçüncü taraf varlıklar.
- [Proje Özeti](PROJECT_BRIEF.md): Ürün vizyonu, hedefler ve temel varsayımlar.
- [Ajan Kuralları](AGENTS.md): Kodlama ajanları için bağlayıcı mühendislik ve veri kuralları.
- [Katkı Rehberi](CONTRIBUTING.md): Geliştirme akışı, commit biçimi ve doğrulama kapıları.
- [Güvenlik Politikası](SECURITY.md): Güvenlik açığı bildirim süreci ve desteklenen sürümler.
- [Yol Haritası](ROADMAP.md): Aşamalı geliştirme durumu.
- [Web Uygulaması](apps/web/README.md): KÖRFEZ istemci modülü geliştirme rehberi.
- [MVP Kapsamı](docs/MVP_SCOPE.md): İlk sürüm sınırları ve kabul ölçütleri.
- [Teknik Mimari](docs/TECHNICAL_ARCHITECTURE.md): Katmanlar, bağımlılık yönü ve sürümleme.
- [Ulaşım Verisi Stratejisi](docs/TRANSPORT_DATA.md): Kaynak doğrulama, maliyet güveni ve lisanslama.
- [Yönlendirme Motoru](docs/ROUTING_ENGINE.md): Graf modeli, algoritmalar ve oyuncu rota doğrulaması.
- [Görevler ve Puanlama](docs/CHALLENGES_AND_SCORING.md): Tohumlu görev üretimi ve şeffaf puan kırılımı.
- [Görsel Tasarım Sistemi](docs/VISUAL_DESIGN_SYSTEM.md): KÖRFEZ renk, tipografi ve harita kuralları.
- [Arayüz Kılavuzu](docs/UI_DESIGN_GUIDELINES.md): Ekran düzeni, durak durumları ve klavye kısayolları.
- [Gizlilik ve Atıf](docs/PRIVACY_LEGAL_AND_ATTRIBUTION.md): Veri lisansları ve yasal bildirimler.
- [Test Stratejisi](docs/TESTING_STRATEGY.md): Test katmanları, E2E kapsamı ve CI kapıları.
- [Sürüm Hazırlık Listesi](docs/RELEASE_CHECKLIST.md): Yayın öncesi kanıt gerektiren kontroller.

## Resmî Kurumlarla İlişki ve Lisans

Bu proje bağımsız bir açık kaynak uygulamasıdır. İzmir Büyükşehir Belediyesi, ESHOT, İzmir Metro A.Ş., Tram İzmir, İZBAN veya İZDENİZ'in resmî uygulaması değildir ve bu kurumlar tarafından desteklendiği veya onaylandığı iddia edilmez. Ulaşım verileri İzmir Açık Veri Portalı lisans koşullarına tabidir; tahmini süreler gerçek zamanlı sefer tahmini değildir.
