/* =====================================================================
   FORJA 6 — ARMAS: lâminas extrudadas com bisel, guardas curvas,
   cabos enrolados, runas brilhantes, machados em meia-lua, cajados com orbe.
   Espaço da arma: empunhadura na origem, lâmina para +Y.
   ===================================================================== */
(function(){
'use strict';
const T=THREE,F6=window.F6;const {lerp,lin,col,shade,TAU,sstep}=F6;const G=F6.G;const V=(x,y,z)=>new T.Vector3(x,y,z);
// cada função devolve lista de [geo,kind,cor,matrizLocal]
const W={};F6.W=W;
const M4=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz));
function grip(L,s,len=.16,c='#3a2416'){const out=[[G.cyl(.017*s,.017*s,len*s,8),'leather',c,M4(0,0,0)]];for(let i=0;i<4;i++)out.push([G.tor(.018*s,.004*s,4,10),'leather',shade(c,.7),M4(0,(-len/2+.02+i*(len-.04)/3)*s,0,Math.PI/2)]);return out;}
function guard(s,w,c,curve=.04){const pts=[];for(let i=0;i<=10;i++){const t=i/10*2-1;pts.push(new T.Vector3(t*w*s,Math.abs(t)*Math.abs(t)*curve*s,0));}
 const cv=new T.CatmullRomCurve3(pts);return new T.TubeGeometry(cv,16,.014*s,6,false);}
W.espada=function(L,s,o={}){const len=(o.len||.8),wd=(o.wd||.032),c=L.steel||'#dfe6ee',gl=L.weaponC||'#55d8ff',gold=L.gold||'#e0b84a';
 const sh=[[-wd,0],[wd,0],[wd*.95,len*.7],[wd*.6,len*.93],[0,len],[-wd*.6,len*.93],[-wd*.95,len*.7]];
 const b=F6.blade(sh.map(p=>[p[0]*s,p[1]*s]),.009*s,.006*s);F6.paint(b,v=>shade(c,lerp(.75,1.25,v.y/(len*s))*(Math.abs(v.x)>wd*.6*s?1.18:1)));
 const out=[[b,'metal',c,M4(0,.1*s,0)]];
 out.push([G.box(.006*s,len*.68*s,.0125*s),'glow',gl,M4(0,(.1+len*.36)*s,0)]);
 out.push([guard(s,o.big?.13:.09,gold,o.big?.06:.035),'gold',gold,M4(0,.095*s,0)]);
 for(const sd of [1,-1])out.push([G.oct(.018*s),'gem',gl,M4(sd*(o.big?.13:.09)*s,(.095+(o.big?.06:.035))*s,0)]);
 out.push(...grip(L,s,o.big?.24:.16));out.push([G.sph(.024*s,10,8),'gold',gold,M4(0,-(o.big?.13:.09)*s,0)]);out.push([G.oct(.014*s),'gem',gl,M4(0,-(o.big?.13:.09)*s,.02*s)]);
 if(o.big)out.push([G.oct(.03*s),'gem',gl,M4(0,.12*s,.012*s,0,0,0,1,1.3,.5)]);return out;};
W.espadao=(L,s)=>W.espada(L,s,{len:1.12,wd:.052,big:1});
W.adaga=(L,s)=>W.espada(L,s,{len:.34,wd:.024});
W.machado=function(L,s){const c=L.steel||'#cfd8e0',gl=L.weaponC||'#55d8ff',gold=L.gold||'#e0b84a';const out=[];
 out.push([G.cyl(.02*s,.022*s,1.2*s,8),'wood','#4a3020',M4(0,.3*s,0)]);for(let i=0;i<5;i++)out.push([G.tor(.024*s,.006*s,4,10),'gold',gold,M4(0,(-.2+i*.22)*s,0,Math.PI/2)]);
 // cabeça dupla em meia-lua (estilo MMORPG clássico)
 for(const sd of [1,-1]){const pts=[];for(let i=0;i<=12;i++){const a=lerp(-1.1,1.1,i/12);pts.push([sd*(.05+.26*Math.cos(a))*s,(.82+.22*Math.sin(a))*s]);}
  for(let i=12;i>=0;i--){const a=lerp(-.8,.8,i/12);pts.push([sd*(.05+.12*Math.cos(a))*s,(.82+.12*Math.sin(a))*s]);}
  const b=F6.blade(pts,.014*s,.007*s);F6.paint(b,v=>shade(c,lerp(.7,1.3,Math.abs(v.x)/(.31*s))));out.push([b,'metal',c,M4()]);
  const e=[];for(let i=0;i<=12;i++){const a=lerp(-1.05,1.05,i/12);e.push(V(sd*(.05+.265*Math.cos(a))*s,(.82+.225*Math.sin(a))*s,0));}
  out.push([new T.TubeGeometry(new T.CatmullRomCurve3(e),18,.006*s,4,false),'glow',gl,M4()]);}
 out.push([G.cyl(.05*s,.05*s,.2*s,8),'gold',gold,M4(0,.82*s,0)]);out.push([G.oct(.03*s),'gem',gl,M4(0,.82*s,.03*s,0,0,0,1,1.3,.6)]);out.push([G.cone(.03*s,.14*s,6),'metal',c,M4(0,.99*s,0)]);return out;};
