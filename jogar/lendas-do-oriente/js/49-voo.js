/* 20/12/2026 · VOO (pedidos do Thales: "pouso fácil já dando hit nos inimigos"; "pousar de uma vez batendo quando for apertado botão da skill.. castar skill voando").
   · Clique num inimigo, ou até 2,5 m dele, enquanto voa: pousa ao lado dele, sem golpe. O chão mostra onde vai cair e enche até o toque.
   · Habilidade apertada voando: UMA regra escolhe pelo alvo (V.decide). Alvo no chão e habilidade de corpo a corpo ou de área: mergulho de 0,3 a 0,5 s
     até a mira e a habilidade sai no impacto, com mana e recarga normais e bônus de dano e área pela altura, por 1,2 s, dentro do teto de poder.
     Alvo voando (combate aéreo, ainda sem criaturas), habilidade de longe (projétil, raio, chuva, meteoro, armadilha) ou de apoio: sai do ar, sem pousar.
   · Ataque comum voando: mergulha no alvo e pousa com um golpe pequeno, com recarga.
   · Altura: V.y e V.dist3 são o lugar único para alcance e acerto com altura (o ar x ar vai usar os dois).
   · V.combate = true mantém o herói no ar ao soltar o mouse (modo de combate aéreo futuro). */
(function(){
const E=window.E=window.E||{},V=E.VOO={MIRA:2.5,RECARGA:5,ALT_MIN:1.2};
// destino do clique: inimigo sob o mouse ou o mais perto do ponto clicado, dentro da mira
V.mira=(ponto,sob,mons,de)=>{let m=sob&&!sob.dead?sob:null;if(!m){let d0=V.MIRA;for(const q of mons||[]){if(q.dead||!q.pos)continue;const d=Math.hypot(q.pos.x-ponto.x,q.pos.z-ponto.z)-(q.d&&q.d.r||0)*.6;if(d<d0){d0=d;m=q;}}}
 if(!m)return{x:ponto.x,z:ponto.z,m:null};let dx=de.x-m.pos.x,dz=de.z-m.pos.z;const L=Math.hypot(dx,dz)||1,r=(m.d&&m.d.r||.6)*.6+.9;return{x:m.pos.x+dx/L*r,z:m.pos.z+dz/L*r,m};};
// grupo em volta do monstro mirado (até 3,5 m): o mergulho de habilidade pousa no CENTRO dele, para o golpe pegar a maioria
V.grupo=(m,mons)=>{if(!m||m.dead)return null;let x=0,z=0,n=0;const L=[];for(const q of mons||[]){if(q.dead||!q.pos)continue;if(Math.hypot(q.pos.x-m.pos.x,q.pos.z-m.pos.z)<=3.5){x+=q.pos.x;z+=q.pos.z;n++;L.push(q);}}if(n<2)return null;x/=n;z/=n;let r=0;for(const q of L)r=Math.max(r,Math.hypot(q.pos.x-x,q.pos.z-z)+(q.d&&q.d.r||0)*.6);return{x,z,n,raio:r};};
// força do pouso pela maior altura do voo: 0 abaixo de 1,2 m, 1 a partir de 8 m
V.forca=alt=>Math.max(0,Math.min(1,(alt-V.ALT_MIN)/6.8));
V.golpe=k=>({raio:2.2+.8*k,mult:.7+1.1*k,stun:.3+.35*k,empurra:.8+.7*k});
// golpe pequeno do ataque comum que mergulha
V.comum=k=>({raio:2+.4*k,mult:.45+.35*k,stun:.2,empurra:.6+.4*k});
// ---- altura: um lugar só para o ar x ar
V.y=(o,Hw)=>o&&o.flight&&o.flight.active?o.flight.y:o&&Number.isFinite(o.vooY)?o.vooY:(Hw&&o&&o.pos?Hw(o.pos.x,o.pos.z):0);
V.voa=m=>!!(m&&(m.voando||Number.isFinite(m.vooY)));
V.dist3=(a,b,Hw)=>{const A=a.pos||a,B=b.pos||b;return Math.hypot(A.x-B.x,A.z-B.z,V.y(a,Hw)-V.y(b,Hw));};
V.combate=false;
// ---- habilidade voando: 'mergulha' (pousa e solta no impacto) ou 'ar' (sai do ar, sem pousar)
const AR={buff:1,heal:1,hp:1,mp:1,summon:1,lobo:1,raposa:1,pantera:1,panda:1,dragao:1,blink:1},LONGE={proj:1,chain:1,laser:1,rain:1,meteor:1,multimeteor:1,leaparrow:1,trap:1,cone:1};
/* salto para trás (evasão) não mergulha: sai do ar */
V.decide=(s,alvo)=>!s||AR[s.k]||LONGE[s.k]||(s.k==='dash'&&s.back)||V.voa(alvo)?'ar':'mergulha';
// bônus do mergulho: só nos golpes do herói, até 1,2 s depois do toque
let bon=0,ate=0,cobre=0;V.arma=(k,agora,raio)=>{bon=k;ate=agora+1.2;cobre=raio||0;};V.ativo=agora=>bon>0&&agora<ate;
V.bonus=(o,agora)=>o&&(!o.by||o.by==='p')&&V.ativo(agora)?1+.25*bon:1;
/* área: +18% pela altura; se o pouso foi no centro de um grupo, cresce até cobrir o grupo (no máximo +45%) */
V.area=(o,agora,r)=>{if(!(o&&(!o.by||o.by==='p')&&V.ativo(agora)))return 1;const a=1+.18*bon;return cobre&&r>0?Math.max(a,Math.min(1.45,(cobre+.5)/r)):a;};
let liga=0;V.prepara=()=>{if(liga||!window.RPG||!RPG.on)return;liga=1;RPG.on('dano',(m,o)=>V.bonus(o,performance.now()/1000));};
V.pronto=(S,agora)=>!(S.vooCd>agora);
// marcador no chão: o miolo enche conforme o voo chega ao destino
let mk=null;V.marca=(scene,x,y,z,k,r)=>{if(!mk){if(!E.AVISO)return;mk=new THREE.Mesh(new THREE.CircleGeometry(1,40),E.AVISO(0xffd27a));mk.rotation.x=-Math.PI/2;mk.renderOrder=4;mk.material.uniforms.k.value=0;}if(k==null){mk.visible=false;return;}if(mk.parent!==scene)scene.add(mk);mk.visible=true;mk.position.set(x,y+.12,z);mk.scale.setScalar(r);mk.material.uniforms.k.value=Math.min(1,k);};
// toque no chão. j = {S,hero,hitArea,mons,yM,ftext,dustTrail,burst} · modo: 'comum' (golpe pequeno), 'habilidade' (só o impacto; a habilidade vem logo depois) ou nada
V.pousa=(j,altMax,modo)=>{const S=j.S,agora=performance.now()/1000,k=V.forca(altMax),P=j.hero;if(P&&E.ACRO)P.acro={tipo:'pouso',n:1,dur:420+260*k,t0:performance.now()};
 j.dustTrail(S.pos,14+Math.round(18*k));/* anel de poeira em todo pouso que vem do alto */if(altMax>=V.ALT_MIN&&E.magia&&j.yM)E.magia.toca('onda_choque',{x:S.pos.x,y:j.yM(S.pos),z:S.pos.z,tam:1.8+1.8*k,chao:1,a:.55,cor:0xd8c8a8,dur:.45});if(modo==='habilidade'){V.arma(k,agora,j.cobre);E.camShake=Math.max(E.camShake||0,.14+.2*k);E.hitStop=Math.max(E.hitStop||0,.04+.03*k);j.burst(S.pos,0x9b8b73,12+Math.round(10*k),.22);return{bateu:0,k};}if(modo!=='comum'||altMax<V.ALT_MIN)return{bateu:0};
 if(!V.pronto(S,agora)){j.burst(S.pos,0x9b8b73,10,.16);return{bateu:0,espera:S.vooCd-agora};}
 const g=V.comum(k),c=S.pos;let n=0;for(const m of j.mons){if(m.dead||!m.pos)continue;const dx=m.pos.x-c.x,dz=m.pos.z-c.z,L=Math.hypot(dx,dz);if(L<g.raio+(m.d.r||0)*.6){n++;if(!m.d.chefe){m.pos.x+=dx/(L||1)*g.empurra;m.pos.z+=dz/(L||1)*g.empurra;}}}
 if(!n){j.burst(S.pos,0x9b8b73,14,.2);return{bateu:0};}
 S.vooCd=agora+V.RECARGA;j.hitArea(c,g.raio,g.mult,{by:'p',stun:g.stun,pesado:1,mature:false,pouso:1});
 const MG=E.magia,y=j.yM(c);if(MG){MG.toca('onda_choque',{x:c.x,y,z:c.z,tam:4.4+2.2*k,chao:1,cor:0xffe2a0});MG.toca('terra_presas',{x:c.x,y,z:c.z,tam:2.6+1.6*k,dur:.5});}
 E.camShake=Math.max(E.camShake||0,.16+.22*k);E.hitStop=Math.max(E.hitStop||0,.045+.03*k);if(E.sfx)E.sfx('critico');j.ftext(S.pos,k>.6?'POUSO ESMAGADOR!':'POUSO!','#ffd84a',true);if(E.COMBO)E.COMBO.soma();return{bateu:n,k};};
// pré-aquecimento: o desenho do marcador (o mesmo dos avisos de golpe no chão) é desenhado escondido sob o chão logo que cada jogo começa.
// Sem isto, o 1º voo (e o 1º golpe marcado) gastava ~1,9 s compilando na placa
let pqG=null,pqM=null;V.preaquece=()=>{const G=E.ONLINE_GAME;if(!E.r||!E.r.compile||!G||!G.hero||!G.cam||!E.AVISO)return false;if(pqG===G)return true;pqG=G;V.pqN=(V.pqN||0)+1;if(!pqM)pqM=E.AVISO(0xffd27a);/* material guardado fora de qualquer cena: a troca do menu para o jogo não o descarta *//* entra na cena de verdade (mesmo alvo de desenho, névoa e luzes), bem abaixo do chão, e sai depois de desenhado 2 vezes */const m2=new THREE.Mesh(new THREE.CircleGeometry(.1,8),pqM);m2.frustumCulled=false;m2.position.set(G.S?G.S.pos.x:0,-500,G.S?G.S.pos.z:0);let n=0;m2.onAfterRender=()=>{if(++n>=2)setTimeout(()=>{if(m2.parent)m2.parent.remove(m2);m2.geometry.dispose();},0);};(G.scene||E.scene).add(m2);return true;};
// pré-montagem geral (só por trás da tela de carregamento): um quadro REAL do jogo com tudo o que está escondido no mapa visível; os desenhos e imagens
// que o voo revelaria (rochas, cristais, casas e árvores distantes) ficam prontos antes de jogar. Cada objeto volta ao que era logo depois do quadro.
const telaCobre=()=>{const l=document.querySelector('#loadScr');if(!l)return false;const c=getComputedStyle(l);return c.display!=='none'&&c.visibility!=='hidden'&&+c.opacity>.95;};
let agG=null,agEtapa=0;V.aqueceTudo=()=>{const G=E.ONLINE_GAME;if(!G||!G.scene||!G.hero)return;if(agG!==G){agG=G;agEtapa=0;}if(agEtapa>=2||!telaCobre())return;
 const sc=G.scene,sonda=new THREE.Mesh(new THREE.CircleGeometry(.05,3),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));sonda.frustumCulled=false;sonda.position.set(G.S.pos.x,-500,G.S.pos.z);
 if(agEtapa===0){agEtapa=.5;sonda.onAfterRender=()=>{setTimeout(()=>{sc.remove(sonda);sonda.geometry.dispose();sonda.material.dispose();if(telaCobre())agEtapa=1;else agEtapa=2;},0);};sc.add(sonda);return;}
 if(agEtapa!==1)return;agEtapa=1.5;const L=[],vistos=new Set(),assina=m=>[m.type,!!m.map,!!m.transparent,!!m.vertexColors,m.fog!==false,!!m.alphaTest,m.side,!!m.emissiveMap,!!m.normalMap,m.customProgramCacheKey?m.customProgramCacheKey():''].join('|');
 /* só UM objeto escondido de cada tipo de desenho: compila os programas sem mandar o mapa inteiro para a placa (isso lotava a memória) */
 sc.traverse(o=>{if(o===sonda||!(o.isMesh||o.isPoints||o.isSprite)||!o.material||Array.isArray(o.material))return;let p=o,oculto=false;while(p){if(!p.visible){oculto=true;break;}p=p.parent;}if(!oculto&&!o.frustumCulled)return;const k=assina(o.material);if(vistos.has(k))return;vistos.add(k);p=o;while(p){if(!p.visible){L.push([p,0]);p.visible=true;}p=p.parent;}if(o.frustumCulled){L.push([o,1]);o.frustumCulled=false;}});
 sonda.onAfterRender=()=>{for(const [o,so] of L){if(so===0)o.visible=false;else o.frustumCulled=true;}setTimeout(()=>{sc.remove(sonda);sonda.geometry.dispose();sonda.material.dispose();},0);agEtapa=2;V.aqueceuN=L.length;setTimeout(()=>V.subirPerto(G),300);};sc.add(sonda);};
// imagens do cenário a até 140 m do herói vão para a placa aos poucos (uma a cada 60 ms) logo depois da entrada: o voo deixa de enviá-las todas no mesmo quadro
V.subirPerto=G=>{if(!E.r||!E.r.initTexture||!E.r.properties)return;V.spG=G;V.spX=G.S.pos.x;V.spZ=G.S.pos.z;const c=G.S.pos,w=new THREE.Vector3(),fila=[],ja=new Set();G.scene.traverse(o=>{if(!(o.isMesh||o.isSprite)||!o.material)return;/* peças grandes (chão, estradas, muros juntados) têm a origem longe do desenho: mede pelo centro e raio da forma */const gb=o.geometry;let rr=0;if(gb&&gb.attributes&&gb.attributes.position){if(!gb.boundingSphere)gb.computeBoundingSphere();w.copy(gb.boundingSphere.center).applyMatrix4(o.matrixWorld);rr=gb.boundingSphere.radius*Math.max(o.scale.x,o.scale.z);}else o.getWorldPosition(w);const dd=Math.hypot(w.x-c.x,w.z-c.z)-rr;/* longe também entra (são ~70 imagens, ~110 MB): vistas do alto, subiam na hora do golpe */for(const m of Array.isArray(o.material)?o.material:[o.material])for(const k of ['map','normalMap','emissiveMap','alphaMap','roughnessMap']){const t=m[k];if(t&&t.isTexture&&!ja.has(t)){ja.add(t);const pr=E.r.properties.get(t);if(!pr||!pr.__webglTexture)fila.push([t,dd]);}}});/* as mais perto primeiro; uma rodada nova substitui a anterior */fila.sort((a,b)=>a[1]-b[1]);V.subiuN=(V.subiuN||0)+fila.length;const id=V.spId=(V.spId||0)+1;const passo=()=>{if(E.ONLINE_GAME!==G||V.spId!==id)return;const q=fila.shift();if(!q)return;const pr=E.r.properties.get(q[0]);if(!pr||!pr.__webglTexture){try{E.r.initTexture(q[0]);}catch(e){}}setTimeout(passo,q[1]>140?120:45);};setTimeout(passo,45);};
if(typeof window!=='undefined'&&window.requestAnimationFrame)setInterval(()=>{try{V.aqueceTudo();}catch(e){V.agErro=String(e&&e.message||e);}},150);
if(typeof window!=='undefined'&&window.requestAnimationFrame)setInterval(()=>{try{V.preaquece();}catch(e){V.pqErro=String(e&&e.message||e);}},700);
// rastro de vento no mergulho de habilidade (20/12, 2ª versão): duas fitas finas com borda que some, na direção média do mergulho, fracas (somadas à cena)
{const N=12,TR=window.THREE;let fit=null,pts=[],vivo=0,ultimo=0;
 const cria=cena=>{const g=new TR.BufferGeometry(),pos=new Float32Array(N*2*3*3),col=new Float32Array(N*2*3*3),idx=[];for(let r=0;r<2;r++)for(let i=0;i<N-1;i++){const a=(r*N+i)*3,b=a+3;for(let q=0;q<2;q++)idx.push(a+q,a+q+1,b+q,a+q+1,b+q+1,b+q);}g.setIndex(idx);g.setAttribute('position',new TR.BufferAttribute(pos,3));g.setAttribute('color',new TR.BufferAttribute(col,3));
  const m=new TR.Mesh(g,new TR.MeshBasicMaterial({vertexColors:true,transparent:true,blending:TR.AdditiveBlending,depthWrite:false,side:TR.DoubleSide,fog:false}));/* depois do pouso ninguém chama: a própria fita se apaga */let tq=performance.now();m.onBeforeRender=()=>{const n=performance.now(),d=(n-tq)/1000;tq=n;if(n-ultimo>60)V.rastro(cena,0,0,0,false,Math.min(.05,d));};m.frustumCulled=false;m.renderOrder=7;m.userData.dyn=1;cena.add(m);return m;};
 V.rastro=(cena,x,y,z,ligado,dt)=>{if(!cena||!window.THREE)return;if(x||z)ultimo=performance.now();if(ligado){if(!fit||fit.parent!==cena){if(fit&&fit.parent)fit.parent.remove(fit);fit=cria(cena);pts=[];}vivo=.3;const u=pts[0];if(!u||Math.hypot(x-u.x,y-u.y,z-u.z)>.12){pts.unshift({x,y,z});if(pts.length>N)pts.length=N;}}else if(fit){vivo-=dt||.016;if(vivo<=0){fit.visible=false;pts=[];return;}}
  if(!fit||pts.length<3){if(fit)fit.visible=false;return;}fit.visible=true;const P=fit.geometry.attributes.position,C=fit.geometry.attributes.color,k0=Math.min(1,vivo/.3),A=pts[0],Z=pts[pts.length-1];let dx=A.x-Z.x,dz=A.z-Z.z;const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
  for(let r=0;r<2;r++){const lado=r?.38:-.38,alto=r?1.3:1.1;for(let i=0;i<N;i++){const a=pts[Math.min(i,pts.length-1)],u=i/(N-1),w=.07*(1-u*.7),f=.42*(1-u)*(1-u)*k0,v=(r*N+i)*3,px=-dz*lado,pz=dx*lado;
   P.setXYZ(v,a.x+px,a.y+alto+w,a.z+pz);P.setXYZ(v+1,a.x+px,a.y+alto,a.z+pz);P.setXYZ(v+2,a.x+px,a.y+alto-w,a.z+pz);C.setXYZ(v,0,0,0);C.setXYZ(v+1,.78*f,.9*f,f);C.setXYZ(v+2,0,0,0);}}
  P.needsUpdate=true;C.needsUpdate=true;};}
/* andando ou voando para longe (60 m), sobe as imagens da área nova aos poucos */if(typeof window!=='undefined'&&window.requestAnimationFrame)setInterval(()=>{try{const G=E.ONLINE_GAME;if(!G||!G.S||V.spG!==G||telaCobre())return;if(Math.hypot(G.S.pos.x-V.spX,G.S.pos.z-V.spZ)>60)V.subirPerto(G);}catch(e){}},4000);
})();
