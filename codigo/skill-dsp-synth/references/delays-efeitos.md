# Delays, SUPER DELAY, chorus e reverb

## 1. Buffer circular
- Tamanho = potência de 2 ≥ atraso máximo + margem (ex.: 4 s a 96 kHz → 2^19). Índice com `& mask`.
- Ordem por amostra: **escrever** `buf[w] = entrada + feedback` → **ler** os taps → `w = (w+1) & mask`.
  (Se ler antes de escrever, o atraso mínimo efetivo muda em 1 amostra — seja consistente.)
- Atraso em amostras `d = ms * fs / 1000` (fracionário). Atraso mínimo 2 amostras (Hermite precisa de x[i+2]).
- Delay dentro de um loop de feedback **soma** o atraso de qualquer bloco: processe amostra a amostra, nunca
  com "blocos" de 128 lidos de uma vez, senão o tempo mínimo vira o tamanho do bloco.

## 2. Interpolação de leitura
```js
// pos = w - d ; i = Math.floor(pos) ; f = pos - i   (com wrap & mask)
const lin = (a, b, f) => a + (b - a) * f;                    // barato, abafa agudos levemente
function hermite(xm1, x0, x1, x2, f) {                        // 4 pontos, 3ª ordem: padrão p/ delay modulado
  const c1 = 0.5 * (x1 - xm1);
  const c2 = xm1 - 2.5 * x0 + 2 * x1 - 0.5 * x2;
  const c3 = 0.5 * (x2 - xm1) + 1.5 * (x0 - x1);
  return ((c3 * f + c2) * f + c1) * f + x0;
}
```
- **Allpass (Thiran 1ª ordem)**: atraso D = N + f (N inteiro, f fração), `η = (1 − f)/(1 + f)`;
  `y[n] = η·x[n−N] + x[n−N−1] − η·y[n−1]` (atraso de fase ≈ f em baixas freq.; melhor com f em 0.1..1.1).
  Resposta plana (não abafa), ótimo para atrasos **fixos** (comb, Karplus-Strong, reverb); com modulação rápida
  gera transientes/artefatos → use Hermite no delay modulado.
- Para varreduras extremas (pitch alto), sinc janelado (8–32 pontos) ou oversampling.

## 3. Delay estéreo / ping-pong / filtros e saturação no loop
```js
class StereoDelay {                       // por amostra; fs, tamanho em potência de 2
  constructor(fs, maxSec = 4) {
    let n = 1; while (n < maxSec * fs + 8) n <<= 1;
    this.L = new Float32Array(n); this.R = new Float32Array(n); this.mask = n - 1; this.w = 0; this.fs = fs;
    this.lpL = 0; this.lpR = 0; this.hpL = 0; this.hpR = 0;
  }
  read(buf, d) {
    const pos = this.w - d, i = Math.floor(pos), f = pos - i, m = this.mask;
    return hermite(buf[(i - 1) & m], buf[i & m], buf[(i + 1) & m], buf[(i + 2) & m], f);
  }
  // dL/dR em amostras (já suavizados), fb 0..1.1, lpA/hpA coef. one-pole, drive ≥ 1
  process(inL, inR, dL, dR, fb, pingPong, lpA, hpA, drive) {
    const yL = this.read(this.L, dL), yR = this.read(this.R, dR);
    // filtros no loop: LP one-pole (abafa repetições) e HP one-pole (limpa graves)
    this.lpL += (yL - this.lpL) * lpA; this.lpR += (yR - this.lpR) * lpA;
    this.hpL += (this.lpL - this.hpL) * hpA; this.hpR += (this.lpR - this.hpR) * hpA;
    let fL = this.lpL - this.hpL, fR = this.lpR - this.hpR;
    // saturação de fita no loop (limita feedback > 1 de forma musical)
    fL = Math.tanh(fL * drive) / drive; fR = Math.tanh(fR * drive) / drive;
    if (pingPong) {                       // entrada mono só no L; feedback cruzado
      this.L[this.w] = 0.5 * (inL + inR) + fR * fb;
      this.R[this.w] = fL * fb;
    } else {
      this.L[this.w] = inL + fL * fb;
      this.R[this.w] = inR + fR * fb;
    }
    this.w = (this.w + 1) & this.mask;
    return [yL, yR];                      // em produção: escrever em arrays de saída, sem alocar
  }
}
```
(Não retorne arrays por amostra no worklet real — escreva direto em `outputs[0][c][n]`; aqui é didático.)
- Coeficiente one-pole: `a = 1 − exp(−2π·fc/fs)`.
- Sync ao BPM: `ms = 60000/bpm · beats` (1/4 = 1 beat, 1/8 pontuado = 0.75, 1/8T = 1/3).
- Feedback > 100% só é seguro com saturação no loop.

