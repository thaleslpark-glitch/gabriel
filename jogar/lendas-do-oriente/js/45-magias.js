// 20/12/2026 · SPRITES DE MAGIA: folhas 4x4 (16 quadros) desenhadas, tocadas em placas viradas para a câmera ou deitadas no chão.
// As placas são reaproveitadas e há um teto de quantas aparecem juntas. Se a folha não carregou, o efeito antigo continua valendo.
(function(){
const T=window.THREE,E=window.E;if(!T||!E)return;
const V=E.magia={TETO:46,prontas:{},vivas:[],livres:[]},DADOS=window.MAGIAS2D||{},GEO=new T.PlaneGeometry(1,1);
// cada folha: base = altura do "pé" do desenho (0 = centro, -.5 = borda de baixo)
const INFO={fogo_estouro:{dur:.72,pe:.36},gelo_estouro:{dur:1.0,pe:.20},raio_queda:{dur:.5,pe:.12},arcano_estouro:{dur:.75,pe:.5},corte_lua:{dur:.42,pe:.5},terra_presas:{dur:.95,pe:.14},luz_coluna:{dur:.9,pe:.15},cura_sobe:{dur:1.25,pe:.17},jade_cupula:{dur:1.1,pe:.14},garras:{dur:.38,pe:.5},veneno_nuvem:{dur:1.0,pe:.30},acerto:{dur:.26,pe:.5},sumico:{dur:.7,pe:.25},aura_forca:{dur:1.3,pe:.15},onda_choque:{dur:.7,pe:.5}};
for(const k in DADOS){const im=new Image();im.onload=()=>{const t=new T.Texture(im);t.encoding=T.sRGBEncoding;t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;V.prontas[k]=t;};im.src=DADOS[k];DADOS[k]=1;}
// cada placa tem o próprio quadro (uniform), todas dividem a mesma imagem na placa de vídeo
function material(){return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{f:{value:null},q:{value:0},a:{value:1},cor:{value:new T.Color(1,1,1)},tinge:{value:0},perto:{value:0}},
 vertexShader:/* 'perto' adianta só a profundidade: o pé do desenho não é cortado reto pelo chão */'uniform float perto;varying vec2 u;void main(){u=uv;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;v.z+=perto;vec4 w=projectionMatrix*v;gl_Position.z=w.z/w.w*gl_Position.w;}',
 fragmentShader:'uniform sampler2D f;uniform float q,a,tinge;uniform vec3 cor;varying vec2 u;vec4 le(float n){n=min(n,15.);vec2 c=vec2(mod(n,4.),3.-floor(n/4.));return texture2D(f,(c+clamp(u,.006,.994))/4.);}void main(){float n=floor(q);vec4 p=le(n),s=le(n+1.);float k=smoothstep(.55,1.,q-n);float al=mix(p.a,s.a,k);if(al<.01)discard;vec3 c=mix(p.rgb*p.a,s.rgb*s.a,k)/max(al,.001);float l=dot(c,vec3(.35,.5,.15));vec3 z=l<.6?cor*(.35+l*1.08):mix(cor,vec3(1.),(l-.6)/.4);gl_FragColor=vec4(mix(c,z,tinge),al*a);}'});}
function placa(){const m=V.livres.pop()||new T.Mesh(GEO,material());m.visible=true;m.renderOrder=6;m.frustumCulled=true;m.rotation.set(0,0,0);m.userData.dyn=1;return m;}
const solta=m=>{if(m.parent)m.parent.remove(m);V.livres.push(m);};
// toca uma folha: o={x,y,z,tam,dur,cor,chao,gira,atraso,ate}
V.toca=(k,o)=>{const tx=V.prontas[k];if(!tx||!V.cena)return false;if(V.vivas.length>=V.TETO){const i=V.vivas.findIndex(v=>!v.segura);if(i<0)return false;solta(V.vivas[i].m);V.vivas.splice(i,1);}
 const I=INFO[k]||{dur:.7,pe:.5},m=placa(),u=m.material.uniforms,s=o.tam||3;u.f.value=tx;u.q.value=0;u.a.value=o.a||1;u.cor.value.set(o.cor||0xffffff);u.tinge.value=o.cor?1:0;u.perto.value=o.chao?.25:Math.min(5,s*.75);m.scale.set(o.vira?-s:s,s*(o.alto||1),1);
 m.position.set(o.x,(o.y||0)+(o.chao?.14:(.5-I.pe)*s*(o.alto||1)),o.z);if(o.chao)m.rotation.set(-Math.PI/2,0,o.gira||0);m.visible=!(o.atraso>0);V.cena.add(m);V.vivas.push({m,t:-(o.atraso||0),dur:o.dur||I.dur,chao:!!o.chao,a:o.a||1,segura:o.segura,segue:o.segue,dy:m.position.y-(o.y||0)});return true;};
