/* =====================================================================
   LENDAS DO ORIENTE v6 — INTEGRAÇÃO DA FORJA 6 NO MOTOR
   Herói, NPCs, monstros e mascotes passam a ser montados pela Forja 6.
   O elenco do Castelos do Oriente saiu do jogo (guardado na biblioteca de aprimoramento).
   ===================================================================== */
(function(){
if(!window.F6||typeof E==='undefined')return;const T=THREE;
function wrap(root,clips,h){const mixer=new T.AnimationMixer(root);const acts={};
 clips.forEach(c=>{const a=mixer.clipAction(c);acts[c.name]=a;if(c.name==='Atacar'||c.name==='Morrer'||c.name==='Dano'){a.setLoop(T.LoopOnce);a.clampWhenFinished=true;}});
 const mats=[];root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.emissive)m.userData.e0=m.emissive.clone();mats.push(m);});}});
 return {nb:1,root,mixer,acts,mats,h,cur:null,lt:null};}
const TPL={};
// 16/12/2026: montar uma espécie pela 1ª vez custa centenas de ms. O jogo pergunta se o molde existe e o prepara no carregamento ou com o herói parado.
const molde=id=>{if(!TPL[id]){const o=F6.build(F6.ELENCO[id]);TPL[id]={root:o.root,clips:o.clips};/* as peças soltas usadas na montagem (dezenas de MB somadas) são descartadas */if(o.rig)o.rig.parts=[];}return TPL[id];};
E.moldePronto=id=>!id||!F6.ELENCO[id]||!!TPL[id];E.prepararMolde=id=>{if(E.moldePronto(id))return false;molde(id);return true;};
E.buildUnit=function(id){const L=F6.ELENCO[id];if(!L)return E.buildHeroOld({cls:'guardiao',gender:'m',skin:0xc89a72,hair:1,hairColor:0x222222,face:0,cor:0x8a3a2a,cor2:0x3a2a1a});
 const t=molde(id);const sc=T.SkeletonUtils.clone(t.root);
 sc.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();});const P=wrap(sc,t.clips,L.h||2);sc.traverse(o=>{if(o.isSkinnedMesh){const g=o.geometry;if(!g.userData.folga){g.userData.folga=1;g.computeBoundingSphere();g.boundingSphere.radius*=1.6;}o.frustumCulled=true;}});/* 16/12: fora da tela (ou fora do mapa de sombra) não é desenhado; a folga cobre golpes e quedas */P.id=id;P.f6=1;if(/^(orc|ogre|goblin|demon)$/.test(L.headType||''))P.mood='bravo';P.quad=L.kind==='quad';P.gaitRefWalk=3;P.gaitRefRun=4.3;return P;};
