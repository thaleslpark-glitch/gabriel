// Dados do jogo no modelo do Age of Empires (tema Outlive). Para balancear, mexa só aqui.
'use strict';
const TILE = 32;

// Recursos (como comida, madeira, ouro e pedra do AoE).
const RECURSOS = {
  bio:     { nome: 'Biomassa', icone: '🍄', cor: '#c77dff', tile: 4, porTile: 125, ritmo: 0.82 },
  ferro:   { nome: 'Ferro',    icone: '⛓️', cor: '#c9a27a', tile: 1, porTile: 100, ritmo: 0.88 },
  uranio:  { nome: 'Urânio',   icone: '☢️', cor: '#7dff6a', tile: 2, porTile: 800, ritmo: 0.78 },
  silicio: { nome: 'Silício',  icone: '💎', cor: '#8fd8ff', tile: 3, porTile: 350, ritmo: 0.65 },
};
const TIPO_REC = { 1: 'ferro', 2: 'uranio', 3: 'silicio', 4: 'bio' };
const LISTA_REC = ['bio', 'ferro', 'uranio', 'silicio'];

const ERAS = [
  { nome: 'Era da Colonização' },
  { nome: 'Era da Expansão',   custo: { bio: 400 }, tempo: 50 },
  { nome: 'Era Industrial',    custo: { bio: 650, uranio: 150, silicio: 150 }, tempo: 65 },
  { nome: 'Era da Supremacia', custo: { bio: 850, uranio: 550, silicio: 300 }, tempo: 80 },
];

const FACCOES = {
  humanos: {
    nome: 'Humanos', bonus: { vidaInfantaria: 1.1, comidaFazenda: 1.15, texto: 'Infantaria e atiradores com +10% de vida; fazendas rendem +15%' }, cor: '#3d8bff', corEsc: '#1d4fa8', corClara: '#9cc6ff',
    predios: { hq: 'Centro de Comando', casa: 'Habitação', deposito: 'Depósito de Minério', estufa: 'Estufa', fazenda: 'Fazenda Hidropônica',
      quartel: 'Quartel', atiradores: 'Campo de Tiro', garagem: 'Garagem', laboratorio: 'Laboratório', torre: 'Torre de Vigia',
      muralha: 'Muralha', fabrica: 'Fábrica de Blindados' },
    unidades: { mecha: 'Mecha de Assalto', aranha: 'Aranha-Tanque', devorador: 'Devorador', operario: 'Operário', soldado: 'Soldado', bazuqueiro: 'Bazuqueiro', atirador: 'Atirador', batedor: 'Batedor',
      blindado: 'Motoqueiro Blindado', espiao: 'Espião' },
    chassis: { leve: 'Jipe', medio: 'Blindado', pesado: 'Tanque Mamute' },
  },
  robos: {
    nome: 'Robôs', bonus: { velocidade: 1.1, ritmoMinerio: 1.1, texto: 'Unidades 10% mais rápidas; ferro e silício coletados 10% mais rápido' }, cor: '#ff4b3e', corEsc: '#a8231d', corClara: '#ffaaa3',
    predios: { hq: 'Núcleo Central', casa: 'Módulo de Carga', deposito: 'Processador', estufa: 'Biorreator', fazenda: 'Cultura de Fungos',
      quartel: 'Montadora', atiradores: 'Linha de Precisão', garagem: 'Hangar', laboratorio: 'Matriz de Pesquisa', torre: 'Torre Sentinela',
      muralha: 'Barreira', fabrica: 'Forja de Máquinas' },
    unidades: { mecha: 'Mecha de Assalto', aranha: 'Aranha-Tanque', devorador: 'Devorador', operario: 'Drone Operário', soldado: 'Andróide', bazuqueiro: 'Lançador', atirador: 'Sniper', batedor: 'Aranha Batedora',
      blindado: 'Caçador', espiao: 'Infiltrador' },
    chassis: { leve: 'Aranha', medio: 'Esteira', pesado: 'Colosso' },
  },
  aliens: {
    nome: 'Aliens', bonus: { regen: 0.6, ritmoBio: 1.12, texto: 'Unidades se regeneram fora de combate; biomassa coletada 12% mais rápido' }, cor: '#2fe07a', corEsc: '#14823f', corClara: '#a6f5c6',
    predios: { hq: 'Colmeia-Mãe', casa: 'Casulo', deposito: 'Digestor', estufa: 'Jardim de Esporos', fazenda: 'Canteiro de Esporos',
      quartel: 'Ninho de Guerreiros', atiradores: 'Ninho de Espinhos', garagem: 'Covil de Feras', laboratorio: 'Câmara Psíquica', torre: 'Espinho Sentinela',
      muralha: 'Membrana', fabrica: 'Útero Bélico' },
    unidades: { mecha: 'Mecha de Assalto', aranha: 'Aranha-Tanque', devorador: 'Devorador', operario: 'Zangão', soldado: 'Guerreiro', bazuqueiro: 'Cuspidor Ácido', atirador: 'Lançador de Espinhos', batedor: 'Rastejador',
      blindado: 'Fera de Carga', espiao: 'Metamorfo' },
    chassis: { leve: 'Lesma Veloz', medio: 'Besouro', pesado: 'Leviatã' },
  },
};

