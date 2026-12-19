# Envelopes, LFOs, matriz de modulação, smoothing, denormais

## ADSR exponencial (estilo analógico; formulação de Nigel Redmon / EarLevel)
Cada estágio é um one-pole indo em direção a um alvo **além** do destino ("overshoot"), o que dá a curva
exponencial e termina em tempo finito.
```cpp
struct Adsr {
    enum Stage { Idle, Attack, Decay, Sustain, Release } st = Idle;
    float out = 0, aCoef, aBase, dCoef, dBase, rCoef, rBase, sus = 0.7f;
    float ratioA = 0.3f, ratioDR = 0.0001f;  // menor = mais exponencial
    static float coef(float sec, float fs, float ratio) {
        return sec <= 0 ? 0.0f : std::exp(-std::log((1.0f + ratio) / ratio) / (sec * fs));
    }
    void set(float a, float d, float s, float r, float fs) {
        sus = s;
        aCoef = coef(a, fs, ratioA);  aBase = (1.0f + ratioA) * (1.0f - aCoef);
        dCoef = coef(d, fs, ratioDR); dBase = (sus - ratioDR) * (1.0f - dCoef);
        rCoef = coef(r, fs, ratioDR); rBase = -ratioDR * (1.0f - rCoef);
    }
    void noteOn()  { st = Attack; }      // legato: não zera 'out' (sem clique)
    void noteOff() { if (st != Idle) st = Release; }
    float next() {
        switch (st) {
          case Attack:  out = aBase + out * aCoef; if (out >= 1.0f) { out = 1.0f; st = Decay; } break;
          case Decay:   out = dBase + out * dCoef; if (out <= sus)  { out = sus;  st = Sustain; } break;
          case Sustain: out = sus; break;
          case Release: out = rBase + out * rCoef; if (out <= 0.0f) { out = 0.0f; st = Idle; } break;
          default: break;
        }
        return out;
    }
};
```
- Ataque com `ratioA ≈ 0.3` = curva convexa (carga de capacitor); `ratioA` grande (100) ≈ linear.
- Mude `sus` com smoothing; se o sustain mudar durante o Decay, recalcular `dBase`.
- Retrigger em modo poly: começar do valor atual (sem pular para 0) evita clique.
- Velocity: `amp = env · lerp(1, vel, velSens)`.
- Envelopes de amplitude em escala exponencial soam mais naturais; a saída pode ser elevada ao quadrado/cubo para
  release ainda mais "rápido no fim".

## LFO
- Fase 0..1, `dt = rate/fs`. Formas: sine `sin(2πt)`, tri, saw, square, S&H (novo `rand` ao dar a volta),
  smooth random (S&H + one-pole).
- Sync ao BPM: `rateHz = bpm/60 / beats`, com 1/1 = 4 beats, 1/4 = 1 beat, 1/16 = 0.25, pontuado ×1.5, tercina ×2/3.
  JUCE: `getPlayHead()->getPosition()` → `getBpm()`, `getPpqPosition()` para alinhar a fase
  (`t = fmod(ppq / beats, 1)`). Web: BPM do próprio app.
- Modos: livre (fase global), retrigger por nota (fase por voz), "fade-in"/delay do LFO.
- Square/saw de LFO aplicados a pitch/amp geram cliques: suavize (one-pole 1–5 ms) ou use PolyBLEP também.

## Matriz de modulação
- Fontes: ENV1, ENV2, LFO1, LFO2, velocity, modwheel, aftertouch/pressure (MPE), keytrack, random por nota.
- Destinos (spec): pitch (semitons), cutoff (oitavas), amp (linear), pan, pw. Mais: detune, nível de osc, delay time.
- Estrutura: `struct Slot { Source src; Dest dst; float amount; }` em array fixo (ex. 8 slots). Por bloco (ou a cada
  16–32 amostras: "control rate") somar `src * amount` em `modSum[dst]`; aplicar no domínio certo
  (pitch e cutoff em log, amp em linear).
- Mod de pitch e cutoff por amostra quando a fonte é rápida (LFO de áudio, envelope de ataque curto).

## Smoothing de parâmetros (anti-zipper)
- JUCE: `juce::SmoothedValue<float, ValueSmoothingTypes::Linear>` (ou `Multiplicative` para frequências/ganhos),
  `reset(fs, 0.02)`, `setTargetValue(v)` no início do bloco, `getNextValue()` por amostra.
- One-pole: `y += (x − y) * a`, `a = 1 − exp(−1/(τ·fs))`, τ ≈ 5–30 ms.
- Cutoff: suavizar em log (Hz → oitavas), não em Hz linear.
- Web: `AudioParam.setTargetAtTime(v, t, 0.01)` ou `linearRampToValueAtTime`; nunca `param.value = x` em
  sequência rápida (degraus).
- Tempo de delay: smoothing lento (50–300 ms) = efeito fita; rápido = clique. Ver delays-efeitos.md.

## Denormais
Números < ~1e-38 (float) deixam a CPU x86 até 100x mais lenta em feedbacks que decaem (filtros, reverb, release).
- JUCE: `juce::ScopedNoDenormals noDenormals;` no topo do `processBlock` (ativa FTZ/DAZ).
- C++ genérico: `_mm_setcsr(_mm_getcsr() | 0x8040)` (x86); ARM: FZ no FPCR (JUCE já trata).
- JS/worklet: não há FTZ; somar ruído DC minúsculo (`1e-18`) no feedback ou zerar estado
  `if (Math.abs(s) < 1e-15) s = 0`. Encerrar vozes ociosas (Idle) poupa CPU de qualquer forma.
