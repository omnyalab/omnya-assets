/* /demo/cta.js (28/12, Nico): one small question in the top right corner of every demo, "Interested in a 3D like this?".
   Nothing opens by itself. A tap opens the card: four taps (who you are, what the project is, a question about that
   project, when), each one written from the answers before it, then €300 taken off the final price and a WhatsApp
   message already written from the answers. Who wants to learn goes to the club instead.
   - One file for every demo, English and Italian (it reads the page language).
   - ?presentation is the link for partners who show a demo to their own client: no card and no price, only the old label.
   - The card finds its own place: it measures the panels of the demo (WATCH) and stays beside them.
   - It lives in a shadow root on <div class="oc">, so the styles of the demos never touch it. The pages know that class:
     some let its clicks through, some hide it while a floor or a room is open on a phone.
   - No cookies, nothing stored, nothing sent anywhere. Board and history: "Card demo 300 (28-12)". */
(function () {
  if (window.__omnyaDemoCta) return;
  window.__omnyaDemoCta = true;
  var it = (document.documentElement.lang || '').slice(0, 2) === 'it';
  var WA = 'https://wa.me/393792220465?text=', CLUB = 'https://www.skool.com/the-3d-future/about';
  var slug = (location.pathname.match(/\/demo\/([^/]+)/) || [])[1];
  var NAMES = {
    'burj-al-waha': 'Burj Al Waha', 'alta-selva': 'Alta Selva', 'marina-wave': 'Marina Wave', 'casa-cresta': 'Casa Cresta',
    'aether': 'Æther', 'burj-al-ballur': 'Burj Al Ballur', 'choose-your-floor': 'SAMAR',
    'choose-your-seat': it ? 'lo stadio' : 'the stadium', 'choose-your-view': it ? 'le tre torri' : 'the three towers',
    'hold-to-build': it ? 'la casa nel bosco' : 'the house in the woods'
  };
  var name = NAMES[slug] || (it ? 'la vostra demo' : 'your demo');
  // the panels of each demo the card must stay clear of
  var WATCH = {
    'burj-al-waha': '#panel', 'alta-selva': '#panel', 'casa-cresta': '#levels,#hp,#hc', 'marina-wave': '#levels,#hp,#hc', 'burj-al-ballur': '#panel',
    'choose-your-floor': '#panel', 'choose-your-view': '#panel', 'hold-to-build': '#rail'
  }[slug];

  /* ---- words. a = [answer, how it reads in the message]; w = the title of the last step [yours, your client's] */
  var T = it ? {
    ask: 'Ti interessa un 3D così?', label: 'Lo voglio per il mio progetto', back: 'Indietro', close: 'Chiudi',
    hi: 'Ciao! ', tried: ' e ho appena provato ', same: '. Vorrei lo stesso per ', send: 'Invia su WhatsApp',
    start: 'Parti da una demo ', price: '300 €', off: ['scalati dal prezzo finale del progetto', 'scalati dal prezzo finale del progetto'],
    club: 'Impara nel nostro club', open: 'Apri THE 3D FUTURE', q1: 'Di cosa ti occupi?',
    plain: 'Ciao! Ho appena provato ' + name + ' sul vostro sito e ne vorrei uno così per il mio progetto.',
    who: [['Costruisco immobili', 'Costruisco immobili', 'Cosa stai costruendo?'], ['Lavoro coi costruttori', 'Lavoro coi costruttori', 'Cosa costruisce il cliente?'],
      ['Sono architetto', 'Sono architetto', 'Cosa stai progettando?'], ['Voglio imparare']],
    building: { o: 'Torre o appartamenti', w: ['del tuo palazzo', 'del palazzo'], q: 'Cosa sceglie chi compra?', a: [['Il piano', 'un palazzo dove chi compra sceglie il piano'], ['L’appartamento', 'un palazzo dove chi compra sceglie l’appartamento'], ['La vista', 'un palazzo dove chi compra sceglie la vista']] },
    villas: { o: 'Ville', w: ['delle tue ville', 'delle ville'], w1: ['della tua villa', 'della villa'], q: 'Quante ville?', a: [['Una sola', 'una villa singola'], ['Da 2 a 20', 'un progetto da 2 a 20 ville'], ['Più di 20', 'un progetto con più di 20 ville']] },
    hotel: { o: 'Un hotel', w: ['del tuo hotel', 'dell’hotel'], q: 'Cosa deve fare l’ospite?', a: [['Scegliere la camera', 'un hotel dove l’ospite sceglie la camera'], ['Scegliere la vista', 'un hotel dove l’ospite sceglie la vista'], ['Girare tutto l’hotel', 'un hotel che l’ospite può girare tutto']] },
    stadium: { o: 'Uno stadio o un’arena', w: ['del tuo impianto', 'dell’impianto'], q: 'Cosa sceglie il tifoso?', a: [['Il posto', 'un impianto dove il tifoso sceglie il posto'], ['La tribuna', 'un impianto dove il tifoso sceglie la tribuna'], ['Un box VIP', 'un impianto dove il tifoso sceglie un box VIP']] },
    other: { o: 'Altro', w: ['del tuo progetto', 'del progetto'], q: 'Cosa avete già?', a: [['Un modello 3D', 'un progetto diverso, e ho già un modello 3D'], ['Solo le piante', 'un progetto diverso, e ho le piante'], ['Solo l’idea', 'un progetto diverso, e per ora è solo un’idea']] },
    need: ['Per quando ti serve?', ['Il prima possibile', 'Mi serve il prima possibile.'], ['Nei prossimi 3 mesi', 'Mi serve nei prossimi 3 mesi.'], ['Sto solo guardando', 'Per ora sto solo guardando.']],
    launch: ['Quando lanci?', ['Vendo già', 'Siamo già in vendita.'], ['Nei prossimi 3 mesi', 'Lanciamo nei prossimi 3 mesi.'], ['Più avanti', 'Lanciamo più avanti.']],
    sales: ['Quando parte la vendita?', ['È già partita', 'La vendita è già partita.'], ['Nei prossimi 3 mesi', 'La vendita parte nei prossimi 3 mesi.'], ['Più avanti', 'La vendita parte più avanti.']],
    opens: ['Quando apre?', ['È già aperto', 'È già aperto.'], ['Nei prossimi 6 mesi', 'Apre nei prossimi 6 mesi.'], ['Più avanti', 'Apre più avanti.']],
    tickets: ['Quando escono i biglietti?', ['Sono già in vendita', 'I biglietti sono già in vendita.'], ['Nei prossimi 3 mesi', 'I biglietti escono nei prossimi 3 mesi.'], ['Più avanti', 'I biglietti escono più avanti.']]
  } : {
    ask: 'Interested in a 3D like this?', label: 'Get this for your project', back: 'Back', close: 'Close',
    hi: 'Hi! ', tried: ' and I just tried ', same: ". I'd like the same for ", send: 'Send on WhatsApp',
    start: 'Start with a demo ', price: '€300', off: ['taken off the final price of your project', 'taken off the final price of the project'],
    club: 'Learn it in our club', open: 'Open THE 3D FUTURE', q1: 'What do you do?',
    plain: 'Hi! I just tried ' + name + ' on your site and I’d love one like it for my project.',
    who: [['I develop property', "I'm a property developer", 'What are you building?'], ['I work with developers', 'I work with developers', 'What is your client building?'],
      ["I'm an architect", "I'm an architect", 'What are you designing?'], ['I want to learn']],
    building: { o: 'A tower or apartments', w: ['of your building', 'of the building'], q: 'What should buyers choose?', a: [['Their floor', 'a residential building where buyers choose their floor'], ['Their apartment', 'a residential building where buyers choose their apartment'], ['Their view', 'a residential building where buyers choose their view']] },
    villas: { o: 'Villas', w: ['of your villas', 'of the villas'], w1: ['of your villa', 'of the villa'], q: 'How many villas?', a: [['Just one', 'a single villa'], ['2 to 20', 'a project with 2 to 20 villas'], ['More than 20', 'a project with more than 20 villas']] },
    hotel: { o: 'A hotel', w: ['of your hotel', 'of the hotel'], q: 'What should guests do?', a: [['Choose their room', 'a hotel where guests choose their room'], ['Choose their view', 'a hotel where guests choose their view'], ['Explore the whole hotel', 'a hotel that guests can explore from top to bottom']] },
    stadium: { o: 'A stadium or arena', w: ['of your venue', 'of the venue'], q: 'What should fans choose?', a: [['Their seat', 'a venue where fans choose their seat'], ['Their stand', 'a venue where fans choose their stand'], ['A VIP box', 'a venue where fans choose a VIP box']] },
    other: { o: 'Something else', w: ['of your project', 'of the project'], q: 'What do you have so far?', q1: 'What do they have so far?', a: [['A 3D model', 'a different kind of project, and I already have a 3D model'], ['Only the plans', 'a different kind of project, and I have the plans'], ['Just the idea', "a different kind of project, and so far it's just an idea"]] },
    need: ['When do you need it?', ['As soon as possible', 'I need it as soon as possible.'], ['In the next 3 months', 'I need it in the next 3 months.'], ["I'm just exploring", "I'm just exploring for now."]],
    launch: ['When do you launch?', ['Already selling', "We're already selling."], ['In the next 3 months', 'We launch in the next 3 months.'], ['Later', 'We launch later on.']],
    sales: ['When do sales start?', ['Already on sale', "It's already on sale."], ['In the next 3 months', 'Sales start in the next 3 months.'], ['Later', 'Sales start later on.']],
    opens: ['When does it open?', ["It's already open", "It's already open."], ['In the next 6 months', 'It opens in the next 6 months.'], ['Later', 'It opens later on.']],
    tickets: ['When do tickets go on sale?', ['Already on sale', 'Tickets are already on sale.'], ['In the next 3 months', 'Tickets go on sale in the next 3 months.'], ['Later', 'Tickets go on sale later on.']]
  };
  var KINDS = (slug === 'choose-your-seat' ? ['stadium', 'building', 'villas', 'other'] : ['building', 'villas', 'hotel', 'other']).map(function (k) { return T[k]; });

  /* ---- answers: a = [who, kind, detail, when] */
  function when(k, a) {
    var one = k === T.villas && !a[2];
    if (a[0] < 2 && k === T.hotel) return T.opens;
    if (a[0] < 2 && k === T.stadium) return T.tickets;
    if (a[0] > 1 || k === T.other || one) return T.need;
    return a[0] ? T.sales : T.launch;
  }
  function question(a, n) {
    var k = KINDS[a[1]], w;
    if (!n) return [T.q1, T.who.map(first)];
    if (n === 1) return [T.who[a[0]][2], KINDS.map(function (x) { return x.o; })];
    if (n === 2) return [(a[0] === 1 && k.q1) || k.q, k.a.map(first)];
    w = when(k, a);
    return [w[0], w.slice(1).map(first)];
  }
  function first(x) { return x[0]; }
  function message(a) {
    var k = KINDS[a[1]];
    return T.hi + T.who[a[0]][1] + T.tried + name + T.same + k.a[a[2]][1] + '. ' + when(k, a)[a[3] + 1][1];
  }

  var ICON = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="';
  var X = ICON + 'M1.500 1.500l9 9M10.500 1.500l-9 9"/></svg>', B = ICON + 'M8 1L3 6l5 5"/></svg>';
  var CSS = `
    :host{all:initial;position:fixed;width:0;height:0;z-index:2147483000}
    *{box-sizing:border-box;margin:0;padding:0}
    .c{--pad:16px;--gap:14px;--row:44px;--title:20px;--text:15px;--ic:30px;position:fixed;overflow:hidden;border-radius:22px;background:#0a84ff;color:#fff;
      font:400 15px/1.25 -apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",Arial,sans-serif;letter-spacing:-.01em;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;
      -webkit-user-select:none;user-select:none;box-shadow:0 8px 26px -4px rgba(0,0,0,.38);transition:right .45s cubic-bezier(.2,.9,.2,1),top .45s cubic-bezier(.2,.9,.2,1)}
    .c.open{border-radius:26px;background:rgba(18,23,31,.68);-webkit-backdrop-filter:blur(30px) saturate(170%);backdrop-filter:blur(30px) saturate(170%);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.4),0 24px 60px -20px rgba(0,0,0,.6)}
    .c.wait{visibility:hidden}
    .c.phone{--pad:12px;--gap:10px;--row:38px;--title:17px;--text:14px;--ic:26px}.c.tight{--gap:8px}.c.phone.open{border-radius:20px}
    button,a{font:inherit;color:inherit;letter-spacing:inherit;text-decoration:none;border:0;background:none;cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
    :focus{outline:none}:focus-visible{outline:2px solid #fff;outline-offset:-3px}
    .ask{display:flex;align-items:center;height:44px;padding:0 19px;font-size:15.500px;font-weight:600;white-space:nowrap}.phone .ask{height:38px;padding:0 15px;font-size:14px}
    .hit{position:fixed}
    .in{padding:calc(var(--pad) - 2px) var(--pad) var(--pad);text-align:center}
    .top{display:grid;grid-template-columns:var(--ic) 1fr var(--ic);align-items:center;height:var(--ic);margin-bottom:6px}.tight .top{margin-bottom:3px}
    .bars{display:flex;justify-content:center;gap:5px}.bars i{width:22px;height:3px;border-radius:2px;background:rgba(255,255,255,.26)}.bars i.on{background:#fff}
    .ic{position:relative;width:var(--ic);height:var(--ic);border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.14)}.ic::after{content:"";position:absolute;inset:-8px}
    .ic svg{width:38%;height:38%;stroke:currentColor;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
    .q{font-size:var(--title);font-weight:650;letter-spacing:-.025em;line-height:1.2;white-space:nowrap;margin-bottom:var(--gap)}
    .os{display:grid;gap:6px}.phone .os{gap:5px}
    .o{position:relative;min-height:var(--row);padding:4px 10px;border-radius:13px;background:rgba(255,255,255,.13);font-size:var(--text);font-weight:500;white-space:nowrap}.phone .o{border-radius:11px}.o::before{content:"";position:absolute;inset:-3px 0}
    @media(hover:hover){.o:hover{background:rgba(255,255,255,.26)}.go:hover{background:#2a95ff}}.o:active{background:#0a84ff}
    .pr{margin-bottom:var(--gap)}.pr b{display:block;font-size:40px;font-weight:650;letter-spacing:-.045em;line-height:1}.pr span{display:block;margin-top:5px;font-size:14px;color:rgba(255,255,255,.76);white-space:nowrap}
    .phone .pr b{font-size:32px}.phone .pr span{margin-top:2px;font-size:12.500px}.tight .pr b{font-size:27px}
    .msg{margin-bottom:var(--gap);padding:12px 10px;border-radius:13px;background:rgba(255,255,255,.12);font-size:13.500px;line-height:1.42;color:rgba(255,255,255,.92);text-wrap:balance}
    .phone .msg{padding:8px 10px;border-radius:11px;font-size:12.500px;line-height:1.36}.tight .msg{padding:7px 8px;font-size:12px}
    .go{display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:23px;background:#0a84ff;font-size:15.500px;font-weight:600}.phone .go{min-height:44px;font-size:15px}
    @media(orientation:portrait) and (max-width:760px){.c,.hit{display:none!important}}
    @media(prefers-reduced-motion:reduce){.c{transition:none}}
  `;

  function start() {
    var host = document.createElement('div'), root, box, hit, step = -1, a = [], club = false;
    host.className = 'oc';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + CSS + '</style><button class="hit" type="button" tabindex="-1" aria-hidden="true"></button><div class="c wait"></div>' +
      '<div class="safe" style="position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) 0 0"></div>';
    hit = root.querySelector('.hit'); box = root.querySelector('.c');
    var safe = root.querySelector('.safe');
    // the demo's own "Register interest" keeps its place, unseen: the question sits exactly there
    var reg = document.querySelector('button.register');
    if (reg) { reg.style.setProperty('visibility', 'hidden', 'important'); reg.tabIndex = -1; }
    document.body.appendChild(host);
    // a tap on the card is not a tap on the demo under it
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'mousemove', 'pointermove', 'touchstart', 'touchmove', 'touchend', 'click', 'wheel', 'keydown'].forEach(function (ev) {
      host.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });

    var partner = /[?&]presentation\b/.test(location.search);
    var calm = function () { return matchMedia('(prefers-reduced-motion:reduce)').matches; };
    var phone = function () { return innerHeight <= 480; }, tight = function () { return innerHeight < 372; };
    var EASE = 'cubic-bezier(.2,.9,.2,1)';

    function width() {
      if (step < 0) return 0;
      var last = step === 4;
      return phone() ? (last ? (tight() ? 386 : 316) : 246) : (last ? 356 : 296);
    }
    function panels() {
      var r = [];
      if (WATCH) document.querySelectorAll(WATCH).forEach(function (e) {
        var s = getComputedStyle(e), b = e.getBoundingClientRect();
        if (s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > .1 && b.width && b.height) r.push(b);
      });
      var m = window.__motore;
      if (slug === 'aether' && !(m && m.st && m.st.liv > 1)) { // its floor panel is drawn inside a 16:9 picture, and only outside the tower
        var w = Math.min(innerWidth, innerHeight * 16 / 9), h = w * 9 / 16, x = (innerWidth - w) / 2, y = (innerHeight - h) / 2;
        r.push({ left: x + w * .756, right: x + w * .95, top: y + h * .247, bottom: y + h * .75 });
      }
      return r;
    }
    function spot(w, h) {
      var ph = phone(), s = getComputedStyle(safe), r = Math.max(ph ? 12 : 24, parseFloat(s.paddingRight) + 4), t = Math.max(ph ? 10 : 22, parseFloat(s.paddingTop) + 4), b, e;
      if (reg && (b = reg.getBoundingClientRect()).width) { r = Math.max(8, innerWidth - b.right); t = Math.max(6, b.top + b.height / 2 - (ph ? 19 : 22)); }
      else if ((e = document.querySelector('#top .pill.fill')) && (b = e.getBoundingClientRect()).width) { r = Math.max(8, innerWidth - b.right); t = b.bottom + (ph ? 7 : 12); }
      panels().forEach(function (p) {
        var left = innerWidth - r - w;
        if (p.left < innerWidth - r && p.right > left && p.top < t + h && p.bottom > t && p.left > innerWidth * .4 && p.left - 12 - w >= 8) r = innerWidth - p.left + 12;
      });
      return [Math.round(r), Math.round(t)];
    }
    function place() {
      var w = width(), ph = phone();
      box.classList.toggle('phone', ph); box.classList.toggle('tight', ph && tight());
      box.style.width = w ? w + 'px' : 'max-content';
      var p = spot(box.offsetWidth, box.offsetHeight);
      box.style.right = p[0] + 'px'; box.style.top = p[1] + 'px';
      hit.style.cssText = step < 0 ? 'right:' + (p[0] - 6) + 'px;top:' + (p[1] - 6) + 'px;width:' + (box.offsetWidth + 12) + 'px;height:' + (box.offsetHeight + 12) + 'px' : 'display:none';
    }
    function frame(title, body) {
      return '<div class="in"><div class="top">' + (step || club ? '<button class="ic" type="button" data-a="back" aria-label="' + T.back + '">' + B + '</button>' : '<i></i>') +
        '<div class="bars">' + [0, 1, 2, 3].map(function (i) { return '<i' + (i <= step ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' +
        '<button class="ic" type="button" data-a="x" aria-label="' + T.close + '">' + X + '</button></div><p class="q mv">' + title + '</p>' + body + '</div>';
    }
    function link(href, text) { return '<a class="go mv" target="_blank" rel="noopener" href="' + href + '">' + text + '</a>'; }
    function html() {
      if (partner) return link(WA + encodeURIComponent(T.plain), T.label).replace('go mv', 'ask');
      if (step < 0) return '<button class="ask" type="button" data-a="open">' + T.ask + '</button>';
      if (club) return frame(T.club, link(CLUB, T.open));
      if (step < 4) {
        var q = question(a, step);
        return frame(q[0], '<div class="os">' + q[1].map(function (o, i) { return '<button class="o mv" type="button" data-a="' + i + '">' + o + '</button>'; }).join('') + '</div>');
      }
      var k = KINDS[a[1]], mine = a[0] === 1 ? 1 : 0, m = message(a);
      return frame(T.start + (k.w1 && !a[2] ? k.w1 : k.w)[mine], '<div class="pr mv"><b>' + T.price + '</b><span>' + T.off[mine] + '</span></div><p class="msg mv">' + m + '</p>' + link(WA + encodeURIComponent(m), T.send));
    }
    function look() { var s = getComputedStyle(box); return { right: s.right, top: s.top, width: box.offsetWidth + 'px', height: box.offsetHeight + 'px', borderRadius: s.borderRadius, backgroundColor: s.backgroundColor }; }
    // one shape that changes, never a fade
    function paint(dir) {
      var from = dir && look();
      if (box.getAnimations) box.getAnimations().forEach(function (x) { x.cancel(); });
      box.style.transition = 'none';
      box.classList.toggle('open', step >= 0);
      if (step >= 0) box.classList.remove('wait');
      // some demos hide this host while a floor or a window is open: an open card is always seen
      ['display:block', 'opacity:1', 'visibility:visible', 'transition:none'].forEach(function (x) { x = x.split(':'); if (step >= 0) host.style.setProperty(x[0], x[1], 'important'); else host.style.removeProperty(x[0]); });
      if (step < 0) { box.removeAttribute('role'); box.removeAttribute('aria-label'); } else { box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T.ask); }
      box.innerHTML = html();
      place();
      if (dir) {
        var f = box.querySelector('.o,.go,.ask');
        if (f) f.focus({ preventScroll: true });
        if (!calm() && box.animate) {
          var inner = box.firstElementChild, w = width();
          if (w) inner.style.width = w + 'px';
          box.animate([from, look()], { duration: 480, easing: EASE });
          box.querySelectorAll('.mv').forEach(function (x, i) { x.animate([{ transform: 'translateX(' + dir * 46 + 'px)' }, { transform: 'none' }], { duration: 420 + i * 50, easing: EASE }); });
        }
      }
      requestAnimationFrame(function () { box.style.transition = ''; });
    }
    function go(n, dir) { club = false; step = n; a.length = Math.min(a.length, Math.max(n, 0)); paint(dir); }

    root.addEventListener('click', function (e) {
      if (partner) return;
      var t = e.target.closest('[data-a]'), v = t && t.dataset.a;
      if (e.target === hit) v = 'open';
      if (!v) return;
      if (v === 'open') go(0, 1);
      else if (v === 'x') go(-1, -1);
      else if (v === 'back') go(club ? 0 : step - 1, -1);
      else {
        a[step] = +v;
        if (!step && v === '3') { club = true; paint(1); } else go(step + 1, 1);
      }
    });
    root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && step >= 0) go(-1, -1); });
    // 28/12 (Nico): CONTACT, BOOK A VIEWING and BOOK A CALL inside a demo open the same card, instead of a WhatsApp message that says nothing
    if (!partner) window.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('[data-book],[data-act="book"]');
      if (!b) return;
      e.preventDefault(); e.stopImmediatePropagation();
      go(0, 1);
    }, true);
    // a tap on the 3D closes the card
    window.addEventListener('pointerdown', function (e) { if (step >= 0 && e.target !== host) go(-1, -1); }, true);

    paint(0);
    addEventListener('resize', place);
    setInterval(function () { if (!document.hidden) place(); }, 400); // the panels of the demo come and go
    // the question comes in when the demo is ready, not over its loading number (after 45 seconds it comes in anyway)
    var born = Date.now();
    function loading() {
      var e = document.getElementById('pct');
      if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return false;
      for (; e && e.nodeType === 1; e = e.parentElement) if (+getComputedStyle(e).opacity < .1) return false;
      return true;
    }
    (function show() {
      if (Date.now() - born < 1200 || (loading() && Date.now() - born < 45000)) return setTimeout(show, 250);
      if (!box.classList.contains('wait')) return;
      place(); box.classList.remove('wait');
      if (step < 0 && !calm() && box.animate) box.animate([{ transform: 'translateY(-90px)' }, { transform: 'none' }], { duration: 600, easing: EASE });
    })();
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
