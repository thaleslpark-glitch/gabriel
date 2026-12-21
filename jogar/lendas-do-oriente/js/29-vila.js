// ===== Rework 15/12/2026: VISUAL DE VILA PINTADA =====
// Pedido do dono: resultado gráfico parecido com o MMORPG isométrico da imagem de referência (luz quente, sombra de verdade,
// lajes irregulares, casas de enxaimel com telhado de telhas grossas, barracas listradas). Estilo estudado; todos os modelos e
// texturas aqui são próprios, gerados por código.
// Desliga tudo com E.VILA.on=false antes de entrar no mundo, ou com #classico no endereço.
(function(){
const E=window.E=window.E||{},T=window.THREE;
const V=E.VILA={on:!/classico/.test(location.hash)};
const rs=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const cor=h=>new T.Color(h).convertSRGBToLinear();
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const canvas=n=>{const c=document.createElement('canvas');c.width=c.height=n;return c;};
const tex=(c,srgb=true)=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.encoding=T.sRGBEncoding;return t;};
// ruído de valor que fecha nas bordas (período P)
const ruido=(P,seed)=>{const r=rs(seed),g=new Float32Array(P*P).map(()=>r());return(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),q=(a,b)=>g[((b%P+P)%P)*P+((a%P+P)%P)];return(q(xi,yi)*(1-u)+q(xi+1,yi)*u)*(1-v)+(q(xi,yi+1)*(1-u)+q(xi+1,yi+1)*u)*v;};};

// ---------- lajes irregulares ----------
const CACHE={};
function normalDe(h,N,f){const c=canvas(N),g=c.getContext('2d'),im=g.createImageData(N,N),o=im.data;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=(h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N])*f,dy=(h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x])*f,l=Math.hypot(dx,dy,1),i=(y*N+x)*4;
  o[i]=(-dx/l*.5+.5)*255;o[i+1]=(dy/l*.5+.5)*255;o[i+2]=(1/l*.5+.5)*255;o[i+3]=255;}
 g.putImageData(im,0,0);return tex(c,false);}
function lajes(id,o){if(CACHE[id])return CACHE[id];const N=o.N||1024,K=o.k,S=N/K,r=rs(o.seed),px=[],py=[],pc=[],pl=[];
 for(let j=0;j<K;j++)for(let i=0;i<K;i++){px.push(i+.5+(j%2?.25:-.25)+(r()-.5)*o.j);py.push(j+.5+(r()-.5)*o.j);pc.push(o.pal[r()*o.pal.length|0]);pl.push(1+(r()-.5)*o.v);}
 const n1=ruido(K*2,o.seed+3),n2=ruido(K*8,o.seed+5),n3=ruido(64,o.seed+7),n4=ruido(5,o.seed+9);
 const c=canvas(N),g=c.getContext('2d'),im=g.createImageData(N,N),d=im.data,H=new Float32Array(N*N),m=o.rej;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const wx=x/S+(n2(x/S*4,y/S*4)-.5)*.09,wy=y/S+(n2(x/S*4+9,y/S*4+5)-.5)*.09,ci=Math.floor(wx),cj=Math.floor(wy);
  let b=9,bi=0,bx=0,by=0;const C=[];
  for(let q=-2;q<=2;q++)for(let p=-2;p<=2;p++){const i=ci+p,j=cj+q,id2=((j%K+K)%K)*K+((i%K+K)%K),X=px[id2]+(i-((i%K+K)%K)),Y=py[id2]+(j-((j%K+K)%K)),dd=(X-wx)**2+(Y-wy)**2;C.push(X,Y);if(dd<b){b=dd;bi=id2;bx=X;by=Y;}}
  // distância real até a aresta mais próxima, suavizada nos cantos: laje arredondada, não polígono seco
  let e=9,nx=0,ny=0,som=0;for(let k=0;k<C.length;k+=2){const ax=C[k]-bx,ay=C[k+1]-by,l=Math.hypot(ax,ay);if(l<1e-4)continue;const w=((C[k]+bx)/2-wx)*ax/l+((C[k+1]+by)/2-wy)*ay/l;som+=Math.exp(-w*16);if(w<e){e=w;nx=ax/l;ny=ay/l;}}
  e=-Math.log(som)/16;const h=ss(m*.5,m+.10,e),borda=1-ss(m,m+.17,e),i=(y*N+x)*4,fino=n3(x/N*64,y/N*64),med=n1(x/S*2,y/S*2),mac=n4(x/N*5,y/N*5);
  const luz=(-nx*.62-ny*.72)*borda*-.20;let k=pl[bi]*(.90+med*.16+(fino-.5)*.07)*(1+luz)*(.93+mac*.12);const p=pc[bi],mt=o.mort,ms=.85+fino*.3;
  const verde=o.musgo*ss(.55,.8,n1(x/S*.7+3,y/S*.7))*(1-h*.8);
  let R=p[0]*k*h+mt[0]*ms*(1-h),G=p[1]*k*h+mt[1]*ms*(1-h),B=p[2]*k*h+mt[2]*ms*(1-h);R+=(92-R)*verde;G+=(108-G)*verde;B+=(62-B)*verde;
  d[i]=R;d[i+1]=G;d[i+2]=B;d[i+3]=255;H[y*N+x]=h*(.85+med*.12)+fino*.03;}
 g.putImageData(im,0,0);return CACHE[id]={ct:tex(c),nt:normalDe(H,N,o.rel||2.2)};}
