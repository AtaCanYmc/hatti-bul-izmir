<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/logo/horizontal-on-gulf.svg" />
  <img src="design/logo/horizontal-on-light.svg" alt="HATTI BUL: İzmir" width="520" />
</picture>

### İzmir'in gerçek toplu taşıma ağında rota bulmacası

Metro, İZBAN, tramvay, vapur ve otobüs. Aktarma bütçesine uy, kapalı durakların etrafından dolaş, en verimli rotayla ustalık damgasını al.

[![CI](https://github.com/AtaCanYmc/hatti-bul-izmir/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/hatti-bul-izmir/actions/workflows/ci.yml)
[![Pages](https://github.com/AtaCanYmc/hatti-bul-izmir/actions/workflows/pages.yml/badge.svg)](https://github.com/AtaCanYmc/hatti-bul-izmir/actions/workflows/pages.yml)
![Sürüm](https://img.shields.io/badge/s%C3%BCr%C3%BCm-0.9.0--beta.1-35173d)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-220c29)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-123b40)
![WCAG 2.1 AA](https://img.shields.io/badge/WCAG_2.1-AA-24545a)

**[▶ Tarayıcıda oyna](https://atacanymc.com.tr/hatti-bul-izmir/)** · [Oyuncu Rehberi](docs/PLAYER_GUIDE.md) · [SSS](docs/FAQ.md) · [Belgeler](docs/README.md) · [Beta geri bildirimi](https://github.com/AtaCanYmc/hatti-bul-izmir/issues/new?template=beta_feedback.yml)

<img src="docs/media/gameplay.gif" alt="Oynanış: Günün Görevi'nde Narlıdere İtfaiye'den Köprü (Deniz)'e metro ve tramvayla rota kurma" width="820" />

</div>

> **Açık beta `0.9.0-beta.1`.** Kurulum, hesap, reklam veya analitik yok. İlerleme yalnızca tarayıcının yerel depolamasında tutulur.

## Neden HATTI BUL?

Toplu taşıma haritası okumak bir beceridir. HATTI BUL bu beceriyi kısa, tekrar oynanabilir bulmacalara çevirir: her görevde gerçek İzmir duraklarından bir başlangıç ve hedef, bir aktarma sınırı ve bazen kapalı bir iskele vardır. Tek bir "doğru cevap" yoktur; süre ve aktarma arasında dengeli her rota ustalık kazanabilir.

| Ana menü | Rota planlama | Sonuç ve ustalık |
| :---: | :---: | :---: |
| ![Ana menü: körfez haritası, tanıtım turu ve dört oyun modu](docs/media/home-desktop.jpg) | ![Rota planlama: sıradaki kavşaklar, hat ve aktarma seçenekleri](docs/media/planning-desktop.jpg) | ![Sonuç: puan kırılımı, 3/3 ustalık ve paylaşım kartı](docs/media/results-desktop.jpg) |

| Seferberlik | Mobil |
| :---: | :---: |
| ![Seferberlik: 5 bölüm, 30 aşama](docs/media/campaign-desktop.jpg) | <img src="docs/media/planning-mobile.jpg" alt="Mobil rota planlama" width="260" /> |

## Nasıl oynanır?

1. **Görevi oku:** başlangıç, hedef, aktarma sınırı ve varsa kapalı duraklar.
2. **Kavşak seç:** her seçenek seni hattın bir sonraki karar noktasına götürür; seçimsiz duraklar tek hamlede geçilir.
3. **Aktar:** **A** etiketli satırlar aynı istasyonda başka bir hatta yürür. Etiket, gideceğin türü gösterir.
4. **Bitir:** hedefe varınca **Rotayı bitir**. Daha az süre ve aktarma, daha çok puan.

İlk kez mi oynuyorsun? Ana menüdeki **tanıtım turu** bir dakikada metro + tramvay ile bir aktarma yaptırır.

## Özellikler

| | |
| :--- | :--- |
| 🗺️ **Gerçek ağ** | 5 ulaşım türü, 307 durak, 14 hat, kanıtı kayıtlı 32 yönlü aktarma. Sürümlü, SHA-256 doğrulamalı veri paketi (`2026.12.22-izmir-m14`). |
| 🎯 **Dört mod** | 30 aşamalı **Seferberlik**; Europe/Istanbul saatine göre herkese aynı **Günün Görevi**; sınırsız, zorluk seçimli **Serbest Yolculuk**; simüle kapanmalı **Kesinti Görevleri**. |
| 🧭 **Kararlar, tıklamalar değil** | Zorunlu duraklar tek hamlede geçilir, aynı hattın kopyaları birleşir, geçtiğin duraklar listeden çıkar. Günün görevi 14 tıklamadan 5 karara iner. |
| ⚖️ **Şeffaf puan** | Tamamlama, süre, aktarma ve planlama kalemleri. Ustalık, Pareto (süre × aktarma) dengesine göre 3 kademe: tek "en hızlı" cevap yok. |
| 💡 **Kademeli ipucu** | 3 seviye; son seviye seçilebilir bir kavşağı adlandırır. İpucu kullanmak ustalığı 2/3 ile sınırlar. |
| 🟦 **Spoiler'sız paylaşım** | Günün sonucu: puan, ustalık elmasları ve kullanılan türlerin renk kareleri. Durak adı yok. |
| 🏅 **İlerleme** | 12 başarım, günlük seri ve Yolculuk Günlüğü; hepsi cihazında. |
| ♿ **Erişilebilir** | Tam klavye kontrolü, ekran okuyucu duyuruları, azaltılmış hareket, odak tuzağı olan diyaloglar; her sürümde axe ile WCAG 2.1 AA denetimi. |
| 📱 **Her ekranda** | 360 px telefondan 1920 px masaüstüne; harita üstte sabit, panel altta kayar. WebGL yoksa panelden oynamaya devam edersin. |

## Kontroller

| Eylem | Fare / dokunma | Klavye |
| :--- | :--- | :--- |
| Sıradaki kavşağa geç | Haritadaki mavi durağa veya paneldeki satıra dokun | `1`–`9` |
| Son hamleyi geri al | **Geri al** | `Ctrl`/`Cmd` + `Z` |
| Duraklat / menü | `≡` | `Esc` |
| Rotayı bitir | **Rotayı bitir** | `Tab` ile odakla, `Enter` |

## Kalite

Rakamlar depodaki komutlarla ölçülmüştür; tarihleri ve kaynakları [Test Stratejisi](docs/TESTING_STRATEGY.md) ve [Sürüm Hazırlık Listesi](docs/RELEASE_CHECKLIST.md) belgelerindedir.

| Kontrol | Sonuç |
| :--- | :--- |
| Birim ve bütünleştirme testleri (`make check`) | 288 test, sabitlenmiş kampanya ve günlük bulmaca parmak izleri |
| Tarayıcı testleri (`make e2e`) | Chromium, Firefox, WebKit, Pixel 7 ve iPhone 13 dokunmatik öykünmesi |
| Bulmaca üretimi (`make benchmark`, 1.000 tohum) | %100 çözülebilir, ortalama 1,63 ms, p95 5,6 ms |
| Kampanya | 30/30 aşama hem çözücüyle hem oyuncu seçenek listesiyle çözülebilir |
| Lighthouse (masaüstü, M11) | Performans 99–100, erişilebilirlik 100 |

## Mimari

Ulaşım şeması, graf, rota motoru ve bulmaca üreticisi React ve MapLibre'den bağımsızdır (`src/`). Oyun canlı API çağırmaz; sürümlü, çevrimdışı veri paketini kullanır. Arayüz (`apps/web/`) bu çekirdeği doğrudan içe aktarır, böylece testler ve oyun aynı motoru çalıştırır.

![İzmir veri ve uygulama hattı: kaynak anlık görüntüsünden sürümlü veri paketine, oradan graf yönlendirmesi, bulmaca motoru ve React + MapLibre arayüzüne](docs/diagrams/pipeline.svg)

| Katman | Teknoloji |
| :--- | :--- |
| Çekirdek | TypeScript (strict), bağımlılıksız graf, Dijkstra ve kısıtlı Pareto çözücü |
| Arayüz | React 19, Vite 6, MapLibre GL 5, KÖRFEZ tasarım tokenları |
| Test | Vitest, Playwright, axe-core |
| Yayın | GitHub Actions, GitHub Pages, taslak sürüm iş akışı |

## Hızlı başlangıç

Gereksinim: Node.js `>= 22.12.0`.

```bash
npm ci
cd apps/web && npm ci && cd ..
make check
make web-dev
```

Geliştirme sunucusu `http://localhost:5173/` adresinde açılır.

<details>
<summary><strong>Depo yapısı</strong></summary>

```text
hatti-bul-izmir/
├── apps/web/              # React, Vite ve MapLibre KÖRFEZ web arayüzü
├── data/
│   ├── generated/         # Sürümlü 5 modlu İzmir veri paketi (JSON)
│   ├── sources/izmir/     # Çevrimdışı kaynak anlık görüntüleri ve manifest
│   └── transfers/         # Kanıtlı aktarma kayıt defteri
├── design/                # KÖRFEZ tasarım tokenları, logo ve diyagramlar
├── docs/                  # Ürün, mimari, veri, yönlendirme ve tasarım belgeleri
├── src/
│   ├── adapters/          # ESHOT, İZBAN, Metro, Tramvay ve Vapur adaptörleri
│   ├── bundle/            # Sürümlü veri paketi üreticisi ve doğrulayıcı
│   ├── campaign/          # Seferberlik, günlük görev, ustalık, ipucu ve ilerleme
│   ├── challenges/        # Deterministik bulmaca motoru, kısıtlı çözücü ve puanlama
│   ├── graph/             # Yönlü çoklu-kenar ulaşım grafı ve doğrulama raporu
│   ├── pipeline/          # Çevrimdışı 5 modlu veri işleme hattı CLI
│   ├── routing/           # Dijkstra, oyuncu rota doğrulama ve hamle seçenekleri
│   ├── snapshot/          # Deterministik mod birleştirici
│   ├── transfers/         # Aktarma doğrulama ve yönlü kenar açılımı
│   └── transit-schema/    # Kanonik veri modeli ve şema doğrulayıcı
├── tests/                 # Birim, bütünleştirme, graf ve bulmaca testleri
└── Makefile               # Kök ve web doğrulama hedefleri
```

</details>

<details>
<summary><strong>Komutlar</strong></summary>

| Komut | Açıklama |
| :--- | :--- |
| `make check` | Kök `typecheck`, `lint`, `test`, `build` ile `apps/web` `typecheck` ve `build`. |
| `make e2e` | Üretim paketini GitHub Pages alt yolunda sunar ve Playwright testlerini tüm tarayıcılarda çalıştırır (ilk kurulum: `cd apps/web && npm run e2e:install`). |
| `make benchmark` | 1.000 deterministik tohumda bulmaca üretimi, gecikme ve çeşitlilik raporu. |
| `make dataset-build` | Kaynak anlık görüntülerinden 5 modlu veri paketini yeniden üretir. |
| `npm run smoke:prod` (`apps/web`) | Canlı sitede varlıkları, meta verileri ve gerçek bir Günün Görevi hamlesini doğrular (`PROD_URL` ile değiştirilebilir). |
| `npm run media` (`apps/web`) | README ekran görüntülerini, GIF'i ve sosyal görselleri gerçek üretim paketinden yeniden üretir (ffmpeg gerekir). |
| `make web-dev` | Vite geliştirme sunucusu. |
| `make clean` | Derleme çıktılarını temizler. |

</details>

## Belgeler

Tüm belgeler kategorilere ayrılmış olarak [docs/README.md](docs/README.md) sayfasında. En sık kullanılanlar:

- **Oyuncular:** [Oyuncu Rehberi](docs/PLAYER_GUIDE.md) · [SSS](docs/FAQ.md) · [Beta Test Protokolü](docs/BETA_TESTING_PROTOCOL.md)
- **Geliştiriciler:** [Teknik Mimari](docs/TECHNICAL_ARCHITECTURE.md) · [Yönlendirme Motoru](docs/ROUTING_ENGINE.md) · [Görevler ve Puanlama](docs/CHALLENGES_AND_SCORING.md) · [Test Stratejisi](docs/TESTING_STRATEGY.md) · [Karar Kaydı](docs/DECISIONS.md)
- **Katkı:** [Katkı Rehberi](CONTRIBUTING.md) · [Güvenlik Politikası](SECURITY.md) · [Ajan Kuralları](AGENTS.md) · [Değişiklik Günlüğü](CHANGELOG.md)

## In English

**HATTI BUL: İzmir** is a free, open-source browser puzzle game on İzmir's real transit network: metro, İZBAN commuter rail, tram, ferry and bus. Each task gives you a start, a destination, a transfer limit and sometimes a closed pier; you build a route junction by junction and are scored on time and transfers, with mastery awarded to any Pareto-optimal route. There is a 30-level campaign, a daily puzzle shared by everyone (Europe/Istanbul), unlimited free play and disruption tasks. No account, no ads, no analytics; progress stays in your browser. The game UI is Turkish. **[Play in your browser](https://atacanymc.com.tr/hatti-bul-izmir/).**

## Resmî kurumlarla ilişki ve lisans

Bu proje bağımsız bir açık kaynak uygulamasıdır. İzmir Büyükşehir Belediyesi, ESHOT, İzmir Metro A.Ş., Tram İzmir, İZBAN veya İZDENİZ'in resmî uygulaması değildir ve bu kurumlar tarafından desteklendiği veya onaylandığı iddia edilmez. Ulaşım verileri İzmir Açık Veri Portalı lisans koşullarına tabidir; süreler tahmini oyun maliyetidir, gerçek zamanlı sefer bilgisi değildir. Haritadaki kıyı çizgisi © OpenStreetMap katkıcıları verisidir ve [ODbL](https://opendatacommons.org/licenses/odbl/) lisanslıdır. Kod [MIT](LICENSE) lisanslıdır; veri ve üçüncü taraf varlıkların ayrıntısı [Lisans ve Atıf Denetimi](docs/LICENSE_AUDIT.md) belgesindedir.
