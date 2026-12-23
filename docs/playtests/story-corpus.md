# STORY-07 test corpus

Written by `make story-corpus`; do not edit. The links work on a build with these versions, once it is deployed:
`characterGeneratorVersion 1.0.0`, `personaCatalogVersion 1.0.0`, `appearanceCatalogVersion 1.0.0`, `storyGeneratorVersion 1.0.0`, `storyCatalogVersion 1.1.0`, `journeyGeneratorVersion 1.1.0`, `datasetVersion 2026.12.22-izmir-m14`, `challengeGeneratorVersion 3.0.0`, `rulesetVersion 1.0.0`, `scoringVersion 2.0.0`.

## What players get, and the balanced corpus

Share of 1500 natural seeds against 40 chosen ones. A trip can use several modes.

| Facet | Value | Natural | Corpus |
|---|---|---|---|
| family | closed-stop | 28.7% | 8 |
| family | faster | 6.7% | 8 |
| family | fewer-transfers | 6.1% | 7 |
| family | transfer-limit | 27.9% | 9 |
| family | visit-stop | 30.6% | 8 |
| archetype | appointment | 13.7% | 4 |
| archetype | celebration | 9.6% | 4 |
| archetype | class-day | 2.3% | 4 |
| archetype | errand | 13.5% | 4 |
| archetype | family-visit | 10.2% | 4 |
| archetype | friend-meetup | 10.5% | 4 |
| archetype | heading-home | 13.9% | 4 |
| archetype | hobby | 1.6% | 4 |
| archetype | outing | 13.3% | 4 |
| archetype | workday | 11.2% | 4 |
| timeBand | afternoon | 32.5% | 10 |
| timeBand | evening | 22.2% | 10 |
| timeBand | midday | 24.2% | 10 |
| timeBand | morning | 21.1% | 10 |
| ageBand | 18-24 | 13.1% | 8 |
| ageBand | 25-34 | 31.3% | 8 |
| ageBand | 35-49 | 27.3% | 8 |
| ageBand | 50-64 | 20.5% | 8 |
| ageBand | 65+ | 7.9% | 8 |
| difficulty | easy | 3.4% | 11 |
| difficulty | hard | 75.3% | 16 |
| difficulty | medium | 21.2% | 13 |
| mode | bus | 39.5% | 14 |
| mode | ferry | 28.5% | 12 |
| mode | metro | 65.5% | 14 |
| mode | rail | 39.7% | 15 |
| mode | tram | 86.3% | 16 |

## Repetition in a session

150 sessions of 6 stories, drawn as the game draws them. Share of later stories that repeat:

| | The story before | Any earlier story |
|---|---|---|
| name | 0% | 0% |
| situation | 5.1% | 16% |
| reason | 0% | 0% |
| family | 20.8% | 48.1% |
| destination | 0.9% | 3.3% |

## Session journeys

For the A/B session in [STORY_PLAYTEST_PROTOCOL.md](STORY_PLAYTEST_PROTOCOL.md). Both links open the same trip and rule.

| Id | Rule | Trip | Links |
|---|---|---|---|
| J1 | En fazla bir aktarma | Basmane → Atatürk Spor Salonu; 16 min, 1 transfers, medium, 5 choices | [story](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-2) · [plain](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-2&sade) |
| J2 | Kapalı (oyun kurgusu): Fahrettin Altay metro istasyonu | Üçkuyular İskele → Konak; 25 min, 0 transfers, medium, 3 choices | [story](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-399) · [plain](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-399&sade) |
| J3 | Uğra: A.A.S.S.M. (Kara) tramvay durağı | Fahrettin Altay Meydan 5 → Konak İskele; 28 min, 0 transfers, medium, 4 choices | [story](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-130) · [plain](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-130&sade) |
| J4 | Tercih: az aktarma (zorunlu değil) | Fahrettin Altay Meydan 5 → Hocazade Camii; 26 min, 1 transfers, medium, 4 choices | [story](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-10) · [plain](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-10&sade) |

## Corpus

