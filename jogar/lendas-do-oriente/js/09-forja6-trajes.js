/* =====================================================================
   FORJA 6 — TRAJES: armaduras moldadas (cascas que seguem o corpo),
   túnicas, couro, pele, capas com pele mesclada, elmos, chapéus, joias.
   Nada de "placas" soltas: toda peça nasce do mesmo perfil do corpo,
   com folga, espessura, filete dourado e degradê de cor.
   ===================================================================== */
(function(){
'use strict';
const T=THREE,F6=window.F6;const {clamp,lerp,sstep,gauss,lin,col,shade,mixC,TAU}=F6;const G=F6.G;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const HALF=Math.PI/2;

/* ---- cascas a partir do corpo ---- */
// tronco: y0..y1 (unidades s), o:{off, step, a0,a1, thick, cf(a,y)->sRGB, flat, offY(y)->extra}
F6.shellTorso=function(R,B,y0,y1,o){const rings=[];const st=o.step||.03;const ys=[];for(let y=y0;y<y1;y+=st)ys.push(y);ys.push(y1);
 for(const y of ys){const r=B.torso(y,(o.off||.014)+(o.offY?o.offY(y):0),{flat:o.flat,breast:o.breast,sculpt:o.sculpt});if(o.cf)r.cf=a=>lin(o.cf(a,y));rings.push(r);}
 return F6.loft(R,rings,{N:o.N||22,a0:o.a0,a1:o.a1,thick:o.thick?o.thick*B.s:0,color:o.color});};
F6.shellArm=function(R,B,sd,u0,u1,o){const rings=[];const st=o.step||.03;const us=[];for(let u=u0;u<u1;u+=st)us.push(u);us.push(u1);
 for(const u of us){const r=B.arm(sd,u,(o.off||.012)+(o.offU?o.offU(u):0));if(o.cf)r.cf=a=>lin(o.cf(a,u));rings.push(r);}
 const a0=o.a0!=null?(sd>0?o.a0:Math.PI-o.a1):null,a1=o.a1!=null?(sd>0?o.a1:Math.PI-o.a0):null;
 return F6.loft(R,rings,{N:o.N||14,a0,a1,thick:o.thick?o.thick*B.s:0,color:o.color});};
F6.shellLeg=function(R,B,sd,u0,u1,o){const rings=[];const st=o.step||.03;const us=[];for(let u=u0;u<u1;u+=st)us.push(u);us.push(u1);
 for(const u of us){const r=B.leg(sd,u,(o.off||.012)+(o.offU?o.offU(u):0));if(o.cf)r.cf=a=>lin(o.cf(a,u));rings.push(r);}
 const a0=o.a0!=null?(sd>0?o.a0:Math.PI-o.a1):null,a1=o.a1!=null?(sd>0?o.a1:Math.PI-o.a0):null;
 return F6.loft(R,rings,{N:o.N||14,a0,a1,thick:o.thick?o.thick*B.s:0,color:o.color});};
// saia/túnica/robe abaixo da cintura: pele mesclada quadril→coxas por lado (o pano acompanha a passada)
F6.skirtRings=function(R,B,yTop,yBot,o){const s=B.s;const top=B.torso(yTop,o.off||.02);const rings=[];const n=o.n||9;
 for(let i=0;i<=n;i++){const t=i/n;const y=lerp(yTop,yBot,t);const yy=B.Y(y)*s;const fl=(o.flare||.1)*t*s+(o.off||.02)*s;
  const r0=y>=.9?B.torso(Math.max(y,.9),o.off||.02):null;
  const rx=(r0?r0.rx:top.rx*.98)+fl*(y<.9?1:.3),rzF=(r0?r0.rzF:top.rzF)+fl*.85,rzB=(r0?r0.rzB:top.rzB)+fl*.9;
  const k=sstep(.95,.55,y)*(o.follow!=null?o.follow:.7);
  // 11/12/2026: dobras de pano (folds: nº de pregas) que se abrem para baixo, e bainha rasgada (tear: profundidade em s)
  const fold=o.folds?(a=>(.0045+.011*t)*Math.sin(a*o.folds+Math.sin(a*2.3)*.8)):null,ob=o.bump;
  const bump=(ob||fold)?(a=>((ob?ob(a,t):0)+(fold?fold(a):0))*s):null;
  const tk=o.tear?sstep(.45,1,t):0,seed=o.tearSeed||1,tn=o.tearN||11;
  const dy=tk?(a=>-o.tear*s*tk*F6.tearJag(a,tn,seed)):null;
  const fray=o.tear?sstep(.78,1,t):0;
  rings.push({c:V(0,yy,top.c.z+(o.dz||0)*t*s),rx,rzF,rzB,bump,dy,
   wv:a=>{const wl=clamp(.5+Math.cos(a)*.9,0,1);const ks=.65*t;return [['hips',(1-k)*(1-ks)],['saia',(1-k)*ks+k*.3],['thigh.L',k*.7*wl],['thigh.R',k*.7*(1-wl)]];},
   cf:o.cf?(a=>{const c=lin(o.cf(a,t));let m=1;if(fold)m*=1+5*fold(a);if(fray)m*=1-.38*fray*(.5+.5*F6.tearJag(a,tn,seed));
    // pesponto (costura tracejada) logo acima da bainha
    if(o.stitch&&Math.abs(t-o.stitch)<.018&&Math.sin(a*46)>.2)m*=1.55;return m===1?c:c.clone().multiplyScalar(m);}):null});}
 return rings;};
F6.skirt=function(R,B,yTop,yBot,o){const N=o.tear?Math.max(o.N||24,Math.round((o.tearN||11)*4.5*((o.a1!=null?o.a1-o.a0:TAU)/TAU))+8):(o.N||24);
 return F6.loft(R,F6.skirtRings(R,B,yTop,yBot,o),{N,a0:o.a0,a1:o.a1,thick:o.thick?o.thick*B.s:0,color:o.color});};
// filete ao longo de um anel (borda dourada de uma casca)
F6.trimRing=function(R,ring,r,c,a0=0,a1=TAU,n=28,extra=0){const fr=F6.frames([{c:ring.c.clone().add(V(0,.01,0))},{c:ring.c},{c:ring.c.clone().add(V(0,-.01,0))}])[1];
 const pts=[];const p=V(0,0,0);const full=a1-a0>=TAU-1e-3;const N=full?n:n;for(let j=0;j<=N;j++){const a=a0+(a1-a0)*j/N;F6.ringPt(ring,fr,a,extra,p);pts.push({p:p.clone(),w:ring.wv?ring.wv(a):ring.w,c});}
 return F6.tube(R,pts,r,{N:6});};

/* ---- paletas por raridade (metal, escuro, filete, gema) ---- */
F6.RAR=[{metal:'#8f949c',trim:'#b9a27a',gem:'#9fd8ff',orn:0},{metal:'#9fb3a8',trim:'#4fd690',gem:'#5dffa0',orn:1},{metal:'#9fb4d8',trim:'#6ab8ff',gem:'#6ad0ff',orn:2},{metal:'#d8b45a',trim:'#ffe08a',gem:'#ff6a3a',orn:3}];

/* =========================== PEÇAS =========================== */
const PC={};F6.PC=PC;
// peitoral moldado com lâminas abdominais sobrepostas, quilha central, gema e filetes
PC.cuirass=function(R,B,pal){const s=B.s,m=pal.metal,tr=pal.trim;const dark=shade(m,.55);
 const lame=y=>y<1.24?.006*((1.24-y)%.06)/.06:0;// degraus das lâminas
 R.addS(F6.shellTorso(R,B,.99,1.585,{off:.017,offY:lame,step:.014,N:40,sculpt:2.3,thick:.008,cf:(a,y)=>{const fil=Math.abs(y-(1.355+.055*Math.cos((a-HALF)*2.4)))<.007&&Math.abs(a-HALF)<1.1;if(fil&&pal.orn>=1)return col(tr);const front=Math.max(0,Math.sin(a));let c=shade(m,lerp(.62,1.18,(y-.99)/.6)*(.88+.18*front));
   if(y<1.24&&((1.24-y)%.06)<.008)c=dark;if(Math.abs(a-HALF)<.05&&y>1.24)c=shade(m,1.35);if(pal.orn>=2&&Math.abs(Math.abs(a-HALF)-.62)<.035&&y>1.26)c=col(tr);return c;}}),'metal');
 // gola e borda inferior
 R.addS(F6.trimRing(R,B.torso(1.585,.026),.009*s,tr),'gold');R.addS(F6.trimRing(R,B.torso(.995,.03),.008*s,tr),'gold');
 // gema do peito em engaste
 const ch=B.torso(1.42,.03);const pf=V(0,ch.c.y,ch.c.z+ch.rzF+.01*s);R.add('chest',G.oct(.032*s),'gem',pal.gem,0,pf.y-R.wp('chest').y,pf.z,0,0,0,1,1.2,.6);
 R.add('chest',G.tor(.04*s,.008*s,6,18),'gold',tr,0,pf.y-R.wp('chest').y,pf.z-.004*s,0,0,0,1,1.15,1);
 if(pal.orn>=1)for(const sd of [1,-1])R.add('chest',G.cone(.012*s,.05*s,5),'gold',tr,sd*.05*s,pf.y-R.wp('chest').y-.045*s,pf.z-.01*s,-.2,0,sd*.9,1,1,.5);
 // 11/12/2026: fileiras de rebites nas lâminas do abdômen e nas laterais do peito
 {const p=V(0,0,0),fr={N:V(1,0,0),F:V(0,0,1)};for(const y of [1.232,1.172,1.112,1.052]){const bn=y>1.1?'spine':'hips',bp=R.wp(bn);const r=B.torso(y,.026);
   for(let a=.62;a<=Math.PI-.6;a+=.27){F6.ringPt(r,fr,a,0,p);R.add(bn,G.sph(.0075*s,6,5),'gold',tr,p.x-bp.x,p.y-bp.y,p.z-bp.z);}}
  const cb=R.wp('chest');for(const sd of [1,-1])for(let y=1.3;y<=1.54;y+=.06){const r=B.torso(y,.026);F6.ringPt(r,fr,HALF+sd*1.08,0,p);R.add('chest',G.sph(.0075*s,6,5),'gold',tr,p.x-cb.x,p.y-cb.y,p.z-cb.z);}}};
// gorjal (protege o pescoço)
PC.gorget=function(R,B,pal){const s=B.s;const rings=[];for(let i=0;i<=4;i++){const t=i/4;const r=B.neckR(t*.45,.016+(1-t)*.03);r.c2=lin(shade(pal.metal,lerp(.8,1.15,t)));rings.push(r);}
 R.addS(F6.loft(R,rings,{N:16}),'metal');R.addS(F6.trimRing(R,B.neckR(.45,.018),.006*s,pal.trim),'gold');};
// ombreira em domo com lâminas e crista
PC.pauldron=function(R,B,pal,sd,o={}){const s=B.s,S=sd>0?'L':'R',sz=o.size||1;const sp=R.wp('uarm.'+S);const rr=.105*s*sz*B.P.w;
 // v9.9b: OMBREIRA ACHATADA E PONTUDA (placa larga em lâmina que sai do ombro e termina em ponta virada para cima) — em vez do domo redondo
 const sh=new T.Shape();sh.moveTo(-.42,-.55);sh.quadraticCurveTo(.35,-.72,1.18,-.12);sh.quadraticCurveTo(1.32,0,1.18,.12);sh.quadraticCurveTo(.35,.72,-.42,.55);sh.quadraticCurveTo(-.62,0,-.42,-.55);
 const cap=new T.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:2,curveSegments:12,steps:1});cap.translate(0,0,-.05);cap.rotateX(-HALF);
 {const P=cap.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i);P.setY(i,P.getY(i)-.22*x*x+.55*Math.pow(Math.max(0,x-.55),2));}cap.computeVertexNormals();}
 cap.scale(rr*1.12,rr*1.12,rr*1.05);if(sd<0)cap.rotateY(Math.PI);F6.paint(cap,v=>shade(pal.metal,lerp(.85,1.35,Math.min(1,Math.max(0,v.y/(rr*.4)+.5)))));
 const m=new T.Matrix4().compose(V(sp.x+sd*.006*s*sz,sp.y+.045*s,sp.z),new T.Quaternion().setFromEuler(new T.Euler(0,0,sd*.18)),V(1,1,1));R.addM('uarm.'+S,cap,'metal',pal.metal,m);
 // segunda lâmina menor por baixo (camada) e friso dourado na borda
 const cap2=cap.clone();cap2.scale(.82,.82,.86);R.addM('uarm.'+S,cap2,'dark',shade(pal.metal,.6),m.clone().multiply(new T.Matrix4().makeTranslation(sd*.004*s,-.022*s,0)));
 {const pts=[];for(let i=0;i<=16;i++){const t=i/16,a=lerp(-1.3,1.3,t),x=Math.cos(a)*.95-.05,y=Math.sin(a)*.62;pts.push(V(sp.x+sd*(.006*s*sz+x*rr*1.12),sp.y+.045*s+(-.22*x*x)*rr*1.12+.012*s,sp.z+y*rr*1.05));}
  R.addS(F6.tube(R,pts.map(p=>({p,r:.006*s,w:[['uarm.'+S,1]],c:pal.trim})),.006*s,{N:4}),'gold');
  // 11/12/2026: rebites ao longo da borda da ombreira
  for(let i=1;i<pts.length-1;i+=2)R.add('uarm.'+S,G.sph(.0085*s*Math.max(.9,sz*.85),6,5),'dark',shade(pal.metal,.45),pts[i].x-sp.x,pts[i].y-sp.y+.005*s,pts[i].z-sp.z);}
 // 11/12/2026: tira de couro com fivela prendendo a ombreira ao braço
 {const ra=B.arm(sd,.16,.024);R.addS(F6.trimRing(R,ra,.012*s,pal.leather||'#3a2414'),'leather');const fp=V(0,0,0);F6.ringPt(ra,{N:V(1,0,0),F:V(0,0,1)},sd>0?.25:Math.PI-.25,.012*s,fp);
  R.add('uarm.'+S,G.box(.03*s,.034*s,.01*s),'gold',pal.trim,fp.x-sp.x,fp.y-sp.y,fp.z-sp.z,0,sd*.25,0);}
 // lâminas que descem pelo braço (seguem o braço)
 const LS=.05*(.8+.25*sz),LL=.065*(.8+.25*sz),OF=.03+.022*(sz-1);for(let k=0;k<(o.lames||2)+1;k++){const u0=.03+k*LS,u1=u0+LL;const of=OF-k*.004*(1+.3*(sz-1));R.addS(F6.shellArm(R,B,sd,u0,u1,{off:of,offU:u=>.012*sz*(u-u0)/LL,step:.012,N:22,a0:-1.62,a1:1.62,thick:.007,cf:(a,u)=>shade(pal.metal,lerp(1.22,.66,(u-u0)/LL)*(.88+.18*Math.max(0,Math.cos(a))))}),'metal');
  R.addS(F6.trimRing(R,B.arm(sd,u1,of+.01),.005*s,pal.trim,sd>0?-1.55:Math.PI-1.55,sd>0?1.55:Math.PI+1.55,16),'gold');}
 // v9.9: aba superior virada para cima (estilo WYD) nos tiers altos — placa que sobe acima do ombro
 if(o.wing){const wr=rr*1.08,wm=m.clone().multiply(new T.Matrix4().makeTranslation(sd*wr*.15,wr*.55,0)).multiply(new T.Matrix4().makeRotationZ(-sd*.55)).multiply(new T.Matrix4().makeScale(.85,.28,1.15));
  const wg=G.sph(wr,16,6,0,TAU,0,.55);F6.paint(wg,v=>shade(pal.metal,lerp(.75,1.3,v.y/wr)));R.addM('uarm.'+S,wg,'metal',pal.metal,wm);
  const wrim=G.tor(wr*Math.sin(.75),.012*s,6,26);R.addM('uarm.'+S,G.tor(wr*Math.sin(.55),.01*s,6,26),'gold',pal.trim,wm.clone().multiply(new T.Matrix4().makeTranslation(0,wr*Math.cos(.55),0)).multiply(new T.Matrix4().makeRotationX(HALF)));}
 for(let i=0;i<7;i++){const a=-1.2+i*.4;const S2=sd>0?'L':'R';const up=R.wp('uarm.'+S2);R.add('uarm.'+S2,G.sph(.007*s,6,4),'gold',pal.trim,sd*(Math.cos(a)*rr*.9+.012*s),.012*s-rr*.18,Math.sin(a)*rr*.95);}
 if(o.crest||pal.orn>=2){const pts=[];for(let i=0;i<=10;i++){const t=i/10;const a=lerp(-1.1,1.1,t);pts.push({p:V(sp.x+sd*(.02*s+Math.sin(0)*0)+sd*Math.cos(a)*rr*.15,sp.y+.012*s+rr*.72*Math.cos(a*.9)*.95,sp.z+Math.sin(a)*rr*1.05),r:.009*s,w:[['uarm.'+S,1]],c:pal.trim});}
  R.addS(F6.tube(R,pts,.009*s,{N:5}),'gold');}
 if(o.spikes)for(let i=0;i<3;i++)R.add('uarm.'+S,G.cone(.022*s,.11*s,5),'dark',shade(pal.metal,.7),sd*(.03+i*.01)*s,(.07-i*.005)*s,(-.04+i*.04)*s,0,0,-sd*(.5+i*.1));
 if(pal.orn>=2)R.add('uarm.'+S,G.oct(.022*s),'gem',pal.gem,sd*.03*s,.05*s,.06*s*sz,0,0,0,1,1,.6);};
