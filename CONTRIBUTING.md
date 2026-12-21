# Katkı Rehberi

Bu depo gerçek İzmir toplu taşıma verilerini doğrulayarak oynanabilir rota bulmacalarına dönüştürür. Katkılar veri doğruluğunu, deterministik davranışı ve mimari sınırları korumalıdır.

## Geliştirme Akışı

1. `main` dalından yeni bir çalışma dalı açın (`feat/...`, `fix/...`, `docs/...`, `chore/...`).
2. Değişiklikleri küçük ve tek amaçlı tutun.
3. İlgili birim ve bütünleştirme testlerini ekleyin veya güncelleyin.
4. PR açmadan önce tam doğrulama komutunu çalıştırın:

```bash
make check
```

Veri kaynakları veya aktarma kayıtları değiştiyse veri paketini yeniden üretin:

```bash
make dataset-build
```

Bulmaca üretimi veya kısıtlı çözücü değiştiyse 1.000 tohumlu ölçümü çalıştırın:

```bash
make benchmark
```

## Commit Biçimi

Conventional Commits biçimi kullanılır: `<type>(<scope>): <açıklama>`.

| Tür | Kullanım |
| :--- | :--- |
| `feat` | Yeni özellik veya veri yeteneği |
| `fix` | Hata düzeltmesi |
| `docs` | Belge güncellemeleri |
| `refactor` | Davranış değiştirmeyen kod düzenlemesi |
| `test` | Test ekleme veya güncelleme |
| `chore` | Derleme, CI veya bakım işleri |

## Temel Kurallar

- Çekirdek `src/` paketlerine React, MapLibre veya tarayıcı API bağımlılığı eklemeyin.
- Doğrulanmamış ulaşım bağlantıları, aktarma süreleri veya sefer saatleri uydurmayın.
- Oyuncu metinlerinde doğal Türkçe kullanın; kod ve API isimlerinde İngilizce kullanın.
- Ayrıntılı mühendislik kuralları için [AGENTS.md](AGENTS.md) dosyasını okuyun.
