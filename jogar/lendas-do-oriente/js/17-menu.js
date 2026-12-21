// ===== V1: menu inicial e criação de personagem inspirados no fluxo do Torchlight 2 =====
{
const T=E.T,SAVE='lendas_v1_save',OPTK='lendas_v1_opts';
E.init(document.getElementById('view'));
const $=s=>document.querySelector(s);
let opts=E.load(OPTK,{cam2d:false,music:45});
const DIFS=[['Casual','Monstros mais fracos. Para conhecer a história.'],['Normal','O equilíbrio pensado para a primeira vez.'],['Veterano','Inimigos mais duros, mais experiência.'],['Elite','Para quem já domina a classe.']];
const REWORK_VERSION='9_8g',MAIN_KEY='lendas_v1_main_'+REWORK_VERSION,SELECT_KEY='lendas_v1_selected_'+REWORK_VERSION;
// v10.2/F4: saves das versões v9.8 e v10 definitiva usavam a chave simples.
// Copia o personagem legado para o slot principal apenas se ele ainda não existir;
// conserva a chave antiga e nunca sobrescreve um save atual.
const LEGACY_MAIN=(()=>{if(E.load(MAIN_KEY,null))return null;const old=E.load(SAVE,null);if(!old||typeof old!=='object'||!E.CLASSES[old.cls])return null;E.save(MAIN_KEY,old);return old;})();
const PRIMARY_MAIN=E.load(MAIN_KEY,null)||LEGACY_MAIN;
const CLASS_INFO={guardiao:['Guerreiro','Lian','#a83d32','morcego'],feiticeira:['Mago','Mei','#48a8ef','cristal'],domador:['Invocador','Ruan','#b8a98a','sombra'],cacadora:['Arqueiro','Yara','#68a8ef','penas']};
const TEST_PRESETS=[
 {key:'lendas_v1_test_guardiao_50_'+REWORK_VERSION,cls:'guardiao',lv:50,displayName:'Hao Lin'},
 {key:'lendas_v1_test_feiticeira_50_'+REWORK_VERSION,cls:'feiticeira',lv:50,displayName:'Mei'},
 {key:'lendas_v1_test_domador_50_'+REWORK_VERSION,cls:'domador',lv:50,displayName:'Ruan'},
 {key:'lendas_v1_test_cacadora_50_'+REWORK_VERSION,cls:'cacadora',lv:50,displayName:'Yara'}
];
const ROSTER_META=[{key:MAIN_KEY,cls:PRIMARY_MAIN&&E.CLASSES[PRIMARY_MAIN.cls]?PRIMARY_MAIN.cls:'guardiao',lv:Math.max(1,Math.min(150,Math.floor(Number(PRIMARY_MAIN?.lvl)||1))),displayName:(typeof PRIMARY_MAIN?.nome==='string'&&PRIMARY_MAIN.nome.trim())||'Lian',primary:true},...TEST_PRESETS.map(p=>({...p,primary:false}))];
let selectedKey=localStorage.getItem(SELECT_KEY)||MAIN_KEY;
function makeRosterCharacter(cls,lvl,displayName){const C=E.CLASSES[cls],info=CLASS_INFO[cls],stats=Object.assign({},C.base);if(lvl>=50){stats[C.main]+=147;stats.con+=98;}
 const wing=info[3],palette={guardiao:'#55201f',feiticeira:'#6b53c9',domador:'#4b4438',cacadora:'#315f9b'}[cls];
 const item=(slot,nome,armor,dmg,vis)=>({slot,nome,rar:1,lv:lvl,tier:5,refine:3,armor,dmg,valor:80,bonus:{},vis});
 const equip=lvl>=50?{arma:item('arma',{guardiao:'Lâmina da Muralha',feiticeira:'Cajado do Véu',domador:'Garras de Osso',cacadora:'Arco da Lua'}[cls],0,45),armadura:item('armadura','Armadura de teste · nível 50',35,0),elmo:item('elmo','Elmo de teste · nível 50',14,0),calca:item('calca','Grevas de teste',10,0),luvas:item('luvas','Manoplas de teste',8,0),botas:item('botas','Botas de teste',8,0),escudo:item('escudo','Égide de teste',16,0),costas:item('costas','Capa e asas de teste',{guardiao:'Escamas do Dragão Rubro',feiticeira:'Asas Élficas Prismáticas',domador:'Ossário Alado',cacadora:'Penas da Aurora'}[cls],0,{cape:'real',capeC:palette,wings:wing})}:{};
 return{cls,gender:cls==='feiticeira'||cls==='cacadora'?'f':'m',face:1,hair:cls==='guardiao'?1:3,hairColor:E.HAIRC[cls==='feiticeira'?7:0],skin:E.SKINS[1],nome:displayName,lvl,tiers5:1,xp:0,pts:0,ouro:lvl>=50?1200:20,dif:'Normal',stats,app:{},equip,pet:null,unlock:lvl>=50?{capa:1,asa:1,capaK:5,asaK:5}:{capa:0,asa:0,capaK:0,asaK:0},worldMapUnlocked:lvl>=50?1:0};}
function rosterEntry(key,cls,lvl,displayName){let ch=E.load(key,null);if(!ch||typeof ch!=='object'||ch.cls!==cls){ch=makeRosterCharacter(cls,lvl,displayName);E.save(key,ch);}else if(ch.nome!==displayName){ch.nome=displayName;E.save(key,ch);}return ch;}
function mainEntry(){return rosterEntry(MAIN_KEY,'guardiao',1,'Lian');}
function testEntries(){return TEST_PRESETS.map(p=>rosterEntry(p.key,p.cls,p.lv,p.displayName));}
/* 19/12: heróis de "Criar novo" agora têm save próprio e aparecem na lista (antes um gravava por cima do outro e sumia do menu) */
const CRIADOS='lendas_v1_criados';
function syncCriados(){for(let i=ROSTER_META.length-1;i>=0;i--)if(ROSTER_META[i].criado)ROSTER_META.splice(i,1);
 const ks=(E.load(CRIADOS,[])||[]).slice(),old=E.load(SAVE,null),mn=E.load(MAIN_KEY,null);if(old&&E.CLASSES[old.cls]&&!(mn&&mn.nome===old.nome&&mn.cls===old.cls))ks.unshift(SAVE);
 const novos=[];for(const key of ks){const c=E.load(key,null);if(c&&typeof c==='object'&&E.CLASSES[c.cls])novos.push({key,cls:c.cls,lv:Math.max(1,Math.min(150,Math.floor(Number(c.lvl)||1))),displayName:(typeof c.nome==='string'&&c.nome.trim())||'Herói',primary:false,criado:true});}
 ROSTER_META.splice(1,0,...novos);}
syncCriados();
function rosterEntries(){syncCriados();return ROSTER_META.map(p=>({meta:p,ch:rosterEntry(p.key,p.cls,p.lv,p.displayName)}));}
const look={cls:'guardiao',gender:'m',face:0,hair:0,hairColor:E.HAIRC[0],skin:E.SKINS[1],nome:'',dif:'Normal',hardcore:false,app:{}};
// v3: editor de aparência completo (peças do Estúdio de Personagens 3D)
const CAT=(window.LB&&LB.CAT)||{};let apTab='corpo';
const PAL_SKIN=['#f6dcc4','#f3d2b3','#e8c09a','#e0b48f','#d39a6e','#c68d62','#a8704a','#8d5a3b','#6e4430','#5c3a26','#4a2e1e','#3a2418'];
const PAL_HAIR=['#1b1512','#2b2433','#4a2c1a','#6a3a1e','#8a5a2b','#b07a3a','#d8b56a','#e8e2d4','#9a9a9a','#b03a2e','#d86a2a','#2d4a8a','#5a8a3a','#7a3fa0','#e05a8a'];
const PAL_CL=['#efe6d4','#1d1b1a','#3a3734','#6f6b65','#c9382a','#8a2b3a','#d97706','#e0b84a','#2f6b48','#2f8f6a','#3f6b3a','#2f6fa8','#24346e','#2f4a7a','#552990','#6a3fa0','#7a5a2e','#5a3a22','#c9a66a','#f2c4c8'];
const PAL_EYE=['#3a2a1e','#1a1210','#2f8f9a','#2a6ad8','#3fbf6a','#8a5a2b','#9a9a9a','#d8b24a','#b03a2e','#7a3fa0'];

// ---------- MENU PRINCIPAL ----------
let menuStage,menuPickHandler=null;
function buildMenu(){
 const st=E.stage({bg:0x241a25,sky:0x8e6874,gr:0x211821,hi:.7,si:.5,sun:0xffbd79,fog:false,fov:38});st.scene.fog=null;st.scene.background=null;
 const lineup=rosterEntries().map(({meta,ch})=>({key:meta.key,ch,primary:meta.primary})),heroes=[];
  lineup.forEach(({key,ch,primary})=>{const cls=ch.cls in E.CLASSES?ch.cls:'guardiao';let hero;try{hero=E.buildHero(ch);}catch(err){console.warn('Menu: modelo de '+cls+' não carregou; usando corpo seguro.',err);try{hero=E.buildHeroOld(ch);}catch(err2){console.error('Menu: não foi possível criar '+cls,err2);return;}}hero.root.userData.rosterKey=key;hero.root.rotation.y=.15;st.scene.add(hero.root);
  const plinth=new T.Mesh(new T.CylinderGeometry(primary?.76:.62,primary?.9:.74,.24,32),E.M(0x51402c,{roughness:.72,metalness:.22}));plinth.position.set(0,.13,0);plinth.castShadow=plinth.receiveShadow=true;st.scene.add(plinth);
  const ring=new T.Mesh(new T.RingGeometry(primary?.82:.68,primary?.94:.8,48),new T.MeshBasicMaterial({color:0x8c7041,transparent:true,opacity:.8,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;st.scene.add(ring);
  const light=new T.PointLight(E.CLASSES[cls].cor,0,5);st.scene.add(light);heroes.push({key,cls,hero,plinth,ring,light,primary});});

  const arrange=(key)=>{const focus=heroes.find(h=>h.key===key)||heroes[0];heroes.forEach(h=>{const on=h===focus;h.hero.root.visible=on;h.plinth.visible=on;h.ring.visible=on;h.light.visible=on;if(!on){h.light.intensity=0;return;}h.hero.root.position.set(0,0,1);h.hero.root.scale.setScalar(1.82);h.plinth.position.set(0,.13,1);h.plinth.scale.setScalar(1.18);h.ring.position.set(0,.26,1);h.ring.scale.setScalar(1.16);h.light.position.set(0,2.55,1.25);h.ring.material.color.setHex(0xffd56a);h.ring.material.opacity=.98;h.light.intensity=1.1;});};
  // v9.9: fundo vivo do menu — a ÁRVORE MÁGICA (símbolo do jogo) pulsando atrás do herói, chão de musgo escuro e névoa roxa
  let magic=null;try{if(E.MENU_MAGIC_TREE&&E.buildMagicTree){ /* v9.9: desligado a pedido do dono (deixar para depois) */magic=E.buildMagicTree(1.25,true);magic.position.set(-2.6,0,-9.5);magic.rotation.y=.6;st.scene.add(magic);
   const gnd=new T.Mesh(new T.CircleGeometry(30,48),E.M(0x1c1620,{roughness:1}));gnd.rotation.x=-Math.PI/2;gnd.position.y=-.01;gnd.receiveShadow=true;st.scene.add(gnd);st.scene.fog=new T.FogExp2(0x2a1d33,.035);}}catch(err){console.warn('Árvore do menu indisponível',err);}
  arrange(selectedKey);
  menuStage={st,heroes,setSelected:arrange,tick:(dt,t)=>{heroes.forEach(h=>E.animHero(h.hero,'idle',t,0));if(magic&&E.tickMagicTrees)E.tickMagicTrees([magic],dt,t);st.cam.position.set(Math.sin(t*.035)*.12,2.35,10.8);st.cam.lookAt(0,1.85,.55);}};
  if(E.canvas){if(menuPickHandler)E.canvas.removeEventListener('pointerdown',menuPickHandler);menuPickHandler=e=>{if(!document.getElementById('menu')?.classList.contains('on')||menuStage?.st!==st)return;const hit=E.pick(e,st.cam,heroes.map(h=>h.hero.root));if(!hit)return;let obj=hit.object;while(obj&&!obj.userData?.rosterKey)obj=obj.parent;if(obj?.userData?.rosterKey)selectRoster(obj.userData.rosterKey);};E.canvas.addEventListener('pointerdown',menuPickHandler);}
}
function rosterCard(meta,ch){const cls=ch.cls in E.CLASSES?ch.cls:'guardiao',C=E.CLASSES[cls],selected=selectedKey===meta.key;return`<button class="d2-char${selected?' selected':''}" data-roster-key="${meta.key}" role="option" aria-selected="${selected}">${ch.nome}<span class="roster-primary">${meta.primary?'PERSONAGEM PRINCIPAL':''}</span><span class="roster-level">${C.nome} · Nível ${ch.lvl||1}</span></button>`;}
function selectRoster(key){if(!ROSTER_META.some(p=>p.key===key))return;selectedKey=key;localStorage.setItem(SELECT_KEY,key);renderRoster();try{menuStage&&menuStage.setSelected(key);}catch(err){console.warn('Destaque 3D da seleção indisponível:',err);}}
function renderRoster(){if(!ROSTER_META.some(p=>p.key===selectedKey)){selectedKey=MAIN_KEY;localStorage.setItem(SELECT_KEY,MAIN_KEY);}
 const rl=document.querySelector('#menu .roster-label');if(rl)rl.textContent='PERSONAGENS DISPONÍVEIS · '+rosterEntries().length;$('#characterList').innerHTML=rosterEntries().map(({meta,ch})=>rosterCard(meta,ch)).join('');
 $('#characterList').onclick=e=>{const b=e.target.closest('[data-roster-key]');if(b)selectRoster(b.dataset.rosterKey);};
 try{menuStage&&menuStage.setSelected(selectedKey);}catch(err){console.warn('Não foi possível destacar o modelo 3D:',err);}}
function renderSafeRoster(){const list=$('#characterList');if(!list)return;list.innerHTML=ROSTER_META.map(p=>`<button class="d2-char${p.key===selectedKey?' selected':''}" data-roster-key="${p.key}" role="option" aria-selected="${p.key===selectedKey}">${p.displayName}<span class="roster-primary">${p.primary?'PERSONAGEM PRINCIPAL':''}</span><span class="roster-level">${CLASS_INFO[p.cls][0]} · Nível ${p.lv}</span></button>`).join('');list.onclick=e=>{const b=e.target.closest('[data-roster-key]');if(b)selectRoster(b.dataset.rosterKey);};}
function selectedCharacter(){renderRoster();const meta=ROSTER_META.find(p=>p.key===selectedKey)||ROSTER_META[0];return{key:meta.key,ch:rosterEntry(meta.key,meta.cls,meta.lv,meta.displayName)};}
function showBootWarning(id,text){let warning=document.getElementById(id);if(!warning){warning=document.createElement('div');warning.id=id;warning.style.cssText='position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:120;max-width:min(92vw,760px);padding:10px 16px;border:1px solid #d8b24a;background:#21170f;color:#ffe7bb;font:700 13px/1.4 system-ui,sans-serif;box-shadow:0 4px 18px #000b';document.body.appendChild(warning);}warning.textContent=text;}
function showMenu(){let failure=null,phase='lista';menuStage=null;screen('menu');document.getElementById('menu').classList.remove('menu-fallback');try{renderRoster();}catch(err){failure=err;console.error('Falha ao montar a lista de personagens:',err);try{renderSafeRoster();}catch(safeErr){console.error('Falha também na lista de segurança:',safeErr);}}
 phase='cena 3D';try{buildMenu();}catch(err){failure=failure||err;menuStage=null;console.error('Falha ao montar a cena do menu:',err);}
 phase='ativação da cena 3D';if(menuStage)try{E.show(menuStage.st.scene,menuStage.st.cam,menuStage.tick);}catch(err){failure=failure||err;menuStage=null;console.error('Falha ao ativar a cena do menu:',err);}
 if(!menuStage||failure)document.getElementById('menu').classList.add('menu-fallback');if(failure)showBootWarning('menuBootError',`Falha na ${phase}: ${failure.message||String(failure)}. A lista de cinco personagens permanece disponível.`);else document.getElementById('menuBootError')?.remove();}
function screen(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));document.body.classList.toggle('menu-scene',id==='menu');}
$('#bNew').onclick=()=>startCreate();
$('#bOverYes').onclick=()=>{modal(null);startCreate();};
$('#bCont').onclick=()=>{const q=selectedCharacter();if(q&&q.ch)play(q.ch,q.key);};
const optTabs=[...document.querySelectorAll('[data-opt-tab]')],optPages=[...document.querySelectorAll('[data-opt-page]')];
function setOptTab(k){optTabs.forEach(b=>{const on=b.dataset.optTab===k;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));});optPages.forEach(p=>p.classList.toggle('on',p.dataset.optPage===k));}
$('#bOpts').onclick=()=>{$('#oCam').checked=!!opts.cam2d;const music=Math.round((E.musicVol?E.musicVol():+(localStorage.getItem('lendas_music_vol')??.45))*100),ambient=Math.round((E.sfxVol?E.sfxVol():+(localStorage.getItem('lendas_sfx_vol')??.55))*100);$('#oMusic').value=music;$('#oMusicValue').value=music+'%';$('#oAmbient').value=ambient;$('#oAmbientValue').value=ambient+'%';setOptTab('geral');modal('#mOpts');};
$('#oCam').onchange=e=>{opts.cam2d=e.target.checked;E.save(OPTK,opts);};
optTabs.forEach(b=>b.addEventListener('click',()=>setOptTab(b.dataset.optTab)));
$('#oMusic').addEventListener('input',e=>{const v=+e.target.value;opts.music=v;$('#oMusicValue').value=v+'%';if(E.musicVol)E.musicVol(v/100);else{localStorage.setItem('lendas_music_vol',v/100);window.dispatchEvent(new CustomEvent('lendas:musicvolume',{detail:v/100}));}E.save(OPTK,opts);});
$('#oAmbient').addEventListener('input',e=>{const v=+e.target.value;$('#oAmbientValue').value=v+'%';if(E.sfxVol)E.sfxVol(v/100);});
$('#bCred').onclick=()=>modal('#mCred');
$('#bNews').onclick=()=>modal('#mNews');
// As novidades ficam disponíveis pelo botão do menu. Não cobrir a tela inicial no boot.
$('#bQuit').onclick=()=>modal('#mQuit');
document.querySelectorAll('[data-closem]').forEach(b=>b.onclick=()=>modal(null));
function modal(sel){document.querySelectorAll('.modal').forEach(m=>m.classList.remove('on'));if(sel)$(sel).classList.add('on');}

