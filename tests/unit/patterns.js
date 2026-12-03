// Tarayıcısız birim testi: limit kalıpları (gerçek Claude metinleri) ve yenilenme saati ayrıştırma. Kullanım: node tests/unit/patterns.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.resolve(__dirname, '../../content.js'), 'utf8');
const code = src.slice(src.indexOf('// <pure>'), src.indexOf('// </pure>'));
const { LIMIT_RE: RE, detectIn: dI, nextAt } = new Function(code + '; return { LIMIT_RE, detectIn, nextAt };')();
let fail = 0;
const ok = (name, cond, extra = '') => { if (!cond) fail++; console.log((cond ? 'PASS' : 'FAIL') + '  ' + name + (extra ? '  ' + extra : '')); };
const yes = ['5 saatlik mesaj sınırınıza ulaştınız. Sınır 03:30 saatinde sıfırlanacak veya daha yüksek sınırlar için yükseltebilirsiniz.',
  'Duraklatıldı: Ücretsiz kullanımınız 6 Kas saat 03:30 itibarıyla yenilir. Bu tarihten sonra devam edin.', 'yarın saat 03:30 saatine kadar ücretsiz mesaj hakkınız kalmadı',
  'Sohbete devam etmek için yükselt', "You've hit your limit · resets 3pm", 'Usage limit reached. Try again in 2 hours', 'Kullanım limitinize ulaştınız', 'Your limit will reset at 3:30 AM'];
const no = ['Plan kullanım limitleri', 'Kullanım limitleriniz', 'Haftalık limitler', 'Mesaj hakkı nedir?', 'Plan usage limits', 'Approaching usage limit', 'Yeni sohbet', 'Sınır koşulları hakkında konuşalım', 'Reply to Claude'];
yes.forEach(t => ok('limit sayılır: ' + t.slice(0, 58), RE.test(t)));
no.forEach(t => ok('limit SAYILMAZ: ' + t, !RE.test(t)));
const d = ms => new Date(ms), sameHM = (ms, h, m) => !!ms && d(ms).getHours() === h && d(ms).getMinutes() === m;
let w = dI('Duraklatıldı: Ücretsiz kullanımınız 6 Kas saat 03:30 itibarıyla yenilir.').when;
ok('"6 Kas saat 03:30" → 6 Kasım 03:30', sameHM(w, 3, 30) && d(w).getMonth() === 10 && d(w).getDate() === 6);
w = dI('yarın saat 03:30 saatine kadar ücretsiz mesaj hakkınız kalmadı').when;
ok('"yarın saat 03:30" → gelecek, 03:30', sameHM(w, 3, 30) && w > Date.now());
w = dI('5 saatlik mesaj sınırınıza ulaştınız. Sınır 03:30 saatinde sıfırlanacak').when;
ok('"Sınır 03:30 saatinde sıfırlanacak" → 03:30', sameHM(w, 3, 30));
w = dI("You've hit your limit · resets Nov 6 at 3:30 AM").when;
ok('"resets Nov 6 at 3:30 AM"', sameHM(w, 3, 30) && d(w).getMonth() === 10 && d(w).getDate() === 6);
w = dI('Usage limit reached. Try again in 2 hours 5 minutes').when;
ok('"in 2 hours 5 minutes" ≈ +125 dk', !!w && Math.abs(w - (Date.now() + 125 * 60000)) < 60000);
ok('saat yoksa null', dI("You've hit your limit").when === null);
const n = nextAt('00:00'); ok('nextAt: gelecekte ve ≤ 24 sa', n > Date.now() && n - Date.now() <= 24 * 3600e3 + 1000);
console.log(fail ? `\n${fail} doğrulama BAŞARISIZ` : '\nTüm doğrulamalar geçti');
process.exit(fail ? 1 : 0);
