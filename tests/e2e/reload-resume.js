// Kullanıcı sayfayı kendisi yenilerse zamanlanmış iş kaybolmaz: kaldığı yerden devam eder ve tam BİR kez gönderir.
const { launch, openChat, sleep, hhmm, check, done } = require('./util');
(async () => {
  const browser = await launch(), sent = [], konsol = [];
  const c = await openChat(browser, { sent, konsol });
  const t = new Date(); t.setSeconds(0, 0); t.setMinutes(t.getMinutes() + 1); if (t - Date.now() < 30000) t.setMinutes(t.getMinutes() + 1);
  await c.type('pr', 'yenileme sonrası'); await c.type('tm', hhmm(t)); await c.click('go'); await sleep(3000);
  await c.page.reload({ waitUntil: 'load' }); await sleep(3500);
  const u = await c.ui();
  check('yenilemeden sonra iş devam ediyor ("Zamanlandı")', u.st === 'Zamanlandı' && u.go === true, JSON.stringify([u.st, u.cd]));
  await sleep(+t - Date.now() + 8000);
  check('saatinde tam BİR kez gönderildi', sent.length === 1 && sent[0].text === 'yenileme sonrası', JSON.stringify(sent.map(s => s.text)));
  check('yalnızca bizim yenilememiz var (başka yenileme yok)', c.loads.n === 2, 'load=' + c.loads.n);
  await done(browser, konsol);
})().catch(e => { console.log('HATA', e.message); process.exit(1); });