**1.** Aydın bu akşamüstü taşınan bir akrabasına yardım edecek; Güzel Sanatlar Fakültesi otobüs durağına gidiyor. Ancak Fahrettin Altay tramvay durağı bugün kapalı; başka bir yol bulması gerek.

- Kapalı (oyun kurgusu): Fahrettin Altay tramvay durağı
- Fahrettin Altay Meydan 9 → Güzel Sanatlar Fakültesi; 34 min, 0 transfers, medium, 2 choices; bus; Akşamüstü; 65+; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-0)

**2.** Yaz bu öğlen işe gitmek için Bayraklı'ya doğru yola çıkıyor. Acelesi var; kısa süren bir yol arıyor.

- Tercih: kısa süre (zorunlu değil)
- Develi → Bayraklı; 40 min, 2 transfers, hard, 5 choices; metro, rail; Öğle; 35-49; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-11)

**3.** Şafak bütün gün dışarıdaydı; bu akşam Alsancak'a, oradan da evine geçecek. Elinde büyük bir koli var; en fazla bir aktarma yapabilir.

- En fazla bir aktarma
- Üçkuyular İskele → Alsancak; 43 min, 0 transfers, easy, 4 choices; tram; Akşam; 25-34; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-208)

**4.** Ekin bu sabah bir randevu için Konak İskele tramvay durağına gidiyor. Önce Göztepe'ye uğrayıp ödünç verdiği kitabı geri alacak.

- Uğra: Göztepe (Kara) tramvay durağı
- Çevreyolu → Konak İskele; 69 min, 3 transfers, hard, 6 choices; ferry, tram; Sabah; 50-64; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-1001)

**5.** Tuna bu akşamüstü ailesiyle bir doğum günü kutlayacak; Redresör otobüs durağına gidiyor. Bir kez yerine oturunca kalkmak istemiyor; az aktarmalı bir yol arıyor.

- Tercih: az aktarma (zorunlu değil)
- Konak Anadolu Lisesi → Redresör; 40 min, 2 transfers, medium, 3 choices; bus; Akşamüstü; 18-24; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-65)

**6.** Yaz bu akşam uzun süredir görmediği bir arkadaşıyla Alsancak Gar tramvay durağında buluşacak. Hediye olarak saksıda bir çiçek taşıyor; en fazla bir aktarma yapabilir.

- En fazla bir aktarma
- Develi → Alsancak Gar; 39 min, 0 transfers, easy, 3 choices; rail; Akşam; 25-34; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-133)

**7.** Aydın bu sabah deniz havası almak için Karşıyaka'ya gidiyor. Genelde Konak İskele tramvay durağından geçer ama orası bugün kapalı.

- Kapalı (oyun kurgusu): Konak İskele tramvay durağı
- Karantina → Karşıyaka; 45 min, 2 transfers, hard, 4 choices; ferry, metro, tram; Sabah; 18-24; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-19)

**8.** Aydın bu öğlen alışveriş için Halkapınar'a gidiyor; listesi uzun. Acelesi var; kısa süren bir yol arıyor.

- Tercih: kısa süre (zorunlu değil)
- Pancar → Halkapınar; 44 min, 1 transfers, medium, 4 choices; metro, rail; Öğle; 50-64; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-1337)

**9.** Sevgi bu akşamüstü Atatürk Spor Salonu tramvay durağında ders arkadaşlarıyla buluşup sınava çalışacak. Önce Kültürpark Atatürk Lisesi tramvay durağına uğrayıp ödünç verdiği kitabı geri alacak.

- Uğra: Kültürpark Atatürk Lisesi tramvay durağı
- Redresör → Atatürk Spor Salonu; 38 min, 1 transfers, hard, 3 choices; bus, tram; Akşamüstü; 35-49; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-460)

**10.** Yaz bu akşam Vilayet Evi tramvay durağında bir arkadaşıyla buluşup satranç oynayacak. Bugün biraz yorgun; ne kadar az aktarma, o kadar iyi.

- Tercih: az aktarma (zorunlu değil)
- Alsancak → Vilayet Evi; 40 min, 3 transfers, hard, 8 choices; ferry, metro, rail, tram; Akşam; 25-34; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-1424)

