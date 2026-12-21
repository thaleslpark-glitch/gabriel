/* =====================================================================
   LENDAS DO ORIENTE — CONSTRUTOR DE PERSONAGENS 3D (estúdio externo)
   Padrão dos GLB de referência do dono (2026-11-20): corpo de peças lisas,
   19 ossos (hips, spine, chest, neck, head, clav/uarm/farm/hand .L/.R, thigh/shin/foot .L/.R),
   materiais por tipo (cloth, skin, eye, metal, gold, leather, wood, gem, glow),
   animações: Parado, Andar, Correr, Atacar, Defender, Vitória, Dano, Morrer.
   Tudo é original: forma e cores vêm do Castelos do Oriente (dados do v47).
   Usa THREE r128 global. Exporta: window.LB = {looks, catálogo, build(look), ...}
   ===================================================================== */
(function(){
const T=THREE;
const D=window.CASTELOS_DADOS||{o:{}};
const TEAMS={azul:['#2f4a7a','#5878b0'],vermelho:['#c23b2a','#e0685a']};
const NPC_IDS=['sangoma','hakim','alquimista','griot','grio','monge','zulu','agojie','nubia','maasai','dervixe','elefante','leopardo_mobile','ryu_mobile','camelo_mobile','vagalume'];
const FAC_N={afr:'Tribos',ori:'Oriente',ani:'Reino Animal',ara:'Árabes',extra:'Criaturas'};
const H={ratos:1.05,coelho:1.25,raposa:1.6,gato:1.6,ratomago:1.25,macaco:1.5,sumo:2.15,urso:2.45,tigre:2.25,oni:2.75,elefante:2.75,camelo:2.6,mask:2.85,ancestral:2.55,genio:2.6,leao:2.4,guandao:2.15,maasai:2.2,mameluco:2.15};
/* ---------------- utilidades ---------------- */
const hex=s=>new T.Color(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function shade(c,k){const o=hex(c);o.multiplyScalar(k);o.r=Math.min(1,o.r);o.g=Math.min(1,o.g);o.b=Math.min(1,o.b);return '#'+o.getHexString();}
/* ---------------- catálogo de peças trocáveis ---------------- */
// cada peça: {n:nome, f:facção de origem, item:true se é candidata a item do jogo, est:'só estético'}
const CAT={
 hat:{'':{n:'Nenhum'},jingasa:{n:'Jingasa',f:'ori'},straw:{n:'Chapéu de palha',f:'ori'},hood:{n:'Capuz',f:'ori'},kdate:{n:'Kabuto com crista',f:'ori',item:1},
  kox:{n:'Elmo de terracota',f:'ori'},captassel:{n:'Gorro com borla',f:'ori'},plume:{n:'Elmo com pluma',f:'ori',item:1},eboshi:{n:'Eboshi',f:'ori'},
  scarf:{n:'Lenço de cabeça',f:'ori'},onimask:{n:'Máscara de Oni',f:'ori',item:1},
  turban:{n:'Turbante',f:'ara',item:1},keffiyeh:{n:'Keffiyeh com agal',f:'ara'},spikehelm:{n:'Elmo pontudo',f:'ara',item:1},bork:{n:'Börk de janízaro',f:'ara'},
  furband:{n:'Faixa de pele',f:'afr'},griothat:{n:'Chapéu de griot',f:'afr',item:1},kanaga:{n:'Máscara Kanaga',f:'afr',item:1},leophood:{n:'Capuz de leopardo',f:'afr',item:1},
  anunnaki:{n:'Coroa alta dos ancestrais',f:'afr',item:1},colossus:{n:'Máscara do Colosso',f:'afr'},
  // novos (criados pelo Claude para avaliação como itens)
  fez:{n:'Fez com borla',f:'ara',item:1,novo:1},crown:{n:'Coroa de ouro',f:'extra',item:1,novo:1},kufi:{n:'Kufi bordado',f:'afr',item:1,novo:1},
  geles:{n:'Gele (turbante africano)',f:'afr',item:1,novo:1},headdress:{n:'Cocar de penas',f:'afr',item:1,novo:1},
  conical:{n:'Chapéu cônico de bambu',f:'ori',item:1,novo:1},mianguan:{n:'Mianguan imperial',f:'ori',item:1,novo:1},
  wizard:{n:'Chapéu de mago',f:'extra',item:1,novo:1},hornhelm:{n:'Elmo de chifres',f:'extra',item:1,novo:1},circlet:{n:'Diadema de jade',f:'ori',item:1,novo:1},
  bandana:{n:'Bandana',f:'extra',item:1,novo:1},laurel:{n:'Coroa de louros dourada',f:'extra',item:1,novo:1}},
 hair:{'':{n:'Careca'},short:{n:'Curto'},topknot:{n:'Coque samurai'},bun:{n:'Coque'},long:{n:'Longo'},braid:{n:'Trança'},locs:{n:'Dreads'},
  blackpower:{n:'Black power'},shaved:{n:'Raspado'},wild:{n:'Rebelde'},ponytail:{n:'Rabo de cavalo',novo:1}},
 beard:{'':{n:'Sem barba'},trim:{n:'Aparada'},curly:{n:'Crespa'},full:{n:'Cheia'},goatee:{n:'Cavanhaque',novo:1},mustache:{n:'Bigode longo',novo:1}},
 neck:{'':{n:'Nenhum'},beads:{n:'Colar de contas',item:1},cowries:{n:'Colar de búzios',item:1},gold:{n:'Colar de ouro com pingente',item:1},
  torque:{n:'Torque de ouro',item:1},jade:{n:'Pingente de jade',item:1},prayer:{n:'Contas de oração',item:1},teeth:{n:'Colar de presas',item:1},bell:{n:'Coleira com sino',item:1}},
 ears:{'':{n:'Nenhum'},hoops:{n:'Argolas de ouro',item:1},drops:{n:'Brincos de gota (rubi)',item:1},plugs:{n:'Alargadores de madeira',item:1},jade:{n:'Brincos de jade',item:1}},
 rings:{'':{n:'Nenhum'},gold:{n:'Anéis de ouro',item:1},gem:{n:'Anel com pedra',item:1},bracelets:{n:'Pulseiras',item:1},armlets:{n:'Braceletes de ouro',item:1}},
 facepaint:{'':{n:'Nenhuma'},listras:{n:'Listras brancas'},pontos:{n:'Pontos'},guerra:{n:'Pintura de guerra'},cicatriz:{n:'Cicatriz'},tatuagem:{n:'Tatuagem na testa'}},
 sleeve:{none:{n:'Sem mangas'},short:{n:'Mangas curtas'},long:{n:'Mangas longas'}},
 cape:{'':{n:'Nenhuma'},capa:{n:'Capa',item:1},manto:{n:'Manto longo',item:1},fur:{n:'Capa de pele',item:1},real:{n:'Capa real com borda',item:1}},
 wings:{'':{n:'Nenhuma'},penas:{n:'Asas de penas',item:1},morcego:{n:'Asas de morcego',item:1},cristal:{n:'Asas de cristal',item:1},fogo:{n:'Asas de fogo',item:1}},
 wpn:{'':{n:'Sem arma'},katana:{n:'Katana'},tanto:{n:'Tantō'},jian:{n:'Jian'},scimitar:{n:'Cimitarra'},machete:{n:'Facão'},greatsword:{n:'Espadão'},
  yari:{n:'Yari'},longspear:{n:'Lança longa'},iklwa:{n:'Iklwa'},guandao:{n:'Guandao'},staff:{n:'Bastão'},magicstaff:{n:'Cajado mágico'},lanternstaff:{n:'Cajado-lanterna'},
  club:{n:'Clava'},kanabo:{n:'Kanabō'},goldclub:{n:'Clava de ouro'},maul:{n:'Marreta'},axe:{n:'Machado'},claw:{n:'Garras'},yumi:{n:'Arco'},crossbow:{n:'Besta'},
  sling:{n:'Funda'},rocket:{n:'Lança-foguetes'},naft:{n:'Lança-nafta'},flask:{n:'Frasco'},kora:{n:'Kora'},cone:{n:'Cone ritual'}},
 skirt:{'':{n:'Nenhuma'},robe:{n:'Túnica longa'},tunic:{n:'Túnica curta'},kilt:{n:'Saia de franjas'},hakama:{n:'Hakama'},tassets:{n:'Escarcelas'},mawashi:{n:'Mawashi'},
  shuka:{n:'Shuka xadrez'},raffia:{n:'Saia de ráfia'},tiger:{n:'Pele de tigre'}}
};
/* ---------------- look (receita) a partir do Castelos ---------------- */
const DEF_JOIAS={afr:{neck:'beads',ears:'plugs',rings:'bracelets'},ara:{neck:'gold',ears:'hoops',rings:'gold'},ori:{neck:'jade',ears:'',rings:''},ani:{neck:'bell',ears:'',rings:''}};
function lookFromCastelos(id,team){const r=D.o[id];if(!r)return null;const ch=r.ch||{},p=r.p||{};
 const tm=TEAMS[team||(NPC_IDS.includes(id)?'azul':'vermelho')];
 let skin=p.skin||ch.skin||'#d8b49a';if(skin==='TL')skin=tm[1];if(skin==='T')skin=tm[0];
 const fix=v=>v==='skin'?skin:v==='T'?tm[0]:v==='TL'?tm[1]:v;
 const L={id,nome:r.nome,fac:r.fac,team:team||(NPC_IDS.includes(id)?'azul':'vermelho'),kind:'biped',
  h:H[id]||2*(ch.h||1)*(ch.sty==='chibi'?1:1),w:ch.w||1,muscle:!!ch.muscle,belly:!!ch.belly,
  skin:skin,fur:ch.fur||null,
  top:fix(p.top||ch.top||'#7a6a5a'),sl:fix(p.sl||ch.sleeveC||p.top||ch.top||'#6a5a4a'),sleeve:ch.sleeve||'long',
  pants:fix(p.pants||ch.pants||'#3a3734'),shoe:fix(p.shoe||ch.shoe||'#3a2a1a'),skirt:ch.skirt||'',skirtC:fix(p.skirtC||ch.skirtC||p.top||ch.top||'#5a4a3a'),
  hair:ch.hair===undefined?'short':(ch.hair||''),hairC:fix(p.hair||ch.hairC||'#1e1716'),hat:ch.hat||'',hatC:fix(p.hatC||ch.hatC||'#3a3a48'),
  beard:ch.beard?(ch.beard===1?'full':ch.beard):'',armor:ch.armor?fix(p.armor||(ch.armor===1?'#b9b5ae':ch.armor)):null,pads:!!ch.pads,
  eye:p.eye||'#3a2a1e',head:ch.head||'',mane:fix(p.mane||ch.mane||'#5a3a1e'),tail:ch.tail||'',
  wpn:ch.wpn||'',dual:!!ch.dual,grp:ch.grp||'slash',shield:!!ch.shield,quiver:!!ch.quiver,sheath:!!ch.sheath,drum:!!ch.drum,
  stripes:ch.stripes?fix(ch.stripes):null,plaid:!!ch.plaid,sash:ch.sash?fix(ch.sash===1?tm[0]:ch.sash):null,belt:ch.belt?fix(ch.belt):null,
  collar:!!ch.collar,cape:ch.cape?'capa':(ch.furcape?'fur':''),capeC:fix(ch.cape&&ch.cape!==1?ch.cape:tm[0]),wings:ch.wings?'penas':'',smoke:!!ch.smoke,hump:!!ch.hump,
  neck:'',ears:'',rings:'',paint:!!p.paint,band:ch.band?fix(ch.band):null,bpBand:ch.bpBand||null,teamC:tm[0],teamL:tm[1]};
 const J=DEF_JOIAS[r.fac]||{};L.neck=ch.cowries?'cowries':ch.beads?'beads':ch.necklace?'gold':ch.collar?'torque':(J.neck||'');
 L.ears=ch.earloops?'hoops':(J.ears||'');L.rings=ch.rings?'gold':(J.rings||'');if(ch.chinbead)L.neck='beads';
 if(L.head==='lion'){L.hair='';}if(L.head)L.hair='';if(id==='monge')L.neck='prayer';if(id==='ninja'){L.neck='';L.ears='';}
 if(id==='sumo'){L.neck='';L.ears='';}if(id==='mask'||id==='genio'||id==='ancestral'){L.rings='armlets';L.ears='hoops';}
 if(id==='urso'||id==='tigre'||id==='leao')L.neck='teeth';
 return L;}
/* ---------------- geometria ---------------- */
function capsule(r,len,rs=10){const pts=[],n=5;for(let i=0;i<=n;i++){const a=-Math.PI/2+i/n*Math.PI/2;pts.push(new T.Vector2(Math.cos(a)*r,Math.sin(a)*r-len/2));}
 for(let i=0;i<=n;i++){const a=i/n*Math.PI/2;pts.push(new T.Vector2(Math.cos(a)*r,Math.sin(a)*r+len/2));}return new T.LatheGeometry(pts,rs);}
const G={
 cap:(r,l,rs)=>capsule(r,l,rs),sph:(r,a=12,b=9,...x)=>new T.SphereGeometry(r,a,b,...x),cyl:(t,b,h,s=10,open)=>new T.CylinderGeometry(t,b,h,s,1,!!open),
 box:(w,h,d)=>new T.BoxGeometry(w,h,d),cone:(r,h,s=10)=>new T.ConeGeometry(r,h,s),tor:(r,t,rs=6,ts=18,arc)=>new T.TorusGeometry(r,t,rs,ts,arc||Math.PI*2),
 hemi:(r,a=12,b=6)=>new T.SphereGeometry(r,a,b,0,Math.PI*2,0,Math.PI/2),ico:(r,d=0)=>new T.IcosahedronGeometry(r,d),oct:r=>new T.OctahedronGeometry(r,0),
 ring:(r,t)=>new T.TorusGeometry(r,t,5,14)};
/* materiais por tipo (como na referência) */
const MT={cloth:{r:.82,m:0},skin:{r:.55,m:0},eye:{r:.2,m:0},metal:{r:.19,m:.92},gold:{r:.14,m:1},leather:{r:.68,m:0},wood:{r:.8,m:0},gem:{r:.1,m:.12,e:.55},glow:{r:.28,m:.05,e:1.55},hair:{r:.68,m:0},fur:{r:.88,m:0}};
/* ---------------- montagem: ossos + peças ---------------- */
function Rig(){this.bones={};this.list=[];this.parts=[];}
Rig.prototype.bone=function(name,parent,x,y,z){const b=new T.Bone();b.name=name;b.position.set(x,y,z);(parent?this.bones[parent]:null)?this.bones[parent].add(b):0;this.bones[name]=b;this.list.push(b);if(!parent)this.rootBone=b;return b;};
// peça: osso, geometria, tipo de material, cor, posição relativa ao osso (pose de bind sem rotação), rotação euler, escala
Rig.prototype.add=function(bone,geo,kind,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){this.parts.push({bone,geo,kind,color:'#'+hex(color).getHexString(),x,y,z,rx,ry,rz,sx,sy,sz});return this;};
Rig.prototype.finish=function(name){
 const root=new T.Group();root.name=name;this.rootBone.updateMatrixWorld(true);
 const byMat={},order=[];
 for(const p of this.parts){const k=p.kind+'_'+p.color.slice(1);if(!byMat[k]){byMat[k]=[];order.push(k);}byMat[k].push(p);}
 const pos=[],nor=[],ski=[],skw=[],idx=[],groups=[],mats=[];let vo=0;const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),nm=new T.Matrix3();
 order.forEach((k,mi)=>{const start=idx.length;for(const p of byMat[k]){const b=this.bones[p.bone];const bi=this.list.indexOf(b);const bw=new T.Vector3().setFromMatrixPosition(b.matrixWorld);
   let g=p.geo;if(!g.index)g=g.toNonIndexed?g:g;const gi=g.index?g:null;
   q.setFromEuler(e.set(p.rx,p.ry,p.rz));m4.compose(new T.Vector3(p.x+bw.x,p.y+bw.y,p.z+bw.z),q,new T.Vector3(p.sx,p.sy,p.sz));nm.getNormalMatrix(m4);
   const P=g.attributes.position,N=g.attributes.normal;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m4);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();nor.push(v.x,v.y,v.z);ski.push(bi,0,0,0);skw.push(1,0,0,0);}
   if(gi){const I=g.index.array;for(let i=0;i<I.length;i++)idx.push(I[i]+vo);}else for(let i=0;i<P.count;i++)idx.push(i+vo);
   vo+=P.count;g.dispose&&g.dispose();}
  groups.push([start,idx.length-start,mi]);const [kind]=k.split('_');const c=k.slice(kind.length+1);const mt=MT[kind]||MT.cloth;
  const lin=x=>window.LB&&LB.linear===false?x:x.convertSRGBToLinear();const mat=new T.MeshStandardMaterial({skinning:true,color:lin(hex('#'+c)),roughness:mt.r,metalness:mt.m,side:kind==='cloth'||kind==='leather'||kind==='fur'?T.DoubleSide:T.FrontSide});if(mt.e){mat.emissive=lin(hex('#'+c));mat.emissiveIntensity=mt.e;}mat.name=k;mats.push(mat);});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ski,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(skw,4));g.setIndex(idx);groups.forEach(([s,c,m])=>g.addGroup(s,c,m));
 const mesh=new T.SkinnedMesh(g,mats);mesh.name=name+'_corpo';const sk=new T.Skeleton(this.list);root.add(this.rootBone);mesh.bind(sk);root.add(mesh);mesh.frustumCulled=false;
 return {root,mesh,verts:vo,tris:idx.length/3,mats:mats.length};};
