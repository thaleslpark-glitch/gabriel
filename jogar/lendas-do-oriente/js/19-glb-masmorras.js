/* Lendas do Oriente v9.6 — Criaturas .glb do dono (pasta "os.glb") dentro de 6 dungeons.
   Os modelos chegam estáticos (sem esqueleto). Aqui cada um ganha:
   1) normalização (altura, centro, frente para +Z);
   2) AUTO-RIG: esqueleto simples (humanoide, fera ou criatura) com pesos suaves por região do corpo;
   3) as 8 animações do jogo (Parado, Andar, Correr, Atacar, Defender, Vitória, Dano, Morrer) geradas por código.
   Os arquivos ficam em modelos-glb/<id>.js e são lidos em segundo plano, depois que o menu abre (não pesam no carregamento). */
(function(){
const T=THREE;
// ---------- elenco ----------
// kind: hum (humanoide) · beast (quadrúpede) · blob (criatura sem pernas) · cast = ataque com as duas mãos (magos/arqueiros)
const G={
 goblin:{f:'wqxyp0wj',n:'Goblin Saqueador',h:1.35,kind:'hum'},
 gnomo:{f:'no07py5y',n:'Gnomo Trapaceiro',h:1.15,kind:'hum',cast:1},
 espantalho:{f:'ver1w2m6',n:'Espantalho Maldito',h:2.0,kind:'hum'},
 jacare:{f:'ay7q5pb8',n:'Arqueiro Jacaré',h:2.0,kind:'hum',cast:1},
 olho:{f:'c9lsd9l1',n:'Olho do Charco',h:1.5,kind:'blob'},
 hiena:{f:'cvpuo',n:'Guerreiro Hiena',h:2.2,kind:'hum'},
 lobisomem:{f:'zeb1bwog',n:'Lobisomem do Charco',h:2.4,kind:'hum'},
 orc:{f:'lm6v4',n:'Orc da Horda',h:2.15,kind:'hum'},
 orc_chifre:{f:'dlxw78ez',n:'Berserker de Chifres',h:2.25,kind:'hum'},
 elefante:{f:'czl3oe4t',n:'Guerreiro Elefante',h:2.4,kind:'hum'},
 barbaro:{f:'vwg63',n:'Bárbaro Anão',h:1.7,kind:'hum'},
 ogro:{f:'lpgrabyy',n:'Ogro Rei da Horda',h:2.9,kind:'hum'},
 cav_escudo:{f:'anv2qazq',n:'Sentinela Caída',h:2.0,kind:'hum'},
 cav_couro:{f:'plhat',n:'Mercenário Morto-Vivo',h:2.0,kind:'hum'},
 cav_tribal:{f:'vgesl78y',n:'Campeão Tribal Caído',h:2.05,kind:'hum'},
 cav_negro:{f:'g4y5h',n:'Cavaleiro Negro',h:2.1,kind:'hum'},
 cav_demonio:{f:'imigvadk',n:'Senhor da Cripta',h:3.0,kind:'hum'},
 mago_azul:{f:'7z17p7kg',n:'Mago Renegado',h:2.0,kind:'hum',cast:1},
 mago_sombra:{f:'kq3w9vaw',n:'Feiticeiro das Sombras',h:2.1,kind:'hum',cast:1},
 maga_cristal:{f:'x29vgjrt',n:'Aprendiz do Cristal',h:1.75,kind:'hum',cast:1},
 maga_fogo:{f:'3w98tvre',n:'Arquimaga das Sete Chamas',h:2.1,kind:'hum',cast:1},
 demonio:{f:'z6gxlmev',n:'Demônio do Abismo',h:2.4,kind:'hum'},
 demonio_alado:{f:'tivhj7u6',n:'Demônio Alado',h:2.3,kind:'hum'},
 cav_inferno:{f:'sjfny7oo',n:'Cavaleiro do Inferno',h:2.35,kind:'hum'},
 dragao:{f:'r8m6tp7u',n:'Dragão do Abismo',h:2.6,kind:'beast'},
 // personagens amigos que vivem dentro das dungeons
 lenhador:{f:'562zciop',n:'Lenhador Bento',h:1.5,kind:'hum'},
 menino:{f:'urw6es6e',n:'Pequeno Tian',h:1.45,kind:'hum'},
 ferreiro_anao:{f:'82c2dvwm',n:'Ferreiro Anão Bruk',h:1.4,kind:'hum'},
 sabio:{f:'v07xlhyj',n:'Velho Sábio Lao',h:1.85,kind:'hum'}
};
E.GLB_CAST=G;
// ---------- matemática ----------
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const qv=(x,y,z)=>{const q=new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'XYZ'));return [q.x,q.y,q.z,q.w];};
function clip(name,dur,tracks){const out=[];for(const [bone,keys,isPos] of tracks){const tm=keys.map(k=>k[0]*dur),vals=[];keys.forEach(k=>vals.push(...(isPos?k[1]:qv(...k[1]))));out.push(isPos?new T.VectorKeyframeTrack(bone+'.position',tm,vals):new T.QuaternionKeyframeTrack(bone+'.quaternion',tm,vals));}return new T.AnimationClip(name,dur,out);}
// ---------- auto-rig ----------
function rig(gscene,info,id){
 gscene.updateMatrixWorld(true);const parts=[];gscene.traverse(o=>{if(o.isMesh)parts.push(o);});if(!parts.length)return null;
 const src=parts[0];let geo=src.geometry.clone();geo.applyMatrix4(src.matrixWorld);if(geo.index)geo=geo.toNonIndexed?geo:geo;
 geo.computeBoundingBox();let bb=geo.boundingBox;geo.translate(-(bb.min.x+bb.max.x)/2,-bb.min.y,-(bb.min.z+bb.max.z)/2);
 geo.computeBoundingBox();bb=geo.boundingBox;const s=info.h/(bb.max.y-bb.min.y||1);geo.scale(s,s,s);geo.computeBoundingBox();bb=geo.boundingBox;
 const pos=geo.attributes.position,N=pos.count,H=info.h,L=bb.max.z-bb.min.z;
 // fera: a cabeça é a ponta mais alta; vira para +Z
 if(info.kind==='beast'){let a=0,na=0,b=0,nb=0;for(let i=0;i<N;i++){const z=pos.getZ(i),y=pos.getY(i);if(z>L*.25){a+=y;na++;}else if(z<-L*.25){b+=y;nb++;}}if(na&&nb&&b/nb>a/na)geo.rotateY(Math.PI);}
 // largura do tronco (percentil das distâncias laterais na faixa do peito)
 const xs=[];for(let i=0;i<N;i+=3){const y=pos.getY(i)/H;if(y>.6&&y<.76)xs.push(Math.abs(pos.getX(i)));}xs.sort((p,q)=>p-q);
 const tw=Math.min(.2*H,Math.max(.09*H,xs.length?xs[Math.floor(xs.length*.55)]:.12*H));
 // ossos
 const B={},mk=(n,x,y,z,par)=>{const b=new T.Bone();b.name=id+'_'+n;b.position.set(x,y,z);if(par)par.add(b);B[n]=b;return b;};
 let names;
 if(info.kind==='beast'){mk('root',0,0,0);mk('body',0,.45*H,0,B.root);mk('head',0,.15*H,.3*L,B.body);mk('tail',0,-.1*H,-.25*L,B.body);
  mk('fl',.15*L,-.15*H,.22*L,B.body);mk('fr',-.15*L,-.15*H,.22*L,B.body);mk('bl',.15*L,-.15*H,-.2*L,B.body);mk('br',-.15*L,-.15*H,-.2*L,B.body);names=['root','body','head','tail','fl','fr','bl','br'];}
 else if(info.kind==='blob'){mk('root',0,0,0);mk('body',0,.55*H,0,B.root);for(const [n,x,z] of [['t1',1,1],['t2',-1,1],['t3',1,-1],['t4',-1,-1]])mk(n,x*.15*H,-.35*H,z*.1*H,B.body);names=['root','body','t1','t2','t3','t4'];}
 else{mk('root',0,0,0);mk('hips',0,.5*H,0,B.root);mk('chest',0,.2*H,0,B.hips);mk('head',0,.14*H,0,B.chest);mk('armL',tw,.1*H,0,B.chest);mk('armR',-tw,.1*H,0,B.chest);mk('legL',.07*H,-.03*H,0,B.hips);mk('legR',-.07*H,-.03*H,0,B.hips);
  names=['root','hips','chest','head','armL','armR','legL','legR'];}
 const IDX={};names.forEach((n,i)=>IDX[n]=i);
 const si=new Uint16Array(N*4),sw=new Float32Array(N*4);
 for(let i=0;i<N;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),yn=y/H;let w={};
  if(info.kind==='beast'){const head=ss(.12*L,.32*L,z),tail=ss(-.12*L,-.32*L,z),leg=(1-ss(.22,.36,yn))*(1-head)*(1-tail),sd=ss(-.05*L,.05*L,x);
   w.head=head;w.tail=tail;if(z>0){w.fl=leg*sd;w.fr=leg*(1-sd);}else{w.bl=leg*sd;w.br=leg*(1-sd);}w.body=Math.max(0,1-head-tail-leg);}
  else if(info.kind==='blob'){const low=1-ss(.18,.5,yn);const k=(x>0?'t1':'t2').replace(/./,c=>c)+'';const q=(x>=0?(z>=0?'t1':'t3'):(z>=0?'t2':'t4'));w[q]=low;w.body=1-low;}
  else{const ax=Math.abs(x),arm=ss(tw,tw*1.38,ax)*ss(.28,.42,yn)*(1-ss(.88,.95,yn)),leg=(1-ss(.34,.5,yn))*(1-arm),sd=ss(-.05*H,.05*H,x),head=ss(.8,.87,yn)*(1-arm),chest=ss(.52,.68,yn)*(1-arm)*(1-head);
   w.legL=leg*sd;w.legR=leg*(1-sd);if(x>0)w.armL=arm;else w.armR=arm;w.head=head;w.chest=chest;w.hips=Math.max(0,(1-leg)*(1-arm)*(1-head)*(1-chest));}
  const ent=Object.entries(w).filter(e=>e[1]>.001).sort((p,q)=>q[1]-p[1]).slice(0,4);let tot=ent.reduce((a,e)=>a+e[1],0)||1;if(!ent.length){ent.push([names[1],1]);tot=1;}
  ent.forEach((e,k)=>{si[i*4+k]=IDX[e[0]];sw[i*4+k]=e[1]/tot;});}
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));
 const mat=(Array.isArray(src.material)?src.material[0]:src.material).clone();mat.skinning=true;if(mat.map)mat.map.anisotropy=4;mat.roughness=Math.max(.55,mat.roughness||.7);mat.metalness=Math.min(.15,mat.metalness||0);
 const mesh=new T.SkinnedMesh(geo,mat);mesh.name=id+'_mesh';mesh.add(B.root);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(names.map(n=>B[n])));mesh.castShadow=true;
 const root=new T.Group();root.add(mesh);return {scene:root,animations:clips(info,id,H,B)};}
