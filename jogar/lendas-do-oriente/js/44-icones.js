// 19/12/2026 · ÍCONES DE HABILIDADE pintados: emblema cheio, contorno escuro, luz em cima e fundo em pincelada na cor do golpe.
(function(){
const E=window.E=window.E||{};
const hex=c=>[(c>>16)&255,(c>>8)&255,c&255],mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),css=(a,o=1)=>`rgba(${a.map(v=>v|0).join(',')},${o})`;
// cada forma desenha num quadro de 100 x 100 e devolve Path2D prontos para pintar
const P=s=>new Path2D(s),gira=(p,cx,cy,a,s=1,dx=0,dy=0)=>{const q=new Path2D();q.addPath(p,new DOMMatrix().translate(cx+dx,cy+dy).rotate(a).scale(s).translate(-cx,-cy));return q;};
const chama=P('M50 10 C56 28 78 36 78 60 C78 78 66 90 50 90 C34 90 22 78 22 61 C22 48 31 42 33 30 C40 36 42 40 43 46 C49 38 52 26 50 10Z'),miolo=P('M51 46 C55 56 65 60 65 72 C65 81 58 86 50 86 C42 86 36 80 36 72 C36 64 43 62 44 54 C48 58 49 60 50 63 C52 58 52 52 51 46Z');
const cristal=P('M50 8 L64 30 L58 86 L50 94 L42 86 L36 30Z'),raio=P('M60 6 L24 54 L46 54 L36 94 L78 40 L54 40Z'),seta=P('M86 14 L80 44 L71 35 L34 72 L36 82 L24 88 L26 74 L12 76 L18 64 L28 66 L65 29 L56 20Z');
const escudo=P('M50 10 C62 18 74 20 86 20 C86 54 76 78 50 92 C24 78 14 54 14 20 C26 20 38 18 50 10Z'),espada=P('M84 10 L88 14 L82 36 L46 70 L54 78 L48 84 L38 76 L22 92 L12 82 L28 66 L20 56 L26 50 L34 58 L66 20Z');
const garra=P('M30 12 C22 38 24 62 38 88 C32 60 34 38 44 16Z'),lua=P('M64 10 C34 14 20 40 28 64 C34 82 54 92 74 86 C54 80 44 64 46 46 C47 30 54 18 64 10Z');
const pata=[P('M50 48 C64 48 76 62 74 76 C72 88 60 84 50 84 C40 84 28 88 26 76 C24 62 36 48 50 48Z'),P('M22 34 a8 11 -20 1 0 .1 0Z'),P('M39 16 a8 12 -6 1 0 .1 0Z'),P('M61 16 a8 12 6 1 0 .1 0Z'),P('M78 34 a8 11 20 1 0 .1 0Z')];
const lobo=P('M14 12 L34 28 C44 24 56 24 66 28 L86 12 L84 46 C82 60 70 66 62 82 L50 92 L38 82 C30 66 18 60 16 46Z'),urso=P('M24 14 C34 12 38 18 40 24 C46 22 54 22 60 24 C62 18 66 12 76 14 C88 18 86 32 80 36 C88 62 72 88 50 88 C28 88 12 62 20 36 C14 32 12 18 24 14Z'),olhos=P('M30 48 L44 54 L34 58Z M70 48 L56 54 L66 58Z');
const asa=P('M10 72 C14 34 46 12 90 12 C84 22 78 26 72 28 C78 30 80 32 82 34 C74 42 66 44 58 44 C62 48 64 50 66 54 C56 60 48 60 42 58 C42 64 44 66 44 70 C32 72 20 70 10 88Z'),cobra=P('M70 12 C84 12 92 22 88 32 L74 34 C70 28 60 28 56 34 C50 44 78 50 76 70 C74 88 46 94 22 84 C14 80 12 72 18 68 C32 76 52 78 56 68 C58 58 32 54 34 34 C36 18 54 10 70 12Z');
const sol=(()=>{let d='';for(let i=0;i<24;i++){const a=i*Math.PI/12,r=i%2?27:44;d+=(i?'L':'M')+(50+Math.cos(a)*r)+' '+(50+Math.sin(a)*r);}return P(d+'Z');})(),disco=r=>P(`M${50-r} 50 a${r} ${r} 0 1 0 ${2*r} 0 a${r} ${r} 0 1 0 ${-2*r} 0Z`);
const cometa=P('M88 6 C70 20 62 26 56 34 C48 30 34 34 26 44 C12 60 18 80 32 88 C48 94 66 88 70 70 C72 62 70 54 66 48 C76 34 82 22 88 6Z'),espinho=P('M8 88 L20 48 L30 74 L46 12 L60 70 L72 36 L92 88Z'),folha=P('M50 8 C80 28 82 60 50 92 C18 60 20 28 50 8Z');
const cruz=P('M38 12 H62 V38 H88 V62 H62 V88 H38 V62 H12 V38 H38Z'),mandibula=P('M10 50 C14 20 86 20 90 50 L80 46 L74 60 L66 44 L58 60 L50 44 L42 60 L34 44 L26 60 L20 46Z'),punho=P('M26 34 C26 24 38 22 40 30 C40 20 54 18 56 28 C58 20 70 22 70 32 C74 28 82 30 82 40 L80 66 C76 84 64 90 50 90 C34 90 24 80 20 62 C18 50 22 46 30 48Z');
const onda=k=>P(`M${26+k*14} ${30-k*9} C${44+k*15} ${42-k*4} ${44+k*15} ${58+k*4} ${26+k*14} ${70+k*9} L${34+k*14} ${76+k*8} C${58+k*15} ${60+k*4} ${58+k*15} ${40-k*4} ${34+k*14} ${24-k*8}Z`),espiral=P('M50 50 C50 42 62 42 62 52 C62 66 40 68 36 52 C32 32 58 24 72 38 C90 58 70 88 44 84 C62 94 94 78 88 46 C80 14 32 8 20 42 C12 72 46 90 60 70 C70 54 50 40 50 50Z');
const mira=P('M50 8 V30 M50 70 V92 M8 50 H30 M70 50 H92');
const estrela=(()=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?19:45;d+=(i?'L':'M')+(50+Math.cos(a)*r)+' '+(52+Math.sin(a)*r);}return P(d+'Z');})(),elo=a=>{const q=new Path2D();q.addPath(P('M36 24 h28 a26 26 0 0 1 0 52 h-28 a26 26 0 0 1 0 -52Z'),new DOMMatrix().translate(50,50).rotate(45).translate(a,0).scale(.46,.42).translate(-50,-50));q.addPath(P('M38 60 h24 a10 10 0 0 0 0 -20 h-24 a10 10 0 0 0 0 20Z'),new DOMMatrix().translate(50,50).rotate(45).translate(a,0).scale(.46,.42).translate(-50,-50));return q;};
const coroa=P('M12 30 L32 50 L50 18 L68 50 L88 30 L80 82 H20Z');
function formas(x,ty){const n=x.n.toLowerCase(),t=r=>r.test(n);
 if(t(/estrela/))return[[-24,16,.42],[24,-20,.46],[4,4,.78]].map(d=>gira(estrela,50,50,d[0],d[2],d[0],d[1]));if(t(/celestial/))return[sol,gira(estrela,50,52,0,.5)];if(t(/lua$/))return[lua];if(t(/cristal/))return[gira(cristal,50,50,-24,.72,-20,8),gira(cristal,50,50,24,.72,20,8),cristal];if(t(/corrente d|correntes/)&&!t(/raio/))return[elo(-27),elo(27),elo(0)];if(t(/manada/))return pata;
 if(t(/apocalipse|meteoro|cometa/))return t(/apoc/)?[gira(cometa,50,50,0,.62,18,-16),gira(cometa,50,50,0,.7,-14,12)]:[cometa];
 if(t(/solar|sol |aurora|luz/))return[sol,disco(17)];
 if(t(/chamas?|fogo|brasa|incend|inferno|vulc/))return[chama,miolo];
 if(t(/rel[âa]mp|raio|trov|el[ée]tr/))return[raio];
 if(t(/gelo|glacial|nevasca|congel|inverno|frio/))return t(/campo|nova|tempest/)?[0,60,120].map(a=>gira(cristal,50,50,a,.98)):[gira(cristal,50,50,40,.95),gira(cristal,50,50,40,.45,-22,-6)];
 if(t(/urso/))return[urso,olhos];if(t(/lobo|matilha|pantera|fera/))return[lobo,olhos];
 if(t(/tigre|salto|bote/))return pata;if(t(/serpente|veneno|cobra|v[ií]bora/))return[cobra];if(t(/falc|[áa]guia|asa|revoada|pena|voo/))return[asa];
 if(t(/le[ãa]o|rugido|grito|brado|provoca/))return[0,1,2].map(onda);if(t(/garra|selvagem|dilacer/))return[-14,0,14].map(d=>gira(garra,50,50,24,1.02,d*1.5,0));
 if(t(/escudo|muralha|bast|guarda|prote|defes|fortal/))return[escudo,gira(escudo,50,50,0,.55)];if(t(/tit|f[úu]ria|for[çc]a|punho|vigor|impacto|terremoto/))return[punho];
 if(t(/terra|presa|espinh|rocha|fissura/))return[espinho];if(t(/armadilha|la[çc]o/))return[mandibula,gira(mandibula,50,50,180,1,0,4)];
 if(t(/mira|olho|foco|marca/))return[disco(30),disco(12)];if(t(/chuva|saraiv/))return[[-22,-8],[2,10],[22,-12]].map(d=>gira(seta,50,50,90,.62,d[0],d[1]));
 if(t(/triplo|m[úu]ltipl|leque/))return[-26,0,26].map(a=>gira(seta,30,78,a,.86,-4,4));if(t(/tiro|flecha|disparo|arco|seta/))return[seta];
 if(t(/redemoinho|girat|ciclone|v[óo]rtice|turbilh/)||x.k==='spin')return[espiral];if(t(/passo|et[ée]re|portal|teleport|sombra/))return[espiral];
 if(t(/corte|l[âa]mina|espada|golpe|estocada|executa/))return[gira(lua,50,50,200,1.05),gira(espada,50,50,0,.9)];
 return({summon:pata,buff:[coroa],final:[coroa],suprema:[sol,coroa],controle:[espiral],heal:[cruz],move:[asa],line:[espinho],trap:[mandibula,gira(mandibula,50,50,180,1,0,4)],chain:[raio],melee:[gira(lua,50,50,200,1.05),gira(espada,50,50,0,.9)],proj:[seta],area:[folha,gira(folha,50,50,60),gira(folha,50,50,120)]})[ty]||[disco(26)];}