/* ---------------- humanoide ---------------- */
function biped(L){const R=new Rig(),s=L.h/2.05,w=1+((L.w||1)-1)*.38,ms=L.muscle?1.25:1,bl=L.belly?1.5:1;const hs=L.head?1.25:1.08;
 R.bone('hips',null,0,1.0*s,0);R.bone('spine','hips',0,.1*s,0);R.bone('chest','spine',0,.28*s,0);R.bone('neck','chest',0,.3*s,0);R.bone('head','neck',0,.09*s,0);
 for(const sd of [1,-1]){const S=sd>0?'L':'R';R.bone('clav.'+S,'chest',.06*sd*s,.22*s,0);R.bone('uarm.'+S,'clav.'+S,(.13*w*ms+.02)*sd*s,0,0);R.bone('farm.'+S,'uarm.'+S,0,-.3*s,0);R.bone('hand.'+S,'farm.'+S,0,-.28*s,0);
  R.bone('thigh.'+S,'hips',.11*w*sd*s,-.04*s,0);R.bone('shin.'+S,'thigh.'+S,0,-.46*s,0);R.bone('foot.'+S,'shin.'+S,0,-.42*s,0);}
 const sk=L.skin,cl=L.top,sl=L.sl;const pantsSkin=L.pants===sk;
 // ---- tronco
 const tw=.2*w*ms*s*(L.fem?.88:1),td=.13*s*(L.belly?1.25:1);
 R.add('chest',G.cyl(tw*1.05,tw*.86,.36*s,12),'cloth',L.armor&&!L.skirt?cl:cl,0,.08*s,0,0,0,0,1,1,td/tw);
 R.add('chest',G.sph(tw*1.02,12,8),'cloth',cl,0,.25*s,0,0,0,0,1,.45,td/tw);
 R.add('spine',G.cyl(tw*.86,tw*.82,.22*s,12),'cloth',cl,0,.02*s,0,0,0,0,1,1,td/tw);
 if(L.belly)R.add('spine',G.sph(tw*1.15,14,10),'skin',sk,0,.05*s,.05*s,0,0,0,1,1,.9);
 R.add('hips',G.cyl(tw*.84,tw*(L.fem?1.08:.9),.16*s,12),'cloth',pantsSkin?sk:L.pants,0,-.02*s,0,0,0,0,1,1,td/tw);
 if(L.fem&&cl!==sk)R.add('chest',G.sph(tw*.72,12,8),'cloth',cl,0,.12*s,td*.35,0,0,0,1.25,.62,.75);
 if(L.muscle&&cl===sk){R.add('chest',G.box(tw*.8,tw*.35,.02*s),'skin',shade(sk,.85),tw*.42,.15*s,td*.98,0,0,-.1);R.add('chest',G.box(tw*.8,tw*.35,.02*s),'skin',shade(sk,.85),-tw*.42,.15*s,td*.98,0,0,.1);}
 if(L.stripes)for(let i=0;i<3;i++)R.add('chest',G.cyl(tw*1.03-i*.005,tw*1.0,.03*s,12,1),'cloth',L.stripes,0,(-.02+i*.1)*s,0,0,0,0,1,1,td/tw*1.02);
 if(L.plaid)for(let i=0;i<4;i++)R.add('chest',G.box(.012*s,.38*s,td*2.08),'cloth',shade(cl,.55),(-.12+i*.08)*s*w,.08*s,0);
 if(L.paint){for(const sd of [1,-1])for(let i=0;i<3;i++)R.add('chest',G.box(.07*s,.012*s,.01*s),'skin','#efe6d4',sd*tw*.5,(.02+i*.05)*s,td*1.0);}
 // armadura
 if(L.armor){const trim=L.armorGlow||'#e0b84a';R.add('chest',G.cyl(tw*1.12,tw*.95,.34*s,12),'metal',L.armor,0,.09*s,0,0,0,0,1,1,td/tw*1.08);
  R.add('chest',G.tor(tw*1.0,.012*s,5,20),'gold',trim,0,-.08*s,0,Math.PI/2,0,0,1,td/tw*1.08,1);
  R.add('chest',G.box(.05*s,.26*s,.01*s),'gold',trim,0,.1*s,td*1.1);
  for(let row=0;row<3;row++){const yy=(.26-row*.105)*s;R.add('chest',G.box(tw*1.55,.067*s,.035*s),'metal',shade(L.armor,1.12),0,yy,td*1.17);R.add('chest',G.box(tw*1.57,.012*s,.012*s),'gold',trim,0,yy-.034*s,td*1.2);}
  R.add('spine',G.box(tw*1.7,.11*s,.035*s),'metal',L.armor,0,-.1*s,td*.92);R.add('spine',G.tor(tw*.92,.018*s,6,20),'gold',trim,0,-.08*s,0,Math.PI/2,0,0,1,td/tw,1);}
 // v5: placas esculpidas em camadas, filetes, gema de peito e peças articuladas.
 if(L.armor){const trim=L.armorGlow||'#e0b84a',edge=shade(L.armor,1.26),dark=shade(L.armor,.66);
  // gola alta e brasão central com gema lapidada
  R.add('neck',G.tor(.074*s,.018*s,6,18),'gold',trim,0,-.035*s,0,Math.PI/2,0,0,1,1,1.12);
  R.add('chest',G.oct(.064*s),'gem',trim,0,.135*s,td*1.35,0,0,.16,1,1.22,.72);
  R.add('chest',G.tor(.082*s,.008*s,5,16),'gold',edge,0,.135*s,td*1.24,Math.PI/2,0,0,1,1.12,.68);
  // reforço do peitoral e rebites laterais
  for(const sd of [-1,1]){R.add('chest',G.box(.07*s,.19*s,.035*s),'metal',edge,sd*tw*.63,.12*s,td*1.05,0,0,sd*.12);
   for(let j=0;j<3;j++)R.add('chest',G.sph(.012*s,6,4),'gold',trim,sd*tw*(.72+j*.08),(.22-j*.09)*s,td*1.28);}
  // ombreiras sobrepostas com espinho de perfil
  for(const sd of [-1,1]){const B='clav.'+(sd>0?'L':'R');
   R.add(B,G.sph(.105*s,10,7),'metal',edge,sd*.01*s,.025*s,.015*s,0,0,sd*-.24,1.22,.72,1.05);
   R.add(B,G.box(.17*s,.065*s,.055*s),'gold',trim,sd*.005*s,.035*s,.055*s,0,0,sd*-.24);
   R.add(B,G.cone(.038*s,.18*s,5),'metal',L.armor,sd*.055*s,.105*s,.015*s,0,0,sd*-.3,1,1,1.1);
   R.add(B,G.oct(.027*s),'gem',trim,sd*.01*s,.035*s,.09*s,0,0,0,1.15,1.15,.7);
   // cotoveleira e bracer com placas corridas no antebraço
   const F='farm.'+(sd>0?'L':'R');R.add(F,G.cyl(.052*s,.068*s,.19*s,8),'metal',edge,0,-.16*s,.012*s,0,0,0,1,1,1.06);
   R.add(F,G.box(.105*s,.15*s,.032*s),'metal',L.armor,0,-.16*s,.052*s,0,0,sd*.08);
   R.add(F,G.tor(.063*s,.011*s,5,14),'gold',trim,0,-.075*s,0,Math.PI/2,0,0,1,1,1);
   // tassetes de cintura, joelheira em losango e caneleira com rebites
   R.add('hips',G.box(.13*s,.21*s,.037*s),'metal',edge,sd*.105*s,-.115*s,td*1.01,0,0,sd*-.14);
   R.add('hips',G.tor(.07*s,.009*s,5,14),'gold',trim,sd*.105*s,-.06*s,td*1.22,Math.PI/2,0,0,1,.86,.72);
   const T='thigh.'+(sd>0?'L':'R'),Sh='shin.'+(sd>0?'L':'R'),Ft='foot.'+(sd>0?'L':'R');
   R.add(T,G.box(.13*s,.2*s,.035*s),'metal',edge,sd*.015*s,-.15*s,.055*s,0,0,sd*-.08);
   R.add(Sh,G.oct(.07*s),'metal',L.armor,0,-.015*s,.066*s,0,0,0,1.18,1.08,.62);
   R.add(Sh,G.oct(.034*s),'gem',trim,0,-.015*s,.106*s,0,0,0,1,1,.45);
   R.add(Sh,G.box(.105*s,.18*s,.03*s),'metal',edge,0,-.16*s,.045*s);
   R.add(Sh,G.tor(.055*s,.009*s,5,14),'gold',trim,0,-.275*s,0,Math.PI/2,0,0,1,1,.8);
   R.add(Ft,G.box(.13*s,.055*s,.11*s),'metal',edge,0,-.036*s,.09*s,0,0,0,1,1,1.1);
  }
 }
 if(L.pads)for(const sd of [1,-1]){R.add('clav.'+(sd>0?'L':'R'),G.sph(.1*s*ms,12,6,0,Math.PI*2,0,Math.PI/2),'metal',L.armor||'#9aa2ad',(.12*w*ms)*sd*s,.0,0,0,0,sd*-.3,1.1,.75,1);
  R.add('clav.'+(sd>0?'L':'R'),G.tor(.095*s*ms,.01*s,4,16),'gold','#e0b84a',(.12*w*ms)*sd*s,-.005*s,0,Math.PI/2,0,0);}
 if(L.belt)R.add('spine',G.tor(tw*.86,.022*s,6,20),'leather',L.belt,0,-.08*s,0,Math.PI/2,0,0,1,td/tw,1);
 if(L.belt)R.add('spine',G.box(.07*s,.055*s,.02*s),'gold','#e0b84a',0,-.08*s,td*.95);
 if(L.sash){R.add('chest',G.box(.07*s,.55*s,td*2.2),'cloth',L.sash,0,.07*s,0,0,0,.75);}
 if(L.collar)R.add('neck',G.tor(.075*s,.022*s,6,18),'gold','#e0b84a',0,-.04*s,0,Math.PI/2,0,0);
 if(cl!==sk){R.add('chest',G.tor(.07*s,.018*s,5,16),'cloth',shade(cl,.75),0,.33*s,.0,Math.PI/2,0,0,1.1,1,1);if(!L.armor&&!L.sash)for(let i=0;i<3;i++)R.add('chest',G.sph(.012*s,6,4),'gold','#c9a24a',0,(.22-i*.09)*s,td*1.02);
  R.add('chest',G.box(.012*s,.34*s,.01*s),'cloth',shade(cl,.7),0,.08*s,td*1.0);}
 // ---- pescoço e cabeça
 R.add('neck',G.cyl(.05*s,.06*s,.12*s,10),'skin',L.fur||sk,0,.02*s,0);
 const hr=.125*s*hs;
 if(L.head)animalHead(R,L,s,hr);else humanHead(R,L,s,hr);
 if(L.armor){const trim=L.armorGlow||'#e0b84a';R.add('head',G.tor(hr*1.05,.012*s,5,20),'gold',trim,0,.045*s,0,Math.PI/2,0,0,1,1,.9);
  R.add('head',G.oct(hr*.22),'gem',trim,0,.13*s,hr*.88,0,0,.12,1,1.25,.62);
  for(const sd of [-1,1])R.add('head',G.box(hr*.34,.065*s,.045*s),'metal',L.armor,sd*hr*.82,.045*s,0,0,0,sd*.2);}
 // ---- braços
 for(const sd of [1,-1]){const S=sd>0?'L':'R';const ur=.052*s*ms,fr=.045*s*ms;
  const upC=L.sleeve==='none'?sk:sl,loC=L.sleeve==='long'?sl:sk;
  R.add('clav.'+S,G.sph(ur*1.15,10,8),'cloth',L.sleeve==='none'?sk:sl,(.12*w*ms)*sd*s,0,0);
  R.add('uarm.'+S,G.cap(ur,.2*s,10),upC===sk?'skin':'cloth',upC,0,-.14*s,0);
  R.add('farm.'+S,G.cap(fr,.18*s,10),loC===sk?'skin':'cloth',loC,0,-.13*s,0);
  if(L.sleeve==='long')R.add('farm.'+S,G.cyl(fr*1.35,fr*1.6,.06*s,10),'cloth',shade(sl,.85),0,-.23*s,0);
  if(L.sleeve==='short')R.add('uarm.'+S,G.cyl(ur*1.25,ur*1.35,.05*s,10),'cloth',shade(sl,.8),0,-.17*s,0);
  if(L.armor&&L.sleeve!=='none'){R.add('uarm.'+S,G.sph(ur*1.04,10,7),'metal',L.armor,0,-.03*s,.005*s,0,0,0,1.18,.72,.72);R.add('farm.'+S,G.cyl(fr*1.25,fr*1.15,.14*s,10),'metal',L.armor,0,-.17*s,0);R.add('farm.'+S,G.box(fr*1.65,.19*s,.045*s),'metal',shade(L.armor,1.15),0,-.18*s,fr*.7);R.add('farm.'+S,G.tor(fr*1.24,.012*s,6,16),'gold',L.armorGlow||'#e0b84a',0,-.22*s,0,Math.PI/2,0,0);}
  R.add('hand.'+S,G.sph(.045*s*ms,10,8),'skin',L.fur||sk,0,-.04*s,0,0,0,0,.9,1.15,.8);
  R.add('hand.'+S,G.cap(.017*s,.03*s,6),'skin',L.fur||sk,.03*sd*s,-.02*s,.025*s,.5,0,0);
  if(L.rings==='gold'||L.rings==='gem'){R.add('hand.'+S,G.ring(.022*s,.006*s),'gold','#f0c850',0,-.065*s,.01*s,Math.PI/2,0,0);if(L.rings==='gem')R.add('hand.'+S,G.oct(.012*s),'gem','#d0203a',0,-.065*s,.03*s);}
  if(L.rings==='bracelets')for(let i=0;i<3;i++)R.add('farm.'+S,G.tor(fr*1.15,.008*s,5,14),'wood',['#c9382a','#e0b84a','#2f6b48'][i],0,(-.2-i*.025)*s,0,Math.PI/2,0,0);
  if(L.rings==='armlets'){R.add('uarm.'+S,G.tor(ur*1.12,.016*s,6,16),'gold','#e8c04a',0,-.06*s,0,Math.PI/2,0,0);R.add('farm.'+S,G.tor(fr*1.18,.014*s,6,16),'gold','#e8c04a',0,-.22*s,0,Math.PI/2,0,0);}
 }
 // ---- pernas
 const legs=!L.smoke;
 for(const sd of [1,-1]){const S=sd>0?'L':'R';if(!legs)break;const tr=.068*s*(w>1.3?1.2:1),sr=.055*s*(w>1.3?1.15:1);
  const pc=pantsSkin?sk:L.pants;const wide=L.skirt==='hakama';
  R.add('thigh.'+S,G.cap(tr*(wide?1.35:1),.3*s,10),pantsSkin?'skin':'cloth',pc,0,-.22*s,0);
  R.add('shin.'+S,G.cap(sr*(wide?1.45:1),.3*s,10),pantsSkin?'skin':'cloth',pc,0,-.2*s,0);
  const shoeSkin=L.shoe===sk;
  R.add('foot.'+S,G.cap(.05*s,.1*s,8),shoeSkin?'skin':'leather',L.fur&&shoeSkin?L.fur:L.shoe,0,-.025*s,.04*s,Math.PI/2,0,0,1.05,1,.8);
  if(!shoeSkin)R.add('foot.'+S,G.box(.105*s,.018*s,.22*s),'leather',shade(L.shoe,.45),0,-.068*s,.04*s);
  if(L.armor){R.add('thigh.'+S,G.box(tr*1.75,.28*s,.045*s),'metal',L.armor,0,-.13*s,tr*.72);R.add('thigh.'+S,G.tor(tr*1.15,.012*s,6,14),'gold',L.armorGlow||'#e0b84a',0,-.02*s,0,Math.PI/2,0,0,1,1,1.2);R.add('shin.'+S,G.sph(.06*s,8,6),'metal',L.armor,0,0,.04*s,0,0,0,1,1,.6);R.add('shin.'+S,G.box(sr*1.72,.31*s,.045*s),'metal',shade(L.armor,1.1),0,-.18*s,sr*.7);R.add('shin.'+S,G.tor(sr*1.2,.012*s,6,14),'gold',L.armorGlow||'#e0b84a',0,-.025*s,0,Math.PI/2,0,0,1,1,1.1);R.add('foot.'+S,G.box(.12*s,.08*s,.2*s),'metal',L.armor,0,-.06*s,.12*s);}
  if(!shoeSkin&&!pantsSkin)R.add('shin.'+S,G.cyl(sr*1.25,sr*1.15,.07*s,10),'leather',shade(L.shoe,1.15),0,-.36*s,0);
 }
 if(L.smoke){R.add('hips',G.cone(.24*s,.9*s,14),'cloth','#a8a0d8',0,-.5*s,0,Math.PI,0,0);R.add('hips',G.tor(.16*s,.05*s,6,16),'glow','#b8a8ff',0,-.3*s,0,Math.PI/2,0,0);R.add('hips',G.sph(.08*s,8,6),'glow','#d8c8ff',0,-.92*s,0);}
 skirt(R,L,s,tw,td);
 // ---- costas: capa, asas, aljava, tambor
 if(L.cape)capeOn(R,L,s,tw,td);
 if(L.wings)wingsOn(R,L,s,tw,td);
 if(L.quiver){R.add('chest',G.cyl(.05*s,.045*s,.42*s,8),'leather','#6a3a1e',.06*s,.1*s,-td*1.1,0,0,.35);for(let i=0;i<4;i++)R.add('chest',G.cyl(.005*s,.005*s,.16*s,4),'wood','#d8c8a0',(.1+i*.012)*s,.36*s,-td*1.1-i*.006*s,0,0,.35);
  for(let i=0;i<4;i++)R.add('chest',G.cone(.012*s,.04*s,4),'cloth','#e8e0d0',(.118+i*.012)*s,.45*s,-td*1.1-i*.006*s,0,0,.35);}
 if(L.drum){R.add('spine',G.cyl(.12*s,.1*s,.26*s,12),'wood','#7a4a22',.16*s,-.12*s,.12*s,0,0,.3);R.add('spine',G.cyl(.122*s,.122*s,.01*s,12),'leather','#e8dcc0',.2*s,0,.12*s,0,0,.3);}
 if(L.tail)tailOn(R,L,s);
 // ---- armas
 weapon(R,L,s,'R');if(L.dual&&L.wpn)weapon(R,L,s,'L');
 if(L.shield){R.add('farm.L',G.sph(.2*s,14,10),'leather','#efe6d4',.08*s,-.16*s,0,0,0,0,.18,1.5,.85);R.add('farm.L',G.box(.012*s,.56*s,.025*s),'wood','#2a1a10',.12*s,-.16*s,0);
  for(let i=0;i<3;i++)R.add('farm.L',G.box(.006*s,.08*s,.12*s),'leather','#3a2416',.105*s,(-.05-i*.1)*s,0);}
 if(L.sheath){R.add('spine',G.cyl(.016*s,.016*s,.6*s,6),'wood','#1d1b1a',-.17*s,-.08*s,.06*s,0,0,1.2);}
 return R;}
