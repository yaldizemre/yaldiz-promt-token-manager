// Yaldız Promt/Token Manager — YALIN SÜRÜM
// Tek dosya. Arka plan yok, alarm yok, sayfa YENİLEME yok, yeni sekme yok. Yalnızca claude.ai sayfasında çalışır.
// Mantık: Başlat -> (limit varsa ekrandaki yenilenme süresini bekle) -> sohbet kutusu hazır ve limit yok -> yaz -> Enter -> BİR kez gönder.
(function () {
  'use strict';
  try { window.__ylCleanup && window.__ylCleanup(); } catch (e) {}

  // <pure>
  const LIMIT_RE = /(reached|hit)\s+(your\s+)?(usage\s+|message\s+|5.hour\s+)?limit|limit\s+(reached|will reset|resets)|out of (free )?(messages|usage)|usage (is )?paused|free usage[^.\n]{0,80}(reset|renew)|upgrade to (continue|keep)|limit(inize|ine)?\s+(ulaş|dol)|limit\w*\s+doldu|(sınır|limit)\w*[^.\n]{0,60}(sıfırlan|yenil)|sınır\w*\s+(ulaş|dol)|mesaj sınır|duraklatıldı|ücretsiz kullanım\w*[^.\n]{0,80}yenil|(mesaj|kullanım)\w*[^.\n]{0,50}kalmadı|devam etmek için yükselt/i;
  const MON = { oca: 0, şub: 1, mar: 2, nis: 3, may: 4, haz: 5, tem: 6, ağu: 7, eyl: 8, eki: 9, kas: 10, ara: 11, jan: 0, feb: 1, apr: 3, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  function parseDate(w) {
    let m = w.match(/(\d{1,2})\s*(oca|şub|mar|nis|may|haz|tem|ağu|eyl|eki|kas|ara)[a-zçğıöşü]*/i);
    if (m) return { d: +m[1], mo: MON[m[2].toLowerCase()] };
    m = w.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})\b/i);
    if (m) return { d: +m[2], mo: MON[m[1].toLowerCase()] };
    return null;
  }
  function parseWin(w) {
    const now = Date.now();
    let m = w.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
    if (!m) m = w.match(/\b(\d{1,2}):(\d{2})\b/);
    if (m) {
      let h = +m[1]; const mi = +(m[2] || 0), ap = m[3] && m[3].toLowerCase();
      if (ap === 'pm' && h < 12) h += 12;
      if (ap === 'am' && h === 12) h = 0;
      if (h > 23 || mi > 59) return null;
      const dt = parseDate(w), d = new Date();
      if (dt) {                                   // "6 Kas saat 03:30" / "Nov 6 at 3:30 AM"
        d.setMonth(dt.mo, dt.d); d.setHours(h, mi, 0, 0);
        if (d.getTime() < now - 12 * 3600e3) d.setFullYear(d.getFullYear() + 1);
      } else {
        d.setHours(h, mi, 0, 0);
        if (d.getTime() <= now) d.setDate(d.getDate() + 1);
        if (/yarın|tomorrow/i.test(w) && d.toDateString() === new Date().toDateString()) d.setDate(d.getDate() + 1);   // "yarın 03:30"
      }
      return d.getTime();
    }
    const hh = w.match(/(\d+)\s*(?:hours?|hrs?|h|saat)\b/i), mm = w.match(/(\d+)\s*(?:minutes?|mins?|m|dk|dakika)\b/i);
    if (hh || mm) return now + ((hh ? +hh[1] : 0) * 60 + (mm ? +mm[1] : 0)) * 60000;
    return null;
  }
  // Limit uyarısındaki yenilenme zamanını bulur: anahtar kelimenin yanındaki saat; yoksa uyarı metnindeki ilk saat
  function detectIn(t) {
    const re = /reset|sıfırlan|yenil|try again|tekrar dene|tekrar kullan|available (again|at)/gi;
    let k;
    while ((k = re.exec(t))) {
      const when = parseWin(t.slice(k.index, k.index + 80)) || parseWin(t.slice(Math.max(0, k.index - 60), k.index));
      if (when) return { when, snippet: t.slice(Math.max(0, k.index - 40), k.index + 80) };
    }
    if (LIMIT_RE.test(t)) { const when = parseWin(t); if (when) return { when, snippet: t.slice(0, 140) }; }
    return { when: null, snippet: '' };
  }
  // "HH:MM" -> en yakın gelecek an (geçtiyse yarın)
  function nextAt(time) {
    const [h, m] = time.split(':').map(Number); const d = new Date(); d.setHours(h, m, 0, 0);
    if (d.getTime() <= Date.now() + 1000) d.setDate(d.getDate() + 1);
    return d.getTime();
  }
  // </pure>

  const S = chrome.storage.local;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const pad = n => String(n).padStart(2, '0');
  const hm = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const clock = ms => { const s = Math.max(0, Math.round(ms / 1000)); return s >= 3600 ? pad(s / 3600 | 0) + ':' + pad(s % 3600 / 60 | 0) + ':' + pad(s % 60) : pad(s / 60 | 0) + ':' + pad(s % 60); };
  const PRESETS = ['Devam', 'Devam et', 'Sırayla devam et', 'Kaldığın yerden devam et', 'Fayda çok / Efor az devam et'];

  // ---------- sayfa (Claude) ----------
  const visible = e => !!e && e.getClientRects().length > 0;   // görünmeyen (display:none) öğelerin metni sayılmaz
  const findInput = () => document.querySelector('div.ProseMirror[contenteditable="true"]') || document.querySelector('div[contenteditable="true"][role="textbox"]');
  const findSend = () => document.querySelector('button[aria-label*="Send" i]:not([disabled])') || document.querySelector('button[aria-label*="Gönder" i]:not([disabled])');
  const isBusy = () => !!document.querySelector('button[aria-label*="Stop" i],button[aria-label*="Durdur" i],[data-testid="stop-button"]');
  const textOf = el => String((el && (el.value ?? el.innerText)) || '').trim();
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim();
  function setText(el, text) {
    el.focus();
    document.execCommand('selectAll', false);
    document.execCommand('insertText', false, text);
  }
  function pressEnter(el) {
    el.focus();
    for (const type of ['keydown', 'keypress', 'keyup'])
      el.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
  }
  // Limit dolunca Claude mesaj kutusunu "…mesaj hakkınız kalmadı [Yükselt]" çubuğuyla değiştirir: "Yükselt/Devam et" düğmelerinin küçük üst kutularında limit ifadesi ara
  function anchorTexts() {
    const out = [];
    for (const b of document.querySelectorAll('button,a,[role="button"]')) {
      const tx = (b.textContent || '').trim();
      if (!visible(b) || !tx || tx.length > 24 || !/^(pro['’]?ya yükselt|yükselt|upgrade( to pro)?|devam et|continue)$/i.test(tx)) continue;
      let e = b;
      for (let i = 0; i < 6 && e.parentElement; i++) {
        e = e.parentElement;
        if (!visible(e)) break;
        const t = e.innerText || '';
        if (t.length > 700) break;
        if (LIMIT_RE.test(t)) { out.push(t); break; }
      }
    }
    return out;
  }
  // Konuşma mesajlarını taramamak için yalnızca uyarı/dialog alanları, düğme çevresindeki uyarı kutuları ve mesaj kutusunun çevresi
  function scopeText() {
    const parts = [...document.querySelectorAll('[role="alert"],[role="status"],[role="dialog"],[role="alertdialog"],[aria-modal="true"],[class*="banner" i]')].filter(visible).map(e => e.innerText || '');
    const inp = findInput();
    let a = inp;
    for (let i = 0; i < 3 && a?.parentElement; i++) a = a.parentElement;
    if (a) { const own = textOf(inp); let t = a.innerText || ''; if (own) t = t.split(own).join(''); parts.push(t); }
    return parts.concat(anchorTexts()).join('\n');
  }
  const isLimited = () => LIMIT_RE.test(scopeText());

  // ---------- durum ----------
  const TAB = (() => { try { let t = sessionStorage.getItem('yl-tab'); if (!t) { t = Math.random().toString(36).slice(2); sessionStorage.setItem('yl-tab', t); } return t; } catch (e) { return Math.random().toString(36).slice(2); } })();
  let job = null, last = null, working = false, view = { t: 'Hazır', d: '', cls: 'g', cd: null }, flashMsg = '', flashAt = 0, idleAt = 0;
  const setView = (t, d, cls, cd) => { view = { t, d: d || '', cls: cls || 'b', cd: cd || null }; };
  const save = () => S.set({ job });
  const flash = m => { flashMsg = m; flashAt = Date.now(); };

  async function finish(ok, msg) {
    job = null; last = { ok, msg, at: Date.now() };
    await S.remove('job'); await S.set({ last });
    setView(ok ? 'Gönderildi ✓' : 'Gönderilemedi', msg, ok ? 'g' : 'r');
    idleAt = Date.now() + 8000;
  }

  // Yaz -> Enter -> kutunun boşalmasını bekle -> (gerekirse düğmeye BİR kez bas). Gönderildikten sonra ASLA tekrar gönderilmez.
  async function doSend(el) {
    const j = job;
    j.sending = true; await save();
    setView('Yazılıyor', 'prompt yazılıyor…', 'b');
    setText(el, j.prompt);
    await sleep(500);
    if (job !== j) return;
    setView('Enter', 'Enter gönderiliyor…', 'b');
    pressEnter(el);
    const np = norm(j.prompt);
    const still = () => { const cur = norm(textOf(findInput() || el)); return !!cur && (cur === np || np.startsWith(cur.slice(0, 30)) || cur.startsWith(np.slice(0, 30))); };
    for (let i = 0; i < 8 && still(); i++) await sleep(500);
    if (still()) { findSend()?.click(); for (let i = 0; i < 6 && still(); i++) await sleep(500); }
    if (still()) return finish(false, 'Enter ve gönder düğmesi işe yaramadı. Tekrar gönderilmedi; sohbet kutusunu kontrol et.');
    j.sent = true; await save();
    // yanıt bitene kadar bekle (en çok 10 dk); iptal edilirse bırak
    const t0 = Date.now();
    setView('Yanıt', 'yanıt bekleniyor…', 'b');
    await sleep(6000);
    for (let i = 0; i < 600 && isBusy() && job === j; i++) await sleep(1000);
    if (job !== j) return;
    return finish(true, 'Gönderildi, yanıt bitti (' + clock(Date.now() - t0) + ').');
  }

  async function step() {
    if (working) return;
    working = true;
    try {
      if (!job) {
        if (Date.now() < idleAt) return;                       // sonuç mesajı kısa süre görünsün
        const t = $('#tm') && $('#tm').value;
        if (t) setView('Hazır', 'Saat ayarlı: ' + t + ' · Başlat hemen DEĞİL, o saatte gönderir.', 'y');
        else setView('Hazır', isLimited() ? 'Limit dolu: Başlat, yenilenince gönderir.' : 'Limit yok: Başlat hemen gönderir.', isLimited() ? 'r' : 'g');
        return;
      }
      const now = Date.now();
      if (job.tab !== TAB) {
        if (now - (job.hb || 0) > 150000) { job.tab = TAB; job.hb = now; await save(); }   // sahibi sekme kapanmış: devral
        else { setView('Çalışıyor', 'Başka bir Claude sekmesinde çalışıyor. İptal her sekmeden yapılır.', 'y'); return; }
      }
      if (now - (job.hbSaved || 0) > 15000) { job.hb = now; job.hbSaved = now; save(); }   // "sekme yaşıyor" işareti
      if (job.sent) return finish(true, 'Gönderildi (yanıt beklenirken sayfa yenilenmişti).');
      if (job.sending) return finish(false, 'Gönderim yarıda kesildi. Tekrar gönderilmedi; sohbeti kontrol et.');
      if (!job.force) {
        if (!job.at && now - job.created < 2500) { setView('Hazırlanıyor', '', 'b'); return; }   // sayfa/uyarılar otursun
        if (job.at && now < job.at) { setView('Zamanlandı', hm(job.at) + "'de gönderilecek (hemen değil)", 'y', job.at); return; }
        if (job.at && !job.wait) job.wait = job.at;
        if (isLimited()) {
          if (!job.wait) { const w = detectIn(scopeText()).when; if (w && w > now) { job.wait = w; save(); } }   // süre bir kez okunur (göreli süreler kaymasın)
          const past = job.wait && now > job.wait + 8000;
          if (!past) { setView('Limit dolu', job.wait ? hm(job.wait) + "'de gönderilecek" : 'yenilenme süresi okunamadı; limit kalkınca gönderilecek', 'r', job.wait); return; }
        }
      }
      const el = findInput();
      if (!el) {
        const late = job.wait && now - job.wait > 120000;
        setView('Bekliyor', late ? 'Yenilenme saati geçti ama sohbet kutusu yok. Sayfayı kendin yenile; yenileyince kaldığı yerden devam eder.' : 'Sohbet kutusu yok (limit ya da sayfa yükleniyor); gelince gönderilecek.', 'y');
        return;
      }
      if (isBusy()) { setView('Bekliyor', 'önceki yanıt bitiyor…', 'y'); return; }
      await doSend(el);
    } catch (e) {
      setView('Hata', String(e && e.message || e).slice(0, 120), 'r');
    } finally { working = false; }
  }

  // ---------- arayüz ----------
  const host = document.createElement('div');
  host.id = 'yl-host';
  host.style.cssText = 'position:fixed;z-index:2147483647;right:16px;bottom:16px';
  const sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = `<style>
  *{box-sizing:border-box}
  .box{width:300px;color:#e8ecf6;font:12.5px/1.4 "Segoe UI",system-ui,sans-serif;border:1px solid #d4af3766;border-radius:14px;overflow:hidden;box-shadow:0 12px 34px #000a;
    background:linear-gradient(rgba(212,175,55,.05) 1px,transparent 1px) 0 0/18px 18px,linear-gradient(90deg,rgba(212,175,55,.05) 1px,transparent 1px) 0 0/18px 18px,linear-gradient(180deg,#0d1634,#070d20)}
  .hd{display:flex;align-items:center;gap:8px;padding:8px 10px;cursor:move;border-bottom:1px solid #d4af3744;background:#0a122899;user-select:none}
  .tt{font-weight:800;font-size:11.5px;white-space:nowrap;background:linear-gradient(135deg,#f8e8a0,#d4af37 45%,#a67c00 70%,#f3d77a);-webkit-background-clip:text;background-clip:text;color:transparent}
  .ms{display:none;flex:1;min-width:0;text-align:right;font-size:11px;color:#93a0c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .m{cursor:pointer;padding:0 5px;color:#93a0c0;font-size:15px}
  .bd{padding:10px}.min .bd{display:none}.min .ms{display:block}.tt{flex:1}.min .tt{flex:0 0 auto}
  .state{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
  .st{font-weight:800;font-size:16px}.st.g{color:#34d399}.st.r{color:#f87171}.st.b{color:#60a5fa}.st.y{color:#fbbf24}
  .cd{font:800 18px ui-monospace,Consolas,monospace;color:#f3d77a}
  .dt{color:#c8d1ea;margin:2px 0 8px;min-height:17px}
  .chips{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:7px}
  .chips button{padding:3px 9px;border:1px solid #d4af3766;border-radius:99px;background:#0e1736;color:#f3e4a6;font:inherit;font-size:11.5px;cursor:pointer}
  .chips button:hover{background:#d4af37;color:#1a1400}
  textarea,input[type=time]{width:100%;background:#0a1330;color:#e8ecf6;border:1px solid #2a3558;border-radius:8px;padding:7px 9px;font:inherit;outline:none}
  textarea{height:64px;resize:vertical}textarea:focus,input:focus{border-color:#d4af37}
  .row{display:flex;gap:6px;align-items:center;margin-top:7px}.row label{flex:0 0 auto;color:#93a0c0;font-size:11px}.row input{flex:1}
  .row2{display:flex;gap:6px;margin-top:9px}
  .b{flex:1;padding:7px 8px;border:1px solid #2a3558;border-radius:8px;background:#18244e;color:#e8ecf6;font:inherit;font-weight:700;cursor:pointer}
  .b:hover{background:#21306a}.b.g{border:0;color:#1a1400;background:linear-gradient(135deg,#f8e8a0,#d4af37 45%,#a67c00)}.b.d{color:#fecaca}.b.s{flex:0 0 auto}
  [hidden]{display:none!important}
  .ll{margin-top:7px;min-height:16px;font-size:11.5px;color:#93a0c0;word-break:break-word}.ll.ok{color:#34d399}.ll.bad{color:#f87171}.ll.fl{color:#fbbf24}
  </style>
  <div class="box" id="box"><div class="hd" id="hd"><span class="tt">Yaldız Promt/Token Manager</span><span class="ms" id="ms"></span><span class="m" id="min" title="Küçült / aç">–</span></div>
  <div class="bd">
    <div class="state"><div class="st g" id="st">Hazır</div><div class="cd" id="cd"></div></div>
    <div class="dt" id="dt"></div>
    <div class="chips" id="chips"></div>
    <textarea id="pr" placeholder="Gönderilecek prompt (ya da yukarıdan hazır mesaj seç)"></textarea>
    <div class="row"><label>Saat (isteğe bağlı)</label><input type="time" id="tm"><button class="b s" id="tc" hidden>Temizle</button></div>
    <div class="row2"><button class="b g" id="go">Başlat</button><button class="b" id="try" hidden title="Limit/saat beklemesini atla, şimdi dene">Şimdi dene</button><button class="b d" id="cx">İptal</button></div>
    <div class="ll" id="ll"></div>
  </div></div>`;
  const $ = s => sh.querySelector(s);
  document.documentElement.appendChild(host);
  // Claude'un klavye kısayolları bizim kutuda yazarken tetiklenmesin
  for (const ev of ['keydown', 'keyup', 'keypress']) sh.addEventListener(ev, e => e.stopPropagation());

  PRESETS.forEach(p => { const b = document.createElement('button'); b.textContent = p; b.onclick = () => { $('#pr').value = p; S.set({ prompt: p }); }; $('#chips').appendChild(b); });
  let pt = 0; $('#pr').oninput = () => { clearTimeout(pt); pt = setTimeout(() => S.set({ prompt: $('#pr').value }), 300); };
  const syncTm = () => { $('#tc').hidden = !$('#tm').value; };
  $('#tm').oninput = $('#tm').onchange = syncTm;
  $('#tc').onclick = () => { $('#tm').value = ''; syncTm(); };

  $('#go').onclick = async () => {
    const prompt = $('#pr').value.trim();
    if (!prompt) return flash('Prompt boş.');
    if (job) return flash(job.tab === TAB ? 'Zaten çalışıyor: önce İptal.' : 'Başka sekmede çalışıyor: önce İptal.');
    const tv = $('#tm').value;
    job = { prompt, at: tv ? nextAt(tv) : null, tab: TAB, created: Date.now(), hb: Date.now() };
    $('#tm').value = ''; syncTm();                              // saat tek kullanımlık: bir sonraki Başlat'a kalmaz
    await save(); step();
  };
  $('#cx').onclick = async () => { if (!job) return; job = null; await S.remove('job'); idleAt = 0; flash('İptal edildi.'); };
  $('#try').onclick = async () => { if (job && job.tab === TAB && !job.sending) { job.force = true; await save(); step(); } };

  // küçült / sürükle
  const box = $('#box');
  $('#min').onclick = e => { e.stopPropagation(); box.classList.toggle('min'); S.set({ min: box.classList.contains('min') }); };
  const hd = $('#hd'); let dx, dy, drag = false;
  hd.onpointerdown = e => { if (e.target.id === 'min') return; drag = true; const r = host.getBoundingClientRect(); dx = e.clientX - r.left; dy = e.clientY - r.top; hd.setPointerCapture(e.pointerId); };
  hd.onpointermove = e => { if (!drag) return; host.style.left = e.clientX - dx + 'px'; host.style.top = e.clientY - dy + 'px'; host.style.right = 'auto'; host.style.bottom = 'auto'; };
  hd.onpointerup = () => { drag = false; };

  function render() {
    $('#st').textContent = view.t; $('#st').className = 'st ' + view.cls;
    $('#dt').textContent = view.d;
    $('#cd').textContent = view.cd ? clock(view.cd - Date.now()) : '';
    $('#ms').textContent = view.t + (view.cd ? ' · ' + clock(view.cd - Date.now()) : '');
    const mine = job && job.tab === TAB;
    $('#go').disabled = !!job; $('#cx').disabled = !job;
    $('#try').hidden = !(mine && !job.sending && !job.sent);
    const ll = $('#ll');
    if (flashMsg && Date.now() - flashAt < 4000) { ll.className = 'll fl'; ll.textContent = flashMsg; }
    else if (last) { ll.className = 'll ' + (last.ok ? 'ok' : 'bad'); ll.textContent = 'Son: ' + (last.ok ? '✓ ' : '✗ ') + hm(last.at) + ' · ' + last.msg; }
    else { ll.className = 'll'; ll.textContent = ''; }
  }

  // ---------- başlangıç / döngü ----------
  const onStore = ch => {
    if (ch.last) last = ch.last.newValue || null;
    if (ch.job) {
      const nv = ch.job.newValue || null;
      if (job && job.tab === TAB && nv && nv.tab === TAB) return;    // kendi yazımımızın yankısı: bellekteki güncel kopyayı bozma
      job = nv;                                                       // başka sekmeden iptal/devralma ya da yeni iş
    }
  };
  chrome.storage.onChanged.addListener(onStore);
  S.get(['job', 'last', 'prompt', 'min']).then(r => {
    job = r.job || null; last = r.last || null;
    if (r.prompt) $('#pr').value = r.prompt;
    if (r.min) box.classList.add('min');
    step();
  });
  const iv = setInterval(() => {
    if (!chrome.runtime?.id) { window.__ylCleanup && window.__ylCleanup(); return; }   // eklenti yenilendi: eski kopya kendini kaldırır
    step(); render();
  }, 1000);
  window.__ylCleanup = () => { try { clearInterval(iv); chrome.storage.onChanged.removeListener(onStore); host.remove(); } catch (e) {} };
})();
