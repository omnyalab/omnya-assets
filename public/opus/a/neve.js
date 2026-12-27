// Neve leggera, luce calda vicino al sole. Neve(canvas,{n}); raffica() = folata
window.Neve=function(c,o){o=o||{};var x=c.getContext('2d'),W,H,D,v=0,t0=0,P=[],fermo=matchMedia('(prefers-reduced-motion:reduce)').matches;
 function sz(){W=c.clientWidth||innerWidth;H=c.clientHeight||innerHeight;D=Math.min(1.75,devicePixelRatio||1);c.width=W*D;c.height=H*D}sz();addEventListener('resize',sz);
 var n=o.n||(W<700?46:90);for(var i=0;i<n;i++){var z=.35+Math.pow(Math.random(),2.2)*1.5;P.push([Math.random(),Math.random(),z,Math.random()*6.28])}
 var S=[0,1].map(function(k){var q=document.createElement('canvas');q.width=q.height=64;var g=q.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,k?'#fff':'#ffffff');r.addColorStop(.32,k?'#fffd':'#eef4ffdd');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);return q});
 function f(t){var d=Math.min(.04,(t-t0)/1000);t0=t;x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,W,H);v*=Math.pow(.35,d);
  P.forEach(function(p,i){p[0]=(p[0]+(Math.sin(t/1700+p[3])*.006-.012+v*.0011)*p[2]*d+1)%1;p[1]=(p[1]+(.032*p[2]+Math.abs(v)*.0004)*d)%1;var r=(p[2]>1.45?9:4.2)*p[2]*(W<700?.8:1);x.globalAlpha=p[2]>1.45?.34:.8;x.drawImage(S[i%3?1:0],p[0]*(W+40)-20-r,p[1]*(H+40)-20-r,r*2,r*2)});
  if(!fermo)requestAnimationFrame(f)}requestAnimationFrame(f);return{raffica:function(k){v=k||900}}};

window.Foglie=window.Neve;
