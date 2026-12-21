/* 21/12/2026 · AMBIENTE: sombras de nuvens no chão e anéis de água ao nadar.
   Nuvens: entram no próprio material do chão, das estradas, da grama e das árvores (não é placa por cima),
   então só o que está embaixo da nuvem escurece e o resto continua no sol. Herói e monstros não escurecem.
   Anéis: desenhados por cima da superfície (sem teste de profundidade), crescem e somem. */
(()=>{const E=window.E;if(!E)return;
const U={value:new THREE.Vector4(0,0,0,0)},NU=E.NUVEM={U,ox:0,oz:0,ult:0};
const VS='varying vec3 vNuvW;\n',FS=`uniform vec4 uNuv;varying vec3 vNuvW;
float nuvH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nuvN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nuvH(i),nuvH(i+vec2(1,0)),f.x),mix(nuvH(i+vec2(0,1)),nuvH(i+vec2(1,1)),f.x),f.y);}
float nuvem(vec2 w){vec2 p=(w+uNuv.yz)/34.;float n=nuvN(p)*.55+nuvN(p*2.03+7.1)*.3+nuvN(p*4.1+3.3)*.15;return smoothstep(.44,.58,n);}
`;
NU.aplica=sc=>{let n=0;sc.traverse(o=>{if(!o.isMesh&&!o.isInstancedMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if(!m||m.userData.nuv||!(m.isMeshLambertMaterial||m.isMeshStandardMaterial||m.isMeshPhongMaterial||m.isMeshToonMaterial))continue;
 if(o.userData&&(o.userData.heroi||o.userData.mob))continue;m.userData.nuv=1;n++;const prev=m.onBeforeCompile,pk=m.customProgramCacheKey;
 m.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);sh.uniforms.uNuv=U;
  sh.vertexShader=VS+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\n vNuvW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\n vNuvW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
  sh.fragmentShader=FS+sh.fragmentShader.replace('#include <fog_fragment>','gl_FragColor.rgb*=1.-uNuv.x*nuvem(vNuvW.xz);\n#include <fog_fragment>');};
 m.customProgramCacheKey=function(){return (pk?pk.call(this):'')+'|nuvem-v1';};m.needsUpdate=true;}});return n;};
/* luz: 0 a 1 (dia); vento ~1,8 m/s */
NU.tick=(luz,dentro)=>{const ag=performance.now()/1000,dt=NU.ult?Math.min(.1,ag-NU.ult):0;NU.ult=ag;NU.ox+=dt*1.8;NU.oz+=dt*.8;
 const alvo=dentro?0:.46*Math.max(0,Math.min(1,(luz-.3)/.4));U.value.x+=(alvo-U.value.x)*Math.min(1,dt*1.5);U.value.y=NU.ox;U.value.z=NU.oz;};
/* anéis de água */
const AN=[];let geo=null,tAn=0;
E.ONDAS=(x,y,z,dt,sc)=>{tAn-=dt;if(tAn>0)return;tAn=.42;if(!geo)geo=new THREE.RingGeometry(.72,1,48);
 let a=AN.find(q=>!q.vivo);if(!a){if(AN.length>=8)return;const m=new THREE.MeshBasicMaterial({color:0xeaf6ff,transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:false});a={me:new THREE.Mesh(geo,m)};a.me.rotation.x=-Math.PI/2;a.me.renderOrder=12;a.me.frustumCulled=false;AN.push(a);}
 if(a.me.parent!==sc)sc.add(a.me);a.vivo=1;a.t0=performance.now();a.me.position.set(x,y,z);a.me.visible=true;
 const vai=()=>{const u=(performance.now()-a.t0)/1100;if(u>=1){a.vivo=0;a.me.visible=false;return;}const s=.5+u*2.1;a.me.scale.set(s,s,s);a.me.material.opacity=.95*(1-u)*(1-u*.6);requestAnimationFrame(vai);};vai();};
})();