function humanHead(R,L,s,hr){const sk=L.skin;
 R.add('head',G.sph(hr,16,12),'skin',sk,0,hr*.95,0,0,0,0,.92,1.05,.98);
 R.add('head',G.sph(hr*.78,12,8),'skin',sk,0,hr*.55,hr*.12,0,0,0,.95,.6,.9); // maxilar
 R.add('head',G.box(hr*.5,hr*.1,hr*.2),'skin',sk,0,hr*.18,hr*.75);// queixo
 for(const sd of [1,-1]){
  R.add('head',G.sph(hr*.17,10,8),'eye','#f4f1ea',sd*hr*.36,hr*1.0,hr*.83,0,0,0,1,.85,.5);
  R.add('head',G.sph(hr*.1,8,6),'eye',L.eye||'#2a1a10',sd*hr*.36,hr*.99,hr*.9,0,0,0,1,1,.5);
  R.add('head',G.sph(hr*.035,6,4),'glow','#ffffff',sd*hr*.33,hr*1.03,hr*.94);
  R.add('head',G.box(hr*.34,hr*.07,hr*.08),'hair',L.hairC||'#1e1716',sd*hr*.36,hr*1.25,hr*.84,0,0,sd*-.12);
  R.add('head',G.sph(hr*.2,8,6),'skin',sk,sd*hr*.93,hr*.92,0,0,0,0,.45,1,.75);// orelha
  if(L.ears==='hoops')R.add('head',G.ring(hr*.12,hr*.022),'gold','#f0c850',sd*hr*1.0,hr*.66,0,0,Math.PI/2,0);
  if(L.ears==='drops'){R.add('head',G.cyl(hr*.015,hr*.015,hr*.15,4),'gold','#f0c850',sd*hr*.98,hr*.68,0);R.add('head',G.oct(hr*.07),'gem','#c8203a',sd*hr*.98,hr*.55,0);}
  if(L.ears==='plugs')R.add('head',G.cyl(hr*.08,hr*.08,hr*.05,10),'wood','#8a5a2a',sd*hr*.98,hr*.75,0,0,0,Math.PI/2);
  if(L.ears==='jade')R.add('head',G.sph(hr*.07,8,6),'gem','#3fbf8a',sd*hr*.98,hr*.62,0);
 }
 R.add('head',G.cone(hr*.12,hr*.3,6),'skin',shade(sk,.92),0,hr*.78,hr*.98,Math.PI/2.4,0,0);// nariz
 R.add('head',G.box(hr*.34,hr*.05,hr*.06),'skin',shade(sk,.55),0,hr*.45,hr*.88);// boca
 R.add('head',G.box(hr*.26,hr*.035,hr*.05),'skin',shade(sk,.75),0,hr*.39,hr*.88);// lábio
 const fp=L.facepaint||(L.paint?'listras':'');
 if(fp==='listras')for(const sd of [1,-1])for(let i=0;i<2;i++)R.add('head',G.box(hr*.25,hr*.04,hr*.02),'skin','#efe6d4',sd*hr*.5,hr*(.78-i*.1),hr*.83);
 if(fp==='pontos')for(const sd of [1,-1])for(let i=0;i<3;i++)R.add('head',G.sph(hr*.04,6,4),'skin','#efe6d4',sd*hr*(.35+i*.12),hr*.72,hr*.86);
 if(fp==='guerra')for(const sd of [1,-1])R.add('head',G.box(hr*.5,hr*.12,hr*.02),'skin','#b8221e',sd*hr*.35,hr*.98,hr*.9);
 if(fp==='cicatriz')R.add('head',G.box(hr*.05,hr*.5,hr*.02),'skin',shade(sk,.6),-hr*.36,hr*1.0,hr*.92,0,0,.3);
 if(fp==='tatuagem')for(let i=0;i<4;i++)R.add('head',G.box(hr*.04,hr*.3,hr*.02),'skin','#1a2a4a',(i-1.5)*hr*.12,hr*1.4,hr*.88);
 if(L.fem)for(const sd of [1,-1])for(let i=0;i<3;i++)R.add('head',G.box(hr*.03,hr*.1,hr*.02),'hair','#1a1412',sd*hr*(.25+i*.1),hr*1.13,hr*.9,0,0,sd*(.4-i*.3));
 hair(R,L,s,hr);beard(R,L,s,hr);hat(R,L,s,hr);neckJ(R,L,s);}
function hair(R,L,s,hr){const c=L.hairC||'#1e1716';const t=L.hair;if(!t||L.hat==='hood'||L.hat==='leophood'||L.hat==='colossus')return;
 const cap=(k=1.06,y=1.1)=>R.add('head',G.sph(hr*k,16,10,0,Math.PI*2,0,Math.PI*.5),'hair',c,0,hr*1.12,-hr*.1,-.25,0,0);
 if(t==='shaved'){R.add('head',G.sph(hr*1.01,14,8,0,Math.PI*2,0,Math.PI*.45),'hair',shade(c,1.3),0,hr*1.0,-hr*.02);return;}
 if(t==='blackpower'||t==='afro'){R.add('head',G.sph(hr*1.55,16,12),'hair',c,0,hr*1.35,-hr*.2,0,0,0,1,.95,1);if(L.bpBand)R.add('head',G.tor(hr*1.02,hr*.07,6,20),'cloth',L.bpBand,0,hr*1.18,0,Math.PI/2.2,0,0);return;}
 cap();
 if(t==='topknot'){R.add('head',G.cyl(hr*.13,hr*.16,hr*.35,8),'hair',c,0,hr*2.05,-hr*.2,-.4,0,0);R.add('head',G.tor(hr*.15,hr*.04,5,12),'cloth','#c9382a',0,hr*1.9,-hr*.15,Math.PI/2-.4,0,0);}
 if(t==='bun')R.add('head',G.sph(hr*.32,10,8),'hair',c,0,hr*1.6,-hr*.75);
 if(t==='long'){R.add('head',G.box(hr*1.7,hr*1.9,hr*.4),'hair',c,0,hr*.55,-hr*.75);for(const sd of [1,-1])R.add('head',G.box(hr*.3,hr*1.3,hr*.3),'hair',c,sd*hr*.85,hr*.6,-hr*.15);}
 if(t==='ponytail'){R.add('head',G.cap(hr*.18,hr*1.0,8),'hair',c,0,hr*.6,-hr*1.05,.25,0,0);}
 if(t==='braid')for(let i=0;i<6;i++)R.add('head',G.sph(hr*.16,8,6),'hair',c,0,hr*(.75-i*.26),-hr*(.95+i*.02));
 if(t==='locs')for(let i=0;i<12;i++){const a=-1.3+i/11*2.6;R.add('head',G.cyl(hr*.07,hr*.06,hr*1.4,5),'hair',c,Math.sin(a)*hr*.95,hr*.5,-Math.cos(a)*hr*.75+hr*.05,-Math.cos(a)*.15,0,Math.sin(a)*.15);}
 if(t==='wild')for(let i=0;i<9;i++){const a=i/9*Math.PI*2;R.add('head',G.cone(hr*.22,hr*.6,5),'hair',c,Math.cos(a)*hr*.75,hr*1.55,Math.sin(a)*hr*.6-hr*.2,Math.sin(a)*.6,0,-Math.cos(a)*.6);}
 if(t==='short')for(let i=0;i<5;i++)R.add('head',G.cone(hr*.18,hr*.3,4),'hair',c,(-.5+i*.25)*hr,hr*1.7,hr*.55,1.1,0,0);}
function beard(R,L,s,hr){const c=L.hairC||'#1e1716',b=L.beard;if(!b)return;
 if(b==='mustache'){for(const sd of [1,-1])R.add('head',G.cap(hr*.05,hr*.4,6),'hair',c,sd*hr*.22,hr*.48,hr*.9,0,0,sd*1.2);return;}
 if(b==='goatee'){R.add('head',G.cone(hr*.16,hr*.4,6),'hair',c,0,hr*.18,hr*.78,Math.PI,0,0);return;}
 const k=b==='full'?1.1:b==='curly'?1.05:.9;R.add('head',G.sph(hr*.72*k,12,8),'hair',c,0,hr*.35,hr*.45,0,0,0,1.05,b==='full'?1.1:.7,.8);
 R.add('head',G.box(hr*.5,hr*.08,hr*.08),'hair',c,0,hr*.52,hr*.92);
 if(b==='curly')for(let i=0;i<6;i++)R.add('head',G.sph(hr*.15,6,5),'hair',c,(-.4+i*.16)*hr,hr*.05,hr*.6);}
function neckJ(R,L,s){const n=L.neck;if(!n)return;const r=.085*s;
 if(n==='beads'||n==='cowries'||n==='prayer'||n==='teeth'){const N=n==='prayer'?16:12;for(let i=0;i<N;i++){const a=i/N*Math.PI*2;const y=-.05*s-Math.max(0,Math.cos(a))*.05*s;
   const col=n==='beads'?['#c9382a','#e0b84a','#2f6b9a','#efe6d4'][i%4]:n==='cowries'?'#f4ecd8':n==='prayer'?'#5a3a1e':'#f4ecd8';
   if(n==='teeth')R.add('neck',G.cone(.014*s,.05*s,5),'wood',col,Math.sin(a)*r*1.3,y-.02*s,Math.cos(a)*r*1.1,Math.PI,0,0);
   else R.add('neck',G.sph(n==='cowries'?.016*s:.014*s,7,5),n==='prayer'?'wood':'gem',col,Math.sin(a)*r*1.3,y,Math.cos(a)*r*1.1,0,0,0,1,n==='cowries'?.7:1,1);}
  if(n==='prayer')R.add('neck',G.cone(.02*s,.06*s,6),'cloth','#c9382a',0,-.17*s,r*1.1,Math.PI,0,0);return;}
 if(n==='gold'||n==='jade'){R.add('neck',G.tor(r*1.2,.008*s,5,22),'gold','#f0c850',0,-.07*s,.01*s,Math.PI/2.3,0,0);R.add('neck',n==='jade'?G.cyl(.03*s,.03*s,.012*s,10):G.oct(.03*s),'gem',n==='jade'?'#3fbf8a':'#d0203a',0,-.16*s,r*1.15,Math.PI/2,0,0);return;}
 if(n==='torque'){R.add('neck',G.tor(r*1.1,.02*s,6,20,Math.PI*1.6),'gold','#f0c850',0,-.05*s,0,Math.PI/2,0,Math.PI*.7);return;}
 if(n==='bell'){R.add('neck',G.tor(r*1.05,.02*s,6,20),'leather','#a8322a',0,-.05*s,0,Math.PI/2,0,0);R.add('neck',G.sph(.035*s,10,8),'gold','#f0c850',0,-.1*s,r*1.1);}}
