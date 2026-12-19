# Receitas dos modos (Canvas 2D)

Convenções: `ctx` = 2D context, `W,H` = tamanho interno, `F` = Frame da análise
(`F.bands` 0..1, `F.peaks` 0..1, `F.wave` −1..1 mono, `F.waveL/F.waveR`, `F.db` dB por bin, `F.bass` 0..1,
`F.beat` bool, `F.beatEnv` 0..1, `F.t` segundos), `pal` = skin (ver skins-formatos.md).

## 1. Barras clássicas com picos que caem
```js
const n = F.bands.length, bw = W / n, seg = 3, gap = 1;               // segmentos tipo LED
ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, W, H);
for (let i = 0; i < n; i++) {
  const h = Math.round(F.bands[i] * H / seg) * seg, x = i * bw;
  for (let y = 0; y < h; y += seg) {
    ctx.fillStyle = pal.grad(y / H);                                 // verde→amarelo→vermelho por altura
    ctx.fillRect(x + gap, H - y - seg + 1, bw - 2 * gap, seg - 1);
  }
  ctx.fillStyle = pal.peak; ctx.fillRect(x + gap, H - F.peaks[i] * H - 2, bw - 2 * gap, 2);
}
```
## 2. Barras espelhadas
Mesmo cálculo, desenhar de `H/2` para cima e para baixo (ou graves no centro e agudos nas bordas, esquerda = L,
direita = R). Reflexo: segunda metade com `globalAlpha = 0.3`.

## 3. Osciloscópio linha
```js
ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, W, H);
ctx.strokeStyle = pal.line; ctx.lineWidth = 1.5; ctx.beginPath();
// trigger: achar cruzamento por zero subindo para a onda ficar parada
let s = 0; for (let k = 1; k < F.wave.length / 2; k++) if (F.wave[k - 1] < 0 && F.wave[k] >= 0) { s = k; break; }
const N = F.wave.length / 2;
for (let k = 0; k < N; k++) { const x = k / N * W, y = H / 2 - F.wave[s + k] * H * 0.45;
  k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
ctx.stroke();
```
## 4. Osciloscópio pontos / fósforo (persistência)
Não limpar a tela: `ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0,0,W,H)` (rastro), pontos com
`globalCompositeOperation = 'lighter'` e `shadowBlur = 6`, cor verde fósforo `#33ff66`.

## 5. Bola pulsante
Raio base `r = minDim·(0.18 + 0.25·F.bass + 0.1·F.beatEnv)`; contorno: para cada ângulo θ (n = nº de bandas,
espelhado para fechar), `r(θ) = r + F.bands[i]·r·0.6`; preencher com gradiente radial e um brilho (`shadowBlur`).

## 6. Espectro radial / flor
Barras partindo do círculo central para fora; `ctx.rotate(F.t·0.2)`; simetria 2/4/6 pétalas repetindo as bandas;
`lineCap = 'round'`; cor por ângulo `hsl(θ·180/π + F.t·20, 90%, 60%)` ou paleta da skin.

## 7. Espectrograma cascata (waterfall)
```js
// rolar a imagem 1 px para a esquerda e desenhar a coluna nova à direita
ctx.drawImage(canvas, -1, 0);                       // (ou usar dois canvases para não ler do próprio)
for (let y = 0; y < H; y++) {
  const f = fMin * Math.pow(fMax / fMin, 1 - y / H);            // eixo log vertical
  const k = Math.round(f * fftSize / fs);
  const v = Math.min(1, Math.max(0, (F.db[k] + 100) / 80));
  ctx.fillStyle = pal.heat(v); ctx.fillRect(W - 1, y, 1, 1);
}
```
Mais rápido: `ImageData` de 1×H reutilizado + `putImageData`. "3D waterfall" = linhas empilhadas com deslocamento
diagonal (cada frame é uma linha deslocada para cima/direita).

## 8. Lissajous XY / vectorscope
`x = (L − R)·k`, `y = (L + R)·k` (rotação 45°: mono = linha vertical) ou X=L, Y=R clássico. Pontos com persistência
(modo 4). Correlação de fase `Σ L·R / sqrt(ΣL²·ΣR²)` como barrinha −1..+1.

## 9. Túnel de feedback (MilkDrop-like)
```js
// fb = canvas offscreen com o frame anterior
fctx.save();
fctx.globalAlpha = 0.92;                               // decaimento
fctx.translate(W / 2, H / 2);
fctx.rotate(0.01 + 0.03 * F.beatEnv);                  // rotação
const z = 1.03 + 0.05 * F.bass; fctx.scale(z, z);      // zoom para dentro
fctx.drawImage(fb, -W / 2, -H / 2);
fctx.restore();
// desenha a "semente" do frame atual (onda circular colorida) por cima
drawWaveRing(fctx, F); ctx.drawImage(fb, 0, 0);
```
Variações: deslocar o centro com seno, inverter cores no beat (`filter = 'hue-rotate(…)'`), espelhar quadrantes.
Para versão pesada/4K: WebGL com 2 framebuffers (ping-pong) e shader de warp — ver butterchurn em open-source.md.

## 10. Partículas / campo de estrelas no beat
Pool fixo de ~400 estrelas `{x,y,z}`; `z -= speed·dt` com `speed = base + 8·F.beatEnv`; projeção `sx = x/z·W/2`;
rastro com fade; no beat, explosão de partículas a partir do centro com cor da banda mais forte.

## 11. Barras 3D em perspectiva
Cada barra = 3 faces (frente, topo, lado) com cores clareadas/escurecidas; posição projetada com ponto de fuga;
fileiras do passado (histórico de N frames) ao fundo = "cidade" que anda. Desenhar de trás para frente (pintor).

## 12. Anéis concêntricos por banda
Anel i com raio fixo `r_i`, espessura/brilho por `F.bands[i]`, opcional rotação alternada; graves no centro.

## Extras
- **Ondas de água**: grade de alturas com equação da onda (dois buffers), gotas no beat; renderizar como relevo.
- **Matriz de LEDs**: grade 32×16 de círculos acesos por nível (versão "hardware" das barras).
- **Mandala**: radial com simetria 8–12 e espelhamento por `ctx.scale(1,-1)`.

## Auto-troca e transições
Trocar de modo a cada N s (tecla A) ou em beats fortes; crossfade desenhando os dois modos em canvases separados
com `globalAlpha` por 0,5 s.
