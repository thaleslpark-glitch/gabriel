/* VISUAL NOVO (19/12/2026): fundos de carregamento por região, moldura do minimapa e cena de criação. Aparência: visual-novo.css */
(function(){
 const raiz=document.documentElement.style,A='assets/novo/';
 const PINTURAS=['carregando_1','carregando_2','carregando_3','regiao_bosque_sombrio','regiao_cidade_jade','regiao_horda_ferro','regiao_pantano_lamentos','regiao_picos_gelados','regiao_ruinas_caveira'];
 raiz.setProperty('--carregando','url('+A+PINTURAS[Math.floor(Math.random()*PINTURAS.length)]+'.webp)');
 // cartão pintado ao entrar numa região
 const CARTAO={cidade_jade:'cidade_jade',campos_jade:'cidade_jade',bosque_sombrio:'bosque_sombrio',irmandade_corvo:'bosque_sombrio',fronteira_abismo:'bosque_sombrio',pantano_lamentos:'pantano_lamentos',charco_lanternas:'pantano_lamentos',horda_ferro:'horda_ferro',terras_brasas:'horda_ferro',ermas_cobre:'horda_ferro',picos_gelados:'picos_gelados',ruinas_caveira:'ruinas_caveira',floresta_runica:'bosque_sombrio',norte_gelado:'picos_gelados',tundra_eterna:'picos_gelados',deserto_ambar:'horda_ferro',mosteiro_partido:'ruinas_caveira'};
 const pintaCartao=b=>{const nome=(b.firstChild&&b.firstChild.textContent||'').trim(),r=((window.E||{}).REGIONS||[]).find(q=>q.n===nome),f=r&&CARTAO[r.id]||'cidade_jade';if(b.dataset.f!==f){b.dataset.f=f;b.style.setProperty('--cartao','url('+new URL(A+'regiao_'+f+'.webp',location.href)+')');}};
 // conversa: retrato do próprio personagem no lugar do rosto genérico
 const troca=()=>{for(const v of document.querySelectorAll('#pTalk svg.npc-anime-portrait:not([data-v])')){v.dataset.v=1;const id=(v.getAttribute('aria-label')||'').replace('Retrato de ','').trim(),E=window.E;if(E&&E.retratoNPC)E.retratoNPC(id).then(u=>{if(!u||!v.parentNode)return;const i=new Image();i.src=u;i.alt=v.getAttribute('aria-label');i.className='npc-busto';v.replaceWith(i);}).catch(e=>console.warn('retrato',id,e));}};
 const vigia=setInterval(()=>{const b=document.getElementById('regionBanner'),t=document.getElementById('pTalk');if(b&&!b.dataset.v){b.dataset.v=1;new MutationObserver(()=>pintaCartao(b)).observe(b,{childList:true});if(b.firstChild)pintaCartao(b);}if(t&&!t.dataset.v){t.dataset.v=1;new MutationObserver(troca).observe(t,{childList:true,subtree:true});troca();}if(b&&t)clearInterval(vigia);},700);
 // a criação de personagem usa a pintura própria atrás do herói
 const cria=document.getElementById('create');if(cria)new MutationObserver(()=>document.body.classList.toggle('cria-scene',cria.classList.contains('on'))).observe(cria,{attributes:true,attributeFilter:['class']});
 // moldura em volta do minimapa, acompanhando o tamanho dele
 const poe=()=>{const m=document.getElementById('hMap');if(!m||m.dataset.mold)return;m.dataset.mold=1;const d=document.createElement('div');d.className='mapa-moldura';m.parentNode.insertBefore(d,m.nextSibling);
  if(getComputedStyle(m.parentNode).position==='static')m.parentNode.style.position='relative';
  const ajusta=()=>{const w=m.offsetWidth,f=w*.13;d.style.cssText=`left:${m.offsetLeft-f}px;top:${m.offsetTop-f}px;width:${w+2*f}px;height:${m.offsetHeight+2*f}px`;};ajusta();new ResizeObserver(ajusta).observe(m);};
 new MutationObserver(poe).observe(document.body,{childList:true,subtree:true});poe();
})();
