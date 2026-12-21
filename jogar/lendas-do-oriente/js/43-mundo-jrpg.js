// 19/12/2026 · MUNDO JRPG: campo verde pintado, cores mais vivas, sombra fria e capim/flores em volta do herói.
// As cores do terreno foram escolhidas como cor de tela, mas o motor lia como luz pura: o verde virava bege. Aqui isso é corrigido.
// Com #mundoantigo no endereço volta como era (serve para comparar).
(function(){
const T=THREE,E=window.E;if(!E||/mundoantigo/.test(location.hash))return;
// ---------- cor do cenário: mais saturação, sombra azulada e luz quente (sem passada extra de vídeo) ----------
const GRADE='\n{vec3 j=gl_FragColor.rgb;float l=dot(j,vec3(.2126,.7152,.0722));j=mix(vec3(l),j,1.18);j=mix(j*vec3(.93,.98,1.12),j*vec3(1.04,1.01,.95),smoothstep(.02,.5,l));j/=1.+max(dot(j,vec3(.2126,.7152,.0722))-.52,0.)*.85;gl_FragColor.rgb=max(j,0.);}\n';
for(const k of ['standard','physical','lambert','phong','toon']){const s=T.ShaderLib[k];if(s&&s.fragmentShader.indexOf('vec3 j=gl_FragColor')<0)s.fragmentShader=s.fragmentShader.replace('#include <encodings_fragment>',GRADE+'#include <encodings_fragment>');}
// ---------- chão ----------
const RUIDO='float jh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float jn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(jh(i),jh(i+vec2(1.,0.)),f.x),mix(jh(i+vec2(0.,1.)),jh(i+vec2(1.,1.)),f.x),f.y);}\n';
// clima de cada região: [neve, pântano, seco, brasa], com a borda desfiada
const CLIMA={picos_gelados:[0,1],pantano_lamentos:[1,1],charco_lanternas:[1,1],fronteira_abismo:[1,.7],irmandade_corvo:[1,.55],bosque_sombrio:[1,.4],horda_ferro:[2,1],ermas_cobre:[2,1],terras_brasas:[3,1],norte_gelado:[0,1],tundra_eterna:[0,1],deserto_ambar:[2,.8]};
function clima(x,z,out){out[0]=out[1]=out[2]=out[3]=0;for(const r of E.REGIONS||[]){const c=CLIMA[r.id];if(!c)continue;const d=Math.hypot(x-r.x,z-r.z)+Math.sin(x*.21+z*.13)*2.6+Math.sin(z*.31-x*.11)*2,k=Math.max(0,Math.min(1,(r.r+4-d)/11));out[c[0]]=Math.max(out[c[0]],k*k*(3-2*k)*c[1]);}
 // a cidade continua verde
 const f=Math.max(0,Math.min(1,(Math.max(Math.abs(x)/47,Math.abs(z)/41)-1.02)*9));for(let i=0;i<4;i++)out[i]*=f;return out;}
E.clima=clima;
function chao(m){const mat=m.material;if(mat.userData.jrpg)return;mat.userData.jrpg=1;{const p=m.geometry.attributes.position,B=new Float32Array(p.count*4),q=[0,0,0,0];for(let i=0;i<p.count;i++){clima(p.getX(i),p.getZ(i),q);B.set(q,i*4);}m.geometry.setAttribute('bio',new T.BufferAttribute(B,4));}mat.onBeforeCompile=sh=>{
 sh.vertexShader='attribute vec4 bio;varying vec4 vB;varying vec2 vJ;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvJ=position.xz;vB=bio;');
 sh.fragmentShader='varying vec4 vB;varying vec2 vJ;float jNeve=0.;\n'+RUIDO+sh.fragmentShader.replace('#include <color_fragment>',`
 {vec3 c=vColor;float gr=smoothstep(-.055,.035,c.g-c.r)*smoothstep(.06,.14,c.g-c.b);
  c=pow(max(c,0.),vec3(2.0))*1.05;
  float a=jn(vJ*.055),b=jn(vJ*.19+7.),d=jn(vJ*1.7);
  // três tons de verde em manchas largas, como pincelada
  vec3 g1=vec3(.040,.118,.046),g2=vec3(.078,.178,.052),g3=vec3(.150,.245,.070);
  g1=mix(g1,vec3(.28,.42,.68),vB.x);g2=mix(g2,vec3(.42,.57,.82),vB.x);g3=mix(g3,vec3(.60,.72,.90),vB.x);
  g1=mix(g1,vec3(.020,.062,.056),vB.y);g2=mix(g2,vec3(.040,.100,.068),vB.y);g3=mix(g3,vec3(.085,.142,.062),vB.y);
  g1=mix(g1,vec3(.165,.095,.040),vB.z);g2=mix(g2,vec3(.265,.170,.066),vB.z);g3=mix(g3,vec3(.370,.270,.105),vB.z);
  g1=mix(g1,vec3(.034,.022,.027),vB.w);g2=mix(g2,vec3(.070,.038,.036),vB.w);g3=mix(g3,vec3(.135,.062,.044),vB.w);
  float e=jn(vJ*.55+3.);float t=a*.46+b*.34+e*.20+(d-.5)*.16;
  vec3 gv=mix(g1,g2,smoothstep(.36,.43,t));gv=mix(gv,g3,smoothstep(.55,.63,t));
  c=mix(c*(.88+.24*b),gv,gr*.86);c=mix(c,mix(vec3(.30,.44,.70),vec3(.50,.64,.86),smoothstep(.35,.62,t)),vB.x*(1.-gr)*.90);jNeve=vB.x;
  // rachaduras de brasa
  {float r=abs(jn(vJ*.42+21.)-.5)+abs(jn(vJ*1.3)-.5)*.10;c+=vec3(1.3,.30,.04)*smoothstep(.045,.0,r)*vB.w*gr;}
  // beira da estrada: terra clara, sem puxar para o laranja
  c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(1.08,1.,.80),(1.-gr)*.45*(1.-vB.x));diffuseColor.rgb*=c*1.12;}`).replace('#include <encodings_fragment>','{float nl=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));gl_FragColor.rgb=mix(gl_FragColor.rgb,nl*vec3(.84,.99,1.28),jNeve*.88);}\n#include <encodings_fragment>');};mat.needsUpdate=true;}
// ---------- capim e flores desenhados: uma única chamada de desenho, só em volta do herói ----------
function folhas(){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');let sem=7;const R=()=>(sem=(sem*16807)%2147483647)/2147483647;
 for(let q=0;q<4;q++){const ox=q*128;for(let i=0;i<(q===3?10:17);i++){const x=ox+24+R()*80,h=46+R()*60,dx=(x-ox-64)*.45+R()*14-7,w=4+R()*4,v=.62+R()*.38;const gd=g.createLinearGradient(0,127,0,127-h);gd.addColorStop(0,q>1?`rgb(${62*v|0},${112*v|0},${52*v|0})`:`rgb(${130*v|0},${150*v|0},${105*v|0})`);gd.addColorStop(1,q>1?`rgb(${128*v|0},${186*v|0},${72*v|0})`:`rgb(${255*v|0},${255*v|0},${190*v|0})`);g.fillStyle=gd;g.beginPath();g.moveTo(x-w,128);g.quadraticCurveTo(x-w*.4+dx*.3,128-h*.6,x+dx,128-h);g.quadraticCurveTo(x+w*.9+dx*.3,128-h*.55,x+w,128);g.fill();}
  // as duas últimas células levam flores
  if(q>1)for(let i=0;i<5;i++){const x=ox+22+i*20+R()*8,y=26+R()*42,r=10+R()*4,co=q===2?['#ffffff','#ffe9a0']:['#ff9fc4','#ffd0e2'];for(let k=0;k<5;k++){const a=k/5*6.283+i;g.fillStyle=co[k%2];g.beginPath();g.ellipse(x+Math.cos(a)*r*.75,y+Math.sin(a)*r*.6,r*.62,r*.46,a,0,7);g.fill();}g.fillStyle='#ffb52e';g.beginPath();g.arc(x,y,r*.36,0,7);g.fill();}}
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t;}
const N=E.LEVE?25:33,PASSO=1.75;
function capim(cena){const g=new T.BufferGeometry(),P=[],U=[],I=[],Nn=[];for(let k=0;k<1;k++){const x=.68,z=0,b=0;P.push(-x,0,-z,x,0,z,-x,.78,-z,x,.78,z);U.push(0,0,1,0,0,1,1,1);I.push(b,b+1,b+2,b+2,b+1,b+3);for(let i=0;i<4;i++)Nn.push(0,1,0);}
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));g.setIndex(I);const tipo=new T.InstancedBufferAttribute(new Float32Array(N*N),1);g.setAttribute('tipo',tipo);
 const tempo={value:0},mat=new T.MeshLambertMaterial({map:folhas(),alphaTest:.42,side:T.DoubleSide});mat.onBeforeCompile=sh=>{sh.uniforms.tempo=tempo;sh.vertexShader='attribute float tipo;uniform float tempo;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvUv=vec2((uv.x+tipo)*.25,uv.y);').replace('#include <begin_vertex>','#include <begin_vertex>\n{float w=instanceMatrix[3][0]*.45+instanceMatrix[3][2]*.3;vec3 dir=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),cim=normalize(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])+vec3(0.,.35,0.));transformed=dir*(position.x*(fract(w*7.3)<.5?-1.:1.)+sin(tempo*1.7+w)*.10*uv.y)+cim*position.y;}')
  // as duas faces recebem a mesma luz do chão, sem lado escuro
  .replace('#include <lights_lambert_vertex>','#include <lights_lambert_vertex>\n#ifdef DOUBLE_SIDED\nvLightBack=vLightFront;vIndirectBack=vIndirectFront;\n#endif');};
 const m=new T.InstancedMesh(g,mat,N*N);m.frustumCulled=false;m.receiveShadow=!E.LEVE;m.userData.noH=1;m.userData.ink=1;m.userData.dyn=1;Object.defineProperty(m,'castShadow',{get(){return false;},set(){}}); // o motor liga sombra em tudo; no capim ela saía dobrada
 m.instanceMatrix.setUsage(T.DynamicDrawUsage);const cor=new T.Color(),o=new T.Object3D(),dono=new Array(N*N).fill('');for(let i=0;i<N*N;i++)m.setColorAt(i,cor.setRGB(.1,.2,.05));
 const bi=[0,0,0,0],c2=new T.Color();const acaso=(x,z,k)=>{const s=Math.sin(x*127.1+z*311.7+k*74.7)*43758.5453;return s-Math.floor(s);};
 const cidade=(x,z)=>Math.abs(x)<47&&Math.abs(z)<41;
 function planta(i,cx,cz){const x=(cx+acaso(cx,cz,1)*.9)*PASSO,z=(cz+acaso(cx,cz,2)*.9)*PASSO,dens=.5+.5*Math.sin(x*.13+Math.sin(z*.09)*2);let s=0,c=null;
  if(!cidade(x,z)&&Math.abs(x)<308&&Math.abs(z)<308&&acaso(cx,cz,3)<.55+.45*dens){c=E.groundColor(x,z);if(c[1]-c[0]>.055&&c[1]-c[2]>.07){const y=E.Hw?E.Hw(x,z):0;if(y>-.12){s=.62+acaso(cx,cz,4)*.62;o.position.set(x,y-.04,z);}}}
  // sem giro: o desenho vira para a câmera no próprio vídeo
  o.scale.set(s,s*(.85+acaso(cx,cz,6)*.4),s);if(!s)o.position.set(0,-99,0);o.updateMatrix();m.setMatrixAt(i,o.matrix);
  clima(x,z,bi);const ralo=bi[0]+bi[3];if(s&&acaso(cx,cz,9)<ralo*.72){o.position.set(0,-99,0);o.updateMatrix();m.setMatrixAt(i,o.matrix);}
  const f=acaso(cx,cz,7)+(bi[0]+bi[2]+bi[3]>.4?.2:0),k=f<.07?2:f<.14?3:f<.55?1:0;tipo.array[i]=k;const v=.8+acaso(cx,cz,8)*.4;m.setColorAt(i,k>1?cor.setRGB(.92*v,.95*v,.86*v):cor.setRGB((.13+.09*dens)*v,(.30+.08*dens)*v,
   .085*v));if(k<2){cor.lerp(c2.setRGB(.50*v,.66*v,.80*v),bi[0]);cor.lerp(c2.setRGB(.10*v,.22*v,.12*v),bi[1]);cor.lerp(c2.setRGB(.46*v,.33*v,.12*v),bi[2]);cor.lerp(c2.setRGB(.30*v,.11*v,.07*v),bi[3]);m.setColorAt(i,cor);}}
 const h=(N/2)|0;m.onBeforeRender=(re,sc,cam)=>{olho(re,cam);VENTO.value=tempo.value=performance.now()/1000;const G=E.ONLINE_GAME,S=G&&G.S;if(!S||!E.HF)return;m.visible=!S.dungeon;const px=Math.round(S.pos.x/PASSO),pz=Math.round(S.pos.z/PASSO);let n=0;
  for(let a=-h;a<=h&&n<90;a++)for(let b=-h;b<=h&&n<90;b++){const cx=px+b,cz=pz+a,i=(((cz%N)+N)%N)*N+(((cx%N)+N)%N),k=cx+','+cz;if(dono[i]===k)continue;dono[i]=k;planta(i,cx,cz);n++;}
  if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;tipo.needsUpdate=true;}};
 cena.add(m);E.CAPIM=m;}