// braçal (antebraço) com punho alargado
PC.vambrace=function(R,B,pal,sd,kind){const s=B.s;const c=kind==='leather'?pal.leather:pal.metal;
 R.addS(F6.shellArm(R,B,sd,.33,.555,{off:.012,offU:u=>.02*sstep(.45,.555,u),step:.025,thick:.005,cf:(a,u)=>shade(c,lerp(.75,1.12,1-(u-.33)/.23)*(1+.08*Math.cos(a)))}),kind==='leather'?'leather':'metal');
 R.addS(F6.trimRing(R,B.arm(sd,.555,.034),.006*s,pal.trim),'gold');
 if(kind!=='leather')R.addS(F6.shellArm(R,B,sd,.12,.25,{off:.01,step:.03,thick:.004,cf:(a,u)=>shade(c,lerp(1.05,.8,(u-.12)/.13))}),'metal');
 // cotoveleira
 const S=sd>0?'L':'R';const ep=R.wp('farm.'+S);const cap=G.sph(.05*s,12,8,0,TAU,0,1.3);F6.paint(cap,v=>shade(c,lerp(.7,1.2,v.y/(.05*s))));
 R.addM('farm.'+S,cap,kind==='leather'?'leather':'metal',c,new T.Matrix4().compose(V(ep.x,ep.y+.005*s,ep.z-.018*s),new T.Quaternion().setFromEuler(new T.Euler(-HALF-.2,0,0)),V(1,1,.7)));};
