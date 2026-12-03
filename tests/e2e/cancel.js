// İptal: limit beklerken iptal -> limit kalkınca GÖNDERİLMEZ; yanıt beklerken iptal -> tekrar gönderilmez.
const { launch, openChat, sleep, check, done } = require('./util');
(async () => {
  const browser = await launch(), sent = [], konsol = [];
  const c = await openChat(browser, { sent, konsol });
  await c.page.evaluate(() => window.__limit(true, "You've hit your limit · resets in 1 minute"));
  await c.type('pr', 'ilk'); await c.click('go'); await sleep(5000);
  check('limit beklerken iş var', (await c.job()) !== null);
  await c.click('cx'); await sleep(600);
  let u = await c.ui();
  check('iptal: iş silindi, Başlat açık', (await c.job()) === null && u.go === false, JSON.stringify([u.st, u.go]));
  await c.page.evaluate(() => window.__limit(false)); await sleep(12000);
  check('iptaldan sonra limit kalkınca GÖNDERİLMEDİ', sent.length === 0, JSON.stringify(sent.map(s => s.text)));
  // yanıt beklerken iptal
  await c.type('pr', 'ikinci'); await c.click('go'); await sleep(9000);
  check('ikinci gönderildi, yanıt bekleniyor', sent.length === 1 && (await c.ui()).st === 'Yanıt');
  await c.click('cx'); await sleep(14000);
  check('yanıt beklerken iptal: tekrar gönderilmedi, iş temiz', sent.length === 1 && (await c.job()) === null, JSON.stringify(sent.map(s => s.text)));
  await done(browser, konsol);
})().catch(e => { console.log('HATA', e.message); process.exit(1); });
