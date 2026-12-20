# HATTI BUL: İzmir

> Gerçek İzmir toplu taşıma ağını oynanabilir rota bulmacalarına dönüştüren, şehir keşfi ve hafif simülasyon unsurları taşıyan bağımsız oyun.

**Proje durumu:** Fikir / ürün tanımı  
**İlk şehir:** İzmir, Türkiye  
**İlk hedef platform:** Masaüstü öncelikli web oyunu  
**Olası sonraki platformlar:** Steam ve mobil  
**Önceki çalışma adı:** İzmir Transit Puzzle

## Oyunun tek cümlelik tanımı

Oyuncu, İzmir'in gerçek toplu taşıma ağındaki başlangıç ve hedef noktaları arasında; aktarma, süre, ulaşım türü ve görev kısıtlarını yöneterek geçerli ve mümkün olduğunca iyi rotalar oluşturur.

## Belgeler

- [Project brief](PROJECT_BRIEF.md) — ürün vizyonu, hedefler, kapsam ve temel varsayımlar.
- [Agent instructions](AGENTS.md) — AI kodlama ajanları için bağlayıcı çalışma kuralları.
- [Claude Code instructions](CLAUDE.md) — Claude Code için `AGENTS.md` yönlendirmesi.
- [Contributing](CONTRIBUTING.md) — geliştirme ve katkı standartları.
- [Game design](docs/GAME_DESIGN.md) — oyun döngüsü, modlar ve mekanikler.
- [MVP scope](docs/MVP_SCOPE.md) — ilk sürümün kesin sınırları.
- [Technical architecture](docs/TECHNICAL_ARCHITECTURE.md) — yazılım katmanları ve paket yapısı.
- [Transport data](docs/TRANSPORT_DATA.md) — Open Data CS entegrasyonu, veri kaynakları ve kalite kuralları.
- [Domain model](docs/DOMAIN_MODEL.md) — ortak veri modeli.
- [Routing engine](docs/ROUTING_ENGINE.md) — ulaşım grafı ve rota hesaplama.
- [Challenges and scoring](docs/CHALLENGES_AND_SCORING.md) — görev üretimi, zorluk ve puanlama.
- [UX and visual design](docs/UX_UI_DESIGN.md) — ekranlar, etkileşim ve görsel yön.
- [Brand identity](docs/BRAND_IDENTITY.md) — marka yönü, logo, ses tonu ve Steam kapsülü.
- [Visual design system](docs/VISUAL_DESIGN_SYSTEM.md) — renk, tipografi, harita çizimi ve token'lar.
- [UI design guidelines](docs/UI_DESIGN_GUIDELINES.md) — ana ekran referansı, durumlar ve bileşenler.
- [Testing strategy](docs/TESTING_STRATEGY.md) — test piramidi ve kalite kapıları.
- [Privacy, legal and attribution](docs/PRIVACY_LEGAL_AND_ATTRIBUTION.md) — gizlilik, veri lisansı ve kaynak gösterimi.
- [Roadmap](docs/ROADMAP.md) — aşamalı geliştirme planı.
- [Architecture decisions](docs/DECISIONS.md) — başlangıç kararları ve değişiklik yöntemi.
- [Open questions](docs/OPEN_QUESTIONS.md) — cevaplanması gereken ürün ve teknik sorular.
- [AI development workflow](docs/AI_DEVELOPMENT_WORKFLOW.md) — AI ile kontrollü geliştirme yöntemi.
- [Changelog](CHANGELOG.md) — sürüm ve değişiklik kaydı.

## İlk ürün kararları

1. İlk sürüm İzmir ile sınırlıdır.
2. Oyun türü bulmaca + hafif simülasyon + şehir keşfi karışımıdır.
3. İlk prototip masaüstü öncelikli web oyunu olarak geliştirilir.
4. Oyun mantığı harita kütüphanesinden ve veri sağlayıcılarından bağımsız tutulur.
5. Open Data CS veri erişim adaptörü olarak kullanılır; oyun için tek ve normalize edilmiş bir iç model oluşturulur.
6. İlk sürümde gerçek zamanlı sefer takibi ve canlı yolcu navigasyonu hedeflenmez.
7. Kaynağı ve kalitesi doğrulanmamış bağlantılar oyuncuya gerçek ulaşım bağlantısı gibi sunulmaz.
8. Oyunun ilk hedefi eğlenceli ve tekrar oynanabilir tek oyunculu görev döngüsünü kanıtlamaktır.

## Başlangıç

Bu depo henüz uygulama kodunu değil, uygulamanın nasıl inşa edileceğini tanımlayan ürün ve mühendislik belgelerini içerir. Kodlamaya başlamadan önce `PROJECT_BRIEF.md`, `AGENTS.md`, `docs/MVP_SCOPE.md`, `docs/TECHNICAL_ARCHITECTURE.md` ve `docs/TRANSPORT_DATA.md` okunmalıdır.

## Projenin resmî kurumlarla ilişkisi

Bu proje bağımsız bir açık kaynak / hobi projesi olarak tasarlanmaktadır. İzmir Büyükşehir Belediyesi, ESHOT, İzmir Metro, İZBAN veya İZDENİZ'in resmî uygulaması değildir ve bu kurumlar tarafından desteklendiği veya onaylandığı iddia edilmemelidir.

## Dil

Ürün metinleri ilk aşamada Türkçe hazırlanır. Kod, tipler, dosya adları ve API isimleri İngilizce kullanılır. İleride çoklu dil desteği eklenebilir.
