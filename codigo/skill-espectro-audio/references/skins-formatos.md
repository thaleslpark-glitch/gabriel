# Skins, formatos e controles

## Skins (paletas)
```js
const SKINS = {
  retroVerde: { bg: '#000000', peak: '#a0a0a0', line: '#00ff00',
    grad: v => v < 0.6 ? '#00d000' : v < 0.85 ? '#e0e000' : '#ff2000',      // verde→amarelo→vermelho
    heat: v => `hsl(${120 - v * 120},100%,${15 + v * 45}%)` },
  oriente:    { bg: '#0d0b0a', peak: '#f3e9d2', line: '#d4a017',
    grad: v => v < 0.5 ? '#2e8b57' : v < 0.8 ? '#d4a017' : '#c8102e',       // jade→dourado→carmim
    heat: v => v < 0.5 ? `rgba(200,16,46,${v * 2})` : `rgba(212,160,23,${v})` },
  neon:       { bg: '#05010f', peak: '#ffffff', line: '#00e5ff',
    grad: v => `hsl(${300 - v * 120},100%,60%)`, heat: v => `hsl(${260 - v * 200},100%,${v * 60}%)` },
  fosforo:    { bg: '#020a02', peak: '#b6ffb6', line: '#33ff66',
    grad: v => `rgba(51,255,102,${0.3 + 0.7 * v})`, heat: v => `rgba(51,255,102,${v})` },
};
```
- Retrô: fonte bitmap/monoespaçada pequena, barra de título fina com 3 botões genéricos, borda chanfrada
  (bevel 1 px claro em cima/esquerda, escuro embaixo/direita). **Sem** logo/nome/skin de player existente.
- Oriente: fundo laca, bordas finas douradas, títulos serifados (Georgia/"Noto Serif").
- Glow: `ctx.shadowColor = cor; ctx.shadowBlur = 8` (caro: usar só em poucos elementos ou desenhar em canvas
  pequeno e ampliar).

## Formatos
| Formato | Tamanho interno | Uso |
|---|---|---|
| Retrô | 275×116 (janela clássica pequena) escalada ×2/×3 com `image-rendering: pixelated` | look anos 2000 |
| Tela cheia | `innerWidth×innerHeight·devicePixelRatio` | festa/telão (`requestFullscreen`) |
| Quadrado | 1080×1080 | posts/Stories (com gravação via `canvas.captureStream()` + MediaRecorder) |
| Vertical | 1080×1920 | Stories/Reels/TikTok |
- Na janela retrô o visual ocupa a área interna (descontando título e borda); ampliado, ocupa a janela toda.
- Redimensionar: recalcular bandas/arrays só no resize, nunca por frame.

## Controles (spec)
- ←/→ ou 1..0: modo; S: skin; F: tela cheia; A: auto-troca (N s); +/−: sensibilidade; B: nº de bandas;
  L: escala log/linear; espaço: pausar.
- Fontes: microfone, arquivo (drag&drop → `decodeAudioData` ou `<audio>` + `createMediaElementSource`),
  aba/sistema (`getDisplayMedia`), demo interno (osciladores + ruído + bumbo sintético a 128 BPM).
- Android WebView: precisa `onPermissionRequest` → `request.grant(request.getResources())` e permissão RECORD_AUDIO.