**11.** Yağmur bu öğlen uzun süredir görmediği bir arkadaşıyla Fahrettin Altay Meydan 2 otobüs durağında buluşacak. Genelde Fahrettin Altay tramvay durağından geçer ama orası bugün kapalı.

- Kapalı (oyun kurgusu): Fahrettin Altay tramvay durağı
- İş Bankası Evleri → Fahrettin Altay Meydan 2; 25 min, 0 transfers, medium, 2 choices; bus; Öğle; 65+; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-887)

**12.** Bilge hafta sonunu değerlendiriyor; bu sabah gezmek için Alsancak'a gidiyor. Bugün kolay bir yol istiyor; en fazla bir aktarma yapacak.

- En fazla bir aktarma
- Şirinyer → Alsancak; 11 min, 0 transfers, easy, 3 choices; rail; Sabah; 18-24; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-641)

**13.** Can bu akşam ailesiyle yemek yiyecek; Üçkuyular İskele tramvay durağına gidiyor. Yolda Üçkuyular'a uğrayıp geçen gün unuttuğu şemsiyeyi alacak.

- Uğra: Üçkuyular vapur iskelesi
- İzsu → Üçkuyular İskele; 25 min, 0 transfers, easy, 2 choices; bus; Akşam; 35-49; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-198)

**14.** Ekin bu öğlen işe gitmek için Hilal İZBAN istasyonuna doğru yola çıkıyor. Yolda uzun kalmak istemiyor; süresi kısa bir yol arıyor.

- Tercih: kısa süre (zorunlu değil)
- Atasanayi → Hilal; 25 min, 1 transfers, medium, 4 choices; metro, rail; Öğle; 50-64; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-177)

**15.** Nur bütün gün dışarıdaydı; bu akşamüstü Yağhaneler 2 otobüs durağına, oradan da evine geçecek. Bugün biraz yorgun; ne kadar az aktarma, o kadar iyi.

- Tercih: az aktarma (zorunlu değil)
- Karşıyaka → Yağhaneler 2; 33 min, 3 transfers, hard, 5 choices; bus, ferry; Akşamüstü; 35-49; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-362)

**16.** Derya bu sabah alışveriş için Köprü tramvay durağına gidiyor; listesi uzun. Ancak Poligon metro istasyonu bugün kapalı; başka bir yol bulması gerek.

- Kapalı (oyun kurgusu): Poligon metro istasyonu
- Konak → Köprü (Kara); 35 min, 0 transfers, medium, 3 choices; tram; Sabah; 65+; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-299)

**17.** Şafak bu akşamüstü bir randevu için Şelale Parkı otobüs durağına gidiyor. Karışık yolları sevmiyor; en fazla bir aktarma yapacak.

- En fazla bir aktarma
- Konak → Şelale Parkı; 19 min, 0 transfers, easy, 4 choices; bus; Akşamüstü; 25-34; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-154)

**18.** Aydın bu akşam ailesiyle bir doğum günü kutlayacak; Fahrettin Altay tramvay durağına gidiyor. Önce Karşıyaka İskele tramvay durağına uğrayıp yedek anahtarını alacak.

- Uğra: Karşıyaka İskele tramvay durağı
- Çevreyolu → Fahrettin Altay; 54 min, 3 transfers, hard, 8 choices; ferry, metro, tram; Akşam; 65+; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-1156)

**19.** Evren bu öğlen Stadyum metro istasyonunda ders arkadaşlarıyla buluşup sınava çalışacak. Acelesi var; kısa süren bir yol arıyor.

- Tercih: kısa süre (zorunlu değil)
- Atatürk Spor Salonu → Stadyum; 8 min, 2 transfers, hard, 4 choices; metro, rail, tram; Öğle; 18-24; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-625)

**20.** Umut hafta sonunu değerlendiriyor; bu öğlen gezmek için Koruluk otobüs durağına gidiyor. Bir kez yerine oturunca kalkmak istemiyor; az aktarmalı bir yol arıyor.

- Tercih: az aktarma (zorunlu değil)
- Betonyol → Koruluk; 36 min, 1 transfers, easy, 2 choices; bus; Öğle; 50-64; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-617)