## 4. Delay com modulação de tempo (efeito fita)
Mudar o tempo de leitura enquanto há sinal = efeito Doppler: a velocidade de leitura vale `1 − dd/dn`
(dd = variação do atraso por amostra) → o pitch das repetições muda durante a varredura, como fita.
- **Smoothing do tempo**: alvo novo → one-pole lento (τ 50–500 ms) ou rampa linear. Isso É o efeito.
- **Wow/flutter**: `d += wowDepth·sin(2π·0.5Hz·t) + flutterDepth·sin(2π·7Hz·t)` (wow ±0.5–2 ms, flutter ±0.02–0.1 ms)
  + ruído suavizado.
- Alternativa "sem pitch" (troca de tempo limpa): crossfade de 2 taps (velho → novo) em 20–50 ms.

### ENVELOPE DE TEMPO (spec: T1 → T2 em D ms, curva)
```js
// x = progresso 0..1 desde o disparo; curva: 'lin' | 'exp' | 'log'
function curve(x, type, a = 4) {
  if (type === 'exp') return (Math.exp(a * x) - 1) / (Math.exp(a) - 1);   // começa lento
  if (type === 'log') return 1 - (Math.exp(a * (1 - x)) - 1) / (Math.exp(a) - 1); // começa rápido
  return x;
}
const x = Math.min(1, (n - trigSample) / (Dms * fs / 1000));
const dTarget = (T1 + (T2 - T1) * curve(x, type)) * fs / 1000;  // ainda passa por smoothing curto (5 ms)
```
- Disparo: **retrigger** (zera `trigSample` a cada note-on) ou **livre/loop** (x = fase de um LFO, vai e volta).
- Limite a taxa `|dd/dn| < 0.9` para não inverter a leitura (pitch negativo/artefatos).

## 5. Pitch-shifter de 2 taps com crossfade (para o ENVELOPE DE PITCH)
Princípio: um tap cujo atraso varia linearmente em `(1 − r)` amostras por amostra toca com razão de pitch `r`.
Como o atraso não pode crescer/diminuir para sempre, ele dá a volta numa janela W; dois taps defasados de W/2 com
janela `sin²` (somam 1) escondem o salto.
```js
class PitchShifter2Tap {
  constructor(fs, winMs = 60) {
    this.W = winMs * fs / 1000;
    let n = 1; while (n < this.W + 8) n <<= 1;
    this.buf = new Float32Array(n); this.mask = n - 1; this.w = 0; this.ph = 0;
  }
  readLin(d) {
    const pos = this.w - d, i = Math.floor(pos), f = pos - i, m = this.mask;
    const a = this.buf[i & m], b = this.buf[(i + 1) & m];
    return a + (b - a) * f;
  }
  process(x, semis) {
    const r = Math.pow(2, semis / 12);           // calcule por bloco se semis não muda por amostra
    this.buf[this.w] = x;
    this.ph += (1 - r) / this.W;                  // r>1: atraso diminui → pitch sobe
    this.ph -= Math.floor(this.ph);               // wrap em [0,1)
    const p2 = (this.ph + 0.5) % 1;
    const g1 = Math.sin(Math.PI * this.ph) ** 2, g2 = Math.sin(Math.PI * p2) ** 2; // g1+g2 = 1
    const y = this.readLin(2 + this.ph * this.W) * g1 + this.readLin(2 + p2 * this.W) * g2;
    this.w = (this.w + 1) & this.mask;
    return y;
  }
}
```
C++ equivalente:
```cpp
struct PitchShifter2Tap {
    std::vector<float> buf; int mask = 0, w = 0; float W = 0, ph = 0;
    void prepare(double fs, float winMs = 60.f) {
        W = float(winMs * fs / 1000.0); int n = 1; while (n < int(W) + 8) n <<= 1;
        buf.assign(size_t(n), 0.f); mask = n - 1; w = 0; ph = 0;
    }
    float readLin(float d) const {
        float pos = float(w) - d; int i = int(std::floor(pos)); float f = pos - float(i);
        float a = buf[size_t(i & mask)], b = buf[size_t((i + 1) & mask)];
        return a + (b - a) * f;
    }
    float process(float x, float ratio) {          // ratio = 2^(semis/12)
        buf[size_t(w)] = x;
        ph += (1.f - ratio) / W; ph -= std::floor(ph);
        float p2 = ph + 0.5f; if (p2 >= 1.f) p2 -= 1.f;
        const float pi = 3.14159265f;
        float s1 = std::sin(pi * ph), s2 = std::sin(pi * p2);
        float y = readLin(2.f + ph * W) * s1 * s1 + readLin(2.f + p2 * W) * s2 * s2;
        w = (w + 1) & mask; return y;
    }
};
```
- Janela W: 30–100 ms. Menor = mais "metálico/tremolo"; maior = mais "eco/chorus". 50–70 ms é bom para delay.
- **Dentro do loop** (shifter no caminho do feedback): cada repetição soma o deslocamento → "acumular por
  repetição" (escada que sobe/desce, tipo shimmer). **Fora do loop** (só na saída wet): todas as repetições com o
  mesmo pitch.