E.buildSprite=E.buildUnit;
E.hasUnit=id=>!!F6.ELENCO[id];E.unitName=id=>(F6.ELENCO[id]||{}).nome||id;E.unitH=id=>(F6.ELENCO[id]||{}).h||2;
E.unitFac=id=>F6.FAC[(F6.ELENCO[id]||{}).fac]||'';
// ---- herói: classe → traje; raridade da armadura equipada → metal, filetes e gemas
const HAT={kdate:'elmo_crista',plume:'elmo_pluma',turban:'turbante',griothat:'chapeu',crown:'coroa',fez:'fez',geles:'turbante',headdress:'cocar',conical:'conico',circlet:'diadema',hornhelm:'elmo_chifres',wizard:'chapeu_mago',spikehelm:'elmo_pontudo',onimask:'mascara',hood:'capuz',straw:'conico',jingasa:'conico'};
const OUTF={guardiao:'cavaleiro',feiticeira:'mago',domador:'barbaro',cacadora:'arqueiro'};
E.heroLook6=function(L,cls,rar){const hairMap={short:'short',wild:'wild',ponytail:'ponytail',long:'long',bun:'bun',shaved:'shaved',topknot:'topknot',braid:'braid',locs:'locs',blackpower:'afro','':''};
 const o={id:'heroi',nome:L.nome,kind:'human',sex:L.fem?'f':'m',h:L.h||(L.fem?1.9:2),skin:L.skin,eye:L.eye,hair:hairMap[L.hair]!=null?hairMap[L.hair]:'short',hairC:L.hairC,beard:L.beard||'',
  outfit:OUTF[cls]||'cavaleiro',rar:rar,top:L.top,pants:L.pants,leather:'#5a3a22',helm:HAT[L.hat]||'',hatC:L.hatC,cape:L.cape||'',capeC:L.capeC,wings:L.wings||'',neck:L.neck||'',ears:L.ears||'',rings:L.rings||'',
  weaponC:L.weaponC,grp:L.grp,dual:L.dual,face:L.face,
  // v9.5: proporção anime/MMO (referência do dono): braços e pernas finos, pernas longas, mãos/pés menores, cabeça um pouco maior
  body:L.fem?{w:.9,d:.94,arm:.74,leg:.8,ms:.55,legL:1.07,neck:.9,hand:.86,foot:.86,headS:L.headS||1.05,heads:L.heads||8,sh:.94,hip:1.02}:{w:.95,d:.96,arm:.8,leg:.85,ms:.8,legL:1.06,neck:.94,hand:.9,foot:.9,headS:L.headS||1.03,heads:L.heads||8,sh:1.02}};
 const RACE={
  human:{headType:'human'},
  elf:{headType:'elf',body:{w:.96,legL:1.1,sh:.98,hip:.96}},
  dwarf:{headType:'human',body:{w:1.14,d:1.08,legL:.94,sh:1.12,hip:1.1,arm:1.04}},
  orc:{headType:'orc',body:{w:1.16,d:1.08,arm:1.1,leg:1.08,ms:1.12,hunch:.12}},
  demon:{headType:'demon',horns:1,hornS:1.08,hornC:'#3b1b1b',tail:'wolf',tailC:'#51221c',wings:'morcego',body:{w:1.02,arm:1.04,legL:1.02}},
  oni:{headType:'ogre',horns:1,hornS:1.22,hornC:'#efe2c4',tail:'wolf',tailC:'#6c3024',body:{w:1.18,d:1.12,arm:1.16,leg:1.1,ms:1.16,hunch:.08}}
 };
 const race=RACE[L.race]||RACE.human,baseBody=o.body,raceBody=race.body||{};const features=Object.assign({},race);delete features.body;Object.assign(o,features);o.body=Object.assign({},baseBody,raceBody,{headS:L.headS||baseBody.headS,heads:L.heads||8});
  const F={jade:['#247a62','#8fe0b6'],brasas:['#a3422e','#ffbf59'],feras:['#72502d','#c2d77a'],vento:['#315c7c','#9bd6e8']}[L.faction]||['#247a62','#8fe0b6'];o.fac=L.faction||'jade';o.teamC=F[0];o.teamL=F[1];
 if(cls==='guardiao'){o.wpn='espada';o.shield=1;o.shieldC=L.top;}else if(cls==='feiticeira'){o.wpn='cajado';}else if(cls==='domador'){o.wpn='garras';o.dual=1;o.furC='#6a4a2a';}else if(cls==='cacadora'){o.wpnL='arco';}
 if(cls==='guardiao'&&rar>=2)o.outfit='guerreiro';return o;};
