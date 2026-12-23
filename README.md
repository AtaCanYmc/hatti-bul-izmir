<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/logo/horizontal-on-gulf.svg" />
  <img src="design/logo/horizontal-on-light.svg" alt="HATTI BUL: İzmir" width="520" />
</picture>

### İzmir'in gerçek toplu taşıma ağında rota bulmacası

Metro, İZBAN, tramvay, vapur ve otobüsle hedefe var. Aktarma hakkını aşma, kapalı durakların etrafından dolaş, ustalık damgasını al.

[![CI](https://github.com/AtaCanYmc/hatti-bul-izmir/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/hatti-bul-izmir/actions/workflows/ci.yml)
[![Pages](https://github.com/AtaCanYmc/hatti-bul-izmir/actions/workflows/pages.yml/badge.svg)](https://github.com/AtaCanYmc/hatti-bul-izmir/actions/workflows/pages.yml)
![Sürüm](https://img.shields.io/badge/s%C3%BCr%C3%BCm-0.9.0--beta.2-35173d)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-220c29)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-123b40)
![WCAG 2.1 AA](https://img.shields.io/badge/WCAG_2.1-AA-24545a)

**[▶ Tarayıcıda oyna](https://atacanymc.com.tr/hatti-bul-izmir/)** · [English](#in-english) · [Oyuncu Rehberi](docs/PLAYER_GUIDE.md) · [SSS](docs/FAQ.md) · [Belgeler](docs/README.md) · [Beta geri bildirimi](https://github.com/AtaCanYmc/hatti-bul-izmir/issues/new?template=beta_feedback.yml)

<img src="docs/media/gameplay.gif" alt="Oynanış: Günün Görevi'nde Narlıdere İtfaiye'den Köprü (Deniz)'e metro ve tramvayla rota kurma" width="820" />

</div>

> **Açık beta `0.9.0-beta.2`.** Ücretsizdir; kurulum, hesap, reklam ve analitik yoktur. İlerlemen yalnızca kendi tarayıcında durur.

## Neden HATTI BUL?

Toplu taşıma haritası okumak bir beceridir. HATTI BUL onu birkaç dakikalık bulmacalara çevirir. Her görev gerçek İzmir duraklarından bir başlangıç ve bir hedef verir. Bazen aktarma hakkın sınırlıdır, bazen de yolunun üstündeki durak kapalıdır.

Tek bir doğru cevap yoktur: daha hızlı bir rota da, daha az aktarmalı bir rota da ustalık kazanabilir.

| Ana menü | Rota planlama | Sonuç ve ustalık |
| :---: | :---: | :---: |
| ![Ana menü: oyunun adını taşıyan tabela, oyun modlarını sıralayan sefer panosu ve İzmir haritası](docs/media/home-desktop.jpg) | ![Rota planlama: bulunduğun durağın tabelası, bilet, sıradaki duraklar panosu ve haritada sarı rota](docs/media/planning-desktop.jpg) | ![Sonuç: yeşil varış tabelası, 170 puan, 3/3 ustalık damgası ve puan kalemleri](docs/media/results-desktop.jpg) |

| Seferberlik | İzmir'in Bir Günü (beta) | Mobil |
| :---: | :---: | :---: |
| ![Seferberlik: her bölüm bir hat, her aşama o hatta bir istasyon](docs/media/campaign-desktop.jpg) | ![İzmir'in Bir Günü: kurgu bir yolcunun portresini, hikâyesini, duraklarını ve kuralını taşıyan yolculuk kartı](docs/media/story-desktop.jpg) | <img src="docs/media/planning-mobile.jpg" alt="Mobil rota planlama" width="260" /> |

## Nasıl oynanır?

1. **Bileti oku.** Başlangıç, hedef, aktarma hakkın ve varsa kapalı duraklar üzerinde yazar.
2. **Sıradaki durağı seç.** Her satır seni bir sonraki karar noktasına götürür; seçim olmayan duraklar tek hamlede geçilir.
3. **Aktar.** Yürüyen insan işaretli satırlar yakındaki başka bir durağa yürür. Başka bir hatta binmek bir aktarma hakkı kullanır; "aktarma" etiketi bunu önceden gösterir.
4. **Bitir.** Hedefe varınca **Rotayı bitir**'e bas. Süren ve aktarman ne kadar azsa puanın o kadar yüksektir; geri almadan bitirirsen planlama puanı da alırsın.

İlk kez mi oynuyorsun? Ana menüdeki **tanıtım turu**, metro, bir aktarma ve tramvayla oyunu gösterir. Ayrıntılar [Oyuncu Rehberi](docs/PLAYER_GUIDE.md)'nde.

## Oyun modları

| Mod | Ne yaparsın? |
| :--- | :--- |
| **Günün Görevi** | Her gün herkes için aynı bulmaca. Sonucunu durak adı vermeden paylaşabilirsin. |
| **Seferberlik** | Beş bölümde 30 aşama. Bölümler sırayla aktarmayı, türleri birleştirmeyi, ara durakları ve kapanmaları öğretir. |
| **Serbest Yolculuk** | Sınırsız görev, seçtiğin zorlukta. |
| **Kesinti Görevleri** | Kurgu bir durak kapanmasının etrafından yol bulursun. |
| **İzmir'in Bir Günü** (beta) | Kurgu bir yolcunun yolculuğunu, onun nedenine ve kuralına uyarak planlarsın. |

## Öne çıkanlar

- **Gerçek ağ.** Beş türde 307 durak ve 14 hat. Türler arasında yalnız kanıtı kayıtlı 16 aktarma noktası vardır; yakınlığa bakarak bağlantı uydurulmaz.
- **Açık puan.** Tamamlama, süre, aktarma ve planlama ayrı ayrı görünür; en fazla 170 puan. Ustalık yalnız rotaya bakar.
- **Kademeli ipucu.** Üç adımda giderek belirginleşir. İpucu alınca ustalık en fazla 2/3 olur.
- **İstasyon gibi bir arayüz.** Tabela, bilet, sefer panosu ve damga; hepsi basılı bir İzmir haritasının önünde.
- **Özgün müzik.** "Vapur", planlarken arkada çalan sakin bir döngü. Tek düğmeyle susar.
- **Herkes için.** Tam klavye kontrolü, ekran okuyucu duyuruları, azaltılmış hareket ve WCAG 2.1 AA denetimi. Harita açılmazsa oyun panelden sürer.
- **Telefonda da.** 360 piksel genişlikten masaüstüne kadar aynı oyun.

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

Oyunun kuralları arayüzden ayrıdır. `src/` ağı, rotayı, bulmacaları ve puanı bilir; React'i veya haritayı bilmez. `apps/web/` bu çekirdeği kullanır, böylece testler ve oyun aynı motoru çalıştırır. Oyun canlı servis çağırmaz: kaynak dosyalar ve onlardan üretilen, SHA-256 ile doğrulanan veri paketi (`2026.12.22-izmir-m14`) depodadır.

![İzmir veri ve uygulama hattı: kaynak anlık görüntüsünden sürümlü veri paketine, oradan graf yönlendirmesi, bulmaca motoru ve React + MapLibre arayüzüne](docs/diagrams/pipeline.svg)

| Katman | Teknoloji |
| :--- | :--- |
| Çekirdek | TypeScript (strict); çalışma zamanı bağımlılığı yok. Yönlü graf, Dijkstra, kısıtlı Pareto çözücü |
| Arayüz | React 19, Vite 6, MapLibre GL 5; harita yerel veriden çizilir, karo sunucusu yok |
| Test | Vitest, Playwright, axe-core |
| Yayın | GitHub Actions, GitHub Pages, taslak sürüm iş akışı |

## Hızlı başlangıç

Gereksinim: Node.js `>= 22.12.0`.

```bash
npm ci
npm --prefix apps/web ci
make check
make web-dev
```

Geliştirme sunucusu `http://localhost:5173/` adresinde açılır.

<details>
<summary><strong>Depo yapısı</strong></summary>

```text
hatti-bul-izmir/
├── apps/web/              # React, Vite ve MapLibre oyun arayüzü
├── data/
│   ├── generated/         # Sürümlü 5 modlu İzmir veri paketi (JSON)
│   ├── sources/izmir/     # Çevrimdışı kaynak anlık görüntüleri ve manifest
│   └── transfers/         # Kanıtlı aktarma kayıt defteri
├── design/                # Tasarım değerleri, logo, müzik ve diyagram kaynakları
├── docs/                  # Ürün, mimari, veri, yönlendirme ve tasarım belgeleri
├── src/
│   ├── adapters/          # ESHOT, İZBAN, Metro, Tramvay ve Vapur adaptörleri
│   ├── bundle/            # Sürümlü veri paketi üreticisi ve doğrulayıcı
│   ├── campaign/          # Seferberlik, günlük görev, ustalık, ipucu ve ilerleme
│   ├── challenges/        # Deterministik bulmaca motoru, kısıtlı çözücü ve puanlama
│   ├── characters/        # Tohumdan üretilen kurgu yolcular
│   ├── graph/             # Yönlü çoklu-kenar ulaşım grafı ve doğrulama raporu
│   ├── pipeline/          # Çevrimdışı 5 modlu veri işleme hattı CLI
│   ├── routing/           # Dijkstra, oyuncu rota doğrulama ve hamle seçenekleri
│   ├── snapshot/          # Deterministik mod birleştirici
│   ├── stories/           # Hikâye kataloğu, metinleri ve yolculukları (önizleme)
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
| `make e2e` | Üretim paketini GitHub Pages alt yolunda sunar ve Playwright testlerini beş tarayıcı kurulumunda çalıştırır (ilk kurulum: `cd apps/web && npm run e2e:install`). |
| `make benchmark` | 1.000 deterministik tohumda bulmaca üretimi, gecikme ve çeşitlilik raporu. |
| `make story-benchmark` | Hikâye yolculuklarının çözülebilirlik ve çeşitlilik raporu. |
| `make dataset-build` | Kaynak anlık görüntülerinden 5 modlu veri paketini yeniden üretir. |
| `npm run smoke:prod` (`apps/web`) | Canlı sitede varlıkları, meta verileri, gerçek bir Günün Görevi hamlesini ve bir hikâyeyi doğrular (`PROD_URL` ile değiştirilebilir). |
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

**HATTI BUL: İzmir** ("find the line") is a free, open-source puzzle game played on İzmir's real transit network: metro, İZBAN commuter rail, tram, ferry and bus. **[Play it in your browser](https://atacanymc.com.tr/hatti-bul-izmir/)**; the interface is in Turkish.

Each task gives you a start and a destination. Some limit your transfers, others close a stop on your way. You choose the route one junction at a time. There is no single right answer: a faster route and one with fewer transfers can both earn mastery.

- **Five ways to play:** a daily puzzle shared by everyone, a 30-level campaign, unlimited free play, tasks with a fictional closed stop, and, in beta, trips planned for a fictional traveller.
- **Real data:** 307 stops and 14 routes from İzmir's open data, joined only by 16 reviewed transfers. Travel times are estimates, not live information.
- **Private by design:** no account, ads or analytics. Progress stays in your browser.
- **Accessible:** full keyboard play, screen reader announcements, reduced motion, and automated WCAG 2.1 AA checks.

**For developers.** The rules live in a dependency-free TypeScript core (`src/`), separate from the React and MapLibre app (`apps/web/`). The same seed always gives the same puzzle, and published puzzles are pinned by fingerprint tests. You need Node.js 22.12 or newer:

```bash
npm ci && npm --prefix apps/web ci
make check
make web-dev
```

Start with the [architecture](docs/TECHNICAL_ARCHITECTURE.md), the [scoring rules](docs/CHALLENGES_AND_SCORING.md) and the [contributing guide](CONTRIBUTING.md) (in Turkish).

## Resmî kurumlarla ilişki ve lisans

Bu proje bağımsız bir açık kaynak uygulamasıdır. İzmir Büyükşehir Belediyesi, ESHOT, İzmir Metro A.Ş., Tram İzmir, İZBAN veya İZDENİZ'in resmî uygulaması değildir ve bu kurumlar tarafından desteklendiği veya onaylandığı iddia edilmez. Ulaşım verileri İzmir Açık Veri Portalı lisans koşullarına tabidir; süreler tahmini oyun maliyetidir, gerçek zamanlı sefer bilgisi değildir. Haritadaki kıyı çizgisi © OpenStreetMap katkıcıları verisidir ve [ODbL](https://opendatacommons.org/licenses/odbl/) lisanslıdır. Kod [MIT](LICENSE) lisanslıdır; veri ve üçüncü taraf varlıkların ayrıntısı [Lisans ve Atıf Denetimi](docs/LICENSE_AUDIT.md) belgesindedir.