**21.** Ekin bu akşam Hocazade Camii tramvay durağında bir arkadaşıyla buluşup satranç oynayacak. Bugün kolay bir yol istiyor; en fazla iki aktarma yapacak.

- En fazla iki aktarma
- Gaziemir → Hocazade Camii; 25 min, 1 transfers, medium, 4 choices; rail, tram; Akşam; 35-49; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-688)

**22.** Yağmur bu sabah işe gitmek için Yağhaneler 2 otobüs durağına doğru yola çıkıyor. Acelesi var; kısa süren bir yol arıyor.

- Tercih: kısa süre (zorunlu değil)
- Karşıyaka → Yağhaneler 2; 33 min, 3 transfers, hard, 5 choices; bus, ferry; Sabah; 50-64; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-507)

**23.** Sevgi bu akşamüstü işten çıktı; eve dönmek için Halkapınar'a gidiyor. Bugün biraz yorgun; ne kadar az aktarma, o kadar iyi.

- Tercih: az aktarma (zorunlu değil)
- Pancar → Halkapınar; 44 min, 1 transfers, medium, 4 choices; metro, rail; Akşamüstü; 25-34; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-296)

**24.** Nur bu sabah bir randevu için Köprü tramvay durağına gidiyor. Genelde Yunuslar tramvay durağından geçer ama orası bugün kapalı.

- Kapalı (oyun kurgusu): Yunuslar tramvay durağı
- Vilayet Evi → Köprü (Deniz); 51 min, 2 transfers, hard, 4 choices; ferry, tram; Sabah; 18-24; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-585)

**25.** Barış tamire verdiği saati almak için bu sabah Konak İskele tramvay durağına gidiyor. Önce Konak'a uğrayıp ödünç verdiği kitabı geri alacak.

- Uğra: Konak vapur iskelesi
- Betonyol → Konak İskele; 25 min, 0 transfers, easy, 3 choices; bus; Sabah; 25-34; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-975)

**26.** Deniz bu öğlen Alsancak Gar tramvay durağında bir arkadaşıyla buluşup çay içecek. Hediye olarak saksıda bir çiçek taşıyor; en fazla bir aktarma yapabilir.

- En fazla bir aktarma
- Tekeli → Alsancak Gar; 42 min, 0 transfers, easy, 3 choices; rail; Öğle; 65+; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-1192)

**27.** Can bu akşam bir arkadaşına sürpriz yapacak; Hocazade Camii tramvay durağına gidiyor. Bugün biraz yorgun; ne kadar az aktarma, o kadar iyi.

- Tercih: az aktarma (zorunlu değil)
- Fahrettin Altay Meydan 5 → Hocazade Camii; 26 min, 1 transfers, medium, 4 choices; metro, tram; Akşam; 18-24; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-10)

**28.** Deniz bu akşamüstü Yunuslar tramvay durağında bir arkadaşıyla buluşup satranç oynayacak. Genelde Çankaya metro istasyonundan geçer ama orası bugün kapalı.

- Kapalı (oyun kurgusu): Çankaya metro istasyonu
- Bölge → Yunuslar; 48 min, 4 transfers, hard, 7 choices; ferry, metro, rail, tram; Akşamüstü; 65+; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-26)

**29.** Can bu sabah taşınan bir akrabasına yardım edecek; Koruluk otobüs durağına gidiyor. Acelesi var; kısa süren bir yol arıyor.

- Tercih: kısa süre (zorunlu değil)
- Manolya → Koruluk; 38 min, 1 transfers, easy, 2 choices; bus; Sabah; 25-34; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-1097)

**30.** Barış bu öğlen ders için Evka - 3 metro istasyonuna gidiyor. Yolda Sadıkbey tramvay durağına uğrayıp geçen gün unuttuğu şemsiyeyi alacak.

- Uğra: Sadıkbey (Kara) tramvay durağı
- Yunuslar → Evka - 3; 77 min, 3 transfers, hard, 9 choices; ferry, metro, tram; Öğle; 35-49; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-1007)

