// Yalın sürüm test yardımcıları: gerçek Chrome'a eklentiyi yükler, sahte bir claude.ai sayfası sunar.
const path = require('path');
const puppeteer = require(process.env.PUPPETEER || 'puppeteer');

const EXT = path.resolve(__dirname, '../..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const t0 = Date.now();
const log = (...a) => console.log(String(((Date.now() - t0) / 1000).toFixed(0)).padStart(4) + 's', ...a);
const pad = n => String(n).padStart(2, '0');
const hhmm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());

// Sahte claude.ai: ProseMirror benzeri mesaj kutusu, gönder düğmesi, yanıt üretimi simülasyonu (Stop düğmesi 5 sn).
// __limit(true, metin): GERÇEK Claude gibi mesaj kutusunu DOM'dan kaldırır ve "… [Yükselt]" çubuğunu gösterir.
// __banner(true, metin): kutu yerinde kalır, yalnızca uyarı çubuğu görünür (süresi dolmuş ama ekranda kalmış uyarı).
const CHAT_HTML = `<!doctype html><meta charset="utf-8"><title>Claude</title><body style="font:14px sans-serif">
<div id="bar" style="display:none"><span id="btext"></span> <button>Yükselt</button></div>
<div id="home"><div class="ProseMirror" contenteditable="true" role="textbox" style="min-height:40px;border:1px solid #888"></div></div>
<button aria-label="Send message" id="send">Send</button>
<script>
const MODE = new URLSearchParams(location.search).get('mode') || '';
const ed = document.querySelector('.ProseMirror'), home = document.getElementById('home');
function send() {
  const t = ed.innerText.trim(); if (!t) return;
  window.__log && window.__log(t);
  if (MODE === 'slowClear') setTimeout(() => { ed.innerHTML = ''; }, 3000); else ed.innerHTML = '';
  const b = document.createElement('button'); b.setAttribute('aria-label', 'Stop response'); b.textContent = 'Stop';
  document.body.append(b); setTimeout(() => b.remove(), 5000);
}
if (MODE !== 'enterBroken') ed.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
document.getElementById('send').onclick = send;
window.__limit = (on, text) => {
  const bar = document.getElementById('bar');
  document.getElementById('btext').textContent = text || '';
  bar.style.display = on ? 'block' : 'none';
  if (on) { if (ed.isConnected) ed.remove(); } else if (!ed.isConnected) home.appendChild(ed);
};
window.__banner = (on, text) => { document.getElementById('btext').textContent = text || ''; document.getElementById('bar').style.display = on ? 'block' : 'none'; };
</script>`;

async function launch() {
  return puppeteer.launch({
    executablePath: process.env.CHROME_PATH || undefined, headless: 'new',
    args: ['--no-sandbox', '--disable-features=DisableLoadExtensionCommandLineSwitch', '--disable-extensions-except=' + EXT, '--load-extension=' + EXT]
  });
}

// Bir Claude sekmesi açar; içerik betiğinin eklenti-depolamasına (izole dünya) erişim ve panel okuma/tıklama yardımcıları verir.
async function openChat(browser, { url = '', sent = [], konsol = [] } = {}) {
  const page = await browser.newPage();
  const loads = { n: 0 };
  page.on('load', () => loads.n++);
  await page.exposeFunction('__log', t => { sent.push({ t: Date.now(), text: t }); log('GÖNDERİLDİ:', JSON.stringify(t)); });
  await page.setRequestInterception(true);
  page.on('request', r => { const u = r.url(); if (u.startsWith('https://claude.ai/')) return r.respond({ status: 200, contentType: 'text/html; charset=utf-8', body: CHAT_HTML }); r.abort(); });
  page.on('pageerror', e => konsol.push('sayfa: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_/i.test(m.text())) konsol.push('konsol: ' + m.text()); });
  const cdp = await page.createCDPSession();
  let ctxId = null;
  cdp.on('Runtime.executionContextsCleared', () => { ctxId = null; });
  cdp.on('Runtime.executionContextCreated', e => { const c = e.context; if (c.auxData && c.auxData.type === 'isolated' && /Yaldız/.test(c.name)) ctxId = c.id; });
  await cdp.send('Runtime.enable');
  await page.goto('https://claude.ai/chat/123e4567-e89b-12d3-a456-426614174000' + url, { waitUntil: 'load' });
  await sleep(1500);
  const iso = async expr => { for (let i = 0; i < 30 && ctxId == null; i++) await sleep(200); const r = await cdp.send('Runtime.evaluate', { expression: expr, contextId: ctxId, awaitPromise: true, returnByValue: true }); return r.result.value; };
  const ui = () => page.evaluate(() => { const r = document.getElementById('yl-host').shadowRoot; const g = i => r.getElementById(i);
    return { st: g('st').textContent, dt: g('dt').textContent, cd: g('cd').textContent, ll: g('ll').textContent, ms: g('ms').textContent, go: g('go').disabled, cx: g('cx').disabled, tryHidden: g('try').hidden, tc: !g('tc').hidden, tm: g('tm').value, pr: g('pr').value, min: g('box').classList.contains('min') }; });
  const type = (id, v) => page.evaluate((id, v) => { const e = document.getElementById('yl-host').shadowRoot.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, id, v);
  const click = id => page.evaluate(id => document.getElementById('yl-host').shadowRoot.getElementById(id).click(), id);
  const job = () => iso(`chrome.storage.local.get('job').then(r => r.job || null)`);
  return { page, loads, iso, ui, type, click, job, sent, konsol };
}

let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; log((ok ? 'PASS' : 'FAIL') + '  ' + name, extra); };
async function done(browser, konsol) {
  if (konsol) check('konsolda beklenmeyen hata yok', konsol.length === 0, konsol.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `\n${failed} doğrulama BAŞARISIZ` : '\nTüm doğrulamalar geçti');
  process.exit(failed ? 1 : 0);
}
module.exports = { launch, openChat, sleep, log, check, done, hhmm };
