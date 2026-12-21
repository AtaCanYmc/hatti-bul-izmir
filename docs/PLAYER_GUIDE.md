# Oyuncu Rehberi

HATTI BUL: İzmir'de amaç, başlangıç durağından hedef durağa İzmir'in gerçek toplu taşıma ağı üzerinden geçerli ve verimli bir rota kurmaktır. Oyun tarayıcıda çalışır: [atacanymc.com.tr/hatti-bul-izmir](https://atacanymc.com.tr/hatti-bul-izmir/).

## 1. İlk görev

1. Ana menüden **Günün Görevi**'ni seç.
2. Görev kartında başlangıç, hedef, aktarma sınırı ve referans maliyeti oku; istersen zorluğu değiştir. **Başla**'ya bas.
3. Haritada sarı halkalı duraklar ve paneldeki **Sıradaki durak** listesi, bulunduğun duraktan gidilebilecek yerleri gösterir. Birine dokun veya `1`–`9` tuşuna bas.
4. Hedefe ulaşınca **Rotayı bitir**. Puan kırılımı, ustalık damgası ve referans rotayla karşılaştırma açılır.

## 2. Harita dili

| İşaret | Anlamı |
| :--- | :--- |
| Sarı kalın çizgi | Senin rotan |
| Sarı dolgulu durak, numara rozeti | Şimdi gidebileceğin duraklar |
| Sarı çerçeveli etiket | Hedef durak |
| Çift halkalı durak | Doğrulanmış aktarma noktası |
| Kesikli ince çizgi (sonuç ekranı) | Referans rota |
| Kesikli açık mavi | Vapur hattı |

Sağ üstteki filtrelerle türleri gizleyip açabilirsin; rotandaki ve sıradaki seçeneklerdeki hatlar hiçbir zaman gizlenmez. Otobüs ağı varsayılan olarak kapalıdır.

## 3. Kurallar

- Her adım bir hat kenarı veya yürüyüş aktarmasıdır. Hat değiştirmek **aktarma** sayılır; panel bunu "aktarma" etiketiyle önceden gösterir.
- Görevin aktarma sınırını aşan rota geçersizdir.
- Kesinti görevlerinde kapalı durak ve hatlar oyun içi kurgudur; gerçek bir kesinti bildirmez.
- Süreler tahmini oyun maliyetidir, canlı sefer saati değildir.

## 4. Puan ve ustalık

| Kalem | Puan |
| :--- | :--- |
| Geçerli tamamlama | +100 |
| Rota verimliliği (referansa yakınlık) | en fazla +30 |
| Aktarma verimliliği | en fazla +20 |
| Aynı durağa geri dönme (döngü) | −15 |

Ustalık üç kademedir: **Tamamlandı (1/3)**, **Verimli (2/3)**, **Ustalık (3/3)**. Ustalık için tek doğru cevap yoktur: süre ve aktarma sayısında başka bir çözüm tarafından geçilmeyen (Pareto) her rota 3/3 alabilir. Daha yavaş ama aktarmasız bir rota da ustalık sayılabilir.

## 5. İpucu, geri alma, sıfırlama

- **İpucu** üç kademelidir; her basış biraz daha fazla yön verir. İpucu kullanırsan o görevde ustalık en fazla 2/3 olur.
- **Geri al** son adımı siler (`Ctrl`/`Cmd` + `Z`).
- **Sıfırla** iki ve daha fazla adımda onay ister.
- `Esc` oyunu duraklatır.

## 6. Modlar

- **Seferberlik:** 5 bölüm × 6 aşama. Her aşama bir öncekini tamamlayınca açılır.
- **Günün Görevi:** Europe/Istanbul saatiyle gece yarısı yenilenir; o gün herkes aynı görevi oynar. Sonucu stop adı içermeyen bir metinle paylaşabilirsin.
- **Serbest Yolculuk:** Zorluk seç, **Yeni Görev** ile sınırsız oyna.
- **Kesinti Görevleri:** Simüle kapanmaların etrafından yedek koridor bul.

## 7. İlerleme

İlerleme, başarımlar ve günlük seri yalnızca bu tarayıcının yerel depolamasında saklanır. Tarayıcı verilerini silmek veya gizli pencere kullanmak ilerlemeyi sıfırlar. Hesap veya sunucu yoktur.

## 8. Mobil

Telefonda harita üstte sabit kalır, panel altında kayar. Duraklara haritadan veya paneldeki satırlardan dokunabilirsin; iki parmakla yakınlaştırma çalışır.