// ---------- copa de árvore entre a câmera e o herói fica vazada em volta dele ----------
const FURO={fTela:{value:new T.Vector3(0,0,1)},fProf:{value:0}},v3=new T.Vector3(),tam=new T.Vector2();let proxima=0;
// árvore com a cara da região: gelada, lodosa, seca ou queimada (uma cópia do material por clima)
const TOM=[[[.62,.80,1],[.17,.22,.29]],[[.62,.82,.74],[0,0,0]],[[1.30,.88,.46],[.03,.015,0]],[[.50,.30,.28],[.03,.006,0]]],ROUPA=new Map(),bv=[0,0,0,0];
function veste(g,q){if(q.userData.clima!=null||Array.isArray(q.material)||!q.material.color)return;const c=g.userData.c;if(!c)return;clima(c[0],c[1],bv);let k=0;for(let i=1;i<4;i++)if(bv[i]>bv[k])k=i;if(bv[k]<.5){q.userData.clima=-1;return;}q.userData.clima=k;const a=q.material,ch=a.uuid+k;let n=ROUPA.get(ch);
 if(!n){n=a.clone();n.onBeforeCompile=a.onBeforeCompile;n.customProgramCacheKey=a.customProgramCacheKey;n.userData=Object.assign({},a.userData);const t=TOM[k];n.color.setRGB(a.color.r*t[0][0],a.color.g*t[0][1],a.color.b*t[0][2]);if(n.emissive)n.emissive.setRGB(a.emissive.r+t[1][0],a.emissive.g+t[1][1],a.emissive.b+t[1][2]);ROUPA.set(ch,n);}q.material=n;}