function hat(R,L,s,hr){const c=L.hatC||'#3a3a48',t=L.hat;if(!t)return;const y=hr*1.55;const A=(...a)=>R.add('head',...a);
 switch(t){
 case 'jingasa':A(G.cone(hr*1.9,hr*.6,14),'leather',c,0,y+hr*.05,0);A(G.tor(hr*.5,hr*.04,5,14),'gold','#c9a24a',0,y-hr*.15,0,Math.PI/2,0,0);break;
 case 'straw':A(G.cone(hr*2.0,hr*.75,16),'wood','#d8b46a',0,y+hr*.05,0);A(G.tor(hr*.85,hr*.06,5,16),'cloth','#7a3a22',0,y-hr*.15,0,Math.PI/2,0,0);break;
 case 'conical':A(G.cone(hr*2.2,hr*1.0,18),'wood','#c8a45a',0,y+hr*.15,0);for(let i=0;i<6;i++)A(G.cone(hr*(2.15-i*.32),hr*.05,18,),'wood',shade('#c8a45a',.85),0,y-hr*.3+i*hr*.17,0);break;
 case 'hood':A(G.sph(hr*1.18,16,10,Math.PI/2+.75,Math.PI*2-1.5),'cloth',c,0,hr*1.0,-hr*.08,0,0,0,1,1.08,1.05);A(G.box(hr*1.5,hr*.42,hr*.35),'cloth',c,0,hr*.42,hr*.75);A(G.box(hr*1.3,hr*.12,hr*.1),'cloth',shade(c,1.4),0,hr*1.27,hr*.95);break;
 case 'leophood':A(G.sph(hr*1.2,16,10,Math.PI/2+.8,Math.PI*2-1.6),'fur','#d9a441',0,hr*1.05,-hr*.05,0,0,0,1,1.05,1.05);for(let i=0;i<10;i++){const a=i*2.1;A(G.sph(hr*.12,6,4),'fur','#2a1e14',Math.cos(a)*hr*.9,hr*(1.2+Math.sin(i)*.3),Math.sin(a)*hr*.9-hr*.1);}
  for(const sd of [1,-1])A(G.cone(hr*.25,hr*.4,6),'fur','#d9a441',sd*hr*.7,hr*2.0,-hr*.1);A(G.box(hr*1.1,hr*.3,hr*.6),'fur','#d9a441',0,hr*1.95,hr*.5,.4,0,0);break;
 case 'kdate':A(G.sph(hr*1.22,14,8,0,Math.PI*2,0,Math.PI/2),'metal',c,0,hr*1.05,0);A(G.cyl(hr*1.6,hr*1.85,hr*.25,16,1),'metal',c,0,hr*.95,-hr*.1,-.2,0,0);
  for(const sd of [1,-1])A(G.cone(hr*.1,hr*1.1,6),'gold','#e0b84a',sd*hr*.5,hr*2.4,hr*.6,.5,0,sd*-.5);A(G.sph(hr*.2,8,6),'gold','#e0b84a',0,hr*1.7,hr*1.05);break;
 case 'plume':A(G.sph(hr*1.18,14,8,0,Math.PI*2,0,Math.PI/2),'metal',c,0,hr*1.05,0);A(G.cyl(hr*.06,hr*.1,hr*.5,6),'gold','#e0b84a',0,hr*2.3,0);
  for(let i=0;i<5;i++)A(G.cap(hr*.12,hr*.5,6),'cloth','#c9382a',0,hr*(2.5+i*.08),-hr*(.15+i*.2),-.9-i*.15,0,0);break;
 case 'kox':A(G.cyl(hr*1.0,hr*1.1,hr*.7,10),'leather',c,0,hr*1.6,0);A(G.cone(hr*.18,hr*.6,6),'leather',shade(c,.8),0,hr*2.2,0);break;
 case 'captassel':A(G.cyl(hr*1.0,hr*1.12,hr*.55,12),'cloth',c,0,hr*1.62,0);A(G.cyl(hr*.04,hr*.04,hr*.5,4),'cloth','#c9382a',0,hr*2.1,0);A(G.cone(hr*.25,hr*.5,8),'cloth','#c9382a',0,hr*2.05,0,Math.PI,0,0);break;
 case 'eboshi':A(G.box(hr*1.2,hr*1.8,hr*1.0),'cloth',c,0,hr*2.4,-hr*.15,-.15,0,0);A(G.tor(hr*.9,hr*.05,5,16),'cloth','#e8e0d0',0,hr*1.55,0,Math.PI/2,0,0);break;
 case 'scarf':A(G.sph(hr*1.12,12,8,0,Math.PI*2,0,Math.PI*.55),'cloth',c,0,hr*1.0,-hr*.02);for(const sd of [1,-1])A(G.box(hr*.25,hr*.9,hr*.08),'cloth',c,sd*hr*.2,hr*.6,-hr*1.1,.3,0,sd*.2);break;
 case 'onimask':A(G.box(hr*1.6,hr*1.5,hr*.3),'metal','#8a1a14',0,hr*.95,hr*.85);for(const sd of [1,-1]){A(G.cone(hr*.18,hr*.8,6),'wood','#efe6d4',sd*hr*.6,hr*2.1,hr*.2,0,0,sd*-.4);A(G.sph(hr*.15,8,6),'glow','#ffd84a',sd*hr*.35,hr*1.15,hr*1.02);}
  A(G.box(hr*.9,hr*.2,hr*.2),'eye','#f4ecd8',0,hr*.5,hr*1.0);break;
 case 'turban':A(G.sph(hr*1.35,14,10),'cloth',c,0,hr*1.5,0,0,0,0,1,.75,1);for(let i=0;i<3;i++)A(G.tor(hr*(1.1-i*.15),hr*.18,6,18),'cloth',shade(c,.9),0,hr*(1.25+i*.25),0,Math.PI/2,0,i*.2);
  A(G.oct(hr*.2),'gem','#d0203a',0,hr*1.55,hr*1.25);A(G.cap(hr*.08,hr*.4,6),'cloth','#ffffff',0,hr*1.95,hr*1.15,-.3,0,0);break;
 case 'keffiyeh':A(G.sph(hr*1.18,16,10,Math.PI/2+.8,Math.PI*2-1.6),'cloth',c,0,hr*1.05,-hr*.05,0,0,0,1,1.05,1.05);A(G.box(hr*2.1,hr*1.6,hr*.2),'cloth',c,0,hr*.3,-hr*.85);for(const sd of [1,-1])A(G.box(hr*.25,hr*1.5,hr*.9),'cloth',c,sd*hr*1.0,hr*.3,-hr*.2);
  for(const k of [0,1])A(G.tor(hr*1.07,hr*.07,6,20),'leather','#1a1414',0,hr*(1.38+k*.15),0,Math.PI/2,0,0);break;
 case 'spikehelm':A(G.sph(hr*1.2,14,8,0,Math.PI*2,0,Math.PI/2),'metal',c,0,hr*1.0,0);A(G.cone(hr*.3,hr*1.0,10),'metal',c,0,hr*2.55,0);A(G.tor(hr*1.15,hr*.06,5,18),'gold','#e0b84a',0,hr*1.05,0,Math.PI/2,0,0);
  A(G.box(hr*.1,hr*.6,hr*.1),'metal',c,0,hr*.85,hr*1.15);break;
 case 'bork':A(G.cyl(hr*.95,hr*1.0,hr*1.6,12),'cloth','#f4efe4',0,hr*2.2,0);A(G.box(hr*1.0,hr*1.2,hr*.15),'cloth','#f4efe4',0,hr*1.5,-hr*1.05,.3,0,0);A(G.cyl(hr*1.05,hr*1.05,hr*.25,12),'gold','#e0b84a',0,hr*1.45,0);A(G.box(hr*.12,hr*.6,hr*.1),'gold','#e0b84a',0,hr*1.85,hr*.95);break;
 case 'furband':A(G.tor(hr*1.0,hr*.22,8,18),'fur','#6a4a2a',0,hr*1.25,0,Math.PI/2,0,0);for(let i=0;i<3;i++)A(G.cone(hr*.1,hr*.7,5),'fur','#efe6d4',(i-1)*hr*.4,hr*1.9,-hr*.6,-.3,0,(i-1)*.3);break;
 case 'griothat':A(G.cyl(hr*1.0,hr*1.15,hr*.9,6),'cloth',c,0,hr*1.85,0);A(G.cyl(hr*1.01,hr*1.16,hr*.18,6),'cloth','#2f6b48',0,hr*1.55,0);for(let i=0;i<6;i++){const a=i/6*Math.PI*2;A(G.sph(hr*.08,6,4),'gem','#f4ecd8',Math.sin(a)*hr*1.1,hr*1.9,Math.cos(a)*hr*1.1);}break;
 case 'kanaga':A(G.box(hr*1.3,hr*1.7,hr*.3),'wood','#8a5a2a',0,hr*.95,hr*.85);A(G.box(hr*.2,hr*1.8,hr*.15),'wood','#6a4020',0,hr*2.4,hr*.6);A(G.box(hr*1.9,hr*.18,hr*.15),'wood','#6a4020',0,hr*2.6,hr*.6);
  for(const sd of [1,-1]){A(G.box(hr*.18,hr*.6,hr*.15),'wood','#6a4020',sd*hr*.85,hr*2.85,hr*.6);A(G.box(hr*.18,hr*.6,hr*.15),'wood','#6a4020',sd*hr*.85,hr*2.2,hr*.6);A(G.box(hr*.3,hr*.12,hr*.05),'eye','#1a0f08',sd*hr*.3,hr*1.15,hr*1.02);}
  for(let i=0;i<3;i++)A(G.box(hr*1.2,hr*.05,hr*.04),'wood','#efe6d4',0,hr*(.45+i*.15),hr*1.02);break;
 case 'anunnaki':A(G.cyl(hr*.85,hr*1.0,hr*1.8,8),'gold','#e0b84a',0,hr*2.4,0);for(let i=0;i<4;i++)A(G.tor(hr*(.92-i*.03),hr*.05,5,8),'gold','#8a6a20',0,hr*(1.7+i*.4),0,Math.PI/2,0,0);for(const sd of [1,-1])A(G.cone(hr*.15,hr*.9,4),'gold','#e0b84a',sd*hr*.7,hr*2.6,0,0,0,sd*-.3);break;
 case 'colossus':A(G.box(hr*2.2,hr*2.6,hr*.5),'gold','#e0b84a',0,hr*.95,hr*.95);for(const sd of [1,-1]){A(G.box(hr*.5,hr*.25,hr*.1),'eye','#1a0f08',sd*hr*.45,hr*1.25,hr*1.22);A(G.cone(hr*.2,hr*1.2,6),'gold','#e0b84a',sd*hr*1.0,hr*2.65,hr*.75,0,0,sd*-.5);}
  A(G.box(hr*.9,hr*.35,hr*.1),'eye','#3a1a08',0,hr*.25,hr*1.22);for(let i=0;i<7;i++)A(G.cone(hr*.12,hr*.7,5),'cloth','#c9382a',(i-3)*hr*.3,hr*2.5,hr*.75);break;
 case 'fez':A(G.cyl(hr*.75,hr*.95,hr*1.0,14),'cloth','#a8221e',0,hr*1.95,0);A(G.cyl(hr*.02,hr*.02,hr*.6,4),'cloth','#1a1414',hr*.3,hr*2.2,-hr*.3,0,0,.6);A(G.cone(hr*.12,hr*.4,6),'cloth','#1a1414',hr*.55,hr*1.85,-hr*.4,Math.PI,0,0);break;
 case 'crown':A(G.cyl(hr*1.0,hr*1.0,hr*.55,16,1),'gold','#f0c850',0,hr*1.7,0);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;A(G.cone(hr*.16,hr*.45,4),'gold','#f0c850',Math.sin(a)*hr*.98,hr*2.15,Math.cos(a)*hr*.98);A(G.oct(hr*.09),'gem',['#d0203a','#2a6ad8','#3fbf8a'][i%3],Math.sin(a)*hr*1.02,hr*1.7,Math.cos(a)*hr*1.02);}break;
 case 'kufi':A(G.cyl(hr*1.0,hr*1.05,hr*.55,14),'cloth',c,0,hr*1.7,0);for(let i=0;i<10;i++){const a=i/10*Math.PI*2;A(G.box(hr*.12,hr*.4,hr*.02),'cloth',['#e0b84a','#2f6b48'][i%2],Math.sin(a)*hr*1.03,hr*1.7,Math.cos(a)*hr*1.03,0,a,0);}break;
 case 'geles':for(let i=0;i<5;i++)A(G.tor(hr*(1.0+i*.12),hr*.2,6,16,Math.PI*1.4),'cloth',i%2?c:shade(c,1.3),0,hr*(1.5+i*.2),-hr*.1*i,Math.PI/2+.3,0,i*.6);A(G.sph(hr*.5,10,8),'cloth',c,0,hr*2.5,-hr*.5);break;
 case 'headdress':A(G.tor(hr*1.02,hr*.1,6,18),'cloth','#c9382a',0,hr*1.3,0,Math.PI/2,0,0);for(let i=0;i<11;i++){const a=-1.3+i/10*2.6;A(G.cap(hr*.1,hr*1.1,6),'cloth',i%2?'#f4ecd8':'#e0b84a',Math.sin(a)*hr*1.0,hr*2.0,-Math.cos(a)*hr*.6,-.35*Math.cos(a),0,-Math.sin(a)*.5);A(G.cone(hr*.1,hr*.25,5),'cloth','#1a1414',Math.sin(a)*hr*1.3,hr*2.65,-Math.cos(a)*hr*.85,-.35*Math.cos(a),0,-Math.sin(a)*.5);}break;
 case 'mianguan':A(G.cyl(hr*.6,hr*.8,hr*.6,10),'cloth','#1a1414',0,hr*1.75,0);A(G.box(hr*2.2,hr*.08,hr*1.4),'cloth','#1a1414',0,hr*2.1,0);for(let i=0;i<9;i++){A(G.cyl(hr*.015,hr*.015,hr*.6,4),'cloth','#e0b84a',(i-4)*hr*.25,hr*1.8,hr*.7);A(G.sph(hr*.06,6,4),'gem','#3fbf8a',(i-4)*hr*.25,hr*1.5,hr*.7);}break;
 case 'wizard':A(G.cone(hr*1.1,hr*2.6,14),'cloth',c,0,hr*2.7,-hr*.1,-.12,0,0);A(G.cyl(hr*1.9,hr*1.9,hr*.08,18),'cloth',c,0,hr*1.45,0);for(let i=0;i<4;i++)A(G.oct(hr*.12),'glow','#ffe27a',Math.sin(i*1.7)*hr*.6,hr*(1.9+i*.4),hr*.7-i*hr*.15);break;
 case 'hornhelm':A(G.sph(hr*1.2,14,8,0,Math.PI*2,0,Math.PI/2),'metal','#7a7a80',0,hr*1.0,0);for(const sd of [1,-1])A(G.tor(hr*.6,hr*.14,6,10,Math.PI*.8),'wood','#efe6d4',sd*hr*1.15,hr*1.7,0,0,Math.PI/2,sd>0?0:Math.PI);A(G.box(hr*.14,hr*.7,hr*.1),'metal','#7a7a80',0,hr*.85,hr*1.15);break;
 case 'circlet':A(G.tor(hr*1.02,hr*.05,5,20),'gold','#f0c850',0,hr*1.35,0,Math.PI/2+.1,0,0);A(G.oct(hr*.16),'gem','#3fbf8a',0,hr*1.4,hr*1.06);break;
 case 'bandana':A(G.sph(hr*1.08,12,8,0,Math.PI*2,0,Math.PI*.5),'cloth',c,0,hr*1.02,0);A(G.tor(hr*1.05,hr*.08,5,18),'cloth',c,0,hr*1.3,0,Math.PI/2,0,0);for(const sd of [1,-1])A(G.box(hr*.15,hr*.6,hr*.05),'cloth',c,sd*hr*.15,hr*.95,-hr*1.1,.4,0,sd*.3);break;
 case 'laurel':for(let i=0;i<14;i++){const a=-2.6+i/13*5.2;A(G.sph(hr*.13,6,4),'gold','#f0c850',Math.sin(a)*hr*1.03,hr*(1.35+Math.abs(a)*.02),Math.cos(a)*hr*1.03,0,a,0,1.6,.6,.5);}break;
 }}
