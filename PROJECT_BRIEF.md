# Project Brief — HATTI BUL: İzmir

> Bu belge projenin ana ürün tanımıdır. Çelişki halinde ürün vizyonu ve kapsam için bu belge; teknik uygulama için ilgili `docs/` belgesi esas alınır.

- **Durum:** Concept / pre-development
- **Tarih:** 20 Aralık 2026
- **Ad:** HATTI BUL: İzmir (önceki çalışma adı: İzmir Transit Puzzle)
- **Repo slug önerisi:** `izmir-transit-puzzle`
- **İlk pazar / şehir:** İzmir
- **İlk platform:** Masaüstü öncelikli web
- **Tür:** Route-planning puzzle / light simulation / city exploration

## 1. Özet

HATTI BUL: İzmir, İzmir'in gerçek toplu taşıma ağını bir oyun dünyasına dönüştürür. Oyuncuya bir başlangıç ve hedef noktası verilir. Oyuncu harita üzerinde durakları ve ulaşım bağlantılarını kullanarak bir rota oluşturur. Oyun, rotanın ağ üzerinde gerçekten mümkün olup olmadığını denetler; görev kurallarına göre süreyi, aktarma sayısını, kullanılan ulaşım türlerini ve rotanın verimliliğini değerlendirir.

Oyun bir toplu taşıma navigasyon uygulaması değildir. Gerçek veriyi kullanır ancak oyuncuya günlük hayatta yol tarifi vermek yerine çözülmesi gereken görevler sunar. İlk sürümde amaç, gerçek ve doğrulanmış İzmir ulaşım ağı üzerinde eğlenceli, anlaşılır ve tekrar oynanabilir bir bulmaca döngüsü oluşturmaktır.

## 2. Vizyon

Gerçek şehirlerin ulaşım ağlarını herkesin oynayabileceği, öğrenebileceği ve keşfedebileceği stratejik bulmacalara dönüştürmek.

İlk şehir İzmir'dir. Mimari, ileride başka şehirlerin eklenmesini mümkün kılacak şekilde tasarlanır; fakat İzmir sürümü tamamlanmadan çok şehirli ürün geliştirmeye başlanmaz.

## 3. Ürün vaadi

**“İzmir'i hatlarıyla keşfet. En iyi rotayı bul. Şehrin ulaşım ağını oyuna dönüştür.”**

Oyuncu:

- Gerçek konumları ve ulaşım hatlarını içeren bir haritada oynar.
- Rastgele veya önceden hazırlanmış başlangıç/hedef görevleri alır.
- Bir ya da birden fazla ulaşım türünü birleştirerek rota oluşturur.
- Aktarma, süre, hat kullanımı ve görev kısıtlarını yönetir.
- Sonucunu alternatif rotalarla ve skoruyla karşılaştırır.
- Yeni bölgeleri, hatları ve ulaşım türlerini görevler aracılığıyla keşfeder.

## 4. Tasarım ilkeleri

### 4.1 Gerçek şehir, oyunlaştırılmış deneyim

Coğrafya, duraklar, hatlar ve doğrulanmış aktarmalar gerçek veriye dayanır. Oyun kuralları ve görevler ise tasarım tarafından belirlenir. Gerçek veri ile kurgu oyun kuralı birbirinden açıkça ayrılır.

### 4.2 Doğruluk, gösterişten önce gelir

Veri kaynağı, son kontrol tarihi ve güven seviyesi bilinmeyen bir bağlantı kesinmiş gibi sunulmaz. Yaklaşık süreler kesin sefer süresi olarak etiketlenmez.

### 4.3 Önce eğlenceli temel döngü

İlk sürümde çevrimiçi çok oyunculu mod, kapsamlı ekonomi, gerçek zamanlı operasyon simülasyonu veya kullanıcı hesabı gerekmez. Önce görev alma, rota kurma, doğrulama ve sonuç görme akışı iyi çalışmalıdır.

### 4.4 Deterministik görevler

