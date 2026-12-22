// Foglie d'acero che cadono. Foglie(canvas,{n,alto,max}): dal vivo, si spostano col dito o col mouse. raffica() = folata.
(function(){
var COL=[['#f07a3a','#b8321c'],['#e2502a','#8f1f16'],['#f6a64a','#cf5a22'],['#d63a26','#7d1713'],['#f3c063','#d9772a']],SP=null;
function prng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function lobi(){var L=[[0,1],[.66,.93],[-.66,.93],[1.3,.76],[-1.3,.76],[1.98,.42],[-1.98,.42]].sort(function(a,b){return a[0]-b[0]}),p=[];
 L.forEach(function(o,i){var a=o[0]-Math.PI/2,l=o[1],w=.135*l+.03,N=7;function P(r,s){p.push([Math.cos(a)*r-Math.sin(a)*s,Math.sin(a)*r+Math.cos(a)*s])}
  P(.17,-.075);for(var k=1;k<N;k++){var u=k/N,h=w*Math.sin(Math.PI*Math.pow(u,.8));P(.17+(l-.17)*u,-h);P(.17+(l-.17)*(u-.045),-h*.8)}P(l,0);for(k=N-1;k>0;k--){u=k/N;h=w*Math.sin(Math.PI*Math.pow(u,.8));P(.17+(l-.17)*(u-.045),h*.8);P(.17+(l-.17)*u,h)}P(.17,.075)});return{p:p,L:L}}
function sprites(){if(SP)return SP;var F=lobi();SP=COL.map(function(c){return[0,2.5,7].map(function(b){var k=document.createElement('canvas');k.width=k.height=256;var x=k.getContext('2d');if(b)x.filter='blur('+b+'px)';x.translate(128,136);x.scale(100,100);
 var g=x.createRadialGradient(0,-.1,.05,0,-.1,1.05);g.addColorStop(0,c[0]);g.addColorStop(1,c[1]);x.fillStyle=g;x.beginPath();F.p.forEach(function(q,i){x[i?'lineTo':'moveTo'](q[0],q[1])});x.closePath();x.fill();
 x.strokeStyle=c[1];x.lineWidth=.045;x.lineCap='round';x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(.05,.35,-.03,.62);x.stroke();x.strokeStyle='rgba(255,226,180,.5)';x.lineWidth=.014;F.L.forEach(function(o){var a=o[0]-Math.PI/2;x.beginPath();x.moveTo(0,.02);x.lineTo(Math.cos(a)*o[1]*.86,Math.sin(a)*o[1]*.86);x.stroke()});return k})});return SP}
function dis(x,f,X,Y,r,t,s,al){var k=sprites()[f.c][f.z>1.5?2:f.z>1.12?1:0],c=Math.cos(t);x.save();x.translate(X,Y);x.rotate(r);x.transform(1,Math.sin(t*.7)*.22,0,1,0,0);x.scale((Math.abs(c)<.12?.12*(c<0?-1:1):c)*s/200,s/200);x.globalAlpha=al;x.drawImage(k,-128,-136);x.restore()}
window.Foglie=function(c,o){o=o||{};var x=c.getContext('2d'),W,H,D,P=[],R=prng(o.seme||7),v=0,mx=-1e4,my=0,mvx=0,mvy=0,solo=o.solo;
 function sz(){W=c.clientWidth||innerWidth;H=c.clientHeight||innerHeight;D=Math.min(1.75,devicePixelRatio||1);c.width=W*D;c.height=H*D}sz();addEventListener('resize',sz);
 var n=o.n||(W<700?22:44);for(var i=0;i<n;i++){var z=.42+Math.pow(R(),1.7)*(o.max||1.35);P.push({x:R()*W,y:(solo?-.4-R()*.5:R()*1.1-.05)*H,z:z,c:i%5,r:R()*6.28,w:R()*6.28,t:R()*6.28,vr:(R()-.5)*1.1,vt:.8+R()*1.5,vx:0,vy:0,ph:R()*6.28})}
 if(!solo){var lx=null,ly,lt;addEventListener('pointermove',function(e){var b=c.getBoundingClientRect(),X=e.clientX-b.left,Y=e.clientY-b.top,n=performance.now();if(lx!==null&&n-lt<120){var d=Math.max(8,n-lt)/1000;mvx=(X-lx)/d;mvy=(Y-ly)/d}lx=X;ly=Y;lt=n;mx=X;my=Y},{passive:true})}
 var fermo=matchMedia('(prefers-reduced-motion:reduce)').matches,t0=performance.now(),T=0,vis=true,via=!solo;
 function f(t){if(!vis||!via){t0=t;return requestAnimationFrame(f)}var d=Math.min(.04,(t-t0)/1000);t0=t;T+=d;x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,W,H);v*=Math.pow(.32,d);mvx*=Math.pow(.02,d);mvy*=Math.pow(.02,d);var vivi=0;
  P.forEach(function(p){var dx=p.x-mx,dy=p.y-my,q=dx*dx+dy*dy;if(!solo&&q<17000){var k=(1-q/17000)*d*7;p.vx+=(mvx*.5+dx*1.4)*k;p.vy+=(mvy*.4+dy*.9)*k}p.vx*=Math.pow(.2,d);p.vy*=Math.pow(.2,d);
   p.x+=((Math.sin(T*.55+p.ph)*24-9)*p.z+p.vx+v*p.z)*d;p.y+=(46*p.z+p.vy+Math.abs(v)*.32*p.z*Math.sin(T*3+p.ph))*d;var a=1+Math.min(5,(Math.abs(v)+Math.abs(p.vx))/170);p.r+=p.vr*d*a;p.t+=p.vt*d*a;
   var s=30*p.z;if(!solo){if(p.y>H+s){p.y=-s;p.x=R()*W}if(p.x<-s-20)p.x=W+s;if(p.x>W+s+20)p.x=-s}else if(p.x<W+s&&p.y<H+s)vivi++;
   if(p.y>-s&&p.y<H+s)dis(x,p,p.x,p.y,p.r,p.t,s,p.z>1.5?.72:Math.min(1,.5+p.z*.45))});
  if(solo&&!vivi&&T>.5){via=false;x.clearRect(0,0,W,H)}else if(!fermo||solo)requestAnimationFrame(f)}
 if(!(fermo&&solo))requestAnimationFrame(f);if('IntersectionObserver'in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting}).observe(c);
 return{raffica:function(k){if(fermo)return;v=k||1500;if(solo){P.forEach(function(p){p.x=-60-R()*W*1.1;p.y=R()*H*1.05;p.vx=0;p.vy=0});if(!via){via=true;T=0;t0=performance.now();requestAnimationFrame(f)}}}}};
// storie: posizione calcolata dal secondo t, sempre uguale (serve anche per il video finito)
window.FoglieT=function(c,o){var x=c.getContext('2d'),W=c.width,H=c.height,R=prng(o.seme||3),P=[];for(var i=0;i<o.n;i++){var z=.5+Math.pow(R(),1.6)*1.5;P.push({x:R(),y:R(),z:z,c:i%5,r:R()*6.28,t:R()*6.28,vr:(R()-.5)*1.2,vt:.8+R()*1.4,ph:R()*6.28})}
 return function(t,g){x.clearRect(0,0,W,H);P.forEach(function(p){var s=64*p.z,k=g?g(t):0,Y=((p.y*(H+2*s)+t*120*p.z)%(H+2*s))-s,X=p.x*W+Math.sin(t*.7+p.ph)*46*p.z-t*20*p.z+k*p.z*(.7+.6*Math.sin(p.ph)),w=W+2*s;X=((X+s)%w+w)%w-s;dis(x,p,X,Y-k*.12*Math.sin(p.ph*3),p.r+p.vr*t+k*.004*Math.sin(p.ph),p.t+p.vt*t+k*.005,s,p.z>1.5?.8:1)})}}})();
