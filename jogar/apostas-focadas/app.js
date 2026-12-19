"use strict";
const LIGAS={soccer_brazil_campeonato:"Brasileirão A",soccer_brazil_serie_b:"Brasileirão B",soccer_epl:"Premier League",soccer_spain_la_liga:"La Liga",soccer_italy_serie_a:"Serie A",soccer_germany_bundesliga:"Bundesliga",soccer_france_ligue_one:"Ligue 1",soccer_netherlands_eredivisie:"Eredivisie",soccer_portugal_primeira_liga:"Liga Portugal",soccer_uefa_champs_league:"Champions League",soccer_uefa_europa_league:"Europa League",soccer_conmebol_copa_libertadores:"Libertadores",soccer_conmebol_copa_sudamericana:"Sul-Americana",soccer_argentina_primera_division:"Argentina",soccer_usa_mls:"MLS"};
const MIN_CASAS=3, VELHO=3*3600e3;
const guarda=pre=>({ler(k,d){try{const v=localStorage.getItem(pre+k);return v===null?d:JSON.parse(v)}catch{return d}},por(k,v){try{localStorage.setItem(pre+k,JSON.stringify(v))}catch{}}});
const ai=guarda("ai_"), af=guarda("af_");      // ai_ é do Apostas Inteligentes: chave, região e odds são divididas com ele
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pct=p=>(p*100).toLocaleString("pt-BR",{maximumFractionDigits:p<.1?1:0,minimumFractionDigits:p<.1?1:0})+"%";
const num=o=>o.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
const dia=t=>new Date(t).toLocaleString("pt-BR",{weekday:"short",hour:"2-digit",minute:"2-digit"});
const nJogos=n=>n===1?"1 jogo":`${n} jogos`;
let A={aba:af.ler("aba","combos"),ligas:af.ler("ligas",Object.keys(LIGAS)),casa:af.ler("casa",""),janela:af.ler("janela","hoje"),alvo:af.ler("alvo",10),n:null,meu:af.ler("meu",{})};
let demo=null, SEL=[], CASAS=[], cacheCombos=new Map();
const creditos=()=>A.ligas.length*2;

function nomePalpite(s){return {casa:`${s.casa} vence`,empate:"Empate",fora:`${s.fora} vence`,mais:"Mais de 2,5 gols",menos:"Menos de 2,5 gols"}[s.tipo]}
function odds(){return demo||ai.ler("raw",null)||{leagues:{}}}
function limite(){const n=new Date();return A.janela==="hoje"?new Date(n.getFullYear(),n.getMonth(),n.getDate()+1).getTime():Date.now()+(+A.janela)*3600e3}
function montar(){
  const ate=limite(),agora=Date.now(); cacheCombos.clear(); SEL=[]; let maisVelha=null;
  for(const lg of A.ligas){const L=odds().leagues?.[lg]; if(!L)continue;
    for(const ev of L.events||[]){const t=+new Date(ev.commence_time); if(!(t>agora&&t<=ate))continue;
      maisVelha=Math.min(maisVelha??L.at,L.at);
      for(const s of Motor.analisar(ev))SEL.push({...s,liga:LIGAS[lg]});}
  }
  const cont={}; SEL.forEach(s=>Object.keys(s.odds).forEach(c=>cont[c]=(cont[c]||0)+1));
  CASAS=Object.entries(cont).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  const casa=CASAS.includes(A.casa)?A.casa:CASAS[0]||"";
  SEL.forEach(s=>s.odd=s.odds[casa]); A.casaUso=casa;
  $("casa").innerHTML=CASAS.length?CASAS.map(c=>`<option${c===casa?" selected":""}>${esc(c)}</option>`).join(""):"<option value=''>Busque as odds primeiro</option>";
  const jogos=new Set(SEL.map(s=>s.jogo)).size;
  if(jogos)estado(`${nJogos(jogos)}, odds da ${casa}${maisVelha&&!demo?`, salvas às ${new Date(maisVelha).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}${Date.now()-maisVelha>VELHO?" (antigas: busque de novo)":""}`:""}`);
  const ids=new Map(SEL.map(s=>[s.id,s])); for(const k in A.meu)if(!ids.has(k))delete A.meu[k];
  desenhar();
}
const uteis=()=>SEL.filter(s=>s.odd>1&&s.nCasas>=MIN_CASAS);
function combos(alvo){if(!cacheCombos.has(alvo))cacheCombos.set(alvo,Motor.combosPorTamanho(uteis(),alvo,10));return cacheCombos.get(alvo)}

