# Web Audio: AudioWorklet × nós nativos

## Quando usar cada um
| Necessidade | Nó nativo | AudioWorklet |
|---|---|---|
| Oscilador simples sem aliasing | `OscillatorNode` (já é band-limited) | — |
| Supersaw 8 vozes com fase aleatória/spread | caro (muitos nós), sem controle de fase | **sim** |
| Filtro com cutoff modulado por amostra | `BiquadFilterNode` (zipper/instável com mod rápida) | **SVF ZDF** |
| Ganho, pan, mix | `GainNode`, `StereoPannerNode` | — |
| Delay simples | `DelayNode` (fracionário, `delayTime` a-rate) | — |
| Delay com feedback curto, pitch no loop, saturação no loop | ciclo com DelayNode tem mínimo de 128 amostras | **sim** |
| Convolução (reverb por IR) | `ConvolverNode` (ótimo, roda em thread nativa) | — |
| Distorção | `WaveShaperNode` com `oversample='4x'` | ou no worklet |
| Análise/FFT para tela | `AnalyserNode` | — |
| Envelopes | `AudioParam.setTargetAtTime`/rampas | ou no worklet (ADSR por voz) |

Regra prática: **voz inteira + Super Delay dentro de um único AudioWorklet** (DSP espelhado do C++), e nós nativos
para o resto (reverb por convolução ou FDN no worklet, analyser, master gain). Ciclos de feedback entre nós
nativos ganham obrigatoriamente ≥ 1 bloco (128 amostras ≈ 2,7 ms a 48 kHz) de atraso.

## Esqueleto de worklet
```js
// synth-processor.js
class SynthProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'flt_cutoff', defaultValue: 8000, minValue: 20, maxValue: 20000, automationRate: 'k-rate' },
      { name: 'flt_res',    defaultValue: 0.2,  minValue: 0,  maxValue: 1,     automationRate: 'k-rate' },
    ];
  }
  constructor() {
    super();
    this.fs = sampleRate;                       // global do AudioWorkletGlobalScope
    this.voices = [];                           // pré-aloque tudo aqui
    this.port.onmessage = (e) => {              // notas e parâmetros discretos via mensagens
      const m = e.data;
      if (m.type === 'noteOn') this.noteOn(m.note, m.vel);
      else if (m.type === 'noteOff') this.noteOff(m.note);
    };
  }
  process(inputs, outputs, params) {
    const out = outputs[0], L = out[0], R = out[1] ?? out[0];
    const cutoff = params.flt_cutoff[0];         // k-rate: 1 valor por bloco (a-rate: length 128)
    for (let n = 0; n < L.length; n++) { /* soma vozes, filtro, fx */ L[n] = 0; R[n] = 0; }
    return true;                                // manter vivo
  }
}
registerProcessor('oriente-synth', SynthProcessor);
```
```js
// página
const ctx = new AudioContext({ latencyHint: 'interactive' });
await ctx.audioWorklet.addModule('synth-processor.js');  // em HTML único: Blob URL do código
const node = new AudioWorkletNode(ctx, 'oriente-synth', { numberOfInputs: 0, outputChannelCount: [2] });
node.connect(ctx.destination);
node.parameters.get('flt_cutoff').setTargetAtTime(1200, ctx.currentTime, 0.02);
node.port.postMessage({ type: 'noteOn', note: 60, vel: 0.8 });
```
- **HTML único (entrega `oriente-synth.html`)**: guarde o código do worklet num `<script type="text/worklet">`
  e carregue com `URL.createObjectURL(new Blob([code], {type: 'application/javascript'}))`.
- `AudioContext` só inicia após gesto do usuário (`ctx.resume()` no primeiro clique/tecla).
- No `process()`: nada de `new`, closures, arrays temporários, `console.log` — o GC causa estalos.
- Bloco é sempre 128 amostras (render quantum) hoje; não dependa disso, use `L.length`.
- Offline (testes): `new OfflineAudioContext(2, fs*seg, fs)` + mesmo worklet → `startRendering()` → WAV para
  comparar espectro (skill `espectro-audio`).
- Android WebView: worklet funciona em WebView/Chrome modernos; latência maior — usar `latencyHint: 'interactive'`.
