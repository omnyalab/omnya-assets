// The loader: one drawn floor plan, it multiplies, the floors join into one tower. Always a drawing
const cl=x=>Math.min(1,Math.max(0,x)),out=t=>1-(1-t)**3,io=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,N=24;
let P=null,O=null;
export const DURATA=1.25;
let P_=null;
/** loads the drawing once, the first time it is needed */
export const pronto=()=>P_??=new Promise(s=>{const i=new Image;i.onload=()=>{const w=200,h=Math.round(200*i.height/i.width),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,w,h);const d=x.getImageData(0,0,w,h).data;O=[];for(let k=0;k<144;k++){const a=k/144*Math.PI*2;let r=0;for(let q=0;q<w;q+=.5){const X=Math.round(w/2+Math.cos(a)*q),Y=Math.round(h/2+Math.sin(a)*q);if(X<0||Y<0||X>=w||Y>=h)break;if(d[(Y*w+X)*4+3]>90)r=q}O.push([Math.cos(a)*r/w,Math.sin(a)*r/w])}P=i;s()};i.onerror=()=>s();i.src='/listino/plan.webp'});
export const disegna=(x,W,H,t)=>{x.clearRect(0,0,W,H);if(!P||!O)return;const tel=W<700,w=Math.min(W*(tel?.56:.30),H*.36),TH=H*(tel?.62:.64),step=TH/N;
 const nasce=out(cl(t/.16)),piega=io(cl((t-.10)/.30)),apre=out(cl((t-.26)/.36)),unisce=io(cl((t-.60)/.34));
 const a=-.25*piega,k=1-.62*piega,ca=Math.cos(a),sa=Math.sin(a),cx=W/2,base=H*.5+piega*H*(tel?.30:.32),lar=1+(1-unisce)*.10;
 const pt=(p,s,y)=>[cx+(p[0]*ca-p[1]*sa)*s,y+(p[0]*sa+p[1]*ca)*k*s];
 x.lineJoin='round';
 for(let i=0;i<N;i++){const f=i/(N-1);if(i&&apre<=0)break;const y=base-i*step*lar*apre,s=w*(1+(1-piega)*.28)*(.9+.1*nasce)*(1-(.17*Math.sin(f*2.7))*apre),alza=cl(unisce*1.7-f*.7);
  // walls grow until each floor touches the next one
  if(i<N-1&&alza>0){const s2=w*(1-.17*Math.sin((i+1)/(N-1)*2.7)*apre),h=step*lar*apre*alza,A=O.map(p=>pt(p,s,y)),B=O.map((p,j)=>{const q=pt(p,s+(s2-s)*alza,y);return[q[0],q[1]-h]});let l=0,r=0;A.forEach((q,j)=>{if(q[0]<A[l][0])l=j;if(q[0]>A[r][0])r=j});
   x.beginPath();const giro=[];for(let j=r;;j=(j+1)%O.length){giro.push(j);if(j===l)break}giro.forEach((j,n)=>n?x.lineTo(...A[j]):x.moveTo(...A[j]));[...giro].reverse().forEach(j=>x.lineTo(...B[j]));x.closePath();x.fillStyle='#fdfcf9';x.fill();x.strokeStyle='rgba(60,54,46,.30)';x.lineWidth=tel?.6:.8;x.beginPath();giro.forEach((j,n)=>{if(n%3===1){x.moveTo(...A[j]);x.lineTo(...B[j])}});x.stroke();x.strokeStyle='#3b362f';x.lineWidth=tel?1:1.3;x.beginPath();giro.forEach((j,n)=>n?x.lineTo(...A[j]):x.moveTo(...A[j]));x.stroke();x.beginPath();x.moveTo(...A[l]);x.lineTo(...B[l]);x.moveTo(...A[r]);x.lineTo(...B[r]);x.stroke();if(alza>=1)continue}
  const op=i===0?nasce:cl(apre*4);x.globalAlpha=op;x.beginPath();O.forEach((p,j)=>j?x.lineTo(...pt(p,s,y)):x.moveTo(...pt(p,s,y)));x.closePath();x.fillStyle='#fdfcf9';x.fill();
  x.save();x.transform(ca*s,sa*k*s,-sa*s,ca*k*s,cx,y);const q=P.height/P.width;x.drawImage(P,-.5,-q/2,1,q);x.restore();x.strokeStyle='#3b362f';x.lineWidth=tel?1:1.3;x.stroke();x.globalAlpha=1}
};
export const metti=c=>{const W=c.clientWidth,H=c.clientHeight,d=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(W*d)){c.width=Math.round(W*d);c.height=Math.round(H*d)}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);return[x,W,H]};
