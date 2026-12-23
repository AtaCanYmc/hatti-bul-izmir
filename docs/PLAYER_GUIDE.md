# Oyuncu Rehberi

HATTI BUL: İzmir'de amaç, başlangıç durağından hedef durağa İzmir'in gerçek toplu taşıma ağı üzerinden geçerli ve verimli bir rota kurmaktır. Oyun tarayıcıda çalışır: [atacanymc.com.tr/hatti-bul-izmir](https://atacanymc.com.tr/hatti-bul-izmir/).

## 1. İlk görev

İlk açılışta ana menüdeki **İlk kez mi oynuyorsun?** düğmesi kısa bir tanıtım turu başlatır: Fahrettin Altay'dan Karataş'a bir metro, bir tramvay. Tur ilerleme kaydetmez; bitirince menüde **Tanıtım turu** bağlantısı olarak kalır.

1. Ana menüden **Günün Görevi**'ni seç.
2. Görev kartında başlangıç, hedef, aktarma sınırı, varsa kapalı duraklar ve hedef süreyi oku. **Başla**'ya bas.
3. Haritada numaralı mavi duraklar ve paneldeki **Sıradaki durak** listesi gidebileceğin kavşakları gösterir. Birine dokun veya `1`–`9` tuşuna bas.
4. Hedefe ulaşınca **Rotayı bitir**. Puan kırılımı, ustalık damgası ve en iyi rotayla karşılaştırma açılır.

## 2. Harita dili

| İşaret | Anlamı |
| :--- | :--- |
| Sarı kalın çizgi | Senin rotan |
| Sarı durak | Başladığın ve şu an bulunduğun durak |
| Mavi durak, numaralı mavi etiket | Şimdi seçebileceğin kavşaklar |
| Kiremit rengi durak ve etiket | Hedef durak |
| Ortak levhayla birleşen duraklar | Doğrulanmış aktarma noktası |
| Kesikli koyu çizgi (sonuç ekranı) | En iyi bilinen rota |
| Kesikli petrol mavisi | Vapur hattı |

Sağ üstteki filtrelerle türleri gizleyip açabilirsin; rotandaki ve sıradaki seçeneklerdeki hatlar hiçbir zaman gizlenmez. Otobüs ağı varsayılan olarak kapalıdır; başlangıç veya hedef otobüs durağıysa görev açılırken kendiliğinden görünür.

## 3. Kurallar

- Her hamle bir karardır. Hat üzerinde başka seçeneğin olmayan duraklar tek hamlede geçilir; satırdaki "· 6 durak" bu yolculuğun uzunluğudur. Rotan yine durak durak kaydedilir ve puanlanır.
- Hat değiştirmek **aktarma** sayılır; panel bunu "aktarma" etiketiyle önceden gösterir. **A** satırları aynı istasyonda yürüyerek başka bir türe geçer; etiketin yanında gideceğin tür (Metro, Tramvay, Vapur…) yazar.
- Rotanda zaten olan duraklar listede görünmez. Çıkmaza girersen **Geri al** ile bir önceki kavşağa dön.
- Görevin aktarma sınırını aşan rota geçersizdir.
- Kesinti görevlerinde kapalı duraklar görev kartında ve listede üstü çizili gösterilir; seçilemezler. Kapanmalar oyun içi kurgudur, gerçek bir kesinti bildirmez.
- Süreler tahmini oyun maliyetidir, canlı sefer saati değildir.

## 4. Puan ve ustalık

| Kalem | Puan |
| :--- | :--- |
| Geçerli tamamlama | +100 |
| Süre (en iyi rotaya yakınlık) | en fazla +30 |
| Aktarma | en fazla +20 |
| Planlama: hiç geri almadan +20, bir kez geri alırsan +10 | en fazla +20 |
| Aynı durağa geri dönme (döngü) | −15 |

Geri alma ve rota sıfırlama yalnız planlama puanını etkiler; ustalık yalnız rotana bakar.

Ustalık üç kademedir: **Tamamlandı (1/3)**, **Verimli (2/3)**, **Ustalık (3/3)**. Ustalık için tek doğru cevap yoktur: süre ve aktarma sayısında başka bir çözüm tarafından geçilmeyen (Pareto) her rota 3/3 alabilir. Daha yavaş ama aktarmasız bir rota da ustalık sayılabilir.

## 5. İpucu, geri alma, sıfırlama

- **İpucu** üç kademelidir: önce aktarma ve tür sayısı, sonra bir aktarma noktası, en son listeden seçebileceğin kavşak. İpucu kullanırsan o görevde ustalık en fazla 2/3 olur.
- **Geri al** son hamleyi siler (`Ctrl`/`Cmd` + `Z`). Her geri alma ve başlamış bir rotayı sıfırlamak planlama puanından düşer.
- **Sıfırla** iki ve daha fazla hamlede onay ister.
- `Esc` oyunu duraklatır.

## 6. Modlar

- **Seferberlik:** 5 bölüm × 6 aşama. Her aşama bir öncekini tamamlayınca açılır.
- **Günün Görevi:** Europe/Istanbul saatiyle gece yarısı yenilenir (sayfayı yenilemeye gerek yok); o gün herkes aynı görevi oynar ve zorluk seçilmez. Sonucu durak adı içermeyen bir kartla paylaşabilirsin: puan, ustalık elmasları ve kullandığın türlerin renk kareleri.
- **Serbest Yolculuk:** Zorluk seç, **Yeni Görev** ile sınırsız ve tekrarsız oyna.
- **Kesinti Görevleri:** Simüle kapanmaların etrafından yedek koridor bul.

## 7. İlerleme

İlerleme, başarımlar ve günlük seri yalnızca bu tarayıcının yerel depolamasında saklanır. Tarayıcı verilerini silmek veya gizli pencere kullanmak ilerlemeyi sıfırlar. Hesap veya sunucu yoktur.

## 8. Mobil

Telefonda harita üstte sabit kalır, panel altında kayar. Duraklara haritadan veya paneldeki satırlardan dokunabilirsin; iki parmakla yakınlaştırma çalışır.
