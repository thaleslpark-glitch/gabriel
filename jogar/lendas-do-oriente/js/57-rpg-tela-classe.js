// Expansão RPG · aba Classe: escolha, prova, forma mestra e árvore
(function(){
const R=window.RPG,T=R.CLASSES,esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hex=c=>'#'+c.toString(16).padStart(6,'0'),num=n=>n.toLocaleString('pt-BR');
const NOME={dano:'dano',vida:'vida',defesa:'defesa',critico:'chance de crítico',ritmo:'velocidade de ataque',mana:'mana',esquiva:'esquiva',area:'alcance das habilidades',recarga:'recarga mais rápida',duracao:'duração das habilidades',estado:'dano contínuo',aliado:'dano das feras',controlado:'dano em alvo preso ou lento',longe:'dano de longe',ferido:'dano em alvo com pouca vida',protege:'menos dano recebido',cura:'da vida a cada abate'};
const efe=n=>Object.entries(n[1]).map(([k,v])=>'+'+R.pc(v)+' '+NOME[k]).join(', ');
const css=document.createElement('style');css.textContent=`
#pRpg .c-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:620px){#pRpg .c-2{grid-template-columns:1fr}}
#pRpg .c-op{border:2px solid var(--c);border-radius:8px;padding:10px;background:linear-gradient(160deg,color-mix(in srgb,var(--c) 18%,#1c100c),#140b08);font-size:13px;line-height:1.35;display:flex;flex-direction:column;gap:5px}
#pRpg .c-op h4{margin:0;font-size:16px;color:var(--c)}#pRpg .c-op button{margin-top:auto;padding:7px;cursor:pointer}#pRpg .c-op small{color:#cbb994}
#pRpg .c-rol{max-height:54vh;overflow:auto;padding:2px}
#pRpg .c-arv{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}#pRpg .c-arv.t{margin-top:4px}
#pRpg .c-arv button{padding:6px 5px;font-size:12px;line-height:1.25;cursor:pointer;text-align:center}#pRpg .c-arv button small{display:block;font-weight:400;opacity:.85}
#pRpg .c-arv button.on{outline:2px solid #ffd97a;opacity:1!important}#pRpg .c-esc{display:grid;gap:4px;border:1px dashed #ffd97a88;border-radius:6px;padding:3px}`;document.head.appendChild(css);
const PB=(p,total,txt)=>`<div class="r-barra"><i style="width:${Math.min(100,p/total*100)}%"></i></div><small>${esc(txt)}: ${Math.min(p,total)} de ${total}</small>`;
R.abaClasse=S=>{const J=R.jogo,e=R.esp(),ids=R.opcoes(J.cls),lv=S.lvl,atual=R.espec();
 if(lv<T.NIVEL)return`<p class="r-dica">No nível ${T.NIVEL} você escolhe um caminho para a sua classe. Conheça os dois:</p><div class="c-rol c-2">${ids.map(id=>cartao(id,'')).join('')}</div>`;
 let h='<div class="c-rol">';
 h+=`<p class="r-dica">${atual?'Você é <b style="color:'+hex(atual.cor)+'">'+atual.n+(e.mestra[e.id]?' (forma mestra)':'')+'</b>. Dá para mudar por ouro; a árvore de cada caminho fica guardada.':'Escolha um caminho e vença a prova dele. A outra prova continua disponível depois.'}</p><div class="c-2">`;
 for(const id of ids){const x=T.ESP[id],p=e.prova&&e.prova.id===id?e.prova:null;let b;
  if(p)b=p.mestra?PB(p.n,3,'Derrote 3 chefes'):PB(p.n,x.prova.n,x.prova.d);
  else if(e.id===id)b=e.mestra[id]?'<small>Forma mestra alcançada</small>':lv>=T.MESTRA?`<button data-cm="1" ${e.prova?'disabled':''}>Prova da forma mestra: derrotar 3 chefes</button>`:`<small>Forma mestra no nível ${T.MESTRA}</small>`;
  else if(e.feitas[id]){const c=T.trocar(lv);b=`<button data-ce="${id}" ${e.id&&S.ouro<c?'disabled':''}>${e.id?'Mudar para este ('+num(c)+' de ouro)':'Escolher'}</button>`;}
  else b=`<button data-cp="${id}">Começar a prova: ${esc(x.prova.d.toLowerCase())}</button>`;
  h+=cartao(id,b);}
 h+='</div>';
 if(atual){const n=R.nos(),c=Math.round(T.trocar(lv)/2);h+=`<p class="r-dica" style="margin-top:10px"><b>Árvore</b> · ${Math.max(0,R.pontos()-R.gastos())} ponto(s) livre(s) · ganha 1 a cada ${T.A_CADA} níveis ${R.gastos()?`<button data-cl="1" style="padding:2px 8px" ${S.ouro<c?'disabled':''}>Refazer (${num(c)} de ouro)</button>`:''}</p>`;
  for(let l=0;l<3;l++){h+=`<div class="c-arv t">`;for(let i=l*4;i<l*4+4;i++){const no=atual.nos[i],bt=(q,lado)=>`<button data-cn="${i}" data-lado="${lado}" class="${n[i]===lado?'on':''}" ${n[i]||!R.podeNo(i)?'disabled':''}>${esc(q[0])}<small>${esc(efe(q))}</small></button>`;h+=Array.isArray(no[0])?`<div class="c-esc" title="Escolha um dos dois">${bt(no[0],1)}${bt(no[1],2)}</div>`:bt(no,1);}h+='</div>'+(l<2&&R.gastos()<T.PORTAO[l+1]?`<small style="color:#cbb994">A próxima linha abre com ${T.PORTAO[l+1]} pontos gastos</small>`:'');}}
 return h+'</div>';};
function cartao(id,acao){const x=T.ESP[id];return`<div class="c-op" style="--c:${hex(x.cor)}"><h4>${x.n}</h4><span>${esc(x.lema)}</span><small><b>${x.pas.n}:</b> ${esc(x.pas.d)} ${esc(x.pas.m)}</small>${x.hab.map((b,i)=>`<small><b>${b.n}</b> (nível ${[30,50,70][i]}): ${esc(b.d)}</small>`).join('')}${acao}</div>`;}
R.cliqueClasse=D=>{const J=R.jogo;if(D.cp)R.iniciarProva(D.cp);else if(D.ce)R.escolher(D.ce);else if(D.cm)R.iniciarMestra();else if(D.cn)R.pegaNo(+D.cn,+D.lado);else if(D.cl&&R.limpaNos())J.log('Árvore refeita: os pontos voltaram.','#ffd84a');};
})();
