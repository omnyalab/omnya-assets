// Pulviscolo dorato al tramonto per Pandora, al posto della neve. Stessa interfaccia di neve.js: Foglie(canvas,{n}); raffica() = folata
window.Luce=function(c,o){o=o||{};var x=c.getContext('2d'),W,H,D,v=0,t0=0,P=[],fermo=matchMedia('(prefers-reduced-motion:reduce)').matches;
 function sz(){W=c.clientWidth||innerWidth;H=c.clientHeight||innerHeight;D=Math.min(1.75,devicePixelRatio||1);c.width=W*D;c.height=H*D}sz();addEventListener('resize',sz);
 var n=o.n||(W<700?40:80);for(var i=0;i<n;i++)P.push([Math.random(),Math.random(),.35+Math.pow(Math.random(),2.4)*1.4,Math.random()*6.28]);
 var q=document.createElement('canvas');q.width=q.height=64;var g=q.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff6e0');r.addColorStop(.16,'#cdbaffee');r.addColorStop(.42,'#9b74ff55');r.addColorStop(1,'#9064ff00');g.fillStyle=r;g.fillRect(0,0,64,64);
 function f(t){var d=Math.min(.04,(t-t0)/1000);t0=t;x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';v*=Math.pow(.35,d);
  P.forEach(function(p){p[0]=(p[0]+(Math.sin(t/2100+p[3])*.006+.006+v*.0009)*p[2]*d+1)%1;p[1]=(p[1]-(.014*p[2]+Math.abs(v)*.0002)*d+1)%1;var r=5*p[2]*(W<700?.85:1.1);x.globalAlpha=(.35+.35*Math.sin(t/900+p[3]*3))*(p[2]>1.3?.5:1);x.drawImage(q,p[0]*(W+40)-20-r,p[1]*(H+40)-20-r,r*2,r*2)});
  if(!fermo)requestAnimationFrame(f)}requestAnimationFrame(f);return{raffica:function(k){v=k||900}}};
window.Foglie=window.Luce;
