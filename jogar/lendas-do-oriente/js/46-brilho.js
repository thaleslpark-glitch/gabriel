/* 20/12/2026 · BRILHO DO REFINO, a mesma regra do jogo antigo, agora em cima do personagem desenhado e das figuras do inventário.
   +1 a +8: a peça vai virando ouro · +3 reflexo que corre · +5 centelhas · +7 aura · +9 ouro forte com purpurina
   +10 azul, +11 verde, +12 vermelho, +13 violeta, +14 branco, +15 prisma: todos com raios. +13 runas no chão, +15 coluna de luz e coroa. */
(function(){
const E=window.E=window.E||{},B=E.BRILHO={},OURO=[1,.79,.35];
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),lin=v=>Math.pow(v,2.2),lim=v=>v<0?0:v>1?1:v,pas=(a,b,x)=>{x=lim((x-a)/(b-a));return x*x*(3-2*x);};
B.cor=r=>(E.REFINE&&E.REFINE.color(Math.round(Math.max(10,r))))||'#3fa8ff';
B.nivel=eq=>{let mx=0,s=0,n=0;for(const k in eq||{}){const it=eq[k];if(!it||k==='amuleto'||k==='anel')continue;const r=it.refine|0;mx=Math.max(mx,r);s+=r;n++;}if(E.RFX_FORCE!=null)return{lv:E.RFX_FORCE,mx:E.RFX_FORCE};return{lv:mx>=9?mx:(n?s/n:0)*.5+mx*.5,mx};};
// ---------- no corpo: pedaço de shader que o desenho recebe ----------
B.uniformes=()=>({rLv:{value:0},rT:{value:0},rB:{value:new THREE.Color(1,1,1)},rC:{value:new THREE.Vector4(1,0,1,-.5)}});
B.PARS=`uniform float rLv,rT;uniform vec3 rB;uniform vec4 rC;
float rH(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float rN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rH(i),rH(i+vec3(1,0,0)),f.x),mix(rH(i+vec3(0,1,0)),rH(i+vec3(1,1,0)),f.x),f.y),mix(mix(rH(i+vec3(0,0,1)),rH(i+vec3(1,0,1)),f.x),mix(rH(i+vec3(0,1,1)),rH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float rA(vec2 o){vec2 f=clamp((ar(vQ)+o)*kB.xy+kB.zw,0.,1.);return texture2D(map,qB.xy+f*qB.zw).a;}
`;
// p = lugar no corpo (1 = altura do personagem). Rosto, cabelo e pele ficam de fora.
B.MAIN=`if(rLv>.5){vec3 c0=diffuseColor.rgb;vec2 p=vec2(vQ.x*rC.z+rC.w,vQ.y*rC.x+rC.y);float lv=rLv,g8=clamp(lv/9.,0.,1.),gK=pow(g8,1.5);
 vec3 s=pow(max(c0,0.),vec3(1./2.2));float mxc=max(s.r,max(s.g,s.b)),mn=min(s.r,min(s.g,s.b)),d=mxc-mn+1e-4,st=d/(mxc+1e-4),hu=(s.g-s.b)/d;
 float pele=step(s.b,s.g)*step(s.g,s.r)*smoothstep(.10,.22,hu)*(1.-smoothstep(.62,.74,hu))*smoothstep(.10,.18,st)*(1.-smoothstep(.56,.68,st))*smoothstep(.42,.56,mxc);
 vec2 cb=(p-vec2(0.,.885))/vec2(.125,.125);float cabeca=1.-smoothstep(.80,1.10,dot(cb,cb));float m=(1.-cabeca)*(1.-pele*.85);
 vec3 cr=rB;if(lv>14.5){vec3 q=abs(fract(vec3(rT*.12+p.y*.9+p.x*.4)+vec3(1.,2./3.,1./3.))*6.-3.);cr=mix(vec3(1.),clamp(q-1.,0.,1.),.82);}
 float l=sqrt(dot(c0,vec3(.3,.59,.11)));vec3 ouro=mix(mix(vec3(.075,.030,.006),vec3(.60,.32,.055),smoothstep(.06,.48,l)),vec3(1.,.86,.46),smoothstep(.44,.90,l)),alvo=ouro;
 float cz=lv>=9.5?1.:0.;if(cz>0.)alvo=mix(cr*(.03+l*l*1.5),vec3(1.),smoothstep(.62,1.05,l)*.75);
 vec3 gc=mix(vec3(1.,.66,.20),cr,cz),cf=mix(c0,alvo,gK*.86*m),luz=vec3(0.);
 vec2 px=vec2(.011/rC.z,.011/rC.x);float bor=1.-min(min(rA(vec2(px.x,0.)),rA(vec2(-px.x,0.))),min(rA(vec2(0.,px.y)),rA(vec2(0.,-px.y))));
 luz+=gc*bor*gK*(.75+.25*sin(rT*2.5+p.y*8.))*(.25+.75*m);
 float fx=smoothstep(.86,1.,sin((p.y*4.8+p.x*2.6)*2.2-rT*2.6)*.5+.5);luz+=mix(vec3(1.,.9,.62),gc,.45)*fx*gK*.55*step(2.5,lv)*m*(.35+l);
 if(lv>=4.5){vec2 q=p*58.,id=floor(q),r=fract(q)-.5;float h=rH(vec3(id,floor(rT*3.+rH(vec3(id,1.))*9.)));float f=fract(rT*3.+rH(vec3(id,1.))*9.);luz+=vec3(1.,.95,.8)*step(.985-.02*gK,h)*smoothstep(.5,.05,length(r))*sin(f*3.14)*1.5*m;}
 if(lv>=8.5){luz+=gc*(.07+.05*sin(rT*3.+p.y*12.))*m;float gr=rN(vec3(p*210.,floor(rT*5.)*.37));luz+=(gc*1.2+vec3(.3))*pow(max(0.,gr*1.3-.3),7.)*1.5*m;}
 if(cz>0.){float k=1.+min(5.5,lv-9.5)*.16,n1=rN(vec3(p.x*11.,p.y*8.-rT*.9,rT*1.5)),n2=rN(vec3(p.x*17.+7.,p.y*13.+rT*.7,rT*2.1+4.));float rr=smoothstep(.040,.0,abs(n1-.5))+smoothstep(.032,.0,abs(n2-.5))*.8;float pi=.35+.65*step(.35,rH(vec3(floor(rT*11.),3.,1.)));luz+=(cr*1.1+vec3(.28))*rr*k*pi*.62*m;}
 diffuseColor.rgb=cf+luz;}`;
// a cada quadro: rf = {lv,mx} do personagem, medidas do quadro atual do desenho em alturas do corpo
B.passo=(U,rf,w,h,xl,yb,alt)=>{const lv=rf?rf.lv:0;U.rLv.value=lv;if(lv<.5)return;U.rT.value=performance.now()/1000%3600;if(rf.mx!==U.rB.mx){U.rB.mx=rf.mx;U.rB.value.set(B.cor(rf.mx)).convertSRGBToLinear();}U.rC.value.set(h/alt,yb/alt,w/alt,xl/alt);};
// cor do risco do golpe
const cR=new THREE.Color();B.risco=(u,rf)=>{const lv=rf?rf.lv:0;if(lv<2.5){u.value.w=0;return;}if(lv>=14.5)cR.setHSL(performance.now()/8000%1,1,.65);else cR.set(lv>=9.5?B.cor(rf.mx):'#ffc24a');u.value.set(cR.r,cR.g,cR.b,lv>=9.5?.92:Math.min(.85,(lv-1.5)/7));};
// ---------- no chão e em volta ----------
let TX=null;const tx=()=>{if(TX)return TX;const cv=(w,fn)=>{const c=document.createElement('canvas');c.width=c.height=w;fn(c.getContext('2d'),w);return new THREE.CanvasTexture(c);};
 return TX={runa:cv(256,q=>{q.strokeStyle=q.fillStyle='#fff';for(const [r,l] of [[120,5],[104,2],[62,2]]){q.lineWidth=l;q.beginPath();q.arc(128,128,r,0,7);q.stroke();}for(let i=0;i<8;i++){q.save();q.translate(128,128);q.rotate(i/8*6.283);for(let j=0;j<3;j++){const y=-98+j*9,x=(i*5+j*3)%3===0;q.fillRect(-13,y,x?10:26,4);if(x)q.fillRect(3,y,10,4);}q.restore();}for(let i=0;i<5;i++){const a=i/5*6.283-1.571,b=a+2*6.283/5,x=128+Math.cos(a)*62,y=128+Math.sin(a)*62;q.beginPath();q.arc(x,y,7,0,7);q.fill();q.lineWidth=1.5;q.beginPath();q.moveTo(x,y);q.lineTo(128+Math.cos(b)*62,128+Math.sin(b)*62);q.stroke();}}),
  feixe:cv(64,q=>{const im=q.createImageData(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const u=(x-31.5)/32,v=y/63,i=(y*64+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=255*lim(Math.exp(-u*u*7)*Math.pow(v,1.6)*(.75+.25*Math.sin(x*1.9)));}q.putImageData(im,0,0);}),
  chao:cv(64,q=>{const g=q.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.5,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,64,64);})};};
B.aura=(au,mx,GLOW)=>{const T=THREE,U=au.userData;U.mx=mx;U.tons=[];if(mx>=7){const t=tx(),c=new T.Color(mx>=10?B.cor(mx):'#ffc040'),c2=c.clone().lerp(new T.Color(1,1,1),.15),pl=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const mk=(geo,map,op,y,sc,k)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({map,color:(k||c).clone(),transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}));m.position.y=y;m.scale.setScalar(sc);m.renderOrder=3;au.add(m);U.tons.push(m.material);return m;};
  U.chao=mk(pl,t.chao,mx>=10?.5:.3,.15,mx>=15?4.6:mx>=13?4:mx>=10?3.2:2.4);
  if(mx>=13){U.runa=mk(pl,t.runa,.95,.18,mx>=15?4.3:3.6);U.fatuos=[];for(let i=0;i<(mx>=15?3:2);i++){const s=new T.Sprite(new T.SpriteMaterial({map:GLOW,color:(i%2?c2:c).clone(),transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false}));s.scale.setScalar(.42);au.add(s);U.fatuos.push(s);U.tons.push(s.material);}}
  if(mx>=15){U.runa2=mk(pl,t.runa,.42,.21,2.2,c2);U.pilar=[0,1,2].map(i=>{const m=mk(new T.PlaneGeometry(2.1,5.5),t.feixe,.1,2.75,1);m.rotation.y=i*Math.PI/3;return m;});U.coroa=mk(new T.RingGeometry(.28,.35,28).rotateX(-Math.PI/2),null,.9,2.5,1,c2);}}
 au.traverse(o=>{o.userData.rf=1;});};