function vaza(mat){if(!mat||mat.userData.furo)return;mat.userData.furo=1;const antes=mat.onBeforeCompile,chave=mat.customProgramCacheKey.call(mat);mat.onBeforeCompile=function(sh,re){if(antes)antes.call(this,sh,re);Object.assign(sh.uniforms,FURO);
  sh.fragmentShader='uniform vec3 fTela;uniform float fProf;\n'+sh.fragmentShader.replace('void main() {','void main() {\n{float fd=distance(gl_FragCoord.xy,fTela.xy)/fTela.z;if(fd<1.&&1./gl_FragCoord.w<fProf-.35&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>smoothstep(.5,1.,fd))discard;}');};
 mat.customProgramCacheKey=()=>chave+'|furo';mat.needsUpdate=true;}
function olho(re,cam){const G=E.ONLINE_GAME;if(!G||!G.hero)return;re.getDrawingBufferSize(tam);v3.copy(G.hero.root.position);v3.y+=1.3;v3.applyMatrix4(cam.matrixWorldInverse);FURO.fProf.value=-v3.z;const alt=tam.y/(2*Math.tan(cam.fov*Math.PI/360)*Math.max(1,-v3.z));v3.applyMatrix4(cam.projectionMatrix);FURO.fTela.value.set((v3.x*.5+.5)*tam.x,(v3.y*.5+.5)*tam.y,alt*(G.S&&G.S.flight&&G.S.flight.active?5:3.1));
 const t=performance.now();if(t>proxima){proxima=t+1500;for(const g of E.VEG||[])for(const q of g.children||[])if(q.isMesh){veste(g,q);if(q.material.userData&&q.material.userData.sombra)q.customDepthMaterial=q.material.userData.sombra;(Array.isArray(q.material)?q.material:[q.material]).forEach(vaza);}
  // a árvore mágica gigante também abre espaço em volta do herói
  for(const g of E.MAGIC_TREES||[])if(g.visible)g.traverse(q=>{if(q.isMesh&&!Array.isArray(q.material)&&q.material.isMeshStandardMaterial)vaza(q.material);});}}
