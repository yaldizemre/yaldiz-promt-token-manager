// KULLANICININ YAŞADIĞI DURUM: yenilenme saati geldi ama Claude hâlâ gecikiyor. Sayfa yenilenmeden, kutu gelince gönderilmeli.
//   A: uyarı çubuğu yenilenme saatinden SONRA da ekranda kalıyor, mesaj kutusu geri geliyor  -> süre geçtiği için kutu varken gönderir
//   B: yenilenme saatinden sonra bir süre mesaj kutusu hiç yok, sonra gelip uyarı kalkıyor   -> kutu gelince gönderir
// Kullanım: node tests/e2e/limit-late.js A|B
const { launch, openChat, sleep, log, check, done } = require('./util');
const V = process.argv[2] || 'A';
(async () => {
  const browser = await launch(), sent = [], konsol = [];
  const c = await openChat(browser, { sent, konsol });
  const tabs0 = (await browser.pages()).length;
  await c.page.evaluate(() => window.__limit(true, "You've hit your limit · resets in 1 minute"));
  await c.type('pr', 'devam');
  await c.click('go');
  log('limit dolu; yenilenme ≈ 60 sn sonra. Senaryo ' + V);
  await sleep(62000);                                    // yenilenme saati geçti
  if (V === 'A') {
    await c.page.evaluate(() => window.__limit(false)); // kutu geri geldi...
    await c.page.evaluate(() => window.__banner(true, "You've hit your limit · resets in 1 minute")); // ...ama uyarı ekranda kaldı
    log('yenilenme saati geçti: kutu geldi, uyarı hâlâ ekranda');
  } else log('yenilenme saati geçti: kutu hâlâ yok');
  await sleep(6000);
  check('yenilenme saatinden hemen sonra (≤ 8 sn tolerans) acele edip yenilemedi / göndermedi', sent.length === 0 && c.loads.n === 1, `gönderilen=${sent.length} load=${c.loads.n}`);
  if (V === 'B') { await sleep(18000); await c.page.evaluate(() => window.__limit(false)); log('kutu geldi, uyarı kalktı'); }
  await sleep(V === 'A' ? 12000 : 8000);
  check('kutu varken BİR kez gönderildi', sent.length === 1 && sent[0].text === 'devam', JSON.stringify(sent.map(s => s.text)));
  check('SAYFA HİÇ YENİLENMEDİ, yeni sekme açılmadı', c.loads.n === 1 && (await browser.pages()).length === tabs0, `load=${c.loads.n}`);
  await done(browser, konsol);
})().catch(e => { console.log('HATA', e.message); process.exit(1); });