const oldLook=E.heroLook;
E.heroLook=function(CH,equip){const L=oldLook(CH,equip);const eq=equip||CH.equip||{};L.cls=CH.cls;L.rar6=eq.armadura?(eq.armadura.rar|0):0;return L;};
/* v8: invólucro da v7 (esferas/caixas presas ao corpo) removido — ver equip8.js */
// ---- mascotes e invocações
const oldBeast=E.buildBeast,oldAnim=E.animBeast;const PET={lobo:'pet_lobo',raposa:'pet_raposa',pantera:'pet_pantera',panda:'pet_panda',espirito:'pet_espirito',sombrio:'lobo_sombrio'};
E.buildBeast=function(kind,col){if(PET[kind])return E.buildUnit(PET[kind]);if(E.hasUnit&&E.hasUnit(kind))return E.buildUnit(kind);return oldBeast(kind,col);};
E.animBeast=function(P,st,t,k){if(P.nb)return E.nbAnim(P,st,t,k,P.gaitSpeed||0);return oldAnim(P,st,t,k);};
// ---- monstros: tira o elenco do Castelos e cadastra o novo
const MT=E.MONSTERS;for(const k in MT)if(k.indexOf('c_')===0)delete MT[k];
function cm6(id,lv,o={}){const k=o.el?2.2:1,rg=!!o.rg;const L=F6.ELENCO[id];return Object.assign({n:L.nome+(o.el?' (elite)':''),lv,hp:Math.round((20+17*lv+1.5*lv*lv)*k),dmg:Math.round((3+2*lv)*(o.el?1.3:1)*(rg?.8:1)),spd:o.spd||3,
 xp:Math.round(8*Math.pow(lv,1.3)*(o.el?2.5:1)),ouro:[lv,lv*3*(o.el?2:1)],r:o.r||.7,alc:rg?7:(o.alc||1.7),cdA:rg?1.9:1.3,h:L.h||2,ranged:rg?1:0,pc:o.pc,el:o.el?1:0,spr:id,fac:E.unitFac(id),build:()=>E.buildUnit(id)},o.x||{});}
function boss(id,o){const L=F6.ELENCO[id];return Object.assign({n:L.nome,r:1.3,alc:3,cdA:1.6,h:L.h||2,chefe:1,esc:1,spr:id,fac:E.unitFac(id),spd:3.2,build:()=>E.buildUnit(id)},o);}
F6.ELENCO.rato_esgoto=F6.ELENCO.rato_esgoto||{kind:'quad',beast:'raposa',nome:'Rato de Esgoto',fac:'feras',h:.55,fur:'#5a524a',belly:'#8a7e70'};
F6.ELENCO.gnomo=F6.ELENCO.gnomo||Object.assign({},F6.ELENCO.goblin,{id:'gnomo',nome:'Gnomo Trapaceiro',h:1.15});
const L6=[['lobo_cinza',1,{spd:4}],['javali',2,{r:.9}],['goblin',3],['gnomo',3,{rg:1,pc:0xd8d0b0}],['goblin_xama',4,{rg:1,pc:0x7aff6a}],['lobo_sombrio',4,{spd:4.3}],['lobisomem',7,{el:1,r:1.1,spd:4}],
 ['bandido',4,{spd:3.8}],['bandida',5,{rg:1,pc:0xe8d9a8}],['lagarto',6],['lagarto_xama',6,{rg:1,pc:0x7aff9a}],['bruxa',8,{rg:1,pc:0x9aff4a}],
 ['orc_batedor',6,{rg:1,pc:0xe8d9a8}],['orc_guerreiro',7,{r:.9}],['orc_xama',8,{rg:1,pc:0xff7a2a}],['golem_areia',9,{el:1,r:1.2}],
 ['diabrete',8,{spd:4.2}],['elemental_fogo',9,{rg:1,pc:0xff7a2a}],['golem_magma',10,{el:1,r:1.2}],['zumbi',5],['esq_arqueiro',5,{rg:1,pc:0xd8d0b0}],['cavaleiro_caido',7],['espectro',8,{rg:1,pc:0xb090ff}],
 ['troll_gelo',10,{r:1.1,rg:1,pc:0x8a7a6a}],['elfa_sombria',10,{rg:1,pc:0xd0d8e8}],['lobo_gelo',9,{spd:4.3}]];