const PEDRA_RUA=[[176,158,140],[188,170,146],[164,148,138],[196,178,152],[172,156,134],[158,146,142]];
const PEDRA_MURO=[[170,158,144],[154,145,138],[184,171,152],[142,136,134]];
V.lajes=()=>lajes('rua',{k:11,j:.62,v:.2,rej:.04,seed:31,pal:PEDRA_RUA,mort:[116,102,92],musgo:.3});
V.calcada=()=>lajes('calcada',{N:512,k:9,j:.5,v:.16,rej:.04,seed:77,pal:[[150,138,126],[140,129,120],[158,146,130]],mort:[80,71,68],musgo:.25});
V.alvenaria=()=>lajes('muro',{N:512,k:6,j:.42,v:.24,rej:.05,seed:12,pal:PEDRA_MURO,mort:[98,88,82],musgo:.2,rel:2.6});
// o motor pergunta aqui antes de desenhar os pisos antigos (preto e branco muito contrastados)
V.piso=k=>!V.on?null:(k==='flag'||k==='cobble'||k==='poligonal'||k==='leque'||k==='herring')?V.lajes():k==='portuguese'?V.calcada():k==='fieldstone'?V.alvenaria():null;
V.escala=k=>V.piso(k)?(k==='portuguese'?5.5:7.5):0;

// ---------- reboco, madeira e telha ----------
function reboco(){if(CACHE.reb)return CACHE.reb;const N=512,c=canvas(N),g=c.getContext('2d'),im=g.createImageData(N,N),d=im.data,a=ruido(6,5),b=ruido(28,9),f=ruido(170,4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,k=.90+a(x/N*6,y/N*6)*.12+(b(x/N*28,y/N*28)-.5)*.08+(f(x/N*170,y/N*170)-.5)*.05;d[i]=246*k;d[i+1]=232*k;d[i+2]=206*k*(.97+a(x/N*6+3,y/N*6)*.05);d[i+3]=255;}
 g.putImageData(im,0,0);return CACHE.reb=tex(c);}
function madeira(){if(CACHE.mad)return CACHE.mad;const N=256,c=canvas(N),g=c.getContext('2d'),im=g.createImageData(N,N),d=im.data,a=ruido(32,5),b=ruido(64,8);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,v=a(x/N*32,y/N*3)*.6+b(x/N*64,y/N*6)*.4,k=.72+v*.5;d[i]=214*k;d[i+1]=196*k;d[i+2]=180*k;d[i+3]=255;}
 g.putImageData(im,0,0);return CACHE.mad=tex(c);}
function telha(){if(CACHE.tel)return CACHE.tel;const N=512,c=canvas(N),g=c.getContext('2d'),r=rs(21),L=8,F=4,w=N/L,h=N/F;g.fillStyle='#6b5a58';g.fillRect(0,0,N,N);
 for(let f=0;f<F;f++)for(let i=-1;i<=L;i++){const s=rs(200+f*31+((i+L)%L)*7),k=.74+s()*.42,q=s()*14-7,x=i*w+(f%2?w*.5:0),y=f*h;s();
  const gr=g.createLinearGradient(0,y,0,y+h),C=m=>`rgb(${Math.min(255,(224+q)*k*m)|0},${Math.min(255,212*k*m)|0},${Math.min(255,(206-q)*k*m)|0})`;gr.addColorStop(0,C(.62));gr.addColorStop(.35,C(.95));gr.addColorStop(.86,C(1.12));gr.addColorStop(1,C(1.28));
  g.fillStyle=gr;g.beginPath();g.moveTo(x+2,y);g.lineTo(x+w-2,y);g.lineTo(x+w-2,y+h*.80);g.quadraticCurveTo(x+w-4,y+h-3,x+w*.5,y+h-2);g.quadraticCurveTo(x+4,y+h-3,x+2,y+h*.80);g.closePath();g.fill();
  g.strokeStyle='rgba(50,28,34,.55)';g.lineWidth=2.5;g.stroke();for(let n=0;n<5;n++){g.fillStyle=s()<.5?'rgba(60,35,40,.10)':'rgba(255,240,220,.12)';g.fillRect(x+5+s()*(w-18),y+8+s()*(h-24),6+s()*12,3+s()*8);}}
 return CACHE.tel=tex(c);}

// ---------- baldes de geometria: cada material vira uma malha só ----------
function Balde(){this.b={};}
Balde.prototype.geo=function(nome,g,m,c,uvS){const G=g.index?g.toNonIndexed():g,P=G.attributes.position,Nn=G.attributes.normal,U=G.attributes.uv,q=this.b[nome]||(this.b[nome]={p:[],n:[],u:[],c:[]}),v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(m),k=c&&c.isColor?c:cor(c==null?0xffffff:c);
 for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m);n.fromBufferAttribute(Nn,i).applyMatrix3(nm).normalize();q.p.push(v.x,v.y,v.z);q.n.push(n.x,n.y,n.z);q.c.push(k.r,k.g,k.b);
  if(uvS){const ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);ay>ax&&ay>az?q.u.push(v.x*uvS,v.z*uvS):ax>az?q.u.push(v.z*uvS,v.y*uvS):q.u.push(v.x*uvS,v.y*uvS);}else q.u.push(U?U.getX(i):0,U?U.getY(i):0);}
 return this;};
