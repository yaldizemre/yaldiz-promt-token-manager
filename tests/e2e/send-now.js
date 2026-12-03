// Limit yokken Başlat HEMEN gönderir: bir kez, Enter ile; sayfa yenilenmez, yeni sekme açılmaz; yanıt bitince "Gönderildi ✓".
const { launch, openChat, sleep, log, check, done } = require('./util');
(async () => {
  const browser = await launch(), sent = [], konsol = [];
  const c = await openChat(browser, { sent, konsol });
  const tabs0 = (await browser.pages()).length;
  await c.type('pr', 'Kaldığın yerden devam et');
  let u = await c.ui();
  check('açılışta durum "Hazır", limit yok', u.st === 'Hazır' && /Limit yok/.test(u.dt), JSON.stringify([u.st, u.dt]));
  await c.click('go');
  await sleep(9000);
  check('hemen ve tam BİR kez gönderildi', sent.length === 1 && sent[0].text === 'Kaldığın yerden devam et', JSON.stringify(sent.map(s => s.text)));
  u = await c.ui();
  check('yanıt beklenirken durum "Yanıt" (Başlat kilitli)', u.st === 'Yanıt' && u.go === true, JSON.stringify([u.st, u.go]));
  await sleep(16000);
  u = await c.ui();
  check('yanıt bitince "Son: ✓" yazar, iş temizlendi', /Son: ✓/.test(u.ll) && (await c.job()) === null, u.ll);
  check('sayfa yenilenmedi, yeni sekme açılmadı', c.loads.n === 1 && (await browser.pages()).length === tabs0, `load=${c.loads.n} sekme=${tabs0}→${(await browser.pages()).length}`);
  await done(browser, konsol);
})().catch(e => { console.log('HATA', e.message); process.exit(1); });