// arm: [contra corpo a corpo/curto alcance, contra perfurante]. pop: casas dão população.
// deposito: recursos que o prédio recebe. tempo: segundos com 1 operário.
const PREDIOS = {
  hq:          { tam: 3, hp: 2400, custo: { ferro: 275, silicio: 100 }, tempo: 90, era: 1, visao: 9, arm: [3, 7], pop: 5,
                 deposito: LISTA_REC, produz: ['operario'], arma: { dano: 4, cad: 2, alcance: 6, tipo: 'perf', vel: 12 }, eraConstruir: 2 },
  casa:        { tam: 2, hp: 400,  custo: { ferro: 25 }, tempo: 18, era: 1, visao: 3, arm: [0, 7], pop: 5 },
  deposito:    { tam: 2, hp: 600,  custo: { ferro: 100 }, tempo: 25, era: 1, visao: 4, arm: [0, 7], deposito: ['ferro', 'uranio', 'silicio'] },
  estufa:      { tam: 2, hp: 600,  custo: { ferro: 100 }, tempo: 25, era: 1, visao: 4, arm: [0, 7], deposito: ['bio'] },
  fazenda:     { tam: 2, hp: 250,  custo: { ferro: 60 }, tempo: 10, era: 1, visao: 1, arm: [0, 0], req: ['estufa'], passavel: true, comida: 300 },
  quartel:     { tam: 3, hp: 1200, custo: { ferro: 175 }, tempo: 35, era: 1, visao: 5, arm: [0, 7], produz: ['soldado', 'bazuqueiro', 'espiao'] },
  atiradores:  { tam: 3, hp: 1200, custo: { ferro: 175 }, tempo: 35, era: 2, visao: 5, arm: [0, 7], req: ['quartel'], produz: ['atirador'] },
  garagem:     { tam: 3, hp: 1200, custo: { ferro: 175 }, tempo: 35, era: 2, visao: 5, arm: [0, 7], req: ['quartel'], produz: ['batedor', 'blindado'] },
  laboratorio: { tam: 2, hp: 1000, custo: { ferro: 150 }, tempo: 40, era: 2, visao: 4, arm: [0, 7], pesquisa: true },
  torre:       { tam: 1, hp: 700,  custo: { ferro: 25, silicio: 125 }, tempo: 40, era: 2, visao: 9, arm: [1, 7],
                 arma: { dano: 6, cad: 2, alcance: 8, tipo: 'perf', vel: 12 } },
  muralha:     { tam: 1, hp: 900,  custo: { silicio: 5 }, tempo: 6, era: 2, visao: 2, arm: [8, 10], linha: true },
  fabrica:     { tam: 3, hp: 1500, custo: { ferro: 200, uranio: 50 }, tempo: 45, era: 3, visao: 5, arm: [0, 7], req: ['laboratorio'], produz: ['veiculo', 'mecha', 'aranha', 'devorador'] },
};
const ORDEM_PREDIOS = ['casa', 'deposito', 'estufa', 'fazenda', 'quartel', 'muralha', 'atiradores', 'garagem', 'laboratorio', 'torre', 'hq', 'fabrica'];
const ATALHO_PREDIO = { casa: 'Q', deposito: 'W', estufa: 'E', fazenda: 'R', quartel: 'T', muralha: 'Y', atiradores: 'A', garagem: 'S', laboratorio: 'D', torre: 'F', hq: 'G', fabrica: 'Z' };
// Sem avanço de eras: o nível tecnológico sobe sozinho quando o prédio-chave fica pronto (como a árvore de prédios do AoE).
// nível 2: Quartel · nível 3: Laboratório · nível 4: Fábrica. O que pede 'era: n' fica liberado nesse nível.
const PREDIO_NIVEL = { 2: 'quartel', 3: 'laboratorio', 4: 'fabrica' };
const NIVEL_DO_PREDIO = { quartel: 2, laboratorio: 3, fabrica: 4 };
// (antigo) prédios que contavam para avançar de era
const CONTA_ERA = ['deposito', 'estufa', 'quartel', 'atiradores', 'garagem', 'laboratorio', 'fabrica'];

