// ===== Rework 15/12/2026: ESTILO CARTOON HEROICO =====
// Pedido do dono: cabeça menos redonda, corpo menos geométrico, poses e movimento exagerados (cartoon de batalha).
// Cabeção de queixo largo, sobrancelha grossa, nariz e barba em volumes, cabelo em mechas cheias, antebraço/mão/pé grandes,
// tronco em V e pernas curtas. Só desenho próprio, gerado por código. Desliga junto com #posturaantiga.
(function(){
const T=window.THREE,F6=window.F6;if(!F6||/posturaantiga/.test(location.hash))return;
const {clamp,lerp,sstep,gauss,lin,shade,TAU}=F6,G=F6.G,V=(x,y,z)=>new T.Vector3(x,y,z);
const GRANDE=k=>k==='orc'||k==='ogre';
// ---------- proporções ----------
const ARM=F6.PROF.ARM;for(const r of ARM){const u=r[0],k=1+.3*gauss(u,.39,.09)+.1*gauss(u,.12,.08)+.12*gauss(u,.52,.05);for(let i=1;i<4;i++)r[i]*=k;}
for(const r of F6.PROF.LEG){const k=1-.16*gauss(r[0],.0,.11)+.12*gauss(r[0],.6,.12)+.1*gauss(r[0],.8,.08);for(let i=1;i<4;i++)r[i]*=k;}
for(const r of F6.PROF.TORSO_M){const k=1-.07*gauss(r[0],1.06,.1)+.07*gauss(r[0],1.48,.13);r[1]*=k;r[2]*=1+.1*gauss(r[0],1.42,.1);}
const bp=F6.bodyParams;F6.bodyParams=function(L){const P=bp(L),f=P.sex==='f',k=L.kind;P.kind=k;
 P.legL*=f?.98:.96;P.hand*=f?1.06:1.2;P.neck*=f?1:1.14;P.sh*=f?1:1.05;P.ms*=f?1:1.12;P.s*=1.03;
 P.cab=k==='golem'?1.0:k==='elemental'?1.1:k==='skeleton'?1.12:GRANDE(L.headType)?1.14:/goblin/.test(L.headType||'')?1.18:f?1.1:1.12;if(P.headS>1.1)P.cab/=Math.pow(P.headS,.5);
 P.mao=k==='golem'?1.18:f?1.08:1.2;P.pe=f?1.08:1.24;return P;};
// ---------- crânio: caixa arredondada, têmpora, maçã do rosto e queixo quadrado ----------
F6.skull=function(P,o={}){const s=P.s,f=P.sex==='f',hs=P.headS*(f?.95:1),bruto=(o.wide||1)>=1.1&&(o.chin||1)>1.35;
 const rx=.106*s*hs*Math.min(1.16,o.wide||1),ry=.128*s*hs,rz=.116*s*hs,g=G.sph(1,30,24),p=f?2.25:2.7,jw=o.jaw&&!bruto?clamp(o.jaw,.7,1.4):1;
 F6.deform(g,v=>{let x=v.x,y=v.y,z=v.z;const n=Math.pow(Math.pow(Math.abs(x),p)+Math.pow(Math.abs(y),p)+Math.pow(Math.abs(z),p),-1/p);x*=n;y*=n;z*=n;const ax=Math.abs(x),fr=z>0?1:0;
  if(y<0){const k=-y;x*=1-(f?.4/jw:bruto?-.1:.16/jw)*Math.pow(k,1.5);if(!f)x*=1+.05*gauss(y,-.5,.2);y*=f?1.02:bruto?1.12:1.07;if(fr)z*=1-(f?.1:.04)*k;else z*=1-.3*k;}
  else{y*=bruto?.74:f?.95:.9;x*=1-(bruto?.2:.1)*y*y;z*=1-.06*y*y;}
  x*=1-.05*gauss(y,.22,.2);
  z+=(f?.05:.1)*(o.chin||1)*gauss(y,-.86,.2)*gauss(x,0,.36)*fr;
  if(!f)z-=.035*gauss(y,-.9,.16)*gauss(x,0,.07)*fr;
  const ch=gauss(y,-.14,.17)*gauss(ax,.56,.19)*fr;z+=.07*ch*(o.cheek||1);x*=1+.05*ch;
  z-=.085*gauss(ax,.38,.19)*gauss(y,.06,.13)*fr;
  z+=(.045+(o.brow||.03)*.9)*gauss(y,.27,.09)*fr*(1-ax*.5);
  if(!fr)z*=1.07;v.set(x*rx,y*ry,z*rz);});
 return {g,rx,ry,rz};};
// mecha: volume que nasce grosso e termina em ponta, dobrando no caminho
function mecha(R,pts,r,c,o={}){const n=o.n||7,cv=new T.CatmullRomCurve3(pts),L=[];for(let i=0;i<=n;i++){const u=i/n;L.push({p:cv.getPoint(u),r:r*(o.gordo?Math.pow(Math.sin(Math.PI*(.2+.8*u)),.7):Math.pow(1-u,.62)*(1-.25*gauss(u,0,.15)))+r*.03,w:o.w?o.w(u):[['head',1]],c:shade(c,lerp(o.a||1.22,o.b||.72,u))});}
 R.addS(F6.tube(R,L,r,{N:o.N||6,cap:r*.2}),'hair');}
const CENTRO=R=>{const h=R.wp('head'),c=R.headC;return V(h.x+c.x,h.y+c.y,h.z+c.z);};
const velhoCab=F6.hair;
F6.hair=function(R,L,A,sk){const t=L.hair;if(!t)return;if(t==='shaved'||t==='afro'||t==='blackpower')return velhoCab(R,L,A,sk);
 const c=L.hairC||'#2a2018',f=L.sex==='f',{rx,ry,rz}=sk,C=CENTRO(R),u=ry/.128;// u = unidade da cabeça
 const pt=(a,e,k=1)=>V(C.x+Math.sin(a)*Math.cos(e)*rx*k,C.y+Math.sin(e)*ry*k,C.z+Math.cos(a)*Math.cos(e)*rz*k);
 if(t!=='mohawk'){const g=F6.skull(R.P,{}).g,topete=t==='topknot';
  F6.deform(g,v=>{const a=Math.atan2(v.x,v.z),h=v.y/ry,vol=topete?1.06:lerp(1.07,1.2,clamp(h*.8+.4,0,1));v.multiplyScalar(vol);v.addScaledVector(v.clone().normalize(),.007*u*(Math.cos(a*8+h*3)+.5*Math.cos(a*15-h*4)));});
  F6.clip(g,v=>{const z=v.z/rz,h=v.y/ry,ax=Math.abs(v.x)/rx;if(z>.42)return h>(ax>.66?.16:.62-.12*ax);if(z>.08)return h>(f?-.15:.12);return h>(f||t==='long'?-.8:-.62);});
  F6.paint(g,v=>{const a=Math.atan2(v.x,v.z),h=v.y/ry;return shade(c,lerp(.62,1.22,clamp((h+1)/2.1,0,1))*(1+.16*Math.cos(a*8+h*3)));});R.add('head',g,'hair',c,R.headC.x,R.headC.y,R.headC.z);}
 const r=.03*u;
 if(t==='short'){for(const [a,d,l] of [[-.62,.5,.9],[-.3,.6,1.05],[.02,.7,1.2],[.34,.65,1.05],[.62,.5,.8]]){const p0=pt(a-.15,1.02,1.08),p1=pt(a+.05,.86,1.3*(.95+.08*l)),p2=pt(a+d*.75,.56,1.24);mecha(R,[p0,p1,p2],r*1.15*l,c);}
  for(const sd of [1,-1])for(const [a,e] of [[1.2,.42],[1.6,.2],[2.0,.45]]){mecha(R,[pt(sd*a,e,1.06),pt(sd*(a+.35),e-.2,1.2),pt(sd*(a+.75),e-.5,1.14)],r*.95,c);}}
 else if(t==='spiky'||t==='wild'){const W=t==='wild';for(let i=0;i<15;i++){const a=-1.9+i/14*3.8+Math.PI*(i%2?.02:0),e=.45+.42*((i*37)%7)/7,q=pt(a,e,1.02),o=q.clone().sub(C).normalize();const l=(W?.1:.1)*u*(1+.25*Math.sin(i*2.3));const p2=q.clone().addScaledVector(o,l);p2.y+=W?-.05*u:.03*u;p2.z-=.05*u;mecha(R,[q,q.clone().addScaledVector(o,l*.55),p2],r*1.3,c);}
  for(let i=-2;i<=2;i++)mecha(R,[pt(i*.28,.95,1.08),pt(i*.32,.75,1.28),pt(i*.4+.12,.42,1.16)],r*.95,c);
  if(W)for(const sd of [1,-1])for(const a of [1.5,2.0,2.5,2.95])mecha(R,[pt(sd*a,.1,1.05),pt(sd*a,-.35,1.25),pt(sd*(a+.1),-.95,1.5)],r*1.25,c);}
 else if(t!=='mohawk'&&t!=='topknot'&&t!=='chapeu'){// franja repartida e mechas que emolduram o rosto
  for(const [a0,a1,a2,l] of [[.12,.45,.82,1],[.02,.3,.62,.85],[-.06,-.34,-.72,1.05],[-.0,-.2,-.45,.8]])mecha(R,[pt(a0,1.12,1.1),pt(a1,.8,1.27),pt(a2,.3,1.17)],r*1.1*l,c);
  for(const sd of [1,-1]){const q=pt(sd*1.02,.35,1.1);const l=(t==='long'||t==='locs'?.3:.15)*u;mecha(R,[q,V(q.x+sd*.02*u,q.y-l*.5,q.z+.012*u),V(q.x-sd*.012*u,q.y-l,q.z+.02*u)],r*1.05,c);}}
 const cb=k=>x=>[['head',1-sstep(.15,.7,x)*k],['cabelo',sstep(.15,.7,x)*k]];
 if(t==='long'||t==='locs'){for(let i=0;i<9;i++){const a=Math.PI*.56+i/8*Math.PI*.88,q=pt(a,.2,1.04),l=(f?.5:.34)*u*(1-.14*Math.abs(Math.sin(i*2.1)));const ox=Math.sin(a),oz=Math.cos(a);
   mecha(R,[q,V(q.x+ox*.035*u,q.y-l*.35,q.z+oz*.03*u-.01*u),V(q.x*1.02+ox*.03*u,q.y-l*.72,q.z-.045*u),V(q.x*.86,q.y-l,q.z-.02*u)],.046*u,c,{w:cb(.75),a:1.12,b:.66,n:9});}}
 if(t==='ponytail'){const q=V(C.x,C.y+ry*.62,C.z-rz*1.05);A(G.tor(.034*u,.012*u,6,14),'gold','#d8b24a',0,ry*.62,-rz*1.12,.5,0,0);for(const [dx,l,rr] of [[0,.46,.062],[.03,.36,.045],[-.03,.38,.045]])mecha(R,[q,V(q.x+dx*u,q.y+.05*u,q.z-.09*u),V(q.x+dx*1.8*u,q.y-l*.5*u,q.z-.13*u),V(q.x+dx*.8*u,q.y-l*u,q.z-.05*u)],rr*u,c,{w:cb(1),n:9,gordo:1});}
 if(t==='braid'){for(let i=0;i<8;i++){const z=-rz*1.06-.012*u*i;for(const sd of [1,-1])A(G.sph(.034*u*(1-i*.07),8,6),'hair',shade(c,1.1-i*.05),sd*.014*u,ry*.05-i*.05*u,z,0,0,sd*.6,1,1.35,1);}A(G.tor(.018*u,.007*u,5,10),'gold','#d8b24a',0,ry*.05-.4*u,-rz*1.1-.09*u,HALF,0,0);}
 if(t==='bun'||t==='topknot'){const b=t==='bun';const g=G.sph(.07*u,14,10);F6.deform(g,v=>{const a=Math.atan2(v.x,v.z);v.multiplyScalar(1+.07*Math.cos(a*6+v.y*40/u));});F6.paint(g,v=>shade(c,lerp(.75,1.25,(v.y/(.07*u)+1)/2)));A(g,'hair',c,0,ry*(b?1.12:1.2),-rz*(b?.55:.15));A(G.tor(.045*u,.011*u,6,16),'gold','#d8b24a',0,ry*(b?.88:1.0),-rz*(b?.46:.12),HALF+(b?-.4:-.1),0,0);}
 if(t==='mohawk')for(let i=0;i<8;i++){const a=-.55+i*.33,q=V(C.x,C.y+Math.cos(a)*ry*.96,C.z-Math.sin(a)*rz),o=V(0,Math.cos(a),-Math.sin(a));const l=(.15-.008*i)*u;for(const sd of [1,-1])mecha(R,[V(q.x+sd*.014*u,q.y,q.z),q.clone().addScaledVector(o,l*.6),V(q.x-sd*.008*u,q.y+o.y*l,q.z+o.z*l-.04*u)],.036*u,c);}
};
const HALF=Math.PI/2;
F6.beard=function(R,L,A,sk){const b=L.beard;if(!b)return;const c=L.hairC||'#2a2018',{rx,ry,rz}=sk,C=CENTRO(R),u=ry/.128,full=b==='full'||b==='curly';
 if(b!=='goatee')for(const sd of [1,-1])mecha(R,[V(C.x+sd*.004*u,C.y-.046*u,C.z+rz*1.04),V(C.x+sd*.036*u,C.y-.052*u,C.z+rz*1.06),V(C.x+sd*.07*u,C.y-(full?.085:.07)*u,C.z+rz*.86),V(C.x+sd*(full?.098:.09)*u,C.y-(full?.12:.052)*u,C.z+rz*.74)],(full?.023:.018)*u,c,{n:9,gordo:1,a:1.25,b:.95});
 if(full||b==='trim'){const n=full?9:7;for(let i=0;i<n;i++){const k=i/(n-1)*2-1,a=k*1.5,l=(full?.15-.075*Math.abs(k):.05)*u,q=V(C.x+Math.sin(a)*rx*.98,C.y-ry*(.86-.62*Math.pow(Math.abs(k),1.6)),C.z+Math.max(-.02*u,Math.cos(a)*rz*.8));
   mecha(R,[V(q.x*1,q.y+.03*u,q.z-.012*u),V(q.x*1.05,q.y-l*.4,q.z+.022*u*(1-Math.abs(k))),V(q.x*.72,q.y-l,q.z+.012*u)],(full?.042:.03)*u,c,{a:1.15,b:.7});}
  if(full)for(const k of [-.45,0,.45])mecha(R,[V(C.x+k*.07*u,C.y-.088*u,C.z+rz*.92),V(C.x+k*.085*u,C.y-.15*u,C.z+rz*1.04),V(C.x+k*.04*u,C.y-.25*u,C.z+rz*.86)],.034*u,c,{a:1.3,b:.8});}
 if(b==='goatee')for(const k of [-1,0,1])mecha(R,[V(C.x+k*.016*u,C.y-.094*u,C.z+rz*.88),V(C.x+k*.014*u,C.y-.14*u,C.z+rz*.98),V(C.x,C.y-.2*u,C.z+rz*.86)],.02*u,c);};
// ---------- rosto: nariz, sobrancelhas, boca e orelhas maiores ----------
const cab=F6.head;F6.head=function(R,L,B){if(/diadema|coroa|mascara/.test(L.helm||''))L.helmOpen=1;const sk=cab(R,L,B),k=L.headType||'human';if(sk&&k==='skull'){const u=sk.ry/.128,rz=sk.rz,q=(g,kd,c,x,y,z,a=0,s1=1,s2=1,s3=1)=>R.add('head',g,kd,c,R.headC.x+x*u,R.headC.y+y*u,R.headC.z+z,a,0,0,s1,s2,s3),bc=L.boneC||'#e8dcc0';
  for(const sd of [1,-1]){q(G.sph(.036*u,12,9),'eye','#0d0908',sd*.043,.008,rz*.9,0,1.05,1.05,.62);q(G.sph(.0125*u,8,6),'glow',L.glowEyes||'#7affd0',sd*.043,.006,rz*1.07);R.add('head',G.cap(.013*u,.05*u,7),'bone',shade(bc,1.05),R.headC.x+sd*.045*u,R.headC.y+.045*u,R.headC.z+rz*1.02,0,0,HALF+sd*.35);q(G.sph(.02*u,8,6),'bone',shade(bc,1.02),sd*.07,-.035,rz*.84,0,1.2,.7,1);}
  q(G.cone(.017*u,.034*u,3),'eye','#0d0908',0,-.032,rz*1.03,0,1,1,.6);q(G.box(.092*u,.03*u,.02*u),'eye','#120c0a',0,-.079,rz*.97);
  for(let i=0;i<7;i++)for(const b of [0,1])q(G.box(.0105*u,.0165*u,.012*u),'bone',shade(bc,1.12),-.039+i*.013,-.07-b*.019,rz*1.06-Math.abs(i-3)*.0035*u);}
 if(!sk||k==='skull'||k==='wolf'||k==='lizard')return sk;
 if(/chapeu|conico|fez/.test(L.helm||'')&&L.hair)F6.hair(R,Object.assign({},L,{hair:L.hair==='short'||L.hair==='spiky'||L.hair==='wild'?'chapeu':L.hair}),(...q)=>{},sk);
 const P=R.P,f=P.sex==='f',{rx,ry,rz}=sk,u=ry/.128,C=CENTRO(R),skin=L.skin||'#e0b48f',hum=k==='human'||k==='elf',hc=R.headC;
 const at=(bn,g,kd,c,x,y,z,a=0,b=0,q=0,sx=1,sy=1,sz=1)=>R.addM(bn,g,kd,c,new T.Matrix4().compose(V(C.x+x*u,C.y+y*u,C.z+z),new T.Quaternion().setFromEuler(new T.Euler(a,b,q)),V(sx,sy,sz)));
 const pele=(g,c=1)=>{F6.paint(g,v=>shade(skin,c*(1+v.y*3/u)));return g;};
 if(hum&&!f){at('head',pele(G.cap(.0125*u,.04*u,8),1.02),'skin',skin,0,-.004,rz*.99,-.3);at('head',pele(G.sph(.0215*u,12,9),1.05),'skin',skin,0,-.03,rz*1.1,0,0,0,1.05,.86,.95);for(const sd of [1,-1])at('head',pele(G.sph(.0135*u,8,6),.93),'skin',skin,sd*.018,-.033,rz*1.03);}
 if(GRANDE(k)){at('head',pele(G.sph(.03*u,12,9),1.02),'skin',skin,0,-.026,rz*1.06,0,0,0,1.5,.85,.9);for(const sd of [1,-1]){at('head',pele(G.sph(.019*u,8,6),.92),'skin',skin,sd*.036,-.03,rz*1.02);at('head',G.cone(.0175*u,.07*u,7),'bone','#f3e8cc',sd*.052,-.07,rz*1.0,.1,0,sd*-.22);}}
 if(!hum||!f)for(const sd of [1,-1]){const S=sd>0?'L':'R',cor=hum?(L.hairC&&L.hair!==''?L.hairC:'#2a2018'):shade(skin,.42),g=G.cap((hum?.0115:.0145)*u,.046*u,7);F6.paint(g,v=>shade(cor,1.1+v.y*-6/u));at('sobr.'+S,g,hum?'hair':'skin',cor,sd*.043,hum?.04:.043,rz*(hum?1.0:1.02),0,0,HALF+sd*(hum?.12:.34),1,1,.85);}
 // boca grande e aberta para quem ruge
 if(!hum){const w=k==='goblin'?1.25:1.1;at('boca',G.sph(.034*u,14,10),'eye','#3a0d10',0,-.066,rz*.93,0,0,0,w*1.15,.95,.42);at('boca',G.sph(.02*u,10,7),'skin','#b5424a',0,-.085,rz*.98,0,0,0,w*1.1,.5,.45);
  for(let i=-2;i<=2;i++){at('boca',G.cone(.0085*u,.02*u,5),'bone','#f6efd8',i*.0135*w,-.048,rz*1.045-Math.abs(i)*.003*u,Math.PI);if(i%2)at('boca',G.cone(.008*u,.018*u,5),'bone','#f6efd8',i*.014*w,-.088,rz*1.035);}}
 if(k==='human')for(const sd of [1,-1])at('head',pele(G.sph((f?.022:.03)*u,10,8),.95),'skin',skin,sd*rx/u*1.0,-.004,-.006*u,0,0,sd*.2,.42,1.1,.78);
 return sk;};
// ---------- dobras de roupa e músculos na malha ----------
const bd=F6.bodyDesc;F6.bodyDesc=function(R){const B=bd(R),P=R.P,s=P.s,f=P.sex==='f',t0=B.torso,a0=B.arm;
 B.torso=(y,off=0,o={})=>{const r=t0(y,off,o),b=r.bump;if(o.flat||off>.012)return r;const ms=P.ms;r.bump=a=>{let e=0;const fr=Math.sin(a),x=Math.cos(a);
   if(R.nu&&!f){e+=ms*.02*(gauss(a,HALF-.5,.36)+gauss(a,HALF+.5,.36))*gauss(y,1.43,.06);e-=ms*.013*gauss(a,HALF,.06)*sstep(1.12,1.2,y)*sstep(1.52,1.46,y);e-=ms*.01*gauss(y,1.345,.018)*sstep(.35,.7,fr);
    for(let k=0;k<3;k++)e+=ms*.009*(gauss(a,HALF-.24,.17)+gauss(a,HALF+.24,.17))*gauss(y,1.12+k*.075,.026);e+=ms*.014*(gauss(x,.95,.25)+gauss(x,-.95,.25))*gauss(y,1.36,.09);}
   else if(!R.nu){const k=gauss(y,1.1,.1)+.5*gauss(y,1.5,.06);e+=.0065*k*Math.sin(y*82+x*2.6+Math.sin(a*2)*1.2)+.004*k*Math.sin(a*5+y*31);}
   return b(a)+e*s;};return r;};
 B.arm=(sd,u,off=0)=>{const r=a0(sd,u,off);if(R.nu||off>.01)return r;const b=r.bump;r.bump=a=>b(a)+s*.0055*(gauss(u,.27,.07)+.6*gauss(u,.06,.05))*Math.sin(u*130+Math.sin(a+sd)*1.7);return r;};
 return B;};
const bb=F6.buildBody;F6.buildBody=function(R,B,C){R.nu=!!C.bare;return bb(R,B,C);};
// mão fechada em volta do cabo: quatro dedos em anel, polegar e palma
let ATUAL=null;const mao=F6.hand;F6.hand=function(R,sd,c,glove){const L=ATUAL||{},nm=sd>0?(L.wpnL||(L.dual?L.wpn:'')):L.wpn;if(!nm||nm==='garras')return mao(R,sd,c,glove);
 const s=R.s,S=sd>0?'L':'R',hp=R.wp('hand.'+S),n=F6.WMAP&&F6.WMAP[nm]||nm,up=/^(cajado|arco|cetro|lanca|foice)$/.test(n),q=new T.Quaternion().setFromEuler(new T.Euler(up?.12:HALF+(/^(machado|espadao|maca)$/.test(n)?.75:.4),0,0));
 const o=V(hp.x,hp.y-.075*s,hp.z+.03*s),eixo=V(0,1,0).applyQuaternion(q),cor='#'+c.clone().convertLinearToSRGB().getHexString(),kd=glove?'leather':'skin',h=s*R.P.hand,qt=new T.Quaternion().setFromUnitVectors(V(0,0,1),eixo);
 const M=(g,p,qq,x=1,y=1,z=1)=>R.addM('hand.'+S,g,kd,cor,new T.Matrix4().compose(p,qq,V(x,y,z)));
 for(let i=0;i<4;i++)M(G.tor(.023*h,.0125*h*(i===3?.86:1),7,12),o.clone().addScaledVector(eixo,(i-1.5)*.0205*h),qt,1,1,1.02);
 M(G.sph(.036*h,12,9),V(o.x+sd*.016*h,(o.y*.62+hp.y*.38),(o.z*.6+hp.z*.4)),new T.Quaternion(),.8,1.25,1.1);M(G.sph(.031*h,10,8),V(hp.x,hp.y-.004*s,hp.z+.004*s),new T.Quaternion(),.95,1.1,.95);
 M(G.cap(.0125*h,.034*h,7),o.clone().addScaledVector(eixo,.037*h).add(V(-sd*.02*h,.008*h,.008*h)),new T.Quaternion().setFromEuler(new T.Euler(.5,0,sd*.9)));};
// juba e tufos do lobisomem: mechas grossas em vez de cones
F6.furTufts=function(R,B,L){const s=B.s,f=L.fur||L.skin,N=V(1,0,0),F=V(0,0,1);
 for(let cam=0;cam<3;cam++)for(let i=0;i<13;i++){const a=HALF+Math.PI*(i+.5*cam)/13*2,y=1.645-cam*.055,r=B.torso(Math.min(1.66,y),.0),p=V(0,0,0);F6.ringPt(r,{N,F},a,0,p);const d=V(Math.cos(a),0,Math.sin(a)),l=(.12+.025*((i*7)%3))*s*(Math.sin(a)>.5?.8:1.1);
  mecha(R,[p.clone().addScaledVector(d,-.03*s).add(V(0,.03*s,0)),p.clone().addScaledVector(d,.045*s).add(V(0,-l*.25,0)),p.clone().addScaledVector(d,.05*s).add(V(0,-l,0))],.042*s,shade(f,cam===1?.82:1.02),{w:()=>[['chest',1]],n:5,a:1.15,b:.6});}
 for(const sd of [1,-1]){const S=sd>0?'L':'R',lado=sd>0?0:Math.PI;for(const [b,u,n,l] of [['uarm.'+S,.02,5,.13],['farm.'+S,.36,4,.12]])for(let i=0;i<n;i++){const r=B.arm(sd,u+(i%2)*.05),p=V(0,0,0);const a=lado+(b[0]==='u'?(i-2)*.5:-sd*(.5+i*.35));F6.ringPt(r,{N,F},a,0,p);const d=V(Math.cos(a),0,Math.sin(a));
   mecha(R,[p.clone().addScaledVector(d,-.015*s),p.clone().addScaledVector(d,.035*s).add(V(0,-l*.4*s,0)),p.clone().addScaledVector(d,.02*s).add(V(0,-l*s,0))],.032*s,shade(f,.88),{w:()=>[[b,1]],n:5,a:1.1,b:.6});}
  for(let i=0;i<4;i++)R.add('hand.'+S,G.cone(.0125*s,.06*s,5),'bone','#efe4c8',(i-1.5)*.018*s,-.135*s,.045*s,Math.PI*.82,0,0);
  for(let i=0;i<2;i++)R.add('head',G.cap(.013*s,.05*s,6),'fur',shade(f,.5),sd*.05*s,R.headC.y+.045*s,R.headC.z+.1*s,0,0,HALF+sd*.45);}};
// ---------- FERAS: peito fundo, cintura recolhida, ombro e coxa marcados, jarrete, cabeça com focinho, boca e juba ----------
const FERA={lobo:{},sombrio:{},gelo:{},raposa:{esb:.82,cab:1.15,foc:1.25,pat:.8},pantera:{esb:.95,cab:1.0,foc:.62,gato:1},panda:{urso:1,cab:1.25,foc:.6},urso:{urso:1,cab:1.02,foc:.85},javali:{porco:1,cab:1.3,foc:.72},lagarto:{rep:1,cab:1.05,foc:1.45}};
const quadVelho=F6.quad;F6.quad=function(L){const tipo=L.beast||'lobo',E=FERA[tipo]||{},Q=Object.assign({},F6.QUAD[tipo]||F6.QUAD.lobo,L),s=(Q.h||1.1)/1.0,R=new F6.Rig6(s);R.s=s;
 const ur=E.urso,po=E.porco,re=E.rep,ga=E.gato,W=(E.esb||1)*(ur?1.5:po?1.3:re?1.15:1),LN=re?1.25:ur?.95:po?.92:ga?1.12:1,H=(re?.3:ur?.46:po?.42:ga?.5:.54),fur=Q.fur,bel=Q.belly,K=re?'scale':'fur',cab=(E.cab||1)*1.12,u=s;
 const escuro=shade(fur,.55),claro=shade(fur,1.25);const X=(W>1.2?.125:.105)*W;
 const zc=.27*LN,zh=-.3*LN,yc=H+(ur?.1:po?.13:.06),yh=H+(ur?.06:po?.03:.05);
 R.bone('hips',null,0,yh*u,zh*u);R.bone('spine','hips',0,.02*u,.26*LN*u);R.bone('chest','spine',0,(yc-yh-.02)*u,(zc-zh-.26*LN)*u);
 const ny=re?.05:ur?.08:po?.0:.16,nz=re?.2:ur?.16:po?.18:.13;R.bone('neck','chest',0,.07*u,.13*u);R.bone('head','neck',0,ny*u,nz*u);
 for(const sd of [1,-1]){const S=sd>0?'L':'R';R.bone('uarm.'+S,'chest',X*sd*u,-.03*u,.03*u);R.bone('farm.'+S,'uarm.'+S,0,-(H*.46)*u,-.02*u);R.bone('hand.'+S,'farm.'+S,0,-(yc-.03-H*.46-.045)*u,.02*u);
  R.bone('thigh.'+S,'hips',X*sd*u,-.0*u,-.01*u);R.bone('shin.'+S,'thigh.'+S,0,-(yh*.45)*u,.05*u);R.bone('foot.'+S,'shin.'+S,0,-(yh*.55-.045)*u,-.06*u);}
 R.bone('tail','hips',0,.07*u,-.15*u*LN);R.bone('mandibula','head',0,-.03*u*cab,.06*u*cab);
 const tom=(a,k=1)=>{const up=Math.sin(a);return up>.1?shade(fur,lerp(1,.66,sstep(.1,.95,up))*k):'#'+lin(fur).lerp(lin(bel),sstep(.1,.85,-up)).convertLinearToSRGB().getHexString();};
 // tronco [z, y centro, meia largura, cima, baixo]
 const T0=ur?[[-.5,.03,.05,.05,.05],[-.45,.04,.13,.13,.12],[-.34,.05,.17,.17,.17],[-.16,.03,.18,.17,.18],[.04,.04,.18,.19,.19],[.2,.07,.175,.22,.19],[.34,.06,.15,.19,.17],[.45,.05,.1,.12,.12],[.5,.05,.04,.05,.05]]
  :po?[[-.47,.02,.04,.04,.04],[-.42,.03,.11,.11,.1],[-.3,.04,.15,.15,.13],[-.1,.05,.155,.17,.15],[.1,.07,.165,.22,.17],[.25,.08,.16,.25,.17],[.37,.06,.13,.2,.15],[.47,.04,.07,.1,.09],[.51,.03,.03,.04,.04]]
  :re?[[-.5,.03,.04,.04,.04],[-.42,.03,.1,.09,.08],[-.25,.03,.135,.12,.1],[-.05,.03,.145,.13,.11],[.15,.04,.14,.13,.11],[.32,.05,.12,.11,.1],[.43,.05,.08,.08,.08],[.49,.05,.04,.04,.04]]
  :[[-.46,.04,.035,.04,.04],[-.42,.04,.09,.085,.085],[-.33,.045,.125,.11,.125],[-.2,.05,.115,.1,.1],[-.07,.055,.1,.1,.07],[.06,.045,.12,.12,.13],[.19,.035,.145,.145,.19],[.3,.04,.14,.15,.185],[.39,.065,.1,.12,.13],[.45,.085,.05,.06,.07]];
 const fl=(zz)=>{const wc=sstep(-.1*u,.2*u,zz),wh=1-sstep(-.28*u,.0,zz);return [['hips',wh],['spine',Math.max(0,1-wc-wh)],['chest',wc*(1-wh)]];};
 const casca=(inf,tf)=>{const rg=[];const M=T0.length-1;for(let i=0;i<=M*2;i++){const f=i/2,a=Math.min(M-1,Math.floor(f)),t=f-a,q=T0[a].map((v,k)=>{const p0=T0[Math.max(0,a-1)][k],p1=v,p2=T0[a+1][k],p3=T0[Math.min(M,a+2)][k];return .5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t);});
   const zz=q[0]*LN*u;rg.push({c:V(0,(H+q[1])*u,zz),rx:Math.max(.01,q[2]*W+inf)*u,rzF:Math.max(.01,q[3]*Math.sqrt(W)+inf)*u,rzB:Math.max(.01,q[4]*Math.sqrt(W)+inf)*u,w:fl(zz),
    bump:an=>{const ln=Math.abs(Math.cos(an));return u*(.014*ln*(gauss(q[0],.25,.09)+gauss(q[0],-.32,.08))-(re||ur?0:.008)*ln*gauss(q[0],.06,.06)+(re?0:.0045*Math.sin(an*9+q[0]*34)*Math.cos(an*4-q[0]*21)));},
    cf:an=>{if(Q.patch&&Math.abs(q[0]-.27)<.13)return lin(Q.patch);return lin(tom(an,1+.07*Math.sin(an*7+q[0]*40)));}});}return rg;};
 R.addS(F6.loft(R,casca(0),{N:16,front:V(0,1,0)}),K);
 const hd=R.wp('head'),nk0=R.wp('chest');
 // pescoço musculoso, emendando por dentro do peito
 const nk=[];for(let i=0;i<=7;i++){const t=i/7,b=1-t;nk.push({c:V(0,lerp(nk0.y+.015*u,hd.y,t)+.015*u*Math.sin(t*3.1),lerp(nk0.z+.05*u,hd.z-.015*u,t)),rx:lerp(.125*Math.min(1.35,W),.088*cab*Math.sqrt(W),t)*u,rzF:lerp(.13*Math.min(1.4,W),.085*cab*Math.sqrt(W),t)*u,rzB:lerp(.15*Math.min(1.35,W),.088*cab*Math.sqrt(W),t)*u,w:[['chest',sstep(.75,.0,t)],['neck',1-Math.abs(t-.55)*1.7],['head',sstep(.6,1,t)]],bump:a=>.004*u*Math.sin(a*8+t*6),cf:a=>lin(Q.patch&&t<.25?Q.patch:tom(-a))});}
 R.addS(F6.loft(R,nk,{N:16,front:V(0,.4,.9)}),K);
 // cabeça: crânio + focinho numa superfície só [z, y, largura, cima, baixo]
 const fo=E.foc||1,cw=ur?1.2:po?.95:ga?1.1:re?1:1,h=cab*u,C=(g,kd,c,x,y,z,a=0,b=0,q=0,sx=1,sy=1,sz=1,bn='head')=>{const p=R.wp(bn);R.addM(bn,g,kd,c,new T.Matrix4().compose(V(hd.x+x*h,hd.y+y*h,hd.z+z*h),new T.Quaternion().setFromEuler(new T.Euler(a,b,q)),V(sx,sy,sz)));};
 const CB=[[-.11,.015,.03,.03,.03],[-.09,.02,.08,.075,.07],[-.03,.03,.112,.1,.09],[.035,.025,.11,.088,.085],[.08,.005,.085,.064,.06],[.115,-.01,.06,.042,.042],[.115+.07*fo,-.018,po?.056:.046,.034,.034],[.115+.125*fo,-.022,po?.058:.037,po?.044:.028,.028],[.115+.14*fo,-.023,po?.045:.018,po?.034:.014,.014]];
 const hr=[];for(let i=0;i<=16;i++){const f=i/2,a=Math.min(7,Math.floor(f)),t=f-a,q=CB[a].map((v,k)=>lerp(v,CB[a+1][k],t*t*(3-2*t)*.5+t*.5)),z=q[0];hr.push({c:V(0,hd.y+q[1]*h,hd.z+z*h),rx:q[2]*cw*h,rzF:q[3]*h,rzB:q[4]*h*.82,w:[['head',1]],bump:an=>h*(.012*gauss(z,.045,.03)*(gauss(an,HALF-.62,.3)+gauss(an,HALF+.62,.3))+.01*gauss(z,-.0,.05)*(gauss(an,-.25,.4)+gauss(an,Math.PI+.25,.4))),
   cf:an=>{const up=Math.sin(an),m=Q.muzzle||mistura(fur,bel,.55);if(Q.patch&&z<.12)return lin(shade(fur,1));return lin(z>.1&&up<.45||up<-.1?m:shade(fur,lerp(1,.72,sstep(.2,1,up))));}});}
 R.addS(F6.loft(R,hr,{N:18,front:V(0,1,0)}),K);
 const pz=.115+.135*fo;C(G.sph((po?.032:ga?.016:.022)*h,10,8),'eye',po?shade(fur,.6):'#120e0e',0,-.014,pz+.004,0,0,0,1.25,.85,.75);if(po)for(const sd of [1,-1])C(G.sph(.009*h,6,5),'eye','#140a0a',sd*.016,-.015,pz+.028);
 // mandíbula aberta com língua e presas (osso próprio: abre no ataque)
 {const jw=[],jl=.12+.115*fo;for(let i=0;i<=7;i++){const t=i/7;jw.push({c:V(0,hd.y-(.052+.03*t)*h,hd.z+(.03+t*(jl-.03))*h),rx:lerp(.07*cw,.026,t)*h,rzF:.013*h,rzB:.02*h,w:[['mandibula',1]],c2:lin(shade(mistura(fur,bel,.5),.9))});}R.addS(F6.loft(R,jw,{N:10,front:V(0,1,0),capA:.004*h,capB:.008*h}),K);
  C(G.sph(.03*h,10,7),'eye','#4a1216',0,-.05,.075+.05*fo,.18,0,0,.95,.35,2.0*fo);C(G.sph(.018*h,10,7),'skin','#c8505a',0,-.058,.09+.05*fo,.22,0,0,1,.35,2.2*fo,'mandibula');
  for(const sd of [1,-1]){C(G.cone(.0095*h,.042*h,6),'bone','#f6efd8',sd*.03,-.056,pz-.035,Math.PI);C(G.cone(.0085*h,.034*h,6),'bone','#f6efd8',sd*.024,-.062,pz-.05,0,0,0,1,1,1,'mandibula');for(let i=0;i<3;i++)C(G.cone(.006*h,.016*h,5),'bone','#f6efd8',sd*(.036+i*.006),-.045,pz-.06-i*.022,Math.PI);}}
 for(const sd of [1,-1]){// olho com íris, pálpebra brava e sobrancelha
  const ex=sd*.062*cw,ey=.052,ez=.078;if(Q.patch)C(G.sph(.034*h,10,8),'fur',Q.patch,ex,ey-.004,ez-.012,0,0,sd*.5,.95,1.3,.6);
  C(G.sph(.0215*h,12,9),'eye',Q.glow?'#fff3c8':'#f4e6b8',ex,ey,ez,0,sd*.5,0,1,.92,.6);C(G.sph(.0135*h,10,8),Q.glow?'glow':'eye',Q.glow||(ga?'#b8e04a':'#d88a20'),ex+sd*.006,ey,ez+.009,0,sd*.5,0,1,1,.6);C(G.sph(.0065*h,8,6),'eye','#0a0608',ex+sd*.009,ey,ez+.015,0,0,0,ga||re?.5:1,1.3,.7);C(G.sph(.0032*h,5,4),'glow','#ffffff',ex+sd*.004,ey+.006,ez+.019);
  C(G.cap(.0105*h,.036*h,7),K,shade(Q.patch||fur,.5),ex*.86,ey+.021,ez+.008,0,sd*.75,HALF+sd*.42,1,1,.8);
  if(Q.ears&&!re){const E2=Q.ears*(ur?.8:1);if(ur||Q.patch){const g=G.sph(.042*h*E2,12,9);C(g,K,Q.patch||shade(fur,.8),sd*.088*cw,.1,-.03,0,0,0,1,1,.5);C(G.sph(.026*h*E2,10,7),'skin',shade(bel,.8),sd*.088*cw,.1,-.012,0,0,0,1,1,.5);}
   else{const l=(ga?.085:.14)*E2;const g=G.cone(.04*h*E2,l*h,5);F6.deform(g,v=>{const k=v.y/(l*h)+.5;v.z-=.02*h*k*k;v.x*=1+.25*Math.sin(k*3.1);});F6.paint(g,v=>shade(fur,lerp(.95,.45,v.y/(l*h)+.5)));C(g,K,fur,sd*.066*cw,.11+l*.25,-.03,-.22,sd*.3,sd*-.28,1,1,.42);C(G.cone(.024*h*E2,l*.72*h,4),'skin',mistura('#d88a80',fur,.35),sd*.064*cw,.105+l*.24,-.012,-.22,sd*.3,sd*-.28,1,1,.25);}}
  if(Q.tusks||po){const b=V(hd.x+sd*.042*h,hd.y-.05*h,hd.z+(pz-.04)*h);R.addS(F6.tube(R,[0,1,2,3,4,5].map(i=>{const t=i/5;return {p:V(b.x+sd*(.035*Math.sin(t*2.2))*h,b.y+(.1*t*t+.005)*h,b.z+(.05*Math.sin(t*2.4))*h),r:(.015-.0125*t)*h,w:[['head',1]],c:shade('#f4e8c8',lerp(.8,1.1,t))};}),.01*h,{N:7,cap:.001}),'bone');}
  if(ga)for(let i=0;i<3;i++)C(G.cap(.0012*h,.075*h,3),'bone','#e8e4da',sd*.06,-.018-i*.009,pz-.03,0,sd*.3,HALF+sd*(.15-.14*i));}
 // bochecha, juba e crina em mechas
 const tufo=(p,d,l,r,bn,c)=>mecha(R,[p.clone().addScaledVector(d,-r*.7),p.clone().addScaledVector(d,l*.55),p.clone().addScaledVector(d,l).add(V(0,-l*.3,-l*.25))],r,c,{w:()=>[[bn,1]],n:3,N:4,a:1.1,b:.65});
 if(!re&&!ga&&!ur){for(const sd of [1,-1])for(let i=0;i<3;i++)tufo(V(hd.x+sd*.095*cw*h,hd.y+(.03-i*.035)*h,hd.z-.02*h),V(sd*.65,-.25-.2*i,-.6).normalize(),.085*h,.027*h,'head',shade(i===2?bel:fur,.95));
  if(!po)for(let k=0;k<3;k++)for(let i=0;i<9;i++){const a=(i+.5*(k%2))/9*TAU,t=.2+k*.28,c=V(0,lerp(nk0.y+.015*u,hd.y,t),lerp(nk0.z+.05*u,hd.z-.015*u,t)),rr=lerp(.12*Math.min(1.35,W),.085*cab,t)*u,sa=Math.sin(a),d=V(Math.cos(a)*.8,sa>0?sa*.6:-.75,sa>0?-.6:-.15).normalize();tufo(V(c.x+Math.cos(a)*rr,c.y+sa*rr,c.z-.1*sa*rr),d,(.085+.02*((i*5)%3))*u*(tipo==='raposa'?.7:1),.034*u,k===2?'neck':'chest',shade(sa<-.75?bel:fur,sa>.4?.72:.95));}}
 if(po||ur&&Q.mane||tipo==='sombrio')for(let i=0;i<10;i++){const z=lerp(-.22,.4,i/9),y=(po?.3:ur?.29:.185);tufo(V(0,(H+y-(po?.5:.2)*Math.pow(z-.22,2))*u,z*LN*u),V(((i%2)*2-1)*.18,.8,-.55).normalize(),(po?.1:.08)*u,.028*u,z>.1?'chest':'spine',shade(fur,.55));}
 if(re)for(let i=0;i<11;i++){const z=lerp(-.4,.42,i/10);C2(z);}function C2(z){const y=H+.03+.13*Math.sqrt(W)*(1-1.6*Math.pow(z-.03,2))-.0,bn=z>.15?'chest':z>-.15?'spine':'hips',p=R.wp(bn);R.addM(bn,G.cone(.026*u,.1*u*(1-.6*Math.abs(z)),4),'scale',Q.glow?shade(Q.glow,.7):escuro,new T.Matrix4().compose(V(0,(y+.02)*u,z*LN*u),new T.Quaternion().setFromEuler(new T.Euler(-.45,0,0)),V(.5,1,1)));}
 // pernas: ombro/coxa cheios, junta marcada, canela fina, jarrete atrás e pata com dedos
 const PT=(E.pat||1)*(ur?1.4:po?.95:re?1.1:1);
 for(const sd of [1,-1])for(const fr of [1,0]){const S=sd>0?'L':'R',A=(fr?'uarm.':'thigh.')+S,Bn=(fr?'farm.':'shin.')+S,Cn=(fr?'hand.':'foot.')+S,p0=R.wp(A),p1=R.wp(Bn),p2=R.wp(Cn),lg=[];
  const pf=fr?[[-.16,.02,.03,.03],[-.08,.058,.074,.07],[.06,.074,.094,.086],[.22,.062,.076,.068],[.36,.05,.056,.055],[.48,.041,.043,.05],[.56,.04,.046,.04],[.7,.034,.037,.033],[.86,.028,.03,.029],[.95,.031,.034,.031],[1,.034,.036,.032]]
   :[[-.2,.02,.035,.035],[-.1,.06,.085,.085],[.06,.086,.125,.115],[.2,.074,.105,.095],[.34,.056,.074,.066],[.47,.042,.052,.048],[.58,.036,.04,.046],[.7,.029,.031,.038],[.82,.027,.029,.036],[.94,.03,.033,.03],[1,.034,.036,.032]];
  for(const [t,rx,f,b] of pf){const p=t<.5?p0.clone().lerp(p1,Math.max(t,-.3)/.5):p1.clone().lerp(p2,(t-.5)/.5);if(t<0){p.copy(p0);p.y-=t*.6*u;p.x-=sd*(-t)*.16*u;}if(!fr&&!ur)p.z+=(t>.5?-.055*Math.sin((t-.5)*2*Math.PI)*(1.2-t):0)*u*1.6;const e=sstep(.4,.6,t),e2=sstep(.9,1,t),k=PT*(t<.35?Math.sqrt(W):Math.max(.95,Math.sqrt(W)));
   lg.push({c:p,rx:rx*u*k,rzF:f*u*k,rzB:b*u*k,w:[[A,(1-e)*(t<0?.6:1)],[fr?'chest':'hips',t<0?.4:0],[Bn,e*(1-e2)],[Cn,e2]],bump:a=>.003*u*Math.sin(a*6+t*20)*(re?0:1),cf:a=>lin(shade(Q.patch||fur,lerp(1.02,t>.6?.62:.85,sstep(.2,.75,t))*(1+.06*Math.sin(a*5))))});}
  R.addS(F6.loft(R,lg,{N:10,capA:.01*u,capB:.01*u}),K);
  const pc=shade(Q.patch||fur,.62),py=.034,M=(g,kd,c,x,y,z,a=0,sx=1,sy=1,sz=1)=>R.addM(Cn,g,kd,c,new T.Matrix4().compose(V(p2.x+x*u*PT,y*u,p2.z+z*u*PT),new T.Quaternion().setFromEuler(new T.Euler(a,0,0)),V(sx,sy,sz)));
  if(po){for(const q of [1,-1])M(G.cyl(.018*u,.03*u,.06*u,7),'eye','#1c1614',q*.018,.03,.018,-.2,.9,1,1.2);}
  else{M(G.sph(.05*u*PT,12,9),K,pc,0,py,.012,0,.95,.66,1.1);for(let i=0;i<4;i++){const x=(i-1.5)*.025;M(G.sph(.0215*u*PT,6,5),K,shade(pc,1.12),x,.022,.058-Math.abs(i-1.5)*.008,0,.85,.95,1.25);M(G.cone(.0085*u*PT,.036*u*PT,5),'bone',re||Q.glow?'#2a2420':'#d8ccb0',x,.018,.09-Math.abs(i-1.5)*.008,HALF+.35);}}}
 // cauda
 const tp=R.wp('tail'),tl=ur?.14:po?.28:re?1.15:ga?.85:.58,tr=ur?.05:po?.014:re?.075:ga?.028:tipo==='raposa'?.1:.075;
 R.addS(F6.tube(R,[...Array(12)].map((_,i)=>{const t=i/11;return {p:V(0,tp.y+(ga?-.22*t+.34*t*t*t:re?-.16*t:po?-.12*t:-.13*Math.sin(t*2.2)+.06*t)*u,tp.z-(t*tl)*u*(ga?.85:.92)),r:(re?lerp(tr,.008,t):ga?tr*(1-.2*t):po?(t>.85?.03:tr):tr*(.32+Math.sin(Math.PI*Math.pow(t,.8)*.96)*.9))*u,w:[['tail',1]],c:t>.74&&!re&&!po?(Q.muzzle||(ga?escuro:shade(bel,.95))):shade(fur,lerp(.8,1.05,t))};}),.04*u,{N:11,cap:.006*u}),K);
 if(!re&&!ga&&!po&&!ur)for(let i=0;i<7;i++){const t=.35+i*.08,a=i*2.4;tufo(V(Math.cos(a)*tr*.7*u,tp.y+(-.13*Math.sin(t*2.2)+.06*t)*u+Math.sin(a)*tr*.7*u,tp.z-t*tl*.92*u),V(Math.cos(a)*.5,Math.sin(a)*.5,-.8).normalize(),.1*u,.034*u,'tail',shade(t>.72?bel:fur,.85));}
 R.P={s};return R;};
const mistura=(a,b,k)=>'#'+lin(a).lerp(lin(b),k).convertLinearToSRGB().getHexString();
// movimento das feras: respiram agachadas, farejam, mostram os dentes e saltam de verdade ao atacar
const clipFera=F6.build;F6.build=function(L){const o=clipFera(L);if(L.kind!=='quad'||!window.LB||!LB._clip)return o;const R=o.rig,clip=LB._clip,TW=Math.PI*2,s=R.s,sig=(f,fase,fn,N=16)=>{const a=[];for(let i=0;i<=N;i++){const t=i/N;a.push([t,...fn(Math.sin((t*f-fase)*TW),t)]);}return a;};
 const pes=/javali/.test(L.beast),pl=k=>({'uarm.L':[[0,-.3*k],[1,-.3*k]],'farm.L':[[0,.55*k],[1,.55*k]],'hand.L':[[0,-.25*k],[1,-.25*k]]});
 const pa=clip('Parado',3,{spine:sig(2,0,k=>[.03+.025*k,0,.015*k]),chest:sig(2,.08,k=>[.04+.03*k]),neck:sig(1,.1,(k,t)=>[.12+.07*Math.sin(t*TW*2),.16*k]),head:sig(1,.17,(k,t)=>[-.06+.09*Math.sin(t*TW*2-.8),.2*k,.06*k]),mandibula:sig(2,.15,k=>[.2+.1*k]),tail:sig(2,.2,k=>[.12,.5*k,0]),
  'uarm.L':sig(2,0,k=>[-.34-.03*k]),'farm.L':sig(2,0,k=>[.42+.05*k]),'hand.L':sig(2,0,k=>[-.08-.02*k]),'uarm.R':sig(2,0,k=>[.12-.03*k]),'farm.R':sig(2,0,k=>[.1+.05*k]),'hand.R':sig(2,0,k=>[-.22-.02*k]),'thigh.L':sig(2,0,k=>[-.2-.02*k]),'shin.L':sig(2,0,k=>[.28+.04*k]),'foot.L':sig(2,0,k=>[-.08-.02*k]),'thigh.R':sig(2,0,k=>[.14-.02*k]),'shin.R':sig(2,0,k=>[.1+.04*k]),'foot.R':sig(2,0,k=>[-.24-.02*k]),_hipsY:sig(2,0,k=>[-.022-.006*k])},R);
 // passo: diagonais alternadas; trote com suspensão; garupa e ombro ondulam
 const passo=(n,dur,a,run)=>{const perna=(f,tras)=>{const A=[],B2=[],D=[];for(let i=0;i<=16;i++){const t=i/16,p=(t+f)%1,ap=p<.55,k=ap?p/.55:(p-.55)/.45,x=ap?lerp(-a,a,k):lerp(a,-a,k*k*(3-2*k)),dob=ap?.08+.1*Math.sin(k*Math.PI):Math.sin(k*Math.PI)*(run?1.35:.95);A.push([t,x-(tras?0:dob*.35)]);B2.push([t,dob*(tras?.9:1)]);D.push([t,-x*.45-dob*.4+(ap?0:.35*Math.sin(k*Math.PI))]);}return [A,B2,D];};
  const g=run?[0,.08,.5,.58]:[0,.5,.75,.25],o2={};[['uarm.L','farm.L','hand.L',0],['uarm.R','farm.R','hand.R',0],['thigh.L','shin.L','foot.L',1],['thigh.R','shin.R','foot.R',1]].forEach(([x,y,z,t],i)=>{const r=perna(g[i],t);o2[x]=r[0];o2[y]=r[1];o2[z]=r[2];});
  Object.assign(o2,run?{spine:sig(1,.1,k=>[.16*k]),chest:sig(1,.22,k=>[-.14*k]),hips:sig(1,0,k=>[-.12*k]),neck:sig(1,.3,k=>[.12+.12*k]),head:sig(1,.36,k=>[-.06-.1*k]),tail:sig(1,.3,k=>[-.15+.3*k]),mandibula:[[0,.35],[1,.35]],_hipsY:sig(1,.05,k=>[.035+.06*k])}
   :{spine:sig(1,0,k=>[.02,.07*k,.03*k]),chest:sig(1,.1,k=>[0,-.1*k,-.04*k]),hips:sig(1,0,k=>[0,.06*k,.045*k]),neck:sig(2,.1,k=>[.14+.06*k]),head:sig(2,.2,k=>[-.06-.05*k]),tail:sig(1,.2,k=>[.05,.4*k]),mandibula:[[0,.14],[1,.14]],_hipsY:sig(2,.05,k=>[-.012+.012*k])});return clip(n,dur,o2,R);};
 const atk=clip('Atacar',.9,{hips:[[0,0],[.28,.16],[.5,-.3],[.64,.12],[1,0]],spine:[[0,0],[.28,.12],[.48,-.35],[.64,.22],[1,0]],chest:[[0,0],[.28,.1],[.48,-.25],[.64,.2],[1,0]],neck:[[0,.1],[.28,-.3],[.5,.1],[.6,.45],[.75,.35,.25],[1,.1]],head:[[0,0],[.28,-.15],[.5,-.5],[.6,.2],[.7,.1,.0,.35],[.8,.1,0,-.3],[1,0]],mandibula:[[0,.2],[.28,.3],[.5,1.0],[.6,.02],[.8,.1],[1,.2]],
  'uarm.L':[[0,-.2],[.28,.35],[.5,-1.45],[.64,-.5],[1,-.2]],'farm.L':[[0,.3],[.28,.5],[.5,.75],[.64,.2],[1,.3]],'uarm.R':[[0,0],[.28,.35],[.5,-1.2],[.64,-.35],[1,0]],'farm.R':[[0,.2],[.28,.5],[.5,.9],[.64,.2],[1,.2]],'thigh.L':[[0,-.1],[.28,-.65],[.5,.75],[.64,-.2],[1,-.1]],'thigh.R':[[0,.1],[.28,-.5],[.5,.6],[.64,0],[1,.1]],'shin.L':[[0,.2],[.28,.95],[.5,.05],[.64,.4],[1,.2]],'shin.R':[[0,.1],[.28,.85],[.5,.05],[.64,.3],[1,.1]],'foot.L':[[0,-.1],[.28,-.3],[.5,.5],[1,-.1]],'foot.R':[[0,-.1],[.28,-.3],[.5,.5],[1,-.1]],tail:[[0,0],[.28,.5],[.5,-.6],[1,0]],_hipsY:[[0,-.02,0],[.28,-.1,-.12],[.5,.16,.25],[.64,-.05,.2],[1,-.02,0]]},R,false);
 const N=[pa,passo('Andar',1,.42,false),passo('Correr',.55,.8,true),atk],ns=new Set(N.map(c=>c.name));o.clips=o.clips.filter(c=>!ns.has(c.name)).concat(N);o.root.animations=o.clips;return o;};
const br=F6.build;F6.build=function(L){ATUAL=L;const o=br(L),R=o.rig;if(L.kind!=='quad'&&R&&R.P&&R.P.cab){const b=R.bones,P=R.P,e=(n,x,y,z)=>{if(b[n])b[n].scale.set(x,y,z);};e('head',P.cab,P.cab,P.cab);for(const S of ['L','R']){e('hand.'+S,P.mao,P.mao,P.mao);e('foot.'+S,P.pe,1,P.pe);}}return o;};
})();
