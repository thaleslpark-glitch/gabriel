// Expansão RPG · E1: regras das cartas e do bestiário (sem tela; a tela fica em 53)
(function(g){
const R=g.RPG,T=R.CARTAS;
const classe=d=>d.chefe?'chefe':d.el?'elite':'comum',cache={};
R.classeDe=classe;
// carta de uma espécie: sempre a mesma para o mesmo id
R.carta=id=>{
 if(cache[id])return cache[id];const d=R.jogo&&R.jogo.MT[id];if(!d)return null;
 const alvo=(id+' '+(d.n||'')).toLowerCase(),f=T.FAMILIAS.find(x=>x.re.test(alvo)),q=classe(d),k=T.FORCA[q]*(1+Math.min(150,d.lv||1)/150*.8);
 const c={id,n:'Carta de '+String(d.n||id),fam:f,classe:q,lv:d.lv||1,pas:f.p,pv:T.PASSIVA[f.p].v*k};
 if(q!=='comum'){const e=T.ESPECIAL[f.e];c.esp=f.e;c.ev=Math.min(e.teto,e.v*(q==='chefe'?1.7:1)*(1+Math.min(150,c.lv)/150*.5));}
 c.enc=c.esp?T.ESPECIAL[c.esp].enc:T.PASSIVA[c.pas].enc;
 return cache[id]=c;};
R.textoCarta=c=>{const p=['+'+R.pc(c.pv)+' '+T.PASSIVA[c.pas].t];if(c.esp)p.push(T.ESPECIAL[c.esp].n+': '+T.ESPECIAL[c.esp].t(c.ev));return p;};
// ---- encaixes: comum 0, mágico 1, raro 2, único 3
const EQUIPAVEL=new Set([].concat(...Object.values(T.ENCAIXE)));
R.furos=it=>!it||it.vis||it.kind||!EQUIPAVEL.has(it.slot)?0:Math.max(0,Math.min(3,it.rar||0));
R.cabe=(c,it)=>!!c&&R.furos(it)>(it.cartas||[]).length&&T.ENCAIXE[c.enc].includes(it.slot)&&!(it.cartas||[]).includes(c.id);
R.encaixar=(id,it)=>{const s=R.estado,c=R.carta(id);if(!(s.cartas[id]>0)||!R.cabe(c,it))return false;s.cartas[id]--;if(!s.cartas[id])delete s.cartas[id];it.cartas=(it.cartas||[]).concat(id);R.refaz();return true;};
R.custoRetirar=id=>{const c=R.carta(id);return c?60+c.lv*20:60;};
R.retirar=(i,it)=>{const J=R.jogo,id=(it.cartas||[])[i];if(!id)return false;const p=R.custoRetirar(id);if(J.S.ouro<p)return false;J.S.ouro-=p;it.cartas=it.cartas.filter((_,n)=>n!==i);if(!it.cartas.length)delete it.cartas;R.guardar(id);R.refaz();return true;};
R.guardar=(id,n=1)=>{R.estado.cartas[id]=(R.estado.cartas[id]||0)+n;};
R.refaz=()=>{soma=null;R.jogo.derive&&R.jogo.derive();R.jogo.doSave&&R.jogo.doSave();};
// ---- soma do que está vestido (recalculada a cada derive)
let soma=null;
R.somar=equip=>{const p={},e={};for(const k in T.PASSIVA)p[k]=0;
 for(const it of Object.values(equip||{}))if(it)for(const id of (it.cartas||[]).slice(0,R.furos(it))){const c=R.carta(id);if(!c)continue;p[c.pas]+=c.pv;if(c.esp)e[c.esp]=Math.max(e[c.esp]||0,c.ev);}
 for(const k in p)p[k]=Math.min(T.PASSIVA[k].teto,p[k]);return{p,e};};
R.bonusCartas=()=>soma||(soma=R.somar(R.jogo.S.equip));
R.on('inicio',()=>{soma=null;for(const k in cache)delete cache[k];golpes=0;cascaAte=cascaPronta=0;});
R.on('derivar',(D,t)=>{soma=null;const{p}=R.bonusCartas();D.attack=Math.round(D.attack*(1+p.dano)*(1+p.principal*.5));D.maxhp=Math.round(D.maxhp*(1+p.vida));D.maxmp=Math.round(D.maxmp*(1+p.mana));D.crit=D.crit>0?D.crit+p.critico:0;D.evade=Math.min(.4,D.evade+p.esquiva);D.aspd=Math.min(2,D.aspd*(1+p.ritmo));D.armor=Math.min(.65,D.armor+p.defesa);});
// ---- combate
let golpes=0,cascaAte=0,cascaPronta=0;const agora=()=>performance.now()/1000;
const especie=m=>{const J=R.jogo,id=m&&m.sp&&m.sp.t;return id&&J.MT[id]?id:null;};R.especieDe=especie;
R.on('dano',(m,o)=>{if(o.by&&o.by!=='p'||o.raw||o.dot)return 1;const{e}=R.bonusCartas(),b=R.estado.best[especie(m)],v=m.hp/Math.max(1,m.max);let k=1+(b?T.DANO_ESPECIE[b.m]||0:0);if(e.cacador&&v>=.999)k+=e.cacador;if(e.executor&&v<.3)k+=e.executor;return k;});
R.on('golpe',(m,dano,o)=>{if(o.by&&o.by!=='p'||o.raw||o.dot||o.rpg)return;const J=R.jogo,{e}=R.bonusCartas(),S=J.S;
 if(e.sede)S.hp=Math.min(J.D().maxhp,S.hp+Math.max(1,dano*e.sede));
 if(e.sopro&&Math.random()<e.sopro){m.burn=Math.max(m.burn||0,3);m.burnDps=Math.max(m.burnDps||0,J.D().attack*.06);}
 if(e.geada&&Math.random()<e.geada)m.slow=Math.max(m.slow||0,2);
 if(e.arco&&++golpes>=5){golpes=0;J.ring(S.pos,3.2,0xffd27a,.35);J.hitArea(S.pos,3.2,e.arco,{rpg:1,mature:false});}});
R.on('recebe',src=>{const{e}=R.bonusCartas();if(!e.casca)return 1;const J=R.jogo,t=agora();if(t>cascaPronta&&J.S.hp<J.D().maxhp*.3){cascaAte=t+4;cascaPronta=t+30;J.ftext(J.S.pos,'Pele de pedra!','#d8cbb0');}return t<cascaAte?1-e.casca:1;});
R.on('ferido',(src,dano)=>{const{e}=R.bonusCartas();if(e.espinhos&&src&&src.d&&!src.dead&&!src.dot)R.jogo.hitMon(src,0,{raw:Math.max(1,dano*e.espinhos),by:'p',mature:false,rpg:1});});
R.on('ouro',()=>1+R.bonusCartas().p.ouro);
// ---- bestiário
R.registro=id=>R.estado.best[id]||(R.estado.best[id]={k:0,s:0,m:0});
R.sorteia=(id,rnd=Math.random)=>{const q=T.SORTE[classe(R.jogo.MT[id])],b=R.registro(id);b.s++;if(b.s>=q.n||rnd()<q.p){b.s=0;R.guardar(id);return true;}return false;};
R.abater=(id,onde,rnd)=>{const J=R.jogo,d=J.MT[id],q=classe(d),b=R.registro(id),r={carta:false,marco:0};b.k++;if(onde)b.r=onde;
 while(b.m<3&&b.k>=T.MARCOS[q][b.m]){J.S.poeiras=(J.S.poeiras||0)+T.PREMIO[q][b.m];b.m++;r.marco=b.m;}
 if(J.S.lvl>=T.NIVEL_CARTAS)r.carta=R.sorteia(id,rnd);return r;};
const MARCO=['','revelada','+3% de dano contra ela','+5% de dano contra ela'];
R.on('abate',m=>{const id=especie(m);if(!id)return;const J=R.jogo,S=J.S,e=R.bonusCartas().e,r=R.abater(id,m.dungeonId?'Masmorra':S.region);
 if(e.folego)S.mp=Math.min(J.D().maxmp,S.mp+J.D().maxmp*e.folego);
 if(S.lvl>=T.NIVEL_BESTIARIO&&r.marco)J.log('Bestiário: '+J.MT[id].n+' · '+MARCO[r.marco]+' (U)','#9fe0ff');
 if(r.carta){const c=R.carta(id);J.ftext(m.pos,'CARTA!','#ffe08a','crit');J.ring(m.pos,2.4,0xffd84a,.9);J.log('✦ '+c.n+' encontrada! Abra as Cartas (U) para encaixar.','#ffd84a');J.doSave();}});
// vender uma peça nunca leva as cartas junto
R.on('vende',it=>{for(const id of it&&it.cartas||[])R.guardar(id);if(it)delete it.cartas;});
})(typeof window!=='undefined'?window:globalThis);
