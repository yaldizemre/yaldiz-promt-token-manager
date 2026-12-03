# Değişiklik günlüğü

## 3.0.0 — yalın sürüm
- **Sorun:** v2.7, limit bitiş saatinde sayfayı yenileyip 6 sn sonra yazmaya çalışıyordu; Claude o an hâlâ limit gösteriyorsa iş 5 dk sonraya erteleniyor ve sayfa **tekrar yenileniyordu**. Sayfa yenileniyor, gönderim olmuyordu.
- **Çözüm:** Baştan yalın yazıldı. Tek dosya (`content.js`), tek izin (`storage`). Arka plan servisi, alarm, bildirim, yan panel, slot, zincir, token çubuğu, sayfa yenileme, yeni sekme ve yeniden deneme **yok**.
- Mantık: Başlat → limit uyarısı varsa ekrandaki yenilenme saatini oku ve bekle → sohbet kutusu hazır ve limit yokken yaz → Enter → bir kez gönder. Saat geçtiği halde uyarı ekranda kalırsa kutu varsa dener; kutu yoksa yenilemeden bekler.
- İş depoda tutulur: kullanıcı sayfayı yenilerse devam eder; sahibi sekme kapanırsa başka Claude sekmesi devralır; aynı mesaj asla iki kez gönderilmez.
- Tam sürüm `full` dalında / `v2.7.0-full` etiketinde duruyor.

## 2.7.0 — sadeleştirme
- **"Haftalık" çubuğu kaldırıldı.** Haftalık limit dolarsa gönderim yine engellenir ve durum "Limit" olur; yalnızca ayrı bir çubuk olarak gösterilmez.
- **"Bağlam (tahmin)" çubuğu kaldırıldı** ve yalnızca ona hizmet eden her şey silindi: konuşma geçmişini okuma, `count_tokens` çağrısı, API anahtarı ve bağlam penceresi ayarları, `api.anthropic.com` izni. Eklenti artık yalnızca `claude.ai`'a erişir.
- Token kartı tek çubuk: **5 saatlik oturum**. Sayfa içi panel de tek satır. Kapalı kart özeti "5 sa kalan %60".
- Uyarılar yalnızca 5 saatlik kullanım için (%10 ve tükenince). Ayarlar'da kalan: hazır mesajlar, zincir, görünüm/bildirim, hedef sekme, Tanı.
- Testler yeni yapıya uyarlandı; ayarlar testi çubuk/izin sadeleşmesini de doğrular.

## 2.6.0 — tam sistem denetimi
Kod baştan sona okunup tutarsızlıklar ve gerçek hatalar düzeltildi; her biri için test eklendi.
- **Silinen slot dirilebiliyordu:** Panelde bir slot düzenlenirken arka plan biten slotu kaldırırsa, panel eski diziyi geri yazıp biten slotu geri getirebilir (tekrar gönderim!) ya da yazılan metni kaybedebilirdi. Slot işleyicileri artık kimliğe göre güncel diziyi değiştirir.
- **Zincirde iptal çalışmıyordu:** "Sıradaki slot tetiklenecek" bekleyişinde İptal'e basılsa da zincir devam ediyordu (sayfa içi İptal düğmesi de iş yokken hiçbir şey yapmıyordu). Artık her aşamada iptal geçerli.
- **Takılı iş bekçisi:** Servis çalışanı yanıt beklerken ölür ya da `fire` alarmı kaçarsa iş sonsuza dek "Yanıt bekleniyor…" kalırdı. Dakikalık bekçi bunu devralır ve işi **yeniden göndermeden** sonlandırır.
- **Limit dolu + süre okunamıyorken Başlat sessiz kalıyordu.** Artık iş kurulur, arka plan limiti izler (≈5 dk aralıkla) ve limit kalkınca bir kez gönderir.
- **Yanlış "limit dolu" riski:** "Plan kullanım limitleri", "Mesaj hakkı nedir?" gibi normal metinlere uyan çok geniş kalıplar kaldırıldı; gerçek Claude uyarıları tanınmaya devam eder (birim testli).
- **Çoklu sekme:** Birden çok Claude sekmesi aynı anda veri yazıp paneli titretiyor, izleme işi gizli sekmeye kurulabiliyordu. Görünen sekme önceliklidir; gizli sekme yalnızca başka sekme son 60 sn'de yazmadıysa devreye girer. Aynı anda ikinci otomatik iş kurulmaz.
- **Bayat yenilenme süresi:** Limit kalkınca ekrandan okunmuş eski süre silinir ve panelde gösterilmez.
- **Tutarlılık:** Slot modu başlayınca hızlı moddaki izleme kapanır; eski "Ekrandan oku" düğmesine atıf yapan metin düzeltildi; rozet birimi "sa" (panelle aynı); limit ≈8 saat dolu kalırsa nedeni yazılır; yalnızca Claude'a ait olmayan seçiciler (ChatGPT/Gemini, rastgele textarea) kaldırıldı.
- Testler: `test:unit` (tarayıcısız kalıp/saat ayrıştırma), `test:stale-slot`, `test:chain-cancel`, `test:watchdog`, `test:limited-unknown`, `test:settings`; tüm testler artık sayfa/panel/servis konsolunda beklenmeyen hata olmadığını da doğrular.

