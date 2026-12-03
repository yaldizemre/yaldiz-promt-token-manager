// "Saat" kutusu: tek kullanımlık, kalıcı DEĞİL; doluyken durum "hemen DEĞİL" der; boşken Başlat hemen gönderir.
const { launch, openChat, sleep, hhmm, check, done } = require('./util');
(async () => {
  const browser = await launch(), sent = [], konsol = [];
  const c = await openChat(browser, { sent, konsol });
  const at = hhmm(new Date(Date.now() + 4 * 60000));
  await c.type('pr', 'zamanlı'); await c.type('tm', at); await sleep(1500);
  let u = await c.ui();
  check('saat doluyken durum "Hemen DEĞİL" der, Temizle görünür', /hemen DEĞİL/i.test(u.dt) && u.tc === true, JSON.stringify([u.dt, u.tc]));
  await c.click('tc'); await sleep(1500); u = await c.ui();
  check('Temizle: saat boş, durum "hemen gönderir"e döndü', u.tm === '' && /hemen gönderir/.test(u.dt) && u.tc === false, JSON.stringify([u.tm, u.dt]));
  await c.type('tm', at); await c.click('go'); await sleep(3500); u = await c.ui();
  check('saatli Başlat: "Zamanlandı", geri sayım var, saat kutusu temizlendi', u.st === 'Zamanlandı' && /\d\d:\d\d/.test(u.cd) && u.tm === '', JSON.stringify([u.st, u.cd, u.tm]));
  check('hemen göndermedi', sent.length === 0);
  await c.click('cx'); await sleep(500);
  await c.page.reload({ waitUntil: 'load' }); await sleep(2500);
  u = await c.ui();
  check('yenilenince saat kutusu geri YÜKLENMEZ (boş)', u.tm === '' && u.pr === 'zamanlı', JSON.stringify([u.tm, u.pr]));
  await c.click('go'); await sleep(9000);
  check('boş saatle Başlat HEMEN gönderdi', sent.length === 1 && sent[0].text === 'zamanlı');
  await done(browser, konsol);
})().catch(e => { console.log('HATA', e.message); process.exit(1); });