W.cajado=function(L,s){const gl=L.weaponC||'#c17aff',gold=L.gold||'#e0b84a';const out=[];
 const pts=[];for(let i=0;i<=16;i++){const t=i/16;pts.push(V(Math.sin(t*9)*.008*s,(-.55+t*1.55)*s,Math.cos(t*9)*.008*s));}out.push([new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,.02*s,6,false),'wood','#3a2418',M4()]);
 out.push([G.tor(.13*s,.014*s,6,24,Math.PI*1.5),'gold',gold,M4(0,1.08*s,0,0,0,-Math.PI*.25)]);
 out.push([G.ico(.065*s,1),'glow',gl,M4(0,1.08*s,0)]);out.push([G.sph(.1*s,12,8),'glow',gl,M4(0,1.08*s,0,0,0,0,1,1,1)]);
 for(let i=0;i<3;i++){const a=i/3*TAU;out.push([G.oct(.02*s),'gem',gl,M4(Math.cos(a)*.13*s,(1.08+Math.sin(a)*.13)*s,0)]);}
 out.push([G.cone(.03*s,.12*s,6),'gold',gold,M4(0,.94*s,0,Math.PI)]);out.push([G.cone(.018*s,.1*s,6),'metal','#cfd6dc',M4(0,-.6*s,0,Math.PI)]);
 for(let i=0;i<3;i++)out.push([G.tor(.024*s,.006*s,4,10),'gold',gold,M4(0,(.7+i*.06)*s,0,Math.PI/2)]);return out;};
W.cetro=function(L,s){const gl=L.weaponC||'#ffd84a',gold=L.gold||'#e0b84a';return [[G.cyl(.016*s,.02*s,.6*s,8),'gold',gold,M4(0,.15*s,0)],[G.ico(.05*s,1),'glow',gl,M4(0,.5*s,0)],
 ...[0,1,2,3,4].map(i=>{const a=i/5*TAU;return [G.cone(.012*s,.07*s,4),'gold',gold,M4(Math.cos(a)*.05*s,.5*s,Math.sin(a)*.05*s,0,0,0)];})];};
W.arco=function(L,s){const out=[];const pts=[];for(let i=0;i<=20;i++){const t=i/20*2-1;const z=-.12*(1-t*t)+.05*Math.pow(Math.abs(t),6);pts.push(V(0,t*.62*s,z*s));}
 out.push([new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,.016*s,6,false),'wood','#5a3418',M4()]);
 out.push([new T.TubeGeometry(new T.CatmullRomCurve3([pts[0],pts[20]]),2,.003*s,3,false),'cloth','#efe6d4',M4()]);
 out.push([G.cyl(.022*s,.022*s,.14*s,8),'leather','#2a1a10',M4(0,0,-.12*s)]);
 for(const sd of [1,-1])out.push([G.cone(.014*s,.06*s,5),'gold',L.gold||'#e0b84a',M4(0,sd*.6*s,.04*s,sd>0?0:Math.PI)]);return out;};
W.garras=function(L,s){const c=L.steel||'#d8dee6',out=[];for(let i=0;i<3;i++){const pts=[[-.012,0],[.012,0],[.006,.18],[-.02,.24],[-.008,.12]].map(p=>[p[0]*s,p[1]*s]);const b=F6.blade(pts,.006*s,.003*s);
  out.push([b,'metal',c,M4((i-1)*.024*s,.03*s,.03*s,0,Math.PI/2,0)]);}out.push([G.box(.08*s,.04*s,.05*s),'leather','#3a2416',M4(0,0,.01*s)]);return out;};
W.lanca=function(L,s){const c=L.steel||'#dfe6ee',gl=L.weaponC||'#55d8ff';const out=[[G.cyl(.018*s,.018*s,2.0*s,8),'wood','#4a3020',M4(0,.4*s,0)]];
 const b=F6.blade([[-.04,0],[0,-.02],[.04,0],[.03,.18],[0,.3],[-.03,.18]].map(p=>[p[0]*s,p[1]*s]),.01*s,.005*s);out.push([b,'metal',c,M4(0,1.4*s,0)]);
 out.push([G.box(.006*s,.18*s,.012*s),'glow',gl,M4(0,1.5*s,0)]);out.push([G.sph(.04*s,8,6),'cloth','#c23a2a',M4(0,1.38*s,0,0,0,0,1,1.3,1)]);return out;};
W.maca=function(L,s){const c=L.steel||'#b8c0c8',gold=L.gold||'#e0b84a';const out=[[G.cyl(.02*s,.022*s,.75*s,8),'wood','#3a2418',M4(0,.2*s,0)]];
 for(let i=0;i<6;i++){const a=i/6*TAU;const b=F6.blade([[0,0],[.07,.03],[.07,.13],[0,.17]].map(p=>[p[0]*s,p[1]*s]),.012*s,.004*s);out.push([b,'metal',c,M4(0,.5*s,0,0,a,0)]);}
 out.push([G.sph(.04*s,10,8),'gold',gold,M4(0,.6*s,0)]);out.push([G.cone(.025*s,.08*s,6),'metal',c,M4(0,.7*s,0)]);return out;};