Aynı veri paketi sürümü ve aynı görev tohumu (seed), aynı görevi ve aynı temel çözüm değerlendirmesini üretmelidir. Günlük görevler bu sayede adil biçimde karşılaştırılabilir.

### 4.5 Modüler şehir verisi

Oyun motoru İzmir'e özgü API yanıtlarını doğrudan tüketmez. Şehir verisi ortak bir modele dönüştürülür. Ancak ilk sürümde yalnızca İzmir veri paketi sağlanır.

## 5. Hedef oyuncular

- Harita, toplu taşıma, şehir ve coğrafya meraklıları.
- Mini Metro benzeri bulmaca oyunlarını seven oyuncular.
- Kısa süreli günlük görevler ve skor rekabetinden hoşlanan oyuncular.
- İzmir'i ve İzmir'in ulaşım ağını daha iyi tanımak isteyen yerel oyuncular.
- Gerçek veriyle çalışan küçük, özgün bağımsız oyunları seven oyuncular.

İlk sürümün hedef kitlesi “herkes” değildir. Öncelikli kitle, harita ve rota bulmacalarına ilgi duyan masaüstü oyuncularıdır.

## 6. Oyun türü ve deneyim dengesi

Oyun üç unsurun dengeli birleşimidir:

| Unsur | Oyundaki rolü | İlk sürümdeki ağırlığı |
|---|---|---:|
| Bulmaca | Başlangıç-hedef, rota seçimi, görev kısıtları | Yüksek |
| Hafif simülasyon | Yaklaşık süre, aktarma, hat ve mod maliyeti | Orta |
| Şehir keşfi | İzmir bölgeleri, durak isimleri, ulaşım türleri | Orta |

İlk sürüm gerçek ulaşım işletmesini yönetme oyunu değildir. Oyuncu sefer planlamaz, araç filosu yönetmez ve gerçek zamanlı yolcu akışını kontrol etmez.

## 7. Ulaşım kapsamı

### İlk sürümde hedeflenen modlar

- ESHOT otobüsleri
- İzmir Metro
- Tramvay
- İZBAN
- İZDENİZ vapurları

Bu liste ürün hedefidir, tüm kaynakların aynı veri kalitesinde ve aynı ayrıntıda mevcut olduğu anlamına gelmez. Bir ulaşım modu ancak durak/istasyon kimliği, hat veya sefer sırası, yön ve temel bağlantı bilgileri doğrulanınca aktif edilir.

### Sonraki olası genişletmeler

- BİSİM / bisiklet paylaşımı: ayrı bir mikromobilite modu veya erişim ayağı.
- Yürüme bağlantıları: istasyonlar arası fiziksel transferleri modellemek için sınırlı ve doğrulanmış yaya bağlantıları.
- Otopark, taksi veya özel araç: ilk oyunun temel kapsamı değildir.

## 8. Ana oyun döngüsü

1. Oyuncu oyun modunu seçer.
2. Sistem başlangıç noktası, hedef noktası ve görev kurallarını sunar.
3. Oyuncu haritayı inceler; hatları ve durakları açıp kapatabilir.
4. Oyuncu durakları veya hat segmentlerini seçerek bir rota kurar.
5. Oyun motoru rotayı geçerli bağlantılara göre doğrular.
6. Görev koşulları ve maliyetler hesaplanır.
7. Sonuç ekranı puanı, kullanılan ulaşım türlerini, aktarmaları ve alternatif rotaları gösterir.
8. Oyuncu yeni görev veya tekrar deneme seçer.

## 9. Oyun modları

### 9.1 Günlük meydan okuma

Her oyuncuya aynı gün için aynı görev verilir. Görev `challengeSeed` ve `datasetVersion` ile sabitlenir. Günlük görevde skorlar ancak aynı görev kuralları ve veri paketi üzerinden karşılaştırılır.

### 9.2 Serbest yolculuk

