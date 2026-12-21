/* 16/12/2026: ANÉIS. O anel equipado aparece no dedo da mão direita com um brilho que fica mais forte e colorido a cada nível,
   e de vez em quando solta uma estrela de luz. O desenho da estrela é o mesmo das luzes do jogo Contato Hostil. */
(function(){
if(typeof E==='undefined'||!E.buildHero||!E.gearSig)return;const T=THREE,TAU=Math.PI*2;
// cores que se alternam, tamanho e força do brilho, tamanho da estrela, segundos entre estrelas, quantas estrelas
const NIVEL=[null,
 {n:'Anel de Ouro',aro:'#e0b04a',cores:['#ffb52e'],vel:0,brilho:.32,forca:.66,estrela:.6,a_cada:6.5,qtd:1},
 {n:'Anel da Maré',aro:'#c9d6e4',cores:['#2f9bff','#35d6ff'],vel:.5,brilho:.36,forca:.66,estrela:.68,a_cada:4.8,qtd:1},
 {n:'Anel da Aurora',aro:'#8fe0bd',cores:['#22f08a','#a04dff'],vel:.45,brilho:.48,forca:.8,estrela:.88,a_cada:3.4,qtd:1},
 {n:'Anel do Arco-Íris',aro:'#ffe08a',cores:['#ff3b3b','#ffb020','#35f06a','#2fa0ff','#c04dff'],vel:.9,brilho:.62,forca:.95,estrela:1.1,a_cada:2.4,qtd:2},
 {n:'Anel do Dragão de Jade',aro:'#f2c24a',cores:['#35ff9a','#b8ffd8','#ffcf5a'],vel:.7,brilho:.7,forca:1,estrela:1.25,a_cada:2,qtd:2}];
E.ANEL={NIVEL,nivel:x=>Math.max(1,Math.min(5,(x&&x.tier)||1))};

let TEX=null;
function texturas(){if(TEX)return TEX;
 const raio=(g,C,ang,len,w,a)=>{g.save();g.translate(C,C);g.rotate(ang);const q=g.createLinearGradient(0,0,len,0);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(.15,`rgba(255,255,255,${a*.6})`);q.addColorStop(.5,`rgba(255,255,255,${a*.2})`);q.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=q;g.beginPath();g.moveTo(0,-w);g.bezierCurveTo(len*.08,-w*.55,len*.22,-w*.1,len,0);g.bezierCurveTo(len*.22,w*.1,len*.08,w*.55,0,w);g.closePath();g.fill();g.restore();};
 const estrela=sem=>{let s=sem*9301+49297;const r=()=>((s=(s*9301+49297)%233280)/233280);const N=256,C=N/2,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.globalCompositeOperation='lighter';
  const rot=r()*TAU;for(let k=0;k<6;k++){const a=rot+k*TAU/6+(r()-.5)*.45;raio(g,C,a,C*(.62+r()*.36),5+r()*3,.8);raio(g,C,a+(r()-.5)*.14,C*(.25+r()*.2),3+r()*2,.4);}
  for(let k=0;k<12;k++)raio(g,C,r()*TAU,C*(.15+r()*.3),1+r(),.25);
  const q=g.createRadialGradient(C,C,0,C,C,26);q.addColorStop(0,'rgba(255,255,255,.5)');q.addColorStop(.4,'rgba(255,255,255,.22)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,N,N);return new T.CanvasTexture(c);};
 return TEX=[estrela(1),estrela(4)];}

// Pinta a cor por cima do fundo (luz só somada sumia no chão claro), com o miolo quase branco. De longe cresce até o dobro para continuar visível.
// O brilho é puxado alguns centímetros na direção da câmera, para a própria mão não cortar a luz. Atrás do corpo ele continua escondido.
function luz(map,tam,frente){const m=new T.SpriteMaterial({map,transparent:true,opacity:0,depthWrite:false,fog:false});
 m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('vec2 alignedPosition','scale*=clamp(-mvPosition.z/12.,1.,2.1);\nvec2 alignedPosition').replace('#include <logdepthbuf_vertex>','mvPosition.z+='+frente.toFixed(3)+';gl_Position=projectionMatrix*mvPosition;\n#include <logdepthbuf_vertex>');
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float q=smoothstep(.55,1.,diffuseColor.a);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),q*.85);}');};m.customProgramCacheKey=()=>'anel'+frente.toFixed(3);
 const sp=new T.Sprite(m);sp.scale.set(tam,tam,1);sp.userData.anel=1;return sp;}

function por(P,x){const mao=P.root.getObjectByName('hand.R');if(!mao)return;const t=E.ANEL.nivel(x),N=NIVEL[t],s=Math.abs(mao.position.y)/.265||1,ref=Math.min(15,x.refine|0),k=1+ref*.02;
 const g=new T.Group();g.name='anel';g.position.set(-.036*s,-.106*s,.034*s);mao.add(g);
 const aro=new T.Mesh(new T.TorusGeometry(.0125*s,.0034*s,6,16),new T.MeshBasicMaterial({color:new T.Color(N.aro).convertSRGBToLinear()}));aro.rotation.x=Math.PI/2-.3;g.add(aro);
 // pedra encravada: filha do próprio aro e afundada nele (antes não havia pedra; nos modelos 3D descartados ela flutuava)
 {const p=new T.Mesh(new T.OctahedronGeometry((.0048+t*.0006)*s,0),new T.MeshBasicMaterial({color:new T.Color(N.cores[0]).lerp(BRANCO,.35).convertSRGBToLinear()}));p.position.set(0,.0145*s,0);p.scale.set(1,.8,1);aro.add(p);}
 const cores=N.cores.map(c=>new T.Color(c).convertSRGBToLinear()),fase=Math.random()*20,cor=new T.Color();
 const corEm=seg=>{const n=cores.length;if(n<2)return cor.copy(cores[0]);const u=(seg*N.vel)%n,i=Math.floor(u);return cor.copy(cores[i]).lerp(cores[(i+1)%n],u-i);};
 const b=luz(E.GLOWTEX,N.brilho*s*k,.07);g.add(b);
 b.onBeforeRender=()=>{const q=performance.now()/1000+fase;b.material.color.copy(corEm(q));b.material.opacity=N.forca*(.82+.18*Math.sin(q*2.6));};
 for(let i=0;i<N.qtd;i++){const e=luz(texturas()[i],N.estrela*s*k,.1);g.add(e);
  e.onBeforeRender=()=>{const q=performance.now()/1000+fase+i*N.a_cada*.43,u=(q%N.a_cada)/1.1,v=u<1?Math.pow(Math.sin(Math.PI*u),1.5):0;e.material.opacity=v;if(v>0){e.material.color.copy(corEm(q)).lerp(BRANCO,.07);e.material.rotation=i*.5+q*.35;}};}
}
const BRANCO=new T.Color('#ffffff');
const antes=E.buildHero;
E.buildHero=function(CH){const P=antes.apply(this,arguments);const x=CH&&CH.equip&&CH.equip.anel;if(x&&P&&P.nb)try{por(P,x);}catch(e){console.warn('anel',e);}return P;};
})();
