/* =====================================================================
   LENDAS DO ORIENTE v8 — EQUIPAMENTO VESTÍVEL EM 5 TIERS
   Conjunto estilo WYD: elmo, armadura, calça, luvas e botas.
   Tiers: 1 Couro · 2 Escamas · 3 Ferro · 4 Dourado · 5 Místico. Cada classe tem sua linhagem.
   Toda peça é casca moldada da Forja 6 (segue a silhueta e os ossos) —
   substitui as esferas/caixas presas ao corpo da v7.
   ===================================================================== */
(function(){
if(!window.F6||typeof E==='undefined')return;const T=THREE;const {lerp,lin,col,shade,sstep,clamp,gauss}=F6;const PC=F6.PC,G=F6.G;const HALF=Math.PI/2;const V3=()=>new T.Vector3();
// 19/12/2026: 5 TIERS na ordem do dono: 1 Couro · 2 Escamas · 3 Ferro · 4 Dourado · 5 Místico (laca verde e vermelha com ouro e jade). Cores tiradas da arte aprovada.
const TIER=[null,
 {id:'couro',n:'Couro',metal:'#7a3b28',dark:'#3e1c14',trim:'#b88a52',gem:'#d8b24a',kind:'leather'},
 {id:'escamas',n:'Escamas',metal:'#92969b',dark:'#3a3e43',trim:'#6f7479',gem:'#cfe6ff',kind:'metal'},
 {id:'ferro',n:'Ferro',metal:'#777a82',dark:'#2f3137',trim:'#c39a52',gem:'#9fd8ff',kind:'metal'},
 {id:'dourado',n:'Dourado',metal:'#e3a93a',dark:'#8a5a18',trim:'#fff0a0',gem:'#ff3a2a',kind:'gold'},
 {id:'mistico',n:'Místico',metal:'#1f7a52',dark:'#8e1f1c',trim:'#f2c24a',gem:'#4dffa8',kind:'metal'}];
// linhagens por classe: nomes de cada peça em cada tier
const LIN={
 guardiao:{lin:'Bastião de Jade',armadura:['Gibão','Cota de Escamas','Couraça','Couraça Solar','Couraça Celestial de Jade'],elmo:['Elmo de Couro','Elmo de Escamas','Elmo de Ferro','Elmo Solar','Kabuto do Dragão'],calca:['Perneiras de Couro','Coxotes de Escamas','Coxotes de Ferro','Coxotes Solares','Coxotes Celestiais'],luvas:['Luvas de Couro','Manoplas de Escamas','Manoplas de Ferro','Manoplas Solares','Manoplas Celestiais'],botas:['Botas de Couro','Grevas de Escamas','Grevas de Ferro','Grevas Solares','Grevas Celestiais']},
 feiticeira:{lin:'Vórtice da Brasa',armadura:['Corpete de Couro','Manto de Escamas','Manto Rebitado','Manto Dourado','Manto Celestial de Jade'],elmo:['Chapéu de Couro','Capuz de Escamas','Diadema de Ferro','Coroa da Brasa','Coroa da Lua de Jade'],calca:['Saia de Couro','Saia de Escamas','Saia Rebitada','Saia Dourada','Saia Celestial'],luvas:['Luvas de Couro','Braçadeiras de Escamas','Braçadeiras de Ferro','Braçadeiras Douradas','Braçadeiras Celestiais'],botas:['Sapatilhas de Couro','Botas de Escamas','Botas Rebitadas','Botas Douradas','Botas Celestiais']},
 domador:{lin:'Rastro da Fera',armadura:['Peitoral de Couro','Arnês de Escamas','Arnês de Ferro','Arnês Dourado','Arnês da Fera Celestial'],elmo:['Elmo de Chifres de Couro','Elmo de Escamas','Elmo de Ferro','Elmo do Rei-Fera','Elmo do Rei-Dragão'],calca:['Tanga de Couro','Perneiras de Escamas','Perneiras de Ferro','Perneiras Douradas','Perneiras Celestiais'],luvas:['Garras de Couro','Braçais de Escamas','Braçais de Ferro','Braçais Dourados','Braçais Celestiais'],botas:['Botas de Pele','Botas de Escamas','Botas de Ferro','Botas Douradas','Botas Celestiais']},
 cacadora:{lin:'Vento Silencioso',armadura:['Gibão de Couro','Jaqueta de Escamas','Brigantina de Ferro','Brigantina Dourada','Brigantina Celestial de Jade'],elmo:['Elmo do Falcão','Elmo do Falcão de Escamas','Elmo de Batedora','Elmo Dourado de Pluma','Elmo da Garça Celestial'],calca:['Calça de Couro','Calça de Escamas','Calça Rebitada','Calça Dourada','Calça Celestial'],luvas:['Luvas de Arqueira','Braçais de Escamas','Braçais de Ferro','Braçais Dourados','Braçais Celestiais'],botas:['Botas de Couro','Botas de Escamas','Botas Rebitadas','Botas Douradas','Botas Celestiais']}};
const HELM={guardiao:['elmo_aberto','elmo_pontudo','elmo','elmo_chifres','elmo_crista'],feiticeira:['chapeu','capuz','diadema','coroa','coroa'],domador:['elmo_chifres','elmo_chifres','elmo_aberto','elmo_chifres','elmo_chifres'],cacadora:['elmo_falcao','elmo_falcao','elmo_aberto','elmo_pluma','elmo_pluma']};
// v9: refinação centralizada (custo, limite, bônus e cor do brilho por nível)
E.REFINE={max:15,cost:r=>{r=r||0;return r<3?1:r<6?3:r<9?5:10;},mult:r=>1+.055*(r||0),color:r=>r>=10?['#3fa8ff','#3cff8a','#ff3b3b','#b45cff','#f4f4ff','#ff8fff'][Math.min(5,r-10)]:r>=9?'#ffd45a':null};
E.G8={TIER,LIN,/* místico: só a partir do nível 25 */tierFor:(lv,r)=>lv>=25?5:clamp(1+Math.floor((lv-1)/4)+(r>=3?1:0),1,4),nome:(cls,slot,t)=>{const L=LIN[cls]||LIN.guardiao;return (L[slot]||[])[t-1]?(L[slot][t-1]+' — '+L.lin):slot;}};

/* ---- textura de escamas: padrão em vertex color + relevo por escama ---- */
function scaleAt(a,y,s,base,dark,rows=.026,cols=34){const r=y/rows,ri=Math.floor(r),fy=r-ri;const c=(a/(Math.PI*2))*cols+(ri%2?.5:0),fx=c-Math.floor(c)-.5;
 const edge=fy*.9+fx*fx*2.2;const k=edge>.95?0:1;return {c:k?shade(base,lerp(1.25,.68,fy)*(1+.15*(.5-Math.abs(fx)))):col(dark),b:k?(1-fy)*.006*s:-.001*s};}
function scaleTorso(R,B,pal,y0,y1){const s=B.s,rings=[];for(let y=y0;y<=y1;y+=.011){const r=B.torso(y,.018);const b0=r.bump;r.bump=a=>b0(a)+scaleAt(a,y,s,pal.metal,pal.dark).b;r.cf=a=>lin(scaleAt(a,y,s,pal.metal,pal.dark).c);rings.push(r);}
 R.addS(F6.loft(R,rings,{N:68,thick:0}),'metal');R.addS(F6.trimRing(R,B.torso(y1,.03),.009*s,pal.trim),'gold');R.addS(F6.trimRing(R,B.torso(y0,.03),.009*s,pal.trim),'gold');}
function scaleLimb(R,B,kind,sd,u0,u1,pal,off=.014){const s=B.s,rings=[];for(let u=u0;u<=u1;u+=.011){const r=kind==='leg'?B.leg(sd,u,off):B.arm(sd,u,off);const b0=r.bump||(()=>0);r.bump=a=>b0(a)+scaleAt(a,u,s,pal.metal,pal.dark,.024,22).b;r.cf=a=>lin(scaleAt(a,u,s,pal.metal,pal.dark,.024,22).c);rings.push(r);}
 R.addS(F6.loft(R,rings,{N:40}),'metal');}
// 15/12/2026: IDENTIDADE POR CLASSE (docs/DIRECAO-ARTE-REFERENCIAS.md): cada linhagem tinge o couro/metal e tem acabamento próprio
// Guerreiro laca vermelha + bronze · Mago índigo + ouro · Invocador jade/pele + osso · Arqueira musgo + cobre
const CLS_PAL={guardiao:{c1:'#8e2c24',d1:'#2c1210',tr:'#c8923e',gem:'#ff7a3a'},feiticeira:{c1:'#3a3f86',d1:'#171a3a',tr:'#e8c860',gem:'#9fd8ff'},domador:{c1:'#3c6a52',d1:'#1c3326',tr:'#e6dcc0',gem:'#5dffa0'},cacadora:{c1:'#56683a',d1:'#232b16',tr:'#c47a3e',gem:'#c2ef8c'}};
const mixHex=(a,b,k)=>'#'+new T.Color(a).lerp(new T.Color(b),k).getHexString();
function pal4(t,rar,ref,cls){const P=Object.assign({},TIER[t]);const K=CLS_PAL[cls];if(K){if(t===1){P.metal=K.c1;P.dark=K.d1;}else if(t<4){P.metal=mixHex(P.metal,K.c1,.22);P.dark=mixHex(P.dark,K.d1,.3);}if(t<4)P.trim=K.tr;P.gem=K.gem;}if(ref)P.metal='#'+shade(P.metal,1+.025*Math.min(8,ref)).getHexString();P.orn=t>=4?3:t-1;if(rar>=2)P.gem=['#9fd8ff','#5dffa0','#6ad0ff','#ff6a3a'][rar];P.leather=t===1?P.metal:'#4a3020';P.cloth='#2a2a30';P.gold='#e0b84a';return P;}

/* ---- peças por slot ---- */
const GEAR={};
GEAR.armadura=function(R,B,cls,t,rar,C,ref){const p=pal4(t,rar,ref,cls),s=B.s,mage=cls==='feiticeira',light=cls==='cacadora'||cls==='domador';
 if(t===1){PC.jerkin(R,B,p.metal,shade(p.metal,.55));PC.strap(R,B,p.dark,1);if(!mage)PC.pauldron(R,B,Object.assign({},p,{metal:shade(p.metal,1.1),trim:p.trim}),1,{size:light?.95:1.1,lames:2});if(!mage&&!light)PC.pauldron(R,B,Object.assign({},p,{metal:shade(p.metal,1.1),trim:p.trim}),-1,{size:1.1,lames:2});}
 else if(t===2){scaleTorso(R,B,p,.99,1.585);PC.gorget(R,B,p);}
 else{PC.cuirass(R,B,p);PC.gorget(R,B,p);}
 if(t>=2){const big=(cls==='guardiao'?[0,0,1.2,1.45,1.8,2]:[0,0,1.05,1.2,1.45,1.6])[t];const sides=light&&t<3?[1]:[1,-1];if(!mage)for(const sd of sides)PC.pauldron(R,B,p,sd,{size:big*(light&&sd<0?.85:1),lames:t+1,crest:t>=4&&cls==='guardiao',spikes:t===4&&cls!=='cacadora',wing:false,tier:t});
  if(mage)R.addS(F6.shellTorso(R,B,1.42,1.625,{off:.05,offY:y=>.04*sstep(1.6,1.42,y),step:.03,N:24,thick:.004,cf:(a,y)=>y<1.445?col(p.trim):shade(C.top,lerp(.8,1.15,(y-1.42)/.2))}),'cloth');}
 // v9.9b: ARMADURA SEGMENTADA (referência do dono: peitoral grande em 2 lobos unidos + 3 faixas largas sobrepostas no abdômen, como músculos em placa)
 if(t>=3&&!mage){const ch=R.wp('chest');
  // peitoral: dois lobos grandes, quase colados no centro (sulco fino)
  for(const sd of [-1,1]){const r=B.torso(1.4,.02+.004*t);R.add('chest',G.sph(.092*s,20,14),'metal',shade(p.metal,1.15),sd*.05*s,r.c.y-ch.y,r.c.z+r.rzF-ch.z-.004*s,0,sd*.12,0,1.08,.85,.42);}
  // abdômen: 3 faixas largas (lames) que se sobrepõem de cima para baixo, cada uma abaulada com borda clara e sombra embaixo
  [[1.255,1.325],[1.17,1.245],[1.085,1.16]].forEach(([y0,y1],i)=>{R.addS(F6.shellTorso(R,B,y0,y1,{off:.022+.006*i+.003*t,offY:y=>.008*Math.sin((y-y0)/(y1-y0)*Math.PI),step:.012,N:28,a0:.25,a1:Math.PI-.25,thick:.006,cf:(a,y)=>shade(p.metal,lerp(.72,1.22,(y-y0)/(y1-y0))*(.86+.18*Math.sin(a)))}),'metal');
   R.addS(F6.trimRing(R,B.torso(y0,.026+.006*i+.003*t),.0045*s,p.trim,.3,Math.PI-.3,18),'gold');});}
 if(cls==='domador')PC.furMantle(R,B,'#6a4a2a');
 C.top=t===1?shade(C.top,.9):C.top;};
GEAR.calca=function(R,B,cls,t,rar,C,ref){const p=pal4(t,rar,ref,cls),s=B.s;C.pants=t===1?p.metal:shade(p.dark,1.3);
 if(cls==='feiticeira'){R.addS(F6.skirt(R,B,1.0,.62,{off:.06,flare:.2,n:6,a0:HALF-.55,a1:HALF+.55,follow:.4,thick:.005,cf:(a,tt)=>tt>.88?col(p.trim):shade(p.metal,lerp(1.15,.7,tt))}),t===1?'leather':'metal');return;}
 if(t===1){C.pants='#3d3631';/* 11/12/2026: calça de pano escura + coxote de couro só na frente, preso por duas tiras com fivela */
  for(const sd of [1,-1]){R.addS(F6.shellLeg(R,B,sd,.05,.36,{off:.016,step:.025,N:18,a0:.3,a1:Math.PI-.3,thick:.005,cf:(a,u)=>{if(Math.abs(u-.07)<.012||Math.abs(u-.34)<.01)return shade(p.metal,.6);if(Math.abs(u-.085)<.005&&Math.sin(a*40)>.2)return shade(p.metal,1.5);return shade(p.metal,lerp(1.1,.82,u/.36));}}),'leather');
   for(const u of [.13,.28]){R.addS(F6.trimRing(R,B.leg(sd,u,.022),.0075*s,shade(p.metal,.55)),'leather');const lp=R.wp('thigh.'+(sd>0?'L':'R')),q=V3();F6.ringPt(B.leg(sd,u,.03),{N:new T.Vector3(1,0,0),F:new T.Vector3(0,0,1)},sd>0?.15:Math.PI-.15,0,q);R.add('thigh.'+(sd>0?'L':'R'),G.box(.022*s,.024*s,.008*s),'gold','#b08a4a',q.x-lp.x,q.y-lp.y,q.z-lp.z);}}
  PC.stripSkirt(R,B,p.metal,8,.8,'leather');return;}
 if(t===2){for(const sd of [1,-1]){scaleLimb(R,B,'leg',sd,.02,.38,p);R.addS(F6.shellLeg(R,B,sd,.39,.53,{off:.024,step:.02,a0:.35,a1:Math.PI-.35,thick:.005,cf:(a,u)=>shade(p.metal,1.1)}),'metal');}PC.tassets(R,B,p,{cloth:C.top});return;}
 for(const sd of [1,-1]){R.addS(F6.shellLeg(R,B,sd,.04,.37,{off:.012,step:.03,a0:-.5,a1:Math.PI+.5,thick:.005,cf:(a,u)=>shade(p.metal,lerp(1.1,.8,u/.37))}),t===4?'gold':'metal');
  R.addS(F6.shellLeg(R,B,sd,.39,.53,{off:.022,offU:u=>.01*gauss(u,.46,.04),step:.02,a0:.35,a1:Math.PI-.35,thick:.005,cf:(a,u)=>shade(p.metal,1.15-.3*Math.abs(u-.46)/.07)}),t===4?'gold':'metal');}
 PC.tassets(R,B,p,{cloth:C.top});};
GEAR.luvas=function(R,B,cls,t,rar,C,ref){const p=pal4(t,rar,ref,cls);C.gloves=t===1?p.metal:p.dark;
 for(const sd of [1,-1]){if(t===1)PC.vambrace(R,B,Object.assign({},p,{leather:p.metal}),sd,'leather');else if(t===2){scaleLimb(R,B,'arm',sd,.34,.54,p,.012);R.addS(F6.trimRing(R,B.arm(sd,.55,.03),.007*B.s,p.trim),'gold');}else PC.vambrace(R,B,p,sd);}};
GEAR.botas=function(R,B,cls,t,rar,C,ref){const p=pal4(t,rar,ref,cls);C.boots=t===1?p.metal:p.dark;C.bootTop=.58;
 for(const sd of [1,-1]){if(t===1){PC.boots(R,B,sd,shade(p.metal,.85),.58,shade(p.metal,1.2));/* 11/12/2026: dobra clara no cano + faixas enroladas na canela */
   for(const u of [.66,.72,.78])R.addS(F6.trimRing(R,B.leg(sd,u,.017),.006*B.s,shade(p.metal,.5),0,Math.PI*2,20),'leather');continue;}
  if(t===2)scaleLimb(R,B,'leg',sd,.54,.85,p,.016);else R.addS(F6.shellLeg(R,B,sd,.53,.86,{off:.015,offU:u=>.012*sstep(.6,.53,u),step:.03,thick:.005,cf:(a,u)=>shade(p.metal,lerp(1.12,.7,(u-.53)/.33)*(.85+.2*Math.max(0,Math.sin(a))))}),t===4?'gold':'metal');
  R.addS(F6.trimRing(R,B.leg(sd,.535,.03),.006*B.s,p.trim,.2,Math.PI-.2,16),'gold');F6.foot(R,sd,lin(p.metal),null,{scale:1.1,kind:t===4?'gold':'metal'});}};
// elmo é resolvido pelo look (F6.helm), com a paleta do tier
// brilho por peça: +9 contornos emissivos; +10 a +15 filamentos em espiral com cores alternadas
function refGlow(R,B,sl,ref){if(ref<9)return;const s=B.s,c=E.REFINE.color(ref),cols=['#71e5ff','#c76cff','#ff6ca8','#ffd56d'];
 const rings=sl==='armadura'?[B.torso(1.59,.034),B.torso(.995,.036)]:sl==='calca'?[B.leg(1,.37,.03),B.leg(-1,.37,.03)]:sl==='luvas'?[B.arm(1,.555,.036),B.arm(-1,.555,.036),B.arm(1,.34,.03),B.arm(-1,.34,.03)]:[B.leg(1,.54,.034),B.leg(-1,.54,.034)];
 rings.forEach(r=>R.addS(F6.trimRing(R,r,.007*s,c),'glow',c));
 if(ref>=10){const spiral=(fn,a0,n,k)=>{const pts=[];for(let i=0;i<=n;i++){const u=i/n;const r=fn(u);const p=new T.Vector3();F6.ringPt(r,{N:new T.Vector3(1,0,0),F:new T.Vector3(0,0,1)},a0+u*Math.PI*2*k,0,p);pts.push({p,w:r.w||r.wv&&r.wv(0)});}return pts;};
  const nfil=Math.min(4,ref-9);for(let f=0;f<nfil;f++){const col2=cols[f%4],a0=f*Math.PI/2;let pts;
   if(sl==='armadura')pts=spiral(u=>B.torso(1.02+u*.55,.05),a0,40,1.5);else if(sl==='luvas')pts=spiral(u=>B.arm(f%2?1:-1,.33+u*.22,.045),a0,24,1.2);else pts=spiral(u=>B.leg(f%2?1:-1,(sl==='calca'?.05:.55)+u*.3,.045),a0,24,1.2);
   R.addS(F6.tube(R,pts,.0045*s,{N:4}),'glow',col2);}}}
F6.applyGear=function(R,B,L,C){const g=L.gear||{};const cls=L.cls||'guardiao';for(const sl of ['armadura','calca','luvas','botas']){const x=g[sl];if(x&&x.t&&GEAR[sl]){GEAR[sl](R,B,cls,x.t,x.rar|0,C,x.ref|0);refGlow(R,B,sl,x.ref|0);}}};

/* ---- traje-base por classe (o que fica por baixo do equipamento) ---- */
const OUT=F6.OUT;
OUT.base8=function(R,B,L,pal){const cls=L.cls,top=L.top||'#3a4a6a',pants=L.pants||'#2a2a30';const C={skin:L.skin,top,sleeve:'long',sl:shade(top,.85),pants,boots:'#3a2a1a',bootTop:.7,vneck:L.sex==='f'};
 if(cls==='feiticeira'){PC.robe(R,B,top,pants,'#e0b84a',{len:.1,sash:'#4a2a1a'});for(const sd of [1,-1])PC.bellSleeve(R,B,sd,top,'#e0b84a');}
 else if(cls==='domador'){C.bare=true;C.sleeve='none';C.top=L.skin;PC.belt(R,B,'#3a2414','#d8b24a',1.0);}
 else{R.addS(F6.skirt(R,B,1.0,.74,{off:.02,flare:.08,n:5,follow:.7,folds:10,tear:.035,tearN:24,tearSeed:9,stitch:.8,cf:(a,t)=>shade(top,lerp(.95,.65,t))}),'cloth');PC.belt(R,B,'#3a2414','#b08a4a',1.0);if(cls==='cacadora'){C.sleeve='mid';}}
 if(((L.body&&L.body.armT)||0)>=2&&cls!=='feiticeira')C.sleeve='none'; // v9.9: braços fortes ficam à mostra (estilo WYD)
 // 11/12/2026: ROUPA DE AVENTUREIRO (visual de quem ainda não tem armadura): túnica com gola em V e costuras, cachecol,
 // bandoleira, cinto com bolsas, faixas de pano nos antebraços e nas canelas. Some por baixo quando há armadura/luvas/botas.
 const g=L.gear||{};
 if(cls!=='feiticeira'&&cls!=='domador'&&!g.armadura){const s=B.s,tc=shade(top,.92),dk=shade(top,.5),scarf=L.scarf||'#8e2b22';
  R.addS(F6.shellTorso(R,B,.98,1.6,{off:.012,step:.022,N:34,thick:.004,cf:(a,y)=>{const fa=Math.abs(a-HALF);
    if(fa<.5*sstep(1.3,1.6,y)&&y>1.3)return shade(top,.4);/* abertura da gola em V */
    if(Math.abs(fa-.5*sstep(1.3,1.6,y))<.03&&y>1.3)return shade(top,1.35);/* debrum da gola */
    if(Math.abs(y-1.38)<.006&&Math.sin(a*50)>.25)return shade(top,1.4);/* pesponto do peito */
    if(Math.abs(Math.abs(Math.cos(a))-.93)<.012)return dk;/* costura lateral */
    return shade(tc,(.85+.2*sstep(1.0,1.5,y))*(1+.05*Math.sin(a*11+y*7)));}}),'cloth');
  {const rings=[];for(let i=0;i<=4;i++){const t=i/4;const r=B.neckR(t*.5,.03+(1-t)*.03);r.cf=a=>lin(shade(scarf,lerp(.75,1.15,t)*(1+.08*Math.sin(a*6+t*4))));rings.push(r);}R.addS(F6.loft(R,rings,{N:18}),'cloth');}
  if(!g.luvas)for(const sd of [1,-1])for(const u of [.36,.41,.46,.51])R.addS(F6.trimRing(R,B.arm(sd,u,.008),.0085*s,shade('#d8c8a8',lerp(1,.8,(u-.36)/.15))),'cloth');
  if(!g.botas)for(const sd of [1,-1])for(const u of [.6,.65,.7])R.addS(F6.trimRing(R,B.leg(sd,u,.014),.0075*s,'#cbb894'),'cloth');
  PC.strap(R,B,'#4a3020',1);
  {const hp=R.wp('hips');for(const sd of [1,-1]){const r=B.torso(1.0,.04),q=new T.Vector3();F6.ringPt(r,{N:new T.Vector3(1,0,0),F:new T.Vector3(0,0,1)},HALF+sd*1.15,0,q);
    R.add('hips',G.box(.06*s,.07*s,.035*s),'leather','#5a3a22',q.x-hp.x,q.y-hp.y-.03*s,q.z-hp.z,0,sd*-1.15+HALF*0,0);R.add('hips',G.box(.064*s,.025*s,.04*s),'leather','#3e2716',q.x-hp.x,q.y-hp.y+.005*s,q.z-hp.z,0,0,0);
    R.add('hips',G.sph(.007*s,6,4),'gold','#c9a24a',q.x-hp.x,q.y-hp.y-.005*s,q.z-hp.z+.02*s);}}}
 F6.applyGear(R,B,L,C);classMark(R,B,cls,L);return C;};
// 15/12/2026: uma peça de silhueta por classe, legível a 50 px de altura na tela (regra do guia de arte)
function classMark(R,B,cls,L){const s=B.s,ch=R.wp('chest'),rb=B.torso(1.42,.02),by=rb.c.y-ch.y,bz=rb.c.z-rb.rzB-ch.z;
 if(cls==='guardiao'){/* sashimono: haste e estandarte de laca vermelha com borda de bronze e emblema */
  const fl=L.bannerC||'#a3262a',br='#c8923e',x=-.045*s,top=by+.86*s,z=bz-.05*s;
  R.add('chest',G.cyl(.011*s,.013*s,1.0*s,8),'leather','#2a1a12',x,by+.36*s,z);
  R.add('chest',G.sph(.022*s,10,8),'gold',br,x,top+.02*s,z);
  R.add('chest',G.cyl(.008*s,.008*s,.22*s,6),'leather','#2a1a12',x-.1*s,top-.035*s,z,0,0,HALF);
  R.add('chest',G.box(.2*s,.4*s,.012*s),'gold',br,x-.1*s,top-.24*s,z-.006*s);
  R.add('chest',G.box(.176*s,.376*s,.016*s),'cloth',fl,x-.1*s,top-.24*s,z-.006*s);
  R.add('chest',G.cyl(.042*s,.042*s,.02*s,18),'gold','#e8c060',x-.1*s,top-.2*s,z-.016*s,HALF,0,0);
  for(const k of [-1,1])R.add('chest',G.cone(.022*s,.06*s,4),'cloth',fl,x-.1*s+k*.06*s,top-.47*s,z-.006*s,Math.PI,0,0);}
 else if(cls==='cacadora'){/* aljava diagonal de couro, boca virada para o ombro direito, com flechas de pena cobre/creme */
  const rz=-.55,dx=-Math.sin(rz),dy=Math.cos(rz),ax=.05*s,ay=by+.04*s,az=bz-.055*s;
  R.add('chest',G.cyl(.05*s,.04*s,.5*s,12),'leather','#5a3a22',ax,ay,az,0,0,rz);
  R.add('chest',G.tor(.051*s,.008*s,6,16),'gold','#c47a3e',ax+dx*.24*s,ay+dy*.24*s,az,HALF,0,rz);
  for(let i=0;i<5;i++){const u=.3*s,ox=(i-2)*.018*s,oz=-(i%2)*.014*s;
   R.add('chest',G.cyl(.004*s,.004*s,.14*s,5),'leather','#d8c49a',ax+dx*u+ox,ay+dy*u,az+oz,0,0,rz);
   R.add('chest',G.cone(.02*s,.075*s,3),'cloth',i%2?'#e8dcc0':'#c45a32',ax+dx*(u+.08*s)+ox,ay+dy*(u+.08*s),az+oz,0,0,rz);}}
 else if(cls==='domador'){/* manto de pele com presas de osso nos ombros */
  if(!(L.gear&&L.gear.armadura))PC.furMantle(R,B,L.furC||'#6a4a2a');
  const sh=B.torso(1.58,.06);
  for(const sd of [1,-1]){R.add('chest',G.cone(.026*s,.15*s,7),'gold','#ece2c8',sd*sh.rx*.9,sh.c.y-ch.y+.07*s,sh.c.z-ch.z-.01*s,0,0,-sd*.45);
   R.add('chest',G.cone(.018*s,.1*s,7),'gold','#ece2c8',sd*sh.rx*.62,sh.c.y-ch.y+.06*s,sh.c.z-ch.z-.04*s,-.3,0,-sd*.25);}}
 else if(cls==='feiticeira'){/* faixa de runas pendendo da cintura e orbe-amuleto no peito */
  const rf=B.torso(1.0,.06),hp=R.wp('hips'),fz=rf.c.z+rf.rzF-hp.z;
  R.add('hips',G.box(.07*s,.34*s,.008*s),'cloth','#e8dcc0',0,rf.c.y-hp.y-.17*s,fz+.006*s);
  for(let i=0;i<3;i++)R.add('hips',G.box(.05*s,.012*s,.01*s),'gold','#e8c860',0,rf.c.y-hp.y-.06*s-i*.09*s,fz+.012*s);
  const pf=B.torso(1.45,.04);R.add('chest',G.sph(.03*s,14,10),'gem','#9fd8ff',0,pf.c.y-ch.y,pf.c.z+pf.rzF-ch.z+.02*s);}}

/* ---- herói: substitui o invólucro da v7 (esferas e caixas presas ao corpo) ---- */
function wrapP(o,h){const mixer=new T.AnimationMixer(o.root);const acts={};o.clips.forEach(c=>{const a=mixer.clipAction(c);acts[c.name]=a;if(c.name==='Atacar'||c.name==='Morrer'||c.name==='Dano'){a.setLoop(T.LoopOnce);a.clampWhenFinished=true;}});
 const mats=[];o.root.traverse(q=>{if(q.isMesh){q.castShadow=true;q.frustumCulled=false;(Array.isArray(q.material)?q.material:[q.material]).forEach(m=>{if(m.emissive)m.userData.e0=m.emissive.clone();mats.push(m);});}});return {nb:1,root:o.root,mixer,acts,mats,h,cur:null,lt:null};}
const SL=['arma','armadura','elmo','calca','luvas','botas','escudo','amuleto','anel','cabeca','costas'];
E.gearSig=eq=>'a'+E.heroArmT()+'|'+SL.map(k=>{const x=eq&&eq[k];return x?k+':'+x.nome+':'+(x.tier||1)+':'+(x.refine||0)+':'+x.rar:''}).join(';');
// v9.9: tamanho do personagem — CONSTITUIÇÃO em 10 degraus (cada 100 = +10%, 1000 = +100%: o dobro da altura) × TIER da armadura (T4 = +7,5%)
// v9.9: 5 tamanhos de braço pela FORÇA (0:<150 · 1:<350 · 2:<600 · 3:<850 · 4:≥850); os maiores com músculos definidos, veias e rachaduras de energia
E.heroArmT=()=>{const s=E.HERO_STR||0;return s>=850?4:s>=600?3:s>=350?2:s>=150?1:0;};
E.heroSizeK=eq=>{const con=E.HERO_CON||0,cl=Math.min(10,Math.floor(con/100));const a=eq&&eq.armadura,tr=a?Math.max(1,Math.min(5,a.tier||1)):1;return (1+.1*cl)*(1+.025*(tr-1));};
E.buildHero=function(CH){const L=CH.isLook?CH:E.heroLook(CH,CH.equip);const cls=L.cls||CH.cls||'guardiao';const eq=CH.equip||{};
 const L6=E.heroLook6(L,cls,L.rar6|0);L6.cls=cls;L6.outfit='base8';L6.gear={};
 for(const sl of ['armadura','calca','luvas','botas','elmo']){const x=eq[sl];if(x)L6.gear[sl]={t:clamp(x.tier||1,1,5),rar:x.rar|0,ref:x.refine|0};}
 // v9: arma e escudo vêm do item equipado (família por classe, forma por tier, brilho por refino)
 delete L6.wpn;delete L6.wpnL;L6.shield=0;L6.dual=0;
 const wi=eq.arma;if(wi){const t=clamp(wi.tier||E.G8.tierFor(wi.lv||1,wi.rar|0),1,5),fam=WFAM[cls]||WFAM.guardiao;const nm=({machado:'machado',varinha:'cetro',besta:'besta',cajado:'cajado',arco:'arco',garras:'garras'})[wi.wtype]||fam.v[t-1];
  if(cls==='cacadora')L6.wpnL=nm;else L6.wpn=nm;if(cls==='domador')L6.dual=1;
  L6.steel=['#b08a5a','#cfd6dc','#dfe6ee','#ffe08a','#bfffe0'][t-1];L6.gold=t>=4?'#ffd56d':'#c9a24a';
  L6.weaponC=E.REFINE.color(wi.refine|0)||fam.glow[Math.min(3,wi.rar|0)];}
 const si=eq.escudo;if(si&&(cls==='guardiao'||cls==='feiticeira')){const t=clamp(si.tier||E.G8.tierFor(si.lv||1,si.rar|0),1,5);L6.shield=1;L6.shieldC=['#6a3424','#7d8287','#565a62','#c9962e','#1c5a3c'][t-1];if(!L6.weaponC||!wi)L6.weaponC=E.REFINE.color(si.refine|0)||'#55d8ff';}
 const he=L6.gear.elmo;if(he){L6.helm=HELM[cls][he.t-1];const p=pal4(he.t,he.rar,0,cls);L6.pal=Object.assign({},L6.pal||{},{metal:p.metal,trim:p.trim,gem:p.gem});L6.rar=p.orn;L6.hatC=p.metal;L6.plumeC='#c23a2a';L6.hornCol=he.t===5?'#ffd25a':he.t===4?'#fff0b0':'#efe2c4';}
 else{L6.helm=HAT6[L.hat]||(cls==='feiticeira'?'chapeu':'');if(!HAT6[L.hat]&&cls==='feiticeira')L6.hatC='#2e3478';L6.rar=0;}
 {const aT=CH.armT!=null?CH.armT:E.heroArmT();L6.body=Object.assign({},L6.body||{},{armT:aT,arm:(L6.body&&L6.body.arm||1)*[1,1.1,1.22,1.36,1.52][aT],leg:(L6.body&&L6.body.leg||1)*[1,1.06,1.14,1.24,1.34][aT],ms:Math.max((L6.body&&L6.body.ms)||1.05,[1.05,1.2,1.4,1.65,1.9][aT])});}
 const o=F6.build(L6);const h=L6.h||2;const P=wrapP(o,h);P.look=L;P.hero=1;
const hr=eq.elmo&&(eq.elmo.refine|0)>=9?E.REFINE.color(eq.elmo.refine):null;if(hr){const hd=P.root.getObjectByName('head');if(hd){const ring=new T.Mesh(new T.TorusGeometry(.15*h/2,.006*h,6,28),new T.MeshBasicMaterial({color:hr}));ring.rotation.x=HALF;ring.position.set(0,.14*h/2,0);hd.add(ring);}}
 E.addInkOutline&&E.addInkOutline(P.root,(E.LEVE?.0045:.0055)*h);
 P.sig=E.lookSig(L)+'|'+E.gearSig(eq);return P;};
// v9.9: CONTORNO DE TINTA (linhas negras estilo WYD/anime) — casca invertida, segue o esqueleto; dá profundidade e separa as camadas da armadura
E.addInkOutline=function(root,th){th*=(E.CONTORNO!=null?E.CONTORNO:.1);/* rework 13/12: contorno 90% mais fino a pedido (E.CONTORNO=1 volta ao antigo) */if(th<.0002)return;const list=[];root.traverse(o=>{if(o.isMesh&&!o.userData.ink&&o.geometry&&o.geometry.attributes.normal){const m=Array.isArray(o.material)?o.material[0]:o.material;if(!m||m.transparent||m.blending===T.AdditiveBlending||/glow|eye|skin_face|face/.test(m.name||''))return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();if(o.geometry.boundingSphere.radius<.05)return;list.push(o);}});
 list.forEach(o=>{const sk=!!o.isSkinnedMesh;const hw=!!o.geometry.attributes.inkW;const mat=new T.MeshBasicMaterial({color:0x050403,side:T.BackSide,skinning:sk});mat.onBeforeCompile=sh=>{sh.vertexShader=(hw?'attribute float inkW;\n':'')+sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=vec3(position)+normalize(normal)*'+th.toFixed(4)+(hw?'*inkW':'')+';');};mat.customProgramCacheKey=()=>'ink'+(hw?'w':'')+th.toFixed(4);
  let ol;if(sk){ol=new T.SkinnedMesh(o.geometry,mat);ol.bind(o.skeleton,o.bindMatrix);}else ol=new T.Mesh(o.geometry,mat);ol.userData.ink=1;ol.frustumCulled=false;ol.castShadow=false;
  if(sk){o.parent.add(ol);ol.position.copy(o.position);ol.quaternion.copy(o.quaternion);ol.scale.copy(o.scale);}else o.add(ol);});};
const WFAM={guardiao:{v:['espada','espada','espadao','espadao','espadao'],glow:['#9fd8ff','#5dffa0','#6ad0ff','#ffb04a']},feiticeira:{v:['cajado','cajado','cajado','cajado','cajado'],glow:['#c17aff','#7aff9a','#6ad0ff','#ff7a2a']},domador:{v:['garras','garras','garras','garras','garras'],glow:['#ff7652','#7aff9a','#6ad0ff','#ffd56d']},cacadora:{v:['arco','arco','arco','arco','arco'],glow:['#79ef8c','#7aff9a','#6ad0ff','#ffd56d']}};
const HAT6={kdate:'elmo_crista',plume:'elmo_pluma',turban:'turbante',griothat:'chapeu',crown:'coroa',fez:'fez',geles:'turbante',headdress:'cocar',conical:'conico',circlet:'diadema',hornhelm:'elmo_chifres',wizard:'chapeu_mago',spikehelm:'elmo_pontudo',onimask:'mascara'};
})();