// coxote + joelheira + grevas + sapato blindado
PC.legArmor=function(R,B,pal,sd,o={}){const s=B.s,m=pal.metal;
 R.addS(F6.shellLeg(R,B,sd,.04,.37,{off:.012,step:.03,a0:-.5,a1:Math.PI+.5,thick:.005,cf:(a,u)=>shade(m,lerp(1.1,.8,u/.37)*(.85+.2*Math.max(0,Math.sin(a))))}),'metal');
 R.addS(F6.shellLeg(R,B,sd,.39,.53,{off:.022,offU:u=>.01*gauss(u,.46,.04),step:.02,a0:.35,a1:Math.PI-.35,thick:.005,cf:(a,u)=>shade(m,1.15-.3*Math.abs(u-.46)/.07)}),'metal');
 const S=sd>0?'L':'R';const kp=R.wp('shin.'+S);R.add('shin.'+S,G.oct(.022*s),'gem',pal.gem,0,-.005*s,.085*s*B.P.leg,0,0,0,1,1.2,.5);
 R.addS(F6.shellLeg(R,B,sd,.53,.86,{off:.015,offU:u=>.012*sstep(.6,.53,u),step:.03,thick:.005,cf:(a,u)=>shade(m,lerp(1.12,.7,(u-.53)/.33)*(.85+.2*Math.max(0,Math.sin(a))))}),'metal');
 R.addS(F6.trimRing(R,B.leg(sd,.535,.03),.006*s,pal.trim,.2,Math.PI-.2,16),'gold');};
