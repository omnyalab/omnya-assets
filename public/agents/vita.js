// Vita nella foto: GLSL ES 1.00, da incollare dopo «precision highp float;». p = px su 2560x1440, origine in alto a sinistra.
// La foto va caricata SENZA flipY (v=0 in alto), filtro LINEAR. ora = secondi, 0..600 (al giro la cascata continua, l'acqua ferma si sposta di circa 1 px).
export const VITA = `
#define VITA_UV(p) ((p)/vec2(2560.,1440.))
float vitaH(vec2 q){vec3 a=fract(vec3(q.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
// rumore morbido; per = periodo in celle sulla y (serve a chiudere il giro dei 600 s)
float vitaN(vec2 q,float per){vec2 i=floor(q),f=q-i;f=f*f*(3.-2.*f);float a=mod(i.y,per),b=mod(i.y+1.,per);
 return mix(mix(vitaH(vec2(i.x,a)),vitaH(vec2(i.x+1.,a)),f.x),mix(vitaH(vec2(i.x,b)),vitaH(vec2(i.x+1.,b)),f.x),f.y);}
// piano dell'acqua visto in prospettiva, orizzonte a y=505
vec2 vitaPiano(vec2 p,float d){float z=min(935./d,3.);return vec2((p.x-1280.)*z,d>312.?935.*z:2802.+(312.-d)*3.);}

vec2 vitaMuovi(vec2 p,vec3 m,float ora){
 if(m.g+m.b<.004)return p;
 vec2 s=vec2(0.);
 if(m.g>.004&&p.y>506.){
  float d=p.y-505.,k=clamp(d/935.,0.,1.);vec2 q=vitaPiano(p,d);
  float a=vitaN(vec2(q.x/46.+ora*.15,q.y/17.-ora*.6),600.),b=vitaN(vec2(q.x/27.-ora*.2+9.,q.y/11.+ora*.45),600.);
  s+=m.g*2.6*k*sqrt(k)*vec2((a-b)*.7,a+b-1.);
 }
 if(m.b>.004){
  float f=p.x*.019+p.y*.031+4.*vitaN(p/74.,600.),w=6.2831853/600.;
  float g=.62+.38*sin(ora*w*21.-p.x*.004);
  s+=m.b*1.5*g*vec2(.65*sin(ora*w*84.+f)+.35*sin(ora*w*151.+f*1.7),.28*sin(ora*w*97.+f*1.3));
 }
 return p+s;
}

// centro e mezza larghezza della cascata a quell'altezza, misurati sulla foto
vec2 vitaLarga(float y){float k=(y-377.)/167.;return y<548.?mix(vec2(1283.5,20.6),vec2(1281.5,15.6),k):vec2(1281.3-(y-553.)*.0018,y<712.?17.3+(y-553.)*.049:25.+7.*smoothstep(700.,870.,y));}

vec3 vitaPesca(sampler2D foto,float u,float y){vec2 w=vitaLarga(y);return texture2D(foto,VITA_UV(vec2(w.x+u*w.y,y))).rgb;}

// torna il colore finale della foto in quel punto, gia' mescolato con la maschera
vec3 vitaCascata(sampler2D foto,vec2 p,vec3 m,float ora){
 vec3 c=texture2D(foto,VITA_UV(p)).rgb;
 if(m.r<.004)return c;
 // tratto fra due ponti: l'acqua si pesca solo li' dentro
 vec2 s=p.y<548.?vec2(382.,540.):p.y<712.?vec2(568.,703.):p.y<1054.?vec2(735.,1043.):vec2(1066.,1226.);
 float V=45.+.07*(p.y-377.),T=1.25,D=V*T;               // velocita' di caduta in px/s: 45 in cima, 105 in fondo
 vec2 w=vitaLarga(p.y);float u=(p.x-w.x)/w.y;
 float f=ora/T-p.y/260.;
 vec3 o=vec3(0.);
 for(int i=0;i<2;i++){
  float g=f+.5*float(i),k=floor(g),h=g-k;k=mod(k,480.)+500.*float(i);
  float y=p.y+D*(.5-h)+(vitaH(vec2(k,s.x))-.5)*26.;
  y=s.x+abs(y-s.x);y=s.y-abs(s.y-y);
  float x=u+(vitaH(vec2(k,s.y))-.5)*.16*(1.-min(u*u,1.));x=(.96-abs(.96-abs(x)))*(x<0.?-1.:1.);
  vec3 a;float b=(y-839.)/17.;
  // le lampade del ponte dietro l'acqua (y 839-856) non devono cadere con lei: li' si ricuce coi bordi
  if(b>0.&&b<1.)a=mix(vitaPesca(foto,x,1678.-y),vitaPesca(foto,x,1712.-y),b*b*(3.-2.*b));else a=vitaPesca(foto,x,y);
  o+=a*(1.-abs(2.*h-1.));
 }
 // ciuffi d'acqua che cadono senza mai ripartire: tempo di caduta come coordinata
 float q=log(V)/.07-ora;
 float n=.6*vitaN(vec2(p.x/5.,q/.5),1200.)+.4*vitaN(vec2(p.x/13.+40.,q/1.2),500.);
 o*=1.+.34*(n-.5);
 return mix(c,o,m.r);
}

void vitaVia(vec2 p,vec2 a,vec2 b,inout float s,inout vec2 r){vec2 d=b-a;float l=length(d),t=clamp(dot(p-a,d)/(l*l),0.,1.),e=length(p-a-d*t);if(e<r.x)r=vec2(e,s+t*l);s+=l;}
// un faro lungo la via: r = (distanza, percorso), tot = lunghezza, v = px/s, per = ogni quanti secondi passa (divisore di 600)
float vitaFaro(vec2 r,float tot,float v,float per,float off,float ora){
 float x=fract(ora/per+off)*per*v,d=r.y-x,e=r.x*r.x;
 float l=exp(-(e+d*d)*.55)+step(d,0.)*exp(d/9.-e*.9)*.2+exp(-e*.07-(d-8.)*(d-8.)*.022)*.1;
 return l*smoothstep(0.,14.,x)*smoothstep(tot,tot-14.,x);
}

// luce da SOMMARE (notte: 0 giorno, 1 notte)
vec3 vitaLuce(vec2 p,vec3 m,float ora,float notte){
 vec3 o=vec3(0.);
 if(m.g>.02&&p.y<700.){                                   // mare lontano: solo un tremolio a righe sottili, niente punti
  float k=smoothstep(512.,600.,p.y),e=38.*log(p.y-484.);     // righe piu' fitte verso l'orizzonte
  float a=vitaN(vec2(p.x/19.+ora*.12,e-ora*.4),600.)*vitaN(vec2(p.x/12.-ora*.17+5.,e*.7+ora*.3),600.)-.25;
  o+=m.g*a*k*(.5+vitaN(vec2(p.x/240.+ora*.02,p.y/30.),600.))*mix(vec3(.046,.05,.05),vec3(.07,.058,.054),notte);
 }else if(m.g>.3){
  float d=p.y-505.,z=min(935./d,3.);vec2 c=vec2(15.,8.),q=vitaPiano(p,d),i=floor(q/c);
  float h=vitaH(i),t=ora*.4+h*37.,k=mod(floor(t),240.),f=fract(t),r=vitaH(i+vec2(k,k*1.7));
  if(r>.93){
   vec2 e=(q/c-i-.5-.5*(vec2(vitaH(i+k+3.),vitaH(i+k+7.))-.5))*c;
   e/=vec2(z,d>312.?935.*935./(d*d):3.);                  // di nuovo in px di schermo
   float b=sin(3.14159*f);b*=b;b*=b;
   float zona=smoothstep(.42,.75,vitaN(vec2(q.x/210.+ora*.02,q.y/130.),600.));
   o+=exp(-e.x*e.x*.5-e.y*e.y*1.6)*b*zona*m.g*mix(vec3(.5),vec3(.3,.22,.14),notte);
  }
 }
 // nebbia al piede della cascata: respira e sale piano, media zero
 vec2 n=(p-vec2(1280.,1216.))/vec2(46.,42.);float a=1.-dot(n,n);
 if(a>0.){
  float g=vitaN(vec2(p.x/19.,p.y/17.+ora*.5),600.)+.6*vitaN(vec2(p.x/9.+7.,p.y/10.+ora*.9),540.)-.8;
  o+=a*a*(g*.2+.05*sin(ora*.6283185)*notte)*mix(vec3(.5,.55,.58),vec3(.62,.44,.27),notte);
 }
 if(notte>.5&&m.b<.2){
  float l=0.,s=0.;vec2 r=vec2(99.,0.);
  if(p.y>890.&&p.y<1060.){
   if(p.x>1500.&&p.x<1662.){vitaVia(p,vec2(1650.,953.),vec2(1624.,959.),s,r);vitaVia(p,vec2(1624.,959.),vec2(1599.,972.),s,r);vitaVia(p,vec2(1599.,972.),vec2(1570.,993.),s,r);vitaVia(p,vec2(1570.,993.),vec2(1516.,1044.),s,r);
    l=vitaFaro(r,s,15.,20.,.1,ora);}
   else if(p.x>795.&&p.x<1130.){vitaVia(p,vec2(1120.,999.),vec2(1060.,989.),s,r);vitaVia(p,vec2(1060.,989.),vec2(1005.,979.),s,r);vitaVia(p,vec2(1005.,979.),vec2(905.,967.),s,r);vitaVia(p,vec2(905.,967.),vec2(808.,956.),s,r);
    l=vitaFaro(r,s,17.,25.,.55,ora);}
   else if(p.x>355.&&p.x<725.){vitaVia(p,vec2(716.,906.),vec2(688.,914.),s,r);vitaVia(p,vec2(688.,914.),vec2(600.,930.),s,r);vitaVia(p,vec2(600.,930.),vec2(505.,938.),s,r);vitaVia(p,vec2(505.,938.),vec2(368.,950.),s,r);
    l=vitaFaro(r,s,14.,30.,.3,ora);}
  }else if(p.y>1130.&&p.y<1305.&&p.x>1780.&&p.x<1965.){
   vitaVia(p,vec2(1949.,1142.),vec2(1934.,1182.),s,r);vitaVia(p,vec2(1934.,1182.),vec2(1917.,1212.),s,r);vitaVia(p,vec2(1917.,1212.),vec2(1878.,1253.),s,r);vitaVia(p,vec2(1878.,1253.),vec2(1838.,1275.),s,r);vitaVia(p,vec2(1838.,1275.),vec2(1790.,1285.),s,r);
   l=vitaFaro(r,s,22.,24.,.7,ora);}
  o+=l*(1.-smoothstep(.03,.2,m.b))*vec3(1.,.8,.52);
 }
 return o;
}
`;