// ---------- animações ----------
function clips(info,id,H,B){const b=n=>id+'_'+n,p0=n=>B[n].position.toArray();const P=(n,dy,dz)=>{const v=p0(n);return [v[0],v[1]+(dy||0),v[2]+(dz||0)];};
 if(info.kind==='beast'){const legs=(a)=>[[b('fl'),[[0,[a,0,0]],[.5,[-a,0,0]],[1,[a,0,0]]]],[b('br'),[[0,[a,0,0]],[.5,[-a,0,0]],[1,[a,0,0]]]],[b('fr'),[[0,[-a,0,0]],[.5,[a,0,0]],[1,[-a,0,0]]]],[b('bl'),[[0,[-a,0,0]],[.5,[a,0,0]],[1,[-a,0,0]]]]];
  const tail=a=>[b('tail'),[[0,[0,-a,0]],[.5,[0,a,0]],[1,[0,-a,0]]]];
  return [clip('Parado',2.4,[[b('body'),[[0,P('body')],[.5,P('body',.02*H)],[1,P('body')]],1],[b('head'),[[0,[0,0,0]],[.5,[-.08,.1,0]],[1,[0,0,0]]]],tail(.25)]),
   clip('Andar',1,[...legs(.45),[b('body'),[[0,P('body')],[.25,P('body',.03*H)],[.5,P('body')],[.75,P('body',.03*H)],[1,P('body')]],1],tail(.3),[b('head'),[[0,[.05,0,0]],[.5,[-.05,0,0]],[1,[.05,0,0]]]]]),
   clip('Correr',.55,[...legs(.8),[b('body'),[[0,P('body')],[.25,P('body',.06*H)],[.5,P('body')],[.75,P('body',.06*H)],[1,P('body')]],1],tail(.45)]),
   clip('Atacar',.8,[[b('head'),[[0,[0,0,0]],[.35,[-.5,0,0]],[.55,[.55,0,0]],[1,[0,0,0]]]],[b('body'),[[0,P('body')],[.35,P('body',.05*H,-.06*H)],[.55,P('body',-.03*H,.12*H)],[1,P('body')]],1]]),
   clip('Defender',1,[[b('body'),[[0,P('body',-.06*H)],[1,P('body',-.06*H)]],1],[b('head'),[[0,[.2,0,0]],[1,[.2,0,0]]]]]),
   clip('Vitória',1.2,[[b('head'),[[0,[0,0,0]],[.5,[-.6,0,0]],[1,[0,0,0]]]],tail(.6)]),
   clip('Dano',.45,[[b('body'),[[0,[0,0,0]],[.3,[-.2,0,.12]],[1,[0,0,0]]]],[b('head'),[[0,[0,0,0]],[.3,[-.35,0,0]],[1,[0,0,0]]]]]),
   clip('Morrer',1.3,[[b('root'),[[0,[0,0,0]],[.6,[0,0,1.2]],[1,[0,0,1.5]]]],[b('head'),[[0,[0,0,0]],[1,[.5,0,0]]]]])];}
 if(info.kind==='blob'){const tn=(a,sp)=>['t1','t2','t3','t4'].map((n,i)=>[b(n),[[0,[a*(i%2?1:-1),0,a*(i<2?1:-1)]],[.5,[-a*(i%2?1:-1),0,-a*(i<2?1:-1)]],[1,[a*(i%2?1:-1),0,a*(i<2?1:-1)]]]]);
  const bob=(d)=>[b('body'),[[0,P('body')],[.5,P('body',d)],[1,P('body')]],1];
  return [clip('Parado',2,[bob(.06*H),...tn(.18)]),clip('Andar',1.1,[bob(.1*H),...tn(.32),[b('root'),[[0,[.12,0,0]],[1,[.12,0,0]]]]]),clip('Correr',.7,[bob(.14*H),...tn(.45),[b('root'),[[0,[.2,0,0]],[1,[.2,0,0]]]]]),
   clip('Atacar',.8,[[b('body'),[[0,[0,0,0]],[.35,[-.35,0,0]],[.55,[.5,0,0]],[1,[0,0,0]]]],...tn(.5)]),clip('Defender',1,[bob(-.08*H),...tn(.1)]),clip('Vitória',1,[bob(.2*H),...tn(.4)]),
   clip('Dano',.45,[[b('body'),[[0,[0,0,0]],[.3,[-.3,.2,0]],[1,[0,0,0]]]]]),clip('Morrer',1.3,[[b('root'),[[0,[0,0,0]],[1,[-1.4,0,0]]]],[b('body'),[[0,P('body')],[1,P('body',-.3*H)]],1]])];}
 const sw=(n,a,ph)=>[b(n),[[0,[a*ph,0,0]],[.5,[-a*ph,0,0]],[1,[a*ph,0,0]]]];
 const armOut=(n,z)=>[b(n),[[0,[0,0,z]],[1,[0,0,z]]]];
 const hipsBob=(d,lean)=>[b('hips'),[[0,P('hips')],[.25,P('hips',d)],[.5,P('hips')],[.75,P('hips',d)],[1,P('hips')]],1];
 const atk=info.cast?[[b('armL'),[[0,[0,0,.1]],[.35,[-1.9,0,.25]],[.55,[-1.45,0,.05]],[1,[0,0,.1]]]],[b('armR'),[[0,[0,0,-.1]],[.35,[-1.9,0,-.25]],[.55,[-1.45,0,-.05]],[1,[0,0,-.1]]]],[b('chest'),[[0,[0,0,0]],[.35,[.12,0,0]],[.55,[-.18,0,0]],[1,[0,0,0]]]]]
  :[[b('armR'),[[0,[0,0,-.1]],[.35,[-2.5,0,-.3]],[.55,[-.5,0,-.1]],[1,[0,0,-.1]]]],[b('armL'),[[0,[0,0,.1]],[.35,[-.6,0,.2]],[.55,[-.2,0,.1]],[1,[0,0,.1]]]],[b('chest'),[[0,[0,0,0]],[.35,[.1,.35,0]],[.55,[-.25,-.3,0]],[1,[0,0,0]]]],[b('hips'),[[0,P('hips')],[.55,P('hips',-.02*H,.05*H)],[1,P('hips')]],1]];
 return [
  clip('Parado',2.2,[[b('chest'),[[0,[.13,.1,0]],[.5,[.09,.12,0]],[1,[.13,.1,0]]]],[b('armL'),[[0,[-.28,0,.16]],[.5,[-.22,0,.2]],[1,[-.28,0,.16]]]],[b('armR'),[[0,[-.35,0,-.16]],[.5,[-.29,0,-.2]],[1,[-.35,0,-.16]]]],[b('head'),[[0,[-.1,-.1,0]],[.5,[-.06,.06,0]],[1,[-.1,-.1,0]]]],[b('legL'),[[0,[-.1,0,.05]],[1,[-.1,0,.05]]]],[b('legR'),[[0,[.08,0,-.05]],[1,[.08,0,-.05]]]],[b('hips'),[[0,P('hips',-.02*H)],[.5,P('hips',-.03*H)],[1,P('hips',-.02*H)]],1]]),
  clip('Andar',1,[sw('legL',.38,1),sw('legR',.38,-1),[b('armL'),[[0,[-.3,0,.08]],[.5,[.3,0,.08]],[1,[-.3,0,.08]]]],[b('armR'),[[0,[.3,0,-.08]],[.5,[-.3,0,-.08]],[1,[.3,0,-.08]]]],hipsBob(.02*H),[b('chest'),[[0,[.1,.08,0]],[.5,[.1,-.08,0]],[1,[.1,.08,0]]]]]),
  clip('Correr',.6,[sw('legL',.7,1),sw('legR',.7,-1),[b('armL'),[[0,[-.7,0,.12]],[.5,[.6,0,.12]],[1,[-.7,0,.12]]]],[b('armR'),[[0,[.6,0,-.12]],[.5,[-.7,0,-.12]],[1,[.6,0,-.12]]]],hipsBob(.045*H),[b('chest'),[[0,[.18,.12,0]],[.5,[.18,-.12,0]],[1,[.18,.12,0]]]]]),
  clip('Atacar',.8,atk),
  clip('Defender',1,[[b('armL'),[[0,[-1.1,0,-.45]],[1,[-1.1,0,-.45]]]],[b('armR'),[[0,[-1.1,0,.45]],[1,[-1.1,0,.45]]]],[b('chest'),[[0,[.12,0,0]],[1,[.12,0,0]]]],[b('hips'),[[0,P('hips',-.03*H)],[1,P('hips',-.03*H)]],1]]),
  clip('Vitória',1.2,[[b('armL'),[[0,[-2.6,0,.35]],[.5,[-2.9,0,.5]],[1,[-2.6,0,.35]]]],[b('armR'),[[0,[-2.6,0,-.35]],[.5,[-2.9,0,-.5]],[1,[-2.6,0,-.35]]]],[b('hips'),[[0,P('hips')],[.5,P('hips',.07*H)],[1,P('hips')]],1]]),
  clip('Dano',.45,[[b('chest'),[[0,[0,0,0]],[.3,[-.35,0,.1]],[1,[0,0,0]]]],[b('head'),[[0,[0,0,0]],[.3,[-.3,0,0]],[1,[0,0,0]]]],[b('hips'),[[0,P('hips')],[.3,P('hips',0,-.05*H)],[1,P('hips')]],1]]),
  clip('Morrer',1.3,[[b('root'),[[0,[0,0,0]],[.55,[-.9,0,.1]],[.8,[-1.52,0,.12]],[1,[-1.45,0,.12]]]],[b('armL'),[[0,[0,0,.1]],[1,[-.6,0,.9]]]],[b('armR'),[[0,[0,0,-.1]],[1,[-.6,0,-.9]]]],[b('head'),[[0,[0,0,0]],[1,[-.3,.4,0]]]]])];}
