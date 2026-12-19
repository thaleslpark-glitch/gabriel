# Vozes, polifonia, voice stealing, glide, MPE

## Estrutura
- `Voice` contém: osciladores (com unison), filtro(s), ENV1, ENV2, LFO por voz (se retrigger), smoothers,
  `note`, `velocity`, `age` (contador de note-on), `active`, `released`.
- `VoiceManager` com array fixo de 16 vozes (sem alocação). Render: para cada voz ativa, `renderAdd(L, R, n)`.
- Voz fica `active` até o ENV1 chegar a Idle (não ao note-off) — senão o release é cortado.
- JUCE: pode usar `juce::Synthesiser` + `SynthesiserVoice` (simples) ou gerenciador próprio (mais controle de
  stealing, mono/legato, MPE). Para MPE: `juce::MPESynthesiser` + `MPESynthesiserVoice`.
- Eventos MIDI com precisão de amostra: dividir o bloco nos `samplePosition` dos eventos (JUCE `MidiBuffer`
  iterado com `metadata.samplePosition`; `juce::Synthesiser` já faz isso).

## Alocação e voice stealing (ordem de preferência)
1. Voz livre (Idle).
2. Mesma nota já tocando (re-dispara essa voz — evita duas vozes iguais).
3. Voz em release mais silenciosa/mais antiga.
4. Voz mais antiga em sustain, **exceto** a nota mais grave e a mais aguda (preserva baixo e melodia).
- Roubar sem clique: "fast release" de 3–5 ms na voz roubada antes de reatribuir (ou crossfade com uma voz extra
  reservada para esse fim).

## Modos
- **Poly**: cada nota uma voz.
- **Mono**: uma voz, pilha de notas (`std::array<uint8_t,128>` + ordem); ao soltar, volta para a última ainda
  pressionada (prioridade "última nota"; opções: grave/aguda). Retrigger de envelopes a cada nota.
- **Legato**: como mono, mas só re-dispara envelopes se nenhuma nota estava pressionada; senão só muda o pitch
  (com glide).
- **Glide/portamento**: pitch em semitons suavizado: `p += (alvo − p)·a`, `a = 1 − exp(−1/(τ·fs))`
  (tempo constante; soa analógico) ou rampa linear de tempo fixo (glide em ms = duração exata).
  Modo "auto" = glide só em legato. Em poly, glide a partir da última nota tocada.

## Pitch bend e unison com MPE
- Pitch bend global: ±2 semitons padrão (configurável), suavizado.
- **MPE** (MIDI Polyphonic Expression): cada nota em seu canal (zona inferior: canal mestre 1, canais 2–16
  das notas). Por nota: pitch bend (±48 st padrão), pressure (canal/aftertouch), slide (CC74).
  Rotear: pitch bend → pitch da voz; pressure → amp/cutoff; CC74 → cutoff/timbre. JUCE: `MPEInstrument`,
  `MPESynthesiser`; declarar suporte MPE no plugin (`supportsMPE()` → true).
- Web MIDI: `navigator.requestMIDIAccess()`, `input.onmidimessage = e => { const [st, d1, d2] = e.data; }`;
  note-on com velocity 0 = note-off. Agendar pelo `e.timeStamp` convertendo para `audioCtx.currentTime`.

## CPU
- 16 vozes × 3 osc × 8 unison = custo dominante; desligar osciladores com nível 0, vozes Idle, e reduzir unison
  efetivo quando o detune for 0.
- Calcular coeficientes do filtro a cada 8–32 amostras ("control rate") com interpolação.
