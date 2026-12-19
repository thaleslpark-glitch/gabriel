# Python offline: comparar o som do synth com uma referência

## Preparar os áudios
- Mesma nota, mesma duração, mesma taxa (o script reamostra o synth para a taxa da referência).
- Gravar referência e synth com o mesmo trecho musical (ex.: C3 segurado 2 s + release), sem efeitos master.
- Render do synth: offline (JUCE: `AudioProcessor` num teste/CLI; Web: `OfflineAudioContext`) → WAV.
- Instalar: `pip install numpy scipy matplotlib soundfile` (librosa opcional; só WAV funciona sem soundfile).

## Rodar
```bash
python3 ~/.claude/skills/espectro-audio/references/comparar_espectro.py ref.wav synth.wav -o cmp.png
python3 .../comparar_espectro.py ref.wav synth.wav --seg 0.0 1.5 --fmax 16000   # só um trecho
python3 .../comparar_espectro.py ref.wav synth.wav --sem-normalizar             # comparar volume também
```
Saídas: `cmp.png` (5 painéis) e `cmp.txt` (métricas). Por padrão iguala o RMS (compara timbre, não volume).

## Como o Claude deve ler a imagem (roteiro)
Abra o PNG com Read e descreva, painel por painel, antes de concluir:
1. **Espectrogramas (1 e 2)**: harmônicos = linhas horizontais. Contar/espaçar → forma de onda
   (saw: todos os harmônicos caindo ~6 dB/oitava; square/pulse 50%: só ímpares; tri: ímpares caindo 12 dB/oitava;
   sine: uma linha). Linhas que **descem** em notas agudas = aliasing. Faixa larga e borrada = ruído ou unison/detune
   (batimento = linhas "pulsando"). Rampa de pitch nos ecos = envelope de tempo/pitch do delay.
2. **Diferença (3)**: azul em cima = synth mais escuro (abrir cutoff, menos keytrack negativo, menos LP no delay);
   vermelho em cima = synth mais brilhante. Faixa vermelha/azul estreita = ressonância em frequência diferente.
   Diferença que muda com o tempo = envelope de filtro (ENV2 amount/decay) diferente.
3. **Espectro médio (4)**: inclinação geral (brilho), picos (ressonância/formantes), grave (sub, oscilador −1 oit.).
   Curva do synth caindo cedo e forte = cutoff baixo ou 24 dB/oit. onde a referência é 12 dB/oit.
4. **Envelope RMS (5)**: ataque (tempo até o pico), decay (inclinação), sustain (patamar), release; degraus
   periódicos = ecos do delay (distância = tempo; queda por eco = feedback em dB: `fb = 10^(ΔdB/20)`).
5. **Métricas (txt)**: centroide/rolloff maiores = mais brilhante; crest maior = mais transiente/dinâmico;
   planicidade perto de 1 = ruidoso, perto de 0 = tonal; LSD < 6 dB = parecido, > 12 dB = bem diferente;
   bandas com `<-- ajustar` (|Δ| > 3 dB) mostram onde mexer.
6. **Conclusão**: lista de 3–6 ajustes concretos com valores (ex.: "cutoff 2,5 kHz → 4 kHz", "detune 20% → 35%",
   "release 300 ms → 600 ms", "feedback 45% → 60%"), renderizar de novo e repetir até a diferença ficar < 3 dB
   nas bandas importantes. Sempre confirmar pelo ouvido da pessoa (A/B com volume igual).

## Outras análises úteis (snippets)
```python
import numpy as np, scipy.signal as sg
# Resposta de frequência de um efeito a partir do impulso gravado (ir.wav)
H = np.fft.rfft(ir, 1 << 16); f = np.fft.rfftfreq(1 << 16, 1 / sr); db = 20 * np.log10(np.abs(H) + 1e-12)
# Tempo de eco: autocorrelação do envelope / picos do IR
picos, _ = sg.find_peaks(np.abs(ir), height=np.abs(ir).max() * 0.05, distance=int(0.02 * sr))
# Pitch ao longo do tempo (librosa): f0, vflag, _ = librosa.pyin(x, fmin=40, fmax=2000, sr=sr)
# T60 de reverb: integral de Schroeder
edc = 10 * np.log10(np.cumsum(ir[::-1] ** 2)[::-1] / np.sum(ir ** 2) + 1e-12)
```
- Espectrograma "bonito" com librosa: `librosa.display.specshow(librosa.amplitude_to_db(np.abs(librosa.stft(x,
  n_fft=4096)), ref=np.max), sr=sr, y_axis='log', x_axis='time')`.
- Para visual de gráficos (cores, legendas acessíveis) siga a skill `dataviz`.