function bilhete(c,titulo,frase){
  return `<article class="bilhete"><h3>${titulo}</h3>${frase?`<p>${frase}</p>`:""}
  <div class="chance"><b>${pct(c.p)}</b><span>de chance de bater, ${c.p<.67?`1 em cada ${(1/c.p).toLocaleString("pt-BR",{maximumFractionDigits:c.p>.1?1:0})}`:"a maioria das vezes"}</span></div>
  <ul class="pernas">${c.itens.map(s=>`<li><span>${esc(nomePalpite(s))}<br><small>${esc(s.casa)} x ${esc(s.fora)}, ${dia(s.inicio)}</small></span><span class="num">${num(s.odd)}<br><small>${pct(s.p)}</small></span></li>`).join("")}</ul>
  <dl class="conta"><dt>Odd total na casa</dt><dd>${num(c.odd)}</dd><dt>Odd real (sem margem)</dt><dd>${num(c.real)}</dd><dt>De cada R$ 100, volta em média</dt><dd>R$ ${Math.round(c.volta)}</dd></dl>
  <button class="leve" data-usar="${c.itens.map(s=>esc(s.id)).join("|")}">Levar para Meu combo</button></article>`;
}
const vazio=()=>`<h2>Nenhum jogo carregado</h2><p>Clique em “Buscar odds” com a sua chave, ou veja o app funcionando com jogos de exemplo. Se já buscou, pode não haver jogo hoje nos campeonatos marcados: troque para “Próximas 48 horas”.</p>`;