## 2.5.1
- **Hata düzeltildi: "Başlat hemen gönderir" dediği halde göndermiyordu.** Hızlı kartın "Hedef saat" kutusu, limit doluyken otomatik doluyor ve değer kalıcı saklanıp her açılışta geri yükleniyordu. Eski bir saat (ör. 00:00) kutuda kalınca Başlat sessizce o saate zamanlıyordu.
- Hedef saat artık **yalnızca elle girilen, kalıcı olmayan** bir geçersiz kılmadır: otomatik dolmaz, saklanmaz, geri yüklenmez; eski sürümlerden kalan değer silinir.
- Kutuda saat varsa durum satırı bunu açıkça söyler ("Hedef saat ayarlı: 18:39 · Başlat hemen DEĞİL…"), yanında "Temizle" düğmesi çıkar.
- Test: `test:quick-now`.

## 2.5.0
- **Her ana başlık kapanabilir:** Sıradaki olay, Hızlı gönder, Kalan token, Slotlar, Ayarlar ve Hakkımızda başlığa tıklayarak açılıp kapanır (klavyeyle de). Açık/kapalı durum saklanır.
- **Kapalıyken canlı özet:** Başlığın altında kısa durum görünür (geri sayım/aşama, "token var / limit dolu / slot modu", "5 sa kalan %60 · Hft %88"); kritik token kırmızı görünür.
- İç yapı `details/summary` ile yeniden düzenlendi; dar panelde yatay taşma giderildi.
- Test: `test:collapse`.

## 2.4.0
- **Sıra:** "Sıradaki olay" en üstte, "Hızlı gönder" hemen altında.
- **Çalışma aşamaları:** Prompt gönderilirken durum aşama aşama görünür: Sekme hazırlanıyor → Prompt yazılıyor → Enter gönderiliyor → Yanıt bekleniyor (geçen süre sayacıyla) → tamamlandı. Zincirde "Token var (kalan %80): 15:00 slotu hemen tetiklenecek…". Durum etiketi aşamaya göre değişir (Yazılıyor / Enter / Yanıt).
- **Bildirimler aşamaya göre:** Tek bir "çalışıyor" bildirimi aşama değiştikçe yerinde güncellenir (başladı → Enter ile gönderildi, yanıt bekleniyor → zincir tetikleniyor), sonuç ayrı bir bildirimdir (tamamlandı ✓ / gönderilemedi). Bildirimler birikmez; erken "gönderiliyor" bildirimi kaldırıldı.
- Hızlı gönderimler de artık yanıtın bitmesini bekler; "Son:" satırı "Hızlı gönderim" / "09:00 slotu" diye yazar.
- Çalışırken (slot modunda da) durum kartında "Çalışmayı iptal et" düğmesi.
- Test: `test:progress`.

## 2.3.1
- **Hızlı gönderim en üstte:** Yan panelde ilk kart. Slot modunda kilitli olduğundan yalnızca başlık ve açıklamaya daralır, tepede boşuna yer kaplamaz.