// escarcelas (lâminas da cintura) + saiote de malha/pano atrás
PC.tassets=function(R,B,pal,o={}){const s=B.s;
 // escarcelas que acompanham as coxas (duas fileiras sobrepostas, pele mesclada quadril→coxa)
 for(const sd of [1,-1])for(let row=0;row<2;row++){const u0=-.07+row*.1,u1=u0+.13;
  R.addS(F6.shellLeg(R,B,sd,u0,u1,{off:.04-row*.006,offU:u=>.02*(u-u0)/.13,step:.03,a0:.15,a1:Math.PI-.15,thick:.006,cf:(a,u)=>shade(pal.metal,lerp(1.18,.72,(u-u0)/.13)*(.9+.15*Math.sin(a)))}),'metal');
  R.addS(F6.trimRing(R,B.leg(sd,u1,.045-row*.006+.02),.005*s,pal.trim,sd>0?.2:Math.PI*0+.2,sd>0?Math.PI-.2:Math.PI-.2,14),'gold');}
 // saiote de pano atrás e cinto
 R.addS(F6.skirt(R,B,1.0,.62,{off:.026,flare:.12,n:6,a0:-2.9,a1:-.25,follow:.7,folds:11,tear:.05,tearN:30,tearSeed:5,cf:(a,t)=>shade(o.cloth||pal.cloth,lerp(1,.7,t))}),'cloth');
 R.addS(F6.trimRing(R,B.torso(1.0,.04),.014*s,pal.leather||'#3a2414'),'leather');
 R.add('hips',G.tor(.034*s,.009*s,6,16),'gold',pal.trim,0,(B.Y(1.0)-B.Y(.98))*s,B.torso(1.0).rzF+.045*s,0,0,0,1,1,1);
 R.add('hips',G.oct(.02*s),'gem',pal.gem,0,(B.Y(1.0)-B.Y(.98))*s,B.torso(1.0).rzF+.05*s,0,0,0,1,1,.6);};
// tabardo de pano à frente (cai entre as pernas)
PC.tabard=function(R,B,c,trim,len=.5){const s=B.s;R.addS(F6.skirt(R,B,1.0,len,{off:.04,flare:.06,n:8,a0:HALF-.42,a1:HALF+.42,follow:.35,folds:15,tear:.055,tearN:42,tearSeed:3,stitch:.14,cf:(a,t)=>{let k=lerp(1.05,.75,t);if(Math.abs(a-HALF)>.36||t>.92)return col(trim);return shade(c,k);}}),'cloth');
 R.addS(F6.skirt(R,B,1.0,len+.05,{off:.036,flare:.06,n:8,a0:-HALF-.42,a1:-HALF+.42,follow:.35,folds:13,tear:.06,tearN:40,tearSeed:7,cf:(a,t)=>shade(c,lerp(.95,.65,t))}),'cloth');};
// cinto com fivela
PC.belt=function(R,B,c,buckle,y=1.0){const s=B.s;R.addS(F6.trimRing(R,B.torso(y,.022),.016*s,c,0,TAU,32),'leather');
 const r=B.torso(y,.03);R.add('hips',G.box(.06*s,.045*s,.014*s),'gold',buckle||'#d8b24a',0,(B.Y(y)-B.Y(.98))*s,r.rzF+.006*s);};
// alça diagonal (bandoleira)
PC.strap=function(R,B,c,sdTop=1){const s=B.s;const pts=[];for(let i=0;i<=16;i++){const t=i/16;const y=lerp(1.6,1.02,t);const a=lerp(sdTop>0?.3:Math.PI-.3,sdTop>0?Math.PI+.3:-.3,t)+0;
  const fr={N:V(1,0,0),F:V(0,0,1)};// anel horizontal
  for(const side of [1]){const r=B.torso(y,.026);const p=V(0,0,0);// frente
   const aa=HALF+(sdTop>0?1:-1)*lerp(.95,-.95,t);F6.ringPt(r,fr,aa,0,p);pts.push({p,w:r.w,c});}}
 R.addS(F6.tube(R,pts,.013*s,{N:5}),'leather');
 const pb=[];for(let i=0;i<=16;i++){const t=i/16;const y=lerp(1.6,1.02,t);const r=B.torso(y,.026);const p=V(0,0,0);const aa=-HALF+(sdTop>0?-1:1)*lerp(.95,-.95,t);F6.ringPt(r,{N:V(1,0,0),F:V(0,0,1)},aa,0,p);pb.push({p,w:r.w,c});}
 R.addS(F6.tube(R,pb,.013*s,{N:5}),'leather');};
// manto de pele sobre os ombros (borda irregular)
PC.furMantle=function(R,B,c){const s=B.s;R.addS(F6.shellTorso(R,B,1.43,1.64,{off:.045,offY:y=>.05*sstep(1.6,1.43,y),step:.035,N:26,cf:(a,y)=>shade(c,lerp(.7,1.15,(y-1.43)/.21)*(1+.12*Math.sin(a*17)))}),'fur');
 for(let i=0;i<16;i++){const a=i/16*TAU;const r=B.torso(1.43,.1);const p=V(0,0,0);F6.ringPt(r,{N:V(1,0,0),F:V(0,0,1)},a,0,p);const ch=R.wp('chest');R.add('chest',G.cone(.03*s,.09*s,4),'fur',shade(c,.8),p.x,p.y-ch.y-.03*s,p.z-ch.z,Math.PI,0,0);}};
// robe de mago: duas camadas, abertura frontal, barra bordada
PC.robe=function(R,B,c1,c2,trim,o={}){const s=B.s;const len=o.len||.1;
 R.addS(F6.skirt(R,B,1.03,len,{off:.022,flare:.32,n:12,follow:.75,dz:-.01,folds:12,cf:(a,t)=>shade(c2,lerp(1.05,.62,t))}),'cloth');
 R.addS(F6.skirt(R,B,1.03,len+.02,{off:.03,flare:.36,n:12,follow:.75,dz:-.01,a0:HALF+.28,a1:HALF+TAU-.28,thick:.004,folds:16,stitch:.86,bump:(a,t)=>.004*Math.sin(a*9+t*3)*t,
  cf:(a,t)=>{if(t>.9)return col(trim);if(Math.abs(Math.sin(a-HALF))<.3&&Math.abs(Math.cos(a-HALF))>.9&&false)return col(trim);let k=lerp(1.08,.6,Math.pow(t,1.1));if(Math.abs(a-HALF-.32)<.06||Math.abs(a-HALF-TAU+.32)<.06)return col(trim);return shade(c1,k);}}),'cloth');
 if(o.sash)PC.belt(R,B,o.sash,trim,1.03);};