// Armas. tipo: corpo (curto alcance), perf (projétil leve), expl (explosivo), laser (ignora armadura).
// bonus: dano extra contra uma classe.
const UNIDADES = {
  operario:   { classe: 'operario',  hp: 25,  arm: [0, 0], vel: 1.7, custo: { bio: 50 }, tempo: 12, raio: 0.25, visao: 4, era: 1,
                arma: { dano: 3, cad: 2, alcance: 0.6, tipo: 'corpo' } },
  soldado:    { classe: 'infantaria', hp: 50, arm: [1, 1], vel: 1.7, custo: { bio: 60, uranio: 20 }, tempo: 12, raio: 0.25, visao: 5, era: 1,
                arma: { dano: 6, cad: 1.8, alcance: 2.2, tipo: 'corpo', bonus: { predio: 8 } } },
  bazuqueiro: { classe: 'infantaria', hp: 45, arm: [0, 0], vel: 1.7, custo: { bio: 45, ferro: 30 }, tempo: 11, raio: 0.25, visao: 5, era: 2,
                arma: { dano: 3, cad: 3, alcance: 3.5, tipo: 'expl', vel: 9, bonus: { cavalaria: 14, veiculo: 14, predio: 4 } } },
  atirador:   { classe: 'atirador',  hp: 40,  arm: [0, 0], vel: 1.7, custo: { ferro: 30, uranio: 30 }, tempo: 12, raio: 0.25, visao: 7, era: 2,
                arma: { dano: 4, cad: 1.7, alcance: 7, tipo: 'perf', vel: 13, bonus: { infantaria: 5, operario: 1 } } },
  batedor:    { classe: 'cavalaria', hp: 45,  arm: [0, 2], vel: 3.1, custo: { bio: 80 }, tempo: 12, raio: 0.35, visao: 9, era: 1,
                arma: { dano: 5, cad: 2, alcance: 1, tipo: 'corpo', bonus: { atirador: 7, operario: 3, veiculo: 5 } } },
  blindado:   { classe: 'cavalaria', hp: 85, arm: [2, 2], vel: 2.7, custo: { bio: 70, uranio: 90 }, tempo: 20, raio: 0.38, visao: 5, era: 3,
                arma: { dano: 10, cad: 1.8, alcance: 1.1, tipo: 'corpo', bonus: { atirador: 6, veiculo: 6 } } },
  espiao:     { classe: 'infantaria', hp: 40, arm: [0, 0], vel: 2.4, custo: { bio: 50, uranio: 80 }, tempo: 15, raio: 0.25, visao: 10, era: 2, invisivel: true },
  // unidades únicas da 4ª era (uma por facção, como as do AoE), feitas na Fábrica; visual: peças de veículo para o desenho
  mecha:      { classe: 'veiculo', faccao: 'humanos', hp: 230, arm: [2, 3], vel: 1.7, custo: { ferro: 160, uranio: 130 }, tempo: 30, raio: 0.55, visao: 7, era: 4,
                visual: { chassis: 'pesado', arma: 'metralhadora', modulo: 'blindagem' },
                arma: { nome: 'Metralhadora dupla', dano: 11, cad: 1.2, alcance: 5.5, tipo: 'perf', vel: 0, bonus: { infantaria: 6, atirador: 6, operario: 4, cavalaria: 3 } } },
  aranha:     { classe: 'veiculo', faccao: 'robos', hp: 190, arm: [1, 3], vel: 2.4, custo: { ferro: 150, uranio: 140 }, tempo: 30, raio: 0.5, visao: 8, era: 4,
                visual: { chassis: 'medio', arma: 'canhao', modulo: 'radar' },
                arma: { nome: 'Canhão de plasma', dano: 15, cad: 2, alcance: 6.5, tipo: 'expl', vel: 12, bonus: { veiculo: 10, predio: 25, cavalaria: 5 } } },
  devorador:  { classe: 'cavalaria', faccao: 'aliens', hp: 270, arm: [2, 2], vel: 2.3, custo: { bio: 190, uranio: 120 }, tempo: 30, raio: 0.55, visao: 7, era: 4, regen: 2.5,
                visual: { chassis: 'medio', arma: 'metralhadora', modulo: 'nenhum' },
                arma: { nome: 'Mandíbulas', dano: 16, cad: 1.5, alcance: 1.2, tipo: 'corpo', bonus: { infantaria: 7, operario: 6, atirador: 8, predio: 18 } } },
};

