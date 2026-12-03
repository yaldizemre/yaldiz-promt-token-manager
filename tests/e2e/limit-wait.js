// Limit dolu (mesaj kutusu YOK, "[Yükselt]" çubuğu): süre ekrandan okunur, beklenir, limit kalkınca BİR kez gönderilir. Sayfa YENİLENMEZ.
const { launch, openChat, sleep, log, check, done } = require('./util');
(async () => {
  const browser = await launch(), sent = [], konsol = [];
  const c = await openChat(browser, { sent, konsol });
  const tabs0 = (await browser.pages()).length;
  await c.page.evaluate(() => window.__limit(true, "You've hit your limit · resets in 1 minute"));
  await c.type('pr', 'devam');
  await sleep(1200);
  let u = await c.ui();
  check('limit dolu görünür', /Limit dolu/.test(u.dt) || u.st === 'Hazır', JSON.stringify([u.st, u.dt]));
  await c.click('go');
  await sleep(6000);
  u = await c.ui();
  const wait = (u.cd.split(':').reduce((a, x) => a * 60 + +x, 0));
  check('ekrandan okunan süre beklenir (≈ 1 dk, geri sayım var)', u.st === 'Limit dolu' && wait > 30 && wait <= 60, JSON.stringify([u.st, u.cd]));
  check('beklerken hiçbir şey gönderilmedi', sent.length === 0);
  await sleep(48000);                                   // ≈ 56. sn: limit kalkar (uyarı gider, kutu gelir)
  await c.page.evaluate(() => window.__limit(false));
  await sleep(7000);
  check('limit kalkınca BİR kez gönderildi', sent.length === 1 && sent[0].text === 'devam', JSON.stringify(sent.map(s => s.text)));
  check('SAYFA YENİLENMEDİ, yeni sekme açılmadı', c.loads.n === 1 && (await browser.pages()).length === tabs0, `load=${c.loads.n}`);
  await done(browser, konsol);
})().catch(e => { console.log('HATA', e.message); process.exit(1); });