function animalHead(R,L,s,hr){const f=L.fur||L.skin,t=L.head;const A=(...a)=>R.add('head',...a);const eyeC=L.eye||'#2a1a10';
 const big=t==='bear'||t==='lion'||t==='tiger'||t==='elephant';const k=big?1.2:1;
 A(G.sph(hr*1.05*k,16,12),'fur',f,0,hr*1.0,0,0,0,0,1,1,1);
 const snoutC=t==='tiger'||t==='fox'||t==='cat'||t==='leopard'||t==='lion'?'#f4ecd8':shade(f,1.15);
 for(const sd of [1,-1]){A(G.sph(hr*.2,10,8),'eye','#f4f1ea',sd*hr*.42*k,hr*1.15,hr*.85*k,0,0,0,1,1,.6);A(G.sph(hr*.12,8,6),'eye',eyeC,sd*hr*.42*k,hr*1.14,hr*.94*k,0,0,0,1,1.2,.5);A(G.sph(hr*.04,6,4),'glow','#ffffff',sd*hr*.38*k,hr*1.2,hr*.99*k);
  A(G.box(hr*.35,hr*.07,hr*.08),'fur',shade(f,.6),sd*hr*.42*k,hr*1.42,hr*.85*k,0,0,sd*-.2);}
 const ears=(geo,y,x,z,rx=0,rz=0,col=f,inner=true)=>{for(const sd of [1,-1]){A(geo(),'fur',col,sd*x,y,z,rx,0,sd*rz);if(inner)A(geo(),'skin','#e8a8a0',sd*x*1.0,y-hr*.02,z+hr*.06,rx,0,sd*rz,.6,.7,.6);}};
 switch(t){
 case 'mouse':A(G.sph(hr*.45,10,8),'fur',snoutC,0,hr*.8,hr*.8,0,0,0,1,.8,1.1);A(G.sph(hr*.1,6,4),'skin','#e87a8a',0,hr*.85,hr*1.3);ears(()=>G.cyl(hr*.45,hr*.45,hr*.08,14),hr*1.75,hr*.75,0,Math.PI/2,0);
  for(const sd of [1,-1])for(let i=0;i<3;i++)A(G.box(hr*.5,hr*.015,hr*.015),'hair','#2a1a14',sd*hr*.45,hr*(.8+i*.06),hr*1.15,0,0,sd*(.2-i*.2));break;
 case 'rabbit':A(G.sph(hr*.45,10,8),'fur',snoutC,0,hr*.75,hr*.75,0,0,0,1,.8,1);A(G.sph(hr*.08,6,4),'skin','#e87a8a',0,hr*.85,hr*1.18);ears(()=>G.cap(hr*.18,hr*1.1,8),hr*2.4,hr*.35,-hr*.1,0,.15);A(G.box(hr*.2,hr*.12,hr*.05),'eye','#f4f1ea',0,hr*.55,hr*1.1);break;
 case 'fox':case 'cat':case 'leopard':case 'tiger':case 'lion':{
  const sn=t==='fox'?.75:.55;A(G.cone(hr*.42,hr*sn,10),'fur',f,0,hr*.85,hr*(.85+sn*.3)*k,Math.PI/2,0,0,1,1,.8);A(G.sph(hr*.4,10,8),'fur',snoutC,0,hr*.7,hr*.85*k,0,0,0,1.1,.7,.9);
  A(G.sph(hr*.11,6,5),'skin','#2a1a14',0,hr*.95,hr*(1.15+sn*.45)*k);A(G.box(hr*.3,hr*.04,hr*.05),'skin','#3a1a14',0,hr*.55,hr*1.15*k);
  ears(()=>G.cone(hr*.3,hr*.55,4),hr*1.95*k,hr*.6*k,0,0,.25);
  for(const sd of [1,-1])for(let i=0;i<3;i++)A(G.box(hr*.6,hr*.012,hr*.012),'hair','#f4ecd8',sd*hr*.5,hr*(.72+i*.07),hr*1.1*k,0,0,sd*(.15-i*.15));
  if(t==='tiger')for(let i=0;i<7;i++){const a=-1.2+i*.4;A(G.box(hr*.08,hr*.5,hr*.06),'fur','#1a1412',Math.sin(a)*hr*1.15,hr*1.3,Math.cos(a)*hr*.85-hr*.1,.2,a,.3*(i%2?1:-1));}
  if(t==='leopard')for(let i=0;i<12;i++){const a=i*2.4,b=.5+(i%3)*.3;A(G.tor(hr*.09,hr*.03,4,8),'fur','#2a1e14',Math.sin(a)*hr*1.02*Math.sin(b+.9),hr*(1.0+Math.cos(b+.9)*1.0),Math.cos(a)*hr*1.02*Math.sin(b+.9),0,a,0);}
  if(t==='lion')for(let i=0;i<16;i++){const a=i/16*Math.PI*2;A(G.cone(hr*.32,hr*.9,5),'fur',L.mane,Math.cos(a)*hr*1.15*k,hr*1.0+Math.sin(a)*hr*1.15*k,-hr*.2,Math.PI/2,0,-a+Math.PI/2,1,1,.7);}
  break;}
 case 'monkey':A(G.sph(hr*.75,12,10),'skin','#e8c8a0',0,hr*.85,hr*.55,0,0,0,1,.9,.7);ears(()=>G.sph(hr*.3,8,6),hr*1.0,hr*1.1,0,0,0,'#e8c8a0',false);A(G.box(hr*.4,hr*.05,hr*.05),'skin','#5a3a2a',0,hr*.55,hr*1.05);A(G.tor(hr*1.05,hr*.08,5,18),'gold','#e0b84a',0,hr*1.55,0,Math.PI/2,0,0);break;
 case 'bear':A(G.sph(hr*.5,10,8),'fur',shade(f,1.35),0,hr*.75,hr*1.0,0,0,0,1,.8,1);A(G.sph(hr*.15,8,6),'skin','#1a1210',0,hr*.9,hr*1.45);ears(()=>G.sph(hr*.3,8,6),hr*2.0,hr*.8,0);break;
 case 'elephant':for(let i=0;i<6;i++)A(G.cyl(hr*(.32-i*.035),hr*(.36-i*.035),hr*.4,10),'fur',f,0,hr*(.6-i*.33),hr*(1.05+Math.sin(i*.5)*.2),.25+i*.08,0,0);
  for(const sd of [1,-1]){A(G.sph(hr*1.0,12,8),'fur',f,sd*hr*1.35,hr*1.0,-hr*.1,0,sd*.4,0,.18,1.1,.9);A(G.sph(hr*.85,12,8),'skin','#d8a8a0',sd*hr*1.3,hr*1.0,hr*.02,0,sd*.4,0,.1,.9,.75);
   A(G.cone(hr*.12,hr*.9,8),'wood','#f4ecd8',sd*hr*.4,hr*.45,hr*1.15,1.9,0,sd*.25);}break;
 case 'camel':A(G.cap(hr*.42,hr*.9,10),'fur',f,0,hr*.85,hr*1.0,Math.PI/2.4,0,0);A(G.sph(hr*.38,10,8),'fur',shade(f,.85),0,hr*.65,hr*1.5);ears(()=>G.cone(hr*.15,hr*.4,5),hr*1.85,hr*.7,-hr*.1,-.3,.4,f,false);
  A(G.tor(hr*.5,hr*.06,5,14),'cloth',L.teamC,0,hr*.8,hr*1.2,Math.PI/2.4,0,0);break;
 }
 hat(R,Object.assign({},L,{hat:L.hat}),s,hr*(big?1.15:1));neckJ(R,L,s);}
function skirt(R,L,s,tw,td){const t=L.skirt,c=L.skirtC;if(!t)return;const A=(...a)=>R.add('hips',...a);const r=tw*1.0,z=td/tw;
 switch(t){
 case 'robe':A(G.cyl(r*.95,r*1.6,.85*s,14,1),'cloth',c,0,-.45*s,0,0,0,0,1,1,z*1.1);A(G.cyl(r*1.6,r*1.62,.05*s,14,1),'cloth',shade(c,.75),0,-.85*s,0,0,0,0,1,1,z*1.1);break;
 case 'tunic':A(G.cyl(r*.95,r*1.3,.4*s,14,1),'cloth',c,0,-.2*s,0,0,0,0,1,1,z*1.1);A(G.cyl(r*1.3,r*1.32,.04*s,14,1),'cloth',shade(c,.7),0,-.4*s,0,0,0,0,1,1,z*1.1);break;
 case 'hakama':A(G.cyl(r*.95,r*1.5,.75*s,14,1),'cloth',c,0,-.38*s,0,0,0,0,1,1,z*1.1);for(let i=0;i<5;i++)A(G.box(.008*s,.7*s,.01*s),'cloth',shade(c,.7),(-.1+i*.05)*s,-.4*s,td*1.3);break;
 case 'kilt':case 'raffia':case 'shuka':{const N=t==='raffia'?22:14;for(let i=0;i<N;i++){const a=i/N*Math.PI*2;A(G.box(t==='raffia'?.025*s:.07*s,.38*s,.02*s),t==='raffia'?'wood':'leather',t==='raffia'?'#c8a45a':t==='shuka'?(i%2?c:shade(c,.6)):(i%3?'#6a4a2a':'#efe6d4'),Math.sin(a)*r*1.1,-.2*s,Math.cos(a)*td*1.15,.12*Math.cos(a),a,0);}
  A(G.tor(r*1.0,.02*s,5,18),'leather','#3a2416',0,0,0,Math.PI/2,0,0,1,z,1);break;}
 case 'tassets':for(const sd of [1,-1])for(let j=0;j<3;j++)A(G.box(.15*s,.1*s,.03*s),'metal',L.armor||'#7a7a80',sd*.09*s,(-.08-j*.09)*s,td*1.05+j*.006*s,.1,0,0);A(G.box(tw*2,.35*s,.02*s),'cloth',c,0,-.18*s,-td*1.05);break;
 case 'mawashi':A(G.cyl(r*1.02,r*1.0,.12*s,14),'cloth',c,0,-.02*s,0,0,0,0,1,1,z*1.05);for(let i=0;i<5;i++)A(G.box(.02*s,.25*s,.01*s),'cloth','#efe6d4',(-.06+i*.03)*s,-.18*s,td*1.05);break;
 case 'tiger':A(G.cyl(r*.98,r*1.25,.32*s,12,1),'fur','#e0a040',0,-.16*s,0,0,0,0,1,1,z*1.1);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;A(G.box(.03*s,.28*s,.01*s),'fur','#1a1412',Math.sin(a)*r*1.12,-.16*s,Math.cos(a)*td*1.2,0,a,.2);}break;
 }}
function capeOn(R,L,s,tw,td){const c=L.capeC||L.teamC,t=L.cape;const len=t==='manto'?1.25:t==='real'?1.15:.9;
 R.add('chest',G.box(tw*2.3,len*s,.025*s),t==='fur'?'fur':'cloth',t==='fur'?'#6a4a2a':c,0,(.3-len/2)*s,-td*1.25,.08,0,0);
 R.add('chest',G.cyl(tw*1.15,tw*1.15,.06*s,12,1,),'cloth',shade(c,.8),0,.32*s,0,0,0,0,1,1,td/tw*1.1);
 if(t==='real'){R.add('chest',G.box(tw*2.32,.05*s,.03*s),'gold','#f0c850',0,(.3-len)*s,-td*1.25-.04*len*s,.08,0,0);for(const sd of [1,-1])R.add('chest',G.box(.04*s,len*s,.03*s),'gold','#f0c850',sd*tw*1.15,(.3-len/2)*s,-td*1.26,.08,0,0);R.add('chest',G.sph(.04*s,8,6),'gem','#d0203a',0,.3*s,td*1.05);}
 if(t==='fur')for(let i=0;i<7;i++)R.add('chest',G.cone(.05*s,.12*s,5),'fur','#6a4a2a',(-.18+i*.06)*s,(.3-len)*s,-td*1.3,Math.PI,0,0);}
function wingsOn(R,L,s,tw,td){const t=L.wings;const col={penas:'#f4ecd8',morcego:'#3a2440',cristal:'#9ad8ff',fogo:'#ff7a2a'}[t]||'#f4ecd8';const kind=t==='cristal'||t==='fogo'?'glow':t==='morcego'?'leather':'cloth';
 for(const sd of [1,-1])for(let i=0;i<5;i++){const a=.3+i*.22;const ln=(.75-i*.08)*s;
  R.add('chest',t==='penas'?G.cap(.05*s,ln,6):G.box(.05*s,ln,.015*s),kind,i%2&&t==='penas'?shade(col,.9):col,sd*(.12+Math.cos(a)*ln*.45)*s/s+sd*.08*s,.25*s+Math.sin(a)*ln*.45,-td*1.3-.05*s,-.2,0,sd*(-Math.PI/2+a),1,1,1);}
 for(const sd of [1,-1])R.add('chest',G.cap(.03*s,.5*s,6),kind==='glow'?'gold':'leather',kind==='glow'?'#e0b84a':'#2a1a20',sd*.28*s,.38*s,-td*1.3,0,0,sd*-1.1);}
function tailOn(R,L,s){const t=L.tail,f=L.fur||L.skin;const A=(...a)=>R.add('hips',...a);
 if(t==='puff'){A(G.sph(.08*s,8,6),'fur','#ffffff',0,-.02*s,-.16*s);return;}
 if(t==='fox'){A(G.cap(.09*s,.4*s,8),'fur',f,0,-.15*s,-.32*s,-1.0,0,0);A(G.sph(.08*s,8,6),'fur','#f4ecd8',0,-.28*s,-.5*s);return;}
 const N=t==='small'?2:5;for(let i=0;i<N;i++)A(G.cap((t==='lion'?.03:.035)*s,.12*s,6),'fur',t==='tiger'&&i%2?'#1a1412':f,0,(-.08-i*.06)*s,(-.16-i*.1)*s,-.8+i*.1,0,0);
 if(t==='lion')A(G.sph(.06*s,8,6),'fur',L.mane,0,-.4*s,-.62*s);}
