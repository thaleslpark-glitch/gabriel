# Recriar o som de um plugin comercial (legalmente) + checklist de testes

## O que é permitido e o que não é
- **Permitido**: ouvir, medir e descrever o comportamento (resposta de frequência, curvas de envelope, faixa de
  parâmetros, tipo de saturação, como o delay muda de tempo/pitch) e implementar **do zero** algo que soe parecido.
  Ideias, técnicas de DSP e "funções" não são protegidas; o código, os presets, a arte, a marca e o layout são.
- **Proibido**: copiar/decompilar código, extrair/converter presets ou wavetables, usar nome, logo, skin, textos ou
  layout parecido (ex.: Sylenth1, Waves H-Delay). Não baixar "versões crackeadas" nem repositórios suspeitos
  (o repositório "Sylenth1-2026" é isca de malware). Engenharia reversa via skill `analisar` = só observar comportamento.

## Medir de fora (no DAW da pessoa ou com gravações)
1. **Impulso** (clique de 1 amostra) → resposta ao impulso: revela tempo/feedback/filtros do delay e reverb.
   Do IR: FFT = resposta de frequência; envelope = decaimento (T60); espaçamento dos ecos = tempo.
2. **Varredura senoidal** (sine sweep log 20 Hz–20 kHz, método Farina) → resposta de frequência + distorção
   harmônica separada (deconvolução com o sweep inverso).
3. **Senoides fixas em vários níveis** (−30, −18, −6, 0 dBFS) → curva de saturação (THD, harmônicos pares/ímpares).
4. **Notas isoladas do synth**: grave, médio, agudo; com cutoff fixo; varrendo cutoff; com ressonância máx.
   (auto-oscilação: a frequência revela o mapeamento do cutoff).
5. **Envelopes**: nota com ataque/decay conhecidos → plotar envelope RMS (dB × tempo) e ajustar curvas.
6. **Delay com modulação de tempo/pitch**: gravar um clique com o envelope de tempo ativo → espectrograma mostra a
   "rampa" de pitch de cada eco; medir semitons por repetição.
7. Gravar tudo em WAV 48 kHz/24 bit, mesmos níveis, mesmas notas para referência e para o nosso synth.

## Comparar
- Script `~/.claude/skills/espectro-audio/references/comparar_espectro.py referencia.wav nosso.wav`
  → imagem com espectrogramas lado a lado, diferença em dB e espectro médio + métricas (centroide, rolloff,
  diferença por banda). Ajustar parâmetros até a diferença por banda ficar < ~2–3 dB nas bandas importantes.
- Escuta A/B com nível igualado (LUFS/RMS) — sempre igualar volume antes de julgar "mais gordo/brilhante".

## Checklist de testes antes de entregar
- [ ] **Render offline determinístico** (seed fixa de ruído/fase): nota C2, C4, C6 de cada forma de onda; WAV salvo.
- [ ] **Aliasing**: sweep de pitch de cada forma até C8; espectrograma sem linhas descendo (dobras) acima de −60 dB.
- [ ] **Filtro**: cutoff 20 Hz–20 kHz com ressonância 0 e 1 — sem explodir, sem NaN, auto-oscila afinado; mod rápida
      por LFO de áudio sem estalos.
- [ ] **Cliques**: note-on/off, voice stealing, troca de preset, mexer em todos os knobs durante a nota.
- [ ] **Delay**: feedback 100%+ não satura em NaN/Inf; tempo varrendo T1→T2 sem cliques; pitch-shifter sem "buracos";
      ping-pong alterna L/R; ducking volta ao soltar.
- [ ] **NaN/Inf/DC**: verificar `std::isfinite` em debug na saída; DC < −60 dB.
- [ ] **Sample rates**: 44.1, 48, 96 kHz soam iguais (afinação, tempos, cutoff).
- [ ] **Tamanhos de bloco**: 1, 32, 128, 512, 2048, e blocos variáveis (pluginval faz isso).
- [ ] **CPU**: 16 vozes × unison 8 + todos FX < ~25% de um núcleo (JUCE: medir com `juce::AudioProcessLoadMeasurer`
      ou perf/Instruments; web: `performance.now()` não existe no worklet — medir pelo tempo de
      `OfflineAudioContext.startRendering()` × duração).
- [ ] **Estado**: salvar/reabrir projeto no DAW restaura tudo; presets HTML ↔ JUCE com mesmos valores.
- [ ] **pluginval --strictness-level 5** (ou mais) passa em Windows/macOS/Linux.
- [ ] **HTML**: funciona em Chrome/Edge/Firefox e Android WebView; teclado do PC + Web MIDI.
