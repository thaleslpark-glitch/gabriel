/* =====================================================================
   FORJA 6 — MONTAGEM: trajes por classe, esqueletos, golens, elementais,
   quadrúpedes e animações (inclui o conjunto do Lobisomem do dono).
   ===================================================================== */
(function(){
'use strict';
const T=THREE,F6=window.F6;const {clamp,lerp,sstep,gauss,lin,col,shade,mixC,TAU}=F6;const G=F6.G,PC=F6.PC;const V=(x,y,z)=>new T.Vector3(x,y,z);const HALF=Math.PI/2;

function palette(L){const r=F6.RAR[clamp(L.rar|0,0,3)];return Object.assign({metal:r.metal,trim:r.trim,gem:r.gem,orn:r.orn,gold:'#e0b84a',cloth:L.top||'#3a4a6a',cloth2:L.pants||'#2a2a30',leather:L.leather||'#5a3a22'},L.pal||{});}
F6.palette=palette;

/* ---------- trajes ---------- */
const OUT={};F6.OUT=OUT;
function feetMetal(R,B,pal){for(const sd of [1,-1])F6.foot(R,sd,F6.lin(pal.metal),null,{scale:1.12,kind:'metal'});}
OUT.cavaleiro=function(R,B,L,pal,o={}){PC.cuirass(R,B,pal);PC.gorget(R,B,pal);
 for(const sd of [1,-1]){PC.pauldron(R,B,pal,sd,{size:o.big||1,lames:2,crest:o.crest,spikes:o.spikes});PC.vambrace(R,B,pal,sd);PC.legArmor(R,B,pal,sd);}
 if(o.tabard)PC.tabard(R,B,pal.cloth,pal.trim,.5);else PC.tassets(R,B,pal,{cloth:pal.cloth});feetMetal(R,B,pal);
 return {skin:L.skin,top:pal.cloth,sleeve:'long',sl:shade(pal.cloth,.8),pants:pal.cloth2,boots:pal.metal,gloves:pal.leather,bootTop:.62};};
OUT.guerreiro=(R,B,L,pal)=>OUT.cavaleiro(R,B,L,pal,{big:1.32,crest:1,spikes:pal.orn>=1,tabard:1});
OUT.sombrio=(R,B,L,pal)=>OUT.cavaleiro(R,B,L,Object.assign({},pal,{metal:L.pal&&L.pal.metal||'#3c3c48',trim:L.pal&&L.pal.trim||'#b8302a',gem:L.pal&&L.pal.gem||'#ff3a2a',orn:3}),{big:1.25,spikes:1,crest:0});
OUT.mago=function(R,B,L,pal){const c1=pal.cloth,c2=pal.cloth2,tr=pal.gold;PC.robe(R,B,c1,c2,tr,{len:.1,sash:pal.leather});
 for(const sd of [1,-1])PC.bellSleeve(R,B,sd,c1,tr);
 // capelete com gola alta
 R.addS(F6.shellTorso(R,B,1.42,1.625,{off:.04,offY:y=>.045*sstep(1.6,1.42,y),step:.03,N:24,thick:.004,cf:(a,y)=>y<1.445?col(tr):shade(c1,lerp(.8,1.15,(y-1.42)/.2))}),'cloth');
 const rings=[];for(let i=0;i<=3;i++){const t=i/3;const r=B.neckR(t*.6,.03+t*.03);r.cf=a=>lin(shade(c1,lerp(.9,1.2,t)));rings.push(r);}R.addS(F6.loft(R,rings,{N:16,a0:-HALF-2.4,a1:-HALF+2.4,thick:.004*B.s}),'cloth');
 if(pal.orn>=1){const r=B.torso(1.42,.05);R.add('chest',G.oct(.026*B.s),'gem',pal.gem,0,r.c.y-R.wp('chest').y,r.c.z+r.rzF);}
 return {skin:L.skin,top:c1,sleeve:'long',sl:c1,pants:c2,boots:pal.leather,vneck:L.sex==='f',bootTop:.7};};
OUT.sacerdote=function(R,B,L,pal){const C=OUT.mago(R,B,L,pal);PC.tabard(R,B,pal.trim==='#ffe08a'?'#f4ecd8':pal.cloth2,pal.trim,.2);return C;};
OUT.arqueiro=function(R,B,L,pal){PC.jerkin(R,B,pal.leather,shade(pal.leather,.55));PC.belt(R,B,shade(pal.leather,.7),pal.trim);PC.strap(R,B,shade(pal.leather,.6),1);
 for(const sd of [1,-1]){PC.vambrace(R,B,pal,sd,'leather');PC.boots(R,B,sd,pal.leather,.56,shade(pal.leather,.8));}
 PC.stripSkirt(R,B,pal.cloth,8,.74,'cloth');
 if(pal.orn>=1)PC.pauldron(R,B,Object.assign({},pal,{metal:shade(pal.leather,1.2)}),1,{size:.85,lames:1});
 const ch=R.wp('chest'),r=B.torso(1.35,.05);const qz=r.c.z-r.rzB-.05*B.s;R.add('chest',G.cyl(.05*B.s,.045*B.s,.5*B.s,10),'leather',shade(pal.leather,.8),-.06*B.s,.02*B.s,qz-ch.z,0,0,.35);
 for(let i=0;i<5;i++)R.add('chest',G.cone(.012*B.s,.06*B.s,3),'cloth',i%2?'#efe6d4':'#c23a2a',-.06*B.s+Math.sin(.35)*-.27*B.s+(i-2)*.012*B.s,.02*B.s+.27*B.s,qz-ch.z+(i%2)*.01*B.s,0,0,.35);
 return {skin:L.skin,top:pal.cloth,sleeve:'mid',sl:pal.cloth,pants:pal.cloth2,boots:pal.leather,gloves:shade(pal.leather,.8),bootTop:.56};};
OUT.barbaro=function(R,B,L,pal){PC.furMantle(R,B,L.furC||'#6a4a2a');PC.strap(R,B,shade(pal.leather,.7),1);PC.belt(R,B,shade(pal.leather,.6),'#d8b24a',1.0);
 const r=B.torso(1.0,.04);R.add('hips',G.sph(.05*B.s,12,8),'gold','#d8b24a',0,(B.Y(1.0)-B.Y(.98))*B.s,r.rzF+.01*B.s,0,0,0,1,1,.4);
 PC.stripSkirt(R,B,L.furC||'#6a4a2a',12,.68,'fur');for(const sd of [1,-1]){PC.vambrace(R,B,pal,sd,'leather');PC.boots(R,B,sd,L.furC||'#6a4a2a',.62,'#e8dcc8');}
 return {skin:L.skin,bare:true,top:L.skin,sleeve:'none',pants:pal.leather,boots:L.furC||'#6a4a2a',bootTop:.62};};
OUT.ladino=function(R,B,L,pal){PC.jerkin(R,B,pal.leather,shade(pal.leather,.6));PC.belt(R,B,'#1e1612',pal.trim);PC.strap(R,B,'#1e1612',-1);
 for(const sd of [1,-1]){PC.vambrace(R,B,pal,sd,'leather');PC.boots(R,B,sd,pal.leather,.55,null);}PC.tabard(R,B,pal.cloth,shade(pal.cloth,.6),.6);
 return {skin:L.skin,top:pal.cloth,sleeve:'long',sl:shade(pal.cloth,.8),pants:pal.cloth2,boots:pal.leather,gloves:'#1e1612',bootTop:.55};};
OUT.aldeao=function(R,B,L,pal){R.addS(F6.skirt(R,B,1.0,.76,{off:.018,flare:.08,n:5,follow:.7,cf:(a,t)=>shade(pal.cloth,lerp(.95,.7,t))}),'cloth');PC.belt(R,B,pal.leather,'#b08a4a',1.0);
 if(L.apron)PC.tabard(R,B,L.apron,shade(L.apron,.8),.6);for(const sd of [1,-1])PC.boots(R,B,sd,pal.leather,.66,null);
 if(L.sex==='f'&&L.dress)R.addS(F6.skirt(R,B,1.0,.12,{off:.02,flare:.24,n:10,follow:.75,cf:(a,t)=>shade(L.dress,lerp(1.05,.65,t))}),'cloth');
 return {skin:L.skin,top:pal.cloth,sleeve:L.sleeve||'mid',sl:shade(pal.cloth,.9),pants:pal.cloth2,boots:pal.leather,vneck:true,bootTop:.66};};
OUT.nobre=function(R,B,L,pal){R.addS(F6.skirt(R,B,1.05,.45,{off:.03,flare:.14,n:8,follow:.65,a0:HALF+.3,a1:HALF+TAU-.3,thick:.004,cf:(a,t)=>t>.9?col(pal.trim):shade(pal.cloth,lerp(1.05,.7,t))}),'silk');
 PC.belt(R,B,pal.trim,pal.gem,1.05);for(const sd of [1,-1])PC.boots(R,B,sd,'#2a1e18',.6,pal.trim);F6.jewels(R,B,{neck:'gold'});
 return {skin:L.skin,top:pal.cloth,sleeve:'long',sl:pal.cloth,pants:pal.cloth2,boots:'#2a1e18',bootTop:.6,vneck:true};};
OUT.trapos=function(R,B,L,pal){PC.tabard(R,B,pal.leather,shade(pal.leather,.7),.72);PC.belt(R,B,'#6a5a3a',null,1.0);return {skin:L.skin,bare:true,top:L.skin,sleeve:'none',pants:L.skin,barefoot:true,waistY:.96};};
OUT.nenhum=(R,B,L,pal)=>({skin:L.skin,bare:true,top:L.skin,sleeve:'none',pants:L.pants||L.skin,barefoot:!L.boots,boots:L.boots,waistY:.96});

/* ---------- esqueleto (ossos à mostra) ---------- */
function skeletonBody(R,B,L){const s=B.s,bc=L.boneC||'#e6d9bc';
 const bone=(pts,r)=>R.addS(F6.tube(R,pts,r,{N:6,cap:.002}),'bone');
 // coluna
 const sp=[];for(let y=.9;y<=1.64;y+=.04){const r=B.torso(y);sp.push({p:V(0,r.c.y,r.c.z-r.rzB*.55),w:r.w,r:.018*s,c:shade(bc,.9)});}bone(sp,.018*s);
 for(let y=.92;y<=1.62;y+=.08){const r=B.torso(y);R.addS(F6.tube(R,[{p:V(0,r.c.y,r.c.z-r.rzB*.62),w:r.w},{p:V(0,r.c.y-.02*s,r.c.z-r.rzB*.75),w:r.w}],.012*s,{N:5,cap:.002}),'bone');}
 // costelas
 for(let i=0;i<6;i++){const y=1.24+i*.055;const r=B.torso(y,-.006);R.addS(F6.trimRing(R,r,.011*s,shade(bc,lerp(.85,1.05,i/5)),HALF+.18,HALF+TAU-.18,22),'bone');}
 const st=B.torso(1.38);bone([{p:V(0,B.torso(1.26).c.y,st.c.z+st.rzF*.95),w:st.w},{p:V(0,B.torso(1.54).c.y,st.c.z+st.rzF*.95),w:st.w}],.016*s);
 // pelve
 const pv=B.torso(.97,-.02);R.addS(F6.trimRing(R,pv,.03*s,bc),'bone');for(const sd of [1,-1])R.add('hips',G.sph(.06*s,10,8),'bone',bc,sd*.08*s,.02*s,-.01*s,0,0,sd*.4,1,.6,.5);
 // clavículas e membros
 for(const sd of [1,-1]){const S=sd>0?'L':'R';const n=R.wp('neck'),u=R.wp('uarm.'+S);bone([{p:V(0,n.y-.05*s,n.z+.03*s),w:[['chest',1]]},{p:V(u.x,u.y+.02*s,u.z),w:[['chest',1]]}],.014*s);
  const arm=[];for(const k of [-.02,.06,.15,.22,.28,.31,.36,.45,.53]){const r=B.arm(sd,k);arm.push({p:r.c,w:r.w,r:(k<.02||k>.26&&k<.33?.03:.017)*s});}bone(arm,.02*s);
  const leg=[];for(const k of [-.04,.05,.18,.3,.42,.46,.5,.6,.72,.84]){const r=B.leg(sd,k);leg.push({p:r.c,w:r.w,r:(k<.06||k>.42&&k<.52?.036:.022)*s});}bone(leg,.024*s);
  const hp=R.wp('hand.'+S);for(let i=0;i<4;i++)R.add('hand.'+S,G.cap(.006*s,.07*s,4),'bone',bc,(i-1.5)*.012*s,-.05*s,.01*s,.3,0,0);
  const fp=R.wp('foot.'+S);R.add('foot.'+S,G.box(.05*s,.02*s,.16*s),'bone',bc,0,-fp.y+.012*s,.05*s);
  R.add('uarm.'+S,G.sph(.032*s,8,6),'bone',bc,0,0,0);}}

/* ---------- golem de pedra / magma / gelo ---------- */
function rock(r,seed,flat){const g=G.ico(r,1);F6.deform(g,v=>{const n=Math.sin(v.x*41+seed)*Math.sin(v.y*37+seed*2)*Math.sin(v.z*29+seed*3);v.multiplyScalar(1+.22*n);if(flat)v.y*=.8;});return g;}
function golemBody(R,B,L){const s=B.s,c=L.stone||'#6e6a62',gl=L.glowC||null;
 const A=(bone,g,x,y,z,sx=1,sy=1,sz=1)=>{F6.paint(g,v=>shade(c,lerp(.62,1.18,(v.y+.25*s)/(.5*s))*(1+.1*Math.sin(v.x*90+v.z*70))));R.add(bone,g,L.ice?'scale':'stone',c,x,y,z,0,0,0,sx,sy,sz);};
 A('chest',rock(.27*s,1),0,.1*s,0,1.3,1,.95);A('chest',rock(.16*s,21),0,-.12*s,.02*s,1.2,.9,.9);A('spine',rock(.19*s,2),0,-.02*s,0,1.15,1,.9);A('hips',rock(.21*s,3),0,-.04*s,0,1.25,.85,.95);A('head',rock(.12*s,4),0,.09*s,.05*s,1,.9,1);
 for(const sd of [1,-1]){const S=sd>0?'L':'R';A('uarm.'+S,rock(.17*s,5+sd),sd*.03*s,.03*s,0,1.15,1,1.05);A('uarm.'+S,rock(.11*s,7+sd),0,-.16*s,0,1,1.2,1);A('farm.'+S,rock(.12*s,9+sd),0,-.1*s,0,1,1.35,1);A('hand.'+S,rock(.14*s,11+sd),0,-.07*s,.01*s);
  A('thigh.'+S,rock(.15*s,13+sd),0,-.1*s,0,1,1.4,1);A('thigh.'+S,rock(.12*s,23+sd),0,-.3*s,0);A('shin.'+S,rock(.13*s,15+sd),0,-.14*s,0,1,1.5,1);A('foot.'+S,rock(.11*s,17+sd,1),0,-.035*s,.05*s,1.1,.6,1.5);}
 if(gl){const dots=[['chest',0,.1,.26],['chest',.12,.18,.22],['chest',-.14,.02,.24],['spine',.08,0,.2],['hips',-.1,-.02,.2],['uarm.L',.05,-.05,.14],['uarm.R',-.05,-.05,.14],['farm.L',0,-.12,.11],['farm.R',0,-.12,.11],['thigh.L',0,-.18,.13],['thigh.R',0,-.18,.13],['shin.L',0,-.2,.11],['shin.R',0,-.2,.11]];
  for(const [b,x,y,z] of dots){const g=G.ico(.035*s,0);F6.deform(g,v=>{v.x*=2.2;v.y*=.5;});R.add(b,g,'glow',gl,x*s,y*s,z*s,0,0,Math.sin(x*40+y*30));}
  R.add('chest',G.ico(.08*s,1),'glow',gl,0,.1*s,.24*s,0,0,0,1,1,.5);}
 for(const sd of [1,-1])R.add('head',G.sph(.024*s,8,6),'glow',L.glowEyes||gl||'#7af0ff',sd*.05*s,.1*s,.155*s);}
/* ---------- elemental de fogo/sombra ---------- */
function elementalBody(R,B,L){const s=B.s,c=L.flameC||'#ff7a2a',c2=L.flameC2||'#ffd25a';
 const tr=[];for(let y=.98;y<=1.64;y+=.04){const r=B.torso(y,-.01,{flat:1});r.c2=lin(shade(c,lerp(.25,.5,(y-.98)/.66)));tr.push(r);}R.addS(F6.loft(R,tr,{N:18,capA:.02*s}),'flame',c);
 for(let i=0;i<14;i++){const a=i/14*TAU;const r=B.torso(1.0,.0);const ch=R.wp('hips');R.add('hips',G.cone(.07*s,(.35+.2*(i%3))*s,6),'flame',i%2?c:c2,Math.cos(a)*r.rx*.8,-.2*s,Math.sin(a)*r.rzF*.8,Math.PI+Math.sin(a)*.3,0,Math.cos(a)*.3);}
 for(const sd of [1,-1]){const S=sd>0?'L':'R';const ar=[];for(const u of [-.05,.05,.15,.25,.33,.42,.52,.56]){const r=B.arm(sd,u,-.004);r.c2=lin(shade(c,lerp(.45,.25,u/.56)));ar.push(r);}R.addS(F6.loft(R,ar,{N:10,capB:.02*s}),'flame',c);
  for(let i=0;i<3;i++)R.add('farm.'+S,G.cone(.03*s,.18*s,5),'flame',c2,0,-.1*s-i*.06*s,0,.2*i,0,sd*.4);}
 const hc=V(0,.11*s,0);R.add('head',G.ico(.1*s,1),'flame',c,hc.x,hc.y,hc.z,0,0,0,1,1.2,1);for(let i=0;i<7;i++){const a=i/7*TAU;R.add('head',G.cone(.04*s,.22*s,5),'flame',i%2?c:c2,Math.cos(a)*.05*s,hc.y+.12*s,Math.sin(a)*.05*s-.02*s,-.3+Math.sin(a)*.2,0,Math.cos(a)*.3);}
 for(const sd of [1,-1])R.add('head',G.sph(.02*s,8,6),'glow','#ffffff',sd*.035*s,hc.y+.01*s,.085*s);}

/* ---------- quadrúpedes (lobo, raposa, urso, javali, pantera, panda, lagarto) ---------- */
F6.QUAD={lobo:{h:1.0,fur:'#6a6f78',belly:'#c9c4b8',tail:1.35,ears:1.1},sombrio:{h:1.1,fur:'#3a3248',belly:'#6a5a7a',tail:1.35,ears:1.1,glow:'#b06aff'},raposa:{h:.85,fur:'#d0702a',belly:'#f4ecd8',tail:1.5,ears:1.2,muzzle:'#f4ecd8'},
 pantera:{h:1.05,fur:'#26242a',belly:'#3a3640',tail:1.3,ears:.8,sleek:1,glow:'#ffd23a'},panda:{h:.9,fur:'#f2efe8',belly:'#f2efe8',patch:'#1e1c1e',tail:.3,ears:.8,bulky:1.3},
 urso:{h:1.45,fur:'#5a3e2a',belly:'#7a5a3e',tail:.3,ears:.7,bulky:1.45},javali:{h:1.0,fur:'#4a3626',belly:'#6a5038',tail:.5,ears:.8,bulky:1.2,tusks:1,mane:1},
 lagarto:{h:.8,fur:'#3f6a3a',belly:'#b8c08a',tail:2.2,ears:0,scale:1,long:1.4,glow:'#e8ff4a'},gelo:{h:1.15,fur:'#e8eef4',belly:'#ffffff',tail:1.35,ears:1.1,glow:'#7ad8ff'}};
F6.quad=function(L){const Q=Object.assign({},F6.QUAD[L.beast||'lobo']||F6.QUAD.lobo,L);const s=(Q.h||1.1)/1.15,bk=Q.bulky||1,ln=Q.long||1,q=F6.qualityScale||1.14;const R=new F6.Rig6(s);R.s=s;
 const legH=Q.scale?.3:(Q.bulky?.42:.5);
 R.bone('hips',null,0,(legH+.08)*s,-.28*s*ln);R.bone('spine','hips',0,.03*s,.28*s*ln);R.bone('chest','spine',0,.02*s,.26*s*ln);R.bone('neck','chest',0,.1*s,.13*s);R.bone('head','neck',0,.12*s,.1*s);
 for(const sd of [1,-1]){const S=sd>0?'L':'R';R.bone('uarm.'+S,'chest',.12*sd*s*bk,-.06*s,.02*s);R.bone('farm.'+S,'uarm.'+S,0,-(legH*.45)*s,0);R.bone('hand.'+S,'farm.'+S,0,-(legH*.5)*s,0);
  R.bone('thigh.'+S,'hips',.12*sd*s*bk,-.04*s,0);R.bone('shin.'+S,'thigh.'+S,0,-(legH*.45)*s,-.04*s);R.bone('foot.'+S,'shin.'+S,0,-(legH*.5)*s,.03*s);}
 R.bone('tail','hips',0,.04*s,-.16*s);
 const fur=Q.fur,belly=Q.belly;const K=Q.scale?'scale':'fur';
 const cfur=(a,k=1)=>{const up=Math.sin(a);let c=up>0?shade(fur,lerp(.95,.72,up)*k):mixC(fur,belly,Math.min(1,-up*1.4));return lin(c);};
 // tronco ao longo de Z
 const hips=R.wp('hips'),chest=R.wp('chest');const rings=[];
 const prof=[[-.47,.06,.05],[-.42,.13,.13],[-.33,.16,.165],[-.2,.155,.16],[-.06,.15,.165],[.06,.165,.19],[.18,.18,.215],[.28,.175,.2],[.35,.14,.16],[.4,.08,.09]];
 for(const [z,rx,ry] of prof){const zz=z*s*ln;const wch=sstep(-.15*s,.2*s,zz),wsp=1-Math.abs(sstep(-.4*s,.2*s,zz)-.5)*2;
  rings.push({c:V(0,hips.y+.02*s+(Q.mane?.02*s*sstep(0,.4,z):0),zz),rx:rx*s*bk*(Q.sleek?.9:1),rzF:ry*s*bk*(Q.mane&&z>0?1.15:1),rzB:ry*s*bk*(Q.sleek?.85:1),w:[['hips',1-wch],['spine',wsp*.6],['chest',wch]],
   cf:a=>{if(Q.patch&&(Math.abs(z-.3)<.12&&Math.sin(a)<.6))return lin(Q.patch);return cfur(a);}});}
 R.addS(F6.loft(R,rings,{N:Math.round(16*q),front:V(0,1,0)}),K);
 // Pelagem curta em cascas geométricas, limitada a lobo/urso: mantém skinning
 // do rig original e evita milhares de fios independentes. `winter` adiciona
 // uma camada externa mais cheia; a estação pode ser passada pelo criador.
 if(Q.furShells!==false&&!Q.scale&&(Q.beast==='lobo'||Q.beast==='urso')){
  const winter=!!Q.winter,layers=winter?2:1;
  for(let layer=0;layer<layers;layer++){
   const inflate=(winter?.045:.022)*(layer+1)*s;
   const coat=rings.map((r,ri)=>{const edge=(ri===0||ri===rings.length-1)?.35:1;
    const out=Object.assign({},r,{rx:r.rx+inflate*edge,rzF:r.rzF+inflate*edge,rzB:r.rzB+inflate*edge});
    const base=r.cf;out.cf=(a,j,i)=>{const c=base?base(a,j,i):lin(fur),band=Math.sin(a*4.3+i*.35+layer)*.018;return shade(c,1+(winter?.025:0)+band);};return out;});
   R.addS(F6.loft(R,coat,{N:Math.round((winter?12:10)*q),front:V(0,1,0)}),K);
  }
 }
 // pescoço
 const hd=R.wp('head');const nk=[];for(let i=0;i<=5;i++){const t=i/5;nk.push({c:V(0,lerp(chest.y+.04*s,hd.y,t),lerp(chest.z+.12*s,hd.z-.02*s,t)),rx:lerp(.14,.1,t)*s*bk,rzF:lerp(.15,.1,t)*s*bk,rzB:lerp(.16,.1,t)*s*bk,w:[['chest',1-t],['neck',1-Math.abs(t-.5)*2],['head',t]],cf:a=>cfur(a)});}
 R.addS(F6.loft(R,nk,{N:Math.round(12*q)}),K);
 // cabeça
 const sk=G.sph(.125*s*bk,16,12);F6.deform(sk,v=>{v.y*=.85;if(v.z<0)v.z*=1.1;});F6.paint(sk,v=>shade(fur,v.y>0?.85:1.05));R.add('head',sk,K,fur,0,.02*s,0);
 const sn=[];const snL=(Q.scale?.24:Q.bulky?.15:.18)*s;for(let i=0;i<=6;i++){const t=i/6;sn.push({c:V(0,hd.y+.0*s-t*.02*s,hd.z+.04*s+t*snL),rx:lerp(.085,.04,t)*s*bk,rzF:lerp(.075,.035,t)*s*bk,rzB:lerp(.075,.04,t)*s*bk,w:[['head',1]],c2:lin(Q.muzzle&&t>.3?Q.muzzle:shade(fur,lerp(.95,1.1,t)))});}
 R.addS(F6.loft(R,sn,{N:10,front:V(0,1,0),capB:.008*s}),K);
 R.add('head',G.sph(.022*s,8,6),'eye','#141010',0,0,.04*s+snL+.005*s,0,0,0,1.2,.8,.8);
 for(const sd of [1,-1]){R.add('head',G.sph(.016*s,8,6),Q.glow?'glow':'eye',Q.glow||'#2a1a10',sd*.05*s*bk,.04*s,.07*s);
  if(Q.ears)R.add('head',G.cone(.04*s*Q.ears,.09*s*Q.ears,4),K,shade(fur,.8),sd*.055*s*bk,.1*s,-.02*s,-.2,0,sd*-.3,1,1,.5);
  if(Q.tusks)R.add('head',G.cone(.012*s,.07*s,5),'bone','#f4ecd8',sd*.04*s,-.02*s,.04*s+snL*.8,-.8,0,sd*-.4);
  if(Q.patch){R.add('head',G.sph(.03*s,8,6),'fur',Q.patch,sd*.05*s,.035*s,.075*s,0,0,0,1,1.2,.5);}
  R.add('head',G.cone(.008*s,.03*s,4),'bone','#f4ecd8',sd*.02*s,-.04*s,.04*s+snL*.8,Math.PI,0,0);}
 if(Q.mane)for(let i=0;i<9;i++)R.add('spine',G.cone(.025*s,.1*s,4),'fur',shade(fur,.6),0,.15*s*bk,(-.25+i*.07)*s,-.3,0,0);
 // pernas
 for(const sd of [1,-1])for(const [a,b,c] of [['uarm','farm','hand'],['thigh','shin','foot']]){const S=sd>0?'L':'R';const p0=R.wp(a+'.'+S),p1=R.wp(b+'.'+S),p2=R.wp(c+'.'+S);const lg=[];const front=a==='uarm';
  const pts=[[0,.1],[.2,.085],[.42,.056],[.5,.046],[.7,.04],[.92,.036],[1,.042]];
  for(const [t,r] of pts){const p=t<.5?p0.clone().lerp(p1,t/.5):p1.clone().lerp(p2,(t-.5)/.5);if(t<.1)p.y+=.04*s;const e=sstep(.4,.6,t),e2=sstep(.9,1,t);
   lg.push({c:p,rx:r*s*bk*(front?1:1.1)*(t<.3?(front?1:1.25):1),rzF:r*s*bk,rzB:r*s*bk*(t<.3&&!front?1.3:1),w:[[a+'.'+S,1-e],[b+'.'+S,e*(1-e2)],[c+'.'+S,e2]],cf:x=>cfur(x,.95)});}
  R.addS(F6.loft(R,lg,{N:10}),K);R.add(c+'.'+S,G.sph(.05*s*bk,10,8),K,shade(fur,.7),0,-.005*s,.02*s,0,0,0,1,.5,1.3);
  for(let i=0;i<3;i++)R.add(c+'.'+S,G.cone(.008*s,.03*s,4),'bone','#2a2420',(i-1)*.018*s*bk,-.01*s,.065*s,HALF,0,0);}
 // cauda
 if(Q.tail){const tp=R.wp('tail');const pts=[];const tl=Q.tail;for(let i=0;i<=8;i++){const t=i/8;pts.push({p:V(0,tp.y+(Q.scale?-.05:.06)*s*t-(Q.scale?.0:.1*s*t*t),tp.z-t*.42*s*tl),r:(Q.scale?lerp(.08,.012,t):tl>1.2?(.045+.05*Math.sin(t*Math.PI)):lerp(.04,.02,t))*s,w:[['tail',1]],c:t>.8&&Q.muzzle?Q.muzzle:shade(fur,lerp(.9,.75,t))});}
  R.addS(F6.tube(R,pts,.04*s,{N:8,cap:.004}),K);}
 R.P={s};return R;};

/* ---------- animações ---------- */
let LOB=null;
F6.setLobisomem=function(json){LOB=json;};
function lobClips(R,L){if(!LOB)return [];const out=[];const s=R.s;const hip=R.bones.hips;const y0=hip.position.y,z0=hip.position.z;
 for(const name in LOB){const tracks=[];let dur=0;for(const tr of LOB[name]){if(!R.bones[tr.bone])continue;dur=Math.max(dur,tr.t[tr.t.length-1]);
   if(tr.path==='rotation')tracks.push(new T.QuaternionKeyframeTrack(tr.bone+'.quaternion',tr.t,[].concat(...tr.v)));
   else if(tr.path==='translation'&&tr.bone==='hips')tracks.push(new T.VectorKeyframeTrack('hips.position',tr.t,[].concat(...tr.v.map(v=>[hip.position.x+v[0]*s,y0+(v[1]-.9)*s,z0+v[2]*s]))));}
  const c=new T.AnimationClip(name,dur,tracks);out.push(c);}return out;}
function clipsFor(R,L){const LBi=window.LB||{};let C=[];
 if(L.kind==='quad'){C=LBi._quadClips?LBi._quadClips(R,L):[];return C;}
 const base=LBi._bipedClips?LBi._bipedClips(R,Object.assign({grp:'slash'},L,{smoke:L.kind==='elemental'})):[];
 if(L.anim==='lobisomem'&&LOB){const lc=lobClips(R,L);const have=new Set(lc.map(c=>c.name));C=lc.concat(base.filter(c=>!have.has(c.name)));}else C=base;
 return C;}
F6.clipsFor=clipsFor;

/* tufos de pelo e garras (lobisomem, feras bípedes) */
F6.furTufts=function(R,B,L){const s=B.s,f=L.fur||L.skin;const ch=R.wp('chest');
 for(let i=0;i<22;i++){const a=-Math.PI*.95+i*(Math.PI*.9/11);const y=1.42+.18*Math.sin(i*1.7);const r=B.torso(Math.min(1.62,y),.0);const p=V(0,0,0);F6.ringPt(r,{N:V(1,0,0),F:V(0,0,1)},a,0,p);
  const g=G.cone(.035*s,.12*s,4);F6.paint(g,v=>shade(f,lerp(.6,1.1,(v.y+.06*s)/(.12*s))));R.add('chest',g,'fur',f,p.x,p.y-ch.y,p.z-ch.z,-.9+Math.sin(a)*.4,0,Math.cos(a)*.9);}
 for(const sd of [1,-1]){const S=sd>0?'L':'R';for(const [b,u,n] of [['uarm.'+S,.02,4],['farm.'+S,.3,3]]){for(let i=0;i<n;i++){const r=B.arm(sd,u+i*.03);const p=V(0,0,0);F6.ringPt(r,{N:V(1,0,0),F:V(0,0,1)},sd>0?-.3:Math.PI+.3,0,p);const bp=R.wp(b);
    R.add(b,G.cone(.025*s,.09*s,4),'fur',shade(f,.8),p.x-bp.x,p.y-bp.y,p.z-bp.z-.02*s,-1.6,0,sd*.6);}}
  for(let i=0;i<4;i++)R.add('hand.'+S,G.cone(.01*s,.06*s,4),'bone','#e8dcc8',(i-1.5)*.016*s,-.12*s,.03*s,Math.PI*.85,0,0);
  for(let i=0;i<3;i++)R.add('foot.'+S,G.cone(.01*s,.05*s,4),'bone','#e8dcc8',(i-1)*.02*s,-R.wp('foot.'+S).y+.02*s,.19*s,Math.PI/2,0,0);}};
// Presets usam os mesmos descritores anatômicos de que as peças de armadura dependem.
F6.RACE_FIT={human:{h:2.03,headType:'human',body:{}},elf:{h:2.08,headType:'elf',body:{w:.94,d:.95,legL:1.04,armL:1.03,heads:8.2}},
 dwarf:{h:1.55,headType:'human',body:{w:1.12,d:1.12,legL:.82,armL:.92,heads:7.6,ms:1.1}},
 orc:{h:2.12,headType:'orc',body:{w:1.18,d:1.13,arm:1.12,armT:2,ms:1.2,heads:7.8}},
 demon:{h:2.08,headType:'demon',body:{w:.96,d:.95,legL:1.04,armL:1.02,thin:true,heads:8.15}}};
/* ---------- construir ---------- */
F6.build=function(L){L=Object.assign({kind:'human',sex:'m',h:2,skin:'#e0b48f',q:F6.qualityScale||1.14},L);const fit=L.race&&L.raceFit!==false?F6.RACE_FIT[L.race]:null;if(fit){L.h=L.h===2?fit.h:L.h;L.headType=L.headType||fit.headType;L.body=Object.assign({},fit.body,L.body||{});}let R,B;
 if(L.kind==='quad'){R=F6.quad(L);}
 else{const P=F6.bodyParams(L);R=F6.humanRig(P);B=F6.bodyDesc(R);const pal=palette(L);
  if(L.kind==='skeleton'){skeletonBody(R,B,L);L.headType='skull';F6.head(R,L,B);if(L.outfit&&L.outfit!=='nenhum'&&OUT[L.outfit])OUT[L.outfit](R,B,L,pal);}
  else if(L.kind==='golem'){golemBody(R,B,L);}
  else if(L.kind==='elemental'){elementalBody(R,B,L);}
  else{const C=(OUT[L.outfit]||OUT.aldeao)(R,B,L,pal);C.q=L.q||1;C.skin=L.skin;if(L.belly)C.belly=L.belly;if(L.gloves===false)C.gloves=null;F6.buildBody(R,B,C);F6.head(R,L,B);
   if(L.tail){const tp=R.wp('hips');const pts=[];for(let i=0;i<=9;i++){const t=i/9;pts.push({p:V(0,tp.y-.05*R.s-t*.5*R.s*(L.tail==='lizard'?1:.6),tp.z-.12*R.s-t*.45*R.s),r:lerp(.07,.012,t)*R.s,w:[['hips',1]],c:shade(L.tailC||L.skin,lerp(1,.7,t))});}R.addS(F6.tube(R,pts,.05,{N:8,cap:.004}),L.headType==='lizard'?'scale':'fur');}}
  if(L.furry)F6.furTufts(R,B,L);
  if(L.kind!=='golem'&&L.kind!=='elemental'){F6.helm(R,B,L,pal);F6.cape(R,B,L,pal);F6.wings(R,B,L);F6.jewels(R,B,L);}
  if(L.kind==='elemental'||L.wingsAlways)F6.wings(R,B,L);
  if(L.wpn)F6.attachWeapon(R,L,L.wpn,'R');if(L.wpnL)F6.attachWeapon(R,L,L.wpnL,'L');if(L.shield)F6.attachWeapon(R,L,'escudo','L');
  if(L.dual&&L.wpn&&!L.wpnL)F6.attachWeapon(R,L,L.wpn,'L');}
 const out=R.finish(L.id||'f6');const clips=clipsFor(R,L);out.root.animations=clips;out.clips=clips;out.rig=R;out.bones=R.list.length;
 out.root.userData={id:L.id,nome:L.nome,altura:L.h};return out;};
})();