// ---------- carga em segundo plano ----------
E.GLB_READY={};E.GLB_FALHOU={};let started=0;
function parseOne(key){return new Promise(res=>{const info=G[key],raw=window.GLBD&&window.GLBD[info.f];if(!raw||!T.GLTFLoader)return res(0);
 try{const L=new T.GLTFLoader();if(window.MeshoptDecoder)L.setMeshoptDecoder(MeshoptDecoder);const bin=Uint8Array.from(atob(raw),c=>c.charCodeAt(0)).buffer;
  L.parse(bin,'',g=>{try{const r=rig(g.scene,info,'gx_'+key);if(r){E.GLTF['gx_'+key]=r;E.GLB_READY[key]=1;}}catch(e){console.warn('auto-rig',key,e);}delete window.GLBD[info.f];res(1);},e=>{console.warn('glb',key,e);res(0);});}catch(e){console.warn('glb',key,e);res(0);}});}
function loadScript(src){if(document.__embedLoad&&document.__embedLoad(src))return Promise.resolve(1);return new Promise(res=>{const s=document.createElement('script');s.src=src;s.onload=()=>res(1);s.onerror=()=>res(0);document.head.appendChild(s);});}
E.loadDungeonModels=async function(prio){if(started&&!prio)return;started=1;if(window.MeshoptDecoder)await MeshoptDecoder.ready;const keys=prio?prio.filter(k=>G[k]):Object.keys(G);/* 16/12: com lista, carrega só a lista */
 if(prio)keys.sort((a,b)=>(prio.includes(b)?1:0)-(prio.includes(a)?1:0));
 for(const k of keys){if(E.GLB_READY[k]||G[k].loading)continue;G[k].loading=1;await loadScript('modelos-glb/'+G[k].f+'.js');await parseOne(k);if(!E.GLB_READY[k])E.GLB_FALHOU[k]=1;await new Promise(r=>setTimeout(r,30));}
 };