Sistem erişilebilir bir başlangıç ve hedef seçer. Oyuncu sınırlama olmadan bir rota kurar. Bu mod öğrenme ve deneme alanıdır; skor rekabeti ikincil önemdedir.

### 9.3 Senaryo görevleri

Önceden tasarlanmış görevlerde belirli ulaşım türünü kullanma, aktarma sınırı, maksimum maliyet veya belirli bir bölgeyi ziyaret etme gibi koşullar bulunur.

### 9.4 Keşif / koleksiyon

Oyuncu yeni hatları ve bölgeleri görevlerle keşfeder. Bu, ilk MVP'de basit bir ilerleme göstergesi olabilir; kapsamlı koleksiyon sistemi sonraya bırakılır.

## 10. Örnek görev

> Bornova Metro çevresinden Üçkuyular'a ulaş. En fazla iki aktarma yap. En az iki farklı ulaşım türü kullan. Hedefe görev için tanımlanan süre bütçesi içinde var.

Bu örnekte yazan başlangıç, hedef ve süre değerleri tasarım örneğidir; gerçek bir rota veya güncel sefer süresi iddiası değildir. Görev üretim sistemi yalnızca veri paketi içinde geçerli ve erişilebilir olduğu doğrulanan düğümleri seçmelidir.

## 11. Skor felsefesi

Tek ölçüt “en kısa rota” değildir. Görev koşullarına uygunluk önce gelir. Sonra süre/maliyet, aktarma sayısı, rota verimliliği ve özel görev bonusları değerlendirilir.

Skor sistemi:

- Açıklanabilir olmalı.
- Oyuncuya neden puan kazandığını veya kaybettiğini göstermeli.
- Görev koşullarını ihlal eden rotayı yüksek skorla ödüllendirmemeli.
- Alternatif ulaşım türlerini kullanan rotaları görev bağlamında ödüllendirebilmeli.
- İlk sürümde basit katsayılara sahip olmalı; denge oyun testleriyle yapılmalı.

## 12. Platform stratejisi

### İlk aşama: Web

- Masaüstü öncelikli, tarayıcıda oynanabilir.
- Kurulum gerektirmeden paylaşılabilir demo.
- Klavye ve fare etkileşimleri.
- Tek oyunculu; hesap zorunluluğu yok.

### İkinci aşama: PC / Steam değerlendirmesi

Web prototipinin tekrar oynanabilirliği ve oyuncu ilgisi kanıtlandıktan sonra masaüstü paketleme veya uygun bir oyun motoruna geçiş değerlendirilir. Steam, ilk sürümde zorunlu değildir.

### Üçüncü aşama: Mobil

Oyun döngüsü ve dokunmatik rota oluşturma doğrulandıktan sonra mobil uyumlu arayüz veya ayrı mobil istemci değerlendirilir. Mobil gereksinimleri ilk sürüm mimarisini gereksiz yere karmaşıklaştırmamalıdır.

## 13. Ürün başarısı nasıl ölçülür?

İlk testlerde takip edilecek nitel ve nicel sinyaller:

- İlk görevin yardımsız tamamlanabilme oranı.
- Oyuncunun görev sonrası ikinci bir görev başlatma oranı.
- Rota oluşturma sırasında hata/geri alma sayısı.
- Görevlerin çözülebilirlik ve zorluk dağılımı.
- Oyuncuların hangi ulaşım türlerini ve bölgeleri daha çok kullandığı.
- Oyuncunun skor açıklamasını anlayıp anlamadığı.
- Test oyuncularının “bir görev daha oynarım” geri bildirimi.

İlk prototipte kullanıcı takibi veya analitik için kişisel veri toplamaya gerek yoktur. Mümkün olduğunca anonim, yerel veya toplulaştırılmış ölçümler tercih edilir.

## 14. Teknik yön

Önerilen ilk teknoloji yönü:

