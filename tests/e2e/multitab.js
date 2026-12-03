// Birden çok Claude sekmesi: yalnızca iş sahibi sekme gönderir; diğer sekme "başka sekmede" der; iptal her sekmeden; sahibi kaybolursa devralınır, yine tek gönderim.
const { launch, openChat, sleep, hhmm, check, done } = require('./util');
(async () => {
  const browser = await launch(), sent = [], konsol = [];
  const A = await openChat(browser, { sent, konsol });
  const t = new Date(); t.setSeconds(0, 0); t.setMinutes(t.getMinutes() + 2);
  await A.type('pr', 'çoklu sekme'); await A.type('tm', hhmm(t)); await A.click('go'); await sleep(2500);
  const B = await openChat(browser, { sent, konsol }); await sleep(2500);
  let u = await B.ui();
  check('2. sekme: "başka sekmede çalışıyor", Başlat kilitli', /Başka bir Claude sekmesinde/.test(u.dt) && u.go === true, JSON.stringify([u.st, u.dt]));
  await B.click('cx'); await sleep(2500);
  check('iptal B sekmesinden yapılınca A da durur', (await A.job()) === null && (await A.ui()).go === false);
  // yeniden kur, sahibi sekmeyi kapat -> B devralır
  await A.type('pr', 'çoklu sekme'); await A.type('tm', hhmm(t)); await A.click('go'); await sleep(2000);
  await A.page.close(); await sleep(500);
  await B.iso(`chrome.storage.local.get('job').then(r => { r.job.hb = Date.now() - 200000; return chrome.storage.local.set({ job: r.job }); })`);
  await sleep(3000);
  u = await B.ui();
  check('sahibi kapanınca B işi devraldı ("Zamanlandı")', u.st === 'Zamanlandı', JSON.stringify([u.st, u.dt]));
  await sleep(+t - Date.now() + 9000);
  check('saatinde tam BİR kez gönderildi (B)', sent.length === 1 && sent[0].text === 'çoklu sekme', JSON.stringify(sent.map(s => s.text)));
  await done(browser, konsol);
})().catch(e => { console.log('HATA', e.message); process.exit(1); });