// Fábrica modular (Outlive): chassi + arma + módulo.
// Papel de cada unidade (contra quem ganha e para quem perde), medido em testes/duelos.js. Aparece no botão e no painel.
const PAPEIS = {
  operario: 'Coleta, constrói e conserta. Não luta bem.',
  soldado: 'Forte contra bazuqueiros, batedores e prédios. Fraco contra atiradores e veículos.',
  bazuqueiro: 'Forte contra veículos e cavalaria. Fraco contra soldados e atiradores.',
  atirador: 'Forte contra soldados e bazuqueiros, de longe. Fraco contra cavalaria e veículos.',
  batedor: 'Rápido: explora e caça atiradores, operários e veículos. Fraco contra infantaria.',
  blindado: 'Cavalaria pesada: forte contra atiradores e veículos. Fraco contra bazuqueiros.',
  espiao: 'Invisível: espiona a base inimiga. Não serve para lutar.',
  mecha: 'Única dos Humanos (na Fábrica): esmaga infantaria, atiradores e cavalaria. Fraco contra bazuqueiros e mísseis.',
  aranha: 'Única dos Robôs (na Fábrica): derruba prédios e veículos de longe. Fraca contra infantaria em massa.',
  devorador: 'Única dos Aliens (na Fábrica): fera que se regenera, devora infantaria e prédios. Fraca contra bazuqueiros e veículos.',
  veiculo: 'Depende da arma: metralhadora contra infantaria, canhão contra prédios, míssil contra veículos. Fraco contra bazuqueiros e cavalaria.',
};

const CHASSIS = {
  leve:   { hp: 130, vel: 2.9, arm: [0, 2], custo: { ferro: 105, uranio: 40 }, tempo: 18, raio: 0.42, visao: 7 },
  medio:  { hp: 240, vel: 2.1, arm: [1, 4], custo: { ferro: 180, uranio: 95 }, tempo: 25, raio: 0.5,  visao: 6 },
  pesado: { hp: 420, vel: 1.4, arm: [2, 7], custo: { ferro: 260, uranio: 165 }, tempo: 35, raio: 0.62, visao: 6, pesq: 'pesado' },
};
const ARMAS = {
  metralhadora: { nome: 'Metralhadora', dano: 7,  cad: 0.9, alcance: 5,   tipo: 'perf',  vel: 0,  custo: { ferro: 30 }, bonus: { infantaria: 4, operario: 3, atirador: 4 } },
  canhao:       { nome: 'Canhão',       dano: 30, cad: 3,   alcance: 6.5, tipo: 'expl',  vel: 12, custo: { ferro: 60, silicio: 40 }, bonus: { predio: 60, veiculo: 10 } },
  missil:       { nome: 'Míssil',       dano: 25, cad: 3,   alcance: 7.5, tipo: 'expl',  vel: 10, custo: { uranio: 80 }, bonus: { veiculo: 25, cavalaria: 15 }, pesq: 'missil' },
  laser:        { nome: 'Laser',        dano: 14, cad: 1.2, alcance: 7,   tipo: 'laser', vel: 0,  custo: { uranio: 150 }, bonus: {}, pesq: 'laser' },
};
const MODULOS = {
  nenhum:    { nome: 'Nenhum',      custo: {} },
  blindagem: { nome: 'Blindagem',   custo: { ferro: 50 }, hpMult: 1.4, velMult: 0.9 },
  radar:     { nome: 'Radar',       custo: { uranio: 30 }, visaoMais: 4, alcanceMais: 1 },
  reparo:    { nome: 'Auto-reparo', custo: { uranio: 60 }, regen: 1.5, pesq: 'reparo' },
};

