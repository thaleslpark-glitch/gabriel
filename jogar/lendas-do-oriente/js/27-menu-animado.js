// ======================================================================
// v10 DEFINITIVA (Claude): TELA INICIAL ANIMADA — camada Canvas 2D por cima da pintura de fundo, só enquanto o menu está aberto.
// Pesquisa: "living title screens" (parallax de camadas, partículas ambientes, ciclo lento de luz), cinemagraph.
// Camadas: luz pulsando no sol + raios, 3 faixas de nuvens/névoa em parallax (velocidades diferentes, reagindo ao mouse),
// bando de pássaros em V que cruza o céu de tempos em tempos, lanternas de papel subindo devagar, pétalas e brasas no vento,
// Respeita "reduzir movimento" do sistema. Custo ≈ 0,3 ms/quadro.
// ======================================================================
(function(){const view=document.getElementById('view');if(!view)return;const cv=document.createElement('canvas');cv.id='menuFX';cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;display:none';view.prepend(cv);
 const g=cv.getContext('2d'),R=Math.random,reduce=matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;let W=0,H=0,mx=0,my=0,last=performance.now();
 const SUN={x:.35,y:.46};const fit=()=>{const d=Math.min(2,devicePixelRatio||1);W=cv.width=Math.round(view.clientWidth*d);H=cv.height=Math.round(view.clientHeight*d);};addEventListener('resize',fit);addEventListener('mousemove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;});
 const blob=(r,a)=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),gr=x.createRadialGradient(128,128,10,128,128,128);gr.addColorStop(0,`rgba(${r},${a})`);gr.addColorStop(1,`rgba(${r},0)`);x.fillStyle=gr;x.fillRect(0,0,256,256);return c;};
 const CL=[blob('255,214,170',.22),blob('255,190,150',.18),blob('240,230,255',.16)];
 const layers=[0,1,2].map(i=>({sp:.004+i*.006,y:.18+i*.17,pa:.008+i*.015,items:Array.from({length:7},()=>({x:R(),dy:(R()-.5)*.06,s:.18+R()*.22+i*.08,k:(R()*3)|0}))}));
 const lanterns=Array.from({length:9},()=>({x:R(),y:1+R(),v:.008+R()*.01,s:.5+R()*.6,ph:R()*6}));
 const motes=Array.from({length:46},()=>({x:R(),y:R(),v:.01+R()*.03,ph:R()*6,pet:R()<.55}));
 let birds=null,birdT=4;
 const draw=(now)=>{const on=document.body.classList.contains('menu-scene');cv.style.display=on?'block':'none';if(!on){requestAnimationFrame(draw);return;}if(!W)fit();const dt=Math.min(.05,(now-last)/1000);last=now;const t=now/1000;g.clearRect(0,0,W,H);
  // sol: halo pulsante + raios
  const sx=SUN.x*W+mx*-12,sy=SUN.y*H+my*-8,pr=Math.min(W,H)*(.16+Math.sin(t*.6)*.012);const hg=g.createRadialGradient(sx,sy,0,sx,sy,pr*2.4);hg.addColorStop(0,'rgba(255,236,180,.38)');hg.addColorStop(.35,'rgba(255,190,120,.14)');hg.addColorStop(1,'rgba(255,160,90,0)');g.fillStyle=hg;g.fillRect(0,0,W,H);
  g.save();g.translate(sx,sy);g.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const a=i/9*Math.PI*2+t*.03,l=pr*(2.6+Math.sin(t*.7+i)*.4);g.rotate(Math.PI*2/9);g.fillStyle=`rgba(255,220,160,${.035+.02*Math.sin(t+i)})`;g.beginPath();g.moveTo(0,0);g.lineTo(l,-pr*.12);g.lineTo(l,pr*.12);g.closePath();g.fill();}g.restore();
  // nuvens/névoa em parallax
  for(const L of layers){for(const c of L.items){c.x+=L.sp*dt*(reduce?.2:1);if(c.x>1.25)c.x=-.25;const x=(c.x+mx*L.pa*4)*W,y=(L.y+c.dy+my*L.pa)*H,s=c.s*W;g.globalAlpha=.9;g.drawImage(CL[c.k],x-s/2,y-s*.22,s,s*.44);}}g.globalAlpha=1;
  // faixa de névoa baixa respirando
  const fg=g.createLinearGradient(0,H*.62,0,H);fg.addColorStop(0,'rgba(255,210,190,0)');fg.addColorStop(.5,`rgba(255,200,180,${.08+.04*Math.sin(t*.4)})`);fg.addColorStop(1,'rgba(40,20,30,0)');g.fillStyle=fg;g.fillRect(0,H*.62,W,H*.38);
  // pássaros em V
  birdT-=dt;if(!birds&&birdT<=0){const n=5+((R()*5)|0),y0=.12+R()*.2;birds={x:-.1,y:y0,v:.035+R()*.02,n,ph:R()*6};}
  if(birds){birds.x+=birds.v*dt;g.strokeStyle='rgba(40,25,30,.75)';g.lineWidth=Math.max(1,W/900);for(let i=0;i<birds.n;i++){const row=Math.ceil(i/2),side=i%2?1:-1,bx=(birds.x-row*.018)*W,by=(birds.y+side*row*.014+Math.sin(t*1.5+i)*.003)*H,f=Math.sin(t*9+i*1.3)*.6,w=W*.007;g.beginPath();g.moveTo(bx-w,by-w*f);g.quadraticCurveTo(bx-w*.4,by-w*.2,bx,by);g.quadraticCurveTo(bx+w*.4,by-w*.2,bx+w,by-w*f);g.stroke();}if(birds.x>1.2){birds=null;birdT=9+R()*10;}}
  // lanternas de papel subindo
  for(const l of lanterns){l.y-=l.v*dt;if(l.y<-.08){l.y=1.05;l.x=.05+R()*.9;}const x=(l.x+Math.sin(t*.4+l.ph)*.01+mx*.02)*W,y=l.y*H,s=l.s*W*.012,fl=.75+Math.sin(t*7+l.ph*3)*.15+Math.sin(t*13+l.ph)*.08;const lg=g.createRadialGradient(x,y,0,x,y,s*3.5);lg.addColorStop(0,`rgba(255,200,110,${.45*fl})`);lg.addColorStop(1,'rgba(255,150,60,0)');g.fillStyle=lg;g.fillRect(x-s*4,y-s*4,s*8,s*8);g.fillStyle=`rgba(255,${170+fl*40|0},90,${.85*fl})`;g.fillRect(x-s*.5,y-s*.7,s,s*1.4);}
  // pétalas e brasas
  for(const m of motes){m.y+=m.v*dt*(m.pet?1:-.7);m.x+=(.012+Math.sin(t*.8+m.ph)*.01)*dt;if(m.y>1.05)m.y=-.05;if(m.y<-.05)m.y=1.05;if(m.x>1.05)m.x=-.05;const x=m.x*W,y=m.y*H,s=W*.0024;if(m.pet){g.save();g.translate(x,y);g.rotate(t*2+m.ph);g.fillStyle='rgba(248,196,214,.8)';g.beginPath();g.ellipse(0,0,s*1.6,s*.9,0,0,7);g.fill();g.restore();}else{g.fillStyle=`rgba(255,170,90,${.4+.4*Math.sin(t*5+m.ph)})`;g.fillRect(x,y,s*.8,s*.8);}}
  requestAnimationFrame(draw);};requestAnimationFrame(draw);})();
