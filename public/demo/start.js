/* /demo/start.js (1/1/2027, Nico: «per tutti i 3D farei girare lo schermo come quelli che ci sono già, e schermo intero automatico
   prima di farlo partire»). One way in for every interactive 3D:
   - a phone held upright: «Turn your phone». As soon as it is turned the 3D begins by itself, with nothing to press (2/1/2027,
     Nico: «appena giravi si metteva in automatico a schermo intero»). On iPhone the bars of Safari fold away with the turn
     because fullscreen.js makes the page taller: every demo must load it. On Android «Start» goes full screen and turns the
     picture, and without it the first tap does (fullscreen.js);
   - a computer or a tablet: one button, «Start», that goes full screen: browsers open it only after a touch.
   While it waits, the 3D loads behind it. It lives in a shadow root, so the styles of a demo never touch it.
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
  var css = ':host{all:initial;position:fixed!important;left:0!important;top:0!important;width:100vw!important;margin:0!important;padding:0!important;border:0!important;max-width:none!important;border-radius:0!important;box-sizing:border-box;height:100vh!important;height:100lvh!important;z-index:2147483400;display:grid;place-items:center;background:rgba(12,10,8,.34);-webkit-backdrop-filter:blur(13px) saturate(120%);backdrop-filter:blur(13px) saturate(120%);color:#fff;text-align:center;font-family:"SF Pro Display",SFP,-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;letter-spacing:-.02em;transition:opacity .5s ease;cursor:default;-webkit-user-select:none;user-select:none}' +
    ':host(.via){opacity:0;pointer-events:none}:host([hidden]){display:none!important}' +
    '.su0{display:grid;justify-items:center;width:100%;height:100vh;height:100dvh;align-content:center}' +
    'button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.vai{display:flex;align-items:center;gap:13px;height:68px;padding:0 34px 0 28px;border-radius:24px;background:#fff;color:#14110c;font-size:22px;font-weight:600;box-shadow:0 26px 60px -22px rgba(0,0,0,.6);transition:transform .35s cubic-bezier(.2,.9,.2,1)}' +
    '.vai svg{width:22px;height:22px;display:block}.vai:active{transform:scale(.96)}@media(hover:hover){.vai:hover{transform:scale(1.035)}}' +
    '.vai:focus-visible{outline:2px solid #fff;outline-offset:4px}' +
    'small{display:block;margin-top:16px;font-size:15px;font-weight:500;letter-spacing:-.01em;color:rgba(255,255,255,.86);text-shadow:0 1px 12px rgba(0,0,0,.5)}' +
    '.gira{display:none}:host(.su) .gira{display:grid;justify-items:center}:host(.su) .ori{display:none}' +
    '.gira i{display:block;width:50px;height:86px;margin-bottom:30px;border:2.5px solid #fff;border-radius:13px;animation:ogot 2.4s cubic-bezier(.6,0,.2,1) infinite}' +
    '.gira b{font-size:30px;font-weight:600;letter-spacing:-.04em}.gira .vai{margin-top:28px;height:60px;font-size:19px}' +
    '.cosi{margin-top:22px;padding:12px;font-size:16px;font-weight:500;color:rgba(255,255,255,.85);text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}' +
    '@keyframes ogot{0%,18%{transform:rotate(0)}52%,82%{transform:rotate(-90deg)}100%{transform:rotate(0)}}@media(prefers-reduced-motion:reduce){.gira i{animation:none;transform:rotate(-90deg)}}' +
    '@media(max-height:480px) and (orientation:landscape){.vai{height:58px;font-size:20px;border-radius:21px}}';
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
    if (phone && !up) st.on = true; // turned: it goes, by itself
    el.classList.toggle('su', up);
    var cover = up || !st.on;
    if (cover) { el.hidden = false; el.classList.remove('via'); } else if (!el.hidden) { el.classList.add('via'); setTimeout(function () { if (el.classList.contains('via')) el.hidden = true; }, 520); }
    return cover;
  }
  function add() {
    el = document.createElement('div'); el.className = 'ogo'; el.dir = lang === 'ar' ? 'rtl' : 'ltr';
    var sh = el.attachShadow({ mode: 'open' });
    sh.innerHTML = '<style>' + css + '</style><div class="su0"><div class="ori"><button type="button" class="vai" data-v>' + ICO + S[1] + '</button>' + (api ? '<small>' + S[2] + '</small>' : '') + '</div>' +
      '<div class="gira"><i></i><b>' + S[0] + '</b>' + (api ? '<button type="button" class="vai" data-v>' + ICO + S[1] + '</button>' : '') + (upright ? '<button type="button" class="cosi" data-c>' + S[3] + '</button>' : '') + '</div></div>';
    document.body.appendChild(el);
    sh.addEventListener('click', function (e) {
      var v = e.target.closest('[data-v]'), k = e.target.closest('[data-c]');
      if (k) { free = true; return begin(e); }
      if (v || !vert()) begin(e);
    });
    ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'wheel', 'keydown'].forEach(function (n) { el.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
    var was = vert() || !phone, upd = function () { var c = look(); if (was && !c && st.on) dispatchEvent(new Event('omnya:start')); was = c; };
    addEventListener('resize', upd); addEventListener('orientationchange', function () { setTimeout(upd, 300); });
    if (!look()) dispatchEvent(new Event('omnya:start')); var b = sh.querySelector('.ori [data-v]'); if (!phone && b) b.focus({ preventScroll: true });
  }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
