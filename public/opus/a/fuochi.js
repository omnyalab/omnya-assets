// Fuochi d'artificio di Capodanno dentro una card o una finestra: <canvas class="fuochi"> riempie il suo contenitore.
// Disegna solo quando si vede, si ferma se la persona ha chiesto meno movimento.
(function(){var rm=matchMedia('(prefers-reduced-motion:reduce)').matches,COL=[[255,214,120],[255,244,214],[245,154,112],[255,120,90],[150,190,255]];
 function parti(c){var x=c.getContext('2d'),W=0,H=0,d=Math.min(2,devicePixelRatio||1),P=[],R=[],vis=false,u=0,pros=0,n=0;
  function mis(){W=c.clientWidth;H=c.clientHeight;if(!W)return;c.width=W*d;c.height=H*d;x.setTransform(d,0,0,d,0,0)}
  // in alto e ai lati: il centro resta libero per libri, prezzo e bottone
  function lancia(){n++;var l=n%3,a=W*(l===1?.08+Math.random()*.2:l===2?.72+Math.random()*.2:.3+Math.random()*.4),y=H*(l?.1+Math.random()*.24:.05+Math.random()*.09);R.push({x:a+(Math.random()-.5)*24,y:H*.62,tx:a,ty:y,t:0,k:COL[n%COL.length]})}
  function scoppia(r){var g0=Math.min(1.5,Math.max(1,W/330)),m=46+Math.random()*22|0,v=(120+Math.random()*85)*g0,oro=Math.random()<.5;for(var i=0;i<m;i++){var g=i/m*6.283,s=v*(.72+Math.random()*.36);P.push({x:r.tx,y:r.ty,vx:Math.cos(g)*s,vy:Math.sin(g)*s,t:0,T:1.25+Math.random()*.8,k:oro&&i%2?COL[1]:r.k})}for(i=0;i<22;i++){g=Math.random()*6.283;s=v*(.2+Math.random()*.35);P.push({x:r.tx,y:r.ty,vx:Math.cos(g)*s,vy:Math.sin(g)*s,t:0,T:.8+Math.random()*.5,k:COL[1]})}P.push({x:r.tx,y:r.ty,vx:0,vy:0,t:0,T:.35,k:r.k,lampo:v*.55})}
  function f(t){if(!vis)return;var q=Math.min(.034,(t-u)/1000||0);u=t;if(!W)mis();x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';x.lineCap='round';
   if(t>pros){lancia();pros=t+(n%3?380:1050)+Math.random()*380}
   R=R.filter(function(r){r.t+=q/.62;var e=1-Math.pow(1-Math.min(1,r.t),2.4),px=r.x+(r.tx-r.x)*e,py=r.y+(r.ty-r.y)*e;x.strokeStyle='rgba('+r.k+',.75)';x.lineWidth=1.6;x.beginPath();x.moveTo(px,py+13*(1-e)+2);x.lineTo(px,py);x.stroke();if(r.t>=1){scoppia(r);return false}return true});
   P=P.filter(function(p){p.t+=q;if(p.t>p.T)return false;var k=Math.pow(.16,q);p.vx*=k;p.vy=p.vy*k+34*q;p.x+=p.vx*q;p.y+=p.vy*q;var a=Math.pow(1-p.t/p.T,1.1);if(p.lampo){var z=x.createRadialGradient(p.x,p.y,0,p.x,p.y,p.lampo);z.addColorStop(0,'rgba('+p.k+','+a*.55+')');z.addColorStop(1,'rgba('+p.k+',0)');x.fillStyle=z;x.fillRect(p.x-p.lampo,p.y-p.lampo,p.lampo*2,p.lampo*2);return true}x.strokeStyle='rgba('+p.k+','+a+')';x.lineWidth=2.1;x.beginPath();x.moveTo(p.x-p.vx*.075-.01,p.y-p.vy*.075);x.lineTo(p.x,p.y);x.stroke();return true});
   requestAnimationFrame(f)}
  function fermo(){mis();x.lineCap='round';[[.14,.12,0],[.86,.16,2],[.2,.3,1]].forEach(function(b){for(var i=0;i<34;i++){var g=i/34*6.283;x.strokeStyle='rgba('+COL[b[2]]+',.7)';x.lineWidth=1.5;x.beginPath();x.moveTo(W*b[0]+Math.cos(g)*20,H*b[1]+Math.sin(g)*20);x.lineTo(W*b[0]+Math.cos(g)*32,H*b[1]+Math.sin(g)*32);x.stroke()}})}
  addEventListener('resize',mis);
  new IntersectionObserver(function(e){var v=e[e.length-1].isIntersecting;if(v===vis)return;vis=v;if(!v)return;mis();if(rm)return fermo();u=performance.now();pros=u+150;requestAnimationFrame(f)},{threshold:.05}).observe(c)}
 [].forEach.call(document.querySelectorAll('canvas.fuochi'),parti)})();
