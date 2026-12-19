---
name: espectro-audio
description: Use quando a pessoa pedir visualizador de áudio, analisador de espectro, "barras que pulam com a música", osciloscópio, espectrograma, waterfall, vectorscope/Lissajous, efeitos psicodélicos estilo MilkDrop, visual "player retrô dos anos 2000", detecção de batida, skins/paletas de visualizador — em HTML (Web Audio AnalyserNode + Canvas/WebGL), JUCE (VST3 com Component+Timer) ou Android WebView; e também quando precisar COMPARAR o som do synth com uma referência por espectrograma em Python (numpy/scipy/librosa/matplotlib). Gatilhos: "espectro", "visualizador", "analyzer", "FFT", "espectrograma", "barras", "osciloscópio", "Lissajous", "túnel", "picos que caem", "beat", "comparar espectro", "soa parecido?", "Espectro" (projeto).
---

# Espectro de áudio: visualizadores retrô e comparação de som

Projeto de exemplo ( 12+ modos, skins Retrô Verde/Oriente/Neon/Fósforo, formatos 275x116,
tela cheia, quadrado, vertical). Estética retrô **genérica** — nunca nome, logo ou skin do Winamp.

## Pipeline padrão (HTML)
```
fonte (mic | arquivo | aba/sistema getDisplayMedia | demo interno)
  → GainNode (sensibilidade) → ChannelSplitter → AnalyserNode L / AnalyserNode R (+ um mono)
  → requestAnimationFrame: getFloatFrequencyData / getFloatTimeDomainData
  → bandas log + picos com queda + beat → desenha o modo atual no <canvas>
```
- `fftSize` 2048 (padrão, 1024 bins) para barras; 4096–8192 para espectrograma com graves definidos;
  `smoothingTimeConstant` 0.5–0.8 (padrão 0.8); `minDecibels` −90…−100, `maxDecibels` −10…−30.
- Desenhar em resolução interna fixa (ex. 275x116 ×N) e escalar com `image-rendering: pixelated` para o look retrô.
- Desacoplar: **análise** (1x por frame) → struct `Frame {bands[], peaks[], wave[], waveL[], waveR[], beat, bass}`
  → **modos** só desenham a partir dela. Assim, trocar de modo/skin é barato e o mesmo código serve ao JUCE.

## Regras
1. Bandas **logarítmicas** (oitava/terço de oitava), nunca bins lineares direto (os graves ficam espremidos).
2. Picos: segurar 300–600 ms e cair com aceleração (gravidade) — é o "jeito retrô".
3. Barras retrô: amplitude em dB normalizada (−90..−20 dB → 0..1) e quantizada em segmentos (LEDs).
4. Beat: energia dos graves vs. média móvel (~1 s) com limiar e tempo morto (~250 ms).
5. Desempenho: 60 fps com Canvas 2D para quase tudo; WebGL só para túnel/feedback pesado ou tela 4K.
   Reaproveitar arrays (`Float32Array` pré-alocados), nada de alocar por frame.
6. Áudio de aba/sistema: `getDisplayMedia({audio:true, video:true})` (Chrome exige vídeo; descarte a trilha de
   vídeo); mic: `getUserMedia({audio:{echoCancellation:false, noiseSuppression:false, autoGainControl:false}})`.

## Referências (leia só o necessário)
| Assunto | Arquivo |
|---|---|
| AnalyserNode/FFT, janelas, dB, bandas log, picos com queda, escalas, beat | `references/analise-fft.md` |
| Receitas dos 12+ modos (código Canvas) | `references/modos.md` |
| Skins/paletas, formatos (275x116, tela cheia, quadrado, vertical), controles | `references/skins-formatos.md` |
| Python: comparar synth × referência (espectrogramas, diferença, métricas) e como ler a imagem | `references/comparar-python.md` + script `references/comparar_espectro.py` |
| JUCE: visualizador em Component + Timer, FIFO lock-free áudio→UI | `references/juce-visualizador.md` |
| Projetos open-source de referência (links verificados) | `references/open-source.md` |

## Comparar som (atalho)
```bash
pip install numpy scipy matplotlib soundfile   # librosa opcional
python3 ~/.claude/skills/espectro-audio/references/comparar_espectro.py referencia.wav synth.wav -o comparacao.png
```
Depois **leia a imagem** (Read no PNG) seguindo o roteiro de `references/comparar-python.md` e transforme o que viu
em ajustes concretos de parâmetro (cutoff, ressonância, detune, envelope, feedback do delay).

## Skills relacionadas
`dsp-synth` (o synth que gera o som), `dataviz` (gráficos estáticos legíveis), `threejs-*` (modo 3D em WebGL),
`juce-dev:*` (projeto do VST), `example-skills:webapp-testing` (testar o HTML).