function weapon(R,L,s,S){const t=L.wpn;if(!t)return;const A=(...a)=>R.add('hand.'+S,...a);const y=-.06*s;const steel=L.weaponC||'#dfe6ea',wood='#6a4428',gold='#e0b84a',arcane=L.weaponC||'#55d8ff';
 const grip=()=>A(G.cyl(.016*s,.016*s,.14*s,6),'leather','#2a1a10',0,y,0,Math.PI/2,0,0);
 switch(t){
 case 'katana':case 'tanto':case 'jian':case 'machete':case 'scimitar':case 'greatsword':{const len={katana:.75,tanto:.32,jian:.68,machete:.45,scimitar:.62,greatsword:1.05}[t]*s;const wd={katana:.035,tanto:.03,jian:.04,machete:.07,scimitar:.06,greatsword:.1}[t]*s;
  grip();A(G.cyl(.04*s,.04*s,.012*s,8),'gold',gold,0,y,.08*s,Math.PI/2,0,0);A(G.box(.012*s,wd,len),'metal',steel,0,y+(t==='scimitar'?.03*s:0),.09*s+len/2,t==='scimitar'?-.15:0,0,0);A(G.box(.014*s,wd*.2,len*.68),'glow',arcane,0,y+(t==='scimitar'?.03*s:0),.09*s+len/2+wd*.19,t==='scimitar'?-.15:0,0,0);
  if(t==='greatsword')A(G.box(.03*s,.24*s,.03*s),'gold',gold,0,y,.08*s);break;}
 case 'yari':case 'longspear':case 'iklwa':case 'guandao':{const len={yari:1.9,longspear:2.2,iklwa:1.3,guandao:2.0}[t]*s;A(G.cyl(.018*s,.018*s,len,6),'wood',wood,0,y,len*.25,Math.PI/2,0,0);
  if(t==='guandao'){A(G.box(.015*s,.16*s,.4*s),'metal',steel,0,y+.05*s,len*.75+.18*s);A(G.sph(.05*s,6,4),'cloth','#c9382a',0,y,len*.75);}
  else A(G.cone(.04*s,(t==='iklwa'?.32:.22)*s,4),'metal',steel,0,y,len*.75+.1*s,Math.PI/2,0,0);if(t==='yari')A(G.tor(.03*s,.01*s,4,8),'cloth','#c9382a',0,y,len*.74);break;}
 case 'staff':case 'magicstaff':case 'lanternstaff':case 'cone':{A(G.cyl(.02*s,.022*s,1.7*s,6),'wood',wood,0,y,0);
  if(t==='magicstaff'){A(G.ico(.07*s,0),'glow',arcane,0,y+.92*s,0);A(G.tor(.08*s,.012*s,4,10),'gold',gold,0,y+.85*s,0,Math.PI/2,0,0);}
  if(t==='lanternstaff'){A(G.box(.1*s,.14*s,.1*s),'glow','#ffd84a',0,y+.78*s,.06*s);A(G.cone(.08*s,.08*s,4),'metal','#2a2226',0,y+.9*s,.06*s);}
  if(t==='cone'){A(G.cone(.08*s,.25*s,8),'gold',gold,0,y+.95*s,0);}
  if(t==='staff'){for(const k of [1,-1])A(G.tor(.025*s,.008*s,4,8),'gold',gold,0,y+k*.8*s,0,Math.PI/2,0,0);}break;}
 case 'club':case 'kanabo':case 'goldclub':case 'maul':{const g=t==='goldclub'?'gold':'wood',c=t==='goldclub'?gold:t==='kanabo'?'#2a2226':wood;A(G.cyl(.02*s,.02*s,.6*s,6),'wood',wood,0,y,.2*s,Math.PI/2,0,0);
  if(t==='maul')A(G.box(.18*s,.14*s,.24*s),'metal','#4a4a50',0,y,.55*s);else{A(G.cyl(.06*s,.09*s,.55*s,8),g,c,0,y,.68*s,Math.PI/2,0,0);if(t==='kanabo'||t==='goldclub')for(let i=0;i<8;i++)A(G.cone(.02*s,.05*s,4),'metal','#cfd6dc',Math.cos(i)*.08*s,y+Math.sin(i)*.08*s,(.5+i*.04)*s,0,0,i);}break;}
 case 'axe':A(G.cyl(.02*s,.02*s,.75*s,6),'wood',wood,0,y,.25*s,Math.PI/2,0,0);A(G.box(.015*s,.22*s,.18*s),'metal',steel,0,y+.1*s,.55*s);break;
 case 'claw':for(let i=0;i<3;i++)A(G.cone(.012*s,.2*s,4),'metal',steel,(i-1)*.025*s,y-.02*s,.1*s,Math.PI/2,0,0);break;
 case 'yumi':if(S==='L'||!L.dual){const B='hand.L';R.add(B,G.tor(.6*s,.012*s,4,16,Math.PI*.7),'wood','#5a3a1e',0,-.05*s,0,0,Math.PI/2,Math.PI*.65);R.add(B,G.cyl(.002*s,.002*s,1.05*s,3),'cloth','#efe6d4',0,-.05*s,-.25*s);}break;
 case 'crossbow':A(G.box(.05*s,.05*s,.5*s),'wood',wood,0,y,.2*s);A(G.tor(.25*s,.012*s,4,10,Math.PI*.8),'wood','#3a2a1a',0,y,.42*s,Math.PI/2,0,Math.PI*.1);A(G.box(.06*s,.12*s,.16*s),'metal','#4a4a50',0,y+.05*s,.25*s);break;
 case 'sling':A(G.cyl(.004*s,.004*s,.45*s,3),'leather','#6a4a2a',0,y-.2*s,0);A(G.sph(.04*s,6,4),'leather','#5a3a1e',0,y-.43*s,0);break;
 case 'rocket':A(G.cyl(.06*s,.06*s,.7*s,10),'metal','#8a3a22',0,y+.05*s,.1*s,Math.PI/2,0,0);A(G.cone(.07*s,.14*s,8),'metal','#e0b84a',0,y+.05*s,.52*s,Math.PI/2,0,0);break;
 case 'naft':A(G.cyl(.05*s,.05*s,.6*s,10),'metal','#5a5a60',0,y,.2*s,Math.PI/2,0,0);A(G.cone(.03*s,.12*s,8),'glow','#ff6a1a',0,y,.55*s,-Math.PI/2,0,0);break;
 case 'flask':A(G.sph(.07*s,10,8),'glow','#7aff9a',0,y-.04*s,.04*s);A(G.cyl(.02*s,.025*s,.08*s,8),'eye','#d8e8f0',0,y+.04*s,.04*s);break;
 case 'kora':A(G.sph(.18*s,12,8),'wood','#8a5a2a',0,y-.12*s,.12*s,0,0,0,1,1,.6);A(G.cyl(.015*s,.015*s,.8*s,6),'wood',wood,0,y+.25*s,.12*s);for(let i=0;i<4;i++)A(G.cyl(.002*s,.002*s,.7*s,3),'cloth','#efe6d4',(i-1.5)*.02*s,y+.2*s,.2*s);break;
 }}
/* ---------------- quadrúpedes (montarias e quimera) com cavaleiro ---------------- */
function quad(L){const R=new Rig(),s=L.h/2.0;const f=L.fur||'#d9a441';
 R.bone('hips',null,0,.78*s,-.35*s);R.bone('spine','hips',0,.02*s,.35*s);R.bone('chest','spine',0,0,.35*s);R.bone('neck','chest',0,.12*s,.2*s);R.bone('head','neck',0,.3*s,.15*s);
 for(const sd of [1,-1]){const S=sd>0?'L':'R';R.bone('uarm.'+S,'chest',.17*sd*s,-.12*s,0);R.bone('farm.'+S,'uarm.'+S,0,-.3*s,0);R.bone('hand.'+S,'farm.'+S,0,-.28*s,0);
  R.bone('thigh.'+S,'hips',.17*sd*s,-.1*s,0);R.bone('shin.'+S,'thigh.'+S,0,-.3*s,0);R.bone('foot.'+S,'shin.'+S,0,-.28*s,0);}
 R.bone('tail','hips',0,.02*s,-.12*s);R.bone('sela','spine',0,.24*s,0);
 R.add('spine',G.cap(.28*s,.75*s,12),'fur',f,0,0,0,Math.PI/2,0,0,1.1,1,1);R.add('chest',G.sph(.3*s,12,10),'fur',f,0,0,.05*s);R.add('hips',G.sph(.28*s,12,10),'fur',f,0,0,-.05*s);
 if(L.hump)R.add('spine',G.sph(.22*s,12,8),'fur',f,0,.25*s,0,0,0,0,1,.8,1.2);
 R.add('neck',G.cap(.13*s,.3*s,10),'fur',f,0,.12*s,.03*s,.5,0,0);
 // cabeça
 const hr=.2*s;const A=(...a)=>R.add('head',...a);A(G.sph(hr,14,10),'fur',f,0,.05*s,.05*s);A(G.cap(hr*.55,hr*.9,10),'fur',L.snout||shade(f,1.2),0,0,hr*1.1,Math.PI/2,0,0);A(G.sph(hr*.18,6,5),'skin','#1a1210',0,.02*s,hr*1.75);
 for(const sd of [1,-1]){A(G.sph(hr*.2,8,6),'eye','#f4f1ea',sd*hr*.5,hr*.55,hr*.75);A(G.sph(hr*.12,6,5),'eye',L.eye||'#2a1a10',sd*hr*.5,hr*.55,hr*.85);A(G.cone(hr*.25,hr*.5,4),'fur',f,sd*hr*.55,hr*1.1,0,0,0,sd*-.3);}
 if(L.spots)for(let i=0;i<22;i++){const a=i*2.3,b=(i%5)/5;R.add('spine',G.tor(.035*s,.012*s,4,8),'fur',L.spots,Math.sin(a)*.27*s,Math.cos(a)*.27*s,(-.4+b*.8)*s,0,a,0);}
 if(L.stripes)for(let i=0;i<10;i++)R.add('spine',G.tor(.27*s,.02*s,4,10,Math.PI*.7),'fur',L.stripes,0,.02*s,(-.4+i*.09)*s,0,0,Math.PI*.15+(i%2)*.1);
 if(L.mane)for(let i=0;i<10;i++){const a=i/10*Math.PI*2;R.add('neck',G.cone(.07*s,.25*s,5),'fur',L.mane,Math.cos(a)*.14*s,.2*s+Math.sin(a)*.14*s,0,0,0,-a+Math.PI/2);}
 if(L.horns)for(const sd of [1,-1])A(G.cone(hr*.15,hr*.9,6),'wood','#efe6d4',sd*hr*.45,hr*1.4,-hr*.1,-.4,0,sd*-.3);
 if(L.wings2)for(const sd of [1,-1])R.add('chest',G.box(.7*s,.02*s,.4*s),'leather',L.wings2,sd*.45*s,.25*s,-.1*s,0,0,sd*.35);
 for(const S of ['L','R']){R.add('uarm.'+S,G.cap(.1*s,.2*s,8),'fur',f,0,-.14*s,0);R.add('farm.'+S,G.cap(.075*s,.2*s,8),'fur',f,0,-.14*s,0);R.add('hand.'+S,G.sph(.075*s,8,6),'fur',shade(f,.8),0,-.02*s,.03*s,0,0,0,1,.6,1.3);
  R.add('thigh.'+S,G.cap(.12*s,.2*s,8),'fur',f,0,-.14*s,0);R.add('shin.'+S,G.cap(.075*s,.2*s,8),'fur',f,0,-.14*s,0);R.add('foot.'+S,G.sph(.075*s,8,6),'fur',shade(f,.8),0,-.02*s,.03*s,0,0,0,1,.6,1.3);}
 for(let i=0;i<4;i++)R.add('tail',G.cap(.04*s,.15*s,6),'fur',L.stripes&&i%2?L.stripes:f,0,-i*.06*s,-(.1+i*.13)*s,-1.1+i*.15,0,0);
 if(L.tailSnake)R.add('tail',G.sph(.08*s,8,6),'fur','#3a6a2a',0,-.25*s,-.62*s);
 // sela e cavaleiro
 R.add('sela',G.box(.42*s,.08*s,.45*s),'leather','#5a2a1a',0,0,0);R.add('sela',G.box(.5*s,.3*s,.02*s),'cloth',L.teamC,0,-.18*s,0,0,0,0);
 if(L.rider){const rL=L.rider;const ss=s*.9;const rb=(n,p,x,y,z)=>R.bone('r_'+n,p?'r_'+p:'sela',x*ss,y*ss,z*ss);
  rb('hips',null,0,.12,0);rb('chest','hips',0,.38,0);rb('head','chest',0,.4,0);for(const sd of [1,-1]){const S=sd>0?'L':'R';rb('uarm.'+S,'chest',.22*sd,.22,0);rb('farm.'+S,'uarm.'+S,0,-.3,0);rb('hand.'+S,'farm.'+S,0,-.28,0);rb('thigh.'+S,'hips',.12*sd,-.02,0);}
  const tw=.18*ss;R.add('r_chest',G.cyl(tw,tw*.85,.42*ss,12),'cloth',rL.top,0,.05*ss,0,0,0,0,1,1,.7);R.add('r_hips',G.cyl(tw*.85,tw*.9,.15*ss,12),'cloth',rL.pants,0,0,0,0,0,0,1,1,.7);
  for(const S of ['L','R']){const sd=S==='L'?1:-1;R.add('r_thigh.'+S,G.cap(.06*ss,.3*ss,8),'cloth',rL.pants,sd*.04*ss,-.05*ss,.12*ss,1.3,0,sd*.5);R.add('r_thigh.'+S,G.cap(.05*ss,.3*ss,8),'leather',rL.shoe,sd*.3*ss,-.3*ss,.18*ss,0,0,sd*.25);
   R.add('r_uarm.'+S,G.cap(.05*ss,.2*ss,8),'cloth',rL.sl||rL.top,0,-.14*ss,0);R.add('r_farm.'+S,G.cap(.045*ss,.18*ss,8),'skin',rL.skin,0,-.13*ss,0);R.add('r_hand.'+S,G.sph(.045*ss,8,6),'skin',rL.skin,0,-.04*ss,0);}
  const hr2=.125*ss*1.08;R.add('r_head',G.cyl(.05*ss,.06*ss,.1*ss,8),'skin',rL.skin,0,-.02*ss,0);
  const sub=Object.assign({},rL);const save=R.add.bind(R);R.add=(b,...a)=>save((b==='head'||b==='neck')?'r_head':b,...a);humanHead(R,sub,ss,hr2);
  R.add=(b,...a)=>save(b.startsWith('hand.')?'r_'+b:b==='head'?'r_head':b,...a);weapon(R,sub,ss,'R');R.add=save;}
 return R;}
/* ---------------- voadores e dragão ---------------- */
function bat(L){const R=new Rig(),s=L.h/1.6;const f='#4a3a4a';R.bone('hips',null,0,1.0*s,0);R.bone('chest','hips',0,.15*s,.1*s);R.bone('head','chest',0,.12*s,.25*s);
 for(const sd of [1,-1]){const S=sd>0?'L':'R';R.bone('uarm.'+S,'chest',.15*sd*s,.05*s,0);R.bone('farm.'+S,'uarm.'+S,.35*sd*s,0,0);R.bone('thigh.'+S,'hips',.1*sd*s,-.1*s,0);}R.bone('tail','hips',0,0,-.2*s);
 R.add('hips',G.sph(.2*s,12,10),'fur',f,0,0,0,0,0,0,1,.9,1.3);R.add('chest',G.sph(.18*s,12,10),'fur',shade(f,1.2),0,0,0);
 const hr=.16*s,A=(...a)=>R.add('head',...a);A(G.sph(hr,12,10),'fur',f);A(G.cap(hr*.5,hr*.5,8),'fur','#8a6a5a',0,-hr*.2,hr*.9,Math.PI/2,0,0);A(G.sph(hr*.15,6,4),'skin','#1a1210',0,-hr*.15,hr*1.35);
 for(const sd of [1,-1]){A(G.cone(hr*.4,hr*1.1,4),'fur',f,sd*hr*.6,hr*1.0,-hr*.1,0,0,sd*-.3);A(G.sph(hr*.22,8,6),'glow','#ffd84a',sd*hr*.45,hr*.25,hr*.8);A(G.cone(hr*.06,hr*.25,4),'eye','#f4f1ea',sd*hr*.2,-hr*.55,hr*.8,Math.PI,0,0);}
 for(const S of ['L','R']){const sd=S==='L'?1:-1;R.add('uarm.'+S,G.cap(.025*s,.35*s,6),'leather','#2a1a20',sd*.17*s,0,0,0,0,Math.PI/2);R.add('farm.'+S,G.box(.55*s,.015*s,.45*s),'leather','#5a3a5a',sd*.25*s,0,-.12*s);
  R.add('uarm.'+S,G.box(.35*s,.015*s,.35*s),'leather','#5a3a5a',sd*.17*s,0,-.12*s);R.add('thigh.'+S,G.cap(.04*s,.2*s,6),'fur',f,0,-.12*s,0);}
 R.add('tail',G.cone(.04*s,.4*s,6),'fur',f,0,0,-.2*s,-Math.PI/2,0,0);R.add('chest',G.tor(.16*s,.025*s,5,14),'leather','#a8322a',0,.08*s,.05*s,Math.PI/2.5,0,0);R.add('chest',G.sph(.04*s,8,6),'gold','#f0c850',0,0,.2*s);return R;}
