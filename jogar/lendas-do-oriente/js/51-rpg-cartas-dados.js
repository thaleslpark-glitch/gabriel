// Expansão RPG · E1: tabelas das cartas e do bestiário. Só dados: mexer no equilíbrio é mexer aqui.
(function(g){
const R=g.RPG;
R.CARTAS={
 NIVEL_BESTIARIO:3,NIVEL_CARTAS:8,
 // chance por abate e garantia (N abates sem carta)
 SORTE:{comum:{p:.007,n:150},elite:{p:.03,n:40},chefe:{p:.10,n:12}},
 MARCOS:{comum:[10,50,200],elite:[3,10,30],chefe:[1,3,8]},
 DANO_ESPECIE:[0,0,.03,.05],      // por marco alcançado
 PREMIO:{comum:[1,1,2],elite:[1,2,4],chefe:[2,4,8]},   // pó de refinação em cada marco
 FORCA:{comum:1,elite:1.6,chefe:2.3},
 ENCAIXE:{arma:['arma','luvas'],corpo:['armadura','elmo','calca','botas','escudo'],joia:['anel','amuleto']},
 NOME_ENCAIXE:{arma:'arma e luvas',corpo:'armadura, elmo, calça, botas e escudo',joia:'anel e amuleto'},
 // passivas: valor de uma carta comum de nível baixo, teto somando todas, texto
 PASSIVA:{
  dano:{v:.009,teto:.06,enc:'arma',t:'de dano'},
  critico:{v:.005,teto:.04,enc:'arma',t:'de chance de crítico'},
  ritmo:{v:.008,teto:.05,enc:'arma',t:'de velocidade de ataque'},
  vida:{v:.012,teto:.10,enc:'corpo',t:'de vida máxima'},
  defesa:{v:.005,teto:.04,enc:'corpo',t:'de defesa'},
  esquiva:{v:.005,teto:.04,enc:'corpo',t:'de esquiva'},
  mana:{v:.02,teto:.15,enc:'joia',t:'de mana máxima'},
  principal:{v:.01,teto:.05,enc:'joia',t:'no atributo principal'},
  ouro:{v:.03,teto:.20,enc:'joia',t:'de ouro dos monstros'}},
 // família: reconhecida pelo id/nome · passiva da carta comum · especial da elite/chefe
 FAMILIAS:[
  {id:'lodo',n:'Lodos e plantas',re:/lodo|slime|planta|espantalho|gnomo|cogumelo|musgo|ent\b/,p:'vida',e:'folego'},
  {id:'fera',n:'Feras',re:/lobo|wolf|javali|urso|pantera|tigre|le[aã]o|leopard|hiena|raposa|rato|corvo|escorpi|aranha|camelo|elefante|jacare|jacar|serpente|cobra|verme|lobisomem|gargula/,p:'critico',e:'cacador'},
  {id:'morto',n:'Mortos-vivos',re:/esq|caveira|zumbi|espectr|fantasma|cavaleiro_caido|cripta|ancestral|vigia|lapide|cav_negro/,p:'esquiva',e:'sede'},
  {id:'demonio',n:'Demônios',re:/demonio|diabrete|oni|infern|abismo|arauto|capeta|rei\b|cinzas/,p:'dano',e:'executor'},
  {id:'fogo',n:'Fogo',re:/fogo|brasa|magma|naftal|fogueteiro/,p:'dano',e:'sopro'},
  {id:'gelo',n:'Gelo',re:/gelo|inverno|neve|cristal/,p:'mana',e:'geada'},
  {id:'dragao',n:'Dragões e répteis',re:/drag|draco|drake|lagart|basilisco|naja|vibora/,p:'defesa',e:'espinhos'},
  {id:'gigante',n:'Gigantes e golens',re:/golem|troll|ogro|minotauro|gigante|ciclope|terracota|runico/,p:'defesa',e:'casca'},
  {id:'horda',n:'Horda',re:/orc|goblin|gorrak|barbaro|berserk/,p:'ritmo',e:'arco'},
  {id:'magia',n:'Magos e espíritos',re:/mago|maga|xama|genio|elfa|elemental|mask|m[aá]scara|espirito|olho|bruxa|feitic/,p:'principal',e:'folego'},
  {id:'gente',n:'Guerreiros e saqueadores',re:/./,p:'ouro',e:'arco'}],
 // mudam o jeito de jogar. Cada especial conta uma vez só (a carta mais forte vale)
 ESPECIAL:{
  arco:{n:'Corte em arco',enc:'arma',v:.35,teto:.60,t:x=>`A cada 5 golpes solta um corte em volta com ${pc(x)} do dano`},
  sede:{n:'Sede de sangue',enc:'arma',v:.012,teto:.03,t:x=>`Recupera ${pc(x)} do dano causado como vida`},
  cacador:{n:'Primeiro sangue',enc:'arma',v:.14,teto:.30,t:x=>`+${pc(x)} de dano em alvo com a vida cheia`},
  executor:{n:'Golpe final',enc:'arma',v:.10,teto:.22,t:x=>`+${pc(x)} de dano em alvo com menos de 30% de vida`},
  sopro:{n:'Sopro de brasa',enc:'arma',v:.05,teto:.12,t:x=>`${pc(x)} de chance de queimar o alvo por 3 s`},
  geada:{n:'Toque gelado',enc:'arma',v:.06,teto:.14,t:x=>`${pc(x)} de chance de deixar o alvo lento por 2 s`},
  espinhos:{n:'Escamas cortantes',enc:'corpo',v:.10,teto:.22,t:x=>`Devolve ${pc(x)} do dano recebido`},
  casca:{n:'Pele de pedra',enc:'corpo',v:.20,teto:.40,t:x=>`Com menos de 30% de vida, recebe ${pc(x)} menos dano por 4 s (a cada 30 s)`},
  folego:{n:'Fôlego roubado',enc:'joia',v:.02,teto:.05,t:x=>`Cada abate recupera ${pc(x)} da mana`}}
};
function pc(x){return (Math.round(x*1000)/10).toLocaleString('pt-BR')+'%';}
R.pc=pc;
})(typeof window!=='undefined'?window:globalThis);
