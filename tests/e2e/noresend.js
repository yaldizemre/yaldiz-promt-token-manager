// Mesaj asla iki kez gönderilmez. Kullanım: node tests/e2e/noresend.js slowClear|enterBroken
//  slowClear   : Enter gönderir ama kutu 3 sn geç temizlenir -> düğmeye BASILMAMALI, 1 gönderim
//  enterBroken : Enter çalışmaz                              -> düğmeye bir kez basılır, 1 gönderim
const { launch, openChat, sleep, check, done } = require('./util');
const MODE = process.argv[2] || 'slowClear';
(async () => {
  const browser = await launch(), sent = [], konsol = [];
  const c = await openChat(browser, { url: '?mode=' + MODE, sent, konsol });
  await c.type('pr', 'tek mesaj'); await c.click('go');
  await sleep(40000);
  check('mod=' + MODE + ': tam 1 gönderim', sent.length === 1 && sent[0].text === 'tek mesaj', JSON.stringify(sent.map(s => s.text)));
  check('iş bitti, kalmadı', (await c.job()) === null && /Son: ✓/.test((await c.ui()).ll));
  await done(browser, konsol);
})().catch(e => { console.log('HATA', e.message); process.exit(1); });