function fireflies(L){const R=new Rig(),s=1;R.bone('hips',null,0,1.1,0);for(let i=0;i<3;i++){const a=i/3*Math.PI*2;R.bone('b'+i,'hips',Math.cos(a)*.35,i*.12,Math.sin(a)*.35);
  R.add('b'+i,G.sph(.07,8,6),'cloth','#2a3a2a',0,0,0,0,0,0,1,1,1.4);R.add('b'+i,G.sph(.075,8,6),'glow','#d8ff6a',0,-.02,-.1);R.add('b'+i,G.sph(.05,8,6),'cloth','#2a2a2a',0,.02,.1);
  for(const sd of [1,-1])R.add('b'+i,G.box(.16,.01,.07),'glow','#e8f4ff',sd*.09,.06,0,0,0,sd*.3);for(const sd of [1,-1])R.add('b'+i,G.cyl(.004,.004,.1,3),'cloth','#1a1a1a',sd*.02,.07,.15,.6,0,sd*.3);}
 return R;}
function dragon(L){const R=new Rig(),s=L.h/3.4;const f='#c9382a',belly='#f0c850';const N=10;R.bone('hips',null,0,1.6*s,0);let prev='hips';
 for(let i=0;i<N;i++){const n='seg'+i;R.bone(n,prev,0,0,i===0?0:-.42*s);prev=n;}R.bone('neck','hips',0,.1*s,.35*s);R.bone('head','neck',0,.1*s,.35*s);
 for(let i=0;i<N;i++){const r=(.3-i*.022)*s;R.add('seg'+i,G.sph(r,12,9),'fur',f,0,0,0,0,0,0,1,1,1.5);R.add('seg'+i,G.sph(r*.85,10,7),'gold',belly,0,-r*.35,0,0,0,0,1,.7,1.4);
  if(i%2===0)R.add('seg'+i,G.cone(r*.4,r*1.2,4),'gold',belly,0,r*1.0,0);
  if(i===2||i===6)for(const sd of [1,-1]){R.add('seg'+i,G.cap(.06*s,.45*s,6),'fur',f,sd*r*.9,-r*.8,0,0,0,sd*.6);R.add('seg'+i,G.cone(.08*s,.15*s,4),'eye','#f4f1ea',sd*r*1.25,-r*1.35,.05*s,Math.PI/2,0,0);}}
 R.add('seg9',G.cone(.15*s,.6*s,6),'gold',belly,0,0,-.4*s,-Math.PI/2,0,0);R.add('neck',G.cap(.2*s,.4*s,10),'fur',f,0,0,0,Math.PI/2,0,0);
 const hr=.3*s,A=(...a)=>R.add('head',...a);A(G.sph(hr,14,10),'fur',f,0,0,0,0,0,0,1,.85,1.1);A(G.box(hr*1.1,hr*.6,hr*1.4),'fur',f,0,-hr*.15,hr*1.0);A(G.box(hr*1.0,hr*.25,hr*1.3),'gold',belly,0,-hr*.5,hr*1.0);
 for(const sd of [1,-1]){A(G.sph(hr*.2,8,6),'glow','#ffe27a',sd*hr*.45,hr*.3,hr*.6);A(G.cone(hr*.12,hr*1.4,6),'gold','#f4ecd8',sd*hr*.45,hr*.95,-hr*.5,-.9,0,sd*-.3);
  A(G.cap(hr*.03,hr*1.6,4),'hair','#f0c850',sd*hr*.55,-hr*.2,hr*1.6,.2,0,sd*1.2);A(G.cone(hr*.06,hr*.25,4),'eye','#f4f1ea',sd*hr*.35,-hr*.45,hr*1.55,Math.PI,0,0);}
 for(let i=0;i<7;i++)A(G.cone(hr*.12,hr*.5,4),'hair','#f4ecd8',0,hr*.75,-hr*(.1+i*.25),-.6,0,0);return R;}
/* ---------------- Caveira Dourada (criatura original) ---------------- */
function goldSkull(L){const L2=Object.assign({},L);const R=new Rig(),s=L.h/2.05;const g='#e8c04a',dg='#8a6a20';
 R.bone('hips',null,0,1.0*s,0);R.bone('spine','hips',0,.1*s,0);R.bone('chest','spine',0,.28*s,0);R.bone('neck','chest',0,.3*s,0);R.bone('head','neck',0,.09*s,0);
 for(const sd of [1,-1]){const S=sd>0?'L':'R';R.bone('clav.'+S,'chest',.06*sd*s,.22*s,0);R.bone('uarm.'+S,'clav.'+S,.15*sd*s,0,0);R.bone('farm.'+S,'uarm.'+S,0,-.3*s,0);R.bone('hand.'+S,'farm.'+S,0,-.28*s,0);
  R.bone('thigh.'+S,'hips',.1*sd*s,-.04*s,0);R.bone('shin.'+S,'thigh.'+S,0,-.46*s,0);R.bone('foot.'+S,'shin.'+S,0,-.42*s,0);}
 R.add('spine',G.cyl(.03*s,.03*s,.4*s,6),'gold',g,0,.1*s,-.05*s);for(let i=0;i<5;i++)R.add('chest',G.tor((.17-i*.01)*s,.018*s,4,14,Math.PI*1.5),'gold',g,0,(-.05+i*.07)*s,0,Math.PI/2,0,Math.PI*.25);
 R.add('hips',G.tor(.13*s,.035*s,5,12),'gold',g,0,0,0,Math.PI/2,0,0,1,.7,1);
 for(const sd of [1,-1]){const S=sd>0?'L':'R';R.add('clav.'+S,G.sph(.07*s,8,6),'gold',g,.12*sd*s,0,0);R.add('uarm.'+S,G.cyl(.025*s,.025*s,.28*s,6),'gold',g,0,-.14*s,0);R.add('farm.'+S,G.cyl(.022*s,.022*s,.26*s,6),'gold',g,0,-.13*s,0);
  R.add('hand.'+S,G.sph(.04*s,6,5),'gold',g,0,-.03*s,0);R.add('thigh.'+S,G.cyl(.03*s,.03*s,.42*s,6),'gold',g,0,-.22*s,0);R.add('shin.'+S,G.cyl(.026*s,.026*s,.4*s,6),'gold',g,0,-.2*s,0);
  R.add('shin.'+S,G.sph(.04*s,6,5),'gold',g,0,0,0);R.add('foot.'+S,G.box(.07*s,.04*s,.16*s),'gold',g,0,-.02*s,.04*s);
  R.add('clav.'+S,G.sph(.11*s,10,6,0,Math.PI*2,0,Math.PI/2),'metal','#3a2a4a',.13*sd*s,.02*s,0,0,0,sd*-.3);}
 const hr=.14*s,A=(...a)=>R.add('head',...a);A(G.sph(hr,14,10),'gold',g,0,hr*1.1,0,0,0,0,.95,1,1.05);A(G.box(hr*1.2,hr*.55,hr*1.1),'gold',g,0,hr*.35,hr*.1);
 for(const sd of [1,-1]){A(G.sph(hr*.28,8,6),'eye','#140c08',sd*hr*.38,hr*1.05,hr*.78);A(G.sph(hr*.12,6,4),'glow','#ff3a2a',sd*hr*.38,hr*1.05,hr*.86);}
 A(G.cone(hr*.12,hr*.2,3),'eye','#140c08',0,hr*.75,hr*.95,Math.PI,0,0);for(let i=0;i<6;i++)A(G.box(hr*.12,hr*.14,hr*.06),'eye','#f4ecd8',(i-2.5)*hr*.15,hr*.28,hr*.66);
 const L3=Object.assign({},L2,{hat:'crown'});hat(R,L3,s,hr);
 R.add('head',G.tor(hr*1.55,.018*s,6,24),'gold','#ffdf68',0,hr*1.32,-hr*.12,Math.PI/2,0,0,1,1,1.1);
 R.add('head',G.oct(hr*.28),'glow','#ffb52f',0,hr*1.25,hr*.84,0,0,.1,1.2,1.35,.68);
 for(const sd of [-1,1])R.add('head',G.cone(hr*.16,hr*.78,5),'gold','#f4d16b',sd*hr*.9,hr*1.3,-hr*.05,0,0,sd*-.48,1,1,1.12);
 R.add('chest',G.box(.5*s,.95*s,.025*s),'cloth','#3a1a4a',0,-.2*s,-.18*s,.1,0,0);
 R.add('chest',G.oct(.11*s),'glow','#ff932e',0,.14*s,.16*s,0,0,.18,1,1.15,.65);
 for(let rib=0;rib<4;rib++){const yy=(-.02-rib*.075)*s;R.add('chest',G.tor((.15-rib*.01)*s,.009*s,4,14,Math.PI),'gold','#f2d271',0,yy,.07*s,Math.PI/2,0,0,1,1,.62);}
 const L4=Object.assign({},L2,{wpn:'greatsword'});weapon(R,L4,s,'R');R.add('farm.L',G.cyl(.22*s,.22*s,.04*s,6),'gold',dg,.06*s,-.16*s,0,0,0,Math.PI/2);R.add('farm.L',G.oct(.07*s),'gem','#d0203a',.09*s,-.16*s,0);return R;}
/* ---------------- animações ---------------- */
function clip(name,dur,keys,R,loop=true){const tracks=[];const q=new T.Quaternion(),e=new T.Euler();
 for(const bn in keys){if(bn==='_hipsY'||bn==='_hipsZ'||!R.bones[bn])continue;const fr=keys[bn];const times=[],vals=[];
  for(const [t,x,y,z] of fr){times.push(t*dur);q.setFromEuler(e.set(x||0,y||0,z||0));vals.push(q.x,q.y,q.z,q.w);}
  tracks.push(new T.QuaternionKeyframeTrack(bn+'.quaternion',times,vals));}
 if(keys._hipsY||keys._hipsZ){const b=R.bones.hips;const y0=b.position.y,z0=b.position.z;const fy=keys._hipsY||[[0,0],[1,0]];const times=[],vals=[];
  for(const [t,dy,dz] of fy){times.push(t*dur);vals.push(b.position.x,y0+dy*(R.s||1),z0+(dz||0)*(R.s||1));}tracks.push(new T.VectorKeyframeTrack('hips.position',times,vals));}
 const c=new T.AnimationClip(name,dur,tracks);c.userData={loop};return c;}
function bipedClips(R,L){const g=L.grp||'slash';const ranged=g==='shoot'||g==='cast'||g==='shoulder';const C=[];
 C.push(clip('Parado',2,{chest:[[0,.02],[.5,-.01],[1,.02]],'uarm.L':[[0,.04,0,.21],[.5,.02,0,.25],[1,.04,0,.21]],'uarm.R':[[0,.04,0,-.21],[.5,.02,0,-.25],[1,.04,0,-.21]],'farm.L':[[0,-.22],[1,-.22]],'farm.R':[[0,-.3],[1,-.3]],'thigh.L':[[0,0,0,.055],[1,0,0,.055]],'thigh.R':[[0,0,0,-.055],[1,0,0,-.055]],'shin.L':[[0,0,0,-.04],[1,0,0,-.04]],'shin.R':[[0,0,0,.04],[1,0,0,.04]],head:[[0,0,0],[.5,.03,.08],[1,0,0]],_hipsY:[[0,0],[.5,-.015],[1,0]]},R));/* 11/12/2026: braços abertos ~13° e pés afastados (postura heroica; não atravessa ombreiras) */
 const walk=(name,dur,a,lean,bob)=>clip(name,dur,{'thigh.L':[[0,-a],[.5,a],[1,-a]],'thigh.R':[[0,a],[.5,-a],[1,a]],'shin.L':[[0,.1],[.25,.9*a+.3],[.5,.1],[1,.1]],'shin.R':[[0,.1],[.5,.1],[.75,.9*a+.3],[1,.1]],
  'uarm.L':[[0,a*.9,0,.08],[.5,-a*.9,0,.08],[1,a*.9,0,.08]],'uarm.R':[[0,-a*.9,0,-.08],[.5,a*.9,0,-.08],[1,-a*.9,0,-.08]],'farm.L':[[0,-.4],[1,-.4]],'farm.R':[[0,-.4],[1,-.4]],spine:[[0,lean,.05],[.5,lean,-.05],[1,lean,.05]],
  _hipsY:[[0,0],[.25,bob],[.5,0],[.75,bob],[1,0]]},R);
 C.push(walk('Andar',1.0,.45,.04,.03));C.push(walk('Correr',.6,.85,.2,.07));
 let atk;
 if(g==='stab')atk={'uarm.R':[[0,-.3],[.35,-.9],[.55,-1.6],[1,-.3]],'farm.R':[[0,-.9],[.35,-1.4],[.55,-.1],[1,-.9]],'uarm.L':[[0,-.5],[.55,-1.2],[1,-.5]],'farm.L':[[0,-1],[.55,-.4],[1,-1]],spine:[[0,0],[.55,.25,-.3],[1,0]],'thigh.L':[[0,0],[.55,-.5],[1,0]],'shin.L':[[0,0],[.55,.4],[1,0]],_hipsY:[[0,0],[.55,-.05,.1],[1,0]]};
 else if(g==='slam')atk={'uarm.R':[[0,0],[.4,-2.8,0,-.2],[.6,-.6,0,-.2],[1,0]],'uarm.L':[[0,0],[.4,-2.8,0,.2],[.6,-.6,0,.2],[1,0]],'farm.R':[[0,0],[.4,-.3],[1,0]],'farm.L':[[0,0],[.4,-.3],[1,0]],spine:[[0,0],[.4,-.3],[.6,.45],[1,0]],_hipsY:[[0,0],[.4,.05],[.6,-.1],[1,0]]};
 else if(g==='shoot')atk={'uarm.L':[[0,-1.5,0,.1],[1,-1.5,0,.1]],'farm.L':[[0,0],[1,0]],'uarm.R':[[0,-1.5,0,-.3],[.5,-1.5,0,-.5],[.6,-1.2,0,.2],[1,-1.5,0,-.3]],'farm.R':[[0,-1.6],[.5,-2.2],[.6,-.5],[1,-1.6]],spine:[[0,0,.6],[1,0,.6]],head:[[0,0,-.5],[1,0,-.5]]};
 else if(ranged)atk={'uarm.R':[[0,-.2],[.4,-2.2],[.6,-1.4],[1,-.2]],'uarm.L':[[0,-.2],[.4,-2.2],[.6,-1.4],[1,-.2]],'farm.R':[[0,-.3],[.6,0],[1,-.3]],'farm.L':[[0,-.3],[.6,0],[1,-.3]],spine:[[0,0],[.4,-.15],[.6,.15],[1,0]]};
 else atk={'uarm.R':[[0,-.2],[.18,-1.9,0,-.5],[.32,-3.0,0,-.62],[.42,-3.05,0,-.6],[.56,-.2,0,.5],[.7,.15,0,.42],[.85,-.05,0,.1],[1,-.2]],'farm.R':[[0,-.5],[.32,-1.1],[.56,-.1],[.75,-.3],[1,-.5]],'spine':[[0,0],[.18,-.08,.4],[.32,-.16,.66],[.56,.28,-.8],[.72,.18,-.55],[1,0]],'head':[[0,0],[.32,.1,-.25],[.56,-.18,.32],[1,0]],'uarm.L':[[0,0,0,.1],[.32,-.9,0,.55],[.56,.45,0,.25],[1,0,0,.1]],'thigh.L':[[0,0],[.32,.2],[.56,-.7],[.8,-.4],[1,0]],'shin.L':[[0,0],[.56,.6],[1,0]],'thigh.R':[[0,0],[.56,.38],[1,0]],_hipsY:[[0,0],[.32,.03,-.06],[.56,-.09,.2],[.8,-.05,.1],[1,0]]};if(false)atk={'uarm.R':[[0,-.2],[.35,-2.6,0,-.4],[.55,-.4,0,.3],[1,-.2]],'farm.R':[[0,-.5],[.35,-.8],[.55,-.2],[1,-.5]],'uarm.L':[[0,0,0,.1],[.35,-.6,0,.3],[.55,.3,0,.1],[1,0,0,.1]],spine:[[0,0],[.35,-.1,.5],[.55,.2,-.6],[1,0]],
  'thigh.L':[[0,0],[.55,-.4],[1,0]],'shin.L':[[0,0],[.55,.3],[1,0]],_hipsY:[[0,0],[.55,-.04],[1,0]]};
 if(L.dual&&!ranged){atk['uarm.L']=[[0,-.2],[.45,-2.4,0,.4],[.65,-.4,0,-.3],[1,-.2]];atk['farm.L']=[[0,-.5],[.45,-.8],[.65,-.2],[1,-.5]];}
 C.push(clip('Atacar',.8,atk,R,false));
 C.push(clip('Defender',1.0,{'uarm.L':[[0,-1.2,0,.4],[.5,-1.3,0,.45],[1,-1.2,0,.4]],'farm.L':[[0,-1.3],[1,-1.3]],'uarm.R':[[0,-1.0,0,-.3],[1,-1.0,0,-.3]],'farm.R':[[0,-1.2],[1,-1.2]],spine:[[0,.2],[1,.2]],'thigh.L':[[0,-.35],[1,-.35]],'thigh.R':[[0,.2],[1,.2]],'shin.L':[[0,.45],[1,.45]],'shin.R':[[0,.3],[1,.3]],_hipsY:[[0,-.07],[.5,-.08],[1,-.07]]},R));
 C.push(clip('Vitória',2,{'uarm.R':[[0,0],[.25,-2.9,0,-.2],[.5,-2.7,0,-.2],[.75,-2.9,0,-.2],[1,0]],'uarm.L':[[0,0,0,.1],[.25,-.2,0,1.0],[.75,-.2,0,1.0],[1,0,0,.1]],'farm.R':[[0,0],[.25,-.2],[1,0]],head:[[0,0],[.25,-.25],[.75,-.25],[1,0]],
  _hipsY:[[0,0],[.2,.15],[.3,0],[.45,.15],[.55,0],[1,0]]},R));
 C.push(clip('Dano',.45,{spine:[[0,0],[.3,-.35,.2],[1,0]],head:[[0,0],[.3,-.4],[1,0]],'uarm.L':[[0,0],[.3,-.5,0,.6],[1,0]],'uarm.R':[[0,0],[.3,-.5,0,-.6],[1,0]],_hipsY:[[0,0],[.3,-.03,-.08],[1,0]]},R,false));
 C.push(clip('Morrer',1.2,{spine:[[0,0],[.4,-.4],[1,-.2]],'thigh.L':[[0,0],[.4,-.6],[1,-.2]],'thigh.R':[[0,0],[.4,-.3],[1,-.1]],'shin.L':[[0,0],[.4,1.2],[1,.2]],'shin.R':[[0,0],[.4,.8],[1,.1]],'uarm.L':[[0,0],[1,-.3,0,1.3]],'uarm.R':[[0,0],[1,-.3,0,-1.3]],head:[[0,0],[1,-.3,.4]],
  hips:[[0,0],[.4,0],[1,-1.5]],_hipsY:[[0,0],[.4,-.35],[1,-.78*(L.smoke?.5:1),-.2]]},R,false));
 return C;}