// ---------- CRIAÇÃO (Classe → Aparência → Mascote → Nome e dificuldade) ----------
let cs,hero,step=0,rotY=0,drag=null;
function buildCreate(){
 const st=E.stage({bg:0x120f0c,sky:0xcfc0a0,gr:0x1a1208,hi:.55,si:1.1,fogN:9,fogF:26,fov:30});
 const fl=new T.Mesh(new T.CircleGeometry(16,40),new T.MeshStandardMaterial({color:0x2a231a,roughness:.9}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;st.scene.add(fl);
 const ped=E.pedestal(1.3,0xd8b24a);st.scene.add(ped);
 const rune=new T.Mesh(new T.RingGeometry(2.2,2.35,48),new T.MeshBasicMaterial({color:0xd8b24a,transparent:true,opacity:.35,side:T.DoubleSide}));rune.rotation.x=-Math.PI/2;rune.position.y=.02;st.scene.add(rune);
 const spot=new T.SpotLight(0xffe2b0,1.4,20,.5,.6);spot.position.set(0,8,4);spot.target.position.set(0,1,0);spot.castShadow=true;st.scene.add(spot,spot.target);
 const back=new T.PointLight(0x3fd6a0,.8,10);back.position.set(-2,2.5,-3);st.scene.add(back);
 [-1,1].forEach(s=>{for(let i=0;i<3;i++){const c=E.cyl(.35,.4,6,E.M(0x3a3028),8);c.position.set(s*(5+i*1.4),3,-4-i*2);st.scene.add(c);}});
 cs={st,ped,rune};
 st.cam.position.set(0,1.9,8.2);st.cam.lookAt(0,1.3,0);
}
function v7PreviewEquip(){const c=look.cls||'guardiao',mk=(slot,nome,armor,dmg)=>({slot,nome,rar:0,lv:1,tier:1,refine:0,armor,dmg,bonus:{}});look.equip=Object.assign({calca:mk('calca',E.G8.nome(c,'calca',1),2,0),luvas:mk('luvas',E.G8.nome(c,'luvas',1),1,0),armadura:mk('armadura',({guardiao:'Couraça do Vigia de Jade',feiticeira:'Manto da Conjuradora de Jade',domador:'Gibão do Caçador de Jade',cacadora:'Couraça da Batedora de Jade'})[c],5,0),elmo:mk('elmo',({guardiao:'Elmo da Guarda de Jade',feiticeira:'Capuz Rúnico de Jade',domador:'Capuz das Feras de Jade',cacadora:'Elmo da Batedora de Jade'})[c],2,0),botas:mk('botas',({guardiao:'Grevas do Bastião de Jade',feiticeira:'Botas do Vórtice de Jade',domador:'Botas do Rastreador de Jade',cacadora:'Botas de Passo Silencioso'})[c],2,0),arma:mk('arma',({guardiao:'Espada Curta de Jade',feiticeira:'Cajado de Bétula',domador:'Garras de Caçador',cacadora:'Arco de Batedora'})[c],0,3),escudo:mk('escudo',c==='feiticeira'?'Égide de Jade':'Escudo do Portão de Jade',3,0)},look.equip||{});}
function rebuildHero(){v7PreviewEquip();if(step===1&&(apTab==='rosto'||apTab==='cabelo')&&look.equip){look.equip=Object.assign({},look.equip);delete look.equip.elmo;look.app=look.app||{};}/* v10: sem elmo enquanto edita rosto e cabelo */if(hero)cs.ped.remove(hero.root);hero=E.buildHero(look);hero.root.position.y=.42;hero.root.rotation.y=rotY;cs.ped.add(hero.root);}
// v10: CRIADOR DE ROSTOS estilo PRISTON TALE (arranjo: rosto em close + escolha por setas entre rostos prontos; arte própria) + ajuste fino opcional
const FACE_SETS={m:[
 {n:'Herói',f:{}},{n:'Guerreiro',f:{w:1.08,jaw:1.25,chin:1.15,eyeS:.9,tilt:-.08,brow:1.4,browA:-.12,noseL:1.1}},{n:'Nobre',f:{w:.95,jaw:.95,chin:1.2,eyeS:.95,eyeX:.96,brow:1.1,browA:.05,noseL:1.15,noseW:.85,mouth:.9}},
 {n:'Jovem',f:{w:.96,jaw:.9,chin:.9,eyeS:1.15,eyeY:.3,brow:.9,noseL:.8,mouth:.85}},{n:'Feroz',f:{w:1.1,jaw:1.3,chin:1.3,eyeS:.85,tilt:.18,brow:1.6,browA:-.3,browY:-.4,noseW:1.2,mouth:1.15}},
 {n:'Sábio',f:{w:.98,jaw:1,chin:1.05,eyeS:.9,tilt:-.12,brow:1.2,browA:.18,noseL:1.25,mouth:.95}},{n:'Sombrio',f:{w:1.02,jaw:1.1,chin:1.1,eyeS:.88,tilt:.25,brow:1.3,browA:-.2,cheek:1.4}},{n:'Alegre',f:{w:1.04,jaw:.92,cheek:1.5,eyeS:1.08,tilt:-.15,browA:.15,browY:.3,mouth:1.15,lips:1.2}}],
 f:[{n:'Heroína',f:{}},{n:'Doce',f:{w:.96,jaw:.9,chin:.9,eyeS:1.15,eyeY:.2,tilt:-.1,browA:.12,noseL:.8,mouth:.85,lips:1.2}},{n:'Guerreira',f:{w:1.02,jaw:1.1,chin:1.1,eyeS:.95,tilt:.16,brow:1.2,browA:-.15,mouth:1}},
 {n:'Mística',f:{w:.94,chin:1.2,eyeS:1.05,tilt:.22,brow:.9,browA:.1,noseL:.9,noseW:.85,lips:1.25}},{n:'Nobre',f:{w:.95,jaw:.95,chin:1.15,eyeS:.98,eyeX:.95,browA:.06,noseL:1,noseW:.85,mouth:.88}},
 {n:'Feroz',f:{w:1.04,jaw:1.15,eyeS:.92,tilt:.28,brow:1.3,browA:-.25,browY:-.3,mouth:1.05}},{n:'Serena',f:{w:.97,eyeS:1.05,tilt:-.18,browA:.2,browY:.25,mouth:.9,lips:1.1}},{n:'Sombria',f:{w:.98,jaw:1.05,eyeS:.95,tilt:.3,brow:1.1,browA:-.18,cheek:1.4,lips:1.3}}]};
E.FACE_SETS=FACE_SETS;
const FACE_SLIDERS=[['w','Largura do rosto',.85,1.2],['jaw','Mandíbula',.75,1.4],['chin','Queixo',.7,1.5],['cheek','Maçãs do rosto',.5,1.8],['eyeS','Tamanho dos olhos',.8,1.25],['eyeX','Distância dos olhos',.88,1.12],['eyeY','Altura dos olhos',-.6,.6],['tilt','Inclinação dos olhos',-.35,.35],['brow','Espessura da sobrancelha',.6,1.8],['browA','Ângulo da sobrancelha',-.4,.4],['browY','Altura da sobrancelha',-.6,.6],['noseL','Comprimento do nariz',.7,1.4],['noseW','Largura do nariz',.7,1.4],['mouth','Largura da boca',.75,1.3],['lips','Lábios',.7,1.4]];
let faceZoom=0;
function startCreate(){buildCreate();step=0;rotY=0;look.nome='Lian';rebuildHero();
 E.show(cs.st.scene,cs.st.cam,(dt,t)=>{if(!drag)rotY+=dt*.25;hero.root.rotation.y=rotY;E.animHero(hero,'pose',t,0);cs.rune.rotation.z+=dt*.2;
  const tx=0;cs.st.cam.position.x+=(tx-cs.st.cam.position.x)*Math.min(1,dt*4);const zt=(step===1&&(apTab==='rosto'||apTab==='cabelo'))?1:0;faceZoom+=(zt-faceZoom)*Math.min(1,dt*3);const hy=(hero&&hero.root?(look.app&&look.app.h||2)*.93+.42:2.3);cs.st.cam.position.y=1.9+(hy-1.9)*faceZoom;cs.st.cam.position.z=8.2-(8.2-1.6)*faceZoom;cs.st.cam.lookAt(cs.st.cam.position.x,1.3+(hy-1.3)*faceZoom,0);if(faceZoom>.5&&!drag)rotY+=(Math.sin(t*.6)*.5-rotY)*dt*1.5;});
 renderClassList();renderStep();screen('create');}
E.canvas.addEventListener('pointerdown',e=>{if(!$('#create').classList.contains('on'))return;drag={x:e.clientX,r:rotY};});
addEventListener('pointermove',e=>{if(drag){rotY=drag.r+(e.clientX-drag.x)*.012;}});
addEventListener('pointerup',()=>drag=null);
const hex=c=>'#'+c.toString(16).padStart(6,'0');
function renderClassList(){$('#clsList').innerHTML=E.CLS_ORDER.map(k=>{const c=E.CLASSES[k];return`<button class="cls${look.cls===k?' on':''}" data-cls="${k}" style="--c:${hex(c.cor)}"><i></i><span><b>${c.nome}</b><small>${c.papel}</small></span></button>`;}).join('');}
$('#clsList').onclick=e=>{const b=e.target.closest('[data-cls]');if(!b)return;look.cls=b.dataset.cls;renderClassList();rebuildHero();if(step===0)renderStep();};
const STEPS=['Classe','Aparência','Nome e dificuldade'];
function arrow(lbl,key,list){return`<div class="arow"><span>${lbl}</span><button data-arr="${key}" data-d="-1" aria-label="anterior">‹</button><b>${list[look[key]]}</b><button data-arr="${key}" data-d="1" aria-label="próximo">›</button></div>`;}
function renderStep(){
 $('#steps').innerHTML=STEPS.map((s,i)=>`<li class="${i===step?'on':i<step?'done':''}"><b>${i+1}</b>${s}</li>`).join('');
 const C=E.CLASSES[look.cls];let h='';
 if(step===0){const mx=11;h=`<h2>${C.nome}</h2><p class="muted">${C.papel}</p><p>${C.desc}</p>
  <div class="stats">${[['str','Força'],['int','Inteligência'],['dex','Destreza'],['con','Constituição']].map(([k,n])=>`<div><span>${n}</span><i><s style="width:${C.base[k]/mx*100}%"></s></i><b>${C.base[k]}</b></div>`).join('')}</div>
  <h4>Habilidades</h4><ul class="sk">${C.skills.map(s=>`<li><em style="--c:${hex(s.cor)}"></em><span><b>${s.n}</b> <small>nível ${s.lv}</small><br><small>${s.d}</small></span></li>`).join('')}</ul>`;}
 if(step===1){const L=E.heroLook(look);const tabs=[['raca','Raça'],['corpo','Corpo'],['rosto','Rosto'],['cabelo','Cabelo'],['roupa','Roupa'],['acess','Acessórios'],['faccao','Facção']];
  const sel=(k,lbl,cat,skip)=>`<label class="apf"><span>${lbl}</span><select data-ap="${k}">${Object.entries(cat||{}).filter(([v])=>!(skip||[]).includes(v)).map(([v,o])=>`<option value="${v}" ${(L[k]||'')===v?'selected':''}>${o.n}</option>`).join('')}</select></label>`;
  const sw=(k,lbl,pal)=>`<div class="sw"><span>${lbl}</span><div>${pal.map(c=>`<button data-apc="${k}" data-c="${c}" class="${(L[k]||'').toLowerCase()===c?'on':''}" style="background:${c}" aria-label="${lbl}"></button>`).join('')}<input type="color" data-apcol="${k}" value="${/^#[0-9a-f]{6}$/i.test(L[k]||'')?L[k]:'#888888'}" title="outra cor"></div></div>`;
  const rng=(k,lbl,min,max,st,val)=>`<label class="apf"><span>${lbl}</span><input type="range" data-apr="${k}" min="${min}" max="${max}" step="${st}" value="${val}"></label>`;
  h=`<h2>Aparência</h2><p class="muted">Arraste o personagem para girar. Tudo pode ser trocado depois por itens do jogo.</p>
  <div class="aptabs">${tabs.map(([k,n])=>`<button data-apt="${k}" class="${apTab===k?'on':''}">${n}</button>`).join('')}</div>`;
  if(apTab==='corpo')h+=`<div class="seg"><button class="${look.gender==='m'?'on':''}" data-g="m">Masculino</button><button class="${look.gender==='f'?'on':''}" data-g="f">Feminino</button></div>
   ${rng('h','Altura',1.7,2.25,.01,L.h)}${rng('w','Porte',.82,1.35,.01,L.w)}
   <label class="apf"><span>Musculatura</span><select data-ap="muscle"><option value="">Normal</option><option value="1" ${L.muscle?'selected':''}>Musculoso</option></select></label>${sw('skin','Pele',PAL_SKIN)}`;
  if(apTab==='raca')h+=`<label class="apf"><span>Raça</span><select data-ap="race"><option value="human" ${(L.race||'human')==='human'?'selected':''}>Humano — proporções equilibradas</option><option value="elf" ${L.race==='elf'?'selected':''}>Elfo — orelhas pontudas e silhueta esguia</option><option value="dwarf" ${L.race==='dwarf'?'selected':''}>Anão — tronco e ombros largos, base firme</option><option value="orc" ${L.race==='orc'?'selected':''}>Orc — mandíbula marcada e postura pesada</option><option value="demon" ${L.race==='demon'?'selected':''}>Demônio — chifres, cauda e asas</option><option value="oni" ${L.race==='oni'?'selected':''}>Oni — porte robusto, chifres e traços ogros</option></select></label><p class="muted">A raça altera a silhueta e os traços do modelo. Classe, rosto, cabelo e equipamento continuam personalizáveis.</p>`;
   if(apTab==='rosto'){const g=look.gender==='f'?'f':'m',FS=FACE_SETS[g],fi=(look.app&&look.app.faceI|0)%FS.length,fc=Object.assign({w:1,jaw:1,chin:1,cheek:1,eyeS:1,eyeX:1,eyeY:0,tilt:0,brow:1,browA:0,browY:0,noseL:1,noseW:1,mouth:1,lips:1},(look.app&&look.app.face)||{});
    h+=`<div class="pt-face"><button class="pt-arr" data-face="-1" aria-label="Rosto anterior">◀</button><div class="pt-face-name"><small>ROSTO</small><b>${FS[fi].n}</b><i>${fi+1} / ${FS.length}</i></div><button class="pt-arr" data-face="1" aria-label="Próximo rosto">▶</button></div>
    <div class="pt-face"><button class="pt-arr" data-hairstep="-1">◀</button><div class="pt-face-name"><small>CABELO</small><b>${(CAT.hair&&CAT.hair[L.hair]&&CAT.hair[L.hair].n)||L.hair||'—'}</b></div><button class="pt-arr" data-hairstep="1">▶</button></div>
    <details class="pt-fine"><summary>Ajuste fino do rosto</summary>${FACE_SLIDERS.map(([k,n,a,b])=>`<label class="apf"><span>${n}</span><input type="range" data-face-k="${k}" min="${a}" max="${b}" step=".01" value="${fc[k]}"></label>`).join('')}</details>`;}
   if(apTab==='rosto')h+=`${rng('heads','Proporção (cabeças por altura)',7.5,8.5,.1,L.heads||8)}${rng('headS','Ajuste de escala da cabeça',.82,1.28,.01,L.headS||1)}${sw('eye','Cor dos olhos',PAL_EYE)}${sel('beard','Barba e bigode',CAT.beard)}${sel('facepaint','Pintura e marcas',CAT.facepaint)}${sel('ears','Brincos',CAT.ears)}`;
  if(apTab==='cabelo')h+=`<div class="hairs">${Object.entries(CAT.hair||{}).map(([v,o])=>`<button data-aps="hair" data-v="${v}" class="${(L.hair||'')===v?'on':''}">${o.n}</button>`).join('')}</div>${sw('hairC','Cor do cabelo',PAL_HAIR)}`;
   if(apTab==='roupa')h+=`<div class="look-presets"><button data-preset="jade"><i style="--p1:#174f48;--p2:#4db487;--p3:#d7b451"></i>Jade</button><button data-preset="brasa"><i style="--p1:#4a1c1b;--p2:#bd4b2f;--p3:#e0a64e"></i>Brasa</button><button data-preset="lua"><i style="--p1:#242642;--p2:#637db3;--p3:#d8deee"></i>Lua</button><button data-preset="oas"><i style="--p1:#674b2b;--p2:#c49b58;--p3:#3b6d68"></i>Oásis</button></div>${sel('skirt','Estilo da roupa',CAT.skirt)}${sel('sleeve','Mangas',CAT.sleeve)}${sw('top','Cor da roupa',PAL_CL)}${sw('sl','Cor das mangas',PAL_CL)}${sw('pants','Cor da calça',PAL_CL)}${sw('skirtC','Cor da saia / túnica',PAL_CL)}${sw('shoe','Cor do calçado',PAL_CL)}`;
   if(apTab==='acess')h+=`${sel('hat','Chapéu',CAT.hat)}${sw('hatC','Cor do chapéu',PAL_CL)}${sel('neck','Colar',CAT.neck)}${sel('rings','Anéis e pulseiras',CAT.rings)}${sel('cape','Capa',CAT.cape)}${sw('capeC','Cor da capa',PAL_CL)}
   <p class="muted">Asas não aparecem aqui: elas são conquistadas em chefes e elites durante o jogo.</p>`;
   if(apTab==='faccao')h+=`<label class="apf"><span>Fação de origem</span><select data-ap="faction"><option value="jade" ${(L.faction||'jade')==='jade'?'selected':''}>Guardiões de Jade</option><option value="brasas" ${L.faction==='brasas'?'selected':''}>Clã das Brasas</option><option value="feras" ${L.faction==='feras'?'selected':''}>Clãs das Feras</option><option value="vento" ${L.faction==='vento'?'selected':''}>Ordem do Vento</option></select></label><p class="muted">Prévia visual de facção para a criação expandida da v10. A facção define paleta e identidade; a geração automática por IA fica planejada para uma etapa própria.</p>`;
  h+=`<div class="btns2"><button class="gbtn small" id="bRand">Aleatório</button><button class="gbtn small" id="bApReset">Padrão da classe</button></div>`;}
 if(step===2){h=`<h2>Nome e dificuldade</h2><label class="fld">Nome do herói<input id="heroName" maxlength="16" placeholder="Ex.: Lian" value="${look.nome}"></label>
  <div class="difs">${DIFS.map(([n,d])=>`<button data-dif="${n}" class="${look.dif===n?'on':''}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>
  <label class="chk"><input type="checkbox" id="hc" ${look.hardcore?'checked':''}> <span><b>Hardcore</b> — se morrer, o personagem é perdido.</span></label>`;}
 $('#opt').innerHTML=h;
 $('#bBack').textContent=step===0?'Menu':'Voltar';$('#bNext').textContent=step===2?'Começar a aventura':'Próximo';
 $('#bNext').classList.toggle('prim',step===2);
 const hn=$('#heroName');if(hn){hn.oninput=()=>{look.nome=hn.value;checkNext();};setTimeout(()=>hn.focus(),50);}
 const hc=$('#hc');if(hc)hc.onchange=()=>look.hardcore=hc.checked;
 checkNext();}
function checkNext(){$('#bNext').disabled=step===2&&!look.nome.trim();}
const rnd=a=>a[Math.floor(Math.random()*a.length)];
 function apSet(k,v){look.app=look.app||{};look.app[k]=v;if(k==='faction'){const P={jade:['#247a62','#22584c','#263b34','#368a6c'],brasas:['#a3422e','#652a28','#3b2824','#8f3a2b'],feras:['#72502d','#49351f','#34291d','#7a6238'],vento:['#315c7c','#263f58','#26313b','#477b98']}[v];if(P){look.app.top=P[0];look.app.sl=P[1];look.app.pants=P[2];look.app.skirtC=P[3];}}rebuildHero();}
$('#opt').addEventListener('change',e=>{const el=e.target;if(el.dataset.ap){apSet(el.dataset.ap,el.dataset.ap==='muscle'?!!el.value:el.value);renderStep();}if(el.dataset.apcol){apSet(el.dataset.apcol,el.value);renderStep();}});
$('#opt').addEventListener('input',e=>{const el=e.target;if(el.dataset.apr){apSet(el.dataset.apr,+el.value);}if(el.dataset.faceK){look.app=look.app||{};look.app.face=Object.assign({},look.app.face||{},{[el.dataset.faceK]:+el.value});rebuildHero();}});
$('#opt').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.face){const g=look.gender==='f'?'f':'m',FS=FACE_SETS[g];look.app=look.app||{};const i=((look.app.faceI|0)+(+d.face)+FS.length)%FS.length;look.app.faceI=i;look.app.face=Object.assign({},FS[i].f);rebuildHero();renderStep();return;}
 if(d.hairstep){const K=Object.keys(CAT.hair||{});if(K.length){const L=E.heroLook(look);const i=(K.indexOf(L.hair)+(+d.hairstep)+K.length)%K.length;apSet('hair',K[i]);renderStep();}return;}
 if(d.preset){const p={jade:{top:'#176b59',sl:'#22584c',pants:'#263b34',skirtC:'#368a6c',shoe:'#392e25',hatC:'#d9b44a',capeC:'#245c57'},brasa:{top:'#a43c2e',sl:'#652a28',pants:'#3b2824',skirtC:'#8f3027',shoe:'#35241e',hatC:'#e5ad46',capeC:'#70242a'},lua:{top:'#465d91',sl:'#30395e',pants:'#242c48',skirtC:'#526ca0',shoe:'#292b37',hatC:'#d8deee',capeC:'#36466c'},oas:{top:'#b28a4d',sl:'#775839',pants:'#51402d',skirtC:'#39716b',shoe:'#473525',hatC:'#3d6c65',capeC:'#955c32'}}[d.preset];look.app=Object.assign({},look.app,p);rebuildHero();renderStep();return;}
 if(d.apt){apTab=d.apt;renderStep();rebuildHero();return;}if(d.apc){apSet(d.apc,d.c);renderStep();return;}if(d.aps){apSet(d.aps,d.v);renderStep();return;}
 if(b.id==='bApReset'){look.app={};rebuildHero();renderStep();return;}
 if(d.g){look.gender=d.g;if(d.g==='f'&&look.hair===0)look.hair=3;}
 if(d.arr){const n=d.arr==='face'?E.FACES.length:E.HAIRS.length;look[d.arr]=(look[d.arr]+(+d.d)+n)%n;}
 if(d.hc)look.hairColor=+d.hc;if(d.sk)look.skin=+d.sk;
 if(b.id==='bRand'){look.gender=Math.random()<.5?'m':'f';const K=o=>Object.keys(o||{});look.app={skin:rnd(PAL_SKIN),hair:rnd(K(CAT.hair)),hairC:rnd(PAL_HAIR),eye:rnd(PAL_EYE),beard:look.gender==='m'?rnd(K(CAT.beard)):'',facepaint:Math.random()<.3?rnd(K(CAT.facepaint)):'',ears:rnd(K(CAT.ears)),top:rnd(PAL_CL),sl:rnd(PAL_CL),pants:rnd(PAL_CL),skirtC:rnd(PAL_CL),shoe:rnd(PAL_CL),hat:Math.random()<.4?rnd(K(CAT.hat)):'',hatC:rnd(PAL_CL),neck:rnd(K(CAT.neck)),capeC:rnd(PAL_CL),h:+(1.8+Math.random()*.3).toFixed(2),w:+(.9+Math.random()*.3).toFixed(2)};}
 if(d.dif)look.dif=d.dif;
 if(d.g||d.arr||d.hc||d.sk||b.id==='bRand')rebuildHero();renderStep();};
$('#bBack').onclick=()=>{if(step===0)showMenu();else{step--;renderStep();}};
$('#bNext').onclick=()=>{if(step<2){step++;renderStep();return;}
 const ch=Object.assign({},look,{nome:look.nome.trim(),pet:null,stats:Object.assign({},E.CLASSES[look.cls].base),lvl:1,xp:0,pts:0,ouro:20});
 const ck='lendas_v1_heroi_'+Date.now().toString(36);E.save(CRIADOS,[...(E.load(CRIADOS,[])||[]),ck]);E.save(ck,ch);selectedKey=ck;localStorage.setItem(SELECT_KEY,ck);play(ch,ck);};

// ---------- JOGO ----------
let gameStartInProgress=false;
async function play(ch,key=SAVE){if(gameStartInProgress||!ch)return;gameStartInProgress=true;const button=$('#bCont');if(button)button.disabled=true;document.getElementById('gameBootError')?.remove();screen('none');modal(null);
 try{await E.startGame(ch,{hud:'orbs',cam2d:opts.cam2d,save:c=>E.save(key,c),exit:()=>showMenu(),onHardcoreDeath:()=>{try{E.del(key);}catch(e){}}});}
 catch(err){console.error('Falha ao iniciar a partida:',err);if(E.LOADSCR)E.LOADSCR.hide();showMenu();showBootWarning('gameBootError','Não foi possível iniciar esta partida. O menu voltou a aparecer. Detalhe: '+(err?.message||String(err)));}
 finally{gameStartInProgress=false;if(button)button.disabled=false;}}
addEventListener('keydown',e=>{if(e.key==='Enter'&&$('#create').classList.contains('on')&&!$('#bNext').disabled)$('#bNext').click();});
showMenu();
}
