// Expansão RPG · tela (tecla U): Cartas e Bestiário. Só monta quando o painel abre.
(function(){
const R=window.RPG,T=R.CARTAS,V={aba:'cartas',peca:null,fam:''};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// emblema de cada família (traço único, desenhado em código)
const EMB={lodo:'M12 4c5 6 7 9 7 12a7 7 0 0 1-14 0c0-3 2-6 7-12z',fera:'M5 4l4 5h6l4-5 1 9-4 7h-8l-4-7zM9 13h1M14 13h1',morto:'M12 3a8 8 0 0 0-5 14v4h10v-4a8 8 0 0 0-5-14zM9 11h1M14 11h1M11 16h2',demonio:'M4 3c0 5 3 5 4 6h8c1-1 4-1 4-6M7 9c-1 7 2 12 5 12s6-5 5-12M9 13l2 1M15 13l-2 1',fogo:'M12 3c1 5 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-6 2 1 3 2 3 4 2-3 1-6 1-10z',gelo:'M12 2v20M3 7l18 10M21 7L3 17M9 4l3 3 3-3M9 20l3-3 3 3',dragao:'M3 18c5 0 5-8 10-8 3 0 4-3 4-6l4 4c0 8-6 13-12 13zM14 8h1',gigante:'M6 21V10l3-6h6l3 6v11h-4v-6h-4v6zM9 10h1M14 10h1',horda:'M5 21L17 9M14 4c4-1 7 2 6 6-2 0-3 0-4-2s-2-2-2-4zM8 14l3 3',magia:'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z',gente:'M12 3l8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6zM12 7v10M8 11h8'};
const emb=f=>`<svg viewBox="0 0 24 24" class="r-emb"><path d="${EMB[f]||EMB.gente}"/></svg>`;
const SN={arma:'Arma',armadura:'Armadura',elmo:'Elmo',calca:'Calça',luvas:'Luvas',botas:'Botas',escudo:'Escudo',anel:'Anel',amuleto:'Amuleto'};
const css=document.createElement('style');css.textContent=`
#pRpg{width:min(760px,calc(100vw - 20px))!important}
#pRpg .r-top{display:flex;align-items:center;gap:8px;margin-bottom:8px}#pRpg .r-top h3{margin:0;flex:1}
#pRpg button.r-aba{padding:7px 14px;cursor:pointer;opacity:.62}#pRpg button.r-aba.on{opacity:1;outline:2px solid #ffd97a}
#pRpg .r-dica{color:#d9c8a6;font-size:13px;margin:4px 0 8px;line-height:1.35}
#pRpg .r-2{display:grid;grid-template-columns:minmax(210px,1fr) 1.35fr;gap:12px}@media(max-width:620px){#pRpg .r-2{grid-template-columns:1fr}}
#pRpg .r-peca{display:flex;align-items:center;gap:6px;padding:6px 8px;border:1px solid #6d4a2c;border-radius:6px;margin-bottom:5px;background:#0006;cursor:pointer;font-size:13px}
#pRpg .r-peca.on{border-color:#ffd97a;background:#5a1a1466}#pRpg .r-peca.vazia{opacity:.5;cursor:default}#pRpg .r-peca span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#pRpg i.f{width:13px;height:13px;border:1px solid #d8b066;border-radius:50%;background:#140b08;display:inline-block}#pRpg i.f.c{background:radial-gradient(circle at 35% 30%,#fff3c0,#e6a52e 55%,#8a4a10)}
#pRpg .r-cartas{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:8px;align-content:start;max-height:46vh;overflow:auto;padding:2px}
#pRpg .r-carta{border:2px solid #8c8577;border-radius:8px;padding:8px;background:linear-gradient(160deg,#33231a,#170d0a);font-size:12px;line-height:1.35;display:flex;flex-direction:column;gap:4px}
#pRpg .r-carta.elite{border-color:#58a6ee}#pRpg .r-carta.chefe{border-color:#ffb13d;background:linear-gradient(160deg,#4a2c12,#1b0d08)}
#pRpg .r-carta b{color:#ffe9b0;font-size:13px}#pRpg .r-carta em{font-style:normal;color:#e9dcc0}#pRpg .r-carta small{color:#b9a888}
#pRpg .r-carta button{margin-top:auto;padding:5px 8px;font-size:12px;cursor:pointer}#pRpg button:disabled{opacity:.45;cursor:default}
#pRpg .r-emb{width:22px;height:22px;flex:none;fill:none;stroke:#ffd97a;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#pRpg .r-cab{display:flex;gap:7px;align-items:center}#pRpg .r-desc{filter:grayscale(1);opacity:.5}
#pRpg .r-barra{height:6px;background:#0009;border-radius:3px;overflow:hidden}#pRpg .r-barra i{display:block;height:100%;background:linear-gradient(90deg,#c8321f,#ffc04a)}
#pRpg .r-fam{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px}#pRpg .r-fam button{padding:3px 8px;font-size:12px;cursor:pointer;opacity:.65}#pRpg .r-fam button.on{opacity:1;outline:1px solid #ffd97a}`;
document.head.appendChild(css);
const classeN={comum:'Comum',elite:'Elite',chefe:'Chefe'};
const cartaHTML=(c,extra='',acao='')=>`<div class="r-carta ${c.classe}"><div class="r-cab">${emb(c.fam.id)}<b>${esc(c.n)}</b></div>${R.textoCarta(c).map(t=>`<em>${esc(t)}</em>`).join('')}<small>${classeN[c.classe]} · vai em ${T.NOME_ENCAIXE[c.enc]}${extra}</small>${acao}</div>`;
function abaCartas(S){
 if(S.lvl<T.NIVEL_CARTAS)return`<p class="r-dica">As cartas aparecem no nível ${T.NIVEL_CARTAS}. Até lá, o bestiário já conta os seus abates.</p>`;
 const st=R.estado;if(V.peca&&!S.equip[V.peca])V.peca=null;
 const pecas=Object.keys(SN).map(k=>{const it=S.equip[k],f=R.furos(it),c=it&&it.cartas||[];return it?`<div class="r-peca ${V.peca===k?'on':''} ${f?'':'vazia'}" ${f?`data-rp="${k}"`:''}><b>${SN[k]}</b><span>${esc(it.nome||'')}</span>${f?Array.from({length:f},(_,i)=>`<i class="f ${c[i]?'c':''}"></i>`).join(''):'<small>sem encaixe</small>'}</div>`:'';}).join('')||'<p class="r-dica">Equipe uma peça Mágica, Rara ou Única: ela tem de 1 a 3 encaixes.</p>';
 const it=V.peca&&S.equip[V.peca];let topo='',lista;
 if(it){topo=(it.cartas||[]).map((id,i)=>{const c=R.carta(id);return c?cartaHTML(c,'',`<button data-rt="${i}" ${S.ouro<R.custoRetirar(id)?'disabled':''}>Retirar (${R.custoRetirar(id).toLocaleString('pt-BR')} de ouro)</button>`):'';}).join('');
  lista=Object.keys(st.cartas).map(R.carta).filter(c=>c&&T.ENCAIXE[c.enc].includes(it.slot));}
 else lista=Object.keys(st.cartas).map(R.carta).filter(Boolean);
 const peso={chefe:3,elite:2,comum:1};lista.sort((a,b)=>peso[b.classe]-peso[a.classe]||b.lv-a.lv);
 const L=lista.map(c=>cartaHTML(c,' · você tem '+st.cartas[c.id],it?`<button data-re="${esc(c.id)}" ${R.cabe(c,it)?'':'disabled'}>${(it.cartas||[]).includes(c.id)?'Já está nesta peça':R.cabe(c,it)?'Encaixar':'Sem encaixe livre'}</button>`:'')).join('');
 const s=R.bonusCartas(),res=Object.keys(s.p).filter(k=>s.p[k]>0).map(k=>'+'+R.pc(s.p[k])+' '+T.PASSIVA[k].t+(s.p[k]>=T.PASSIVA[k].teto?' (máximo)':'')).concat(Object.keys(s.e).map(k=>T.ESPECIAL[k].n));
 return`<p class="r-dica">${it?'Escolha a carta para '+SN[V.peca].toLowerCase()+'. Retirar custa ouro e não destrói a carta.':'Clique numa peça com encaixe para colocar ou retirar cartas.'}${res.length?'<br>Ativo agora: '+esc(res.join(' · ')):''}</p><div class="r-2"><div>${pecas}</div><div class="r-cartas">${topo}${L||(topo?'':`<p class="r-dica">Nenhuma carta ${it?'que sirva nesta peça':'ainda'}. Todo monstro pode soltar a sua: o bestiário mostra em quantos abates ela é garantida.</p>`)}</div></div>`;}
let conhecidas=null;
function especies(){if(conhecidas&&conhecidas.J===R.jogo)return conhecidas.L;const MT=R.jogo.MT,E=window.ENGINE||window.E||{},L=new Set();
 for(const s of R.jogo.spawns()||[])if(MT[s.t])L.add(s.t);for(const d of R.jogo.masmorras()||[])for(const k of [...(d.mobs||[]),d.boss])if(MT[k])L.add(k);
 conhecidas={J:R.jogo,L:[...L]};return conhecidas.L;}
function abaBestiario(S){
 if(S.lvl<T.NIVEL_BESTIARIO)return`<p class="r-dica">O bestiário abre no nível ${T.NIVEL_BESTIARIO}.</p>`;
 const MT=R.jogo.MT,st=R.estado.best,todas=[...new Set([...especies(),...Object.keys(st).filter(k=>MT[k])])].map(R.carta).sort((a,b)=>a.lv-b.lv||(a.n<b.n?-1:1)),feitas=todas.filter(c=>st[c.id]&&st[c.id].m>=3).length,vistas=todas.filter(c=>st[c.id]&&st[c.id].k).length;
 const fams=T.FAMILIAS.filter(f=>todas.some(c=>c.fam===f)),L=todas.filter(c=>!V.fam||c.fam.id===V.fam).sort((a,b)=>((st[b.id]||{}).k?1:0)-((st[a.id]||{}).k?1:0));
 return`<p class="r-dica">${vistas} de ${todas.length} criaturas encontradas · ${feitas} completas. Cada marco dá pó de refinação e dano contra a criatura.</p><div class="r-fam"><button data-rf="" class="${V.fam?'':'on'}">Todas</button>${fams.map(f=>`<button data-rf="${f.id}" class="${V.fam===f.id?'on':''}">${f.n}</button>`).join('')}</div><div class="r-cartas">${L.map(c=>{const b=st[c.id]||{k:0,m:0,s:0},d=MT[c.id],M=T.MARCOS[c.classe],q=T.SORTE[c.classe];
  if(!b.k)return`<div class="r-carta r-desc"><div class="r-cab">${emb(c.fam.id)}<b>???</b></div><small>${c.fam.n} · ${classeN[c.classe]} · ainda não enfrentada</small></div>`;
  const alvo=M[Math.min(2,b.m)],onde=b.r?(R.jogo.regiao(b.r)||b.r):'';
  return`<div class="r-carta ${c.classe}"><div class="r-cab">${emb(c.fam.id)}<b>${esc(d.n)}</b></div><small>${c.fam.n} · ${classeN[c.classe]}${onde?' · '+esc(onde):''}</small><div class="r-barra"><i style="width:${Math.min(100,b.k/alvo*100)}%"></i></div><small>${b.k} abates · ${b.m>=3?'completa: +'+R.pc(T.DANO_ESPECIE[3])+' de dano contra ela':'próximo marco em '+alvo}</small>${b.m>=1?R.textoCarta(c).map(t=>`<em>${esc(t)}</em>`).join(''):'<em>Carta: revelada no 1º marco</em>'}${S.lvl>=T.NIVEL_CARTAS?`<small>Carta garantida em até ${Math.max(1,q.n-b.s)} abates</small>`:''}</div>`;}).join('')}</div>`;}
R.tela=el=>{if(!el)return;const S=R.jogo.S,velho=el.querySelector('.r-cartas,.c-rol'),y=velho?velho.scrollTop:0;
 el.innerHTML=`<div class="r-top"><h3>${{cartas:'Cartas',best:'Bestiário',classe:'Classe',of:'Ofícios'}[V.aba]}</h3><button class="r-aba ${V.aba==='cartas'?'on':''}" data-ra="cartas">Cartas</button><button class="r-aba ${V.aba==='best'?'on':''}" data-ra="best">Bestiário</button><button class="r-aba ${V.aba==='classe'?'on':''}" data-ra="classe">Classe</button><button class="r-aba ${V.aba==='of'?'on':''}" data-ra="of">Ofícios</button></div>${V.aba==='cartas'?abaCartas(S):V.aba==='classe'?R.abaClasse(S):V.aba==='of'?R.abaOficina(S):abaBestiario(S)}<button class="x" data-close>Fechar</button>`;
 const n=el.querySelector('.r-cartas,.c-rol');if(n)n.scrollTop=y;
 el.onclick=e=>{const b=e.target.closest('[data-ra],[data-rp],[data-re],[data-rt],[data-rf],[data-cp],[data-ce],[data-cm],[data-cn],[data-cl],[data-of],[data-oc],[data-od]');if(!b||b.disabled)return;const D=b.dataset,it=V.peca&&S.equip[V.peca];
  if(D.ra){V.aba=D.ra;}else if(D.of||D.oc||D.od!==undefined)R.cliqueOficina(D);else if(D.cp||D.ce||D.cm||D.cn||D.cl)R.cliqueClasse(D);else if(D.rp)V.peca=V.peca===D.rp?null:D.rp;else if(D.rf!==undefined)V.fam=D.rf;
  else if(D.re&&it){if(R.encaixar(D.re,it))R.jogo.log('Carta encaixada em '+it.nome+'.','#ffd84a');}
  else if(D.rt!==undefined&&it){if(R.retirar(+D.rt,it))R.jogo.log('Carta retirada e guardada.','#ffd84a');}
  if(D.ra||D.rf!==undefined){const l=el.querySelector('.r-cartas,.c-rol');if(l)l.scrollTop=0;}R.tela(el);};};
R.verAba=k=>{V.aba=k;};
// linha na dica do inventário
R.dica=it=>{const f=R.furos(it);if(!f)return'';const c=(it.cartas||[]).map(R.carta).filter(Boolean);return`<div style="color:#ffd97a">Encaixes: ${c.length}/${f}${c.length?' · '+c.map(x=>esc(x.n)).join(', '):''}</div>`;};
})();
