// Expansão RPG · E5: masmorra em andares ("Expedição"). Só dados; as 10 hordas de sempre continuam iguais.
(function(g){
const R=g.RPG=g.RPG||{};
R.ANDARES={
 ANDARES:5,SALAS:3,// duas salas escolhidas + o chefe do andar
 DIF:{
  normal:{n:'Normal',d:'5 andares. No fim, a nota decide o baú.',hp:1,dano:1,premio:1},
  heroica:{n:'Heroica',d:'Inimigos mais duros e prêmio maior. Abre ao vencer a Normal.',hp:1.5,dano:1.3,premio:1.7},
  infinita:{n:'Infinita',d:'Não acaba: cada andar é mais forte. Vale o andar máximo. Abre ao vencer a Normal.',hp:1.15,dano:1.1,premio:1,sobeHp:1.16,sobeDano:1.08}},
 // peso = chance de aparecer numa porta; par = segundos esperados para a nota
 TIPOS:{
  luta:{n:'Combate',i:'⚔',c:0xff8a5a,d:'Derrote todos os inimigos.',peso:4,par:40},
  elite:{n:'Elite',i:'☠',c:0xff4a6a,d:'Menos inimigos, muito mais fortes. Conta na nota.',peso:2.2,par:50,dificil:1},
  armadilha:{n:'Armadilhas',i:'✹',c:0xb07aff,d:'Pegue os 3 cristais entre espinhos e lâminas. Conta na nota.',peso:2.2,par:32,dificil:1},
  tesouro:{n:'Tesouro',i:'◆',c:0xffd04a,d:'Um baú. Às vezes, ele morde.',peso:1.3,par:14},
  santuario:{n:'Santuário',i:'✦',c:0x7ae0ff,d:'Escolha 1 de 3 bênçãos para esta expedição.',peso:2,par:16},
  fonte:{n:'Fonte',i:'❖',c:0x7aff9a,d:'Recupera 45% da vida e da mana.',peso:1.1,par:12},
  chefe:{n:'Chefe do andar',i:'♛',c:0xff3a2a,d:'Golpes marcados no chão: saia da área antes de fechar.',par:70}},
 // valem só até sair; o dano e a vida entram no teto geral do js/50
 BEN:{
  furia:{n:'Fúria do salão',d:'+6% de dano. Acumula até 3.',max:3},
  vigor:{n:'Pele de jade',d:'+6% de vida máxima. Acumula até 3.',max:3},
  sangue:{n:'Sede de combate',d:'Cada inimigo derrotado cura 2% da vida.',max:2},
  pe:{n:'Pé leve',d:'Armadilhas e golpes marcados no chão ferem 35% menos.',max:1},
  folego:{n:'Segundo fôlego',d:'Entrar numa sala cura 10% da vida.',max:2},
  cobica:{n:'Cobiça',d:'+25% de ouro nesta expedição.',max:2},
  retorno:{n:'Fio do destino',d:'Uma vez, um golpe fatal deixa você com 30% da vida.',max:1},
  emboscada:{n:'Emboscada',d:'Os inimigos de cada sala começam congelados por 2,5 s.',max:1},
  ritmo:{n:'Ritmo perfeito',d:'Entrar numa sala zera a recarga das habilidades.',max:1}},
 // a fenda do dia tem uma regra própria, igual para todo mundo
 MUT:{
  velozes:{n:'Velozes',d:'Inimigos 18% mais rápidos.',spd:1.18},
  duros:{n:'Couraçados',d:'Inimigos com 35% mais vida.',hp:1.35},
  raivosos:{n:'Raivosos',d:'Inimigos batem 18% mais forte.',dano:1.18},
  minado:{n:'Chão minado',d:'Há espinhos em todas as salas de combate.',espinhos:4}},
 // pilares: [x, z, raio] a partir do centro da arena (42 x 32); longe da entrada (z>8) e das portas (z<-10)
 PLANTAS:{
  aberta:[],
  quatro:[[-8,-4,1.1],[8,-4,1.1],[-8,4,1.1],[8,4,1.1]],
  cruz:[[0,-1,1.6],[-6,-1,1],[6,-1,1],[0,-6,1],[0,4,1]],
  corredor:[[-5,-7,1],[-5,-2,1],[-5,3,1],[5,-7,1],[5,-2,1],[5,3,1]],
  diagonal:[[-12,-6,1.1],[-6,-2.5,1.1],[6,1.5,1.1],[12,5,1.1]],
  circulo:[[0,-8,1],[7,-5,1],[9,0,1],[6,5,1],[-6,5,1],[-9,0,1],[-7,-5,1]],
  ruina:[[-13,0,1.4],[-3,-5,1.1],[4,3,1.2],[12,-3,1.4],[-8,5,1]]},
 // golpes do chefe por fase; aviso em segundos, dano em fração da vida máxima
 GOLPES:{
  circulo:{aviso:1.4,dano:.30,r:4.6},
  linha:{aviso:1.3,dano:.34,len:30,w:1.9},
  cone:{aviso:1.35,dano:.32,r:12,ang:.62},
  persegue:{aviso:1.05,dano:.22,r:3.1,vezes:4},
  anel:{aviso:1.6,dano:.36,r0:5,r:13},
  cruz:{aviso:1.5,dano:.32,len:30,w:1.7}},
 FASES:[{ate:1,g:['circulo','linha'],pausa:3.4},{ate:.66,g:['cone','persegue','linha'],pausa:2.9},{ate:.33,g:['anel','cruz','persegue','cone'],pausa:2.3}],
 CHEFE_HP:7.5,ELITE_HP:3.2,ELITE_DANO:1.7,MIMICO:.22,
 NOTAS:[['S',88],['A',72],['B',52],['C',0]],
 PREMIO:{S:{it:[3,3],ouro:1.5,po:45},A:{it:[3,2],ouro:1.15,po:32},B:{it:[3],ouro:.9,po:24},C:{it:[2],ouro:.65,po:16}},
 FENDA:{carvao:2,po:30},// uma vez por dia em cada masmorra
 PISO:{ouro:.10,po:4}// ao derrotar o chefe de cada andar (fica com você mesmo se cair depois)
};
})(typeof window!=='undefined'?window:globalThis);
