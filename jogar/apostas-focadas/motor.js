/* Apostas Focadas: contas. Sem tela e sem rede, para poder testar no Node. */
(function(g){
"use strict";
/* Tira a margem da casa das odds de um mercado. Método da potência: acha k tal que a soma de (1/odd)^k dê 1.
   Corrige melhor que a regra de três quando há favorito forte e zebra. */
function semMargem(odds){
  const q=odds.map(o=>1/o), soma=k=>q.reduce((s,x)=>s+Math.pow(x,k),0);
  let a=.2,b=5; for(let i=0;i<60;i++){const m=(a+b)/2; soma(m)>1?a=m:b=m;}
  const p=q.map(x=>Math.pow(x,(a+b)/2)), s=p.reduce((x,y)=>x+y,0); return p.map(x=>x/s);
}
const mediana=v=>{const a=[...v].sort((x,y)=>x-y),n=a.length;return n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2};
const MERC={
  h2h:{tipos:["casa","empate","fora"],ler:(ev,m)=>[ev.home_team,"Draw",ev.away_team].map(n=>m.outcomes.find(o=>o.name===n)?.price)},
  totals:{tipos:["mais","menos"],ler:(ev,m)=>["Over","Under"].map(n=>m.outcomes.find(o=>o.name===n&&o.point===2.5)?.price)}
};
/* Para cada resultado do jogo: chance real (mediana das casas, sem margem), odd real (1/chance) e odd em cada casa. */
function analisar(ev){
  const out=[];
  for(const [mk,M] of Object.entries(MERC)){
    const ps=[],porCasa={};
    for(const bk of ev.bookmakers||[]){
      const m=(bk.markets||[]).find(x=>x.key===mk); if(!m)continue;
      const odds=M.ler(ev,m); if(odds.some(o=>!(o>1)))continue;
      ps.push(semMargem(odds)); porCasa[bk.title]=odds;
    }
    if(!ps.length)continue;
    const med=M.tipos.map((_,i)=>mediana(ps.map(p=>p[i]))), s=med.reduce((a,b)=>a+b,0);
    M.tipos.forEach((tipo,i)=>{const p=med[i]/s;
      out.push({id:ev.id+":"+tipo,jogo:ev.id,tipo,casa:ev.home_team,fora:ev.away_team,inicio:ev.commence_time,p,real:1/p,
        nCasas:ps.length,odds:Object.fromEntries(Object.entries(porCasa).map(([c,o])=>[c,o[i]]))});});
  }
  return out.concat(duplas(out));
}
/* Dupla chance (dois dos três resultados). A chance é a soma. A odd é a de dividir o valor entre os dois palpites na mesma casa,
   1/(1/a+1/b), então existe de verdade com as odds lidas. A casa pode vender a dupla pronta com odd um pouco diferente. */
const DUPLAS=[["casaempate","casa","empate"],["empatefora","empate","fora"],["casafora","casa","fora"]];
function duplas(l){
  const r=[];
  for(const [tipo,x,y] of DUPLAS){
    const a=l.find(s=>s.tipo===x), b=l.find(s=>s.tipo===y); if(!a||!b)continue;
    const p=a.p+b.p, odds={}; for(const c in a.odds)odds[c]=1/(1/a.odds[c]+1/b.odds[c]);
    r.push({...a,id:a.jogo+":"+tipo,tipo,dupla:true,p,real:1/p,odds});
  }
  return r;
}
/* Fila de apostas prontas, em páginas de `tam`. Primeiro as que passam da chance mínima, da maior odd para a menor;
   depois a fila continua nas de chance menor, da mais provável para a menos. Evita repetir jogo na mesma página. */
function prontas(sels,{chance=.8,odd=1.1,tam=5}={}){
  const ok=sels.filter(s=>s.odd>=odd&&s.p>=.1);
  const fila=[...ok.filter(s=>s.p>=chance).sort((a,b)=>b.odd-a.odd||b.p-a.p),...ok.filter(s=>s.p<chance).sort((a,b)=>b.p-a.p)];
  const pgs=[];
  while(fila.length){
    const pg=[];
    while(pg.length<tam&&fila.length){
      const forte=fila[0].p>=chance;
      let i=fila.findIndex(s=>(s.p>=chance)===forte&&!pg.some(q=>q.jogo===s.jogo)); if(i<0)i=0;
      pg.push(fila.splice(i,1)[0]);
    }
    pgs.push(pg);
  }
  return pgs;
}
/* Melhor combo para cada quantidade de jogos (1 a max): maior chance real possível com odd total >= alvo,
   no máximo um palpite por jogo. Programação dinâmica sobre o logaritmo da odd, com conferência da odd verdadeira,
   então o combo devolvido nunca fica abaixo do alvo. sels: [{jogo,p,odd,...}] */
function combosPorTamanho(sels,alvo,max=10,passos=600){
  /* Duas passadas: uma arredonda para baixo (sempre vale) e outra para o mais próximo (só vale se a odd real chegar ao alvo). */
  const a=passada(sels,alvo,max,passos,Math.floor), b=passada(sels,alvo,max,passos,Math.round);
  return a.map((c,i)=>{const d=b[i]; return d&&d.odd>=alvo&&(!c||d.p>c.p)?d:c;});
}
function passada(sels,alvo,max,passos,arred){
  const W=passos, passo=Math.log(Math.max(alvo,1.0001))/W, jogos=new Map();
  for(const s of sels){ if(!(s.odd>1)||!(s.p>0))continue; if(!jogos.has(s.jogo))jogos.set(s.jogo,[]);
    jogos.get(s.jogo).push({s,w:Math.min(W,arred(Math.log(s.odd)/passo+1e-9)),l:Math.log(s.p)}); }
  const dp=Array.from({length:max+1},()=>new Float64Array(W+1).fill(-Infinity)), no=Array.from({length:max+1},()=>new Array(W+1).fill(null));
  dp[0][0]=0;
  for(const L of jogos.values())
    for(let n=max;n>=1;n--){const A=dp[n-1],NA=no[n-1],B=dp[n],NB=no[n];
      for(const {s,w,l} of L) for(let x=0;x<=W;x++){ if(A[x]===-Infinity)continue; const y=Math.min(W,x+w),v=A[x]+l; if(v>B[y]){B[y]=v;NB[y]={s,ant:NA[x]};} }
    }
  const r=[]; for(let n=1;n<=max;n++){ if(dp[n][W]===-Infinity){r.push(null);continue} const itens=[]; for(let q=no[n][W];q;q=q.ant)itens.push(q.s); r.push(resumo(itens)); }
  return r;
}
/* Junta palpites de jogos diferentes: as chances e as odds se multiplicam. */
function resumo(itens){
  const p=itens.reduce((a,s)=>a*s.p,1), odd=itens.reduce((a,s)=>a*s.odd,1);
  return {itens:[...itens].sort((a,b)=>b.p-a.p),n:itens.length,p,odd,real:1/p,volta:p*odd*100};
}
const melhor=lista=>lista.filter(Boolean).reduce((a,c)=>!a||c.p>a.p+1e-12?c:a,null);
const api={semMargem,analisar,prontas,combosPorTamanho,resumo,melhor,mediana};
if(typeof module!=="undefined"&&module.exports)module.exports=api; else g.Motor=api;
})(this);