E.iconeJRPG=function(x,ty){const S=128,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),C=hex(x.cor||0xd8b24a),esc=mix(C,[24,8,30],.78),med=mix(C,[40,12,40],.42),cla=mix(C,[255,255,255],.45);let h=0;for(const q of x.n)h=(h*31+q.charCodeAt(0))%99991;const R=()=>(h=(h*16807+7)%2147483647)/2147483647;
 // fundo em pinceladas que giram em torno do emblema
 const f=g.createRadialGradient(S*.46,S*.38,4,S/2,S/2,S*.74);f.addColorStop(0,css(med));f.addColorStop(.6,css(esc));f.addColorStop(1,css(mix(esc,[0,0,0],.5)));g.fillStyle=f;g.fillRect(0,0,S,S);
 for(let i=0;i<34;i++){const a=R()*6.283,r=26+R()*52,l=.35+R()*.7;g.strokeStyle=css(R()<.5?mix(med,C,.5):esc,.16+R()*.2);g.lineWidth=3+R()*8;g.lineCap='round';g.beginPath();g.arc(S/2,S/2,r,a,a+l);g.stroke();}
 const ha=g.createRadialGradient(S/2,S/2,6,S/2,S/2,54);ha.addColorStop(0,css(cla,.55));ha.addColorStop(1,css(C,0));g.fillStyle=ha;g.fillRect(0,0,S,S);
 const L=formas(x,ty);g.save();g.translate(S/2,S/2);g.scale(.92,.92);g.translate(-50,-50);g.lineJoin='round';
 g.save();g.translate(2.5,4);g.fillStyle='rgba(0,0,0,.45)';L.forEach(p=>g.fill(p));g.restore();
 L.forEach((p,i)=>{const miolo2=i&&(L[0]===chama||L[0]===sol||L[0]===escudo||L[1]===olhos||L[0]===lobo||L[0]===urso);g.strokeStyle=css(mix(esc,[0,0,0],.45));g.lineWidth=miolo2?3:8;g.stroke(p);
  const gr=g.createLinearGradient(30,8,66,94);if(p===olhos){g.fillStyle='#fff6c0';g.shadowColor='#ffe08a';g.shadowBlur=8;g.fill(p);g.shadowBlur=0;return;}
  if(miolo2){gr.addColorStop(0,'#fffdf0');gr.addColorStop(1,css(cla));}else{gr.addColorStop(0,css(mix(C,[255,255,255],.80)));gr.addColorStop(.42,css(mix(C,[255,255,255],.22)));gr.addColorStop(1,css(mix(C,[40,0,50],.40)));}g.fillStyle=gr;g.fill(p);
  // lasca de luz na borda de cima, recortada dentro da forma
  g.save();g.clip(p);g.translate(2.6,3.4);g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=2.6;g.stroke(p);g.restore();});
 g.restore();for(let i=0;i<7;i++){const a=R()*6.283,r=36+R()*20,X=S/2+Math.cos(a)*r,Y=S/2+Math.sin(a)*r,t=1.5+R()*3;g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.moveTo(X,Y-t*2);g.quadraticCurveTo(X,Y,X+t*2,Y);g.quadraticCurveTo(X,Y,X,Y+t*2);g.quadraticCurveTo(X,Y,X-t*2,Y);g.quadraticCurveTo(X,Y,X,Y-t*2);g.fill();}
 // moldura de ouro
 const ou=g.createLinearGradient(0,0,S,S);for(const [k,v] of [[0,'#fff2b8'],[.3,'#d99a34'],[.55,'#ffe596'],[1,'#8a4f16']])ou.addColorStop(k,v);g.strokeStyle='#3a0a0a';g.lineWidth=12;g.strokeRect(2,2,S-4,S-4);g.strokeStyle=ty==='final'||ty==='suprema'?'#ffe27a':ou;g.lineWidth=5;g.strokeRect(5,5,S-10,S-10);g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1.5;g.strokeRect(9,9,S-18,S-18);
 return c.toDataURL();};
})();
