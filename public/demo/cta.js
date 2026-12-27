/* /demo/cta.js (10/11, Nico): the demos collect contacts.
   1. A discreet fixed label, "Get this for your project", that opens WhatsApp with the message already written.
   2. After 10 seconds on Burj Al Waha or 20 seconds elsewhere, once per visit, a small card with the pilot offer (your building, one floor
      clickable, in 7 days, €490, fully credited if you go ahead within 30 days) and its own WhatsApp button; it closes
      with the ×, and then the label is back.
   One file for every demo (the English pages load it, the Italian ones are made from them by scripts/make-demo-it.py
   and read the words from the page language). No cookies and nothing sent anywhere: sessionStorage only remembers
   that the card was already shown in this visit. */
(function () {
  if (window.__omnyaDemoCta) return;
  window.__omnyaDemoCta = true;
  var it = (document.documentElement.lang || '').slice(0, 2) === 'it';
  var WA = 'https://wa.me/393792220465?text=';
  var S = it
    ? {
        label: 'Lo voglio per il mio progetto',
        msg: '',
        kick: 'Offerta lancio',
        title: 'Lo vuoi per il tuo progetto?',
        price: '490 €',
        note: 'per partire da un piano o da una stanza, e li scaliamo dal prezzo se vai avanti',
        noteShort: 'per partire da un piano',
        btn: 'Scrivici su WhatsApp',
        pilot: '',
        close: 'Chiudi',
      }
    : {
        label: 'Get this for your project',
        msg: '',
        kick: 'Launch offer',
        title: 'Want this for your project?',
        price: '€490',
        note: 'to start with one floor or one room, and we take it off the price if you go on',
        noteShort: 'to start with one floor',
        btn: 'Ask on WhatsApp',
        pilot: '',
        close: 'Close',
      };
  // 10/12 (Nico: «che senso ha "Project" davanti?»): the message is the visitor's own first line, so it reads like a person
  // wrote it and it names the 3D they just tried (49 chats in a row said only «I saw the demo»: nobody knew which one).
  var NAMES = {
    'burj-al-waha': 'Burj Al Waha', 'alta-selva': 'Alta Selva', 'marina-wave': 'Marina Wave', 'casa-cresta': 'Casa Cresta',
    'aether': 'Æther', 'burj-al-ballur': 'Burj Al Ballur', 'choose-your-floor': 'SAMAR', 'dg-tower-dubai': 'Trump Tower Dubai',
    'choose-your-seat': it ? 'lo stadio' : 'the stadium', 'choose-your-view': it ? 'le tre torri' : 'the three towers',
    'hold-to-build': it ? 'la casa nel bosco' : 'the house in the woods'
  };
  var slug = (location.pathname.match(/\/demo\/([^/]+)/) || [])[1];
  var demo = NAMES[slug];
  S.msg = it
    ? 'Ciao! Ho appena provato ' + (demo ? demo + ' in 3D' : 'la vostra demo 3D') + ' sul vostro sito e ne vorrei uno così per il mio progetto.'
    : 'Hi! I just tried ' + (demo ? demo + ' in 3D' : 'your 3D demo') + ' on your site and I’d love one like it for my project.';
  S.pilot = it
    ? 'Ciao! Ho appena provato ' + (demo ? demo + ' in 3D' : 'la vostra demo 3D') + ' sul vostro sito. Vorrei partire da un piano del mio progetto, come funziona?'
    : 'Hi! I just tried ' + (demo ? demo + ' in 3D' : 'your 3D demo') + ' on your site. I’d like to start with one floor of my project, how does it work?';
  var ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.26 8.26 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.23 8.24Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z"/></svg>';
  var css =
    '.oc{position:fixed;z-index:2147483000;right:max(14px,env(safe-area-inset-right,0px));bottom:max(14px,env(safe-area-inset-bottom,0px));display:grid;justify-items:end;gap:10px;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;pointer-events:none;max-width:calc(100vw - 28px)}' +
    '.oc *{box-sizing:border-box;margin:0}' +
    '.oc.oc--left{right:auto;left:max(14px,env(safe-area-inset-left,0px));justify-items:start}' +
    '.oc a,.oc button{pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.oc-l{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 18px 0 14px;border-radius:999px;background:#0a84ff;border:0;color:#fff;text-decoration:none;font-size:15px;font-weight:600;letter-spacing:-.01em;line-height:1;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,.22);opacity:0;transform:translateY(6px);transition:opacity .5s ease,transform .5s ease,background .2s}' +
    '.oc-l svg{color:#fff;flex:none}' +
    '.oc.on .oc-l{opacity:1;transform:none}' +
    '.oc.card .oc-l{display:none}' +
    '@media (hover:hover){.oc-l:hover{background:#2a95ff}}' +
    '.oc-c{pointer-events:auto;position:relative;width:300px;max-width:100%;padding:18px;border-radius:24px;background:rgba(18,24,32,.36);border:0;color:#fff;text-align:left;-webkit-backdrop-filter:blur(28px) saturate(180%);backdrop-filter:blur(28px) saturate(180%);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.45),inset 0 1px 1px rgba(255,255,255,.35),0 18px 44px -18px rgba(0,0,0,.55);animation:ocin .5s cubic-bezier(.16,1,.3,1) both}' +
    '@keyframes ocin{from{opacity:0;transform:translateY(14px)}}' +
    '.oc-k{font-size:11px;font-weight:700;letter-spacing:.14em;line-height:1;text-transform:uppercase;color:rgba(255,255,255,.72)}' +
    '.oc-t{margin-top:10px;padding-right:30px;font-size:21px;font-weight:600;line-height:1.14;letter-spacing:-.02em;text-wrap:balance}' +
    '.oc-p{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:12px;margin-top:14px}' +
    '.oc-p b{font-size:30px;font-weight:700;letter-spacing:-.03em;line-height:1;white-space:nowrap}' +
    '.oc-p span{font-size:13px;line-height:1.32;color:rgba(255,255,255,.86);text-wrap:pretty}.oc-p i{font-style:normal}.oc-ns{display:none}' +
    '.oc-b{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;margin-top:16px;border-radius:999px;background:#0a84ff;color:#fff;text-decoration:none;font-size:15px;font-weight:600;letter-spacing:-.01em;line-height:1;box-shadow:0 6px 20px rgba(0,0,0,.22)}' +
    '.oc-b svg{color:#fff}' +
    '.oc-x{position:absolute;top:10px;right:10px;width:30px;height:30px;border:0;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font:400 20px/1 -apple-system,sans-serif}' +
    // a phone held in landscape (both demos ask for it): the card is a low bar along the bottom, so it never covers the floor panel
    '@media (max-height:480px) and (min-width:560px){.oc-c{width:auto;max-width:min(640px,100%);display:grid;grid-template-columns:1fr auto auto;grid-template-areas:"t b x" "p b x";align-items:center;gap:1px 12px;padding:9px 9px 9px 16px;border-radius:18px}.oc-k{display:none}.oc-t{grid-area:t;margin:0;padding:0;font-size:14.5px;line-height:1.2}.oc-p{grid-area:p;margin:0;gap:6px}.oc-p b{font-size:13px;letter-spacing:0}.oc-p span{font-size:12px}.oc-b{grid-area:b;margin:0;min-height:38px;padding:0 14px;font-size:13px;white-space:nowrap}.oc-x{grid-area:x;position:static}.oc-nl{display:none}.oc-ns{display:inline}.oc--left .oc-c{max-width:min(520px,calc(100vw - 310px))}}' +
    // a small phone in landscape (667 wide): narrower still, the WhatsApp button is its icon alone, so the bar stays clear of the floor panel
    '@media (max-height:480px) and (min-width:560px) and (max-width:760px){.oc-c{max-width:380px}.oc-b{width:40px;min-height:40px;padding:0}.oc-b span{display:none}.oc-b svg{width:20px;height:20px}}' +
    '@media (prefers-reduced-motion:reduce){.oc-l{transition:none}.oc-c{animation:none}}';
  // Burj Al Waha only. Match the December window in Base.astro and the pilot in Pricing.astro.
  var burj = slug === 'burj-al-waha';
  if (burj) {
    css += `
      .oc-sale { grid-template-columns: 1fr; gap: 8px; }
      .oc-p .oc-price { color: inherit; display: flex; align-items: center; gap: 9px; white-space: nowrap; }
      .oc-price s { opacity: .75; font-size: 16px; }
      .oc-price em {
        font: 600 11px -apple-system, sans-serif;
        letter-spacing: -.02em;
        color: #49300b;
        background: linear-gradient(110deg, #f9e6b7, #e9bd73);
        padding: 5px 8px;
        border-radius: 20px;
      }
      @media (max-height: 480px) and (min-width: 560px) {
        .oc-sale { gap: 2px; }
        .oc-price { gap: 7px; }
        .oc-price b { font-size: 20px; }
        .oc-price s { font-size: 13px; }
        .oc-price em { font-size: 10px; padding: 3px 6px; }
      }
    `;
  }
  var start = function () {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    var box = document.createElement('div');
    box.className = 'oc';
    // 10/11 (Nico): the demo's own "Register interest" button is gone; in its place, same spot and same blue,
    // the WhatsApp label. A demo without that button gets the label at the bottom right
    var reg = document.querySelector('button.register');
    if (reg) {
      reg.innerHTML = ICON + '<span>' + S.label + '</span>';
      reg.setAttribute('aria-label', S.label);
      reg.addEventListener('click', function (e) { e.stopPropagation(); window.open(WA + encodeURIComponent(S.msg), '_blank', 'noopener'); });
      box.classList.add('oc--left'); // this demo keeps its floor panel on the right: the offer card stays clear of it, on the left
    } else {
      box.innerHTML = '<a class="oc-l" href="' + WA + encodeURIComponent(S.msg) + '" target="_blank" rel="noopener">' + ICON + '<span>' + S.label + '</span></a>';
    }
    document.body.appendChild(box);
    // a tap on the label or the card is not a tap on the demo under it
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'wheel'].forEach(function (ev) {
      box.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });
    setTimeout(function () { box.classList.add('on'); }, 1200);
    var KEY = 'omnya-demo-pilot';
    var seen = false;
    try { seen = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
    // 27/12 (Nico): ?presentation is the link for partners who show the demo to their own client: no offer card, no price
    if (/[?&]presentation\b/.test(location.search)) return;
    if (seen) return;
    setTimeout(function () {
      try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
      var c = document.createElement('div');
      c.className = 'oc-c';
      c.setAttribute('role', 'dialog');
      c.setAttribute('aria-label', S.kick);
      var now = Date.now();
      var christmas = burj && now >= Date.parse('2026-12-01T00:00:00+01:00')
        && now < Date.parse('2026-12-31T23:59:59+01:00');
      var price = '<b>' + S.price + '</b>';
      if (christmas) {
        price = '<span class="oc-price"><s>' + S.price + '</s><b>' + (it ? '340 €' : '€340') +
          '</b><em>Christmas Offer</em></span>';
      }
      var shortNote = burj ? S.kick : S.noteShort;
      c.innerHTML =
        '<button type="button" class="oc-x" aria-label="' + S.close + '">×</button>' +
        '<p class="oc-k">' + S.kick + '</p><p class="oc-t">' + S.title + '</p>' +
        '<p class="oc-p' + (christmas ? ' oc-sale' : '') + '">' + price +
          '<span><i class="oc-nl">' + S.note + '</i><i class="oc-ns">' + shortNote + '</i></span></p>' +
        '<a class="oc-b" href="' + WA + encodeURIComponent(S.pilot) + '" target="_blank" rel="noopener" aria-label="' + S.btn + '">' + ICON + '<span>' + S.btn + '</span></a>';
      box.insertBefore(c, box.firstChild);
      box.classList.add('card');
      c.querySelector('.oc-x').addEventListener('click', function () { c.remove(); box.classList.remove('card'); });
    }, burj ? 10000 : 20000);
  };
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