Balde.prototype.malha=function(nome,mat){const q=this.b[nome];if(!q)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.u,2));g.setAttribute('color',new T.Float32BufferAttribute(q.c,3));const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m;};
const Mx=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
const caixa=(w,h,d)=>new T.BoxGeometry(w,h,d);
const MAT={};
function mat(n){if(MAT[n])return MAT[n];const o={vertexColors:true,roughness:.92,metalness:0};
 if(n==='wall')o.map=reboco();else if(n==='timber'){o.map=madeira();o.roughness=.85;}else if(n==='stone'){const a=V.alvenaria();o.map=a.ct;o.normalMap=a.nt;}else if(n==='roof'){o.map=telha();o.roughness=.8;}else if(n==='glass'){o.emissive=new T.Color(0xff9a3c);o.emissiveIntensity=.55;o.roughness=.35;}
 const m=new T.MeshStandardMaterial(o);m.envMapIntensity=.25;return MAT[n]=m;}
V.mat=mat;

const TELHADO={alto:5.75,x:3.75,z:3.6};
const perfil=u=>TELHADO.alto-(3.6*u-.4*u*u);
V.alturaTelhado=lx=>perfil(Math.min(1,Math.abs(lx)/TELHADO.x));
const corTelha=h=>{const c=new T.Color(h),q={};c.getHSL(q);if(q.h>.5&&q.h<.72)return 0x5f86a3;if(q.h>.2&&q.h<=.5)return 0x86975a;if(q.h>=.72&&q.h<.94)return 0x8f6f92;return 0xc4553c;};
const VIGA=0x8c6244,VIGA2=0x9f7350;

