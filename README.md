# Yaldız Promt/Token Manager — yalın sürüm

Claude (claude.ai) için küçük bir Chrome eklentisi. Hazır bir promptu **limit bitince ya da istediğin saatte** sohbet kutusuna yazıp **Enter ile bir kez** gönderir.

![Panel](docs/panel.png)

## Neden "yalın"?

Önceki tam sürüm (v2.7, `full` dalı / `v2.7.0-full` etiketi) arka plan servisi, alarmlar, slot zinciri, yenileme ve yeniden deneme içeriyordu. Limit bitiş saatinde sayfayı yenileyip 6 sn sonra yazmaya çalışıyor, Claude o an hâlâ limit gösteriyorsa işi 5 dk sonraya erteleyip **sayfayı bir daha yeniliyordu**: sayfa yenileniyor ama hiçbir şey gönderilmiyordu. Bu sürümde o karmaşıklığın hiçbiri yok.

## Neyi garanti eder

- **Sayfayı yenilemez.** Bekler, sohbet kutusu gelince yazar.
- **Yeni sekme açmaz.**
- **Aynı mesajı iki kez göndermez.** Gönderim yarıda kesilirse ya da doğrulanamazsa tekrar denemez, nedenini yazar.
- Tek izin: `storage`. Arka plan servisi, alarm, bildirim, ağ erişimi yok. Yalnızca `claude.ai` sayfalarında çalışır.

## Kullanım

1. Claude sayfasında sağ alttaki panele prompt yaz ya da hazır mesajlardan birini seç (Devam · Devam et · Sırayla devam et · Kaldığın yerden devam et · Fayda çok / Efor az devam et).
2. **Başlat**.
   - Limit yoksa **hemen** gönderir.
   - Limit varsa ekrandaki yenilenme saatini okur, geri sayımla bekler, limit kalkıp sohbet kutusu gelince gönderir.
   - "Saat" kutusunu doldurursan o saatte gönderir (kutu boşsa otomatik; saat tek kullanımlıktır, saklanmaz).
3. Gönderildikten sonra yanıtın bitmesini bekler ve "Son: ✓" yazar. **İptal** her an durdurur; **Şimdi dene** beklemeyi atlayıp bir kez dener.

Panel sürüklenir, "–" ile küçülür, kapanmaz. Sayfayı kendin yenilersen iş kaldığı yerden devam eder.

## Nasıl karar verir

```
Başlat ─► limit uyarısı ekranda mı?
            hayır ──────────────────────────────► sohbet kutusu hazır ─► yaz ─► Enter ─► BİR kez gönder
            evet ─► yenilenme saatini ekrandan oku ─► bekle (geri sayım)
                     saat geldi ─► uyarı hâlâ görünse bile kutu varsa dene; kutu yoksa kutu gelene kadar bekle (yenileme yok)
```

Limit; "5 saatlik mesaj sınırınıza ulaştınız", "Duraklatıldı: Ücretsiz kullanımınız…", "…mesaj hakkınız kalmadı [Yükselt]", "You've hit your limit" gibi ekran uyarılarından anlaşılır (Türkçe ve İngilizce).

## Kurulum

1. `chrome://extensions` aç, **Geliştirici modu**nu aç.
2. **Paketlenmemiş öğe yükle** ile bu klasörü seç. Claude sekmesini yenile.
<img width="1359" height="511" alt="image" src="https://github.com/user-attachments/assets/f1f1e0bb-c3f9-4dd3-8bfa-ce2b43666d77" />

## Sınırlar

- Claude sekmesi açık kalmalı (kapanırsa iş durur; açıkken sayfa yenilense de devam eder). Sekme arka plandaysa tarayıcı zamanlayıcıları yavaşlatabilir: gönderim en çok ~1 dk gecikebilir.
- Limit uyarısı metni Claude tarafından değişirse tanıma güncellenmelidir (`content.js` içindeki `LIMIT_RE`).
- Gönderim sırasında mesaj kutusundaki yarım taslağın üzerine yazılır.
- Resmî bir Anthropic ürünü değildir; otomatik gönderim Claude kullanım koşullarına tabidir, sorumluluk kullanıcıdadır.

## Tam sürüm

Slotlar, zincir, bildirimler, yan panel, token çubuğu: `git checkout v2.7.0-full` (ya da `full` dalı).

## Testler

Gerçek Chrome + sahte claude.ai sayfası (internet gerekmez). `npm install`, sonra:

```
npm run test:unit            # limit kalıpları ve saat ayrıştırma (tarayıcısız)
npm run test:send-now        # limit yokken hemen, bir kez
npm run test:limit-wait      # kutusuz limit: süre okunur, beklenir, yenileme yok
npm run test:limit-late-a    # yenilenme saati geçti, uyarı ekranda kaldı: yenilemeden gönderir
npm run test:limit-late-b    # yenilenme saati geçti, kutu geç geldi: bekler, yenilemeden gönderir
npm run test:cancel  test:time-field  test:reload-resume  test:multitab  test:noresend
npm run test:fuzz            # rastgele eylemlerle durum tutarlılığı
```

## Geliştirici

emreyaldiz@gmail.com · MIT, bkz. [LICENSE](LICENSE)