// Pesquisas por prédio e era.
const PESQUISAS = {
  // Centro de Comando
  carrinho:   { nome: 'Carga ampliada',     predio: 'hq',       era: 2, custo: { ferro: 75, uranio: 50 }, tempo: 25, desc: 'Operários levam +5 e andam 10% mais rápido.' },
  tear:       { nome: 'Trajes de Titã',     predio: 'hq',       era: 1, custo: { bio: 50 }, tempo: 20, desc: 'Operários com +15 de vida.' },
  // Estufa
  adubo:      { nome: 'Adubo sintético',    predio: 'estufa',   era: 2, custo: { ferro: 75 }, tempo: 25, desc: 'Fazendas rendem +150.' },
  colheita:   { nome: 'Colheita mecânica',  predio: 'estufa',   era: 2, custo: { bio: 100, ferro: 50 }, tempo: 25, desc: 'Biomassa coletada 20% mais rápido.' },
  // Depósito
  brocas:     { nome: 'Brocas de diamante', predio: 'deposito', era: 2, custo: { bio: 100, ferro: 50 }, tempo: 25, desc: 'Ferro coletado 20% mais rápido.' },
  refino:     { nome: 'Refino a plasma',    predio: 'deposito', era: 2, custo: { bio: 100, ferro: 75 }, tempo: 30, desc: 'Urânio e silício 15% mais rápidos.' },
  // Laboratório
  armas1:     { nome: 'Munição perfurante', predio: 'laboratorio', era: 2, custo: { bio: 100, uranio: 50 }, tempo: 30, desc: '+1 de dano para tropas e torres.' },
  blindagem1: { nome: 'Coletes de kevlar',  predio: 'laboratorio', era: 2, custo: { bio: 100, uranio: 50 }, tempo: 30, desc: '+1/+1 de armadura nas tropas.' },
  espionagem: { nome: 'Camuflagem óptica',  predio: 'laboratorio', era: 2, custo: { bio: 150, uranio: 100 }, tempo: 30, desc: 'Libera o Espião invisível no quartel.' },
  missil:     { nome: 'Mísseis guiados',    predio: 'laboratorio', era: 3, custo: { ferro: 150, uranio: 200 }, tempo: 40, desc: 'Libera a arma Míssil na fábrica.' },
  pesado:     { nome: 'Chassi pesado',      predio: 'laboratorio', era: 3, custo: { ferro: 250, uranio: 200 }, tempo: 45, desc: 'Libera o chassi pesado.' },
  armas2:     { nome: 'Balística avançada', predio: 'laboratorio', era: 3, custo: { bio: 200, uranio: 150 }, tempo: 40, desc: '+2 de dano para tropas e torres.', req: 'armas1' },
  blindagem2: { nome: 'Ligas de titânio',   predio: 'laboratorio', era: 3, custo: { bio: 200, uranio: 150 }, tempo: 40, desc: '+1/+2 de armadura nas tropas.', req: 'blindagem1' },
  reparo:     { nome: 'Nanorreparo',        predio: 'laboratorio', era: 3, custo: { uranio: 200 }, tempo: 35, desc: 'Libera o módulo Auto-reparo.' },
  laser:      { nome: 'Laser de partículas', predio: 'laboratorio', era: 4, custo: { uranio: 400, silicio: 100 }, tempo: 55, desc: 'Libera o Laser (ignora armadura).' },
  muralhas:   { nome: 'Concreto de silício', predio: 'laboratorio', era: 3, custo: { silicio: 150 }, tempo: 35, desc: 'Prédios e muralhas com +30% de vida.' },
};

const CONFIG = {
  inicial: { bio: 200, ferro: 200, uranio: 100, silicio: 200 },
  carga: 10,
  popMax: 200,
  sucataFracao: 0.3,
  velJogo: 1.25,          // tudo um pouco mais rápido que o AoE
  vidaPredios: 0.75,      // prédios caem mais rápido: partidas mais curtas (alvo 18–25 min no normal)
};

function textoCusto(c) { return LISTA_REC.filter(r => c[r]).map(r => `${RECURSOS[r].icone}${c[r]}`).join(' '); }