W.foice=function(L,s){const gl=L.weaponC||'#7affd0';const out=[[G.cyl(.02*s,.02*s,1.9*s,8),'wood','#2a1e1a',M4(0,.4*s,0)]];
 const pts=[];for(let i=0;i<=14;i++){const a=lerp(0,2.2,i/14);pts.push([(Math.cos(a)*.45-.45)*s,(Math.sin(a)*.25)*s]);}for(let i=14;i>=0;i--){const a=lerp(.1,2.0,i/14);pts.push([(Math.cos(a)*.38-.43)*s,(Math.sin(a)*.17+.02)*s]);}
 const b=F6.blade(pts,.012*s,.004*s);F6.paint(b,v=>shade('#c8d0d8',lerp(.6,1.3,-v.x/(.9*s))));out.push([b,'metal','#c8d0d8',M4(0,1.32*s,0)]);
 out.push([G.ico(.04*s,0),'glow',gl,M4(0,1.34*s,0)]);return out;};
W.escudo=function(L,s){const c=L.shieldC||'#2f6b8a',gold=L.gold||'#e0b84a',gl=L.weaponC||'#55d8ff';const out=[];
 const pts=[[0,-.36],[.2,-.12],[.23,.16],[.16,.27],[0,.3],[-.16,.27],[-.23,.16],[-.2,-.12]].map(p=>[p[0]*s,p[1]*s]);const b=F6.blade(pts,.03*s,.012*s);
 F6.paint(b,v=>{const r=Math.hypot(v.x*1.25,v.y-.0*s)/(.36*s);if(r>.86||Math.abs(v.z)<.012*s&&false)return shade(gold,1.1);return shade(c,lerp(1.2,.7,(.3*s-v.y)/(.66*s)));});out.push([b,'metal',c,M4()]);
 out.push([G.oct(.05*s),'gem',gl,M4(0,.04*s,.03*s,0,0,0,1,1.3,.5)]);out.push([G.tor(.07*s,.012*s,6,20),'gold',gold,M4(0,.04*s,.025*s)]);
 for(let i=0;i<4;i++){const a=i/4*TAU+Math.PI/4;out.push([G.cone(.018*s,.07*s,4),'gold',gold,M4(Math.cos(a)*.11*s,.04*s+Math.sin(a)*.11*s,.03*s,0,0,a-Math.PI/2)]);}return out;};
W.besta=function(L,s){return [[G.box(.05*s,.5*s,.05*s),'wood','#4a3020',M4(0,.15*s,0)],[new T.TorusGeometry(.25*s,.012*s,4,12,Math.PI*.8),'wood','#3a2a1a',M4(0,.36*s,0,0,0,Math.PI*.1)],[G.box(.06*s,.16*s,.12*s),'metal','#5a5a62',M4(0,.2*s,.03*s)]];};
W.frasco=function(L,s){return [[G.sph(.07*s,10,8),'glow',L.weaponC||'#7aff9a',M4(0,.04*s,0)],[G.cyl(.02*s,.025*s,.08*s,8),'eye','#d8e8f0',M4(0,.12*s,0)]];};
// nomes antigos do catálogo → armas novas
F6.WMAP={jian:'espada',katana:'espada',scimitar:'espada',machete:'espada',tanto:'adaga',greatsword:'espadao',magicstaff:'cajado',staff:'cajado',lanternstaff:'cajado',cone:'cetro',
 claw:'garras',yumi:'arco',axe:'machado',maul:'maca',club:'maca',kanabo:'maca',goldclub:'maca',yari:'lanca',longspear:'lanca',iklwa:'lanca',guandao:'lanca',crossbow:'besta',flask:'frasco'};
// encaixe na mão: lâminas apontam à frente e um pouco para baixo; cajados/arcos ficam de pé
F6.attachWeapon=function(R,L,name,side){name=F6.WMAP[name]||name;const fn=W[name];if(!fn)return;const s=R.s,S=side||'R';const hp=R.wp('hand.'+S);
 const up=name==='cajado'||name==='arco'||name==='cetro'||name==='lanca'||name==='foice';
 const base=new T.Matrix4().compose(V(hp.x,hp.y-.075*s,hp.z+.03*s),new T.Quaternion().setFromEuler(new T.Euler(up?.12:Math.PI/2+(name==='machado'||name==='espadao'||name==='maca'?.75:.4),0,0)),V(1,1,1));
 if(name==='escudo'){const fp=R.wp('farm.L');const sd=1;const mm=new T.Matrix4().compose(V(fp.x+.09*s,fp.y-.15*s,fp.z+.02*s),new T.Quaternion().setFromEuler(new T.Euler(0,Math.PI/2-.55,0)),V(1,1,1));
  for(const [g,k,c,m] of fn(L,s))R.addM('farm.L',g,k,c,mm.clone().multiply(m));return;}
 for(const [g,k,c,m] of fn(L,s))R.addM('hand.'+S,g,k,c,base.clone().multiply(m));};
})();
