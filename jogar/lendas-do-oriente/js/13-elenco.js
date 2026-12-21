/* =====================================================================
   LENDAS DO ORIENTE v6 — ELENCO NOVO (substitui todo o elenco do Castelos)
   Raças: Humanos do Império de Jade, Elfos da Lua Prateada, Orcs da Horda de Ferro,
   Goblins, Homens-Lagarto, Mortos-vivos, Feras, Demônios e Elementais.
   Facções: Império de Jade (aliados), Clã da Lua Prateada (aliados), Irmandade do Corvo (bandidos),
   Horda de Ferro, Corte do Inverno, Legião das Brasas, Mortos-vivos.
   Todos são looks da Forja 6 (corpo contínuo, armadura moldada, esqueleto de 19 ossos, 8 animações).
   ===================================================================== */
(function(){
const F6=window.F6;if(!F6)return;
const FAC={jade:'Império de Jade',lua:'Clã da Lua Prateada',magos:'Tribo dos Magos',corvo:'Irmandade do Corvo',horda:'Horda de Ferro',inverno:'Corte do Inverno',brasas:'Legião das Brasas',mortos:'Mortos-vivos',feras:'Feras',goblins:'Goblins',pantano:'Povo do Pântano'};
F6.FAC=FAC;
const H=(o)=>Object.assign({kind:'human',sex:'m',h:2},o);
const E6={
 // ---------- Aliados: cidade de Jade ----------
 mei:H({nome:'Anciã Mei',fac:'jade',sex:'f',h:1.85,outfit:'sacerdote',top:'#2f5a8a',pants:'#1e2a44',rar:3,hair:'bun',hairC:'#e8e2d4',skin:'#e6c2a0',helm:'diadema',wpn:'cetro',weaponC:'#5dffa0',body:{ms:.6}}),
 guarda:H({nome:'Guarda de Jade',fac:'jade',outfit:'cavaleiro',rar:1,top:'#2f7a5a',pants:'#1e2a24',helm:'elmo_aberto',wpn:'lanca',shield:1,shieldC:'#2f7a5a',hair:'short',hairC:'#2a1a12',skin:'#d39a6e',weaponC:'#5dffa0'}),
 guarda_f:H({nome:'Guardiã de Jade',fac:'jade',sex:'f',h:1.9,outfit:'cavaleiro',rar:1,top:'#2f7a5a',pants:'#1e2a24',hair:'ponytail',hairC:'#1b1512',wpn:'lanca',shield:1,shieldC:'#2f7a5a',weaponC:'#5dffa0'}),
 curandeira:H({nome:'Irmã Lin',fac:'jade',sex:'f',h:1.85,outfit:'sacerdote',top:'#efe6d4',pants:'#c9b896',rar:2,pal:{gem:'#ffd84a'},hair:'long',hairC:'#1b1512',wpn:'cetro',weaponC:'#ffe08a'}),
 mercador:H({nome:'Mercador Bao',fac:'jade',outfit:'nobre',top:'#8a3a1a',pants:'#3a2a1a',pal:{trim:'#e0b84a',gem:'#3fd6a0'},hair:'short',hairC:'#2a2018',beard:'mustache',helm:'chapeu',hatC:'#5a2a12',body:{fat:1,ms:.6},skin:'#e0b48f'}),
 ferreiro:H({nome:'Ferreiro Tadeu',fac:'jade',outfit:'aldeao',top:'#6a5a4a',pants:'#3a3028',apron:'#4a3020',sleeve:'none',hair:'shaved',hairC:'#2a2018',beard:'full',skin:'#c68d62',wpn:'maca',body:{ms:1.4,w:1.15}}),
 cacadora:H({nome:'Yara da Lua Prateada',fac:'lua',sex:'f',h:1.95,headType:'elf',outfit:'arqueiro',rar:2,top:'#2f5a4a',pants:'#1e2a24',leather:'#5a4a3a',hair:'long',hairC:'#e8eef4',eye:'#2a8a9a',wpnL:'arco',cape:'capa',capeC:'#2a4a3a'}),
 bardo:H({nome:'Bardo Kael',fac:'jade',outfit:'nobre',top:'#4a2a6a',pants:'#2a1a3a',pal:{trim:'#e0b84a',gem:'#c17aff'},hair:'spiky',hairC:'#d8a24a',cape:'capa',capeC:'#6a1e2c',wpn:'cetro',weaponC:'#c17aff'}),
 monge:H({nome:'Mestre Hu',fac:'jade',outfit:'sacerdote',top:'#d97706',pants:'#7a3a0a',pal:{gem:'#ffd84a'},hair:'shaved',hairC:'#1a1a1a',beard:'goatee',skin:'#d39a6e',wpn:'cajado',weaponC:'#ffd84a'}),
 dancarina:H({nome:'Dançarina Sora',fac:'jade',sex:'f',h:1.85,outfit:'aldeao',top:'#c9382a',pants:'#3a1a1a',dress:'#e05a6a',hair:'ponytail',hairC:'#2b2433',skin:'#f3d2b3',neck:'gold',ears:'hoops'}),
 vigia:H({nome:'Vigia da Muralha',fac:'jade',outfit:'arqueiro',rar:1,top:'#2f7a5a',pants:'#2a2f22',helm:'elmo_aberto',wpnL:'arco',hair:'short',hairC:'#4a2c1a'}),
 aldeao:H({nome:'Camponês',fac:'jade',outfit:'aldeao',top:'#8a7a5a',pants:'#4a3a2a',hair:'short',hairC:'#4a2c1a',helm:'conico',hatC:'#c9a46a'}),
 aldea:H({nome:'Camponesa',fac:'jade',sex:'f',h:1.82,outfit:'aldeao',top:'#6a8a9a',pants:'#3a3a3a',dress:'#4a6a7a',hair:'bun',hairC:'#6a3a1e'}),
 elfo_guia:H({nome:'Arauto Élfico',fac:'lua',headType:'elf',outfit:'mago',top:'#2a4a6a',pants:'#e8eef4',rar:2,hair:'long',hairC:'#e8e2d4',wpn:'cajado',weaponC:'#9ad8ff'}),
 mago_tribo:H({nome:'Maga da Tribo dos Magos',fac:'magos',sex:'f',h:1.9,outfit:'mago',top:'#47306f',pants:'#272044',rar:2,hair:'long',hairC:'#c9b5ff',skin:'#e6c2a0',wpn:'cajado',weaponC:'#b78cff',glowEyes:'#b78cff',pal:{cloth:'#554080',trim:'#b78cff'}}),
 orc_guerreiro_campo:H({nome:'Duelista da Horda de Ferro',fac:'horda',h:2.3,outfit:'barbaro',skin:'#5f7a3a',headType:'orc',hair:'mohawk',hairC:'#1b1512',wpn:'machado',body:{w:1.35,ms:1.5,arm:1.3,leg:1.2,hunch:.6},steel:'#a8a8a0',pal:{metal:'#a88439',trim:'#f0c45a'}}),
 // ---------- Campos de Jade ----------
 lobo_cinza:{kind:'quad',beast:'lobo',nome:'Lobo Cinzento',fac:'feras'},
 javali:{kind:'quad',beast:'javali',nome:'Javali Presa-Rubra',fac:'feras'},
 // ---------- Bosque Sombrio (oeste) ----------
 goblin:H({nome:'Goblin Saqueador',fac:'goblins',h:1.25,outfit:'trapos',skin:'#7a9a3a',headType:'goblin',body:{headS:1.3,w:.9},wpn:'adaga',pal:{leather:'#6a4a2a'}}),
 goblin_xama:H({nome:'Goblin Xamã',fac:'goblins',h:1.25,outfit:'trapos',skin:'#6a8a5a',headType:'goblin',body:{headS:1.3,w:.9},helm:'mascara',wpn:'cajado',weaponC:'#7aff6a',pal:{leather:'#4a3a5a'}}),
 lobo_sombrio:{kind:'quad',beast:'sombrio',nome:'Lobo Sombrio',fac:'feras'},
 lobisomem:H({nome:'Lobisomem',fac:'feras',h:2.4,outfit:'trapos',skin:'#4a3e36',fur:'#4a3e36',belly:'#8a7a66',headType:'wolf',anim:'lobisomem',furry:1,tail:'wolf',tailC:'#3a302a',body:{w:1.3,ms:1.6,arm:1.35,leg:1.25,hunch:1,hand:1.4},gloves:false}),
 lobisomem_alfa:H({nome:'Lobisomem Alfa',fac:'feras',h:3.0,outfit:'trapos',skin:'#8a8a92',fur:'#8a8a92',belly:'#d8d8dc',headType:'wolf',anim:'lobisomem',furry:1,tail:'wolf',tailC:'#6a6a72',glowEyes:'#ff3a2a',body:{w:1.35,ms:1.7,arm:1.4,leg:1.3,hunch:1.1,hand:1.5},neck:'teeth'}),
 // ---------- Ruínas do Sul ----------
 esqueleto:{kind:'skeleton',nome:'Esqueleto Guerreiro',fac:'mortos',sex:'m',h:2,outfit:'nenhum',wpn:'espada',shield:1,shieldC:'#5a4a3a',pal:{metal:'#7a6a5a',trim:'#8a7a5a'},weaponC:'#7affd0',steel:'#a8a49a'},
 esq_arqueiro:{kind:'skeleton',nome:'Esqueleto Arqueiro',fac:'mortos',sex:'m',h:2,outfit:'nenhum',wpnL:'arco'},
 cavaleiro_caido:{kind:'skeleton',nome:'Cavaleiro Caído',fac:'mortos',sex:'m',h:2.1,outfit:'sombrio',pal:{metal:'#5a5450',trim:'#6a8a7a',gem:'#7affd0'},wpn:'espadao',glowEyes:'#7affd0',weaponC:'#7affd0'},
 caveira_dourada:{kind:'skeleton',nome:'Caveira Dourada',fac:'mortos',sex:'m',h:2.5,outfit:'nenhum',boneC:'#e8c04a',helm:'coroa',wpn:'espadao',shield:1,shieldC:'#8a6a20',glowEyes:'#ffd23a',weaponC:'#ffd23a',steel:'#f0d070',cape:'real',capeC:'#5a1a2a'},
 zumbi:H({nome:'Morto Errante',fac:'mortos',outfit:'trapos',skin:'#7a8a6a',hair:'wild',hairC:'#3a3a2a',glowEyes:'#c8ff6a',body:{hunch:.8,ms:.6},pal:{leather:'#4a4030'}}),
 // ---------- Pântano dos Lamentos ----------
 lagarto:H({nome:'Homem-Lagarto',fac:'pantano',outfit:'trapos',skin:'#4f7a3a',headType:'lizard',tail:'lizard',tailC:'#3f6a2a',crest:'#c9382a',belly:'#b8c08a',wpn:'lanca',steel:'#c8c0a0',body:{hunch:.5,ms:1.2},pal:{leather:'#5a4a2a'},gloves:false}),
 lagarto_xama:H({nome:'Xamã-Lagarto',fac:'pantano',outfit:'trapos',skin:'#3f6a5a',headType:'lizard',tail:'lizard',tailC:'#2f5a4a',crest:'#d8b24a',belly:'#a8c0a0',wpn:'cajado',weaponC:'#7aff9a',body:{hunch:.6},neck:'teeth',pal:{leather:'#3a3a2a'},gloves:false}),
 bruxa:H({nome:'Bruxa do Brejo',fac:'pantano',sex:'f',h:1.85,outfit:'mago',top:'#2f4a2a',pants:'#1a2418',skin:'#a8b890',hair:'long',hairC:'#d8d8c8',helm:'chapeu_mago',hatC:'#1e2a1a',wpn:'cajado',weaponC:'#9aff4a',glowEyes:'#9aff4a',body:{hunch:.6}}),
 rei_lagarto:H({nome:'Rei-Lagarto Mudo',fac:'pantano',h:3.1,outfit:'guerreiro',rar:1,top:'#3a5a2a',pal:{metal:'#6a7a5a'},skin:'#3f6a2a',headType:'lizard',tail:'lizard',tailC:'#2f5a1a',crest:'#e0b84a',belly:'#c8c08a',helm:'coroa',wpn:'lanca',body:{w:1.25,ms:1.5,hunch:.5},gloves:false}),
 // ---------- Deserto de Âmbar (Horda de Ferro) ----------
 orc_batedor:H({nome:'Batedor Orc',fac:'horda',h:2.15,outfit:'arqueiro',skin:'#6a7a3a',headType:'orc',top:'#5a4a2a',leather:'#4a3020',hair:'mohawk',hairC:'#1b1512',wpnL:'arco',body:{w:1.15,ms:1.3,hunch:.4}}),
 orc_guerreiro:H({nome:'Guerreiro Orc',fac:'horda',h:2.3,outfit:'barbaro',skin:'#5f7a3a',headType:'orc',hair:'mohawk',hairC:'#1b1512',wpn:'machado',furC:'#3a2a1e',body:{w:1.35,ms:1.5,arm:1.3,leg:1.2,hunch:.6,headS:.95},steel:'#a8a8a0'}),
 orc_xama:H({nome:'Xamã da Horda',fac:'horda',h:2.2,outfit:'mago',top:'#5a2a1a',pants:'#2a1a12',skin:'#6a7a4a',headType:'orc',hair:'long',hairC:'#d8d0c0',helm:'mascara',wpn:'cajado',weaponC:'#ff7a2a',body:{w:1.2,ms:1.2,hunch:.5}}),
 golem_areia:{kind:'golem',nome:'Golem de Âmbar',fac:'horda',h:2.7,stone:'#b8945a',glowC:'#ffc23a',body:{w:1.5}},
 gorrak:H({nome:'Gorrak, Senhor da Horda',fac:'horda',h:3.0,outfit:'guerreiro',rar:2,top:'#6a1a12',pal:{metal:'#6a6a70',trim:'#d8302a',gem:'#ff4a1a'},skin:'#55702f',headType:'orc',hair:'mohawk',hairC:'#1b1512',wpn:'espadao',cape:'fur',capeC:'#4a3020',body:{w:1.4,ms:1.6,arm:1.3,leg:1.2,hunch:.5},weaponC:'#ff6a2a'}),
 // ---------- Montes Gelados (Corte do Inverno) ----------
 lobo_gelo:{kind:'quad',beast:'gelo',nome:'Lobo das Neves',fac:'inverno'},
 troll_gelo:H({nome:'Troll do Gelo',fac:'inverno',h:3.0,outfit:'barbaro',skin:'#8aa8c0',headType:'ogre',hair:'wild',hairC:'#e8eef4',furC:'#e8eef4',wpn:'maca',steel:'#bfe4ff',body:{w:1.45,ms:1.5,arm:1.45,leg:1.3,hunch:.9,headS:.9,fat:.6},beard:'full'}),
 elfa_sombria:H({nome:'Elfa Sombria',fac:'inverno',sex:'f',h:1.95,headType:'elf',outfit:'ladino',top:'#3a2a5a',pants:'#1a1426',leather:'#2a2030',skin:'#a8a0c8',hair:'long',hairC:'#e8e8f8',eye:'#c17aff',wpnL:'arco',helm:'capuz',hatC:'#2a1e3a'}),
 senhora_inverno:H({nome:'Senhora do Inverno',fac:'inverno',sex:'f',h:2.6,headType:'elf',outfit:'mago',rar:3,top:'#9ad8ff',pants:'#e8f4ff',pal:{gold:'#e8f4ff',gem:'#7ad8ff'},skin:'#d8e8f4',hair:'long',hairC:'#ffffff',helm:'coroa',wpn:'cajado',weaponC:'#9ae8ff',glowEyes:'#9ae8ff',wings:'cristal',wingsAlways:1,cape:'manto',capeC:'#7ab8e8'}),
 // ---------- Terras Vulcânicas (Legião das Brasas) ----------
 diabrete:H({nome:'Diabrete das Brasas',fac:'brasas',h:1.4,outfit:'trapos',skin:'#a83a2a',headType:'demon',horns:1,hornC:'#2a1a14',glowEyes:'#ffd23a',wings:'morcego',tail:'wolf',tailC:'#8a2a1a',body:{headS:1.2,w:.9},wpn:'garras',pal:{leather:'#2a1a14'}}),
 elemental_fogo:{kind:'elemental',nome:'Elemental de Fogo',fac:'brasas',h:2.2,flameC:'#ff5a1a',flameC2:'#ffd25a'},
 golem_magma:{kind:'golem',nome:'Golem de Magma',fac:'brasas',h:2.8,stone:'#3a3230',glowC:'#ff5a1a',body:{w:1.5}},
 senhor_brasas:H({nome:'Senhor das Brasas',fac:'brasas',h:3.6,outfit:'sombrio',pal:{metal:'#2a2020',trim:'#ff5a1a',gem:'#ffd23a'},skin:'#8a2a1a',headType:'demon',horns:1,hornS:1.6,hornC:'#1a1210',glowEyes:'#ffb020',wings:'morcego',wingsAlways:1,wpn:'espadao',weaponC:'#ff6a1a',steel:'#5a3a30',body:{w:1.3,ms:1.6,hunch:.4},tail:'wolf',tailC:'#5a1a10'}),
 // ---------- Acampamento do Corvo (bandidos) ----------
 bandido:H({nome:'Bandido do Corvo',fac:'corvo',outfit:'ladino',top:'#2a2a2e',pants:'#1a1a1e',leather:'#3a2a20',helm:'capuz',hatC:'#1e1e22',wpn:'adaga',dual:1,skin:'#c68d62'}),
 bandida:H({nome:'Arqueira do Corvo',fac:'corvo',sex:'f',h:1.88,outfit:'arqueiro',top:'#6a1a1a',pants:'#1e1a1a',leather:'#3a2a20',hair:'ponytail',hairC:'#1b1512',wpnL:'arco'}),
 capitao_corvo:H({nome:'Capitão Corvo',fac:'corvo',h:2.2,outfit:'guerreiro',rar:2,top:'#1e1e24',pal:{metal:'#4a4a54',trim:'#c23a2a',gem:'#ff3a3a'},hair:'long',hairC:'#0e0e10',beard:'goatee',cape:'capa',capeC:'#1a1012',wpn:'espada',weaponC:'#ff4a3a'}),
 // ---------- Cemitério de Cinzas (nordeste) ----------
 espectro:{kind:'elemental',nome:'Espectro Lamentoso',fac:'mortos',h:2.1,flameC:'#7a4aff',flameC2:'#c8b0ff'},
 rei_lich:{kind:'skeleton',nome:'Rei-Lich de Cinzas',fac:'mortos',sex:'m',h:2.7,outfit:'mago',top:'#2a3a2a',pants:'#141e14',rar:3,pal:{gold:'#c8e05a',gem:'#6dff9a'},wpn:'foice',glowEyes:'#6dff9a',weaponC:'#6dff9a',cape:'manto',capeC:'#1e2a1e'},
 lich:{kind:'skeleton',nome:'Lich',fac:'mortos',sex:'m',h:2.2,outfit:'mago',top:'#2a1e3a',pants:'#140e1e',rar:2,wpn:'cajado',glowEyes:'#7affd0',weaponC:'#7affd0'},
 // ---------- Colina do Norte ----------
 ogro:H({nome:'Ogro da Colina Vermelha',fac:'feras',h:3.3,outfit:'barbaro',skin:'#b0603a',headType:'ogre',hair:'',furC:'#5a3a22',wpn:'maca',steel:'#8a8a8a',body:{w:1.5,ms:1.5,arm:1.45,leg:1.3,hunch:.8,headS:.9,fat:1},neck:'teeth'}),
 // ---------- Chefes de masmorra ----------
 lich_coroado:{kind:'skeleton',nome:'Lich Coroado',fac:'mortos',sex:'m',h:2.8,outfit:'mago',top:'#3a1e4a',pants:'#1a0e24',rar:3,pal:{gold:'#e0b84a',gem:'#c17aff'},wpn:'cajado',glowEyes:'#c17aff',weaponC:'#c17aff',cape:'real',capeC:'#2a1236',wings:'sombra'},
 golem_ancestral:{kind:'golem',nome:'Golem Ancestral de Magma',fac:'brasas',h:4.2,stone:'#2a2422',glowC:'#ff4a0a',glowEyes:'#ffe07a',body:{w:1.6}},
 cavaleiro_sombrio:H({nome:'Cavaleiro Sombrio',fac:'mortos',outfit:'sombrio',helm:'elmo',glowEyes:'#ff3a2a',wpn:'espada',shield:1,shieldC:'#2a1a1a',weaponC:'#ff3a2a',cape:'capa',capeC:'#2a0a0e'}),
 rei_da_morte:H({nome:'Rei da Morte',fac:'mortos',h:3.6,outfit:'sombrio',pal:{metal:'#2a2a34',trim:'#7affd0',gem:'#7affd0'},helm:'elmo_chifres',glowEyes:'#7affd0',wpn:'espadao',weaponC:'#7affd0',cape:'real',capeC:'#0e1a1a',body:{w:1.2,ms:1.4}}),
 // ---------- v8b: regiões distantes (papéis inspirados em WYD, MU, Dekaron e Hero Online; desenho próprio) ----------
 pantera_espectral:{kind:'quad',beast:'pantera',nome:'Pantera Espectral',fac:'feras',h:1.25,fur:'#2a2440',belly:'#4a3a6a',glow:'#b07aff'},
 urso_runico:{kind:'quad',beast:'urso',nome:'Urso Rúnico',fac:'feras',h:1.8,fur:'#3a3a48',belly:'#5a5a6a',glow:'#7ad8ff',mane:1},
 gigante_gelo:H({nome:'Gigante de Gelo',fac:'inverno',h:3.8,outfit:'barbaro',skin:'#9ab8d8',headType:'ogre',horns:1,hornS:1.4,hornC:'#e8f4ff',hair:'wild',hairC:'#ffffff',beard:'full',furC:'#e8eef4',wpn:'maca',steel:'#bfe4ff',glowEyes:'#9ae8ff',body:{w:1.5,ms:1.6,arm:1.45,leg:1.3,hunch:.9,headS:.9,fat:.5}}),
 golem_cristal:{kind:'golem',nome:'Golem de Cristal',fac:'inverno',h:3.2,stone:'#8ab0d0',glowC:'#7af0ff',ice:1,body:{w:1.5}},
 minotauro:H({nome:'Minotauro',fac:'feras',h:3.3,outfit:'barbaro',skin:'#5a3e2a',headType:'ogre',horns:1,hornS:2,hornC:'#efe2c4',hair:'wild',hairC:'#2a1a12',furC:'#3a2414',wpn:'machado',steel:'#c8c0b0',glowEyes:'#ff4a2a',neck:'teeth',body:{w:1.45,ms:1.7,arm:1.4,leg:1.3,hunch:.7,headS:1}}),
 basilisco:{kind:'quad',beast:'lagarto',nome:'Basilisco',fac:'feras',h:1.3,fur:'#4a5a22',belly:'#c8c07a',glow:'#ff3a2a'},
 gargula:H({nome:'Gárgula',fac:'brasas',h:2.4,outfit:'trapos',skin:'#7a7a82',headType:'demon',horns:1,hornS:1.3,hornC:'#3a3a40',glowEyes:'#ff7a2a',wings:'morcego',tail:'wolf',tailC:'#5a5a62',wpn:'garras',body:{hunch:.8,ms:1.4,w:1.1},pal:{leather:'#3a3a40'},gloves:false}),
 cavaleiro_espectral:H({nome:'Cavaleiro Espectral',fac:'mortos',h:2.3,outfit:'sombrio',pal:{metal:'#3a4a6a',trim:'#7ad8ff',gem:'#7ad8ff'},helm:'elmo_chifres',hornCol:'#9ad8ff',glowEyes:'#7ad8ff',wpn:'espadao',weaponC:'#7ad8ff',cape:'real',capeC:'#1a2a4a'}),
 arauto_abismo:H({nome:'Arauto do Abismo',fac:'brasas',h:4.2,outfit:'sombrio',pal:{metal:'#2a1a3a',trim:'#c17aff',gem:'#e0a0ff'},skin:'#3a1a4a',headType:'demon',horns:1,hornS:2,hornC:'#14101a',glowEyes:'#e0a0ff',wings:'sombra',wingsAlways:1,wpn:'espadao',weaponC:'#c17aff',steel:'#4a3a5a',cape:'real',capeC:'#1a0a24',tail:'wolf',tailC:'#2a1236',body:{w:1.3,ms:1.6,hunch:.3}}),
 // v9.1: variantes novas
 goblin_arqueiro:H({nome:'Goblin Arqueiro',fac:'goblins',h:1.25,outfit:'trapos',skin:'#8aa040',headType:'goblin',body:{headS:1.3,w:.9},wpnL:'arco',helm:'capuz',hatC:'#4a3a22',pal:{leather:'#5a3a22'}}),
 orc_berserker:H({nome:'Orc Berserker',fac:'horda',h:2.4,outfit:'barbaro',skin:'#7a4a2a',headType:'orc',hair:'mohawk',hairC:'#c23a2a',wpn:'machado',dual:1,furC:'#2a1a12',glowEyes:'#ff3a2a',body:{w:1.4,ms:1.7,arm:1.35,leg:1.2,hunch:.7}}),
 lobo_infernal:{kind:'quad',beast:'sombrio',nome:'Lobo Infernal',fac:'brasas',h:1.2,fur:'#3a1410',belly:'#8a2a14',glow:'#ff5a1a'},
 esqueleto_mago:{kind:'skeleton',nome:'Esqueleto Mago',fac:'mortos',sex:'m',h:2,outfit:'mago',top:'#5a1a1a',pants:'#2a0e0e',rar:1,wpn:'cajado',weaponC:'#ff7a2a',glowEyes:'#ff7a2a'},
 golem_musgo:{kind:'golem',nome:'Golem de Musgo',fac:'feras',h:3,stone:'#5a6a3a',glowC:'#9aff4a',body:{w:1.5}},
 // mascotes (forja 6)
 pet_lobo:{kind:'quad',beast:'lobo',nome:'Lobo'},pet_raposa:{kind:'quad',beast:'raposa',nome:'Raposa'},pet_pantera:{kind:'quad',beast:'pantera',nome:'Pantera'},pet_panda:{kind:'quad',beast:'panda',nome:'Panda'},pet_espirito:{kind:'quad',beast:'sombrio',nome:'Espírito do Lobo',glow:'#9fd0ff',fur:'#9fc8ff',belly:'#e8f4ff'}
};
for(const k in E6){E6[k].id=k;if(E6[k].kind==='quad'&&!E6[k].h)E6[k].h=(F6.QUAD[E6[k].beast]||{}).h||1;}
F6.ELENCO=E6;
})();
