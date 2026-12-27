// La finestra di Skool di /opus/guide e /opus/watch, una volta sola per visita e mai sopra il pagamento: 8 s dopo lo scaricamento, o dopo 25 s.
// 27/12 (Nico): tolta la finestra di «Everything we teach» a 69 euro, l'offerta sta solo nella card della pagina
(function(){var d=document,H=d.documentElement,sko=d.getElementById('sko'),t=0,nato=Date.now(),preso=false,visto=false;
 try{visto=sessionStorage.getItem('omnya-opus-sko')==='1'}catch(e){}
 // la card Skool della finestra e' la stessa della pagina, copiata da li'
 var c=d.querySelector('.skc').cloneNode(true);c.removeAttribute('data-skool-card');c.querySelector('.skc__btn').target='_blank';[].forEach.call(c.querySelectorAll('img'),function(i){i.removeAttribute('loading')});sko.appendChild(c);
 function tra(ms){clearTimeout(t);if(!visto)t=setTimeout(prova,ms)}
 function prova(){if(visto||d.hidden||d.querySelector('dialog[open]'))return;
  var a=d.activeElement;if((a&&a.closest&&a.closest('.sp'))||d.querySelector('[data-skp]:not([hidden])')||d.querySelector('.conf.premuto'))return tra(4000);
  var vd=d.querySelector('[data-vsl] video');if(vd&&!vd.muted&&!vd.paused&&!vd.ended)return tra(2000); // sta guardando il video con l'audio: si aspetta
  // sta scegliendo o pagando: non si interrompe
  var o=d.querySelector('#offer'),r=o&&o.getBoundingClientRect();if(r&&r.top<innerHeight*.5&&r.bottom>innerHeight*.5)return tra(5000);
  visto=true;try{sessionStorage.setItem('omnya-opus-sko','1')}catch(e){}H.classList.add('aperto');sko.showModal();sko.focus();sko.scrollTop=0}
 // il PDF si apre in un'altra scheda: la finestra aspetta che tornino qui
 d.addEventListener('visibilitychange',function(){if(!d.hidden&&!d.querySelector('dialog[open]')&&(preso||Date.now()-nato>25000))tra(8000)});
 [].forEach.call(d.querySelectorAll('dialog'),function(x){x.tabIndex=-1;
  x.addEventListener('close',function(){if(d.querySelector('dialog[open]'))return;H.classList.remove('aperto');tra(8000)});
  x.addEventListener('click',function(e){if(e.target===x||e.target.closest('.ics,.no,.skc__btn'))x.close()})});
 d.querySelector('.fg').addEventListener('click',function(){preso=true;tra(8000)});
 tra(25000);
 // ?full (il link in fondo alla guida gratis) apre subito il pagamento della Mastery
 if(/[?&]full\b/.test(location.search)&&window.apriPaga)apriPaga('full-opus')})();
