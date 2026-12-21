// Expansão RPG · Cidade viva 1: regras da forja (refino seguro e ousado, têmpera, confiança, encomenda, resgate do anão). Sem tela.
(function(g){
const R=g.RPG,F=R.FORJA,O=R.OFICIOS,ob=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},int=v=>Math.max(0,Math.floor(+v)||0);
const REF=()=>(g.ENGINE||g.E||{}).REFINE||{max:15,cost:r=>r<3?1:r<6?3:r<9?5:10,mult:r=>1+.055*r};
R.hoje=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5);};
// save: rpg.forja {p confiança, c carvão, dia, cred encomendas guardadas, enc pedido aberto, feitas, mestre dia do golpe, anao, vistos}
R.forja=()=>{const s=R.estado,f=s.forja=ob(s.forja);f.p=int(f.p);f.c=int(f.c);f.feitas=int(f.feitas);f.cred=Math.min(F.GUARDA,int(f.cred));f.dia=int(f.dia);return f;};
R.patamar=()=>{const p=R.forja().p;let i=0;while(i+1<F.PATAMAR.length&&p>=F.PATAMAR[i+1].p)i++;return i;};
R.confia=n=>{const a=R.patamar();R.forja().p+=n;const b=R.patamar();if(b>a)R.jogo.log('O ferreiro confia mais em você: '+F.PATAMAR[b].n+'! '+F.PATAMAR[b].g+'.','#ffd84a');return b>a;};
// a marca da peça fica na própria peça: {f falhas seguidas, t {marco: têmpera}}
const marca=it=>{const x=ob(it&&it.forja);return{f:int(x.f),t:ob(x.t)};},grava=(it,m)=>{if(m.f||Object.keys(m.t).length)it.forja=m;else delete it.forja;};
R.falhasDe=it=>marca(it).f;
const meu=it=>{const S=R.jogo.S;return S.itens.includes(it)||Object.values(S.equip).includes(it);};
R.mestrePronto=()=>R.patamar()>=4&&R.forja().mestre!==R.hoje();
// tudo o que a tela mostra antes de confirmar sai daqui, e é o mesmo que a forja usa
R.conta=(it,modo,o={})=>{const C=REF(),de=int(it&&it.refine),base=C.cost(de),x={de,para:de+1,po:Math.ceil(base*F.SEGURO),lag:de>=9?1:0,chance:1,carvao:0,nao:''};
 if(modo==='ousado'){const U=F.OUSADO,p=R.patamar();x.para=de+2;x.po=base;x.chance=(de>=9?U.iniAlto:U.ini)+U.falha*marca(it).f+(p>=1?.05:0)+(p>=3?.05:0);if(o.carvao){x.carvao=1;x.chance+=U.carvao;}x.chance=Math.round(Math.min(U.max,x.chance)*100)/100;if(o.mestre&&R.mestrePronto()){x.chance=1;x.mestre=1;x.carvao=0;}
  if(x.para>=10)x.lag=1;}   // dois níveis que passam do +9 pedem a Lágrima
 const S=R.jogo.S;x.nao=!it||!it.slot||!meu(it)||it.kind?'escolha uma peça':de>=C.max?'já está no máximo':x.para>C.max?'só cabe mais 1 nível':(S.poeiras||0)<x.po?'falta pó':(S.lagrimas||0)<x.lag?'falta Lágrima':R.forja().c<x.carvao?'falta carvão':'';return x;};
R.forjar=(it,modo,o={},rnd=Math.random)=>{const x=R.conta(it,modo,o);if(x.nao)return null;const J=R.jogo,S=J.S,f=R.forja(),m=marca(it);
 S.poeiras-=x.po;if(x.lag)S.lagrimas-=x.lag;f.c-=x.carvao;if(x.mestre)f.mestre=R.hoje();
 const ok=x.mestre||x.chance>=1||rnd()<x.chance;if(ok){it.refine=x.para;m.f=0;}else m.f++;grava(it,m);
 R.confia(F.PONTOS[modo==='ousado'?'ousado':'seguro']);contaPedido('refino');J.derive();if(ok&&J.refinou)J.refinou(it);J.doSave();return Object.assign(x,{ok});};