// ---------- árvores: tufos de folhagem pintados que olham para a câmera ----------
// paleta = [sombra, meio, luz, brilho]; f = forma da pincelada; t = tamanho do tufo; d = distância entre tufos
const VENTO={value:0},COPA={carvalho:{p:['#1f4d33','#357a37','#63a83d','#a9d95a'],f:0,t:2.15,d:.78,n:30},sakura:{p:['#9a4878','#d877a6','#f2a5c5','#ffdce9'],f:1,t:2.05,d:.80,n:30},salgueiro:{p:['#35602f','#688f38','#9cbd4c','#d6e67c'],f:2,t:2.0,d:.78,n:30},bordo:{p:['#8c3220','#d0622a','#f0a03a','#ffdb73'],f:0,t:2.1,d:.80,n:30},pinheiro:{p:['#23604c','#37875c','#62b06c','#b2dc86'],f:3,t:1.75,d:.66,n:44},pinheiro_neve:{p:['#2d5668','#5d8fa3','#cfe4f2','#ffffff'],f:3,t:1.75,d:.66,n:40}};
function tufo(c){const S=256,q=document.createElement('canvas');q.width=S*2;q.height=S;const g=q.getContext('2d');let sem=11+c.f*7;const R=(a,b)=>{sem=(sem*16807)%2147483647;return a+sem/2147483647*(b-a);};
 const folha=(x,y,t,cor,an)=>{g.fillStyle=cor;g.save();g.translate(x,y);g.rotate(an);g.beginPath();if(c.f===1){for(let k=0;k<5;k++){const a=k*1.2566;g.ellipse(Math.cos(a)*t*.5,Math.sin(a)*t*.5,t*.5,t*.36,a,0,7);}}else if(c.f===2)g.ellipse(0,t*.8,t*.26,t*1.5,0,0,7);else if(c.f===3)g.ellipse(0,0,t*.2,t*1.15,0,0,7);else{g.moveTo(0,-t);g.quadraticCurveTo(t*.75,-t*.1,0,t);g.quadraticCurveTo(-t*.75,-t*.1,0,-t);}g.fill();g.restore();};
 for(let v=0;v<2;v++){const cx=S*v+S/2,cy=S*.52,rx=S*.36,ry=S*(c.f===3?.25:.33);g.save();g.beginPath();g.rect(S*v+2,2,S-4,S-4);g.clip();
  // gomos: cada um tem a própria luz em cima e à esquerda, como nuvem de pincel
  const gomos=[[0,.12,.80]];for(let i=0;i<7;i++){const a=i/7*6.283+v*.4;gomos.push([Math.cos(a)*.58,Math.sin(a)*.50,R(.40,.52)]);}gomos.sort((a,b)=>a[1]-b[1]);
  for(const [tom,n] of [[0,120],[1,170],[2,96],[3,22]])for(const [gx,gy,gr] of gomos)for(let i=0;i<n/8*(gr+.5);i++){const a=R(0,6.283),r=Math.sqrt(R(0,1))*gr*[1.12,.95,.66,.40][tom],ox=[0,-.03,-.13,-.22][tom],oy=[.08,-.02,-.16,-.27][tom],x=cx+(gx*.9+Math.cos(a)*r+ox)*rx,y=cy+(gy*.9+Math.sin(a)*r+oy)*ry,t=R(9,14)*[1.15,1,.9,.75][tom];
   folha(x,y,t,c.p[tom],c.f===2?R(-.25,.25):c.f===3?R(-1.1,1.1)+(x<cx?.5:-.5):R(0,6.283));}
  g.restore();}
 const t=new T.CanvasTexture(q);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t;}