**31.** Yaz tamire verdiği saati almak için bu akşamüstü Koruluk otobüs durağına gidiyor. Bugün kolay bir yol istiyor; en fazla bir aktarma yapacak.

- En fazla bir aktarma
- Halkapınar → Koruluk; 20 min, 1 transfers, medium, 5 choices; bus, metro; Akşamüstü; 50-64; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-96)

**32.** Gökçe bu akşam uzun süredir görmediği bir arkadaşıyla Şelale Parkı otobüs durağında buluşacak. Bugün biraz yorgun; ne kadar az aktarma, o kadar iyi.

- Tercih: az aktarma (zorunlu değil)
- Kestelli → Şelale Parkı; 10 min, 1 transfers, easy, 2 choices; bus; Akşam; 35-49; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-43)

**33.** Ege bu akşamüstü bir randevu için Hilal İZBAN istasyonuna gidiyor. Ancak Halkapınar metro istasyonu bugün kapalı; başka bir yol bulması gerek.

- Kapalı (oyun kurgusu): Halkapınar metro istasyonu
- Nergiz → Hilal; 16 min, 0 transfers, medium, 2 choices; rail; Akşamüstü; 50-64; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-144)

**34.** Barış bu sabah taşınan bir akrabasına yardım edecek; Yunuslar tramvay durağına gidiyor. Yolda A.A.S.S.M. tramvay durağına uğrayıp bir paket bırakacak.

- Uğra: A.A.S.S.M. (Kara) tramvay durağı
- Göztepe (Deniz) → Yunuslar; 53 min, 2 transfers, hard, 5 choices; ferry, tram; Sabah; 65+; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-894)

**35.** Aydın hafta sonunu değerlendiriyor; bu öğlen gezmek için Alsancak'a gidiyor. Bugün kolay bir yol istiyor; en fazla bir aktarma yapacak.

- En fazla bir aktarma
- Esbaş → Alsancak; 20 min, 0 transfers, easy, 3 choices; rail; Öğle; 18-24; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-832)

**36.** Barış bu akşam işten çıktı; eve dönmek için Gaziemir'e gidiyor. Yolda uzun kalmak istemiyor; süresi kısa bir yol arıyor.

- Tercih: kısa süre (zorunlu değil)
- Halkapınar → Gaziemir; 17 min, 1 transfers, medium, 3 choices; metro, rail; Akşam; 35-49; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-303)

**37.** Özgür bu sabah bir iş görüşmesi için Sadıkbey tramvay durağına gidiyor. Bugün Konak vapur iskelesi kapalı; yeni bir yol denemek için iyi bir gün.

- Kapalı (oyun kurgusu): Konak vapur iskelesi
- Karşıyaka İskele → Sadıkbey (Deniz); 60 min, 2 transfers, hard, 5 choices; ferry, tram; Sabah; 50-64; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-676)

**38.** Sevgi bu akşamüstü ailesiyle bir doğum günü kutlayacak; Konak Anadolu Lisesi otobüs durağına gidiyor. Yolda uzun kalmak istemiyor; süresi kısa bir yol arıyor.

- Tercih: kısa süre (zorunlu değil)
- Kavaflar → Konak Anadolu Lisesi; 12 min, 2 transfers, medium, 2 choices; bus; Akşamüstü; 65+; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-83)

**39.** Sevgi bu akşam Konak'ta bir arkadaşıyla buluşup satranç oynayacak. Önce Konak İskele tramvay durağına uğrayıp ödünç verdiği kitabı geri alacak.

- Uğra: Konak İskele tramvay durağı
- Nergiz → Konak; 22 min, 1 transfers, hard, 6 choices; metro, rail; Akşam; 25-34; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-508)

**40.** Evren bu öğlen ders için Vilayet Evi tramvay durağına gidiyor. Bugün kolay bir yol istiyor; en fazla iki aktarma yapacak.

- En fazla iki aktarma
- Alsancak → Vilayet Evi; 44 min, 2 transfers, hard, 6 choices; ferry, tram; Öğle; 18-24; [open](https://atacanymc.com.tr/hatti-bul-izmir/?hikaye&yolculuk=story-07-411)