// ---- têmpera
R.temperasDe=it=>F.TEMPERA[F.GRUPO[it&&it.slot]]||null;
R.tempera=(it,mc)=>{const T=R.temperasDe(it),k=marca(it).t[mc];return T&&Object.prototype.hasOwnProperty.call(T[mc],k)?k:null;};
R.custoTroca=(it,mc)=>R.tempera(it,mc)?Math.round(F.TROCA[mc]*(R.patamar()>=3?.5:1)):0;
R.podeTemperar=(it,mc,k)=>{const T=R.temperasDe(it);if(!T||!meu(it)||it.vis||!T[mc]||!Object.prototype.hasOwnProperty.call(T[mc],k))return'não serve';if(int(it.refine)<mc)return'abre no +'+mc;if(R.tempera(it,mc)===k)return'já é esta';if(R.jogo.S.ouro<R.custoTroca(it,mc))return'falta ouro';return'';};
R.temperar=(it,mc,k)=>{if(R.podeTemperar(it,mc,k))return false;const J=R.jogo,m=marca(it),nova=!R.tempera(it,mc);J.S.ouro-=R.custoTroca(it,mc);m.t=Object.assign({},m.t,{[mc]:k});grava(it,m);if(nova)R.confia(F.PONTOS.tempera);J.derive();J.doSave();return true;};
// a peça com marco aberto e sem escolha avisa na tela
R.faltaTempera=it=>it&&!it.vis&&R.temperasDe(it)?F.MARCOS.filter(mc=>int(it.refine)>=mc&&!R.tempera(it,mc)):[];
// gatilhos que entram junto com os conjuntos (js/59); a mesma têmpera em duas peças conta uma vez
R.gatilhos=(R.gatilhos||[]).concat(eq=>{const v={};for(const it of Object.values(eq||{}))if(it&&!it.vis&&it.forja)for(const mc of F.MARCOS){const k=int(it.refine)>=mc&&R.tempera(it,mc);if(k){const b=R.temperasDe(it)[mc][k],id='t:'+F.GRUPO[it.slot]+k;v[id]=Object.assign({k:id},b,{n:b.n||1});}}return Object.values(v);});
// ---- receitas da forja
const tem=(k,n)=>(R.mat()[k]||0)>=n;
R.podeReceita=k=>{const r=F.RECEITA[k];if(!r)return'não existe';if(R.patamar()<r.pat)return F.PATAMAR[r.pat].n;if(R.jogo.S.ouro<r.ouro)return'falta ouro';if(R.forja().c<(r.carvao||0))return'falta carvão';return Object.entries(r.mat).every(([m,n])=>tem(m,n))?'':'falta material';};
const gasta=mat=>{const b=R.mat();for(const[m,n]of Object.entries(mat)){b[m]-=n;if(!(b[m]>0))delete b[m];}};
R.receita=k=>{if(R.podeReceita(k))return false;const r=F.RECEITA[k],J=R.jogo,S=J.S;S.ouro-=r.ouro;gasta(r.mat);R.forja().c-=r.carvao||0;if(r.da.po)S.poeiras=(S.poeiras||0)+r.da.po;if(r.da.lag)S.lagrimas=(S.lagrimas||0)+r.da.lag;R.confia(F.PONTOS.receita);J.doSave();return true;};
// ---- encomenda do dia: some nunca, acumula até 3
const sorteia=dia=>{const S=R.jogo.S,f=R.forja();let s=(dia*7919+f.feitas*104729+S.lvl*31)>>>0;const rnd=n=>{s=(s*1664525+1013904223)>>>0;return Math.floor(s/4294967296*n);};
 const op=['abate','refino'];if(S.lvl>=O.NIVEL)op.push('minerio','familia','familia');const t=op[rnd(op.length)],e={t,c:0,n:F.PEDIDO[t].n(S.lvl)};
 if(t==='minerio')e.m=O.id(O.COLETA.minerio[O.FAIXA(S.lvl)]);
 if(t==='familia'){const MT=R.jogo.MT||{},L=new Set();for(const p of(R.jogo.spawns&&R.jogo.spawns())||[]){const d=MT[p.t],c=d&&!d.chefe&&d.lv<=S.lvl+2&&d.lv>=S.lvl-25&&R.carta(p.t);if(c)L.add(c.fam.id);}const q=[...L].sort();if(!q.length)return{t:'abate',c:0,n:F.PEDIDO.abate.n(S.lvl)};e.m=O.id(O.FAMILIA[q[rnd(q.length)]][0]);}
 return e;};
