# Osciladores sem aliasing, unison e ruído

## Por que aliasing acontece
Saw/square ingênuas têm descontinuidades → harmônicos infinitos; tudo acima de fs/2 "dobra" para baixo como
ruído inarmônico (audível em notas agudas, principalmente com pitch bend: os parciais dobrados andam ao contrário).
Teste rápido: varrer uma saw de 100 Hz a 10 kHz e olhar o espectrograma — linhas descendo = aliasing.

## 1. PolyBLEP (Välimäki & Huovilainen, 2007) — padrão para VA
Corrige a descontinuidade somando um resíduo polinomial de 2 amostras ao redor do salto.
```cpp
// residual de um degrau de +2 (subtraia para saltos descendentes)
inline float polyBlep(float t, float dt) {
    if (t < dt)        { t /= dt;             return t + t - t * t - 1.0f; }
    if (t > 1.0f - dt) { t = (t - 1.0f) / dt; return t * t + t + t + 1.0f; }
    return 0.0f;
}
```
- **Saw**: `2t - 1 - polyBlep(t, dt)`.
- **Pulse (PWM)**: `(t < pw ? 1 : -1) + polyBlep(t, dt) - polyBlep(fmod(t + 1 - pw, 1), dt)`.
  Limite `pw` em [dt, 1-dt] (ou 0.02..0.98) para não sumir o pulso.
- Atenuação típica do aliasing: ~ 30–40 dB a mais que o ingênuo; suficiente com leve oversampling 2x em
  notas muito agudas, ou filtro passa-baixa a ~18 kHz depois.

## 2. PolyBLAMP para triângulo (descontinuidade na derivada)
Resíduo integrado (cúbico) para um aumento de inclinação de +1 por amostra:
```cpp
inline float polyBlamp(float t, float dt) {
    if (t < dt)        { float x = 1.0f - t / dt;         return x * x * x / 6.0f; }
    if (t > 1.0f - dt) { float x = (t - 1.0f) / dt + 1.0f; return x * x * x / 6.0f; }
    return 0.0f;
}
// triângulo ingênuo: 1 - 4|t - 0.5|  (mínimo em t=0, máximo em t=0.5)
// inclinação muda +8·dt por amostra em t=0 e -8·dt em t=0.5
float tri = 1.0f - 4.0f * std::fabs(t - 0.5f);
tri += 8.0f * dt * polyBlamp(t, dt);
tri -= 8.0f * dt * polyBlamp(std::fmod(t + 0.5f, 1.0f), dt);
```
Alternativa simples: integrar o pulse PolyBLEP com integrador com vazamento (`y = dt*4*sq + (1-dt)*y`) — mais
fácil, mas DC/amplitude variam com a frequência. Valide pelo espectro.

## 3. Wavetable com mipmaps (para formas complexas/morph)
- Tabela de N=2048 amostras por ciclo; gerar **uma tabela por oitava** (≈10 níveis) por síntese aditiva ou FFT
  zerando harmônicos acima de `fs/2 / f_max_da_oitava`.
- Escolher o nível pela frequência da nota (`level = floor(log2(f / f_base))`) e fazer crossfade entre 2 níveis
  para evitar degrau de timbre.
- Leitura com interpolação linear (N grande) ou Hermite. Fase em double ou uint32 (acumulador de fase fixo).
- Morph entre tabelas = crossfade linear entre quadros, cada um com seus mipmaps.

## 4. BLIT (Stilson & Smith, 1996)
Trem de impulsos limitado em banda (Dirichlet: `sin(Mπx)/(M sin(πx))`); integrar → saw; integrar diferença de dois
BLITs → square. Didático e preciso, mas integradores acumulam DC/erro: hoje PolyBLEP/minBLEP é mais usado.
minBLEP (Brandt 2001) = tabela de degrau de fase mínima, qualidade alta, mais complexo.

## 5. Supersaw / unison
- N vozes (1..8) por oscilador. Detune distribuído simetricamente: offsets em cents
  `c_i = detune * maxCents * (2*i/(N-1) - 1)` (maxCents ~ 50–100). Supersaw clássica usa espaçamento **não linear**
  (vozes externas mais afastadas): `c_i = detune * maxCents * sign(u)*|u|^1.5`, `u = 2i/(N-1)-1`.
- **Fase aleatória** no note-on (`phase_i = rand()`) evita o "flam" idêntico a cada nota e o cancelamento de fase;
  opção "fase livre" (não resetar) para pads. Fase fixa para pluck/baixo (ataque consistente).
- Ganho: normalizar por `1/sqrt(N)` (soma incoerente) para volume parecido com N=1.
- **Spread estéreo**: pan de cada voz `p_i = spread * u_i`, lei de pan de potência constante
  (`L = cos((p+1)π/4)`, `R = sin((p+1)π/4)`).
- Opcional: mix centro × laterais (voz central mais alta) e HPF leve (~ 100 Hz) só nas laterais.
- Custo: 3 osc × 8 unison × 16 vozes = 384 PolyBLEPs/amostra — ok em C++; no navegador, preferir 1 worklet com
  loop otimizado (Float32Array, sem objetos por amostra).

## 6. Ruído
- Branco: xorshift32 (rápido, determinístico, sem `Math.random` por amostra se quiser reprodutível):
  `x ^= x << 13; x ^= x >> 17; x ^= x << 5; out = (int32)x * (1/2147483648.f)`.
- Rosa: filtro de Paul Kellet (soma de 3–7 one-poles) ou Voss-McCartney.
- S&H para LFO: novo valor aleatório a cada ciclo do LFO.

## 7. Sync, FM, osc de pitch
- **Hard sync**: quando o mestre dá a volta, resetar fase do escravo; para não aliasar, aplicar BLEP com a altura do
  salto do escravo no instante fracionário (`frac = t_master_novo / dt_master`).
- **FM/PM**: preferir PM (somar à fase) — estável e com afinação preservada. Usar senoides (ou poucas harmônicas)
  e oversampling se o índice for alto.
- Pitch: `f = 440 * 2^((nota - 69 + semi + oct*12 + fine/100 + mod)/12)`; calcule `dt` por bloco e module por
  amostra só se houver modulação rápida.
- Fase em `double` (ou acumulador uint32) para evitar desafinação por arredondamento em notas graves.
