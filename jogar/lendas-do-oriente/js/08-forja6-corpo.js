/* =====================================================================
   FORJA 6 — CORPO: esqueleto, anatomia contínua, mãos, pés, cabeças, cabelos
   Proporções heroicas (~7,8 cabeças), tronco com peito/cintura/quadril,
   ombros com deltoide, cotovelos e joelhos mesclados entre dois ossos.
   ===================================================================== */
(function(){
'use strict';
const T=THREE,F6=window.F6;const {clamp,lerp,sstep,gauss,lin,col,shade,mixC,keyAt,TAU}=F6;const G=F6.G;
const V=(x,y,z)=>new T.Vector3(x,y,z);

/* parâmetros do corpo a partir do look */
// 11/12/2026: proporção heroica estilizada (pedido do dono): cabeça um pouco maior (7,6 cabeças),
// ombros mais largos, pernas ~5% mais curtas e mais cheias, peito e braços mais definidos.
F6.bodyParams=function(L){const f=L.sex==='f';const b=L.body||{};
 const heads=clamp(Number(b.heads)||7.6,7.2,8.5);
 const P={sex:f?'f':'m',s:(L.h||2)/2.03,w:b.w||1,d:b.d||1,ms:b.ms!=null?b.ms:(f?.86:1.15),fat:b.fat||0,arm:(b.arm||1)*(f?1.02:1.06),armT:b.armT||0,leg:(b.leg||1)*(f?1.05:1.08),armL:b.armL||1,legL:(b.legL||1)*.95,
  hunch:b.hunch||0,heads,headS:(b.headS||1)*(8/heads),neck:b.neck||1,hand:b.hand||1,foot:b.foot||1,sh:(b.sh||1)*(f?1.04:1.1),hip:b.hip||1,thin:!!b.thin};
 return P;};
// altura com escala de pernas (Ls): pernas esticam, o resto sobe junto
function mkY(P){const Ls=P.legL;return y=>y<.95?.08+(y-.08)*Ls:y+.87*(Ls-1);}

/* ---------- esqueleto (mesmos 19 ossos do jogo) ---------- */
F6.humanRig=function(P){const s=P.s,R=new F6.Rig6(s),Y=mkY(P),f=P.sex==='f';const hz=P.hunch;
 const shX=(f?.168:.198)*P.w*P.sh,thX=(f?.098:.094)*P.w*P.hip;
 R.bone('hips',null,0,Y(.98)*s,0);R.bone('spine','hips',0,(Y(1.08)-Y(.98))*s,.0);R.bone('chest','spine',0,(Y(1.36)-Y(1.08))*s,hz*.05*s);
 R.bone('neck','chest',0,(Y(1.625)-Y(1.36))*s,hz*.08*s);R.bone('head','neck',0,.072*s*P.neck,hz*.05*s);
 {const hs2=P.headS*(f?.95:1),cy=.115*s*P.headS,rx0=.104*s*hs2,rz0=.118*s*hs2;R.bone('boca','head',0,cy-.066*s*P.headS,rz0*.92);R.bone('marca','head',rx0*.55,cy+.1*s,rz0*.35);R.bone('suor','head',-rx0*.98,cy+.03*s,.02*s);
  for(const sd of [1,-1]){const S2=sd>0?'L':'R';R.bone('sobr.'+S2,'head',sd*rx0*.42,cy+.036*s,rz0*.9);R.bone('palp.'+S2,'head',sd*rx0*.4,cy+.03*s*P.headS,rz0*.88);}}
 R.bone('capa','chest',0,(Y(1.58)-Y(1.36))*s,-.11*s);R.bone('saia','hips',0,-.02*s,0);R.bone('cabelo','head',0,.11*s,-.09*s);
 for(const sd of [1,-1]){const S=sd>0?'L':'R';R.bone('clav.'+S,'chest',.05*sd*s,(Y(1.58)-Y(1.36))*s,0);R.bone('uarm.'+S,'clav.'+S,(shX-.05)*sd*s,-.01*s,0);
  R.bone('farm.'+S,'uarm.'+S,0,-.29*s*P.armL,0);R.bone('hand.'+S,'farm.'+S,0,-.265*s*P.armL,0);
  R.bone('thigh.'+S,'hips',thX*sd*s,(Y(.95)-Y(.98))*s,0);R.bone('shin.'+S,'thigh.'+S,0,-(Y(.95)-Y(.5))*s,.0);R.bone('foot.'+S,'shin.'+S,0,-(Y(.5)-Y(.08))*s,0);}
 R.Y=Y;R.P=P;return R;};

/* ---------- perfis anatômicos (unidades de s) ----------
   tronco: [y, rx, rzFrente, rzCostas] */
const TORSO_M=[[.84,.06,.05,.06],[.89,.135,.09,.105],[.96,.16,.098,.128],[1.03,.156,.098,.118],[1.11,.138,.098,.1],[1.19,.145,.104,.1],[1.28,.163,.116,.104],
 [1.37,.183,.132,.11],[1.45,.196,.128,.116],[1.52,.2,.112,.114],[1.565,.192,.1,.106],[1.605,.16,.082,.088],[1.64,.1,.064,.066],[1.665,.07,.058,.058]];
const TORSO_F=[[.84,.06,.05,.065],[.89,.145,.092,.115],[.96,.176,.1,.14],[1.03,.168,.096,.126],[1.11,.124,.088,.09],[1.19,.128,.092,.09],[1.28,.142,.1,.096],
 [1.37,.156,.11,.1],[1.45,.165,.108,.104],[1.52,.17,.098,.1],[1.565,.165,.088,.092],[1.605,.138,.074,.078],[1.64,.088,.058,.06],[1.665,.062,.052,.052]];
// braço: [u (descendo do ombro), rx, rzF, rzB, deslocX para fora]
const ARM=[[-.07,.04,.04,.04,0],[-.035,.07,.066,.066,.008],[.02,.078,.072,.07,.012],[.08,.068,.064,.062,.008],[.15,.058,.062,.055,.002],[.22,.051,.054,.05,0],
 [.285,.044,.046,.046,0],[.33,.05,.05,.048,0],[.4,.046,.044,.042,0],[.48,.037,.034,.033,0],[.535,.031,.027,.028,0],[.56,.03,.026,.026,0]];
// perna: [u (descendo do quadril), rx, rzF, rzB, deslocX]
const LEG=[[-.1,.08,.08,.08,0],[-.02,.1,.1,.098,.004],[.08,.096,.098,.094,.006],[.18,.087,.09,.086,.004],[.29,.076,.078,.074,.002],[.38,.064,.066,.062,0],
 [.44,.056,.06,.056,0],[.49,.055,.058,.06,0],[.56,.058,.058,.07,0],[.64,.054,.052,.062,0],[.73,.045,.044,.047,0],[.82,.037,.038,.038,0],[.865,.036,.04,.038,0]];
F6.PROF={TORSO_M,TORSO_F,ARM,LEG};

/* descrição do corpo: funções de anel reutilizadas pelas armaduras (cascas que acompanham o corpo) */
F6.bodyDesc=function(R){const P=R.P,s=P.s,Y=R.Y,f=P.sex==='f';const TK=f?TORSO_F:TORSO_M;
 const hip=R.wp('hips'),spine=R.wp('spine'),chest=R.wp('chest'),neck=R.wp('neck'),head=R.wp('head');
 const B={R,P,s,Y,hip,chest,neck,head};
 const ms=P.ms,fat=P.fat,W=P.w;
 B.torsoW=y=>{const a=sstep(Y(.99),Y(1.1),y),b=sstep(Y(1.24),Y(1.37),y),c=sstep(Y(1.6),Y(1.66),y);
  return [['hips',1-a],['spine',a*(1-b)],['chest',b*(1-c)],['neck',c]];};
 // anel do tronco na altura y (unidades s, sem escala de pernas); off = folga (para cascas)
 B.torso=(y,off=0,o={})=>{const k=keyAt(TK,y);let rx=k[0]*W,rzF=k[1]*P.d,rzB=k[2]*P.d;
  const waist=gauss(y,1.13,.12);rx+=fat*.05*waist+fat*.02;rzF+=fat*.075*gauss(y,1.12,.16);rzB+=fat*.02*waist;
  const up=sstep(1.25,1.55,y);rx*=lerp(1,.9+.12*ms,up);rzF*=lerp(1,.94+.08*ms,up);
  const yy=Y(y)*s;const cz=P.hunch*.07*sstep(1.2,1.62,y)*s;const c=V(0,yy,cz);
  const bump=a=>{let b=0;const fr=Math.sin(a);
   if(!f&&!o.flat){const sc=o.sculpt||1;for(const ab of [Math.PI/2-.5,Math.PI/2+.5])b+=ms*.011*sc*gauss(a,ab,.42)*gauss(y,1.42,.065);if(o.sculpt){b+=.007*gauss(a,Math.PI/2,.07)*sstep(1.22,1.3,y);for(let k=0;k<4;k++)b+=.004*o.sculpt*gauss(a,Math.PI/2,.5)*gauss(y,1.06+k*.055,.016);}b+=ms*.006*gauss(a,Math.PI/2,.3)*gauss(y,1.24,.05);}
   if(f&&!o.flat){for(const ab of [Math.PI/2-.52,Math.PI/2+.52])b+=.034*gauss(a,ab,.36)*gauss(y,1.415,.058)*(o.breast!=null?o.breast:1);}
   if(!o.flat){b+=.01*gauss(a,-Math.PI/2,.5)*gauss(y,.99,.06)*(f?1.4:1);b+=ms*.006*gauss(a,-Math.PI/2+.7,.35)*gauss(y,1.48,.08)+ms*.006*gauss(a,-Math.PI/2-.7,.35)*gauss(y,1.48,.08);
    b-=.006*gauss(a,-Math.PI/2,.12)*gauss(y,1.3,.2);}
   return b*s+off*s;};
  return {c,rx:rx*s,rzF:rzF*s,rzB:rzB*s,bump,w:B.torsoW(yy)};};
 // braço: lado sd (1=L), u = descida a partir do ombro (unidades s, antes da escala do braço)
 B.arm=(sd,u,off=0)=>{const S=sd>0?'L':'R';const sp=R.wp('uarm.'+S);const k=keyAt(ARM,u);const A=P.arm*(.85+.15*ms);
  const c=V(sp.x+sd*k[3]*s,sp.y-u*s*P.armL,sp.z);const r=x=>x*s*A+off*s;
  const e1=sstep(.25,.33,u),e2=sstep(.53,.58,u);const w=[['uarm.'+S,1-e1],['farm.'+S,e1*(1-e2)],['hand.'+S,e2],['clav.'+S,u<0?.5*sstep(0,-.07,u):0]];
  // v9.9: MUSCULATURA DEFINIDA por tamanho de braço (P.armT 0..4): deltoide em 3 cabeças, bíceps com pico, tríceps em ferradura,
  // braquiorradial no antebraço, SULCOS entre músculos (linhas escuras) e VEIAS em relevo nos tamanhos maiores
  const mk=Math.max(0,(P.armT||0)/4),out=sd>0?0:Math.PI,PI2=Math.PI/2;
  const da=(a,b)=>{let d=a-b;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;return d;},G2=(a,b,w)=>Math.exp(-Math.pow(da(a,b)/w,2));
  const vein=a=>u>.3&&u<.53?G2(a,PI2+.45*Math.sin(u*26)+(sd>0?-.25:.25),.07)*sstep(.3,.34,u)*sstep(.53,.48,u):u>.08&&u<.25?G2(a,PI2-.3*sd+.2*Math.sin(u*40),.06)*sstep(.08,.11,u)*sstep(.25,.22,u)*.8:0;
  const groove=a=>{if(!mk)return 0;const dO=Math.abs(da(a,out));const K=Math.min(1,mk*1.4);
   return K*(gauss(u-(.045+.05*Math.min(1.5,dO)),0,.011)*(dO<1.6?1:0)      // "V" do deltoide
    +G2(a,out,.1)*gauss(u,.17,.065)+G2(a,out+Math.PI,.09)*gauss(u,.17,.065)*.7   // separação bíceps/tríceps
    +G2(a,PI2,.7)*gauss(u,.285,.011)                                              // dobra do cotovelo
    +G2(a,PI2+.6*sd,.09)*gauss(u,.41,.07)*.8+G2(a,-PI2,.5)*gauss(u,.235,.012)*.7);};
  const bump=a=>{let b=0;b+=ms*.008*G2(a,PI2,.6)*gauss(u,.15,.06);b+=ms*.006*G2(a,-PI2,.7)*gauss(u,.12,.08);b+=ms*.005*gauss(u,.35,.05)*G2(a,out,1.2);
   if(mk){b+=mk*(.012*gauss(u,.02,.06)*(G2(a,PI2,.7)+G2(a,out,.8)+G2(a,-PI2,.7))+.02*gauss(u,.165,.05)*G2(a,PI2,.5)+.015*gauss(u,.13,.07)*G2(a,-PI2,.7)+.011*gauss(u,.37,.045)*G2(a,out+.4*sd,.8)+.006*gauss(u,.41,.05)*G2(a,PI2,.6));
    b-=.011*groove(a);b+=.0045*mk*vein(a);}
   return b*s;};
  return {c,rx:r(k[0]),rzF:r(k[1]),rzB:r(k[2]),bump,w,groove,vein,mk};};
 B.leg=(sd,u,off=0)=>{const S=sd>0?'L':'R';const tp=R.wp('thigh.'+S);const k=keyAt(LEG,u);const A=P.leg*(.9+.1*ms);const Ls=P.legL;
  const c=V(tp.x+sd*k[3]*s,tp.y-u*s*Ls,tp.z+.004*s*gauss(u,.46,.04));const r=x=>x*s*A+off*s+(P.fat*.02*s*gauss(u,.05,.15));
  const e1=sstep(.42,.5,u),e2=sstep(.84,.88,u);const w=[['thigh.'+S,1-e1],['shin.'+S,e1*(1-e2)],['foot.'+S,e2],['hips',u<0?.6*sstep(0,-.1,u):0]];
  const lk=Math.max(0,(P.armT||0)/4),PI2=Math.PI/2; // v9.9: pernas acompanham a FORÇA — quadríceps em gota, panturrilha em losango e sulcos
  const bump=a=>{let b=0;b+=P.ms*.008*gauss(a,PI2,.7)*gauss(u,.16,.1);b+=.004*gauss(a,PI2,.5)*gauss(u,.46,.025);b+=P.ms*.01*gauss(a,-PI2,.8)*gauss(u,.58,.06);
   // Marcos de joelho e tornozelo integrados à malha (também nas cascas de armadura).
   // A patela frontal quebra o tubo uniforme; maléolos laterais dão leitura à articulação.
   b+=.012*gauss(u,.455,.034)*gauss(a,PI2,.34);
   b+=.006*gauss(u,.815,.028)*(gauss(a,0,.32)+gauss(a,Math.PI,.32));
  // dobra inguinal sutil na face interna das coxas e sulco curto do tornozelo.
  const inner=sd>0?Math.PI:0,da=Math.atan2(Math.sin(a-inner),Math.cos(a-inner));
  b-=.0038*gauss(u,.065,.018)*gauss(da,0,.12);
  b-=.0026*gauss(u,.835,.009);
   if(lk){b+=lk*(.016*gauss(u,.18,.09)*gauss(a,PI2,.6)+.013*gauss(u,.36,.05)*gauss(a,PI2+.5*sd,.4)+.016*gauss(u,.6,.06)*(gauss(a,-PI2+.4,.4)+gauss(a,-PI2-.4,.4)));
    b-=lk*.008*(gauss(a,PI2+.25*sd,.08)*gauss(u,.2,.1)+gauss(u,.47,.012)*gauss(a,PI2,.8)+gauss(a,-PI2,.07)*gauss(u,.6,.06));}
   return b*s;};
  return {c,rx:r(k[0]),rzF:r(k[1]),rzB:r(k[2]),bump,w};};
 B.neckR=(t,off=0)=>{const y=lerp(chest.y+.21*s,head.y+.07*s,t);const z=lerp(chest.z+P.hunch*.06*s,head.z,t);const r=(.049+(f?-.01:.003*P.ms))*s*P.neck+off*s;
  return {c:V(0,y,z+.005*s),rx:r*(1+.15*(1-t)+.9*Math.min(1,P.hunch)*(1-t)*(1-t)),rzF:r*.95,rzB:r*(1.02+.5*Math.min(1,P.hunch)*(1-t)),w:[['chest',sstep(.4,0,t)],['neck',1-Math.abs(t-.45)*1.6],['head',sstep(.55,1,t)]]};};
 return B;};

/* ---------- corpo nu (com cores das roupas por região) ----------
 C: {skin, top, sleeve('none'|'short'|'long'), sl (cor manga), pants, boots, gloves, bare (sem camisa)} */
F6.buildBody=function(R,B,C){const P=R.P,s=P.s,f=P.sex==='f';const Y=R.Y;const Q=C.q||1;
 const skin=lin(C.skin),top=lin(C.bare?C.skin:C.top),pants=lin(C.pants||C.skin),sl=lin(C.sl||C.top);
 const tint=(c,k)=>c.clone().multiplyScalar(k);
 // tronco
 const tr=[];const ys=[];for(let y=.84;y<=1.665;y+=.035/Q)ys.push(y);ys.push(1.665);
 for(const y of ys){const r=B.torso(y);const yt=(y-.84)/.82;const below=y<(C.waistY||1.04);
  const base=below?pants:top;const k=lerp(.8,1.08,yt)*(C.bare?1:(1-.12*gauss(y,1.06,.03)));
  r.cf=(a)=>{let c=tint(base,k*(1-.06*Math.max(0,-Math.sin(a))));if(C.bare&&!below)c=tint(skin,lerp(.9,1.03,yt));if(C.belly&&Math.sin(a)>.2)c=c.clone().lerp(lin(C.belly),Math.min(1,(Math.sin(a)-.2)*1.6)*.75);
   if(!C.bare&&!below&&C.vneck&&y>1.47&&Math.abs(a-Math.PI/2)<(y-1.47)*3.2)c=tint(skin,1);return c;};tr.push(r);}
 R.addS(F6.loft(R,tr,{N:Math.round(22*Q),capA:.02*s,capB:.03*s}),C.bare?'skin':'cloth');
 // pescoço
 const nk=[];for(let i=0;i<=5;i++){const r=B.neckR(i/5);r.c2=tint(skin,lerp(.82,.98,i/5));nk.push(r);}
 R.addS(F6.loft(R,nk,{N:Math.round(14*Q)}),'skin');
 // braços
 for(const sd of [1,-1]){const ar=[];const lim=C.sleeve==='none'?-1:C.sleeve==='short'?.13:C.sleeve==='mid'?.3:.58;
  const MU=(P.armT||0)>0,US=MU?(()=>{const a=[-.07,-.05,-.03];for(let u=0;u<=.56;u+=.0125)a.push(+u.toFixed(4));return a;})():[-.07,-.05,-.03,0,.03,.06,.1,.14,.18,.22,.26,.29,.32,.36,.41,.46,.5,.535,.56];
  for(const u of US){const r=B.arm(sd,u);const sleeve=u<lim;
   r.c2=sleeve?tint(sl,lerp(1.05,.82,u/.56)):tint(skin,lerp(1,.9,u/.56));
   if(MU&&!sleeve){const base=r.c2;r.cf=a=>{const g=Math.min(1,r.groove(a)*1.8),v=r.vein(a);const c=base.clone().multiplyScalar(1-.62*g-.22*v*r.mk);c.b+=.015*v*r.mk;return c;};}
   ar.push(r);}
  R.addS(F6.loft(R,ar,{N:Math.round((MU?30:14)*Q),capA:.02*s}),C.sleeve==='long'?'cloth':'skin');
  // v9.9: braço máximo (tamanho 5) — rachaduras de energia como as da Árvore Mágica correndo pelo braço
  if((P.armT||0)>=4&&C.sleeve!=='long'&&F6.tube){for(let f=0;f<3;f++){const pts=[];let a=Math.PI/2+(f-1)*.9;for(let i=0;i<=22;i++){const u=.04+i/22*.48;a+=(Math.sin(i*1.7+f)*.18);const r=B.arm(sd,u,.002);const q=new T.Vector3();F6.ringPt(r,{N:new T.Vector3(1,0,0),F:new T.Vector3(0,0,1)},a,0,q);pts.push({p:q,w:r.w});}
   R.addS(F6.tube(R,pts,.0026*s,{N:4}),'glow','#6a14ff');}}
  // mão (punho fechado, polegar) — luvas opcionais
  F6.hand(R,sd,C.gloves?lin(C.gloves):skin,!!C.gloves);
 }
 // pernas
 for(const sd of [1,-1]){const lg=[];const bootTop=C.bootTop!=null?C.bootTop:.6;
  for(const u of [-.1,-.06,-.02,.03,.08,.14,.2,.27,.33,.39,.43,.46,.49,.53,.58,.63,.69,.75,.8,.84,.865]){const r=B.leg(sd,u);
   r.c2=u>bootTop&&C.boots?tint(lin(C.boots),lerp(1.05,.85,(u-bootTop)/.3)):tint(pants,lerp(1.02,.82,u/.87)*(1-.12*gauss(u,.46,.03)));lg.push(r);}
  R.addS(F6.loft(R,lg,{N:Math.round(14*Q)}),'cloth');
  F6.foot(R,sd,C.boots?lin(C.boots):lin(C.shoe||'#3a2a1a'),C.barefoot?skin:null);}
};

/* mão: palma + dedos curvados (punho) + polegar */
F6.hand=function(R,sd,c,glove){const s=R.s,S=sd>0?'L':'R',P=R.P,hs=P.hand*(P.sex==='f'?.92:1.1);const hp=R.wp('hand.'+S);const w=[['hand.'+S,1]];
 const rings=[];const pts=[[-.01,.03,.021,.021,0],[.02,.038,.024,.022,.002],[.05,.043,.026,.022,.006],[.075,.044,.026,.022,.012],[.095,.04,.024,.02,.022],[.11,.034,.022,.018,.03],[.12,.024,.016,.014,.034]];
 for(const [u,rx,rf,rb,zf] of pts){rings.push({c:V(hp.x+sd*.004*s,hp.y-u*s*hs,hp.z+zf*s*hs),rx:rx*s*hs,rzF:rf*s*hs,rzB:rb*s*hs,w,c2:c.clone().multiplyScalar(lerp(1,.86,u/.12))});}
 R.addS(F6.loft(R,rings,{N:10,capA:.004*s,capB:.006*s}),glove?'leather':'skin');
 // dedos separados, com falanges, articulações e um polegar opositor.
 // A geometria é rígida no osso da mão, mas cada junta fica legível mesmo à distância de combate.
 const matColor='#'+c.clone().convertLinearToSRGB().getHexString(),kind=glove?'leather':'skin';
 /* 11/12/2026: dedos em 3 falanges com curvatura de mão relaxada, nós dos dedos e polegar opositor curvado */
 const up=V(0,1,0),fingers=[{x:.006,len:.066,r:.0082,b:.18},{x:.021,len:.074,r:.0088,b:.24},{x:.035,len:.069,r:.0083,b:.3},{x:.048,len:.055,r:.0072,b:.38}];
 const seg=(p0,dir,len,rad)=>{const q=new T.Quaternion().setFromUnitVectors(up,dir.clone().negate());const ctr=p0.clone().addScaledVector(dir,len*.5);
   R.addM('hand.'+S,G.cap(rad,len,7),kind,matColor,new T.Matrix4().compose(ctr,q,V(1,1,.86)));return p0.clone().addScaledVector(dir,len);};
 fingers.forEach((f,i)=>{let p=V(hp.x+sd*f.x*s*hs,hp.y-.088*s*hs,hp.z+.028*s*hs);let th=f.b;const splay=sd*(i-1.3)*.05;
  R.addM('hand.'+S,G.sph(f.r*1.18*s*hs,8,6),kind,matColor,new T.Matrix4().compose(p.clone().add(V(0,.002*s,.004*s*hs)),new T.Quaternion(),V(1,1,.9)));// nó do dedo
  [[.44,0],[.31,.42],[.25,.38]].forEach(([k,bend],j)=>{th+=bend;const dir=V(Math.sin(splay),-Math.cos(th),Math.sin(th)).normalize();
   const len=f.len*k*s*hs,rad=f.r*1.15*(1-.13*j)*s*hs;p=seg(p,dir,len,rad);
   if(j<2)R.addM('hand.'+S,G.sph(rad*1.02,7,5),kind,matColor,new T.Matrix4().compose(p,new T.Quaternion(),V(1,1,.88)));});});
 {let p=V(hp.x-sd*.012*s*hs,hp.y-.04*s*hs,hp.z+.022*s*hs);let th=.5;
  [[.034,.0105,0],[.03,.0092,.35],[.024,.008,.3]].forEach(([len,r,bend],j)=>{th+=bend;const dir=V(-sd*Math.cos(th)*.55,-Math.cos(th)*.7,Math.sin(th)*.8).normalize();p=seg(p,dir,len*s*hs,r*s*hs);
   if(j<2)R.addM('hand.'+S,G.sph(r*1.05*s*hs,7,5),kind,matColor,new T.Matrix4().compose(p,new T.Quaternion(),V(1,1,.9)));});}};

/* pé/bota: loft horizontal do calcanhar à ponta */
F6.foot=function(R,sd,c,skinC,o){const s=R.s,S=sd>0?'L':'R',P=R.P,fs=P.foot*(P.sex==='f'?.9:1)*(o&&o.scale||1);const fp=R.wp('foot.'+S);const w=[['foot.'+S,1]];
 const rings=[];const pts=[[-.06,.035,.03,.06],[-.035,.045,.06,.075],[0,.048,.07,.075],[.04,.05,.05,.075],[.09,.052,.032,.075],[.13,.046,.024,.075],[.16,.036,.016,.075],[.175,.022,.01,.072]];
 for(const [z,rx,up,dn] of pts){const cy=fp.y-.0*s;rings.push({c:V(fp.x+sd*.004*s,cy-(.075-dn)*s*0+(-.04)*s*0,fp.z+z*s*fs),rx:rx*s*fs,rzF:up*s,rzB:Math.min(dn*s,fp.y),w,c2:(skinC||c).clone().multiplyScalar(lerp(1.05,.8,(z+.06)/.24))});}
 // achatar a sola no chão
 const g=F6.loft(R,rings,{N:12,front:new T.Vector3(0,1,0),capA:.008*s,capB:.006*s});
 F6.deform(g,v=>{if(v.y<.004*s)v.y=.004*s;});{const Cc=g.attributes.color,P2=g.attributes.position;for(let i=0;i<P2.count;i++)if(P2.getY(i)<.014*s)Cc.setXYZ(i,Cc.getX(i)*.35,Cc.getY(i)*.35,Cc.getZ(i)*.35);}R.addS(g,o&&o.kind||(skinC?'skin':'leather'));
 };

/* ---------- cabeças ---------- */
// crânio esculpido (unidades locais, centro da cabeça na origem)
F6.skull=function(P,o={}){const s=P.s,f=P.sex==='f';const hs=P.headS*(f?.95:1);
 const rx=.104*s*hs*(o.wide||1),ry=.128*s*hs,rz=.118*s*hs;const g=G.sph(1,28,22);
 F6.deform(g,v=>{let x=v.x,y=v.y,z=v.z;
  // mandíbula afinando para o queixo
  if(y<0){const k=-y;x*=1-(f?.42:.3)*(o.anime?1.12:1)*Math.pow(k,1.25)*(o.jaw?1/o.jaw:1);if(z>0)z*=1-.12*k;}
  // queixo à frente
  z+=.08*gauss(y,-.82,.2)*gauss(x,0,.4)*(z>0?1:0)*(o.chin||1);
  // testa reta, nuca maior
  if(z>0&&y>.15)z*=1-.07*y;if(z<0)z*=1.06;if(y>.3)y*=.97;
  // maçãs do rosto e órbitas
  const cheek=gauss(y,-.08,.22)*gauss(Math.abs(x),.62,.2)*(z>0?1:0);z+=.05*cheek*(o.cheek||1);x*=1+.04*cheek*(o.cheek||1);
  for(const ex of [-.36,.36])z-=.05*gauss(x,ex,.16)*gauss(y,.08,.1)*(z>.5?1:0);
  // sobrancelha saliente
  z+=(o.brow||.04)*gauss(y,.2,.08)*(z>.6?1:0)*(1-Math.min(1,Math.abs(x)*.6));
  v.set(x*rx,y*ry,z*rz);});
 return {g,rx,ry,rz};};

F6.head=function(R,L,B){const P=R.P,s=P.s,f=P.sex==='f';const kind=L.headType||'human';const hs=P.headS;
 const hc=V(0,.115*s*hs,.012*s);// centro relativo ao osso da cabeça
 const A=(geo,kind2,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>R.add('head',geo,kind2,c,hc.x+x,hc.y+y,hc.z+z,rx,ry,rz,sx,sy,sz);
 const skin=L.skin||'#e0b48f',eyeC=L.eye||'#3a2a1e';R.headC=hc;
 // v10: CRIADOR DE ROSTOS (estilo Priston) — parâmetros finos do rosto
 const FC=Object.assign({w:1,jaw:1,chin:1,cheek:1,eyeS:1,eyeX:1,eyeY:0,tilt:0,brow:1,browA:0,browY:0,noseL:1,noseW:1,mouth:1,lips:1},L.face||{});
 if(kind==='skull')return F6.headSkull(R,L,A,hc);
 if(kind==='wolf'||kind==='lizard')return F6.headBeast(R,L,A,hc,kind);
 const o={orc:{wide:1.12,jaw:.8,chin:1.4,brow:.09},ogre:{wide:1.2,jaw:.7,chin:1.8,brow:.1},goblin:{wide:1.05,brow:.06},demon:{brow:.07,chin:1.3},elf:{chin:.9},human:{}}[kind]||{};
 if((kind==='human'||kind==='elf')&&L.anime!==false){o.anime=1;o.chin=(o.chin||1)*1.3;}if(kind==='human'||kind==='elf'){o.wide=(o.wide||1)*FC.w;o.jaw=(o.jaw||1)*FC.jaw;o.chin=(o.chin||1)*FC.chin;o.cheek=FC.cheek;}const sk=F6.skull(P,o);F6.paint(sk.g,v=>{const t=(v.y/sk.ry+1)/2;let c=shade(skin,lerp(.86,1.04,t));
  /* 11/12/2026: modelado do rosto — sombra sob as maçãs e sob o queixo, rubor leve nas bochechas */
  if(v.z>0){const nx=v.x/sk.rx,ny=v.y/sk.ry,nz=v.z/sk.rz;const under=gauss(Math.abs(nx),.55,.18)*gauss(ny,-.38,.14)*nz;const blush=gauss(Math.abs(nx),.5,.16)*gauss(ny,-.18,.1)*nz;
   c=shade('#'+c.getHexString(),1-.1*under);if(kind==='human'||kind==='elf')c=mixC(c,'#e07a72',(f?.3:.12)*blush);}
  if(v.y<-.55*sk.ry&&v.z<.4*sk.rz)c=shade('#'+c.getHexString(),.86);if(L.paint&&v.z>0&&Math.abs(v.y)<.02*s)c=col(L.paint);
  if((kind==='human'||kind==='elf')&&!f&&L.stubble&&v.y<-.2*sk.ry&&v.z>0)c=mixC(c,L.hairC||'#2a2018',.35);return c;});
 R.add('head',sk.g,'skin',skin,hc.x,hc.y,hc.z);
 const rx=sk.rx,ry=sk.ry,rz=sk.rz;
 // olhos: branco, íris colorida e brilho
 const glowE=L.glowEyes;
 const anime=(kind==='human'||kind==='elf')&&L.anime!==false;
 for(const sd of [1,-1]){const ex=sd*rx*(anime?.4:.37)*FC.eyeX,ey=ry*(anime?.0:.06)+FC.eyeY*.02*s,ez=rz*.84;
  if(glowE){A(G.sph(.016*s*hs,8,6),'glow',glowE,ex,ey,ez+.002*s,0,0,0,1.3,.75,.5);continue;}
  if(anime){const ew=(f?1.12:1)*hs*FC.eyeS;// olho grande: esclera, íris alta em degradê, pupila, 2 brilhos e pálpebra
   A(G.sph(.024*s*ew,14,10),'eye','#f6f2ea',ex,ey,ez-.002*s,0,0,sd*(.08+FC.tilt),1.12,f?1.3:1.08,.5);
   const ir=G.sph(.017*s*ew,14,10);F6.paint(ir,v=>shade(eyeC,lerp(.55,1.5,(v.y/(.017*s*ew)+1)/2)));A(ir,'eye',eyeC,ex+sd*.002*s,ey-.002*s,ez+.007*s,0,0,0,.92,f?1.32:1.12,.4);
   A(G.sph(.0075*s*ew,8,6),'eye','#070506',ex+sd*.002*s,ey-.002*s,ez+.0115*s,0,0,0,.9,1.25,.4);
   A(G.sph(.0048*s*ew,6,4),'glow','#ffffff',ex-sd*.006*s,ey+.007*s,ez+.0135*s);A(G.sph(.0025*s*ew,5,4),'glow','#ffffff',ex+sd*.006*s,ey-.009*s,ez+.0135*s);
   const lid=G.cap(.0042*s*ew,.046*s*ew,6);A(lid,'hair','#140d0b',ex+sd*.002*s,ey+.021*s*(f?1.2:1),ez+.006*s,0,0,Math.PI/2+sd*(f?.16:.06),1,1,.7);
   if(f)A(G.cone(.004*s,.016*s,4),'hair','#140d0b',ex+sd*.026*s,ey+.024*s,ez+.0,0,0,sd*-1.1);
   // três cílios curtos acompanham a curva da pálpebra externa, sem formar um bloco preto.
   for(let k=0;k<3;k++)A(G.cap(.0017*s*ew,.012*s*ew,4),'hair','#140d0b',ex+sd*(.013+k*.006)*s,ey+.021*s*(f?1.2:1),ez+.010*s,0,0,Math.PI/2+sd*(.18+k*.14),1,1,.7);}
  else{
  A(G.sph(.019*s*hs,10,8),'eye','#f2eee6',ex,ey,ez,0,0,0,1.25,.82,.55);
  A(G.sph(.0115*s*hs,8,6),'eye',eyeC,ex,ey,ez+.009*s*hs,0,0,0,1,1.05,.45);
  A(G.sph(.0045*s*hs,6,4),'eye','#0c0a08',ex,ey,ez+.0135*s*hs,0,0,0,1,1,.5);
  A(G.sph(.003*s*hs,5,4),'glow','#ffffff',ex+.004*s,ey+.004*s,ez+.015*s*hs);}
  // sobrancelha
  const hw0=R.wp('head'),BW=(bn,g,k2,c2,x,y,z,a,b,cc,sx=1,sy=1,sz=1)=>R.addM(bn,g,k2,c2,new T.Matrix4().compose(new T.Vector3(hw0.x+hc.x+x,hw0.y+hc.y+y,hw0.z+hc.z+z),new T.Quaternion().setFromEuler(new T.Euler(a,b,cc)),new T.Vector3(sx,sy,sz)));
  const S2=sd>0?'L':'R';
  if(anime){const ew=(f?1.12:1)*hs*FC.eyeS,eh=.024*s*ew*(f?1.3:1.08);const lid=G.sph(.025*s*ew,12,8);F6.paint(lid,v=>shade(skin,lerp(.85,1,(v.y/(.025*s*ew)+1)/2)));
   BW('palp.'+S2,lid,'skin',skin,ex,ey+eh*.5-eh*.5,ez+.002*s,0,0,sd*.08,1.18,f?1.32:1.1,.62);BW('palp.'+S2,G.cap(.0035*s,.044*s*ew,5),'hair','#140d0b',ex,ey-eh*.45,ez+.016*s,0,0,Math.PI/2,1,1,.6);}
  const br=G.cap(.006*s*hs*FC.brow,.04*s*hs,5);(anime?((...q)=>BW('sobr.'+S2,...q)):A)(br,'hair',kind==='orc'||kind==='ogre'?shade(skin,.5):(L.hairC||'#2a2018'),ex+sd*.003*s,ey+.032*s*hs+FC.browY*.012*s,ez+.008*s,0,0,Math.PI/2+sd*((f?-.12:kind==='demon'?.35:-.05)+FC.browA),1,1,1);
  if(f&&!anime){const ls=G.cap(.003*s,.024*s,4);A(ls,'hair','#120c0a',ex+sd*.004*s,ey+.012*s,ez+.006*s,0,0,Math.PI/2+sd*.2);}}
 if(anime){const hw0=R.wp('head'),BW=(bn,g,k2,c2,x,y,z,sx=1,sy=1,sz=1,a=0,b=0,cc=0)=>R.addM(bn,g,k2,c2,new T.Matrix4().compose(new T.Vector3(hw0.x+hc.x+x,hw0.y+hc.y+y,hw0.z+hc.z+z),new T.Quaternion().setFromEuler(new T.Euler(a,b,cc)),new T.Vector3(sx,sy,sz)));
  BW('boca',G.sph(.02*s*hs,12,8),'eye','#3a0e10',0,-.066*s*hs,rz*.9,FC.mouth,.75*FC.lips,.45);BW('boca',G.box(.026*s*hs,.005*s,.006*s),'eye','#f4f0ea',0,-.058*s*hs,rz*.93);BW('boca',G.sph(.011*s*hs,8,6),'skin','#c0484a',0,-.072*s*hs,rz*.92,1,.5,.4);
  for(const k of [0,1])BW('marca',G.box(.035*s,.008*s,.008*s),'glow','#ff2a2a',rx*.55,ry*.75,rz*.4,1,1,1,0,0,k?Math.PI/4:-Math.PI/4);
  BW('suor',G.sph(.014*s,8,6),'glow','#9fe0ff',-rx*1.02,.02*s,.03*s,1,1.2,.7);BW('suor',G.cone(.01*s,.024*s,6),'glow','#9fe0ff',-rx*1.02,.04*s,.03*s,1,1,.7);}
 // nariz
 const nose=kind==='goblin'?G.cone(.022*s,.09*s,6):kind==='orc'||kind==='ogre'?G.sph(.028*s,8,6):G.cone(.017*s*hs,.05*s*hs,4);
 if(kind==='goblin')A(nose,'skin',shade(skin,.95),0,-.02*s,rz+.035*s,Math.PI/2-.35,0,0);
 else if(kind==='orc'||kind==='ogre')A(nose,'skin',shade(skin,.9),0,-.025*s,rz*.98,0,0,0,1.25,.8,.8);
 else if(anime){/* 11/12/2026: nariz anime limpo — ponte suave + ponta pequena com sombra embaixo (sem narinas escuras) */
  A(G.sph(.0065*s*FC.noseW,10,8),'skin',shade(skin,1.0),0,-.016*s*hs,rz*.985,-.25,0,0,.8,1.5,.75);
  A(G.sph(.0075*s*FC.noseW,10,8),'skin',shade(skin,1.03),0,-.03*s*hs,rz*1.005,0,0,0,1.1,.8,.8);
  A(G.sph(.0062*s*FC.noseW,8,6),'skin',shade(skin,.8),0,-.0365*s*hs,rz*.985,0,0,0,1.5,.45,.6);
 }else A(nose,'skin',shade(skin,.97),0,-.022*s*hs,rz*.97,Math.PI/2-.25,Math.PI/4,0,1,1,.75);
 // boca
 /* 11/12/2026: boca fechada em linha fina com lábio inferior sutil (antes: lábios grossos que viravam "bico") */
 A(G.cap(.0032*s*hs*FC.lips,(anime?.024:f?.03:.036)*s*hs*(kind==='goblin'?1.8:1)*FC.mouth,5),'skin',f?'#9a4a46':shade(skin,.55),0,-.064*s*hs,rz*.915,0,0,Math.PI/2,1,1,.6);
 A(G.sph(.009*s*hs,10,6),'skin',f?'#c8706a':shade(skin,.92),0,-.071*s*hs,rz*.9,0,0,0,1.25,.42,.55);
 // orelhas
 for(const sd of [1,-1]){
  if(kind==='elf'||kind==='demon'){const e=G.cone(.022*s,.11*s,6);A(e,'skin',shade(skin,.95),sd*rx*.98,.005*s,-.01*s,0,0,sd*-1.15,1,1,.35);}
  else if(kind==='goblin'){const e=G.cone(.04*s,.2*s,6);A(e,'skin',shade(skin,.92),sd*(rx+.06*s),.02*s,-.01*s,0,0,sd*-1.35,1,1,.3);}
  else if(kind==='orc'){const e=G.cone(.024*s,.07*s,6);A(e,'skin',shade(skin,.92),sd*rx*1.0,0,-.01*s,0,0,sd*-1.05,1,1,.4);}
  else A(G.sph(.022*s*hs,10,8),'skin',shade(skin,.93),sd*rx*.96,.0,-.008*s,0,0,sd*.15,.4,1,.75);}
 if(kind==='human'||kind==='elf')for(const sd of [1,-1]){
  // concha e lóbulo dão profundidade ao ouvido e continuam pequenos sob o cabelo.
  A(G.sph(.007*s*hs,8,6),'skin',shade(skin,.72),sd*rx*.99,-.002*s,.004*s,0,0,sd*.12,.55,.76,.38);
  A(G.sph(.009*s*hs,8,6),'skin',shade(skin,.91),sd*rx*.97,-.022*s,-.001*s,0,0,0,.55,.48,.5);
 }
 // presas, chifres
 if(kind==='orc'||kind==='ogre')for(const sd of [1,-1])A(G.cone(.011*s,.05*s,6),'bone','#efe4c8',sd*.03*s,-.07*s,rz*.82,-.25,0,sd*-.15);
 if(kind==='demon'||L.horns){const hc2=L.hornC||'#2a1e1a';for(const sd of [1,-1]){const pts=[];for(let i=0;i<=8;i++){const t=i/8;pts.push({p:V(hc.x+sd*(rx*.55+t*.1*s),R.wp('head').y+hc.y+ry*.62+t*.12*s-t*t*.04*s,hc.z-.01*s-t*t*.12*s),r:(.03-.026*t)*s*(L.hornS||1),w:[['head',1]],c:shade(hc2,lerp(.7,1.6,t))});}
  R.addS(F6.tube(R,pts,.02*s,{N:7,cap:.002}),'bone');}}
 if(kind==='goblin')for(const sd of [1,-1])A(G.sph(.008*s,6,4),'glow',L.eyeGlow||'#ffd23a',sd*rx*.37,ry*.06,rz*.95);
 // cabelo, barba, capacete
 if(!L.helm||L.helmOpen)F6.hair(R,L,A,sk);
 F6.beard(R,L,A,sk);
 return sk;};

/* crânio de esqueleto/lich */
F6.headSkull=function(R,L,A,hc){const s=R.s;const bone=L.boneC||'#e8dcc0';
 const sk=F6.skull(R.P,{jaw:.9,brow:.06});F6.deform(sk.g,v=>{if(v.y<-.03*s){v.x*=.86;}});R.add('head',sk.g,'bone',bone,hc.x,hc.y,hc.z);
 const rz=sk.rz,ry=sk.ry,rx=sk.rx;
 for(const sd of [1,-1]){A(G.sph(.027*s,10,8),'eye','#0a0806',sd*rx*.38,ry*.05,rz*.82,0,0,0,1.1,1,.6);A(G.sph(.009*s,6,4),'glow',L.glowEyes||'#7affd0',sd*rx*.38,ry*.05,rz*.9);}
 A(G.cone(.018*s,.03*s,3),'eye','#0a0806',0,-.03*s,rz*.95,Math.PI,0,0,1,1,.5);
 for(let i=0;i<8;i++)A(G.box(.008*s,.014*s,.008*s),'bone',shade(bone,1.05),(-.028+i*.008)*s,-.068*s,rz*.85-.004*Math.abs(i-3.5)*s*.4);
 // mandíbula solta
 A(G.box(.075*s,.022*s,.07*s),'bone',shade(bone,.9),0,-.095*s,rz*.45);return sk;};

/* cabeça de fera bípede (lobisomem, homem-lagarto) */
F6.headBeast=function(R,L,A,hc,kind){const s=R.s,P=R.P,fur=L.fur||L.skin||'#5a4a3a',hs=P.headS;const head=R.wp('head');
 const sk=F6.skull(P,{wide:kind==='lizard'?.95:1.15,brow:.08});F6.paint(sk.g,v=>shade(fur,lerp(.75,1.08,(v.y/sk.ry+1)/2)));R.add('head',sk.g,kind==='lizard'?'scale':'fur',fur,hc.x,hc.y,hc.z);
 const rz=sk.rz,rx=sk.rx,ry=sk.ry;const w=[['head',1]];
 // focinho: loft horizontal para a frente
 const len=kind==='lizard'?.2:.17;const rings=[];for(let i=0;i<=7;i++){const t=i/7;const z=head.z+hc.z+rz*.4+t*len*s*hs;const y=head.y+hc.y-.035*s-t*.012*s;
  rings.push({c:V(0,y,z),rx:lerp(.07,kind==='lizard'?.04:.032,t)*s*hs,rzF:lerp(.06,.028,t)*s*hs,rzB:lerp(.065,.03,t)*s*hs,w,c2:lin(shade(fur,lerp(1,kind==='lizard'?.9:1.15,t)))});}
 R.addS(F6.loft(R,rings,{N:12,front:new T.Vector3(0,1,0),capB:.01*s}),kind==='lizard'?'scale':'fur');
 // mandíbula inferior entreaberta
 const jw=[];for(let i=0;i<=6;i++){const t=i/6;jw.push({c:V(0,head.y+hc.y-.075*s-t*.02*s,head.z+hc.z+rz*.35+t*(len-.03)*s*hs),rx:lerp(.055,.026,t)*s,rzF:.018*s,rzB:.02*s,w,c2:lin(shade(fur,.8))});}
 R.addS(F6.loft(R,jw,{N:10,front:new T.Vector3(0,1,0),capB:.006*s}),kind==='lizard'?'scale':'fur');
 const tip=rz*.4+len*s*hs;
 A(G.sph(.022*s,8,6),'eye','#141010',0,-.03*s,tip+.004*s,0,0,0,1.2,.8,.8);
 for(const sd of [1,-1]){A(G.cone(.008*s,.035*s,5),'bone','#f4ecd8',sd*.022*s,-.075*s,tip-.03*s,Math.PI,0,0);A(G.cone(.007*s,.03*s,5),'bone','#f4ecd8',sd*.026*s,-.06*s,tip-.05*s,0,0,0);
  A(G.sph(.014*s,8,6),'glow',L.glowEyes||(kind==='lizard'?'#e8ff4a':'#ffb020'),sd*rx*.5,ry*.12,rz*.82,0,0,0,1.3,.8,.6);
  if(kind==='wolf'){const e=G.cone(.04*s,.12*s,4);A(e,'fur',shade(fur,.85),sd*rx*.7,ry*.85,-.01*s,-.2,0,sd*-.35,1,1,.45);A(G.cone(.022*s,.07*s,4),'skin','#5a3a3a',sd*rx*.7,ry*.84,.004*s,-.2,0,sd*-.35,1,1,.3);}}
 if(kind==='lizard'){for(let i=0;i<6;i++)A(G.cone(.016*s,.07*s,4),'scale',L.crest||'#c9382a',0,ry*(.95-i*.18),-rz*(.1+i*.15),-.6-i*.2,0,0,.5,1,1);}
 return sk;};

/* ---------- cabelos ---------- */
F6.hair=function(R,L,A,sk){const t=L.hair;if(!t||t==='shaved'&&!L.hairC)return;const s=R.s,c=L.hairC||'#2a2018';const rx=sk.rx,ry=sk.ry,rz=sk.rz;
 const grad=(v,lo=.6,hi=1.2)=>shade(c,lerp(lo,hi,clamp((v.y/ry+1)/2,0,1)));
 // calota que acompanha o crânio, com linha do cabelo
 const capG=(scale,front,back,wave)=>{const g=F6.skull(R.P,{}).g;F6.deform(g,v=>{v.multiplyScalar(scale);const a=Math.atan2(v.x,v.z);v.addScaledVector(v.clone().normalize(),(wave||0)*s*(.5+.5*Math.sin(a*14+v.y*60)));});
  F6.clip(g,v=>{const fr=v.z/rz;const lim=fr>.25?front*ry:back*ry;return v.y>lim-(fr>.25?0:.0);});F6.paint(g,v=>grad(v));return g;};
 const hc=R.headC;const addCap=g=>R.add('head',g,'hair',c,hc.x,hc.y,hc.z);
 if(t==='shaved'){addCap(capG(1.012,.35,-.15,0));return;}
 if(t==='afro'||t==='blackpower'){const g=G.sph(.17*s,18,14);F6.deform(g,v=>{v.y*=.95;v.addScaledVector(v.clone().normalize(),.006*s*Math.sin(v.x*200)*Math.sin(v.y*190));});F6.paint(g,v=>shade(c,lerp(.7,1.1,(v.y/(.17*s)+1)/2)));A(g,'hair',c,0,.04*s,-.02*s);return;}
 const front=t==='long'||t==='ponytail'||t==='braid'||t==='bun'?.2:.3;
 addCap(capG(1.07,front,-.38,.0035));
 // franja / mechas na testa
 if(t==='short'||t==='spiky'||t==='wild'){for(let i=-1;i<=1;i++){const g=G.cone(.022*s,.06*s,5);A(g,'hair',shade(c,1.05),i*.028*s,ry*.66,rz*.66,-2.5,0,i*.25,1,1,.45);}}
 // v8b: mechas estilo anime — franja pontuda e mechas laterais/traseiras (traseiras balançam no osso "cabelo")
 if(t!=='mohawk'&&t!=='topknot'){const hw=R.wp('head');const lockLen=t==='long'||t==='locs'?.2:t==='ponytail'||t==='braid'||t==='bun'?.1:.075;
  const lock=(ax,len,wid,bone,col2)=>{const g=G.cone(wid*s,len*s,5);F6.deform(g,v=>{const u=(v.y+len*s/2)/(len*s);v.z*=.45;v.x+=Math.sin(u*2.4)*.004*s;});F6.paint(g,v=>shade(col2||c,lerp(1.25,.68,(v.y+len*s/2)/(len*s))));return g;};
  for(let i=-3;i<=3;i++){const a=i*.2;const g=lock(0,.07+.02*(i%2===0),.024);const m=new T.Matrix4().compose(new T.Vector3(hw.x+hc.x+Math.sin(a)*rx*.95,hw.y+hc.y+ry*.5-Math.abs(i)*.006*s,hw.z+hc.z+Math.cos(a)*rz*.9),new T.Quaternion().setFromEuler(new T.Euler(Math.PI-.25,a,i*.12)),new T.Vector3(1,1,1));R.addM('head',g,'hair',c,m);}
  for(let i=0;i<12;i++){const a=Math.PI*.42+i*(Math.PI*1.16/11);const back=Math.cos(a)<-.2;const len=lockLen*(back?1.2:.85)+.02*(i%3);const g=lock(0,len,.03);
   const m=new T.Matrix4().compose(new T.Vector3(hw.x+hc.x+Math.sin(a)*rx*1.0,hw.y+hc.y+ry*.05-len*s*.35,hw.z+hc.z+Math.cos(a)*rz*1.0),new T.Quaternion().setFromEuler(new T.Euler(Math.PI+Math.cos(a)*.25,a,-Math.sin(a)*.25)),new T.Vector3(1,1,1));R.addM(back&&len>.1?'cabelo':'head',g,'hair',c,m);}}
 if(t==='spiky'||t==='wild'){const n=t==='spiky'?16:12;for(let i=0;i<n;i++){const a=(i/n)*Math.PI*1.6-.8;const el=.35+.45*((i*37)%7)/7;
   const g=G.cone(.035*s,(t==='spiky'?.15:.1)*s,5);F6.paint(g,v=>shade(c,lerp(.7,1.3,(v.y/(.15*s))+.5)));
   const dx=Math.sin(a)*Math.cos(el),dy=Math.sin(el),dz=-Math.cos(a)*Math.cos(el)*.9;
   A(g,'hair',c,dx*rx*.95,dy*ry*.95+.01*s,dz*rz*.95-.01*s,-dz*1.3+(-.4),0,-dx*1.3,1,1,1);}}
 if(t==='long'||t==='braid'||t==='ponytail'||t==='locs'){
  if(t==='long'||t==='locs'){// painel de cabelo pelas costas, com pele mesclada cabeça→peito
   const head=R.wp('head'),chest=R.wp('chest');const rings=[];const n=8;
   for(let i=0;i<=n;i++){const u=i/n;const y=head.y+hc.y+ry*.2-u*(L.sex==='f'?.62:.42)*s;const z=head.z+hc.z-rz*.3-u*.06*s;
    const wdt=lerp(rx*1.05,rx*1.25,u);rings.push({c:V(0,y,z),rx:wdt,rzF:rz*.6,rzB:lerp(rz*.85,rz*.55,u),
     w:[['head',(1-sstep(.15,.5,u))*(1-.5*u)],['cabelo',.55*sstep(.2,.9,u)],['neck',sstep(.15,.5,u)*(1-sstep(.5,.85,u))*.6],['chest',sstep(.5,.85,u)*.5]],cf:(a)=>lin(shade(c,lerp(1.15,.7,u)*(1+.06*Math.sin(a*9)))),
     bump:a=>.004*s*Math.sin(a*11+u*4)});}
   R.addS(F6.loft(R,rings,{N:16,a0:Math.PI*1.08,a1:Math.PI*1.92,thick:.012*s}),'hair');
   if(t==='locs')for(let i=0;i<9;i++){const a=-1.2+i*.3;A(G.cap(.012*s,.2*s,5),'hair',shade(c,.9),Math.sin(a)*rx,-.08*s,-Math.cos(a)*rz,-.1,0,a*.1);}}
  if(t==='ponytail'){const head=R.wp('head');const pts=[];for(let i=0;i<=8;i++){const u=i/8;pts.push({p:V(0,head.y+hc.y+ry*.45-u*.38*s,head.z+hc.z-rz*1.0-.05*s*Math.sin(u*2.6)),r:(.032-.02*u)*s,w:[['head',1-sstep(.2,.8,u)],['cabelo',sstep(.2,.8,u)]],c:shade(c,lerp(1.1,.75,u))});}
   R.addS(F6.tube(R,pts,.03*s,{N:8,cap:.002}),'hair');A(G.tor(.03*s,.008*s,5,12),'gold','#d8b24a',0,ry*.45,-rz*1.02,.4,0,0);}
  if(t==='braid'){for(let i=0;i<7;i++)A(G.sph(.028*s*(1-i*.08),8,6),'hair',shade(c,1-i*.05),0,ry*.1-i*.055*s,-rz*1.0-.01*s*i,0,0,0,1,1.2,1);}}
 if(t==='bun'||t==='topknot'){A(G.sph(.045*s,10,8),'hair',shade(c,1.05),0,ry*(t==='bun'?.75:.95),-rz*(t==='bun'?.55:.2));A(G.tor(.03*s,.007*s,5,12),'gold','#d8b24a',0,ry*(t==='bun'?.72:.9),-rz*(t==='bun'?.5:.15),Math.PI/2.5,0,0);}
 if(t==='mohawk')for(let i=0;i<7;i++)A(G.cone(.03*s,.12*s,4),'hair',shade(c,1.1),0,ry*(.95-i*.05)+.01*s,rz*(.5-i*.22),-.4-i*.18,0,0,.4,1,1);
 if(t==='short'||t==='wild'){for(let i=0;i<8;i++){const a=Math.PI*.6+i*.24;A(G.cone(.03*s,.06*s,4),'hair',shade(c,.9),Math.sin(a)*rx,-.02*s,Math.cos(a)*rz,Math.PI+.3*Math.cos(a),0,.3*Math.sin(a),1,1,.6);}}
};
F6.beard=function(R,L,A,sk){const b=L.beard;if(!b)return;const s=R.s,c=L.hairC||'#2a2018';const rx=sk.rx,ry=sk.ry,rz=sk.rz;
 if(b==='mustache'||b==='goatee'||b==='trim'||b==='full'||b==='curly'){if(b!=='goatee'){for(const sd of [1,-1])A(G.cap(.008*s,.04*s,5),'hair',c,sd*.02*s,-.05*s,rz*.95,0,0,Math.PI/2+sd*.5);}}
 if(b==='goatee')A(G.cone(.02*s,.06*s,6),'hair',c,0,-.1*s,rz*.82,Math.PI,0,0);
 if(b==='full'||b==='trim'||b==='curly'){const g=F6.skull(R.P,{}).g;F6.deform(g,v=>{v.multiplyScalar(1.06);if(v.y<-.3*ry&&v.z>0)v.z+=(b==='full'?.03:.01)*s*gauss(v.x,0,.06*s);if(v.y<-.7*ry)v.y-=(b==='full'?.05:.015)*s;});
  F6.clip(g,v=>v.y<-.18*ry&&v.z>-.2*rz&&!(v.y>-.55*ry&&Math.abs(v.x)<.025*s&&v.z>.5*rz));F6.paint(g,v=>shade(c,lerp(.75,1.05,(v.y/ry+1))));R.add('head',g,'hair',c,R.headC.x,R.headC.y,R.headC.z);}};
})();