let proto0=E.treeProto;const COPAS={},copado=function(kind){if(!proto0)return null;const P=proto0(kind),c=COPA[kind];if(!P||!c)return P;if(COPAS[kind])return COPAS[kind];
 const p0=P.leaf.attributes.position,cs=[],sel=[],m=new T.Vector3();for(let i=0;i+3<p0.count;i+=4){const v=new T.Vector3();for(let k=0;k<4;k++)v.add(m.fromBufferAttribute(p0,i+k));cs.push(v.multiplyScalar(.25));}
 cs.sort((a,b)=>b.y-a.y);for(const v of cs)if(sel.length<c.n&&sel.every(u=>u.distanceTo(v)>c.d))sel.push(v);
 let y0=1e9,y1=-1e9;const C=new T.Vector3();sel.forEach(v=>{C.add(v);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);});C.multiplyScalar(1/sel.length);C.y=y0+(y1-y0)*.3;
 const A={pos:[],cen:[],uv:[],nor:[],cor:[],ix:[]};sel.forEach((v,i)=>{const h=(v.y-y0)/(y1-y0+.01),ac=Math.abs(Math.sin(i*12.9898)*43758.5453)%1,t=c.t*(1.02+ac*.46)*(c.f===3?1.25-.55*h:1),k=.56+.36*h,b=A.pos.length/3;m.subVectors(v,C).normalize();m.y+=.55;m.normalize();
  for(const [x,y] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){const an=i*1.3,u=Math.cos(an),w=Math.sin(an),z=t*.72;A.pos.push(v.x+(u*x-w*y)*z,v.y+(x+y)*.25*z,v.z+(w*x+u*y)*z);A.cen.push(v.x,v.y,v.z,t);A.uv.push(((ac>.5?.5-x:x+.5)+(i%2))*.5,y+.5);A.nor.push(m.x,m.y,m.z);A.cor.push(k*(.90+.14*h),k,k*(1.14-.22*h));}A.ix.push(b,b+1,b+2,b,b+2,b+3);});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(A.pos,3));g.setAttribute('cen',new T.Float32BufferAttribute(A.cen,4));g.setAttribute('uv',new T.Float32BufferAttribute(A.uv,2));g.setAttribute('normal',new T.Float32BufferAttribute(A.nor,3));g.setAttribute('color',new T.Float32BufferAttribute(A.cor,3));g.setIndex(A.ix);g.computeBoundingSphere();
 const map=tufo(c),mat=new T.MeshStandardMaterial({map,alphaTest:.5,side:T.DoubleSide,roughness:1,metalness:0,vertexColors:true,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.10});mat.envMapIntensity=.5;mat.userData.sombra=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.5,side:T.DoubleSide});
 mat.customProgramCacheKey=()=>'copa-jrpg';mat.onBeforeCompile=sh=>{sh.uniforms.vento=VENTO;sh.vertexShader='attribute vec4 cen;uniform float vento;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 {mat3 im=mat3(instanceMatrix);float es=length(im[0]);vec3 d=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),c=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  float fa=instanceMatrix[3][0]*.3+cen.x*1.7+cen.z;vec2 e=vec2(lad,uv.y-.5)*cen.w;e.x+=sin(vento*1.3+fa)*.05*cen.w;
  transformed=cen.xyz+(transpose(im)*(d*e.x+c*e.y))/es;}
 #endif`);sh.vertexShader='attribute float lad;\n'+sh.vertexShader;};
 const lad=[];for(let i=0;i<sel.length;i++)lad.push(-.5,.5,.5,-.5);g.setAttribute('lad',new T.Float32BufferAttribute(lad,1));
 P.woodMat.color.setRGB(1,.86,.78);return COPAS[kind]=Object.assign({},P,{leaf:g,leafMat:mat});};