const TELAS={
  combos(){
    if(!uteis().length)return vazio();
    const tri=[["Cauteloso",2,"Para dobrar o valor."],["Equilibrado",5,"Para multiplicar por 5."],["Ousado",15,"Para multiplicar por 15. Perde quase sempre."]]
      .map(([t,a,f])=>{const c=Motor.melhor(combos(a));return c?bilhete(c,`${t}: ${nJogos(c.n)}`,f):`<article class="bilhete"><h3>${t}</h3><p>Os jogos de hoje não chegam à odd ${a}.</p></article>`}).join("");
    const top=uteis().sort((a,b)=>b.p-a.p).filter((s,i,l)=>l.findIndex(x=>x.jogo===s.jogo)===i).slice(0,8);
    return `<h2>Três combos para hoje</h2><p>Cada um é o combo com a maior chance de bater para aquela odd, testando de 1 a 10 jogos na ${esc(A.casaUso)}.</p><div class="bilhetes">${tri}</div>
      <h2>Palpites mais prováveis do dia</h2><p>O mais provável nem sempre compensa: compare a odd da casa com a odd real.</p>${tabela(top)}`;
  },
  comparar(){
    if(!uteis().length)return vazio();
    const L=combos(A.alvo),m=Motor.melhor(L),topo=m?m.p:1, n=A.n&&L[A.n-1]?A.n:m?.n;
    return `<h2>Poucos jogos com odd média ou muitos com odd baixa?</h2>
      <p>Escolha a odd total que você quer. O app monta o melhor combo possível com cada quantidade de jogos e mostra qual tem mais chance.</p>
      <div class="alvo"><label>Odd total desejada<input id="alvo" type="number" inputmode="decimal" min="1.2" max="1000" step="0.5" value="${A.alvo}"></label>
      <div class="fichas">${[3,5,10,20,50,100].map(x=>`<button data-alvo="${x}" aria-pressed="${A.alvo===x}">${x}</button>`).join("")}</div></div>
      ${m?`<div class="barras">${L.map((c,i)=>c?`<button class="barra${c===m?" melhor":""}" data-n="${i+1}" aria-pressed="${n===i+1}"><span>${nJogos(i+1)}</span><span class="trilho"><i style="width:${Math.max(1,c.p/topo*100)}%"></i></span><span>${pct(c.p)}, odd ${num(c.odd)}</span></button>`:`<div class="barra"><span>${nJogos(i+1)}</span><span>não chega à odd ${num(A.alvo)}</span></div>`).join("")}</div>
      <p><strong>Maior chance: ${nJogos(m.n)}.</strong> Cada jogo a mais cobra a margem da casa outra vez. Por isso, para a mesma odd total, combos longos costumam ter menos chance.</p>
      <div class="bilhetes">${bilhete(L[n-1],`Com ${nJogos(n)}`)}</div>`:`<p>Os jogos carregados não chegam à odd ${num(A.alvo)}. Escolha uma odd menor ou marque mais campeonatos.</p>`}`;
  },
  odds(){
    if(!SEL.length)return vazio();
    const l=[...SEL].sort((a,b)=>new Date(a.inicio)-new Date(b.inicio)||a.jogo.localeCompare(b.jogo));
    return `<h2>Odds reais de todos os resultados</h2><p>A odd real é a que pagaria o justo: mediana das casas, sem a margem delas. “Compensa” aparece quando a ${esc(A.casaUso)} paga acima da odd real. Pode ser oportunidade ou odd atrasada, então confira no site da casa.</p>${tabela(l,true)}`;
  },
  meu(){
    const itens=SEL.filter(s=>A.meu[s.id]!==undefined).map(s=>({...s,odd:A.meu[s.id]||s.odd||s.real}));
    if(!itens.length)return `<h2>Seu combo está vazio</h2><p>Toque em “Incluir” nas outras telas. Vale um palpite por jogo, até 10 jogos.</p>`;
    const c=Motor.resumo(itens);
    return `<h2>Meu combo</h2><p>A odd na sua casa é diferente? Corrija na lista e a conta muda na hora.</p>
     <div class="rolo"><table><thead><tr><th>Palpite</th><th>Chance real</th><th>Odd real</th><th>Odd na sua casa</th><th></th></tr></thead><tbody>${c.itens.map(s=>`<tr><td>${esc(nomePalpite(s))}<small>${esc(s.casa)} x ${esc(s.fora)}</small></td><td>${pct(s.p)}</td><td>${num(s.real)}</td><td><input class="editar" type="number" min="1.01" step="0.01" aria-label="Odd de ${esc(nomePalpite(s))}" data-odd="${esc(s.id)}" value="${s.odd.toFixed(2)}"></td><td><button data-sel="${esc(s.id)}">Tirar</button></td></tr>`).join("")}</tbody></table></div>
     <div class="bilhetes">${bilhete(c,nJogos(c.n)).replace(/<button class="leve"[\s\S]*?<\/button>/,`<button class="leve" id="limpar">Esvaziar combo</button>`)}</div>`;
  }
};
function tabela(l){
  return `<div class="rolo"><table><thead><tr><th>Jogo</th><th>Palpite</th><th>Chance real</th><th>Odd real</th><th>Odd na casa</th><th></th></tr></thead><tbody>${l.map(s=>{
    const v=s.odd?s.odd*s.p-1:null, fraco=s.nCasas<MIN_CASAS;
    return `<tr><td>${esc(s.casa)} x ${esc(s.fora)}<small>${esc(s.liga)}, ${dia(s.inicio)}</small></td><td>${esc(nomePalpite(s))}</td><td>${pct(s.p)}${fraco?"<small>poucas casas</small>":""}</td><td>${num(s.real)}</td><td>${s.odd?num(s.odd):"não tem"}${v>0&&!fraco?`<small class="bom">Compensa</small>`:""}</td><td><button data-sel="${esc(s.id)}" aria-pressed="${A.meu[s.id]!==undefined}">${A.meu[s.id]!==undefined?"Incluído":"Incluir"}</button></td></tr>`}).join("")}</tbody></table></div>`;
}
function desenhar(){
  document.querySelectorAll("[data-aba]").forEach(b=>b.setAttribute("aria-selected",b.dataset.aba===A.aba));
  const n=Object.keys(A.meu).length; $("nMeu").textContent=n?`(${n})`:"";
  $("buscar").textContent=`Buscar odds (até ${creditos()} créditos)`;
  $("demo").textContent=demo?"Sair dos jogos de exemplo":"Ver com jogos de exemplo"; $("avisoDemo").hidden=!demo;
  $("todas").textContent=A.ligas.length===Object.keys(LIGAS).length?"Desmarcar todos":"Marcar todos";
  $("ligas").innerHTML=Object.entries(LIGAS).map(([k,v])=>`<button data-liga="${k}" aria-pressed="${A.ligas.includes(k)}">${v}</button>`).join("");
  $("tela").innerHTML=TELAS[A.aba]();
}
function estado(t,erro){$("estado").textContent=t;$("estado").classList.toggle("erro",!!erro)}
function gravar(){af.por("aba",A.aba);af.por("ligas",A.ligas);af.por("casa",A.casa);af.por("janela",A.janela);af.por("alvo",A.alvo);if(!demo)af.por("meu",A.meu)}