// mangas largas de mago
PC.bellSleeve=function(R,B,sd,c,trim){const s=B.s;R.addS(F6.shellArm(R,B,sd,.1,.5,{off:.012,offU:u=>.06*sstep(.25,.5,u),step:.04,thick:.003,cf:(a,u)=>u>.47?col(trim):shade(c,lerp(1.05,.75,u/.5))}),'cloth');};
// colete/gibão de couro com costuras
PC.jerkin=function(R,B,c,stitch){const s=B.s;R.addS(F6.shellTorso(R,B,.97,1.585,{off:.011,step:.02,N:36,thick:.005,cf:(a,y)=>{let k=lerp(.72,1.1,(y-.97)/.62);if(Math.abs(a-HALF)<.04)return col(stitch);if(Math.abs(Math.abs(a-HALF)-.45)<.02&&y<1.4)return shade(stitch,.9);
  // 11/12/2026: pala do peito, costuras laterais pespontadas e bordas gastas (mais claras)
  if(Math.abs(y-1.45)<.008)return shade(c,.55);if(Math.abs(y-1.462)<.005&&Math.sin(a*60)>.3)return shade(c,1.45);
  const side=Math.abs(Math.cos(a));if(Math.abs(side-.93)<.012)return shade(c,.58);if(Math.abs(side-.9)<.006&&Math.sin(y*260)>.3)return shade(c,1.4);
  const wear=sstep(1.0,.97,y)*.25+gauss(Math.abs(a-HALF),.0,.12)*.08;return shade(c,k*(1-.08*Math.max(0,-Math.sin(a)))*(1+wear));}}),'leather');
 {const p=V(0,0,0),fr={N:V(1,0,0),F:V(0,0,1)};for(let y=1.16;y<=1.5;y+=.048){const bn=y>1.3?'chest':y>1.1?'spine':'hips',bp=R.wp(bn);const r=B.torso(y,.019);F6.ringPt(r,fr,HALF,0,p);
   for(const sd of [1,-1])R.add(bn,G.box(.05*s,.006*s,.006*s),'leather',shade(stitch,.8),p.x-bp.x,p.y-bp.y-.012*s,p.z-bp.z,0,0,sd*.55);
   for(const sd of [1,-1])R.add(bn,G.tor(.006*s,.0022*s,4,8),'gold','#c9a24a',p.x-bp.x+sd*.022*s,p.y-bp.y,p.z-bp.z,0,0,0);}}
};
// saiote de tiras de couro
PC.stripSkirt=function(R,B,c,n=10,len=.66,kind='leather'){const s=B.s;for(let i=0;i<n;i++){const a0=i/n*TAU,a1=a0+TAU/n*.82;const li=len-.05*(Math.abs(Math.sin(i*12.9898)*43.7)%1);
 R.addS(F6.skirt(R,B,1.0,li,{off:.028,flare:.12,n:4,a0,a1,thick:.004,follow:.6,tear:.035,tearN:n*3,tearSeed:i+1,bump:(a,t)=>-.01*t*Math.abs(Math.sin((a-a0)/(a1-a0)*Math.PI)-1),cf:(a,t)=>shade(c,lerp(1.05,.7,t)*(i%2?1:.9))}),kind);}};
// botas de cano (casca sobre a canela)
PC.boots=function(R,B,sd,c,top=.62,cuff){const s=B.s;R.addS(F6.shellLeg(R,B,sd,top,.86,{off:.01,offU:u=>.008*sstep(top+.04,top,u),step:.03,cf:(a,u)=>shade(c,lerp(1.05,.75,(u-top)/(.86-top)))}),'leather');
 if(cuff)R.addS(F6.trimRing(R,B.leg(sd,top,.022),.012*s,cuff),'leather');};
// capuz
PC.hood=function(R,B,c,sk){const s=B.s;const g=F6.skull(R.P,{}).g;F6.deform(g,v=>{v.multiplyScalar(1.22);v.z-=.012*s;if(v.y>.08*s)v.z-=.02*s*(v.y/(.15*s));if(v.y<-.02*s&&v.z<0)v.y-=.03*s;});
 F6.clip(g,v=>!(v.z>.02*s&&v.y<.12*s&&Math.abs(v.x)<.09*s));F6.paint(g,v=>shade(c,lerp(.62,1.08,(v.y/(.16*s)+1)/2)));R.add('head',g,'cloth',c,R.headC.x,R.headC.y,R.headC.z);};