// 16/12/2026: antes os 29 modelos (24 MB) eram lidos logo após entrar no jogo, travando a caminhada. Agora vêm ao chegar perto de quem os usa (perfTick) ou ao entrar na masmorra.
// unidade do jogo (se o modelo ainda não chegou, usa um corpo provisório)
// 20/12: quem já tem desenho 2,5D da mesma criatura usa o desenho (igual ao mundo aberto) e nem baixa o modelo antigo
const DESENHO={goblin:'goblin',gnomo:'gnomo',lobisomem:'lobisomem',orc:'orc_guerreiro',orc_chifre:'orc_berserker',ogro:'ogro',ferreiro_anao:'ferreiro_anao'};
for(const k in DESENHO){if(E.BICHO2D&&E.BICHO2D[DESENHO[k]]&&E.moldePronto&&E.moldePronto(DESENHO[k]))E.GLB_READY[k]=1;else delete DESENHO[k];}
E.buildGlb=function(key){if(DESENHO[key])return E.buildUnit(DESENHO[key]);const id='gx_'+key,g=E.GLTF[id],info=G[key];if(g&&T.SkeletonUtils&&E.wrapNB){const sc=T.SkeletonUtils.clone(g.scene);sc.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.skinning=true;o.castShadow=true;}});const P=E.wrapNB(sc,g.animations,info.h);P.glb=1;P.id=id;return P;}
 const P=E.buildHeroOld({cls:'guardiao',gender:'m',skin:0x8a7a6a,hair:5,hairColor:0x222222,face:1,cor:0x3a2a3a,cor2:0x6a4a5a,eye:0xff4a3a});P.id=id;return P;};