// Casa de enxaimel. A porta é separada porque abre quando o jogador chega perto. Medidas no espaço local da casa (a escala vem do motor).
V.casa=function(def,root,roofGroup){const B=new Balde(),R=new Balde(),r=rs(Math.abs(Math.round(def.x*31+def.z*17))+7),W=3.1,D=2.9,A=2.8,tom=cor(new T.Color(def.wall).lerp(new T.Color(0xffffff),.72).getHex());
 const viga=(x0,y0,x1,y1,z,face,e=.2,c=VIGA)=>{const L=Math.hypot(x1-x0,y1-y0),an=Math.atan2(y1-y0,x1-x0),mx=(x0+x1)/2,my=(y0+y1)/2,g=caixa(L,e,.13);B.geo('timber',g,face==='z'?Mx(mx,my,z,0,0,an):new T.Matrix4().makeRotationY(Math.PI/2).premultiply(new T.Matrix4().makeTranslation(z,my,-mx)).multiply(new T.Matrix4().makeRotationZ(an)),c,.6);};
 // paredes de reboco; a da frente tem vão em arco
 const arco=(p,w,h)=>{p.moveTo(-w,.24);p.lineTo(-w,h);p.absarc(0,h,w,Math.PI,0,true);p.lineTo(w,.24);p.closePath();};
 {const s=new T.Shape();s.moveTo(-W,.2);s.lineTo(W,.2);s.lineTo(W,A);s.lineTo(-W,A);s.closePath();const f=new T.Path();arco(f,1.02,1.3);s.holes.push(f);B.geo('wall',new T.ExtrudeGeometry(s,{depth:.2,bevelEnabled:false,curveSegments:10}),Mx(0,0,D-.22),tom,.28);}
 B.geo('wall',caixa(W*2,A-.2,.2),Mx(0,(A+.2)/2,-D+.1),tom,.28);for(const s of [-1,1])B.geo('wall',caixa(.2,A-.2,D*2),Mx(s*(W-.1),(A+.2)/2,0),tom,.28);
 // embasamento de pedra
 B.geo('stone',caixa(W*2+.5,.26,D*2+.5),Mx(0,.13,0),0xe6ddd2,.42);for(const s of [-1,1]){B.geo('stone',caixa(.34,.62,D*2+.3),Mx(s*W,.5,0),0xffffff,.42);B.geo('stone',caixa(1.95,.62,.34),Mx(s*2.12,.5,D),0xffffff,.42);}B.geo('stone',caixa(W*2+.3,.62,.34),Mx(0,.5,-D),0xffffff,.42);
 // moldura de pedra da porta: aduelas alternadas
 for(let i=0;i<=8;i++){const a=Math.PI*i/8,k=i===4?1.25:1;B.geo('stone',caixa(.34*k,.36,.36),Mx(Math.cos(a)*1.16,1.3+Math.sin(a)*1.16,D+.02,0,0,a),i%2?0xf5ead8:0xd9cbbb,.5);}
 for(const s of [-1,1])for(let j=0;j<3;j++)B.geo('stone',caixa(j%2?.3:.4,.34,.36),Mx(s*1.17,.42+j*.35,D+.02),j%2?0xd9cbbb:0xf5ead8,.5);
 B.geo('stone',caixa(2.3,.16,.8),Mx(0,.08,D+.55),0xe6ddd2,.42);
 // enxaimel: esteios, travessas e cruzes de Santo André
 const z1=D+.03,x1=W+.03;for(const s of [-1,1]){for(const e of [-1,1])B.geo('timber',caixa(.3,A-.2,.3),Mx(s*W,(A+.5)/2,e*D),VIGA,.6);
  viga(1.35*s,A-.12,W*s,A-.12,z1,'z',.22);viga(W*s,1.02,1.38*s,A-.3,z1,'z',.13,VIGA2);
  viga(-D,A-.12,D,A-.12,s*x1,'x',.22);viga(-D,.92,D,.92,s*x1,'x',.16);for(const q of [-1,1]){viga(q*1.0,.9,q*1.0,A-.1,s*x1,'x',.2);viga(q*D,.95,q*1.1,A-.25,s*x1,'x',.15,VIGA2);viga(q*1.1,.95,q*D,A-.25,s*x1,'x',.15,VIGA2);}}
 viga(-W,A-.12,W,A-.12,-z1,'z',.22);viga(-W,.92,W,.92,-z1,'z',.16);for(const q of [-1,0,1])viga(q*1.05,.9,q*1.05,A-.1,-z1,'z',.2);for(const q of [-1,1]){viga(q*W,.95,q*1.1,A-.25,-z1,'z',.15,VIGA2);viga(q*1.1,.95,q*W,A-.25,-z1,'z',.15,VIGA2);}
 // janelas com luz quente, venezianas e floreira
 const flor=[0xe8554a,0xf2a0b4,0xf6d75e,0xffffff],janela=(x,y,z,ry,w,h,fl)=>{const b=Mx(x,y,z,0,ry,0),p=(g,a,m,c,u)=>B.geo(g,a,b.clone().multiply(m),c,u);
  p('glass',caixa(w,h,.06),Mx(0,0,.0),0xffc877);for(const s of [-1,1]){p('timber',caixa(.12,h+.2,.16),Mx(s*(w/2+.04),0,.04),VIGA,.6);p('timber',caixa(w+.3,.12,.18),Mx(0,s*(h/2+.05),.05),VIGA,.6);p('timber',caixa(w*.46,h+.04,.06),Mx(s*(w*.5+w*.24+.12),0,.07,0,-s*.22,0),def.style==='forge'?0x8a4a3a:0x5f7f6a,.9);}
  p('timber',caixa(.05,h,.1),Mx(0,0,.03),VIGA2,.6);p('timber',caixa(w,.05,.1),Mx(0,.04,.03),VIGA2,.6);
  if(fl){p('timber',caixa(w+.34,.2,.28),Mx(0,-h/2-.2,.2),VIGA2,.7);for(let i=0;i<11;i++){const fx=(r()-.5)*(w+.2),c=i%2?0x6f9a46:flor[r()*4|0];p('misc',new T.IcosahedronGeometry(i%2?.12:.075,0),Mx(fx,-h/2-.03+r()*.1+(i%2?0:.06),.2+(r()-.5)*.16,r(),r(),0),c);}}};
 for(const s of [-1,1])janela(s*2.2,1.72,D+.04,0,.62,.74,1);for(const s of [-1,1])janela(s*(W+.04),1.78,0,s*Math.PI/2,.8,.74,r()<.6);janela(-.02,1.78,-D-.04,Math.PI,.7,.74,0);
 // empenas (frontões) em balanço, com enxaimel próprio e janelinha
 for(const e of [-1,1]){const zz=e*(D+.18),s=new T.Shape(),h=perfil(0)-A-.12;s.moveTo(-W-.05,0);s.lineTo(W+.05,0);s.lineTo(0,h);s.closePath();B.geo('wall',new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false}),Mx(0,A,zz-.08),tom,.28);
  const f=zz+e*.11;viga(-W-.15,A+.06,W+.15,A+.06,f,'z',.28);viga(0,A,0,A+h-.2,f,'z',.2);viga(-1.75,A+1.18,1.75,A+1.18,f,'z',.17);for(const q of [-1,1]){viga(q*W,A+.1,q*.08,A+h-.05,f,'z',.2);viga(q*1.75,A+.15,q*.75,A+1.15,f,'z',.14,VIGA2);B.geo('timber',caixa(.2,.34,.4),Mx(q*(W-.35),A-.22,e*(D+.14)),VIGA2,.6);B.geo('timber',caixa(.2,.34,.4),Mx(q*1.35,A-.22,e*(D+.14)),VIGA2,.6);}
  janela(.72*(e>0?1:-1),A+.62,f,e>0?0:Math.PI,.42,.5,0);janela(-.72*(e>0?1:-1),A+.62,f,e>0?0:Math.PI,.42,.5,0);}
 // telhado: fiadas de telha sobrepostas de verdade (cada fiada tem espessura e faz sombra na de baixo)
 const ct=cor(corTelha(def.roof)),NF=12,NC=30,ZT=TELHADO.z;
 for(const s of [-1,1]){const pos=[],uv=[];const P=(u,v,l)=>{const cn=Math.pow(Math.abs(v),5)*u*u*u*.26;return[s*(u*TELHADO.x+l*.55),perfil(u)+cn+l*.8,v*ZT];};
  const quad=(a,b,c,d,u0,u1,v0,v1)=>{const T1=[a,b,c,c,b,d],U1=[[u0,v0],[u0,v1],[u1,v0],[u1,v0],[u0,v1],[u1,v1]];(s>0?[0,2,1,3,5,4]:[0,1,2,3,4,5]).forEach(i=>{pos.push(...T1[i]);uv.push(...U1[i]);});};
  for(let f=0;f<NF;f++){const u0=f/NF,u1=(f+1)/NF+.018,jt=[];for(let j=0;j<=NC;j++)jt.push((r()-.5)*.035);const vt=1-(f%4)/4,vb=vt-.25;
   for(let j=0;j<NC;j++){const a=j/NC*2-1,b=(j+1)/NC*2-1,ua=j/NC*ZT*2/3.5,ub=(j+1)/NC*ZT*2/3.5,A0=P(u0,a,.01),B0=P(u0,b,.01),A1=P(u1,a,.11+jt[j]),B1=P(u1,b,.11+jt[j+1]);quad(A0,A1,B0,B1,ua,ub,vt,vb);quad(A1,P(u1,a,0),B1,P(u1,b,0),ua,ub,vb+.02,vb);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();R.geo('roof',g,new T.Matrix4(),ct);
  // forro e tábuas de beiral
  for(let k=0;k<4;k++){const a=k/4,b=(k+1)/4,xa=a*TELHADO.x,xb=b*TELHADO.x,ya=perfil(a),yb=perfil(b),L=Math.hypot(xb-xa,yb-ya)+.04,an=Math.atan2(yb-ya,xb-xa);R.geo('rtimber',caixa(L,.06,ZT*2-.1),Mx(s*(xa+xb)/2,(ya+yb)/2-.07,0,0,0,s*an),0x5a3c2a,.5);for(const e of [-1,1])R.geo('rtimber',caixa(L,.24,.1),Mx(s*(xa+xb)/2,(ya+yb)/2-.02+(k===3?.06:0),e*(ZT+.01),0,0,s*an),VIGA2,.6);}}
 for(let i=0;i<13;i++){const z=-ZT+.28+i*(ZT*2-.56)/12;R.geo('roof',new T.CylinderGeometry(.2,.23,.62,7,1,false,0,Math.PI*2),Mx(0,TELHADO.alto+.04+(i===0||i===12?.06:0),z,Math.PI/2+.05,0,0),ct.clone().multiplyScalar(.78+r()*.2));}
 if(def.style==='forge'||def.style==='inn'||def.style==='herb'){R.geo('rstone',caixa(.82,3.3,.82),Mx(2.0,4.5,-1.7),0xffffff,.5);R.geo('rstone',caixa(1.02,.24,1.02),Mx(2.0,6.1,-1.7),0xd9cbbb,.5);for(const q of [-1,1])R.geo('rtimber',new T.CylinderGeometry(.13,.16,.42,8),Mx(2.0+q*.2,6.4,-1.7),0xb5694a,.5);}
 if(def.style==='market')toldo(B,0,2.72,D+.72,5.9,1.25,0x4f86a8);
 // lanternas da porta
 for(const s of [-1,1]){B.geo('misc',caixa(.05,.05,.34),Mx(s*1.52,2.16,D+.2),0x2e2a2c);B.geo('glass',caixa(.15,.22,.15),Mx(s*1.52,1.98,D+.34),0xffd38a);B.geo('misc',new T.ConeGeometry(.15,.13,4),Mx(s*1.52,2.15,D+.34,0,.785,0),0x2e2a2c);}
 // barris, vaso e lenha junto à parede, para a casa encostar no chão com vida
 barril(B,-W-.45,D-.6);if(r()<.6)barril(B,-W-.5,D-1.35,.8);vaso(B,1.72,D+.5,r);vaso(B,-1.72,D+.5,r);for(let i=0;i<9;i++)B.geo('timber',new T.CylinderGeometry(.11,.11,1.1,7),Mx(W+.45,.15+(i/4|0)*.2,-1.6+(i%4)*.24+(i/4|0)*.1,0,0,Math.PI/2),i%2?0xa87a50:0x8d6240,1);
 const mw=mat('wall').clone(),mt=mat('timber').clone(),ms=mat('stone').clone(),mg=mat('glass').clone(),mm=mat('misc').clone(),mr=mat('roof').clone(),mrt=mat('timber').clone(),mrs=mat('stone').clone();
 for(const [n,m] of [['wall',mw],['timber',mt],['stone',ms],['glass',mg],['misc',mm]]){const q=B.malha(n,m);if(q)root.add(q);}for(const [n,m] of [['roof',mr],['rtimber',mrt],['rstone',mrs]]){const q=R.malha(n,m);if(q)roofGroup.add(q);}
 const porta=new T.Group(),PB=new Balde(),sh=new T.Shape();arco(sh,1.0,1.3);PB.geo('timber',new T.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:false,curveSegments:10}),Mx(0,0,D-.18),0x9a6a42,.9);for(const y of [.7,1.5])PB.geo('timber',caixa(1.8,.09,.03),Mx(0,y,D-.06),0x3b3234,1);PB.geo('timber',caixa(.04,2.0,.03),Mx(0,1.2,D-.06),0x4a3022,1);porta.add(PB.malha('timber',mt));root.add(porta);
 return{porta,paredes:[mw,mt,ms,mg,mm]};};

