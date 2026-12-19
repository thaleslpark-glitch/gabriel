# Filtros: SVF ZDF, ladder, saturação, oversampling

Fontes: Andrew Simper, "Solving the continuous SVF equations using trapezoidal integration and equivalent
currents" (Cytomic, `SvfLinearTrapOptimised2.pdf`, 2013); Vadim Zavalishin, "The Art of VA Filter Design"
(Native Instruments, 2.1+); Huovilainen, "Non-linear digital implementation of the Moog ladder filter" (DAFx 2004).
Implementação de referência das equações (domínio livre/WTFPL): gist hollance/2891d89c57adc71d9560bcf0e1e55c4b.

## 1. SVF ZDF / TPT (Simper) — filtro principal do Oriente Synth
Coeficientes (fc em Hz, fs sample rate, Q > 0):
```
g  = tan(π · fc / fs)          (pré-warping: o cutoff fica exato)
k  = 1 / Q                     (k = 2 → sem ressonância; k → 0 → auto-oscilação)
a1 = 1 / (1 + g·(g + k))
a2 = g · a1
a3 = g · a2
```
Por amostra (v0 = entrada; ic1eq, ic2eq = estados):
```
v3 = v0 − ic2eq
v1 = a1·ic1eq + a2·v3          (band-pass)
v2 = ic2eq + a2·ic1eq + a3·v3  (low-pass)
ic1eq = 2·v1 − ic1eq
ic2eq = 2·v2 − ic2eq
```
Saídas `y = m0·v0 + m1·v1 + m2·v2`:
| tipo | m0 | m1 | m2 |
|---|---|---|---|
| LP | 0 | 0 | 1 |
| BP | 0 | 1 (ou k p/ ganho unitário no pico) | 0 |
| HP | 1 | −k | −1 |
| Notch | 1 | −k | 0 |
| Peak | 1 | −k | −2 |
| Allpass | 1 | −2k | 0 |
Bell: `A = 10^(dB/40)`, `k = 1/(Q·A)`, m = (1, k(A²−1), 0). Low shelf: `g = tan(πfc/fs)/√A`, m = (1, k(A−1), A²−1).
High shelf: `g = tan(πfc/fs)·√A`, m = (A², k(1−A)A, 1−A²).

Notas práticas:
- Mapeamento de ressonância 0..1 → `k = 2 − 2·res` (com piso 0.01–0.05 para não divergir com drive) ou
  `Q = 0.5 · 40^res`.
- `fc` limitado a ~0.45·fs. `tan` por amostra é caro: com modulação por amostra use aproximação
  (Padé/polinômio) ou calcule a cada 4–16 amostras com smoothing de `g`.
- 24 dB/oct: duas SVF em cascata. Para não ficar com ressonância "dupla", use `k = 2` (sem ressonância) na primeira e
  a ressonância na segunda, ou Butterworth de 4ª ordem: Q1 = 0.541 (k1 = 1.848), Q2 = 1.307 (k2 = 0.765),
  e a ressonância reduz só k2.
- **Keytrack**: `fc = cutoff · 2^((nota − 60)/12 · keytrack)`.
- **Env amount bipolar**: modulação em oitavas: `fc = cutoff · 2^(envAmt · env2 · 8)` (±8 oitavas), clamp 20..20k.

## 2. Ladder (Moog) — ZDF com feedback resolvido
Estágio one-pole TPT: `G = g/(1+g)`; `v = (x − s)·G; y = v + s; s = y + v`.
Saída de um estágio pode ser escrita `y = G·x + S`, com `S = s/(1+g)`.
Quatro estágios em série: `y4 = G⁴·u + Σ`, onde `Σ = G³S1 + G²S2 + G·S3 + S4`.
Com realimentação `u = x − k·y4` (k 0..4, auto-oscila perto de 4):
```
u = (x − k·Σ) / (1 + k·G⁴)
```
Depois processe os 4 estágios com `u`. Saída LP24 = y4; LP12 = y2; misturas dão BP/HP (modos de "Oberheim").
- **Não linear (Huovilainen)**: `tanh` na entrada de cada estágio (`v = (tanh(x) − tanh(s))·G` aproximado) e/ou
  `u = tanh(drive·u)`. Com tanh no laço, a solução exata exige Newton-Raphson (1–2 iterações) ou aceitar o
  atraso de uma amostra só na não linearidade ("cheap ZDF").
- Compensar perda de graves com ressonância: `u += k·0.5·x` (ganho de passagem) — ajuste por ouvido/medição.

## 3. Drive / saturação
- Curvas: `tanh(x)` (suave, simétrica), `x/(1+|x|)` (barata), `x − x³/3` com clip em |x|≤1, assimétrica
  `tanh(x + b) − tanh(b)` (harmônicos pares, tipo fita/válvula; remova DC depois com HPF 5–20 Hz).
- Pré-ganho `drive` (1..20) e compensação de nível `1/tanh(drive)` aproximada.
- Antes do filtro = "drive" mais grosso; dentro do laço de ressonância = ressonância "domada" e mais musical.

## 4. Oversampling
- Qualquer não linearidade gera harmônicos acima de Nyquist → oversampling 2x (leve) a 4–8x (pesado).
- JUCE: `juce::dsp::Oversampling<float> os(numCh, factorLog2, Oversampling::filterHalfBandPolyphaseIIR, true)`,
  `os.initProcessing(maxBlock)` em `prepareToPlay`, `auto up = os.processSamplesUp(block)`, processar,
  `os.processSamplesDown(block)`; informar latência `setLatencySamples(os.getLatencyInSamples())` (FIR) —
  IIR tem latência ~0 mas fase não linear.
- Web: `WaveShaperNode.oversample = '4x'` para distorção nativa; dentro do worklet, implementar half-band FIR
  (ex.: 31 taps) ou rodar a cadeia inteira a 2x.
- Oversampling da voz inteira (osc + filtro) a 2x melhora PolyBLEP em notas agudas e filtro perto de Nyquist.