/* ---------- capacetes e chapéus (sobre o crânio) ---------- */
F6.helm=function(R,B,L,pal){const t=L.helm;if(!t)return;const s=B.s,hc=R.headC;const m=pal.metal,tr=pal.trim;const A=(g,k,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>R.add('head',g,k,c,hc.x+x,hc.y+y,hc.z+z,rx,ry,rz,sx,sy,sz);
 const sk=F6.skull(R.P,{});const ry=sk.ry,rz=sk.rz,rx=sk.rx;
 const shell=(scale,openFace)=>{const g=F6.skull(R.P,{}).g;F6.deform(g,v=>{v.multiplyScalar(scale);if(v.y<-.4*ry)v.x*=1.05;});
  F6.clip(g,v=>{if(v.y<-.98*ry*scale)return false;if(openFace&&v.z>.25*rz&&v.y<.32*ry&&v.y>-.85*ry&&Math.abs(v.x)<.62*rx)return false;if(!openFace&&v.z>.6*rz&&Math.abs(v.y-.1*ry)<.07*ry&&Math.abs(v.x)>.08*rx&&Math.abs(v.x)<.7*rx)return false;return true;});
  F6.paint(g,v=>shade(m,lerp(.55,1.25,(v.y/ry+1)/2)*(1+.1*Math.max(0,v.z/rz))));return g;};
 switch(t){
 case 'elmo':case 'elmo_crista':case 'elmo_pluma':case 'elmo_chifres':case 'elmo_pontudo':case 'elmo_aberto':{
  R.add('head',shell(1.16,true),'metal',m,hc.x,hc.y,hc.z);// v9.7: todos de rosto aberto (estilo WYD)
  A(G.tor(rx*1.13,.009*s,6,26),'gold',tr,0,.02*s,0,HALF,0,0,1,rz/rx*1.05,1);
  // v8b: crista central, rebites na borda e protetores de bochecha
  {const hw=R.wp('head');const pts=[];for(let i=0;i<=14;i++){const q=lerp(-.15,2.75,i/14);pts.push({p:V(0,hw.y+hc.y+Math.cos(q)*ry*1.19,hw.z+hc.z+Math.sin(q)*-rz*1.19*-1),r:.008*s,w:[['head',1]],c:tr});}R.addS(F6.tube(R,pts,.008*s,{N:5}),'gold');}
  for(let i=0;i<14;i++){const q=i/14*Math.PI*2;A(G.sph(.0075*s,6,4),'gold',tr,Math.sin(q)*rx*1.15,.02*s,Math.cos(q)*rz*1.13);}
  if(t!=='elmo_aberto')for(const sd of [1,-1]){const g=G.sph(.07*s,12,8,0,Math.PI,0,Math.PI);F6.paint(g,v=>shade(m,lerp(.7,1.15,(v.y/(.07*s)+1)/2)));A(g,'metal',m,sd*rx*.95,-.045*s,.02*s,0,sd>0?0:Math.PI,0,.35,1.15,1);}
  A(G.box(.016*s,.085*s,.012*s),'metal',shade(m,1.12),0,.005*s,rz*1.14);A(G.box(.03*s,.012*s,.01*s),'gold',tr,0,.05*s,rz*1.15);// nasal + testeira
  if(t==='elmo_crista'){const pts=[];for(let i=0;i<=12;i++){const a=lerp(-.3,2.6,i/12);pts.push({p:V(0,R.wp('head').y+hc.y+Math.cos(a)*ry*1.25+.02*s,hc.z+Math.sin(a)*rz*1.2*-1+0),r:.012*s,w:[['head',1]],c:tr});}R.addS(F6.tube(R,pts,.014*s,{N:5}),'gold');
   A(G.cone(.04*s,.16*s,4),'gold',tr,0,ry*1.15,rz*.7,-.6,0,0,1.6,1,.3);}
  if(t==='elmo_pluma'){for(let i=0;i<9;i++){const a=-.4+i*.2;A(G.cap(.022*s,.14*s,6),'cloth',L.plumeC||'#c23a2a',0,ry*1.2+Math.cos(a)*.03*s,-rz*(.1+i*.11),-1.1-i*.12,0,0,1,1,.6);}}
  if(t==='elmo_chifres')for(const sd of [1,-1]){const pts=[];const hcol=L.hornCol||'#efe2c4';for(let i=0;i<=16;i++){const u=i/16;pts.push({p:V(sd*(rx*1.05+u*.2*s-u*u*u*.06*s),R.wp('head').y+hc.y+ry*.3+u*.22*s-u*u*.02*s,hc.z+.01*s+u*u*.12*s),r:(.042-.038*u)*s*(1+.12*Math.sin(u*40)),w:[['head',1]],c:shade(hcol,lerp(.6,1.25,u)*(Math.sin(u*40)>0?1:.85))});}R.addS(F6.tube(R,pts,.03*s,{N:8,cap:.002}),'bone');R.addS(F6.trimRing(R,{c:V(sd*rx*1.06,R.wp('head').y+hc.y+ry*.31,hc.z+.01*s),rx:.044*s,rzF:.044*s,rzB:.044*s,w:[['head',1]]},.006*s,tr),'gold');}
  if(t==='elmo_pontudo')A(G.cone(.06*s,.2*s,10),'metal',shade(m,1.15),0,ry*1.18+.08*s,-.01*s);
  if(pal.orn>=2)A(G.oct(.022*s),'gem',pal.gem,0,ry*.42,rz*1.15,0,0,0,1,1.2,.5);break;}
 case 'elmo_falcao':{// v9.4: Elmo do Falcão — asas metálicas varridas, crista, bico nasal, bochechas, pluma e gema viva
  const lite='#e3e7ee',gold='#e6bd52';
  R.add('head',shell(1.17,true),'metal',m,hc.x,hc.y,hc.z);
  A(G.tor(rx*1.15,.012*s,6,30),'gold',gold,0,.03*s,0,HALF,0,0,1,rz/rx*1.05,1);
  // crista: da testa até a nuca, por cima
  {const hw=R.wp('head');const pts=[];for(let i=0;i<=16;i++){const q=lerp(-.55,2.2,i/16);pts.push({p:V(0,hw.y+hc.y+Math.cos(q)*ry*1.25+.01*s,hw.z+hc.z-Math.sin(q)*rz*1.22),r:(.018-.008*i/16)*s,w:[['head',1]],c:gold});}R.addS(F6.tube(R,pts,.018*s,{N:6}),'gold');}
  // bico nasal
  A(G.cone(.022*s,.1*s,4),'gold',gold,0,ry*.14,rz*1.19,Math.PI,0,0,1,1,.45);
  // protetores de bochecha discretos
  for(const sd of [1,-1]){A(G.box(.03*s,.07*s,.045*s),'metal',lite,sd*rx*1.06,-.03*s,rz*.32,0,sd*.25,0);A(G.sph(.008*s,6,4),'gold',gold,sd*rx*1.1,-.005*s,rz*.42);}
  // asas de falcão: 8 penas em leque por lado, prata e ouro alternados
  for(const sd of [1,-1]){for(let i=0;i<8;i++){const u=i/7,len=(.17+.2*Math.sin(u*Math.PI*.9))*s,ax=-.35-u*1.15;const col=i%2?gold:lite;const g=G.cone(.05*s,len,4);F6.deform(g,v=>{v.x*=.18;v.z*=1.1;});F6.paint(g,v=>shade(col,lerp(.8,1.25,(v.y/len)+.5)));
    A(g,i%2?'gold':'metal',col,sd*(rx*1.13+.004*s*i),ry*(.32+u*.1)+Math.cos(ax)*len*.5,-rz*.02+Math.sin(ax)*len*.5,ax,0,sd*(.28+u*.18),1,1,1);}
   A(G.oct(.02*s),'gem',pal.gem||'#5dffd0',sd*rx*1.18,ry*.36,-rz*.0,0,0,0,1,1.2,.6);}
  // pluma traseira
  for(let i=0;i<8;i++){A(G.cap(.022*s,.15*s,6),'cloth',L.plumeC||'#c23a2a',0,ry*1.16-i*.015*s,-rz*(.4+i*.12),-1.3-i*.12,0,0,1,1,.55);}
  // gema da testa (sempre acesa)
  A(G.oct(.03*s),'gem',pal.gem||'#5dffd0',0,ry*.5,rz*1.15,0,0,0,1,1.35,.55);
  break;}
 case 'coroa':{A(G.cyl(rx*1.06,rx*1.02,.05*s,20,true),'gold',tr,0,ry*.62,0,0,0,0,1,1,rz/rx);for(let i=0;i<8;i++){const a=i/8*TAU;A(G.cone(.016*s,.06*s,4),'gold',tr,Math.sin(a)*rx*1.04,ry*.62+.05*s,Math.cos(a)*rz*1.04);A(G.oct(.01*s),'gem',i%2?'#ff3a3a':'#3ad0ff',Math.sin(a)*rx*1.08,ry*.6,Math.cos(a)*rz*1.08);}break;}
 case 'diadema':{A(G.tor(rx*1.02,.006*s,5,24),'gold',tr,0,ry*.45,0,HALF-.15,0,0,1,rz/rx,1);A(G.oct(.016*s),'gem',pal.gem||'#5dffa0',0,ry*.52,rz*.98,0,0,0,1,1.3,.5);break;}
 case 'chapeu_mago':{A(G.cyl(.21*s,.21*s,.012*s,24),'cloth',L.hatC||'#2a2a6a',0,ry*.62,0);const g=G.cone(rx*1.05,.36*s,16,8);F6.deform(g,v=>{const u=(v.y+.18*s)/(.36*s);v.z-=u*u*.12*s;v.x+=u*u*u*.04*s;});A(g,'cloth',L.hatC||'#2a2a6a',0,ry*.62+.18*s,-.01*s);
  A(G.tor(rx*1.02,.012*s,6,20),'gold',tr,0,ry*.66,0,HALF,0,0);break;}
 case 'turbante':{for(let i=0;i<4;i++)A(G.tor(rx*(1.0-i*.08),.035*s,8,20),'cloth',shade(L.hatC||'#efe6d4',1-i*.06),0,ry*(.35+i*.18),-.01*s,HALF-.12,0,i*.4,1,rz/rx,1);A(G.oct(.016*s),'gem','#ff3a5a',0,ry*.62,rz*.98);break;}
 case 'conico':{A(G.cone(.26*s,.15*s,18),'wood',L.hatC||'#c9a46a',0,ry*.85,0);break;}
 case 'fez':{A(G.cyl(rx*.75,rx*.9,.13*s,16),'cloth','#a8282a',0,ry*.85,0);A(G.cap(.006*s,.08*s,4),'cloth','#1a1a1a',.05*s,ry*.8,-.03*s);break;}
 case 'cocar':{for(let i=0;i<13;i++){const a=-1.5+i*.25;A(G.cap(.02*s,.2*s,5),'cloth',i%2?'#efe6d4':'#c23a2a',Math.sin(a)*rx,ry*.6+Math.cos(a)*.08*s,-Math.cos(a)*rz*.4,-.5,0,-a*.5,1,1,.45);}A(G.tor(rx*1.02,.014*s,6,20),'leather','#8a3a1a',0,ry*.5,0,HALF-.1,0,0,1,rz/rx,1);break;}
 case 'mascara':{const g=F6.skull(R.P,{}).g;F6.deform(g,v=>v.multiplyScalar(1.07));F6.clip(g,v=>v.z>.35*rz&&v.y>-.75*ry&&v.y<.45*ry);F6.paint(g,v=>shade('#a82a20',lerp(.7,1.2,(v.y/ry+1)/2)));R.add('head',g,'leather','#a82a20',hc.x,hc.y,hc.z);
  for(const sd of [1,-1])A(G.cone(.02*s,.09*s,5),'bone','#efe4c8',sd*rx*.6,ry*.7,rz*.5,-.3,0,sd*-.3);break;}
 case 'capuz':PC.hood(R,B,L.hatC||pal.cloth||'#3a3a4a');break;
 case 'chapeu':{A(G.cyl(.24*s,.25*s,.012*s,24),'leather',L.hatC||'#5a3a22',0,ry*.55,0);A(G.cyl(rx*.9,rx*1.0,.14*s,16),'leather',L.hatC||'#5a3a22',0,ry*.62+.06*s,0);A(G.tor(rx*.99,.01*s,5,18),'cloth','#c23a2a',0,ry*.62,0,HALF,0,0);break;}
 }};

/* ---------- capa com pele mesclada (acompanha o corpo) ---------- */
F6.cape=function(R,B,L,pal){const t=L.cape;if(!t)return;const s=B.s;const c=L.capeC||'#2f4a7a';const ref=clamp(L.capeRefine||0,0,15),tier=clamp(L.capeTier||1,1,4),stage=ref>=10?2:ref>=5?1:0;
 // +0–4: capa corta y rota; +5–9: largo medio; +10–15: manto completo y amplio.
 const base=t==='manto'?.12:t==='real'?.16:t==='fur'?.5:.36;const len=stage===0?base*.7:stage===1?Math.max(base,.38):Math.max(base,.68);
 const wide=1+.08*(tier-1)+stage*.09,lining=t==='fur'?'#4a3420':shade(c,.55);const rings=[];const n=16;const chest=R.wp('chest');
 for(let i=0;i<=n;i++){const u=i/n;const y=lerp(1.6,len,u);const yy=B.Y(y)*s;const r0=B.torso(Math.min(1.6,Math.max(.9,y)),.06);
  const wdt=(lerp(r0.rx*1.02,r0.rx*1.25+.08*s,sstep(0,1,u))+(y<.9?.04*s:0))*wide;const z=lerp(r0.c.z-r0.rzB*.2,-.2*s,sstep(0,.45,u))+(-.06*s*u);
  const k=sstep(1.45,1.0,y);const kl=sstep(.95,.45,y)*.45;
  const capeTear=t==='manto'?0:(stage===0?.085:stage===1?.045:.016)*sstep(n-3.5,n,i);
  rings.push({c:V(0,yy,z),rx:wdt,rzF:r0.rzB*.9,rzB:r0.rzB*(1.1-.4*u)+.02*s,dy:capeTear?(a=>-capeTear*s*F6.tearJag(a,34,4)):null,bump:a=>(i===n?(stage===0?.035*s*Math.sin(a*11+Math.sin(a*3)*.7):stage===1?.014*s*Math.sin(a*9):.004*s*Math.sin(a*14)):0),
   wv:a=>{const wl=clamp(.5+Math.cos(a)*.9,0,1);const kc=sstep(.04,.55,u);const q=1-kc;return [['chest',(1-k)*q],['spine',k*(1-sstep(.7,.3,u))*(1-kl*2)*q],['hips',k*sstep(.7,.3,u)*(1-kl*2)*q],['thigh.L',kl*wl*q],['thigh.R',kl*(1-wl)*q],['capa',kc]];},
   cf:(a)=>{const edge=Math.min(Math.abs(a-Math.PI*1.07),Math.abs(a-Math.PI*1.93));if((t==='real'||tier>=3)&&(i>=n-1||edge<.05))return lin('#f0c850');if(t==='fur'&&i>=n-1)return lin('#e8dcc8');
    if(ref>=10&&i>=n-1)return lin('#fff0c8');return lin(shade(c,lerp(1.15,.62,u)*(1+.07*Math.sin(a*7))));}});}
 R.addS(F6.loft(R,rings,{N:t==='manto'?24:64,a0:Math.PI*1.07,a1:Math.PI*1.93,thick:.006*s}),t==='fur'?'fur':'silk');
 // forro colorido interno, borda dupla e costuras longitudinais para dar leitura de tecido trabalhado
 if(t!=='manto'){
  const inner=rings.map((r,i)=>Object.assign({},r,{rx:r.rx*.91,rzF:r.rzF*.91,rzB:r.rzB*.91,cf:a=>lin(i===rings.length-1?lining:shade(lining,1+.08*Math.sin(a*5)))}));
  R.addS(F6.loft(R,inner,{N:48,a0:Math.PI*1.12,a1:Math.PI*1.88,thick:.002*s}),'silk');
  for(const side of [-1,1]){const pts=[];for(let i=1;i<rings.length;i+=2){const r=rings[i];pts.push({p:V(side*r.rx*.94,r.c.y,r.c.z-r.rzB*.7),w:r.wv(0),c:t==='real'||tier>=3?'#f0c850':shade(c,1.35)});}
   R.addS(F6.tube(R,pts,.0035*s,{N:4}),'gold',t==='real'||tier>=3?'#f0c850':shade(c,1.35));}
  if(ref>=9){const glow=ref>=10?['#71e5ff','#c76cff','#ff6ca8','#ffd56d'][(ref-10)%4]:'#8be9ff';const edge=[];const r=rings[n];for(let i=0;i<=24;i++){const a=lerp(Math.PI*1.08,Math.PI*1.92,i/24);edge.push({p:V(Math.cos(a)*r.rx,r.c.y+r.bump(a),r.c.z-Math.sin(a)*r.rzB),w:r.wv(a),c:glow});}R.addS(F6.tube(R,edge,.006*s,{N:5}),'glow',glow);}
 }
 // fecho no peito
 const cr=B.torso(1.58,.04);for(const sd of [1,-1])R.add('chest',G.sph(.028*s,10,8),'gold','#e0b84a',sd*cr.rx*.72,cr.c.y-chest.y,cr.c.z+cr.rzF*.5);
 if(t==='real')R.add('chest',G.oct(.022*s),'gem','#d0203a',0,cr.c.y-chest.y-.02*s,cr.c.z+cr.rzF*.85);};

/* ---------- asas ---------- */
F6.wings=function(R,B,L){const t=L.wings;if(!t)return;const s=B.s;const ch=R.wp('chest');const z0=B.torso(1.45).c.z-B.torso(1.45).rzB-.02*s;
 const tier=clamp(L.wingsTier||1,1,4),ref=clamp(L.wingsRefine||0,0,15),step=ref>=15?4:ref>=10?3:ref>=6?2:ref>=3?1:0;
 const size=[1,1.14,1.28,1.46,1.68][step]*(1+.07*(tier-1));
 const col2={penas:'#f4ecd8',morcego:'#3a2440',cristal:'#9ad8ff',fogo:'#ff7a2a',sombra:'#3a1a5a'}[t]||'#f4ecd8';
 // Ossos próprios nas asas permitem uma batida independente, suave e diferente por família.
 R.bone('wing.L','chest',.12*s,.2*s,z0);R.bone('wing.R','chest',-.12*s,.2*s,z0);
 for(const sd of [1,-1]){
  const wb=sd>0?'wing.L':'wing.R',ox=sd*.12*s,oy=.2*s;
  if(t==='penas'||t==='fogo'||t==='cristal'){
   const n=t==='penas'?11:9;
   // plumas grandes externas y una segunda fila corta superpuesta cerca de la raíz
   for(let row=0;row<2;row++)for(let i=0;i<n;i++){
    const a=.12+i*.145+(row?.035:0),ln=(row?.43:.78-i*.042)*s*size;
    const x=sd*(.105*s+Math.cos(a)*ln*.46)-ox,y=.17*s+Math.sin(a)*ln*.5-row*.105*s-oy,z=-.035*s-row*.012*s;
    const feather=t==='cristal'?G.oct((row?.045:.06)*s*size):G.cap((row?.035:.05)*s*size,ln,8);
    if(t!=='cristal')F6.paint(feather,v=>shade(col2,lerp(.68,1.28,(v.y+ln/2)/ln)*(1+.06*Math.sin(v.x*95))));
    R.add(wb,feather,t==='penas'&&ref<9?'cloth':'glow',col2,x,y,z,-.25,0,sd*(-HALF+a),t==='cristal'?1.35:1,t==='cristal'?ln/(.06*s)*.48:1,t==='cristal'?.4:.34);
   }
   // filete de ombro e pequenos encaixes metálicos para ancorar as asas ao peitoral
   R.add(wb,G.tor(.105*s*size,.009*s,6,20),'gold',t==='fogo'?'#ffb04a':t==='cristal'?'#c5f4ff':'#d8c89b',0,-.02*s,.005*s,HALF,0,sd*.2,1,1.35,1);
   for(let j=0;j<3;j++)R.add(wb,G.oct(.012*s*(1+step*.1)),'glow',t==='fogo'?'#ffb04a':t==='cristal'?'#c5f4ff':'#fff0c8',sd*(j*.045)*s,-.04*s-j*.045*s,-.012*s);
  }
  else{const pts=[[0,0],[.25,.35],[.55,.45],[.75,.2],[.62,-.05],[.45,.05],[.3,-.12],[.12,-.02]];const sh=new T.Shape();pts.forEach((p,i)=>i?sh.lineTo(p[0]*s*size,p[1]*s*size):sh.moveTo(p[0]*s*size,p[1]*s*size));
   const g=new T.ShapeGeometry(sh);F6.paint(g,v=>shade(col2,lerp(.7,1.2,v.x/(.7*s*size))));R.add(wb,g,'leather',col2,-sd*.02*s,.05*s,-.03*s,0,sd>0?-.35:Math.PI+.35,0);
   // nervuras de osso no morcego/sombra; as de fogo ficam como espinhos incandescentes.
   for(let j=0;j<4;j++){const k=j/3;R.add(wb,G.cone(.008*s,.26*s*size,5),t==='fogo'?'glow':'bone',t==='fogo'?'#ffc04a':'#9b829f',sd*(.08+k*.13)*s,-.01*s+k*.08*s,-.045*s,-.35,0,sd*(.35+k*.12));}
  }
  if(ref>=9){const aura=ref>=10?['#71e5ff','#c76cff','#ff6ca8','#ffd56d'][(ref-10)%4]:'#8be9ff';
   for(let j=0;j<5;j++){const u=j/4;R.add(wb,G.oct(.012*s*(1+step*.12)),'glow',aura,sd*(.11+u*.48)*s*size,.15*s+u*.35*s*size,-.055*s,0,0,sd*.2);}
  }
 }};

/* ---------- joias ---------- */
F6.jewels=function(R,B,L){const s=B.s;if(L.neck){const pts=[];const ch=R.wp('chest');for(let i=0;i<=14;i++){const a=lerp(.2,Math.PI-.2,i/14);const r=B.torso(1.6-.12*Math.sin(a),.025);const p=V(0,0,0);F6.ringPt(r,{N:V(1,0,0),F:V(0,0,1)},a,0,p);pts.push({p,w:r.w,c:L.neck==='jade'?'#d8b24a':'#e8c04a'});}
  R.addS(F6.tube(R,pts,.006*s,{N:5}),'gold');const r=B.torso(1.47,.03);R.add('chest',L.neck==='jade'?G.oct(.022*s):G.sph(.018*s,8,6),'gem',L.neck==='jade'?'#3fd6a0':L.neck==='teeth'?'#efe4c8':'#e03a3a',0,r.c.y-ch.y,r.c.z+r.rzF);}
 if(L.ears)for(const sd of [1,-1])R.add('head',L.ears==='hoops'?G.tor(.014*s,.003*s,5,12):G.oct(.009*s),L.ears==='hoops'?'gold':'gem',L.ears==='jade'?'#3fd6a0':L.ears==='drops'?'#d0203a':'#e8c04a',sd*.105*s*R.P.headS,R.headC.y-.035*s,R.headC.z);
 if(L.rings==='armlets'||L.rings==='bracelets')for(const sd of [1,-1]){R.addS(F6.trimRing(R,B.arm(sd,.13,.008),.008*s,'#e0b84a'),'gold');R.addS(F6.trimRing(R,B.arm(sd,.5,.006),.007*s,'#e0b84a'),'gold');}};
})();