// ---------- barracas, bancos e enfeites ----------
function toldo(B,x,y,z,w,d,c,ry=0){const n=Math.max(5,Math.round(w/.42)|1),b=Mx(x,y,z,0,ry,0),cr=0xf6ead2;for(let i=0;i<n;i++){const a=-w/2+i*w/n,k=i%2?cr:c,pos=[],seg=5,pt=j=>{const v=j/seg;return[(v-.5)*d,-.5*v-.10*Math.sin(v*Math.PI)];};const q=(A,B2,C,D2)=>pos.push(...A,...B2,...C,...C,...B2,...D2);
  for(let j=0;j<seg;j++){const p=pt(j),o=pt(j+1);q([a,p[1],p[0]],[a,o[1],o[0]],[a+w/n,p[1],p[0]],[a+w/n,o[1],o[0]]);q([a+w/n,p[1]-.02,p[0]],[a+w/n,o[1]-.02,o[0]],[a,p[1]-.02,p[0]],[a,o[1]-.02,o[0]]);}
  const e=pt(seg);q([a,e[1],e[0]],[a+w/n*.18,e[1]-.2,e[0]+.02],[a+w/n,e[1],e[0]],[a+w/n*.82,e[1]-.2,e[0]+.02]);q([a+w/n,e[1],e[0]-.01],[a+w/n*.82,e[1]-.2,e[0]],[a,e[1],e[0]-.01],[a+w/n*.18,e[1]-.2,e[0]]);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();B.geo('misc',g,b,k);}}