B.auraTick=(au,t,giro)=>{const U=au.userData;if(!U||!U.chao)return;au.rotation.y=-giro;U.chao.material.opacity=(U.mx>=10?.26:.2)+.06*Math.sin(t*3);
 if(U.mx>=15)U.tons.forEach((m,i)=>m.color.setHSL((t*.12+i*.09)%1,1,.5));
 if(U.runa){U.runa.rotation.y=t*.35;U.runa.material.opacity=.5+.12*Math.sin(t*2.2);U.fatuos.forEach((s,i)=>{const a=t*1.9+i*6.283/U.fatuos.length;s.position.set(Math.cos(a)*1.15,1.1+.35*Math.sin(t*1.3+i*2),Math.sin(a)*1.15);});}
 if(U.runa2){U.runa2.rotation.y=-t*.7;for(const m of U.pilar)m.material.opacity=.18+.06*Math.sin(t*2.6);U.coroa.position.y=2.5+.05*Math.sin(t*2);}};
// ---------- nas figuras: mesma conta, ponto a ponto ----------
// masc(x,y,i) devolve quanto daquele ponto é equipamento (0 a 1)
B.pinta=(g,w,h,lv,mx,masc)=>{if(lv<.5)return null;const im=g.getImageData(0,0,w,h),a=im.data,M=new Float32Array(w*h),gK=Math.pow(Math.min(1,lv/9),1.5),cz=lv>=9.5,c=hex(B.cor(mx)).map(lin);
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)M[i]=masc(x,y,i*4,a);
 const raio=Math.max(1,Math.round(h/90));for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const m=M[i];if(m<.02)continue;const j=i*4,R=lin(a[j]/255),G=lin(a[j+1]/255),Z=lin(a[j+2]/255),l=Math.sqrt(R*.3+G*.59+Z*.11);let t;
  if(cz){let k=c;if(lv>14.5){const u=1-y/h+.45*x/w;k=[1,2/3,1/3].map(v=>lin(1-.62*(1-lim(Math.abs(((u*.9+v)%1)*6-3)-1))));}const b=pas(.62,1.05,l)*.75;t=k.map(v=>{v=v*(.03+l*l*1.5);return v+(1-v)*b;});}
  else{const p=pas(.06,.48,l),q=pas(.44,.9,l);t=[[.075,.6,1],[.03,.32,.86],[.006,.055,.46]].map(v=>{const z=v[0]+(v[1]-v[0])*p;return z+(v[2]-z)*q;});}
  const bo=(x<raio||M[i-raio]<.1)||(x>=w-raio||M[i+raio]<.1)||(y<raio||M[i-raio*w]<.1)||(y>=h-raio||M[i+raio*w]<.1)?gK*.8:0,lz=cz?c:[1,.4,.035],f=gK*.86*m;
  a[j]=255*Math.pow(lim(R+(t[0]-R)*f+lz[0]*bo),1/2.2);a[j+1]=255*Math.pow(lim(G+(t[1]-G)*f+lz[1]*bo),1/2.2);a[j+2]=255*Math.pow(lim(Z+(t[2]-Z)*f+lz[2]*bo),1/2.2);}
 g.putImageData(im,0,0);const k=document.createElement('canvas');k.width=w;k.height=h;const q=k.getContext('2d'),n=q.createImageData(w,h);for(let i=0;i<M.length;i++){n.data[i*4]=n.data[i*4+1]=n.data[i*4+2]=255;n.data[i*4+3]=M[i]*255;}q.putImageData(n,0,0);return k;};
