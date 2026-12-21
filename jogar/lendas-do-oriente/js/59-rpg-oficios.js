// Expansão RPG · E4: regras de material, coleta, criação, gemas e conjuntos (sem tela)
(function(g){
const R=g.RPG,O=R.OFICIOS,T=R.CARTAS,agora=()=>performance.now()/1000,ob=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
// save: rpg.mat {material:n} · rpg.of {ferreiro:{l,x}}
R.mat=()=>{const s=R.estado;return s.mat=ob(s.mat);};
R.of=k=>{const s=R.estado;s.of=ob(s.of);const o=s.of[k]=ob(s.of[k]);o.l=Math.max(1,Math.min(O.MAX,Math.floor(+o.l)||1));o.x=Math.max(0,+o.x||0);return o;};
R.ganhaMat=(id,n=1)=>{if(!O.MAT[id])return 0;const m=R.mat();m[id]=(Math.floor(+m[id])||0)+n;return n;};
R.ganhaOf=(k,x)=>{const o=R.of(k);if(o.l>=O.MAX)return false;o.x+=x;let sobe=false;while(o.l<O.MAX&&o.x>=O.xp(o.l)){o.x-=O.xp(o.l);o.l++;sobe=true;}if(sobe)R.jogo.log(O.LISTA[k].n+' nível '+o.l+'!','#ffd84a');return sobe;};
// ---- gemas entram como cartas: mesmo encaixe, mesmo teto, mesma tela
const base=R.carta;
R.carta=id=>{const m=/^g:(\w+):([0-2])$/.exec(id||'');if(!m)return base(id);const x=O.GEMA[m[1]],i=+m[2];if(!x)return null;const p=T.PASSIVA[x.p];
 return{id,n:x.n+' '+O.GRAU[i],fam:T.FAMILIAS.find(f=>f.id===x.f),classe:['comum','elite','chefe'][i],lv:[12,40,75][i],pas:x.p,pv:p.v*[.8,1.4,2.2][i],enc:p.enc,gema:m[1],el:x.el,grau:i};};
// gema entra em qualquer peça com encaixe; carta segue a regra dela
const cabe=R.cabe;R.cabe=(c,it)=>c&&c.gema?R.furos(it)>(it.cartas||[]).length&&!(it.cartas||[]).some(x=>(R.carta(x)||{}).gema):cabe(c,it);
const txt=R.textoCarta;R.textoCarta=c=>c.gema?txt(c).concat('Na arma: golpe comum vira '+R.ELEMENTOS.N[c.el].n):txt(c);
// elemento do golpe comum: óleo ativo ganha da gema
let oleo=null;
R.infusao=()=>{if(oleo&&oleo.ate>agora())return oleo.el;const a=R.jogo&&R.jogo.S.equip.arma;for(const id of a&&a.cartas||[]){const c=R.carta(id);if(c&&c.gema)return c.el;}return null;};
// ---- materiais dos monstros
R.soltaMat=(m,rnd=Math.random)=>{const id=R.especieDe(m),c=id&&R.carta(id);if(!c||R.nivel()<O.NIVEL)return[];const q=O.SORTE[c.classe],f=O.FAMILIA[c.fam.id],s=conj('sorte'),r=[];
 if(rnd()<q.c*(1+s)){const n=q.n||1;R.ganhaMat(O.id(f[0]),n);r.push([f[0],n]);}if(rnd()<q.r*(1+s)){R.ganhaMat(O.id(f[1]));r.push([f[1],1]);}return r;};
R.coletar=(tipo,lv)=>{const L=O.COLETA[tipo];if(!L||R.nivel()<O.NIVEL)return null;const n=1+(conj('coleta')?1:0),nome=L[O.FAIXA(lv)];R.ganhaMat(O.id(nome),n);return[nome,n];};
// ---- criação
const tem=(k,n)=>k[0]==='@'?(R.estado.cartas[k.slice(1)]||0)>=n:(R.mat()[k]||0)>=n;
R.podeCriar=k=>{const r=O.REC[k],S=R.jogo.S;if(!r)return'não existe';if(S.lvl<O.NIVEL)return'abre no nível '+O.NIVEL;if(R.of(r.of).l<r.nv)return O.LISTA[r.of].n+' nível '+r.nv;if(S.ouro<r.ouro)return'falta ouro';for(const[m,n]of Object.entries(r.mat))if(!tem(m,n))return'falta material';if(r.da.conj&&S.itens.length>=(R.jogo.BAG||40))return'mochila cheia';return'';};
R.criar=k=>{if(R.podeCriar(k))return false;const r=O.REC[k],J=R.jogo,S=J.S,d=r.da;let it=null;
 if(d.conj){it=J.peca(d.slot,S.lvl);if(!it)return false;it.conj=d.conj;it.rar=Math.max(2,it.rar||0);it.nome=O.CONJ[d.conj].n+' ('+O.PECAS[d.slot]+')';}
 S.ouro-=r.ouro;for(const[m,n]of Object.entries(r.mat)){if(m[0]==='@'){const c=R.estado.cartas,i=m.slice(1);c[i]-=n;if(!c[i])delete c[i];}else{const b=R.mat();b[m]-=n;if(!b[m])delete b[m];}}
 if(it)S.itens.push(it);if(d.gema)R.guardar(d.gema);if(d.pot)S.pots[d.pot]=(S.pots[d.pot]||0)+d.q;if(d.po)S.poeiras=(S.poeiras||0)+d.po;if(d.oleo)oleo={el:d.oleo,ate:agora()+O.OLEO_DURA};
 R.ganhaOf(r.of,8+r.nv*6);J.doSave();return true;};
// desmontar devolve parte do material; as cartas voltam para a coleção
R.desmontar=it=>{const J=R.jogo,i=J.S.itens.indexOf(it);if(i<0||!it.slot||it.vis||it.kind)return false;J.S.itens.splice(i,1);R.emit('vende',it);const f=it.conj&&O.CONJ[it.conj];if(f)R.ganhaMat(O.id(O.FAMILIA[f.f][0]),5);R.ganhaMat(O.id(O.COLETA.minerio[O.FAIXA(it.lv||1)]),1+(it.rar||0));J.doSave();return true;};
// ---- conjuntos
let ativos=[],cont={},prox={},ondaProx=0;
// ondas de conjunto e de têmpera dividem a mesma espera: quem chega antes solta, a outra fica guardada para a próxima vez
R.ONDA_ESPERA=6;
R.conjuntos=eq=>{const n={};for(const it of Object.values(eq||{}))if(it&&O.CONJ[it.conj]&&O.PECAS[it.slot])n[it.conj]=(n[it.conj]||0)+1;return n;};
const refaz=()=>{ativos=[];const n=R.conjuntos(R.jogo.S.equip);for(const c in n)for(const p of[2,4,5])if(n[c]>=p)ativos.push(Object.assign({k:c+p},O.CONJ[c].b[p]));for(const fn of R.gatilhos||[])ativos.push(...fn(R.jogo.S.equip));};
function conj(faz){let v=0;for(const a of ativos)if(a.q==='sempre'&&a.faz===faz)v+=a.v;return v;}
const FAZ={
 onda:(a)=>{const J=R.jogo;J.ring(J.S.pos,4.5,a.el?parseInt(R.ELEMENTOS.N[a.el].c.slice(1),16):0xffd27a,.4);J.hitArea(J.S.pos,4.5,a.v,{rpg:1,mature:false,rg:a.el?{el:a.el}:null});},
 cura:a=>{const J=R.jogo;J.S.hp=Math.min(J.D().maxhp,J.S.hp+J.D().maxhp*a.v);},mana:a=>{const J=R.jogo;J.S.mp=Math.min(J.D().maxmp,J.S.mp+J.D().maxmp*a.v);},
 escudo:a=>{const b=R.jogo.S.buffs;b.escudo=Math.max(b.escudo||0,a.v);},recarga:a=>{const c=R.jogo.S.cd;for(let i=0;i<c.length;i++)c[i]=Math.max(0,(c[i]||0)-a.v);},
 gelo:a=>{const J=R.jogo;J.ring(J.S.pos,4,0xa8ecff,.4);for(const q of J.mons||[])if(!q.dead&&Math.hypot(q.pos.x-J.S.pos.x,q.pos.z-J.S.pos.z)<4){const t=q.d.chefe?a.v*.5:a.v;q.frozen=Math.max(q.frozen||0,t);q.slow=Math.max(q.slow||0,t);}},
 estado:(a,m)=>{if(m)R.aplica(m,a.v);},
 espalha:(a,m)=>{if(!m||!m.rpgE)return;for(const q of R.jogo.mons||[])if(q!==m&&!q.dead&&Math.hypot(q.pos.x-m.pos.x,q.pos.z-m.pos.z)<a.v)for(const k in m.rpgE)if(m.rpgE[k]>0)R.aplica(q,k);}};
// cada gatilho tem 2 s de espera: ataque rápido não vira dano infinito
const dispara=(q,m)=>{const t=agora();for(const a of ativos)if(a.q===q){cont[a.k]=(cont[a.k]||0)+1;if(cont[a.k]<a.n||prox[a.k]>t)continue;if(a.faz==='onda'){if(ondaProx>t)continue;ondaProx=t+R.ONDA_ESPERA;}cont[a.k]=0;prox[a.k]=t+(a.n>1?2:.5);FAZ[a.faz](a,m);}};
R.dispara=dispara;
R.on('inicio',()=>{cont={};prox={};ondaProx=0;oleo=null;refaz();});R.on('derivar',refaz);
R.on('golpe',(m,d,o)=>{if(o.by&&o.by!=='p'||o.raw||o.dot||o.rpg)return;dispara('golpe',m);});
R.on('ferido',src=>{if(src&&src.d&&!src.dot)dispara('ferido',src);});
R.on('abate',m=>{dispara('abate',m);if(R.nivel()<O.NIVEL)return;for(const[n,q]of R.soltaMat(m))R.jogo.ftext(m.pos,'+'+q+' '+n,'#d8e8b0');});
R.on('habilidade',()=>dispara('habilidade',R.jogo.S.sel||null));
R.on('ouro',()=>1+conj('ouro'));
// golpe comum com óleo ou gema: ganha o elemento antes da conta do dano
R.on('antes',o=>{if((!o.by||o.by==='p')&&!o.raw&&!o.dot&&!o.rg){const el=R.infusao();if(el)o.rg={el};}});
})(typeof window!=='undefined'?window:globalThis);