function barril(B,x,z,s=1){const p=[[.0,0],[.3,0],[.37,.25],[.39,.45],[.37,.65],[.3,.9],[0,.9]].map(q=>new T.Vector2(q[0]*s,q[1]*s));B.geo('timber',new T.LatheGeometry(p,12),Mx(x,0,z),0xa8744a,1);for(const y of [.2,.7])B.geo('misc',new T.CylinderGeometry(.385*s,.385*s,.06*s,12,1,true),Mx(x,y*s,z),0x4a4548);}
function vaso(B,x,z,r,s=1){B.geo('misc',new T.CylinderGeometry(.26*s,.18*s,.36*s,9),Mx(x,.18*s,z),0xb5694a);const F=[0xe8554a,0xf2a0b4,0xf6d75e,0xc9a0e8];for(let i=0;i<7;i++)B.geo('misc',new T.IcosahedronGeometry(.16*s,0),Mx(x+(r()-.5)*.3*s,(.44+r()*.16)*s,z+(r()-.5)*.3*s,r(),r(),0),i%2?0x5f8f42:0x79a84f);const f=F[r()*4|0];for(let i=0;i<8;i++)B.geo('misc',new T.IcosahedronGeometry(.07*s,0),Mx(x+(r()-.5)*.42*s,(.58+r()*.16)*s,z+(r()-.5)*.42*s),f);}
function barraca(B,x,z,ry,c,r){const b=Mx(x,0,z,0,ry,0),p=(g,a,m,k,u)=>B.geo(g,a,b.clone().multiply(m),k,u);
 p('timber',caixa(2.6,.1,1.0),Mx(0,.92,.1),0xb07c4e,.8);p('timber',caixa(2.5,.82,.08),Mx(0,.46,.55),0x94663f,.8);for(const s of [-1,1]){p('timber',caixa(.08,.82,.9),Mx(s*1.22,.46,.1),0x94663f,.8);p('timber',caixa(.12,2.75,.12),Mx(s*1.3,1.37,-.55),VIGA2,.8);p('timber',caixa(.12,2.25,.12),Mx(s*1.3,1.12,.62),VIGA2,.8);}
 const tb=new Balde();toldo(tb,0,2.78,.08,3.0,1.75,c);const q=tb.b.misc,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));const ini=(B.b.misc?B.b.misc.c.length:0);B.geo('misc',g,b,0xffffff);B.b.misc.c.splice(ini,q.c.length,...q.c);
 const cs=[0xd9503f,0xe8a13a,0x7fa84a,0x8f5aa0,0xf0d060];for(let k=0;k<4;k++){const cx=-.93+k*.62;p('timber',caixa(.54,.14,.66),Mx(cx,1.03,.12,.12),0xc79a66,.9);for(let i=0;i<9;i++)p('misc',new T.IcosahedronGeometry(.085,1),Mx(cx-.17+(i%3)*.17,1.14+r()*.03,-.08+(i/3|0)*.18),cs[(k+(c&3))%5]);}
 p('timber',caixa(.6,.5,.5),Mx(-1.75,.25,.45,0,.3,0),0xb07c4e,.9);p('timber',caixa(.45,.4,.42),Mx(1.8,.2,.3,0,-.4,0),0xa87246,.9);}