// projétil: laço de 16 quadros apontado na direção do voo
V.projetil=(k,tam)=>{const tx=V.prontas[k];if(!tx)return null;const g=new T.Group(),m=new T.Mesh(GEO,material());m.material.uniforms.f.value=tx;m.scale.set(tam,tam,1);m.material.uniforms.perto.value=1;m.renderOrder=6;g.add(m);g.userData.magia=m;g.userData.t=Math.random();
 // a ponta do desenho (à direita) segue a direção do voo e a placa encara a câmera
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),M=new T.Matrix4(),Q=new T.Quaternion();m.onBeforeRender=(r,c,cam)=>{g.userData.t+=0;const q=performance.now()/1000*15;m.material.uniforms.q.value=Math.floor((q+g.userData.t*16)%16);};
 g.userData.mira=cam=>{g.getWorldDirection(A);cam.getWorldPosition(B).sub(g.position).normalize();C.crossVectors(B,A);if(C.lengthSq()<1e-4)return;C.normalize();B.crossVectors(A,C).normalize();M.makeBasis(A,C,B);Q.setFromRotationMatrix(M);g.getWorldQuaternion(m.quaternion).invert().multiply(Q);};return g;};
V.passo=(dt,cam)=>{passaFeixe(dt,cam);for(let i=V.vivas.length-1;i>=0;i--){const v=V.vivas[i];v.t+=dt;if(v.t<0)continue;let k=v.t/v.dur;if(v.segura)/* cresce, fica de pé e só então desmancha */k=v.t<.3?v.t/.3*.45:v.t>v.segura-.45?.55+.45*(v.t-v.segura+.45)/.45:.5;if(k>=1){solta(v.m);V.vivas.splice(i,1);continue;}v.m.visible=true;v.m.material.uniforms.q.value=k*15.99;v.m.material.uniforms.a.value=v.a*(k>.85?(1-k)/.15:1);if(v.segue){v.m.position.x=v.segue.x;v.m.position.z=v.segue.z;}if(!v.chao)v.m.quaternion.copy(cam.quaternion);}};
// que folha cada estilo usa no impacto
const IMPACTO={fire:'fogo_estouro',frost:'gelo_estouro',lightning:'raio_queda',arcane:'arcano_estouro',earth:'terra_presas',pillar:'luz_coluna',heal:'cura_sobe',poison:'veneno_nuvem'};
V.impacto=(estilo,c,r,o)=>{const k=IMPACTO[estilo];return k?V.toca(k,Object.assign({x:c.x,y:c.y||0,z:c.z,tam:Math.min(9,Math.max(1.6,r*(k==='raio_queda'?1.9:k==='luz_coluna'?2.6:k==='fogo_estouro'?1.75:2.1)))},o||{})):false;};
// feixe de luz calculado na placa de vídeo: fica nítido em qualquer comprimento. Ponta que avança, borda viva, miolo branco e duas fitas trançadas
const FEIXES=[],FLIVRE=[],fA=new T.Vector3(),fB=new T.Vector3(),fC=new T.Vector3(),fM=new T.Matrix4();
const matFeixe=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{k:{value:0},t:{value:0},L:{value:8}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float k,t,L;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float r(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float s=u.x*L,y=(u.y-.5)*2.,ponta=L*smoothstep(0.,.16,k),sai=smoothstep(.62,1.,k),g=(.62+.10*sin(t*38.))*(1.-sai);
 float n=r(vec2(s*1.5-t*24.,y*2.+3.))*.65+r(vec2(s*3.6-t*38.,y*4.))*.35;
 g*=smoothstep(-.1,.9,s)*(.75+.25*smoothstep(0.,2.5,s));float f=ponta-s;g*=sqrt(clamp(f/1.3,0.,1.));if(g<.01)discard;
 float d=abs(y)/g+(n-.5)*.55;vec4 c=vec4(0.);
 if(d<1.)c=vec4(.80,.25,.03,.92);if(d<.86)c=vec4(1.,.55,.08,1.);if(d<.64)c=vec4(1.,.82,.25,1.);if(d<.42)c=vec4(1.,.96,.68,1.);if(d<.24)c=vec4(1.);
 for(int i=0;i<2;i++){float a=s*1.15-t*17.+float(i)*3.1416,yy=sin(a)*.80*min(1.,g*1.9),fr=cos(a),w=(.035+.045*(fr*.5+.5))*(1.-sai),e=abs(y-yy);if(e<w&&(fr>0.||d>1.)&&f>.3)c=e<w*.5?vec4(1.,.98,.80,1.):vec4(1.,.66,.14,.95);}
 float q=h(floor(vec2(s*5.-t*40.,y*9.)));if(c.a<.01&&q>.975&&abs(y)<.9&&f>0.)c=vec4(1.,.85,.35,.9*(1.-sai));
 if(c.a<.01){float a=.30*exp(-3.*max(0.,abs(y)-g*.8))*(1.-smoothstep(.6,1.,abs(y)))*(1.-sai)*step(0.,f);c=vec4(1.,.62,.15,a);}if(c.a<.01)discard;gl_FragColor=c;}`});
V.feixe=(x,y,z,dx,dz,L,larg,dur)=>{if(!V.cena)return false;const m=FLIVRE.pop()||new T.Mesh(GEO,matFeixe());m.matrixAutoUpdate=false;m.frustumCulled=false;m.renderOrder=7;m.userData.dyn=1;m.material.uniforms.L.value=L;m.material.uniforms.k.value=0;V.cena.add(m);FEIXES.push({m,t:0,dur:dur||.6,x:x+dx*L/2,y,z:z+dz*L/2,dx,dz,L,larg});return true;};
const passaFeixe=(dt,cam)=>{for(let i=FEIXES.length-1;i>=0;i--){const v=FEIXES[i],m=v.m;v.t+=dt;if(v.t>=v.dur){if(m.parent)m.parent.remove(m);FLIVRE.push(m);FEIXES.splice(i,1);continue;}m.material.uniforms.k.value=v.t/v.dur;m.material.uniforms.t.value=v.t;
 // a fita gira em volta do próprio eixo para encarar a câmera
 fA.set(v.dx,0,v.dz);fC.copy(cam.position).sub(fB.set(v.x,v.y,v.z));fB.crossVectors(fC,fA).normalize();fC.crossVectors(fA,fB);fM.makeBasis(fA.multiplyScalar(v.L),fB.multiplyScalar(v.larg),fC);fM.setPosition(v.x,v.y,v.z);m.matrix.copy(fM);m.matrixWorldNeedsUpdate=true;}};
V.limpa=()=>{for(const v of FEIXES.splice(0)){if(v.m.parent)v.m.parent.remove(v.m);FLIVRE.push(v.m);}while(V.vivas.length)solta(V.vivas.pop().m);};
V.tem=estilo=>!!(IMPACTO[estilo]&&V.prontas[IMPACTO[estilo]]);
// pré-aquecimento (o 1º uso de uma magia engasgava até 2,6 s): a placa e o feixe são desenhados 2 vezes escondidos sob o chão quando cada jogo
// começa, e as folhas sobem para a placa de vídeo aos poucos (uma a cada 90 ms), não no golpe
let pqC=null;V.preaquece=()=>{const G=E.ONLINE_GAME,c=V.cena;if(!c||!G||!G.S||pqC===c)return;const ks=Object.keys(V.prontas);if(!ks.length)return;pqC=c;const p=G.S.pos,a=new T.Mesh(GEO,material()),b=new T.Mesh(GEO,matFeixe());a.material.uniforms.f.value=V.prontas[ks[0]];for(const m of [a,b]){m.frustumCulled=false;m.position.set(p.x,-500,p.z);let n=0;m.onAfterRender=()=>{if(++n>=2)setTimeout(()=>{if(m.parent)m.parent.remove(m);m.material.dispose();},0);};c.add(m);}
 const fila=ks.map(k=>V.prontas[k]),passo=()=>{if(V.cena!==c)return;const t=fila.shift();if(!t)return;try{if(E.r&&E.r.initTexture)E.r.initTexture(t);}catch(e){}setTimeout(passo,90);};setTimeout(passo,400);};
setInterval(()=>{try{V.preaquece();}catch(e){}},700);
})();
