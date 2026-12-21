// v9.8b — Interface de pedra 2.0 (arte original, no ARRANJO da interface do WYD 6.13).
// Tudo é gerado por código: cantaria em blocos chanfrados (luz em cima/esquerda, sombra embaixo/direita,
// lascas, veios, poros), moldura entalhada com friso de ferro e cravos, encaixe afundado de slot,
// engaste ornamental dos orbes (aduelas de pedra + aro de ferro) e botões redondos de pedra.
(function(){
 'use strict';
 let seed=917;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];};
 const PAL={base:[112,108,100],dark:[44,41,37]};

 // grão mineral (ruído em 3 escalas) sobre uma cor-base
 function grain(g,x0,y0,w,h,rgb,amp){
  const img=g.getImageData(x0,y0,w,h),d=img.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,X=x+x0,Y=y+y0;
   const n=(Math.sin(X*.09+Math.sin(Y*.06)*2.2)+Math.sin(Y*.13+X*.021)*.8+Math.sin((X-Y)*.045)*.6)*amp*.35+(rnd()-.5)*amp;
   d[i]=rgb[0]+n;d[i+1]=rgb[1]+n*.98;d[i+2]=rgb[2]+n*.94;d[i+3]=255;}
  g.putImageData(img,x0,y0);
 }
 // um bloco de cantaria com chanfro, lascas e veios
 function block(g,x,y,w,h,tone,bev){
  const v=(rnd()-.5)*22,rgb=[tone[0]+v,tone[1]+v,tone[2]+v*1.1];
  grain(g,x|0,y|0,Math.max(1,w|0),Math.max(1,h|0),rgb,26);
  // manchas de desgaste
  for(let k=0;k<3;k++){const cx=x+rnd()*w,cy=y+rnd()*h,r=4+rnd()*Math.min(w,h)*.4,q=g.createRadialGradient(cx,cy,0,cx,cy,r);q.addColorStop(0,`rgba(${rnd()<.5?'20,16,12':'255,248,230'},${.06+rnd()*.08})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x,y,w,h);}
  // poros e cristais
  for(let k=0;k<w*h/60;k++){g.fillStyle=rnd()<.6?`rgba(0,0,0,${.18+rnd()*.25})`:`rgba(255,252,240,${.2+rnd()*.3})`;g.fillRect(x+rnd()*w,y+rnd()*h,1,1);}
  // veio fino
  if(rnd()<.55){let px=x+rnd()*w,py=y+rnd()*h;g.strokeStyle='rgba(20,16,12,.45)';g.lineWidth=.8;g.beginPath();g.moveTo(px,py);for(let s=0;s<5;s++){px+=(rnd()-.5)*w*.35;py+=(rnd()-.3)*h*.35;g.lineTo(px,py);}g.stroke();g.strokeStyle='rgba(255,248,230,.12)';g.stroke();}
  // chanfro: luz em cima/esquerda, sombra embaixo/direita (gradiente de 'bev' px)
  for(let i=0;i<bev;i++){const a=(1-i/bev);
   g.fillStyle=`rgba(255,250,236,${.34*a})`;g.fillRect(x+i,y+i,w-2*i,1);g.fillStyle=`rgba(255,250,236,${.24*a})`;g.fillRect(x+i,y+i,1,h-2*i);
   g.fillStyle=`rgba(0,0,0,${.5*a})`;g.fillRect(x+i,y+h-1-i,w-2*i,1);g.fillStyle=`rgba(0,0,0,${.4*a})`;g.fillRect(x+w-1-i,y+i,1,h-2*i);}
  // lascas nos cantos
  for(let k=0;k<2;k++){const cxx=rnd()<.5?x:x+w,cyy=rnd()<.5?y:y+h,s=2+rnd()*5;g.fillStyle='rgba(14,12,10,.85)';g.beginPath();g.moveTo(cxx,cyy);g.lineTo(cxx+(cxx===x?s:-s),cyy);g.lineTo(cxx,cyy+(cyy===y?s:-s));g.fill();}
 }
 // parede de cantaria (fiadas desencontradas) com rejunte escuro
 function cantaria(W,H,rows,tone,bev){
  const [c,g]=cv(W,H);g.fillStyle='#14120f';g.fillRect(0,0,W,H);const rh=H/rows;
  for(let r=0;r<rows;r++){let x=-(r%2)*W*.18;while(x<W){const w=W*(.22+rnd()*.2),y=r*rh+2;
   block(g,x+2,y,w-3,rh-3,tone,bev);if(x+w>W)block(g,x-W+2,y,w-3,rh-3,tone,bev);if(x<0)block(g,x+W+2,y,w-3,rh-3,tone,bev);x+=w;}}
  return c;
 }
 // moldura: cantaria + friso de ferro interno + cravos; o miolo fica transparente (border-image)
 function frame(S,cut){
  const [c,g]=cv(S,S);g.drawImage(cantaria(S,S,4,PAL.base,4),0,0);
  // friso de ferro escuro na borda interna
  const k=cut-6;g.fillStyle='#16181a';g.fillRect(k,k,S-2*k,S-2*k);
  const ir=g.createLinearGradient(0,k,0,S-k);ir.addColorStop(0,'#8d9196');ir.addColorStop(.5,'#3c4045');ir.addColorStop(1,'#1d2024');
  g.strokeStyle=ir;g.lineWidth=4;g.strokeRect(k+2,k+2,S-2*k-4,S-2*k-4);
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1;g.strokeRect(k+.5,k+.5,S-2*k-1,S-2*k-1);
  // borda externa: chanfro forte
  for(let i=0;i<5;i++){const a=1-i/5;g.strokeStyle=`rgba(255,248,226,${.28*a})`;g.beginPath();g.moveTo(i,S-i);g.lineTo(i,i);g.lineTo(S-i,i);g.stroke();g.strokeStyle=`rgba(0,0,0,${.6*a})`;g.beginPath();g.moveTo(S-i,i);g.lineTo(S-i,S-i);g.lineTo(i,S-i);g.stroke();}
  // cravos de ferro nos cantos e no meio dos lados
  const rivet=(x,y)=>{const q=g.createRadialGradient(x-1.6,y-1.6,.4,x,y,5.5);q.addColorStop(0,'#f4f1ea');q.addColorStop(.3,'#a2a29c');q.addColorStop(.75,'#3d3c39');q.addColorStop(1,'#0c0b0a');g.fillStyle=q;g.beginPath();g.arc(x,y,5,0,7);g.fill();g.strokeStyle='#000a';g.stroke();};
  const m=cut/2;[[m,m],[S-m,m],[m,S-m],[S-m,S-m],[S/2,m],[S/2,S-m],[m,S/2],[S-m,S/2]].forEach(p=>rivet(p[0],p[1]));
  g.clearRect(cut,cut,S-2*cut,S-2*cut);return c;
 }
 // encaixe de slot: pedra escura afundada com chanfro invertido
 function socket(S){
  const [c,g]=cv(S,S);grain(g,0,0,S,S,[50,47,43],18);
  for(let i=0;i<6;i++){const a=1-i/6;g.fillStyle=`rgba(0,0,0,${.6*a})`;g.fillRect(i,i,S-2*i,1);g.fillRect(i,i,1,S-2*i);g.fillStyle=`rgba(255,246,220,${.16*a})`;g.fillRect(i,S-1-i,S-2*i,1);g.fillRect(S-1-i,i,1,S-2*i);}
  return c;
 }
 // engaste do orbe: anel de aduelas de pedra + aro de ferro com cravos + lábio interno escuro
 function orbRing(S){
  const [c,g]=cv(S,S),C=S/2,R1=C-2,R2=C*.76,R3=C*.70;
  const n=14;for(let i=0;i<n;i++){const a0=i/n*Math.PI*2+.02,a1=(i+1)/n*Math.PI*2-.02;
   const [bc,bg]=cv(S,S);block(bg,0,0,S,S,[118+rnd()*14,113+rnd()*12,104+rnd()*10],0);
   g.save();g.beginPath();g.arc(C,C,R1,a0,a1);g.arc(C,C,R2,a1,a0,true);g.closePath();g.clip();g.drawImage(bc,0,0);
   // luz conforme a orientação de cada aduela
   const mid=(a0+a1)/2,lit=-(Math.cos(mid)*.6+Math.sin(mid)*.8);g.fillStyle=lit>0?`rgba(255,248,230,${.22*lit})`:`rgba(0,0,0,${-.38*lit})`;g.fillRect(0,0,S,S);
   const rg=g.createRadialGradient(C,C,R2,C,C,R1);rg.addColorStop(0,'rgba(0,0,0,.35)');rg.addColorStop(.25,'rgba(255,250,236,.12)');rg.addColorStop(.85,'rgba(0,0,0,0)');rg.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=rg;g.fillRect(0,0,S,S);g.restore();
   g.strokeStyle='#0e0d0b';g.lineWidth=2.2;g.beginPath();g.moveTo(C+Math.cos(a0-.02)*R2,C+Math.sin(a0-.02)*R2);g.lineTo(C+Math.cos(a0-.02)*R1,C+Math.sin(a0-.02)*R1);g.stroke();}
  g.strokeStyle='#0e0d0b';g.lineWidth=2.5;g.beginPath();g.arc(C,C,R1,0,7);g.stroke();
  // aro de ferro
  const ir=g.createLinearGradient(0,C-R2,0,C+R2);ir.addColorStop(0,'#b8bcc0');ir.addColorStop(.45,'#4a4f55');ir.addColorStop(1,'#15171a');
  g.strokeStyle=ir;g.lineWidth=R2-R3+2;g.beginPath();g.arc(C,C,(R2+R3)/2,0,7);g.stroke();
  g.strokeStyle='rgba(0,0,0,.8)';g.lineWidth=2;g.beginPath();g.arc(C,C,R3,0,7);g.stroke();
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/8,x=C+Math.cos(a)*(R2+R3)/2,y=C+Math.sin(a)*(R2+R3)/2,q=g.createRadialGradient(x-1,y-1,.3,x,y,3.6);q.addColorStop(0,'#fff');q.addColorStop(.4,'#9a9a96');q.addColorStop(1,'#111');g.fillStyle=q;g.beginPath();g.arc(x,y,3.2,0,7);g.fill();}
  g.globalCompositeOperation='destination-out';g.beginPath();g.arc(C,C,R3-1,0,7);g.fill();g.globalCompositeOperation='source-over';
  return c;
 }
 // botão redondo de pedra (estado normal)
 function roundBtn(S){
  const [c,g]=cv(S,S),C=S/2;const [bc,bg]=cv(S,S);block(bg,0,0,S,S,[120,115,106],0);
  g.save();g.beginPath();g.arc(C,C,C-1,0,7);g.clip();g.drawImage(bc,0,0);
  const q=g.createRadialGradient(C-C*.35,C-C*.4,1,C,C,C);q.addColorStop(0,'rgba(255,250,236,.45)');q.addColorStop(.5,'rgba(255,250,236,0)');q.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=q;g.fillRect(0,0,S,S);g.restore();
  g.strokeStyle='#0d0c0a';g.lineWidth=2;g.beginPath();g.arc(C,C,C-1,0,7);g.stroke();return c;
 }

 // v9.9a: pedras IRREGULARES arredondadas (Voronoi), como um muro de pedra seca: cada pedra com volume, luz e sombra próprias
 function irregular(W,H,G,tone,sq){
  const [c,g]=cv(W,H),img=g.createImageData(W,H),d=img.data,GX=G,GY=Math.max(1,Math.round(G*H/W*(sq||1))),CW=W/GX,CH=H/GY,P=[];
  for(let j=0;j<GY;j++)for(let i=0;i<GX;i++)P.push([(i+.18+rnd()*.64)*CW,(j+.18+rnd()*.64)*CH,(rnd()-.5)*34,rnd()]);
  const near=(x,y)=>{let d1=1e9,d2=1e9,b=null,b2=null;const ci=Math.floor(x/CW),cj=Math.floor(y/CH);for(let a=-1;a<=1;a++)for(let e=-1;e<=1;e++){const ii=ci+a,jj=cj+e,wi=((ii%GX)+GX)%GX,wj=((jj%GY)+GY)%GY,p=P[wj*GX+wi],px=p[0]+(ii-wi)/GX*W,py=p[1]+(jj-wj)/GY*H,dd=Math.hypot(x-px,(y-py)*1.15);if(dd<d1){d2=d1;b2=b;d1=dd;b=[p,px,py];}else if(dd<d2){d2=dd;b2=[p,px,py];}}return [d1,d2,b,b2];};
  const mort=Math.min(CW,CH)*.05,round=Math.min(CW,CH)*.3;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const [d1,d2,b]=near(x,y),e=(d2-d1)/2,k=(y*W+x)*4;
   if(e<mort){const v=18+rnd()*10;d[k]=v;d[k+1]=v*.95;d[k+2]=v*.88;d[k+3]=255;continue;}
   const p=b[0],t=Math.min(1,(e-mort)/round),dome=Math.sqrt(t),dx=(x-b[1])/CW,dy=(y-b[2])/CH,
    lit=(-dx*.75-dy*.9)*(1-dome)*1.6,n=(Math.sin(x*.21+y*.07)+Math.sin(y*.17-x*.05))*3+(rnd()-.5)*22,
    f=(.62+.38*dome)*(1+lit*.55),base=tone[0]+p[2]+n,sp=Math.pow(Math.max(0,lit),3)*60;
   d[k]=Math.max(0,Math.min(255,base*f+sp));d[k+1]=Math.max(0,Math.min(255,(tone[1]+p[2]*.96+n)*f+sp));d[k+2]=Math.max(0,Math.min(255,(tone[2]+p[2]*.9+n)*f+sp*.9));d[k+3]=255;}
  g.putImageData(img,0,0);
  for(let k=0;k<W*H/900;k++){g.fillStyle=`rgba(255,250,236,${.15+rnd()*.25})`;g.fillRect(rnd()*W,rnd()*H,1,1);}
  return c;
 }

 // v10 (Claude): PEDRAS VORONOI DETALHADAS — pedrinhas pequenas e irregulares, cada uma com cúpula (luz em cima/esquerda),
 // cor própria (quente/fria), ruído mineral em 3 oitavas, oclusão nas juntas, areia e pedrisco no rejunte, rachaduras finas,
 // musgo/terra opcional. Gera COR + ALTURA (a altura vira normal map no chão). Repetível (tileable).
 function pedrasVoronoi(W,H,G,tone,o){o=o||{};const GY=Math.max(1,Math.round(G*H/W*(o.sq||1))),CW=W/G,CH=H/GY,P=[],sd=o.seed||7;let s0=sd*7919+13;const r=()=>(s0=(s0*16807)%2147483647)/2147483647;
  for(let j=0;j<GY;j++)for(let i=0;i<G;i++)P.push([(i+.12+r()*.76)*CW,(j+.12+r()*.76)*CH,(r()-.5)*(o.var||40),(r()-.5)*(o.warm||14),r()*Math.PI,.85+r()*.3]);
  const hash=(x,y)=>{const h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h);};
  const vn=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return (hash(xi,yi)*(1-u)+hash(xi+1,yi)*u)*(1-v)+(hash(xi,yi+1)*(1-u)+hash(xi+1,yi+1)*u)*v;};
  const fbm=(x,y)=>vn(x*.06,y*.06)*.5+vn(x*.17,y*.17)*.3+vn(x*.45,y*.45)*.2;
  const [c,g]=cv(W,H),[hc,hg]=cv(W,H),img=g.createImageData(W,H),d=img.data,him=hg.createImageData(W,H),hd=him.data;
  const mort=Math.min(CW,CH)*(o.mort||.07),round=Math.min(CW,CH)*.34;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let d1=1e9,d2=1e9,b=null;const ci=Math.floor(x/CW),cj=Math.floor(y/CH);
   for(let a=-1;a<=1;a++)for(let e=-1;e<=1;e++){const ii=ci+a,jj=cj+e,wi=((ii%G)+G)%G,wj=((jj%GY)+GY)%GY,p=P[wj*G+wi],px=p[0]+(ii-wi)*CW,py=p[1]+(jj-wj)*CH,ca=Math.cos(p[4]),sa=Math.sin(p[4]),qx=x-px,qy=y-py,rx=(qx*ca-qy*sa)*p[5],ry=(qx*sa+qy*ca)/p[5],dd=Math.hypot(rx,ry);if(dd<d1){d2=d1;d1=dd;b=[p,px,py];}else if(dd<d2)d2=dd;}
   const ed=(d2-d1)/2,k=(y*W+x)*4,n=fbm(x+ (b?b[0][0]:0),y);
   if(ed<mort){const sand=hash(x*1.7,y*2.3),peb=sand>.93,v=(o.mortar||26)+n*22+(peb?40:0)+(sand-.5)*14,ao=.75+.25*(ed/mort);d[k]=v*ao*1.05;d[k+1]=v*ao;d[k+2]=v*ao*.86;d[k+3]=255;const hv=(peb?70:20)+ed/mort*25;hd[k]=hd[k+1]=hd[k+2]=hv;hd[k+3]=255;continue;}
   const p=b[0],t=Math.min(1,(ed-mort)/round),dome=Math.sqrt(t),dx=(x-b[1])/CW,dy=(y-b[2])/CH,lit=(-dx*.8-dy*.95)*(1-dome*.6),
    grain=(n-.5)*(o.grain||46)+(hash(x,y)-.5)*16,ao=.55+.45*Math.min(1,t*1.6),f=ao*(1+lit*.5),sp=Math.pow(Math.max(0,lit-.15),2.2)*70*(o.shine||1);
   let R=tone[0]+p[2]+p[3]+grain,G2=tone[1]+p[2]+grain*.97,B=tone[2]+p[2]-p[3]+grain*.92;
   if(o.moss&&n>.62&&t<.5){const m=(n-.62)*2.2*(1-t*2);R=R*(1-m)+70*m;G2=G2*(1-m)+92*m;B=B*(1-m)+48*m;}
   d[k]=Math.max(0,Math.min(255,R*f+sp));d[k+1]=Math.max(0,Math.min(255,G2*f+sp));d[k+2]=Math.max(0,Math.min(255,B*f+sp*.92));d[k+3]=255;
   const hv=90+dome*150+(n-.5)*30;hd[k]=hd[k+1]=hd[k+2]=Math.max(0,Math.min(255,hv));hd[k+3]=255;}
  g.putImageData(img,0,0);hg.putImageData(him,0,0);
  // rachaduras finas dentro de algumas pedras
  g.lineCap='round';for(const p of P){if(r()>(o.cracks||.35))continue;let px=p[0],py=p[1];g.strokeStyle='rgba(14,12,10,.55)';g.lineWidth=.8;g.beginPath();g.moveTo(px,py);for(let s2=0;s2<4;s2++){px+=(r()-.5)*CW*.5;py+=(r()-.5)*CH*.5;g.lineTo(px,py);}g.stroke();g.strokeStyle='rgba(255,248,230,.1)';g.lineWidth=.6;g.stroke();}
  // brilho mineral (mica)
  for(let k=0;k<W*H/500;k++){g.fillStyle=`rgba(255,252,240,${.12+r()*.3})`;g.fillRect(r()*W,r()*H,1,1);}
  return {col:c,hgt:hc};}
 (window.E=window.E||{}).pedrasVoronoi=pedrasVoronoi;
 // laje única (um bloco só) para botões: chanfro largo e textura contínua
 function laje(W,H,tone){const [c,g]=cv(W,H);grain(g,0,0,W,H,tone,22);
  const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'rgba(255,250,236,.32)');q.addColorStop(.18,'rgba(255,250,236,.06)');q.addColorStop(.75,'rgba(0,0,0,.12)');q.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=q;g.fillRect(0,0,W,H);
  for(let i=0;i<4;i++){const a=1-i/4;g.fillStyle=`rgba(255,250,236,${.3*a})`;g.fillRect(i,i,W-2*i,1);g.fillRect(i,i,1,H-2*i);g.fillStyle=`rgba(0,0,0,${.55*a})`;g.fillRect(i,H-1-i,W-2*i,1);g.fillRect(W-1-i,i,1,H-2*i);}
  for(let k=0;k<3;k++){let px=rnd()*W,py=rnd()*H;g.strokeStyle='rgba(20,16,12,.35)';g.lineWidth=.7;g.beginPath();g.moveTo(px,py);for(let s2=0;s2<4;s2++){px+=(rnd()-.5)*40;py+=(rnd()-.5)*10;g.lineTo(px,py);}g.stroke();}
  return c;}
 try{
  const R=document.documentElement.style,J=(c,q)=>`url(${c.toDataURL('image/jpeg',q||.9)})`,P=c=>`url(${c.toDataURL()})`;
  // v10: pedrinhas bem menores e realistas (antes 5–9 pedras por textura; agora 14–40)
  R.setProperty('--pedra',J(pedrasVoronoi(384,384,14,[118,112,102],{seed:3}).col,.92));
  R.setProperty('--pedra-viga',J(pedrasVoronoi(1024,256,40,[108,103,95],{seed:5,mort:.08}).col,.92));
  R.setProperty('--pedra-escura',J(pedrasVoronoi(384,384,16,[62,58,53],{seed:9,mortar:16,shine:.7}).col,.92));
  R.setProperty('--pedra-lisa',J(laje(320,64,[112,107,99])));
  R.setProperty('--pedra-moldura',P(frame(128,30)));
  R.setProperty('--pedra-slot',J(socket(64)));
  R.setProperty('--orb-anel',P(orbRing(220)));
  R.setProperty('--pedra-botao',P(roundBtn(64)));
  document.documentElement.classList.add('ui-pedra');
 }catch(e){console.warn('interface de pedra',e);}
})();