// 25-arvores.js carrega depois deste arquivo: a troca fica armada até ele chegar
Object.defineProperty(E,'treeProto',{configurable:true,get(){return proto0?copado:undefined;},set(f){proto0=f;}});
// ---------- sebes e arbustos da cidade: os mesmos tufos, todos numa só chamada ----------
E.SEBE=(()=>{const L=[];const R=i=>Math.abs(Math.sin(i*12.9898+4.1)*43758.5453)%1;return{
 fila(x,z,w,d,h,g){const c=Math.cos(g),s=Math.sin(g),nx=Math.max(1,Math.round(w/.5)),nz=Math.max(1,Math.round(d/.42));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)for(let k=0;k<2;k++){const n=L.length,u=((i+.5)/nx-.5)*w+(R(n)-.5)*.1,v=((j+.5)/nz-.5)*d+(R(n+.5)-.5)*.1;L.push([x+u*c+v*s,k?h*.82:h*.36,z-u*s+v*c,(k?.72:.80)+R(n+.2)*.18,k?.92+R(n+.7)*.16:.55]);}},
 bola(x,y,z){for(const [a,b,c,t] of [[0,-.18,0,1],[-.24,0,.08,.8],[.24,.02,.06,.8],[0,.06,-.22,.8],[0,.26,.02,.78]])L.push([x+a,y+b,z+c,t,.75+(b+.2)*.6]);},
 pronto(cena){const P=E.treeProto('carvalho');if(!L.length)return;const g=new T.BufferGeometry(),q=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]],F=(n,k)=>new T.Float32BufferAttribute(n,k);g.setAttribute('position',F(q.flatMap(([x,y])=>[x*.8,y*.2,y*.8]),3));g.setAttribute('cen',F(q.flatMap(()=>[0,0,0,1.18]),4));g.setAttribute('lad',F(q.map(a=>a[0]),1));g.setAttribute('uv',F(q.flatMap(([x,y])=>[(x+.5)*.5,y+.5]),2));g.setAttribute('normal',F(q.flatMap(()=>[-.2,.95,.2]),3));g.setAttribute('color',F(q.flatMap(()=>[1,1,1]),3));g.setIndex([0,1,2,0,2,3]);
  const m=new T.InstancedMesh(g,P.leafMat,L.length),o=new T.Object3D(),c=new T.Color();L.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);o.scale.setScalar(a[3]);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setRGB(a[4]*.92,a[4],a[4]*.9));});m.frustumCulled=false;m.userData.noH=1;m.userData.ink=1;m.userData.dyn=1;m.castShadow=true;m.customDepthMaterial=P.leafMat.userData.sombra;cena.add(m);}};})();