- **ENVELOPE DE PITCH P1 → P2 em D ms**: `semis = P1 + (P2 − P1)·curve(x)`; mesmo disparo do envelope de tempo.
- O shifter acrescenta ~W/2 de atraso médio: subtraia isso do tempo do delay se quiser sincronia exata.
- Feedback alto + pitch acumulado → limite com saturação e LP no loop (senão chia).

## 6. Ducking
Abaixa o wet enquanto o seco toca, devolve nas pausas.
```js
// follower: ataque rápido, release lento
const a = Math.abs(dry);
env = a > env ? env + (a - env) * atkA : env + (a - env) * relA;   // atk ~5 ms, rel ~200 ms
const duckGain = 1 / (1 + duckAmount * 8 * env);                  // ou 1 - amount*clamp(env/thr,0,1)
wetOut = wet * duckGain;
```

## 7. Chorus
- 2–3 taps por canal, atraso base 7–20 ms, profundidade 1–5 ms, LFO 0.1–3 Hz, fases 0/120/240°, L/R a 90°.
- Interpolação Hermite (modulada), sem feedback (ou pouco = flanger com atraso 1–5 ms).
- Mix 50% wet com o seco gera o batimento; HPF no wet (~150 Hz) mantém o grave mono e limpo.

## 8. Reverb
### Freeverb (Jezar, domínio público) — simples e conhecido
- 8 combs com LP no feedback em paralelo + 4 allpass em série, por canal; R = afinações + 23 amostras.
- Afinações (44.1 kHz; escale por fs/44100): combs 1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617;
  allpass 556, 441, 341, 225.
- Comb: `out = buf[i]; store = out·(1−damp) + store·damp; buf[i] = in + store·room`.
  `room = size·0.28 + 0.7`, `damp = dampParam·0.4`. Entrada escalada ×0.015.
- Allpass (forma Freeverb): `b = buf[i]; out = −in + b; buf[i] = in + b·0.5`.
### FDN (Feedback Delay Network) — mais denso e moderno
- 8 (ou 16) linhas com tempos co-primos 30–100 ms, matriz ortogonal (Hadamard/Householder normalizada) no feedback.
- Ganho por linha para T60: `g_i = 10^(−3·d_i / (T60·fs))`; LP one-pole por linha para "damp".
- Difusão inicial: 4 allpass em série (curtos, 5–20 ms). Modular levemente 1–2 linhas (±0.5 ms) evita ressonância metálica.
- Pre-delay 0–100 ms antes de tudo; HPF/LP no wet.
