# Referências open-source (links verificados em 12/2026)

Use para **estudar técnicas**; respeite as licenças se reaproveitar código (e cite). Nada de skins/logos de terceiros.

| Projeto | O que é | Link | Licença / notas |
|---|---|---|---|
| audioMotion-analyzer | Analisador de espectro JS de alta resolução, sem dependências (bandas de oitava, LEDs, radial, picos, escalas log/bark/mel) | https://github.com/hvianna/audioMotion-analyzer — npm `audiomotion-analyzer` | AGPL-3.0: estudar ideias; copiar código obriga abrir o seu sob AGPL |
| audioMotion (player) | Player web completo que usa o analisador | https://github.com/hvianna/audioMotion.js | idem |
| Butterchurn | Implementação WebGL do visualizador MilkDrop (presets em `butterchurn-presets`) | https://github.com/jberg/butterchurn — npm `butterchurn` | MIT; requer WebGL 2. API: `butterchurn.createVisualizer(audioCtx, canvas, {width, height})`, `connectAudio(node)`, `loadPreset(p, blendSec)`, `render()` por frame |
| projectM | Reimplementação do MilkDrop como biblioteca C++ multiplataforma (OpenGL) | https://github.com/projectM-visualizer/projectm | LGPL-2.1; não vem com presets |
| JUCE (exemplos) | `SimpleFFTDemo`, `AudioVisualiserComponent`, tutorial "Visualise the frequencies of a signal in real time" | https://github.com/juce-framework/JUCE (pasta `examples/`) | AGPLv3/comercial |

Como usar cada um aqui:
- **Túnel de feedback / modo psicodélico pesado**: estudar o pipeline do Butterchurn (warp shader por vértice →
  composite shader, 2 render targets ping-pong) e reproduzir uma versão própria simples; ou oferecer um modo
  "MilkDrop" opcional usando o pacote `butterchurn` (MIT) carregado por CDN, com crédito.
- **Barras precisas e bandas de oitava**: ver como o audioMotion calcula bandas fracionárias de oitava e
  "LED bars"; reimplementar com código próprio (licença AGPL).
- **VST/desktop**: projectM como referência de arquitetura (não embutir no VST sem checar LGPL e build).