- TypeScript ve React tabanlı web istemcisi.
- MapLibre GL JS ile coğrafi harita sunumu.
- Bağımsız TypeScript transport graph, routing ve game engine paketleri.
- Open Data CS üzerinden veri toplama adaptörleri.
- Sürümlenmiş ve doğrulanmış statik İzmir veri paketi.
- İlk MVP'de backend ve kullanıcı hesabı zorunlu değil.

Bu seçim kesin teknoloji kilidi değildir. İlk teknik spike sırasında harita performansı, veri lisansı, SDK sürümü ve dağıtım gereksinimleri test edilmelidir.

## 15. Veri stratejisi

Open Data CS, kamuya açık İzmir veri servislerine erişmek için kullanılan adaptör/SDK katmanıdır. Oyun doğrudan her API yanıtına bağımlı olmaz.

Veri akışı:

`Official/open data sources -> Open Data CS adapter -> validation -> normalization -> graph build -> versioned game dataset -> game runtime`

Her veri kaydı mümkün olduğunda kaynak adı, kaynak URL'si, alındığı zaman, lisans, dönüşüm sürümü ve doğrulama durumunu taşır.

Canlı otobüs konumu gibi gerçek zamanlı veriler ilk MVP için gerekli değildir. Günlük görevlerin adil olması için sabitlenmiş veri paketleri kullanılır.

## 16. Riskler

- Toplu taşıma kaynaklarının farklı format ve kimlikler kullanması.
- Bazı modlarda hat sırası, yön, sefer veya transfer verisinin eksik olması.
- Yakın istasyonların fiziksel olarak aktarma yapılabilir olmayabilmesi.
- Kaynak verinin değişmesi ve eski görevlerle uyuşmaması.
- Gerçek seyahat sürelerinin eksik veya değişken olması.
- Lisans ve atıf koşullarının veri seti bazında farklılaşması.
- Harita üzerinde çok fazla hat ve durağın okunabilirliği bozması.
- “Navigasyon uygulaması” beklentisi ile “puzzle oyunu” beklentisinin karışması.

Risk azaltma yöntemi: küçük doğrulanmış veri kapsamı, sürümlü veri snapshot'ları, açık kaynak atfı, deterministik görevler ve erken oyuncu testleri.

## 17. İlk sürümde yapılmayacaklar

- Gerçek zamanlı yolculuk planlama veya güvenilir navigasyon iddiası.
- Canlı araç konumlarına bağlı görev sonucu.
- Bilet satın alma, ücret/abonman hesabı veya ödeme.
- Gerçek yolcu sayısı/kalabalık simülasyonu.
- Online multiplayer veya global leaderboard.
- Kullanıcı hesabı ve sosyal profil.
- İzmir dışındaki şehirlerin oynanabilir içerik olarak eklenmesi.
- Geniş ekonomi, araç filosu veya ulaşım şirketi yönetimi.

## 18. Açık ürün prensibi

İlk sürümün başarısı kaç tane veri kaynağının bağlandığıyla değil, oyuncunun doğru ve anlaşılır bir ulaşım bulmacasını keyifle çözebilmesiyle ölçülür.

## 19. Referanslar

- [İzmir Open Data JS proje sayfası](https://atacanymc.com.tr/izmir-open-data-js/)
- [İzmir Open Data JS GitHub deposu](https://github.com/AtaCanYmc/izmir-open-data-js)
- [İzmir Open Data JS uç nokta kataloğu](https://atacanymc.com.tr/izmir-open-data-js/ENDPOINTS.html)
- [İzmir Büyükşehir Belediyesi Açık Veri Portalı](https://acikveri.bizizmir.com/)
- [ESHOT](https://www.eshot.gov.tr/)
- [İzmir Metro](https://www.izmirmetro.com.tr/)
- [İZBAN](https://www.izban.com.tr/)
- [İZDENİZ](https://www.izdeniz.com.tr/)

Bu kaynak bağlantıları başlangıç referanslarıdır. Her veri setinin aktif URL'si, alanları, yenilenme sıklığı ve lisansı geliştirme öncesinde tekrar kontrol edilmelidir.
