---
name: dsp-synth
description: Use quando a pessoa pedir para criar, consertar ou melhorar um sintetizador, efeito de áudio ou plugin (VST3/AU/Standalone em JUCE C++ ou HTML com Web Audio/AudioWorklet) — osciladores sem aliasing (PolyBLEP, wavetable, supersaw/unison), filtros (SVF ZDF Simper, ladder), envelopes ADSR, LFO, matriz de modulação, delays (buffer circular, interpolação, delay de fita, pitch-shifter no loop, ping-pong, ducking), chorus, reverb, polifonia/voice stealing/glide/MPE, APVTS/presets/CMake/GitHub Actions/pluginval, ou "recriar o som" de um plugin comercial medindo de fora. Gatilhos: "oscilador", "aliasing", "filtro", "ressonância", "delay", "eco", "super delay", "pitch no delay", "chorus", "reverb", "ADSR", "LFO", "supersaw", "unison", "detune", "polifonia", "JUCE", "AudioWorklet", "Oriente Synth", "soa igual ao", "plugin VST".
---

# DSP para sintetizadores e efeitos (JUCE C++ e Web Audio)

Projeto de exemplo. Os nomes de parâmetros devem ser **iguais** no HTML e no JUCE.

## Regras de ouro
1. **Nada de aliasing**: nunca use saw/square "ingênuos" (`2*t-1`, `t<pw?1:-1`). Use PolyBLEP/PolyBLAMP
   (barato) ou wavetable com mipmaps (rico). Distorção/saturação → oversampling 2–4x.
2. **Filtros ZDF/TPT** (Simper/Zavalishin): estáveis com modulação rápida de cutoff, sem "explodir".
   Evite biquad RBJ quando o cutoff é modulado por envelope/LFO a cada amostra.
3. **Nada de zipper noise**: todo parâmetro contínuo passa por smoothing (rampa linear 10–50 ms ou one-pole).
4. **Thread de áudio sagrada**: sem `new`/`malloc`, locks, I/O, `std::string`, logs dentro de `processBlock`
   ou `process()` do worklet. Pré-aloque tudo em `prepareToPlay`/construtor.
5. **Denormais**: `juce::ScopedNoDenormals` no início do `processBlock`; em JS, somar `1e-20`/zerar estados < 1e-15
   em feedbacks longos (reverb, delay) e no fim de release.
6. **Tudo depende do sample rate**: coeficientes recalculados em `prepareToPlay` (44.1/48/96 kHz).
7. **Legal**: "recriar o som" = medir de fora e projetar do zero. Nunca copiar código, presets, nomes, arte
   ou layout de plugin comercial (Sylenth1, H-Delay etc.). Ver `references/recriar-som-e-testes.md`.

## Mapa de referências (leia só o que o passo pede)
| Assunto | Arquivo |
|---|---|
| Osciladores: PolyBLEP/BLAMP, wavetable+mipmaps, BLIT, supersaw/unison, ruído, sync, FM | `references/osciladores.md` |
| Filtros: SVF ZDF (equações Simper), ladder ZDF/Huovilainen, drive/saturação, oversampling | `references/filtros.md` |
| ADSR exponencial, LFO (sync ao BPM, S&H), matriz de modulação, smoothing, denormais | `references/modulacao.md` |
| Delays (circular, interpolações, fita, envelopes de tempo/pitch, pitch-shifter 2 taps, ping-pong, filtros/saturação no loop, ducking), chorus, reverb FDN/Freeverb | `references/delays-efeitos.md` |
| Voz/polifonia, voice stealing, mono/legato/glide, MPE | `references/vozes.md` |
| JUCE: APVTS, layout, presets, CMake, VST3/AU/Standalone, GitHub Actions, pluginval | `references/juce-build.md` |
| Web Audio: AudioWorklet × nós nativos, estrutura do synth no navegador | `references/web-audio.md` |
| Recriar som de plugin comercial (legal) + checklist de testes | `references/recriar-som-e-testes.md` |

## Arquitetura recomendada (Oriente Synth)
```
MIDI → VoiceManager (16 vozes, poly/mono/legato, glide, stealing)
  Voz: OSC1..3 (PolyBLEP + unison) → mix → SVF ZDF (12/24 dB, drive) → VCA (ENV1)
       ENV2, LFO1/2 → matriz de modulação (pitch, cutoff, amp, pan, pw)
→ soma das vozes (estéreo) → Distorção (2x OS) → Chorus → SUPER DELAY → Reverb → Master
```
- Código DSP **puro e portátil** (classes C++ sem JUCE em `dsp/` com `prepare(sr)`, `reset()`, `process()`),
  e o mesmo algoritmo espelhado em JS no AudioWorklet. Facilita testar offline e comparar HTML × VST.