function banco(B,x,z,ry){const b=Mx(x,0,z,0,ry,0),p=(a,m,k)=>B.geo('timber',a,b.clone().multiply(m),k,.9);for(let i=0;i<3;i++)p(caixa(1.7,.07,.16),Mx(0,.48,-.18+i*.18),0xb07c4e);for(let i=0;i<2;i++)p(caixa(1.7,.14,.06),Mx(0,.72+i*.2,-.3-i*.04,-.14),0xb07c4e);for(const s of [-1,1]){p(caixa(.1,.48,.46),Mx(s*.7,.24,0),VIGA);p(caixa(.1,.6,.08),Mx(s*.7,.74,-.34,-.14),VIGA);}}
function mural(B,x,z,ry,r){const b=Mx(x,0,z,0,ry,0),p=(g,a,m,k,u)=>B.geo(g,a,b.clone().multiply(m),k,u);for(const s of [-1,1])p('timber',caixa(.16,2.2,.16),Mx(s*1.05,1.1,0),VIGA,.8);p('timber',caixa(2.2,1.1,.1),Mx(0,1.25,0),0xb07c4e,.7);for(const s of [-1,1])for(let f=0;f<3;f++)p('roof',caixa(2.7,.07,.3),Mx(0,2.36-f*.12,s*(.1+f*.2),s*.6),cor(0xc4553c).multiplyScalar(1-f*.06));for(let i=0;i<7;i++)p('misc',caixa(.3,.38,.02),Mx(-.8+(i%4)*.5+r()*.08,1.48-(i/4|0)*.46,.065,0,0,(r()-.5)*.16),i%3?0xf6ead2:0xe8d3a0);}
function bandeirolas(B,a,b,r){const n=14,cs=[0x5f9a6a,0xf2c14e,0xe8e0cc,0xd0563f];for(const p of [a,b]){B.geo('timber',new T.CylinderGeometry(.07,.09,4.2,7),Mx(p[0],2.1,p[1]),VIGA,.8);B.geo('misc',new T.SphereGeometry(.12,8,6),Mx(p[0],4.25,p[1]),0xd9b45a);}const an=-Math.atan2(b[1]-a[1],b[0]-a[0]);for(let i=0;i<n;i++){const u=(i+.5)/n,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u,y=4.05-Math.sin(u*Math.PI)*.75,w=.36;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-w/2,0,0,0,-.5,0,w/2,0,0,w/2,0,-.005,0,-.5,-.005,-w/2,0,-.005],3));g.computeVertexNormals();B.geo('misc',g,Mx(x,y,z,0,an,0),cs[i%4]);B.geo('misc',caixa(Math.hypot(b[0]-a[0],b[1]-a[1])/n*1.02,.025,.025),Mx(x,y,z,0,an,0),0x5a4636);}}
V.enfeites=function(scene,colliders){const B=new Balde(),r=rs(99);const col=(x,z,q)=>colliders.push({x,z,r:q});
 for(const [x,z,ry,c] of [[17.6,-4.35,0,0xd9a03c],[-17.6,-4.35,0,0x4f8f5a],[17.6,4.35,Math.PI,0x4f8f5a],[-17.6,4.35,Math.PI,0xc4553c]]){barraca(B,x,z,ry,c,r);col(x-.8,z,.7);col(x+.8,z,.7);}
 mural(B,9.9,-3.95,-.5,r);col(9.9,-3.95,.9);
 for(const [x,z,ry] of [[-9.6,-3.9,.6],[9.4,3.9,Math.PI+.6],[-9.4,3.9,Math.PI-.6]]){banco(B,x,z,ry);col(x,z,.6);}
 for(const [x,z] of [[10.7,2.5],[-10.7,2.5],[10.7,-2.5],[-10.7,-2.5],[20.6,-3.4],[-20.6,3.4]]){vaso(B,x,z,r,1.5);col(x,z,.4);}
 for(const [x,z] of [[20.4,4.4],[-20.4,-4.5]]){barril(B,x,z);barril(B,x+.75,z+.1,.85);col(x+.3,z,.75);}
 bandeirolas(B,[14.6,-3.35],[20.9,-3.35],r);bandeirolas(B,[-20.9,3.35],[-14.6,3.35],r);
 const G=new T.Group();G.name='vilaEnfeites';G.userData.noH=1;for(const n of ['timber','misc','roof','stone','glass']){const m=B.malha(n,mat(n));if(m)G.add(m);}scene.add(G);V.enf=G;};

// ---------- fusão: junta malhas paradas de mesmo tipo de material numa só (corta chamadas de desenho) ----------
const tintIni=new T.Color();
V.fundir=function(lista,pai,fora){const B={},rem=[],inv=new T.Matrix4();pai.updateMatrixWorld(true);inv.copy(pai.matrixWorld).invert();const g3=new T.Vector3(),n3=new T.Vector3(),u2=new T.Vector2();
 for(const o of lista){if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.children.length||Array.isArray(o.material)||!o.visible)continue;const m=o.material;if(!m.isMeshStandardMaterial||m.transparent||m.vertexColors||o.userData.dyn||m.userData.anim||(fora&&fora.has(o)))continue;
  const im=m.map&&m.map.image,nm=m.normalMap&&m.normalMap.image,uid=x=>x?(x._vu||(x._vu='i'+(V._n=(V._n||0)+1))):'';const key=[uid(im),uid(nm),m.roughness,m.metalness,m.emissive.getHex()&&m.emissiveIntensity?m.emissive.getHex()+'*'+m.emissiveIntensity:0,m.side,m.flatShading,m.polygonOffset?m.polygonOffsetFactor:0,m.normalScale.x].join('|');
  const q=B[key]||(B[key]={p:[],n:[],u:[],c:[],m,k:0});o.updateMatrixWorld(true);const w=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),nM=new T.Matrix3().getNormalMatrix(w),G=o.geometry.index?o.geometry.toNonIndexed():o.geometry,P=G.attributes.position,N=G.attributes.normal,U=G.attributes.uv;if(!N)continue;const t=m.map||m.normalMap;if(t)t.updateMatrix();
  const esp=w.determinant()<0;for(let i=0;i<P.count;i++){const j=esp?(i-i%3+(2-i%3)):i;g3.fromBufferAttribute(P,j).applyMatrix4(w);n3.fromBufferAttribute(N,j).applyMatrix3(nM).normalize();q.p.push(g3.x,g3.y,g3.z);q.n.push(n3.x,n3.y,n3.z);u2.set(U?U.getX(j):0,U?U.getY(j):0);if(t)u2.applyMatrix3(t.matrix);q.u.push(u2.x,u2.y);q.c.push(m.color.r,m.color.g,m.color.b);}q.k++;rem.push(o);}
 const out=[];for(const k in B){const q=B[k];if(!q.k)continue;const m=q.m.clone();m.color.setRGB(1,1,1);m.vertexColors=true;if(q.m.userData.jrpg&&E.aguaJRPG){m.userData.jrpg=0;E.aguaJRPG(m);}const fix=t=>{if(!t)return t;const c=t.clone();c.repeat.set(1,1);c.offset.set(0,0);c.rotation=0;c.wrapS=c.wrapT=T.RepeatWrapping;c.needsUpdate=true;return c;};m.map=fix(q.m.map);m.normalMap=fix(q.m.normalMap);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.u,2));g.setAttribute('color',new T.Float32BufferAttribute(q.c,3));const me=new T.Mesh(g,m);me.castShadow=me.receiveShadow=true;me.userData.noH=1;me.name='fundida';out.push(me);}
 rem.forEach(o=>o.parent&&o.parent.remove(o));out.forEach(o=>pai.add(o));return{antes:rem.length,depois:out.length};};