L6.forEach(([id,lv,o])=>{MT['n_'+id]=cm6(id,lv,o);});
try{MT.n_rato_esgoto=cm6('rato_esgoto',3,{spd:4.8,r:.45});MT.n_rato_esgoto.esc=.6;MT.n_rato_esgoto.xp=14;}catch(e){console.warn('rato',e);}
[['pantera_espectral',18,{spd:4.4,r:.9}],['urso_runico',19,{r:1.2}],['gigante_gelo',20,{el:1,r:1.4,alc:2.6}],['golem_cristal',21,{r:1.3}],['minotauro',22,{r:1.3,alc:2.4,spd:3.6}],['basilisco',21,{rg:1,pc:0x9aff3a,r:1}],['gargula',23,{spd:4}],['cavaleiro_espectral',24,{r:1}]].forEach(([id,lv,o])=>{MT['n_'+id]=cm6(id,lv,o);});
[['goblin_arqueiro',6,{rg:1,pc:0xe8d9a8}],['orc_berserker',13,{spd:4,r:1}],['lobo_infernal',12,{spd:4.6}],['esqueleto_mago',11,{rg:1,pc:0xff7a2a}],['golem_musgo',14,{el:1,r:1.3}]].forEach(([id,lv,o])=>{MT['n_'+id]=cm6(id,lv,o);});
MT.n_arauto_abismo=boss('arauto_abismo',{lv:28,hp:7200,dmg:70,xp:5200,ouro:[900,1400],alc:9,cdA:2,ranged:1,pc:0xc17aff,r:1.6});
MT.n_lobisomem_alfa=boss('lobisomem_alfa',{lv:9,hp:1300,dmg:28,xp:600,ouro:[150,260],spd:3.8});
MT.n_capitao_corvo=boss('capitao_corvo',{lv:8,hp:1100,dmg:24,xp:520,ouro:[160,240]});
MT.n_rei_lagarto=boss('rei_lagarto',{lv:11,hp:1900,dmg:33,xp:900,ouro:[220,340],r:1.4});
MT.n_gorrak=boss('gorrak',{lv:13,hp:2400,dmg:38,xp:1200,ouro:[260,400],r:1.4});
MT.n_senhor_brasas=boss('senhor_brasas',{lv:16,hp:3600,dmg:46,xp:2000,ouro:[400,600],alc:9,cdA:2,ranged:1,pc:0xff7a1a,r:1.5});
MT.n_senhora_inverno=boss('senhora_inverno',{lv:14,hp:2800,dmg:40,xp:1400,ouro:[300,460],alc:9,cdA:2.2,ranged:1,pc:0x9ae8ff});
MT.n_caveira=boss('caveira_dourada',{lv:8,hp:1450,dmg:25,xp:700,ouro:[180,280],r:1.15,alc:6.5,cdA:2.35,ranged:1,pc:0xffc642});
MT.lobo.molde='lobo_cinza';MT.esq.molde='esqueleto';MT.oni.molde='ogro';MT.rei.molde='rei_lich';
MT.lobo.build=()=>E.buildUnit('lobo_cinza');MT.lobo.n='Lobo Cinzento';
MT.esq.build=()=>E.buildUnit('esqueleto');MT.esq.n='Esqueleto Guerreiro';MT.esq.h=2;
MT.oni.build=()=>E.buildUnit('ogro');MT.oni.n='Ogro da Colina Vermelha';MT.oni.esc=1;MT.oni.h=3.3;
MT.rei.build=()=>E.buildUnit('rei_lich');MT.rei.n='Rei-Lich de Cinzas';MT.rei.esc=1;MT.rei.h=2.7;
// regiões renomeadas
const CN=[['Bosque Sombrio','3–9',0x4a3a2a],['Pântano dos Lamentos','6–11',0x3a4a2a],['Acampamento da Horda','6–13',0x6a2a1a],['Acampamento do Corvo','4–8',0x2a2a30],['Terras das Brasas','8–16',0x3a1a14]];
E.CAMPS.forEach((c,i)=>{if(CN[i]){c.n=CN[i][0];c.lv=CN[i][1];c.tenda=CN[i][2];}});
})();
