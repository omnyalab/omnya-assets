// Le due finestre di /opus/guide, una volta sola per visita, mai insieme e mai sopra il pagamento:
// 1. «Everything we teach» 1,5 s dopo lo scaricamento, o dopo 25 s se nessuno scarica; 2. Skool, 8 s dopo che la prima e' stata chiusa senza comprare
(function(){var d=document,H=d.documentElement,off=d.getElementById('off'),sko=d.getElementById('sko'),t=0,nato=Date.now(),preso=false;
 var MEM={};function gia(k,v){try{if(v)sessionStorage.setItem(k,'1');return MEM[k]=MEM[k]||v||sessionStorage.getItem(k)==='1'}catch(e){return MEM[k]=MEM[k]||v}}
 try{if(localStorage.getItem('omnya-opus-preso'))MEM.off=true}catch(e){}
 function fatto(x){return MEM[x.id]||gia('omnya-opus-'+x.id)}
 // la card Skool della finestra e' la stessa della pagina, copiata da li'
 var c=d.querySelector('.skc').cloneNode(true);c.removeAttribute('data-skool-card');c.querySelector('.skc__btn').target='_blank';[].forEach.call(c.querySelectorAll('img'),function(i){i.removeAttribute('loading')});sko.appendChild(c);
 function tra(ms){clearTimeout(t);t=setTimeout(prova,ms)}
 function prova(){if(d.querySelector('dialog[open]'))return;if(d.hidden)return;var at=d.activeElement;if((at&&at.closest&&at.closest('.sp'))||d.querySelector('[data-skp]:not([hidden])'))return tra(4000);if(d.querySelector('.conf.premuto'))return tra(1500);var vd=d.querySelector('[data-vsl] video');if(vd&&!vd.muted&&!vd.paused&&!vd.ended)return tra(2000); // sta guardando il video con l'audio: si aspetta
  var x=!fatto(off)?off:!fatto(sko)?sko:null;if(!x)return;gia('omnya-opus-'+x.id,true);H.classList.add('aperto');x.showModal();x.focus();x.scrollTop=0}
 // il PDF si apre in un'altra scheda: la finestra aspetta che tornino qui
 d.addEventListener('visibilitychange',function(){if(!d.hidden&&!d.querySelector('dialog[open]')&&(preso||Date.now()-nato>25000))tra(preso&&!fatto(off)?700:8000)});
 [].forEach.call(d.querySelectorAll('dialog'),function(x){x.tabIndex=-1;
  x.addEventListener('close',function(){if(d.querySelector('dialog[open]'))return;H.classList.remove('aperto');if(H.dataset.compra){delete H.dataset.compra;return tra(60000)}tra(fatto(off)||preso?8000:Math.max(8000,25000-(Date.now()-nato)))});
  x.addEventListener('click',function(e){if(e.target===x||e.target.closest('.ics,.no,.skc__btn'))x.close()})});
 d.querySelector('.fg').addEventListener('click',function(){preso=true;if(!fatto(off))tra(1500)});
 tra(fatto(off)?8000:25000);
 // ?full (il link in fondo alla guida gratis) apre subito il pagamento della Mastery
 if(/[?&]full\b/.test(location.search)&&window.apriPaga)apriPaga('full-opus')})();
// Nella pagina col video (/opus/watch) la Full a 5,99 scelta nella finestra va al pagamento della pagina: li' il tasto Pay apre il pop up della skill
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#off [data-paga="full-opus"]'),f=document.querySelector('.opt-fu');if(!b||!f)return;e.preventDefault();e.stopImmediatePropagation();document.documentElement.dataset.compra='1';document.getElementById('off').close();f.click();setTimeout(function(){document.querySelector('.sp').scrollIntoView({behavior:'smooth',block:'start'})},80)},true);