function quadClips(R,L){const C=[];const leg=(a)=>({'uarm.L':[[0,a],[.5,-a],[1,a]],'uarm.R':[[0,-a],[.5,a],[1,-a]],'thigh.L':[[0,-a],[.5,a],[1,-a]],'thigh.R':[[0,a],[.5,-a],[1,a]],'farm.L':[[0,0],[.25,.6*a+.2],[.5,0],[1,0]],'farm.R':[[0,0],[.5,0],[.75,.6*a+.2],[1,0]]});
 const rid={'r_uarm.L':[[0,-.6,0,.2],[1,-.6,0,.2]],'r_uarm.R':[[0,-.9,0,-.2],[1,-.9,0,-.2]],'r_farm.R':[[0,-.6],[1,-.6]]};
 C.push(clip('Parado',2,Object.assign({tail:[[0,0,.3],[.5,0,-.3],[1,0,.3]],head:[[0,0],[.5,.08,.1],[1,0]],spine:[[0,.02],[.5,-.02],[1,.02]]},rid),R));
 C.push(clip('Andar',1,Object.assign(leg(.45),{tail:[[0,0,.2],[.5,0,-.2],[1,0,.2]],_hipsY:[[0,0],[.25,.03],[.5,0],[.75,.03],[1,0]]},rid),R));
 C.push(clip('Correr',.55,Object.assign(leg(.85),{spine:[[0,.15],[.5,-.15],[1,.15]],_hipsY:[[0,0],[.5,.1],[1,0]]},rid),R));
 C.push(clip('Atacar',.9,Object.assign({spine:[[0,0],[.4,-.5],[.7,.2],[1,0]],'uarm.L':[[0,0],[.4,-1.2],[.7,.3],[1,0]],'uarm.R':[[0,0],[.4,-1.2],[.7,.3],[1,0]],head:[[0,0],[.4,-.3],[.7,.4],[1,0]],_hipsY:[[0,0],[.4,.25],[.7,-.05],[1,0]],
  'r_uarm.R':[[0,-.9],[.4,-2.6],[.7,-.2],[1,-.9]]},{}),R,false));
 C.push(clip('Defender',1,{spine:[[0,.15],[1,.15]],head:[[0,.3],[1,.3]],'thigh.L':[[0,.3],[1,.3]],'thigh.R':[[0,.3],[1,.3]],_hipsY:[[0,-.08],[1,-.08]]},R));
 C.push(clip('Vitória',1.6,{spine:[[0,0],[.3,-.6],[.6,-.6],[1,0]],'uarm.L':[[0,0],[.3,-1.4],[.6,-1.0],[1,0]],'uarm.R':[[0,0],[.3,-1.0],[.6,-1.4],[1,0]],head:[[0,0],[.3,-.5],[1,0]],'r_uarm.R':[[0,-.9],[.3,-2.9],[.7,-2.9],[1,-.9]]},R));
 C.push(clip('Dano',.45,{spine:[[0,0],[.3,.2,.2],[1,0]],head:[[0,0],[.3,.4,.3],[1,0]]},R,false));
 C.push(clip('Morrer',1.2,{spine:[[0,0],[1,0,0,1.4]],'uarm.L':[[0,0],[1,.6]],'uarm.R':[[0,0],[1,.6]],head:[[0,0],[1,.4]],_hipsY:[[0,0],[1,-.45]]},R,false));return C;}
function flyClips(R,L,kind){const C=[];
 if(kind==='bat'){const flap=(sp)=>({'uarm.L':[[0,0,0,.5],[.5,0,0,-.5],[1,0,0,.5]],'uarm.R':[[0,0,0,-.5],[.5,0,0,.5],[1,0,0,-.5]],'farm.L':[[0,0,0,.4],[.5,0,0,-.3],[1,0,0,.4]],'farm.R':[[0,0,0,-.4],[.5,0,0,.3],[1,0,0,-.4]],_hipsY:[[0,0],[.5,.08],[1,0]]});
  C.push(clip('Parado',.6,flap(),R));C.push(clip('Andar',.45,Object.assign(flap(),{hips:[[0,.3],[1,.3]]}),R));C.push(clip('Correr',.3,Object.assign(flap(),{hips:[[0,.5],[1,.5]]}),R));
  C.push(clip('Atacar',.7,Object.assign(flap(),{hips:[[0,0],[.4,-.4],[.6,.6],[1,0]],head:[[0,0],[.5,.5],[1,0]],_hipsY:[[0,0],[.4,.2,-.2],[.6,-.15,.3],[1,0]]}),R,false));
  C.push(clip('Defender',.6,Object.assign(flap(),{hips:[[0,-.4],[1,-.4]]}),R));C.push(clip('Vitória',1,Object.assign(flap(),{hips:[[0,0],[.5,0,3.14],[1,0,6.28]]}),R));
  C.push(clip('Dano',.4,{hips:[[0,0],[.3,-.5,0,.4],[1,0]]},R,false));C.push(clip('Morrer',1,{hips:[[0,0],[1,1.4,0,1]],'uarm.L':[[0,0],[1,0,0,1]],'uarm.R':[[0,0],[1,0,0,-1]],_hipsY:[[0,0],[1,-.9]]},R,false));}
 else if(kind==='firefly'){const orb=(sp)=>({hips:[[0,0,0],[.5,0,3.14],[1,0,6.28]],b0:[[0,0,0,0],[.5,.3,0,.3],[1,0,0,0]],b1:[[0,.2],[.5,-.2,0,.3],[1,.2]],b2:[[0,0,0,.2],[.5,.2],[1,0,0,.2]],_hipsY:[[0,0],[.5,.12],[1,0]]});
  for(const [n,d] of [['Parado',3],['Andar',2],['Correr',1.2],['Defender',3],['Vitória',1]])C.push(clip(n,d,orb(),R));C.push(clip('Atacar',.6,Object.assign(orb(),{_hipsY:[[0,0],[.5,-.3,.3],[1,0]]}),R,false));
  C.push(clip('Dano',.4,{_hipsY:[[0,0],[.3,.1,-.2],[1,0]]},R,false));C.push(clip('Morrer',1,{_hipsY:[[0,0],[1,-1.0]]},R,false));}
 else if(kind==='dragon'){const wave=(amp,ph)=>{const k={};for(let i=0;i<10;i++){const fr=[];for(let j=0;j<=8;j++){const t=j/8;fr.push([t,Math.sin((t+i*.1)*Math.PI*2)*amp*.5,Math.sin((t+i*.1+ph)*Math.PI*2)*amp,0]);}k['seg'+i]=fr;}return k;};
  C.push(clip('Parado',3,Object.assign(wave(.12,.25),{_hipsY:[[0,0],[.5,.15],[1,0]]}),R));C.push(clip('Andar',1.6,wave(.2,.25),R));C.push(clip('Correr',1,wave(.3,.25),R));
  C.push(clip('Atacar',1,Object.assign(wave(.15,.25),{neck:[[0,0],[.4,-.6],[.6,.5],[1,0]],head:[[0,0],[.4,-.3],[.6,.4],[1,0]],_hipsY:[[0,0],[.4,.4],[.7,-.1],[1,0]]}),R,false));
  C.push(clip('Defender',2,Object.assign(wave(.08,.5),{neck:[[0,.3],[1,.3]]}),R));C.push(clip('Vitória',2,Object.assign(wave(.3,.25),{neck:[[0,0],[.5,-.8],[1,0]],_hipsY:[[0,0],[.5,.6],[1,0]]}),R));
  C.push(clip('Dano',.5,{neck:[[0,0],[.3,.5],[1,0]]},R,false));C.push(clip('Morrer',1.5,Object.assign(wave(.05,0),{hips:[[0,0],[1,0,0,1.3]],_hipsY:[[0,0],[1,-1.3]]}),R,false));}
 return C;}
/* ---------------- looks extras (fora do Castelos) ---------------- */
const EXTRA={caveira:{id:'caveira',nome:'Caveira Dourada',fac:'extra',team:'vermelho',kind:'skull',h:2.3,grp:'slash',note:'Criatura original inspirada no papel de chefe de missão (pedido do dono: "caveira dourada da quest do WYD"). Não copia nenhum desenho.'}};
const MOUNT={leopardo_mobile:{fur:'#d9a441',spots:'#2a1e14',rider:'leopard',h:2.3},ryu_mobile:{fur:'#f4f1ea',stripes:'#2a2a3a',rider:'samurai',h:2.4,eye:'#4a8aff'},
 camelo_mobile:{fur:'#c9a46a',hump:1,rider:'beduino',h:2.7},pantera_mobile:{fur:'#3a3440',mane:'#c9933f',horns:1,wings2:'#5a3a5a',tailSnake:1,h:2.6,eye:'#ff4a2a'}};
function lookFor(id,team){if(EXTRA[id])return Object.assign({},EXTRA[id],team?{team}:{});const r=D.o[id];if(!r)return null;const tm=team||(NPC_IDS.includes(id)?'azul':'vermelho');
 if(MOUNT[id]){const m=MOUNT[id];const rider=lookFromCastelos(m.rider,tm);return Object.assign({},m,{id,nome:r.nome,fac:r.fac,team:tm,kind:'quad',teamC:TEAMS[tm][0],rider,grp:'slam'});}
 if(id==='morcego')return{id,nome:r.nome,fac:r.fac,team:tm,kind:'bat',h:1.7};if(id==='vagalume')return{id,nome:r.nome,fac:r.fac,team:tm,kind:'firefly',h:1};
 if(id==='dragao')return{id,nome:r.nome,fac:r.fac,team:tm,kind:'dragon',h:3.6};return lookFromCastelos(id,tm);}
/* ---------------- construir ---------------- */
function build(L){let R,clips;
 if(L.kind==='quad'){R=quad(L);R.s=L.h/2;}else if(L.kind==='bat'){R=bat(L);R.s=L.h/1.6;}else if(L.kind==='firefly'){R=fireflies(L);R.s=1;}else if(L.kind==='dragon'){R=dragon(L);R.s=L.h/3.4;}
 else if(L.kind==='skull'){R=goldSkull(L);R.s=L.h/2.05;}else{R=biped(L);R.s=L.h/2.05;}
 const out=R.finish(L.id);
 clips=L.kind==='quad'?quadClips(R,L):L.kind==='bat'?flyClips(R,L,'bat'):L.kind==='firefly'?flyClips(R,L,'firefly'):L.kind==='dragon'?flyClips(R,L,'dragon'):bipedClips(R,Object.assign({},L,L.kind==='skull'?{grp:'slash'}:{}));
 out.root.animations=clips;out.clips=clips;out.bones=R.list.length;out.root.userData={id:L.id,nome:L.nome,fac:L.fac,team:L.team,altura:L.h};return out;}
function exportGLB(L){return new Promise((res,rej)=>{const o=build(L);const ex=new T.GLTFExporter();ex.parse(o.root,r=>res({buf:r,info:{verts:o.verts,tris:o.tris,bones:o.bones,mats:o.mats,clips:o.clips.map(c=>c.name)}}),{binary:true,animations:o.clips,onlyVisible:true});});}
const ALL_IDS=()=>Object.keys(D.o).concat(Object.keys(EXTRA));
window.LB={_clip:clip,_bipedClips:bipedClips,_quadClips:quadClips,_flyClips:flyClips,linear:true,heroDefaults:null,CAT,TEAMS,NPC_IDS,FAC_N,EXTRA,lookFor,build,exportGLB,ALL_IDS,clipsNames:['Parado','Andar','Correr','Atacar','Defender','Vitória','Dano','Morrer']};
})();