const luzFora=(g,k,r)=>{if(r<7)return;g.save();g.globalCompositeOperation='destination-over';g.shadowColor=r>=10?B.cor(r):'#ffc24a';g.shadowBlur=k.height*(r>=10?.16:.1);g.globalAlpha=1;g.drawImage(k,0,0);g.restore();};
B.luzFora=luzFora;const MASC={};B.guarda=(src,k)=>{MASC[src]=k.toDataURL();return src;};
// ícone desenhado: a peça é o que mudou em relação ao fundo
B.icone=(g,n,r,fundo)=>{const f=fundo.data,k=B.pinta(g,n,n,r,r,(x,y,j,a)=>lim((Math.abs(a[j]-f[j])+Math.abs(a[j+1]-f[j+1])+Math.abs(a[j+2]-f[j+2])-12)/40));if(k&&r>=7){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=r>=10?.5:.32;g.shadowColor=r>=10?B.cor(r):'#ffb52e';g.shadowBlur=n*.2;const s=document.createElement('canvas');s.width=s.height=n;const q=s.getContext('2d');q.drawImage(k,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#000';q.fillRect(0,0,n,n);g.drawImage(s,0,0);g.restore();}return k;};
// joias são pinturas prontas: carregam antes e recebem só halo e contorno, sem perder as cores delas
const JO={},JC={};B.joia=(url,r)=>{if(!r)return url;const key=url+'|'+r;if(JC[key])return JC[key];const im=JO[url];if(!im||!im.complete||!im.naturalWidth){if(!im){const n=new Image();n.src=url;JO[url]=n;}return url;}
 const n=96,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');g.drawImage(im,0,0,n,n);const k=B.pinta(g,n,n,r*.45,r,(x,y,j,a)=>a[j+3]/255);if(k)luzFora(g,k,r);const s=c.toDataURL();if(k)B.guarda(s,k);return JC[key]=s;};
for(const a of ['anel','colar'])for(let t=1;t<6;t++)B.joia('assets/novo/joia_'+a+'_'+t+'.webp',1);
// camada viva por cima da célula: reflexo que corre, centelhas e pulso na cor do nível
B.cel=(x,src,cls)=>{const r=x&&x.refine|0;if(r<3)return'';const c=r>=10?B.cor(r):'#ffcf5a',m=MASC[src];return`<u class="rf ${r>=15?'rf15':r>=10?'rf10':r>=7?'rf7':''} ${r>=5?'rfc':''} ${cls||''}" style="--c:${c};--at:-${(r*7+(x.nome||'').length*3)%26/10}s${m?`;--m:url(${m})`:''}"></u>`;};
// retrato: rosto, cabelo e pele ficam de fora
const caixa=(a,w,h)=>{let y0=h,y1=0,x0=w,x1=0;for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)if(a[(y*w+x)*4+3]>60){if(y<y0)y0=y;if(y>y1)y1=y;if(x<x0)x0=x;if(x>x1)x1=x;}return{y0,y1,x0,x1};};
B.corpo=(img,rf,alto)=>{const h=Math.min(alto||420,img.naturalHeight),w=Math.round(h*img.naturalWidth/img.naturalHeight),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(img,0,0,w,h);if(rf.lv<.5)return{c,k:null};
 const D=g.getImageData(0,0,w,h).data,q=caixa(D,w,h),H=q.y1-q.y0;let sx=0,n=0;/* centro da cabeça: pontos de pele no alto */for(let y=q.y0;y<q.y0+H*.2;y+=2)for(let x=q.x0;x<q.x1;x+=2){const j=(y*w+x)*4;if(D[j+3]>60&&pele(D,j)>.5){sx+=x;n++;}}const cx=n>8?sx/n:(q.x0+q.x1)/2,cy=q.y0+H*.105;
 const k=B.pinta(g,w,h,rf.lv,rf.mx,(x,y,j,a)=>{const dx=(x-cx)/(H*.12),dy=(y-cy)/(H*.125),cb=1-pas(.8,1.1,dx*dx+dy*dy);return a[j+3]/255*(1-cb)*(1-pele(a,j)*.85);});return{c,k};};
function pele(a,j){const R=a[j]/255,G=a[j+1]/255,Z=a[j+2]/255;if(!(R>=G&&G>=Z))return 0;const d=R-Z+1e-4,s=d/(R+1e-4),h=(G-Z)/d;return pas(.1,.22,h)*(1-pas(.62,.74,h))*pas(.1,.18,s)*(1-pas(.56,.68,s))*pas(.42,.56,R);}
B.retrato=(host,img,rf)=>{const{c,k}=B.corpo(img,rf),w=c.width,h=c.height,cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.className='retrato-heroi';host.innerHTML='';const cor=rf.mx>=10?B.cor(rf.mx):'#ffc24a';
 if(rf.mx>=7){const a=document.createElement('i');a.className='rf-aura'+(rf.mx>=15?' rf15':'');a.style.setProperty('--c',cor);host.appendChild(a);}host.appendChild(cv);const g=cv.getContext('2d'),f=document.createElement('canvas');f.width=w;f.height=h;const q=f.getContext('2d'),gK=Math.pow(Math.min(1,rf.lv/9),1.5),P=Array.from({length:rf.mx>=5?10+rf.mx*2:0},()=>({x:0,y:0,t:Math.random(),v:.5+Math.random()}));const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const D=k&&k.getContext('2d').getImageData(0,0,w,h).data,acha=p=>{for(let i=0;i<14;i++){p.x=Math.random()*w|0;p.y=Math.random()*h|0;if(D[(p.y*w+p.x)*4+3]>150)return;}};P.forEach(acha);let ant=0;
 const quadro=ts=>{if(!cv.isConnected)return;if(!calmo)requestAnimationFrame(quadro);if(ts-ant<45||!cv.offsetParent)return;const dt=Math.min(.1,(ts-ant)/1000);ant=ts;const t=ts/1000;g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,w,h);g.drawImage(c,0,0);if(!k)return;
  q.globalCompositeOperation='source-over';q.globalAlpha=1;q.clearRect(0,0,w,h);const cc=rf.mx>=15?`hsl(${t*43%360},100%,72%)`:cor;
  if(rf.lv>=2.5){const u=((t*.42)%1)*1.7-.35,y=h*(1-u),b=q.createLinearGradient(0,y-h*.09,w*.5,y+h*.09);b.addColorStop(0,'rgba(255,240,200,0)');b.addColorStop(.5,`rgba(255,240,200,${.65*gK})`);b.addColorStop(1,'rgba(255,240,200,0)');q.fillStyle=b;q.fillRect(0,0,w,h);}
  if(rf.mx>=10){q.strokeStyle=cc;q.shadowColor=cc;q.shadowBlur=h*.02;for(let i=0;i<2+(rf.mx-10);i++){if(Math.random()<.35)continue;let x=Math.random()*w,y=h*(.2+Math.random()*.7);q.lineWidth=1+Math.random()*1.4;q.beginPath();q.moveTo(x,y);for(let j=0;j<7;j++){x+=(Math.random()-.5)*w*.16;y+=(Math.random()-.4)*h*.07;q.lineTo(x,y);}q.stroke();}q.shadowBlur=0;}
  q.globalCompositeOperation='destination-in';q.drawImage(k,0,0);g.globalCompositeOperation='lighter';g.drawImage(f,0,0);
  for(const p of P){p.t+=dt*p.v;if(p.t>1){p.t=0;acha(p);}const s=Math.sin(p.t*3.14)*h*.014;g.fillStyle=rf.mx>=10?cc:'#fff0bc';g.globalAlpha=.95;g.beginPath();g.moveTo(p.x,p.y-s*1.7);g.lineTo(p.x+s*.3,p.y-s*.3);g.lineTo(p.x+s*1.7,p.y);g.lineTo(p.x+s*.3,p.y+s*.3);g.lineTo(p.x,p.y+s*1.7);g.lineTo(p.x-s*.3,p.y+s*.3);g.lineTo(p.x-s*1.7,p.y);g.lineTo(p.x-s*.3,p.y-s*.3);g.fill();}};
 requestAnimationFrame(quadro);};
const st=document.createElement('style');st.textContent=`u.rf{position:absolute;inset:0;pointer-events:none;text-decoration:none;display:block;border-radius:inherit}
u.rf7{box-shadow:0 0 7px var(--c),inset 0 0 8px color-mix(in srgb,var(--c) 45%,transparent)}u.rf10,u.rf15{box-shadow:0 0 10px var(--c),inset 0 0 12px color-mix(in srgb,var(--c) 60%,transparent);animation:rfPulso 1.9s ease-in-out infinite}
u.rf::before,u.rf.rfc::after{content:"";position:absolute;inset:0;-webkit-mask:var(--m,none) center/100% 100% no-repeat;mask:var(--m,none) center/100% 100% no-repeat;mix-blend-mode:screen}
u.rf::before{background:linear-gradient(115deg,transparent 42%,#fff6d8 50%,transparent 58%) 130% 0/280% 100% no-repeat;animation:rfCorre 2.8s linear var(--at) infinite}u.rf10::before,u.rf15::before{background-image:linear-gradient(115deg,transparent 38%,var(--c) 45%,#fff 50%,var(--c) 55%,transparent 62%);animation-duration:1.9s}
u.rf.rfc::after{background:radial-gradient(circle at 30% 34%,#fff 0 1.4px,transparent 2.6px),radial-gradient(circle at 62% 24%,#fff 0 1.1px,transparent 2.2px),radial-gradient(circle at 48% 58%,#fff 0 1.5px,transparent 2.8px),radial-gradient(circle at 70% 70%,#fff 0 1.1px,transparent 2.2px),radial-gradient(circle at 36% 78%,#fff 0 1.2px,transparent 2.4px);animation:rfPisca 1.1s steps(1) var(--at) infinite}
u.rf15{animation:rfPulso 1.9s ease-in-out infinite,rfTom 5s linear infinite}
.rf-aura{position:absolute;inset:4% 0 2%;background:radial-gradient(ellipse at 50% 52%,color-mix(in srgb,var(--c) 70%,transparent),transparent 62%);animation:rfPulso 2.2s ease-in-out infinite;pointer-events:none}.rf-aura.rf15{animation:rfPulso 2.2s ease-in-out infinite,rfTom 5s linear infinite}
#pForja u.f-rf{inset:auto;left:50%;top:59%;width:118px;height:118px;margin:-59px 0 0 -59px;box-shadow:none}#pForja .f-item.q1~u.f-rf,#pForja .f-item.q2~u.f-rf,#pForja .f-item.q3~u.f-rf{display:none}
@keyframes rfCorre{0%{background-position:130% 0}55%,100%{background-position:-60% 0}}@keyframes rfPisca{0%{transform:none;opacity:.9}33%{transform:scale(-1,1);opacity:.5}66%{transform:scale(1,-1);opacity:1}}@keyframes rfPulso{50%{opacity:.62}}@keyframes rfTom{to{filter:hue-rotate(360deg)}}
@media (prefers-reduced-motion:reduce){u.rf,u.rf::before,u.rf::after,.rf-aura{animation:none!important}}`;document.head.appendChild(st);
})();
