// Expansão RPG · E4: materiais, coleta, ofícios, receitas, gemas e conjuntos. Só dados.
// AINDA NÃO ligado ao index.html: entra depois do teste no jogo das etapas E0 a E3.
(function(g){
const R=g.RPG;
const O=R.OFICIOS={NIVEL:12,MAX:10,
 xp:n=>30*n*n,                                  // pontos para sair do nível n
 LISTA:{ferreiro:{n:'Ferreiro',d:'Peças de conjunto'},alquimista:{n:'Alquimista',d:'Poções, óleos e pó de refinação'},joalheiro:{n:'Joalheiro',d:'Gemas para os encaixes'}},
 // família do monstro → material comum e raro
 FAMILIA:{lodo:['Seiva grossa','Semente viva'],fera:['Couro de fera','Presa intacta'],morto:['Pó de osso','Nome esquecido'],demonio:['Chifre queimado','Coração de brasa'],fogo:['Cinza quente','Centelha presa'],gelo:['Lasca fria','Gelo que não derrete'],dragao:['Escama solta','Olho de serpente'],gigante:['Lasca de rocha','Núcleo de pedra'],horda:['Ferro da horda','Estandarte rasgado'],magia:['Fio de mana','Runa partida'],gente:['Tecido gasto','Selo roubado']},
 SORTE:{comum:{c:.30,r:.015},elite:{c:1,r:.12},chefe:{c:1,r:.6,n:3}},
 // coleta no mundo: três níveis cada
 COLETA:{minerio:['Cobre','Ferro estelar','Jade bruto'],erva:['Erva-do-campo','Flor-da-lua','Raiz-dragão'],peixe:['Carpa','Enguia','Peixe-lótus']},
 FAIXA:lv=>lv<35?0:lv<70?1:2
};
const id=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]+/g,'_');
O.MAT={};for(const[f,[a,b]]of Object.entries(O.FAMILIA)){O.MAT[id(a)]={n:a,f};O.MAT[id(b)]={n:b,f,raro:1};}
for(const[t,L]of Object.entries(O.COLETA))L.forEach((n,i)=>O.MAT[id(n)]={n,t,i});
O.id=id;
const com=f=>id(O.FAMILIA[f][0]),rar=f=>id(O.FAMILIA[f][1]),col=(t,i)=>id(O.COLETA[t][i]);
// gemas: vão nos mesmos encaixes das cartas. Na arma, trocam o elemento do golpe comum
O.GEMA={rubi:{n:'Rubi',el:'fogo',p:'dano',f:'fogo'},safira:{n:'Safira',el:'gelo',p:'mana',f:'gelo'},topazio:{n:'Topázio',el:'raio',p:'ritmo',f:'magia'},ambar:{n:'Âmbar',el:'terra',p:'defesa',f:'gigante'},opala:{n:'Opala',el:'sagrado',p:'vida',f:'morto'},onix:{n:'Ônix',el:'sombra',p:'critico',f:'demonio'}};
O.GRAU=['lascada','lapidada','perfeita'];
// conjuntos: cada bônus é um gatilho (quando, a cada N vezes) e o que ele faz. Nada de dano passivo: o teto é do jogo inteiro
// quando: golpe · ferido · abate · habilidade | faz: onda cura mana escudo gelo recarga estado espalha ouro coleta
O.CONJ={
 bastiao:{n:'Bastião do Jade Antigo',cor:'#3fd6a0',estilo:'Apanhar de propósito e devolver',f:'gigante',b:{2:{q:'ferido',n:6,faz:'escudo',v:3},4:{q:'ferido',n:10,faz:'onda',v:1.2},5:{q:'abate',n:1,faz:'cura',v:.05}}},
 carrasco:{n:'Vestes do Carrasco',cor:'#ff5a4a',estilo:'Emendar um abate no outro',f:'horda',b:{2:{q:'golpe',n:8,faz:'estado',v:'sangrando'},4:{q:'abate',n:1,faz:'recarga',v:1},5:{q:'golpe',n:14,faz:'onda',v:.6}}},
 tormenta:{n:'Manto da Tormenta',cor:'#9fb8ff',estilo:'Habilidade atrás de habilidade',f:'magia',b:{2:{q:'habilidade',n:1,faz:'mana',v:.02},4:{q:'habilidade',n:5,faz:'onda',v:.4,el:'raio'},5:{q:'habilidade',n:6,faz:'recarga',v:2}}},
 inverno:{n:'Pele do Inverno',cor:'#a8ecff',estilo:'Congelar quem chega perto',f:'gelo',b:{2:{q:'ferido',n:5,faz:'gelo',v:1.5},4:{q:'golpe',n:12,faz:'gelo',v:2},5:{q:'abate',n:3,faz:'onda',v:1,el:'gelo'}}},
 praga:{n:'Trapos da Praga',cor:'#9fe06a',estilo:'Adoecer um e contaminar todos',f:'lodo',b:{2:{q:'golpe',n:6,faz:'estado',v:'envenenado'},4:{q:'abate',n:1,faz:'espalha',v:5},5:{q:'golpe',n:15,faz:'espalha',v:5}}},
 cacada:{n:'Couro da Caçada',cor:'#ffc070',estilo:'Marcar, abater, trocar de alvo',f:'fera',b:{2:{q:'golpe',n:14,faz:'estado',v:'marcado'},4:{q:'abate',n:1,faz:'recarga',v:1.2},5:{q:'abate',n:4,faz:'escudo',v:4}}},
 vigilia:{n:'Hábito da Vigília',cor:'#fff0a0',estilo:'Lutar muito tempo sem poção',f:'morto',b:{2:{q:'abate',n:1,faz:'mana',v:.04},4:{q:'ferido',n:8,faz:'cura',v:.08},5:{q:'habilidade',n:5,faz:'escudo',v:3}}},
 garimpo:{n:'Roupa do Garimpeiro',cor:'#ffd84a',estilo:'Juntar ouro e material',f:'gente',b:{2:{q:'sempre',faz:'ouro',v:.15},4:{q:'sempre',faz:'coleta',v:1},5:{q:'sempre',faz:'sorte',v:.5}}}
};
O.PECAS={armadura:'Peito',elmo:'Cabeça',calca:'Pernas',luvas:'Mãos',botas:'Pés'};
// receitas: {of, nv do ofício, lv do herói, custo em material, ouro, dá}
O.REC={};const rec=(k,r)=>{O.REC[k]=r;};
Object.entries(O.CONJ).forEach(([c,x],ci)=>Object.keys(O.PECAS).forEach((s,si)=>rec('conj_'+c+'_'+s,{of:'ferreiro',nv:1+Math.floor(ci/2)*2,n:x.n+' · '+O.PECAS[s],mat:{[com(x.f)]:8+si*2,[rar(x.f)]:1,[col('minerio',Math.min(2,Math.floor(ci/3)))]:6},ouro:800+ci*500,da:{conj:c,slot:s}})));
Object.entries(O.GEMA).forEach(([k,x])=>O.GRAU.forEach((gn,i)=>rec('gema_'+k+'_'+i,{of:'joalheiro',nv:[1,4,8][i],n:x.n+' '+gn,mat:i?{['@g:'+k+':'+(i-1)]:3,[col('minerio',i)]:4}:{[com(x.f)]:5,[col('minerio',0)]:3},ouro:[300,1200,4000][i],da:{gema:'g:'+k+':'+i}})));
[['vida',1,'Poções de Vida',{mat:{[col('erva',0)]:3},ouro:40,da:{pot:'hp',q:3}}],['mana',1,'Poções de Mana',{mat:{[col('erva',0)]:2,[com('magia')]:1},ouro:40,da:{pot:'mp',q:3}}],
 ['caldo',2,'Caldo de Carpa',{mat:{[col('peixe',0)]:2,[col('erva',0)]:1},ouro:60,da:{pot:'hp',q:4}}],['po',3,'Pó de Refinação',{mat:{[com('morto')]:4,[col('minerio',0)]:2},ouro:200,da:{po:1}}],
 ['elixir',4,'Elixir de Jade',{mat:{[col('erva',1)]:4,[col('peixe',1)]:1},ouro:500,da:{pot:'ou',q:1}}],['po3',6,'Pó de Refinação fino',{mat:{[rar('gigante')]:1,[col('minerio',1)]:3},ouro:900,da:{po:4}}],
 ['oleo_fogo',3,'Óleo de Fogo',{mat:{[com('fogo')]:3,[col('peixe',0)]:1},ouro:150,da:{oleo:'fogo'}}],['oleo_gelo',3,'Óleo de Gelo',{mat:{[com('gelo')]:3,[col('peixe',0)]:1},ouro:150,da:{oleo:'gelo'}}],
 ['elixir3',8,'Elixir de Jade em dobro',{mat:{[col('erva',2)]:4,[col('peixe',2)]:2},ouro:1500,da:{pot:'ou',q:3}}],['po8',9,'Pó de Refinação do dragão',{mat:{[com('dragao')]:6,[rar('dragao')]:1,[col('minerio',2)]:2},ouro:2500,da:{po:9}}],
 ['oleo_raio',7,'Óleo de Raio',{mat:{[rar('fogo')]:1,[com('magia')]:3},ouro:400,da:{oleo:'raio'}}],['oleo_terra',7,'Óleo de Terra',{mat:{[rar('demonio')]:1,[com('gigante')]:3},ouro:400,da:{oleo:'terra'}}],
 ['oleo_sagrado',5,'Óleo Sagrado',{mat:{[com('morto')]:3,[col('erva',1)]:2},ouro:300,da:{oleo:'sagrado'}}],['oleo_sombra',5,'Óleo de Sombra',{mat:{[com('demonio')]:3,[col('erva',1)]:2},ouro:300,da:{oleo:'sombra'}}]
].forEach(([k,nv,n,r])=>rec('alq_'+k,Object.assign({of:'alquimista',nv,n},r)));
O.OLEO_DURA=180;
})(typeof window!=='undefined'?window:globalThis);