- Uma struct `Params` lida uma vez por bloco (valores-alvo) + smoothers por amostra.

## Trechos essenciais

### PolyBLEP saw / pulse (C++; idêntico em JS)
```cpp
// t = fase em [0,1), dt = freq/sampleRate
inline float polyBlep(float t, float dt) {
    if (t < dt)       { t /= dt;            return t + t - t * t - 1.0f; }
    if (t > 1.0f - dt){ t = (t - 1.0f) / dt; return t * t + t + t + 1.0f; }
    return 0.0f;
}
float saw   = 2.0f * t - 1.0f - polyBlep(t, dt);
float pulse = (t < pw ? 1.0f : -1.0f) + polyBlep(t, dt)
            - polyBlep(std::fmod(t + 1.0f - pw, 1.0f), dt);
t += dt; if (t >= 1.0f) t -= 1.0f;
```

### SVF ZDF / TPT (Andrew Simper, Cytomic)
```cpp
struct Svf {                       // g = tan(pi*fc/fs), k = 1/Q = 2 - 2*res  (res 0..1)
    float ic1eq = 0, ic2eq = 0, a1, a2, a3, k;
    void set(float fc, float fs, float res) {
        float g = std::tan(juce::MathConstants<float>::pi * std::min(fc, 0.49f * fs) / fs);
        k = 2.0f - 2.0f * res;                 // res=1 → k=0 (auto-oscilação); limite k≥0.02
        a1 = 1.0f / (1.0f + g * (g + k)); a2 = g * a1; a3 = g * a2;
    }
    // retorna lp; bp/hp por referência
    float process(float v0, float& bp, float& hp) {
        float v3 = v0 - ic2eq;
        float v1 = a1 * ic1eq + a2 * v3;        // band
        float v2 = ic2eq + a2 * ic1eq + a3 * v3; // low
        ic1eq = 2.0f * v1 - ic1eq;
        ic2eq = 2.0f * v2 - ic2eq;
        bp = v1; hp = v0 - k * v1 - v2;
        return v2;
    }
};
```
24 dB/oct = duas SVF em série (ressonância só na segunda, ou k dividido). Detalhes em `references/filtros.md`.

### Delay com leitura fracionária (Hermite 4 pontos)
```cpp
inline float hermite(float xm1, float x0, float x1, float x2, float f) {
    float c1 = 0.5f * (x1 - xm1);
    float c2 = xm1 - 2.5f * x0 + 2.0f * x1 - 0.5f * x2;
    float c3 = 0.5f * (x2 - xm1) + 1.5f * (x0 - x1);
    return ((c3 * f + c2) * f + c1) * f + x0;   // f em [0,1) entre x0 e x1
}
// leitura: pos = write - delaySamples (delaySamples ≥ 2); i = floor(pos); f = pos - i
// y = hermite(buf[i-1], buf[i], buf[i+1], buf[i+2], f)   (índices com wrap pelo tamanho do buffer)
```
(Buffer circular completo, linear/allpass e modulação em `references/delays-efeitos.md`.)

### Pitch-shifter de 2 taps com crossfade (ideia)
Duas leituras do mesmo buffer separadas por meia janela W; o atraso de cada uma anda `(1 - ratio)` amostras
por amostra e dá a volta em W; ganho de cada tap = `sin²(π·fase)` (somam 1). `ratio = 2^(semitons/12)`.
Dentro do loop de feedback do delay, cada repetição sobe/desce mais ("acumular"). Código em JS e C++ em
`references/delays-efeitos.md`.

## Fluxo de trabalho sugerido
1. Escrever/ajustar o DSP puro + teste offline (render WAV de uma nota/varredura).
2. Rodar análise de espectro (skill `espectro-audio`, script `comparar_espectro.py`) para checar aliasing,
   brilho do filtro, decaimento do delay, e comparar com referência gravada.
3. Integrar no JUCE (APVTS) e no HTML (AudioWorklet) com os mesmos nomes de parâmetros.
4. Build CI (Windows/macOS/Linux) + `pluginval --strictness-level 5`.
5. Checklist de `references/recriar-som-e-testes.md` antes de entregar.

## Skills relacionadas
`juce-dev:*` (criar/buildar projeto JUCE), `espectro-audio` (medir/comparar), `analisar` (estudar comportamento
de um plugin de fora), `ecc:cpp-coding-standards`, `superpowers:test-driven-development`.