R.encomenda=()=>{const f=R.forja(),h=R.hoje();if(!f.dia){f.dia=h;f.cred=1;}else if(h>f.dia){f.cred=Math.min(F.GUARDA,f.cred+h-f.dia);f.dia=h;f.troca=0;}
 let e=f.enc;if(e&&(!F.PEDIDO[e.t]||!(e.n>0)||(e.m&&!O.MAT[e.m])))e=f.enc=null;if(!e&&f.cred>0){e=f.enc=sorteia(h);f.cred--;}return e||null;};
R.trocaEncomenda=()=>{const f=R.forja();if(!R.encomenda()||f.troca)return false;f.troca=1;const a=JSON.stringify(f.enc);for(let i=1;i<9;i++){f.enc=sorteia(R.hoje()+i*37);if(JSON.stringify(f.enc)!==a)break;}R.jogo.doSave();return true;};
R.andou=e=>e.m?Math.min(e.n,R.mat()[e.m]||0):Math.min(e.n,int(e.c));
const contaPedido=t=>{const e=R.forja().enc;if(e&&e.t===t&&e.c<e.n&&++e.c>=e.n)R.jogo.log('Encomenda do ferreiro pronta: volte à forja para receber.','#ffd84a');};
R.entrega=()=>{const J=R.jogo,S=J.S,f=R.forja(),e=R.encomenda();if(!e||R.andou(e)<e.n)return null;if(e.m)gasta({[e.m]:e.n});const P=F.PREMIO,d={carvao:P.carvao+((f.feitas+1)%5===0?2:0),po:P.po,ouro:P.ouro(S.lvl)};f.c+=d.carvao;S.poeiras=(S.poeiras||0)+d.po;S.ouro+=d.ouro;f.feitas++;f.enc=null;R.confia(F.PONTOS.encomenda);J.doSave();return d;};
// ---- resgate do anão: derrubar o Ogro Rei basta; quem já tinha feito a caçada entra com ele resgatado
R.resgata=()=>{const f=R.forja();if(f.anao)return false;f.anao=1;f.anaoNovo=1;R.confia(F.PONTOS.anao);R.emit('anao');return true;};
R.on('inicio',J=>{const b=R.estado.best&&R.estado.best.g_ogro;if(!ob(R.estado.forja).anao&&((b&&b.k>0)||(J.ogro&&J.ogro())))R.resgata();});
R.on('abate',m=>{contaPedido('abate');if(R.especieDe(m)==='g_ogro'&&R.resgata()){R.jogo.log('O ferreiro anão Bruk está livre! Ele voltou para a forja de Jade.','#ffd84a');R.jogo.doSave();}});
const CJ=Object.keys(O.CONJ),pode=R.podeCriar;
R.podeCriar=k=>{const r=O.REC[k],m=pode(k);return r&&r.da.conj&&CJ.indexOf(r.da.conj)>=F.CONJ_ANAO&&!R.forja().anao?'resgate o anão':m;};
// ---- o que ele diz ao abrir: primeiro o que acabou de acontecer, depois a história do patamar
R.falaForja=()=>{const f=R.forja(),S=R.jogo.S,p=R.patamar(),L=[];if(f.anaoNovo){f.anaoNovo=0;return F.ANAO;}
 const todas=[...Object.values(S.equip),...S.itens].filter(Boolean),mx=Math.max(0,...todas.map(x=>int(x.refine))),sem=todas.find(x=>R.faltaTempera(x).length),e=f.enc,fora=f.visto?R.hoje()-f.visto:0;f.visto=R.hoje();
 if(fora>=3)return'Quanto tempo! O fogo ficou aceso. Sua encomenda também está guardada.';
 if(e&&R.andou(e)>=e.n)return'Isso aí é a minha encomenda? Deixa eu ver!';
 if(sem)L.push('Essa peça já aguenta uma têmpera. Escolha bem: é ela que dá o temperamento do metal.');
 if(mx>=15)L.push('+15... Já vi reis com menos que isso na cintura.');else if(mx>=10)L.push('Está vendo a seiva correndo no metal? Daqui para cima, cada martelada conta.');else if(mx>=9)L.push('+9! O próximo passo pede uma Lágrima da Árvore. Respire fundo.');
 L.push(p>=4&&!f.anao?F.HIST4:F.HIST[p]);return L[int(f.fala=(int(f.fala)+1))%L.length];};
})(typeof window!=='undefined'?window:globalThis);