async function buscar(){
  const chave=$("chave").value.trim();
  if(!chave){$("ajustes").open=true;$("chave").focus();return estado("Cole sua chave da The Odds API para buscar.",true)}
  if(!A.ligas.length){$("ajustes").open=true;return estado("Marque ao menos um campeonato.",true)}
  ai.por("apiKey",chave); demo=null; $("buscar").disabled=true;
  const fila=[...A.ligas],raw=ai.ler("raw",null)||{leagues:{}}; raw.leagues||={}; let feitos=0,resta=null,falha=[],parar=null;
  const um=async()=>{while(fila.length&&!parar){const lg=fila.shift();
    const u=new URL(`https://api.the-odds-api.com/v4/sports/${lg}/odds`); Object.entries({apiKey:chave,regions:$("regiao").value,markets:"h2h,totals",oddsFormat:"decimal"}).forEach(([k,v])=>u.searchParams.set(k,v));
    try{const r=await fetch(u);
      if(r.status===401)parar="A API não aceitou a chave. Confira se copiou inteira.";
      else if(r.status===429)parar="Os créditos da chave acabaram ou houve pedidos demais. Tente mais tarde.";
      else if(r.status===404||r.status===422)falha.push(LIGAS[lg]);
      else if(!r.ok)throw 0;
      else{resta=r.headers.get("x-requests-remaining")??resta;
        raw.leagues[lg]={at:Date.now(),events:(await r.json()).map(e=>({id:e.id,home_team:e.home_team,away_team:e.away_team,commence_time:e.commence_time,sh:null,sa:null,bookmakers:(e.bookmakers||[]).map(b=>({title:b.title,markets:(b.markets||[]).filter(m=>m.key==="h2h"||m.key==="totals").map(m=>({key:m.key,outcomes:m.outcomes.filter(o=>m.key==="h2h"||o.point===2.5).map(o=>({name:o.name,point:o.point,price:o.price}))}))}))}))};}
    }catch{falha.push(LIGAS[lg])}
    estado(`Buscando odds: ${++feitos} de ${A.ligas.length} campeonatos`);}};
  await Promise.all([um(),um(),um()]);
  ai.por("raw",raw); $("buscar").disabled=false; montar();
  if(parar)estado(parar,true);
  else{const t=$("estado").textContent; estado((SEL.length?t:"Nenhum jogo no período escolhido")+(falha.length?`. Sem odds agora: ${falha.join(", ")}`:"")+(resta!=null?`. Restam ${Math.floor(+resta)} créditos`:""));}
}
/* Jogos inventados, com margem de 4 a 8% por casa, para conhecer o app sem chave */
function exemplo(){
  let sem=20261219; const r=()=>(sem=(sem*16807)%2147483647)/2147483647;
  const T=["Aurora","Ferroviário do Vale","Porto Real","Atlético Serra","União Litoral","Estrela do Norte","Vila Nova Azul","Operário Central","Real Cerrado","Guarani do Sul","Náutico Ribeira","Juventude Alta","Comercial Leste","Tupi da Serra","Santa Clara","Independente","Nacional do Rio","Cruzeiro do Campo","Bandeirante","Riachuelo","Imperial","Paulistano","Ipiranga","Sertãozinho"].map(x=>x+" (exemplo)");
  const L=Object.keys(LIGAS),out={leagues:{}};
  for(let i=0;i<12;i++){const a=.22+r()*.55,e=(1-a)*(.35+r()*.2),f=1-a-e,g=.38+r()*.27,lg=L[i%6];
    (out.leagues[lg]||={at:Date.now(),events:[]}).events.push({id:"ex"+i,home_team:T[2*i],away_team:T[2*i+1],commence_time:new Date(Math.min(Date.now()+(1+i)*600e3,limite()-1000)).toISOString(),
      bookmakers:["Casa A","Casa B","Casa C","Casa D"].map(t=>{const m=1.04+r()*.04,o=p=>Math.max(1.02,Math.round(100/(p*m*(1+(r()-.5)*.05)))/100);return{title:t,markets:[{key:"h2h",outcomes:[{name:T[2*i],price:o(a)},{name:"Draw",price:o(e)},{name:T[2*i+1],price:o(f)}]},{key:"totals",outcomes:[{name:"Over",point:2.5,price:o(g)},{name:"Under",point:2.5,price:o(1-g)}]}]}})});}
  return out;
}
function incluir(id){
  if(A.meu[id]!==undefined)delete A.meu[id];
  else{const s=SEL.find(x=>x.id===id); SEL.filter(x=>x.jogo===s.jogo).forEach(x=>delete A.meu[x.id]);
    if(Object.keys(A.meu).length>=10)return estado("O combo já tem 10 jogos. Tire um para incluir outro.",true); A.meu[id]=null;}
}
document.addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b)return; const d=b.dataset;
  if(d.aba)A.aba=d.aba;
  else if(d.liga){A.ligas=A.ligas.includes(d.liga)?A.ligas.filter(x=>x!==d.liga):[...A.ligas,d.liga];gravar();return montar()}
  else if(b.id==="todas"){A.ligas=A.ligas.length===Object.keys(LIGAS).length?[]:Object.keys(LIGAS);gravar();return montar()}
  else if(d.alvo){A.alvo=+d.alvo;A.n=null}
  else if(d.n)A.n=+d.n;
  else if(d.sel)incluir(d.sel);
  else if(d.usar){A.meu=Object.fromEntries(d.usar.split("|").map(x=>[x,null]));A.aba="meu"}
  else if(b.id==="limpar")A.meu={};
  else if(b.id==="buscar")return void buscar();
  else if(b.id==="demo"){demo=demo?null:exemplo();A.meu=demo?{}:af.ler("meu",{});if(!demo)estado("");return montar()}
  else return;
  gravar();desenhar();
});
document.addEventListener("change",e=>{const t=e.target;
  if(t.id==="alvo"){A.alvo=Math.min(1000,Math.max(1.2,+t.value||10));A.n=null;gravar();desenhar()}
  else if(t.dataset.odd){const v=+t.value;if(v>1)A.meu[t.dataset.odd]=v;gravar();desenhar()}
  else if(t.id==="casa"){A.casa=t.value;for(const k in A.meu)A.meu[k]=null;gravar();montar()}
  else if(t.id==="janela"){A.janela=t.value;gravar();montar()}
  else if(t.id==="regiao")ai.por("region",t.value);
});
$("chave").value=ai.ler("apiKey","");$("regiao").value=ai.ler("region","eu");if(!$("regiao").value)$("regiao").value="eu";$("janela").value=A.janela;
if(!TELAS[A.aba])A.aba="combos"; montar(); if(!SEL.length)$("ajustes").open=true;