// ---------- sol e sombras ----------
// Um mapa de sombra que acompanha o jogador. É redesenhado em quadros alternados: o custo cai pela metade e o atraso não se nota.
V.SOMBRA={lado:34,mapa:2048,cada:8,n:0,t:0};
V.prepararSol=function(r,sun){if(!V.on)return;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;sun.castShadow=true;const s=sun.shadow,q=V.SOMBRA;s.mapSize.set(q.mapa,q.mapa);s.bias=-.0006;s.normalBias=.035;s.radius=2.2;const c=s.camera;c.left=c.bottom=-q.lado;c.right=c.top=q.lado;c.near=1;c.far=120;c.updateProjectionMatrix();};
const chao={PlaneGeometry:1,PlaneBufferGeometry:1,CircleGeometry:1,CircleBufferGeometry:1,RingGeometry:1,RingBufferGeometry:1};
const esc=new T.Vector3();
const PROF=new Map();// folhas: a sombra usa o recorte da textura, não o cartão inteiro
const prof=m=>{let d=PROF.get(m.map);if(!d){d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:Math.max(.35,m.alphaTest),side:T.DoubleSide});PROF.set(m.map,d);}return d;};
V.marcar=function(scene){scene.traverse(o=>{if(!o.isMesh||o.userData.smb)return;o.userData.smb=1;const m=Array.isArray(o.material)?o.material[0]:o.material,g=o.geometry;if(!m||!g)return;o.receiveShadow=!(m.isMeshBasicMaterial||m.isShaderMaterial);
  // a luz ambiente do mapa de reflexo apagava a sombra: fosco recebe pouco, metal continua refletindo
  for(const k of Array.isArray(o.material)?o.material:[m])if(k&&k.isMeshStandardMaterial&&!k.userData.envV){k.userData.envV=1;if(k.metalness<.3)k.envMapIntensity=Math.min(k.envMapIntensity,.22);}
  if(m.isMeshBasicMaterial||m.isShaderMaterial||(m.transparent&&m.opacity<.9)||m.side===T.BackSide||o===E.TERRAIN||chao[g.type]&&!m.alphaTest){o.castShadow=false;return;}
  if(m.alphaTest&&m.map&&!o.isSkinnedMesh&&!o.customDepthMaterial&&!Array.isArray(o.material))o.customDepthMaterial=prof(m);
  if(!g.boundingSphere)g.computeBoundingSphere();o.getWorldScale(esc);const R=g.boundingSphere.radius*esc.x;o.castShadow=o.isInstancedMesh?!(o.count>500&&R<.5)&&!/limite/.test(o.name):R>.07&&R<140;});};
V.tick=function(dt,S,r,scene){if(!V.on)return;const q=V.SOMBRA;/* o cenário não se mexe e os bonecos têm sombra própria: refaz quando o herói anda 2 m ou a cada q.cada quadros */q.n++;if(q.n>=q.cada||q.px==null||Math.hypot(S.pos.x-q.px,S.pos.z-q.pz)>2){q.n=0;q.px=S.pos.x;q.pz=S.pos.z;r.shadowMap.needsUpdate=true;}if(q.cena!==scene)q.cena=null;else{const f=scene.children;for(let i=Math.ceil(f.length/45);i>0&&f.length;i--){q.i=((q.i||0)+1)%f.length;V.marcar(f[q.i]);}}q.t-=dt;if(q.t>0)return;q.t=.9;if(!q.cena){q.cena=scene;V.marcar(scene);}
 // árvore longe do jogador não entra no mapa de sombra
 for(const g of E.VEG||[]){const c=g.userData.c;if(!c)continue;const perto=Math.hypot(c[0]-S.pos.x,c[1]-S.pos.z)<52;if(g.userData.sbP!==perto||g.userData.sbN!==g.children.length){g.userData.sbP=perto;g.userData.sbN=g.children.length;g.traverse(o=>{if(o.isMesh){if(o.userData.sbO==null)o.userData.sbO=o.castShadow;o.castShadow=perto&&o.userData.sbO;}});}}};
// luz da hora: dourada e inclinada de dia, azul de lua à noite. Nunca vem de baixo do chão.
const cDia=new T.Color(0xffe2b4),cPor=new T.Color(0xff9a5c),cNoi=new T.Color(0x8ea6ff),hD=new T.Color(0xb9c8f2),hN=new T.Color(0x5a6cb0),hG=new T.Color(0x8a7058);
V.luz=function(sun,hemi,dir,daylight,dusk,night,dungeon){if(!V.on||dungeon)return;const h=Math.hypot(dir.x,dir.z)||1,y=Math.min(1.25,Math.max(.62,Math.abs(dir.y)*1.15));dir.set(dir.x/h*.8,y,dir.z/h*.8).normalize();
 sun.color.copy(cDia).lerp(cPor,Math.min(1,dusk*1.3)*(1-night*.5)).lerp(cNoi,night*night);sun.intensity=.4*night+1.85*daylight;if(hemi){hemi.color.copy(hD).lerp(cPor,Math.min(1,dusk)*.3).lerp(hN,night);hemi.groundColor.copy(hG);hemi.intensity=.24+.32*daylight;}};
})();
