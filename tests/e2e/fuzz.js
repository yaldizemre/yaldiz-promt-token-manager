// Rastgele eylemlerle durum tutarlılığı: Başlat (saatli/saatsiz), İptal, limit aç/kapat (kutu kaybolur), eski uyarı, sayfa yenileme.
// Değişmezler: mesaj asla iki kez gitmez; yeni sekme açılmaz; sayfayı yalnızca biz yenileriz; arayüz ile iş durumu tutarlı; "çalışıyor" görünümü takılı kalmaz.
// Kullanım: node tests/e2e/fuzz.js [tohum=1] [eylemSüresiSn=60]
const { launch, openChat, sleep, hhmm, check, done, log } = require('./util');
let seed = +process.argv[2] || 1; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const pick = a => a[Math.floor(rnd() * a.length)];
const ACT = +process.argv[3] || 60;
const WORKING = ['Yazılıyor', 'Enter', 'Yanıt', 'Limit dolu', 'Zamanlandı', 'Bekliyor', 'Hazırlanıyor', 'Çalışıyor'];
(async () => {
  const browser = await launch(), sent = [], konsol = [];
  const c = await openChat(browser, { sent, konsol });
  const tabs0 = (await browser.pages()).length;
  const known = new Set(), viol = [], acts = []; let n = 0, reloads = 0, mism = 0, stuck = 0;
  const T0 = Date.now(), stamp = () => ((Date.now() - T0) / 1000).toFixed(0) + 's';
  const V = (name, detail) => { if (!viol.some(v => v.name === name && v.detail === detail)) { viol.push({ name, detail, at: stamp() }); log('İHLAL', name, detail); } };
  const LIM = "You've hit your limit · resets in 1 minute";
  const action = async () => {
    const a = pick(['baslat', 'baslat', 'baslat', 'iptal', 'limit', 'limit', 'banner', 'reload', 'baslatSaatli']);
    try {
      if (a === 'baslat' || a === 'baslatSaatli') {
        const t = 'Q' + (++n); known.add(t);
        await c.type('pr', t); if (a === 'baslatSaatli') await c.type('tm', hhmm(new Date(Date.now() + 60000 + Math.floor(rnd() * 60000))));
        await c.click('go'); acts.push(stamp() + ' Başlat ' + t + (a === 'baslatSaatli' ? ' (saatli)' : ''));
      } else if (a === 'iptal') { await c.click('cx'); acts.push(stamp() + ' İptal'); }
      else if (a === 'limit') { const on = rnd() < 0.5; await c.page.evaluate((on, t) => window.__limit(on, t), on, LIM); acts.push(stamp() + ' Limit ' + (on ? 'AÇ (kutu yok)' : 'KAPAT')); }
      else if (a === 'banner') { const on = rnd() < 0.5; await c.page.evaluate((on, t) => window.__banner(on, t), on, LIM); acts.push(stamp() + ' Eski uyarı ' + (on ? 'AÇ' : 'KAPAT')); }
      else if (a === 'reload') { reloads++; await c.page.reload({ waitUntil: 'load' }); await sleep(2000); acts.push(stamp() + ' Sayfa yenile'); }
    } catch (e) { acts.push(stamp() + ' (' + a + ' atlandı: ' + e.message.slice(0, 40) + ')'); }
  };
  async function inv() {
    let u, j;
    try { u = await c.ui(); j = await c.job(); } catch (e) { return; }        // yenileme anı
    mism = (u.go === (j !== null)) ? 0 : mism + 1; if (mism >= 3) V('arayüz/iş uyumsuz', JSON.stringify({ go: u.go, job: !!j, st: u.st }));
    stuck = (!j && WORKING.includes(u.st)) ? stuck + 1 : 0; if (stuck >= 5) V('iş yok ama "çalışıyor" görünümü takılı', u.st);
    for (let i = 1; i < sent.length; i++) if (sent[i].text === sent[i - 1].text) V('MESAJ İKİ KEZ GÖNDERİLDİ', sent[i].text);
    for (const s of sent) if (!known.has(s.text)) V('bilinmeyen mesaj gönderildi', s.text);
    if ((await browser.pages()).length !== tabs0) V('yeni sekme açıldı', '');
  }
  await sleep(3000);
  const end = Date.now() + ACT * 1000; let next = Date.now();
  while (Date.now() < end) { if (Date.now() >= next) { await action(); next = Date.now() + 2500 + rnd() * 6000; } await inv(); await sleep(1500); }
  await c.page.evaluate(() => { window.__limit(false); }); await c.click('cx'); await sleep(500);
  log('eylemler bitti; durulma'); const calm = Date.now() + 22000; while (Date.now() < calm) { await inv(); await sleep(2000); }
  log('EYLEMLER:\n   ' + acts.join('\n   ')); log('GÖNDERİLENLER:', JSON.stringify(sent.map(s => s.text)));
  const u = await c.ui(), j = await c.job();
  check('durulma: iş kalmadı, Başlat açık', j === null && u.go === false, JSON.stringify([!!j, u.st]));
  // kaos sonrası sistem sağlıklı mı: yeni bir Başlat hemen ve tek kez gönderir
  const before = sent.length; known.add('FINAL'); await c.type('pr', 'FINAL'); await c.type('tm', ''); await c.click('go'); await sleep(11000);
  check('kaostan sonra Başlat yine hemen ve tek kez gönderir', sent.length === before + 1 && sent[sent.length - 1].text === 'FINAL', JSON.stringify(sent.slice(before).map(s => s.text)));
  check('yalnızca bizim yenilemelerimiz var', c.loads.n === 1 + reloads, `load=${c.loads.n} yenileme=${reloads}`);
  check('hiç yeni sekme açılmadı', (await browser.pages()).length === tabs0);
  check('süreç boyunca tutarlılık ihlali yok', viol.length === 0, viol.map(v => v.at + ' ' + v.name + ' ' + v.detail).join(' || '));
  await done(browser, konsol);
})().catch(e => { console.log('HATA', e.message); process.exit(1); });
