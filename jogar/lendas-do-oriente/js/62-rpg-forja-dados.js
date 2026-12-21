// Expansão RPG · Cidade viva 1: a forja do ferreiro. Só dados (as regras estão em js/63, a tela em js/64).
(function(g){
const R=g.RPG,O=R.OFICIOS,m=(t,i)=>O.id(O.COLETA[t][i]);
R.FORJA={
 SEGURO:.8,                                       // fração do pó que a mochila gasta
 OUSADO:{ini:.55,iniAlto:.45,falha:.10,max:.95,carvao:.20}, // chance de subir 2 níveis; "alto" = do +9 em diante
 MARCOS:[5,10,15],TROCA:{5:600,10:3000,15:9000},  // ouro para trocar uma têmpera já escolhida
 // confiança: pontos para chegar em cada patamar
 PATAMAR:[
  {n:'Freguês',p:0,g:'Refino seguro com pó mais barato e refino ousado'},
  {n:'Conhecido',p:40,g:'+5% de chance no ousado · receita: Pó batido na bigorna'},
  {n:'Ajudante',p:130,g:'Receita: Lágrima forjada'},
  {n:'Parceiro',p:300,g:'Trocar têmpera pela metade do ouro · mais +5% no ousado'},
  {n:'Irmão de forja',p:600,g:'Golpe do mestre: 1 vez por dia, o ousado não falha'}],
 PONTOS:{seguro:5,ousado:7,tempera:8,encomenda:30,receita:4,anao:60},
 HIST:[
  'Bigorna velha não mente. Bate torto, ela devolve torto.',
  'Eu forjava junto com meu irmão Bruk, um anão mais teimoso que aço frio. Numa noite, a Horda levou ele e deixou o martelo.',
  'O martelo do Bruk continua ali na parede. Ninguém encosta. Nem eu.',
  'Um mercador ouviu marteladas dentro da Fortaleza da Horda. Duas curtas e uma longa: é o ritmo do Bruk. Ele está vivo.',
  'Do meu pai eu herdei a bigorna. De você eu ganhei um irmão de volta. Não existe preço para isso.'],
 HIST4:'O Bruk ainda está preso na Fortaleza da Horda. Quando o Ogro Rei cair, ele volta para casa.',
 ANAO:'Bruk está de volta! Agora somos dois martelos, e as peças de conjunto que só ele sabe fazer estão liberadas.',
 CONJ_ANAO:4,                                     // do 5º conjunto em diante, só com o anão na forja
 CARVAO:{n:'Carvão-estrela',d:'Só o ferreiro tem. Soma 20% na chance de um refino ousado.'},
 RECEITA:{
  po:{n:'Pó batido na bigorna',pat:1,mat:{[m('minerio',0)]:4},ouro:150,da:{po:2}},
  po2:{n:'Pó de ferro estelar',pat:1,mat:{[m('minerio',1)]:3},ouro:500,da:{po:5}},
  lag:{n:'Lágrima forjada',pat:2,mat:{[m('minerio',1)]:4,[O.id(O.FAMILIA.lodo[1])]:1,[O.id(O.FAMILIA.magia[1])]:1},ouro:4000,da:{lag:1}},
  lagc:{n:'Lágrima do carvão',pat:2,mat:{},carvao:3,ouro:1000,da:{lag:1}}},
 GRUPO:{arma:'arma',escudo:'corpo',armadura:'corpo',elmo:'corpo',calca:'corpo',luvas:'corpo',botas:'corpo',anel:'joia',amuleto:'joia'},
 // têmperas: mesmo formato dos bônus de conjunto (js/58). Repetir a mesma têmpera em outra peça não soma
 TEMPERA:{
  arma:{5:{faiscas:{nome:'Faíscas',q:'golpe',n:9,faz:'onda',v:.2,el:'raio'},serra:{nome:'Fio serrilhado',q:'golpe',n:14,faz:'estado',v:'sangrando'},mira:{nome:'Olho da presa',q:'golpe',n:30,faz:'estado',v:'marcado'}},
   10:{sede:{nome:'Sede do aço',q:'abate',n:3,faz:'cura',v:.04},impeto:{nome:'Ímpeto',q:'abate',n:3,faz:'recarga',v:1},brasa:{nome:'Estouro de brasa',q:'habilidade',n:8,faz:'onda',v:.3,el:'fogo'}},
   15:{bigorna:{nome:'Trovão da bigorna',q:'golpe',n:20,faz:'onda',v:.35,el:'raio'},eco:{nome:'Eco da forja',q:'habilidade',n:10,faz:'recarga',v:.7},contagio:{nome:'Contágio',q:'abate',n:3,faz:'espalha',v:4}}},
  corpo:{5:{casca:{nome:'Casca grossa',q:'ferido',n:9,faz:'escudo',v:2},frio:{nome:'Sopro frio',q:'ferido',n:9,faz:'gelo',v:1},folego:{nome:'Fôlego',q:'ferido',n:6,faz:'mana',v:.04}},
   10:{sangue:{nome:'Sangue grosso',q:'ferido',n:12,faz:'cura',v:.05},revide:{nome:'Revide',q:'ferido',n:10,faz:'onda',v:.7,el:'terra'},vigia:{nome:'Guarda do caçador',q:'abate',n:5,faz:'escudo',v:2}},
   15:{muralha:{nome:'Muralha',q:'ferido',n:15,faz:'escudo',v:4},nevasca:{nome:'Nevasca',q:'ferido',n:15,faz:'gelo',v:2},renascer:{nome:'Segundo fôlego',q:'ferido',n:20,faz:'cura',v:.1}}},
  joia:{5:{fio:{nome:'Fio de mana',q:'habilidade',n:3,faz:'mana',v:.02},bolso:{nome:'Bolso fundo',q:'sempre',faz:'ouro',v:.06},faro:{nome:'Faro',q:'sempre',faz:'sorte',v:.15}},
   10:{relogio:{nome:'Relógio solto',q:'habilidade',n:12,faz:'recarga',v:.6},vela:{nome:'Vela da alma',q:'abate',n:3,faz:'mana',v:.05},guarda:{nome:'Luz de guarda',q:'habilidade',n:8,faz:'escudo',v:1.5}},
   15:{cofre:{nome:'Cofre vivo',q:'sempre',faz:'ouro',v:.12},colheita:{nome:'Mão de colheita',q:'sempre',faz:'coleta',v:1},aurora:{nome:'Aurora',q:'habilidade',n:10,faz:'onda',v:.25,el:'sagrado'}}}},
 // encomendas: t = o que conta. Nunca vencem; até 3 ficam guardadas
 GUARDA:3,PREMIO:{carvao:1,po:3,ouro:n=>80+n*25},
 PEDIDO:{
  abate:{n:n=>Math.min(40,12+Math.floor(n/3)),t:n=>'Derrote '+n+' monstros quaisquer',f:'Preciso de paz na estrada para o carvão chegar.'},
  refino:{n:()=>2,t:n=>'Refine '+n+' vezes aqui na forja',f:'Martelo parado enferruja. Traga trabalho!'},
  minerio:{n:()=>4,t:(n,x)=>'Traga '+n+' de '+x,f:'O fogo está pronto, falta o que derreter.'},
  familia:{n:()=>6,t:(n,x)=>'Traga '+n+' de '+x,f:'Um cliente estranho pediu isto. Não pergunte.'}}
};
})(typeof window!=='undefined'?window:globalThis);