// ---------- água dos canais: azul em dois tons com risquinhos de luz andando ----------
E.aguaJRPG=function(mat){if(mat.userData.jrpg)return;mat.userData.jrpg=1;mat.color.set(0xffffff);mat.emissive.set(0x0a3a52);mat.customProgramCacheKey=()=>'agua-jrpg';mat.roughness=.45;mat.metalness=0;mat.onBeforeCompile=sh=>{sh.uniforms.vento=VENTO;sh.vertexShader='varying vec2 vA;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvA=(modelMatrix*vec4(position,1.)).xz;');
 sh.fragmentShader='varying vec2 vA;uniform float vento;\n'+RUIDO+sh.fragmentShader.replace('#include <color_fragment>',`{vec2 p=vA;float a=jn(p*1.1+vec2(0.,vento*.25)),b=jn(p*2.6-vec2(vento*.18,vento*.32)+a*1.6);vec3 c=mix(vec3(.018,.150,.260),vec3(.040,.290,.400),smoothstep(.38,.46,a));c=mix(c,vec3(.10,.46,.54),smoothstep(.60,.66,b)*.75);float l=abs(b-.5);c=mix(c,vec3(.78,.95,.98),(1.-smoothstep(.0,.030,l))*smoothstep(.45,.7,jn(p*.7+9.-vento*.1))*.8);diffuseColor.rgb=c;}`);};mat.needsUpdate=true;};
let ter=E.TERRAIN;Object.defineProperty(E,'TERRAIN',{configurable:true,get(){return ter;},set(v){ter=v;try{if(v&&v.material){chao(v);if(v.parent)capim(v.parent);}}catch(e){console.warn('mundo jrpg',e);}}});
})();
