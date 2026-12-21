// Expansão RPG · aba Ofícios: materiais, receitas, conjuntos e desmonte
(function(){
const R=window.RPG,O=R.OFICIOS,V={of:'ferreiro',ab:{}},esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),num=n=>n.toLocaleString('pt-BR');
const css=document.createElement('style');css.textContent=`
#pRpg .o-mat{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px;font-size:12px}#pRpg .o-mat span{padding:2px 7px;border:1px solid #6d4a2c;border-radius:9px;background:#0005}#pRpg .o-mat span.r{border-color:#ffb13d;color:#ffe0a0}
#pRpg .o-tit{margin:10px 0 6px;font-weight:700;color:#ffe08a;font-size:14px}#pRpg .o-ver{padding:4px 10px;font-size:12px;cursor:pointer;margin:0 0 8px}#pRpg .o-conj{position:relative;padding-right:120px!important}#pRpg .o-conj button{position:absolute;right:8px;top:8px;padding:5px 10px;font-size:12px;cursor:pointer}
#pRpg .o-rec{display:grid;grid-template-columns:1fr auto;gap:3px 10px;align-items:center;border:1px solid #6d4a2c;border-radius:7px;padding:7px 9px;margin-bottom:6px;background:#0005;font-size:13px}
#pRpg .o-rec small{color:#cbb994}#pRpg .o-rec small i{font-style:normal;color:#ff9a7a}#pRpg .o-rec button{padding:6px 12px;cursor:pointer;grid-row:1/3;grid-column:2}
#pRpg .o-conj{border-left:4px solid var(--c);padding:6px 10px;margin:10px 0 6px;background:#0004;font-size:13px;line-height:1.4}#pRpg .o-conj b{color:var(--c)}#pRpg .o-conj small{display:block;color:#cbb994}#pRpg .o-conj small.on{color:#b8f0a0}`;document.head.appendChild(css);
const nome=k=>k[0]==='@'?R.carta(k.slice(1)).n:O.MAT[k].n,tenho=k=>k[0]==='@'?R.estado.cartas[k.slice(1)]||0:R.mat()[k]||0;
const vezes=(b,um,varios)=>b.n>1?'A cada '+b.n+' '+varios:'A cada '+um,QUANDO={golpe:b=>vezes(b,'golpe','golpes'),ferido:b=>vezes(b,'golpe recebido','golpes recebidos'),abate:b=>vezes(b,'abate','abates'),habilidade:b=>vezes(b,'habilidade usada','habilidades usadas')};
const EST={sangrando:'faz o alvo sangrar',envenenado:'envenena o alvo',marcado:'marca o alvo'},seg=v=>String(v).replace('.',',')+' s';
const FAZ={onda:b=>'solta uma onda em volta'+(b.el?' de '+R.ELEMENTOS.N[b.el].n.toLowerCase():''),cura:b=>'cura '+R.pc(b.v)+' da vida',mana:b=>'devolve '+R.pc(b.v)+' da mana',escudo:b=>'ganha escudo por '+seg(b.v),recarga:b=>'todas as recargas caem '+seg(b.v),gelo:b=>'congela quem está perto por '+seg(b.v),estado:b=>EST[b.v],espalha:()=>'espalha os estados do alvo para os vizinhos',ouro:b=>'+'+R.pc(b.v)+' de ouro dos monstros',coleta:()=>'+1 material em cada coleta',sorte:b=>'+'+R.pc(b.v)+' de chance de material'};
R.textoBonus=b=>b.q==='sempre'?FAZ[b.faz](b):QUANDO[b.q](b)+', '+FAZ[b.faz](b);
const conjHTML=(c,q)=>{const x=O.CONJ[c],n=R.conjuntos(R.jogo.S.equip)[c]||0;return`<div class="o-conj" style="--c:${x.cor}"><b>${x.n}</b> · ${esc(x.estilo)} · vestindo ${n} de 5${[2,4,5].map(p=>`<small class="${n>=p?'on':''}">${p} peças: ${esc(R.textoBonus(x.b[p]))}</small>`).join('')}${q?`<button data-of="q:${c}">${V.ab[c]?'Esconder':'Ver '+q+' peça'+(q>1?'s':'')}</button>`:''}</div>`;};
const recHTML=k=>{const r=O.REC[k],m=R.podeCriar(k),q=Object.entries(r.mat).map(([a,n])=>{const t=tenho(a),s=`${esc(nome(a))} ${t}/${n}`;return t<n?`<i>${s}</i>`:s;}).join(' · ');
 return`<div class="o-rec"><span>${esc(r.n)}${r.da.q>1?' ×'+r.da.q:''}</span><small>${q} · ${num(r.ouro)} de ouro</small><button data-oc="${k}" ${m?'disabled':''}>${m||'Criar'}</button></div>`;};
R.abaOficina=S=>{if(S.lvl<O.NIVEL)return`<p class="r-dica">Os ofícios abrem no nível ${O.NIVEL}. Os monstros passam a deixar materiais, e aparecem ervas, minérios e cardumes no mapa.</p>`;
 const of=R.of(V.of),mt=Object.entries(R.mat()).filter(([k,n])=>n>0&&O.MAT[k]);let h=`<div class="r-fam">${Object.entries(O.LISTA).map(([k,x])=>`<button data-of="${k}" class="${V.of===k?'on':''}">${x.n} · nível ${R.of(k).l}</button>`).join('')}<button data-of="desmontar" class="${V.of==='desmontar'?'on':''}">Desmontar</button></div><div class="c-rol">`;
 h+=`<button class="o-ver" data-of="m:">${V.mats?'Esconder materiais':'Meus materiais ('+mt.length+')'}</button>`;if(V.mats||!mt.length)h+=`<div class="o-mat">${mt.length?mt.map(([k,n])=>`<span class="${O.MAT[k].raro?'r':''}">${O.MAT[k].n} ${n}</span>`).join(''):'Sem materiais ainda: derrote monstros, passe por ervas e minérios, ou pare perto de um cardume na margem.'}</div>`;
 if(V.of==='desmontar'){const L=S.itens.map((it,i)=>[it,i]).filter(([it])=>it&&it.slot&&!it.vis&&!it.kind);return h+`<p class="r-dica">Desmontar destrói a peça da mochila e devolve minério. As cartas e gemas dela voltam para você.</p>`+(L.map(([it,i])=>`<div class="o-rec"><span>${esc(it.nome)}</span><small>nível ${it.lv||1}${it.refine?' · refino +'+it.refine:''}</small><button data-od="${i}" data-nome="${esc(it.nome)}">${V.certo===i?'Confirmar':'Desmontar'}</button></div>`).join('')||'<p class="r-dica">Nenhuma peça na mochila.</p>')+'</div>';}
 h+=of.l<O.MAX?`<div class="r-barra"><i style="width:${of.x/O.xp(of.l)*100}%"></i></div><p class="r-dica">${O.LISTA[V.of].d} · ${Math.floor(of.x)} de ${O.xp(of.l)} para o nível ${of.l+1}</p>`:`<p class="r-dica">${O.LISTA[V.of].d} · nível máximo</p>`;
 const ks=Object.keys(O.REC).filter(k=>O.REC[k].of===V.of);
 // o que já dá para criar vem primeiro; o resto mostra só o que falta
 const da=ks.filter(k=>!R.podeCriar(k)),resto=ks.filter(k=>R.podeCriar(k)),ve=R.conjuntos(S.equip);h+=`<div class="o-tit">${da.length?'Dá para criar agora ('+da.length+')':'Ainda falta material para criar algo aqui'}</div>`+da.sort((a,b)=>O.REC[a].nv-O.REC[b].nv).map(recHTML).join('');
 if(V.of==='ferreiro'){h+='<div class="o-tit">Conjuntos</div>';for(const c of Object.keys(O.CONJ).sort((a,b)=>(ve[b]||0)-(ve[a]||0))){const L=resto.filter(k=>O.REC[k].da.conj===c);h+=conjHTML(c,L.length)+(V.ab[c]?L.map(recHTML).join(''):'');}}
 else if(resto.length)h+='<div class="o-tit">Outras receitas</div>'+resto.sort((a,b)=>O.REC[a].nv-O.REC[b].nv).map(recHTML).join('');
 return h+'</div>';};
R.cliqueOficina=D=>{const J=R.jogo;
 if(D.of==='m:')V.mats=!V.mats;else if(D.of&&D.of.slice(0,2)==='q:'){const c=D.of.slice(2);V.ab[c]=!V.ab[c];}
 else if(D.of){V.of=O.LISTA[D.of]||D.of==='desmontar'?D.of:'ferreiro';V.certo=null;}
 else if(D.oc){if(R.criar(D.oc))J.log('Criado: '+O.REC[D.oc].n+'.','#ffd84a');}
 else if(D.od!==undefined){const i=+D.od,it=J.S.itens[i];if(!it||it.nome!==D.nome){V.certo=null;return;}if(V.certo!==i){V.certo=i;return;}V.certo=null;if(R.desmontar(it))J.log(it.nome+' virou material.','#d8e8b0');}};
// dica do inventário: de que conjunto é a peça
const dica=R.dica;R.dica=it=>{const x=it&&O.CONJ[it.conj];if(!x)return dica(it);const n=R.conjuntos(R.jogo.S.equip)[it.conj]||0;return dica(it)+`<div style="color:${x.cor}">Conjunto: ${x.n} (${n}/5)</div>`+[2,4,5].map(p=>`<div style="font-size:12px;opacity:${n>=p?1:.6}">${p} peças: ${esc(R.textoBonus(x.b[p]))}</div>`).join('');};
})();