## 2.3.0
- **Okunacak her şey otomatik:** "Ekrandan oku", "Durumu oku" ve "Veriyi oku" düğmeleri kaldırıldı. Token yenilenme süresi (kaynağıyla), limit durumu ve hızlı kartın canlı durumu kendiliğinden güncellenir; Tanı verisi Ayarlar açıkken otomatik yenilenir.
- Süre gerçekten okunamazsa (limit dolu, API ve ekran süre vermiyor) yalnızca o zaman "Elle ayarla" görünür; elle girilen süre programa aktarılır.
- Test: `test:auto-read`.

## 2.2.2
- **Limit dolunca mesaj kutusu kaybolunca da algılanır:** Claude kutuyu "…ücretsiz mesaj hakkınız kalmadı [Yükselt]" çubuğuyla değiştirir; "Yükselt / Devam et" düğmelerinin çevresindeki uyarı kutusu taranır (konuşma mesajları taranmaz).
- **Yenilenme saati daha çok biçimde okunur:** "yenilir", tarihli "6 Kas saat 03:30 itibarıyla", "yarın saat 03:30 saatine kadar", İngilizce "Nov 6 at 3:30 AM".
- Ekranda görünmeyen (kapanmış) uyarılar sayılmaz; uyarı gelince/kalkınca ~1,5 sn içinde tepki verilir (önceden 12 sn'ye kadar).
- Test: `test:free-plan` gerçek arayüzü (kutusuz çubuk, tarihli kutu) taklit eder.

## 2.2.1
- **Limit dolu algılama düzeltildi:** Claude'un Türkçe arayüzü "limit" yerine "sınır" der ("5 saatlik mesaj sınırınıza ulaştınız", "Duraklatıldı: Ücretsiz kullanımınız…", "Sohbete devam etmek için yükselt"); bu ifadeler ve İngilizce karşılıkları tanınır. Açılır pencere (dialog) uyarıları da taranır.
- **Yüzde vermeyen planlar (Ücretsiz):** API yüzde verisi göndermese de limit uyarısı ekrandaysa 5 saatlik çubuk boşalmış ("TÜKENDİ") gösterilir, durum "Limit" olur; yenilenme saati ekrandan okunup beklenir.
- Test: `npm run test:free-plan`.

## 2.2.0
- **Yeni sekme açmaz, mesajı iki kez göndermez:** Hedef sekme yoksa gönderim yapılmaz (slot hata ile kapatılır). Tüm "başarısız olursa yeniden dene" yolları kaldırıldı; yavaş temizlenen arayüzde ikinci gönderim engellendi.
- **Token yenilenme süresi ekrandan okunur ve programa aktarılır:** limit uyarısından ya da Ayarlar > Kullanım sayfasından okunur, API ile birleştirilir; "Ekrandan oku" ve elle giriş eklendi. Program limit beklerken bu süreyi kullanır.
- **Biten slot kaldırılır:** Slotlar tek seferlik; gönderilince listeden kalkar, gönderilemeyen kapatılır. Slot kalmayınca Hızlı mod devreye girer.
- **Hazır mesajlar:** Devam, Devam et, Sırayla devam et, Kaldığın yerden devam et, Fayda çok / Efor az devam et; slotlarda açılır liste, Hızlı modda düğmeler, Ayarlar'da düzenlenebilir liste.
- **Yalnızca Claude'da görünür:** İçerik betiği, izin ve yan panel yalnızca claude.ai sekmelerinde; simge diğer sitelerde pasif.
- **Tek ekran:** Sekmeler kaldırıldı; durum, token, slotlar, hızlı gönderim, ayarlar ve hakkımızda tek kaydırmalı ekranda.
- Google Stitch için arayüz prompt'u: `docs/stitch-prompt.md`.

## 2.1.0
- Slot modu, slot zinciri, tek seferlik izleme, bitme efektleri, kompakt başlık, Tanı aracı, uçtan uca testler ve çeşitli mantık düzeltmeleri.

## 2.0.0
- Yan panel arayüzü, çoklu slot zamanlayıcı, azalan token çubukları, yaldız temalı arayüz ve ikon.