// ---------- monstros ----------
const MT=E.MONSTERS;
const st=(lv,o={})=>{const k=o.boss?9:o.el?2:1;return {lv,hp:Math.round((20+17*lv+1.5*lv*lv)*k),dmg:Math.round((3+2*lv)*(o.boss?1.6:1)*(o.rg?.85:1)),xp:Math.round(8*Math.pow(lv,1.3)*(o.boss?12:1)),ouro:o.boss?[lv*20,lv*35]:[lv,lv*3],spd:o.spd||3.1,r:o.r||.7,alc:o.rg?7.5:(o.alc||1.8),cdA:o.rg?1.9:1.35,ranged:o.rg?1:0,pc:o.pc};};
const add=(key,lv,o={})=>{const info=G[key];MT['g_'+key]=Object.assign({n:info.n,h:info.h,build:()=>E.buildGlb(key),glbKey:key,chefe:o.boss?1:0,esc:o.esc||1},st(lv,o));};
add('goblin',8,{spd:3.6});add('gnomo',8,{rg:1,pc:0x9aff6a});add('espantalho',8,{boss:1,esc:1.45,r:1,alc:2.4});
add('jacare',25,{rg:1,pc:0xd8c890});add('olho',25,{rg:1,pc:0xff6aff,spd:2.4});add('hiena',25,{spd:3.8});add('lobisomem',25,{boss:1,esc:1.35,r:1.1,alc:2.6,spd:4});
add('orc',45);add('orc_chifre',45,{spd:3.4});add('elefante',45,{r:.9,alc:2.2});add('barbaro',45,{spd:3.5});add('ogro',45,{boss:1,esc:1.35,r:1.4,alc:3});
add('cav_escudo',70);add('cav_couro',70,{spd:3.5});add('cav_tribal',70);add('cav_negro',70);add('cav_demonio',70,{boss:1,esc:1.2,r:1.4,alc:3});
add('mago_azul',95,{rg:1,pc:0x6ab8ff});add('mago_sombra',95,{rg:1,pc:0xb06aff});add('maga_cristal',95,{rg:1,pc:0x8af0ff});add('maga_fogo',95,{boss:1,rg:1,pc:0xff7a2a,esc:1.5,r:1});
add('demonio',125);add('demonio_alado',125,{spd:3.7});add('cav_inferno',125);add('dragao',125,{boss:1,esc:2,r:2,alc:3.6,spd:3.4});
// ---------- as 6 dungeons ----------
// gate = entrada no mundo (perto de monstros do mesmo nível) · cx/cz = mapa isolado fora do mundo
E.DUNGEONS=[
 {id:'goblins',name:'Toca dos Goblins',tier:'I · INICIANTE',gate:{x:-226,z:14},cx:350,cz:-250,lv:[8,12,15],bossLv:18,mobs:['g_goblin','g_gnomo'],boss:'g_espantalho',color:0x3e3a2c,glow:0x7aff6a,floor:'dirt',reward:400,
  npcs:[['lenhador',-6,9,'Os goblins me prenderam aqui... Derrote o Espantalho Maldito e eu volto pra minha floresta!'],['menino',6,9,'Eu vi o Espantalho se mexer sozinho! Ele manda nos goblins!']],txt:'Túneis rasos onde goblins e gnomos guardam o que roubam das caravanas. Ideal para os primeiros níveis.'},
 {id:'charco',name:'Charco das Feras',tier:'II · FÁCIL',gate:{x:-262,z:-120},cx:350,cz:-150,lv:[25,30,35],bossLv:40,mobs:['g_jacare','g_hiena','g_olho'],boss:'g_lobisomem',color:0x24363a,glow:0x4af0d0,floor:'dirt',reward:1300,
  npcs:[],txt:'Um pântano subterrâneo de águas paradas. Arqueiros jacaré atiram de longe; o Olho do Charco lança feitiços.'},
 {id:'horda',name:'Fortaleza da Horda',tier:'III · MÉDIO',gate:{x:20,z:266},cx:350,cz:-50,lv:[45,52,58],bossLv:65,mobs:['g_orc','g_orc_chifre','g_elefante','g_barbaro'],boss:'g_ogro',color:0x3a2622,glow:0xff4a2a,floor:'cobble',reward:3000,
  npcs:[['ferreiro_anao',-7,9,'A Horda me obriga a forjar armas dia e noite. Derrube o Ogro Rei e eu forjo para você!']],txt:'O salão de guerra da Horda: orcs, berserkers e o Guerreiro Elefante. No trono, o Ogro Rei.'},
 {id:'cripta',name:'Cripta dos Caídos',tier:'IV · DIFÍCIL',gate:{x:-196,z:238},cx:350,cz:50,lv:[70,78,85],bossLv:92,mobs:['g_cav_escudo','g_cav_couro','g_cav_tribal','g_cav_negro'],boss:'g_cav_demonio',color:0x262a36,glow:0x5a9aff,floor:'flag',reward:5200,
  npcs:[],txt:'Cavaleiros que juraram lealdade ao Senhor da Cripta e nunca mais descansaram. Muita armadura, pouco medo.'},
 {id:'chamas',name:'Torre das Sete Chamas',tier:'V · MUITO DIFÍCIL',gate:{x:226,z:-12},cx:350,cz:150,lv:[95,105,112],bossLv:120,mobs:['g_mago_azul','g_mago_sombra','g_maga_cristal'],boss:'g_maga_fogo',color:0x3a2a22,glow:0xff8a2a,floor:'flag',reward:7400,
  npcs:[['sabio',0,10,'A Arquimaga das Sete Chamas foi minha aluna. Hoje queima tudo o que toca. Lute de perto: seus aprendizes atacam de longe.']],txt:'Magos renegados treinam na torre da Arquimaga. Quase todos atacam à distância.'},
 {id:'abismo',name:'Cidadela do Abismo',tier:'VI · LENDÁRIA',gate:{x:58,z:-256},cx:350,cz:250,lv:[125,140,150],bossLv:150,mobs:['g_demonio','g_demonio_alado','g_cav_inferno','n_cavaleiro_espectral'],boss:'g_dragao',color:0x423052,glow:0xc17aff,floor:'flag',reward:9000,
  npcs:[],txt:'O fim do mundo conhecido. Demônios, cavaleiros do inferno e, no altar, o Dragão do Abismo.'}
];
E.DUNGEON_CAST_ALL=Object.keys(G);
})();
