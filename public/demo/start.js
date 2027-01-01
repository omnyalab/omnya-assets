/* /demo/start.js (1/1/2027, Nico: «per tutti i 3D farei girare lo schermo come quelli che ci sono già, e schermo intero automatico
   prima di farlo partire»). One way in for every interactive 3D:
   - a phone held upright: «Turn your phone», like the demos that already had it;
   - then one button, «Start»: the page goes full screen and the 3D begins. Browsers open the full screen only after a touch.
     On iPhone Apple keeps it for videos only: there the 3D fills the page and fullscreen.js folds the bars away.
   While the button waits, the 3D loads behind it.
   <script src="/demo/start.js"></script> first thing in <body>.
   data-portrait="ok": the 3D works upright too, so a small link lets you go on without turning the phone.
   When it begins: event «omnya:start» on window. Nothing is stored, nothing is sent. */
(function () {
  if (window.__omnyaStart || window.top !== window.self) return;
  var me = document.currentScript, upright = !!(me && me.getAttribute('data-portrait') === 'ok');
  var ua = navigator.userAgent, root = document.documentElement, lang = (root.lang || '').slice(0, 2);
  var phone = /iPhone|Android.+Mobile/i.test(ua) || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600);
  var app = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  var api = !app && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) && !!(root.requestFullscreen || root.webkitRequestFullscreen);
  var S = { it: ['Gira il telefono', 'Inizia', 'Si apre a schermo intero', 'Continua così'], ar: ['أدر هاتفك', 'ابدأ', 'يفتح بملء الشاشة', 'تابع هكذا'] }[lang] || ['Turn your phone', 'Start', 'It opens full screen', 'Continue like this'];
  var st = window.__omnyaStart = { on: false }, free = false;
  var css = '.ogo{position:fixed;inset:0;height:100vh;height:100lvh;z-index:2147483400;display:grid;place-items:center;background:rgba(12,10,8,.34);-webkit-backdrop-filter:blur(13px) saturate(120%);backdrop-filter:blur(13px) saturate(120%);color:#fff;text-align:center;font-family:"SF Pro Display",SFP,-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;letter-spacing:-.02em;transition:opacity .5s ease;cursor:default;-webkit-user-select:none;user-select:none}' +
    '.ogo.via{opacity:0;pointer-events:none}.ogo[hidden]{display:none!important}' +
    '.ogo>div{display:grid;justify-items:center;height:100vh;height:100dvh;align-content:center}' +
    '.ogo button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.ogo .vai{display:flex;align-items:center;gap:13px;height:68px;padding:0 34px 0 28px;border-radius:24px;background:#fff;color:#14110c;font-size:22px;font-weight:600;box-shadow:0 26px 60px -22px rgba(0,0,0,.6);transition:transform .35s cubic-bezier(.2,.9,.2,1)}' +
    '.ogo .vai svg{width:22px;height:22px;display:block}.ogo .vai:active{transform:scale(.96)}@media(hover:hover){.ogo .vai:hover{transform:scale(1.035)}}' +
    '.ogo .vai:focus-visible{outline:2px solid #fff;outline-offset:4px}' +
    '.ogo small{display:block;margin-top:16px;font-size:15px;font-weight:500;letter-spacing:-.01em;color:rgba(255,255,255,.86);text-shadow:0 1px 12px rgba(0,0,0,.5)}' +
    '.ogo .tel{display:none}.ogo.su .tel{display:grid;justify-items:center}.ogo.su .ori{display:none}' +
    '.ogo .tel i{display:block;width:50px;height:86px;margin-bottom:30px;border:2.5px solid #fff;border-radius:13px;animation:ogot 2.4s cubic-bezier(.6,0,.2,1) infinite}' +
    '.ogo .tel b{font-size:30px;font-weight:600;letter-spacing:-.04em}.ogo .tel .vai{margin-top:28px;height:60px;font-size:19px}' +
    '.ogo .cosi{margin-top:22px;padding:12px;font-size:16px;font-weight:500;color:rgba(255,255,255,.85);text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}' +
    '@keyframes ogot{0%,18%{transform:rotate(0)}52%,82%{transform:rotate(-90deg)}100%{transform:rotate(0)}}@media(prefers-reduced-motion:reduce){.ogo .tel i{animation:none;transform:rotate(-90deg)}}' +
    '@media(max-height:480px) and (orientation:landscape){.ogo .vai{height:58px;font-size:20px;border-radius:21px}}';
  var ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>';
  var el, vert = function () { return phone && innerHeight > innerWidth; }, full = function () { return document.fullscreenElement || document.webkitFullscreenElement; };
  function screenOn() {
    if (!api || full() || (phone && window.__omnyaFs)) return;   // on Android phones fullscreen.js already does it with the same touch
    var p; try { p = root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen(); } catch (e) { return; }
    Promise.resolve(p).then(function () { if (phone && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); }).catch(function () {});
  }
  function begin(e) {
    if (e) { e.preventDefault(); }
    screenOn(); st.on = true;
    if (!look()) dispatchEvent(new Event('omnya:start'));
  }
  // what to show now: nothing, the phone to turn, or the button. Returns true while something covers the 3D
  function look() {
    var up = vert() && !free;
    el.classList.toggle('su', up);
    var cover = up || !st.on;
    if (cover) { el.hidden = false; el.classList.remove('via'); } else if (!el.hidden) { el.classList.add('via'); setTimeout(function () { if (el.classList.contains('via')) el.hidden = true; }, 520); }
    return cover;
  }
  function add() {
    var c = document.createElement('style'); c.textContent = css; document.head.appendChild(c);
    el = document.createElement('div'); el.className = 'ogo'; el.dir = lang === 'ar' ? 'rtl' : 'ltr';
    el.innerHTML = '<div><div class="ori"><button type="button" class="vai" data-v>' + ICO + S[1] + '</button>' + (api ? '<small>' + S[2] + '</small>' : '') + '</div>' +
      '<div class="tel"><i></i><b>' + S[0] + '</b>' + (api ? '<button type="button" class="vai" data-v>' + ICO + S[1] + '</button>' : '') + (upright ? '<button type="button" class="cosi" data-c>' + S[3] + '</button>' : '') + '</div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var v = e.target.closest('[data-v]'), k = e.target.closest('[data-c]');
      if (k) { free = true; return begin(e); }
      if (v || !vert()) begin(e);
    });
    ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'wheel', 'keydown'].forEach(function (n) { el.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
    var was = true, upd = function () { var c = look(); if (was && !c && st.on) dispatchEvent(new Event('omnya:start')); was = c; };
    addEventListener('resize', upd); addEventListener('orientationchange', function () { setTimeout(upd, 300); });
    look(); var b = el.querySelector('.ori [data-v]'); if (!phone && b) b.focus({ preventScroll: true });
  }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
