# PC Saúde — botão flutuante de limpeza e saúde do PC

Botão redondo sempre visível no canto da tela, mostrando a RAM em uso (anel verde/amarelo/vermelho) e a CPU.

- **Clique**: abre o painel. **Arrastar**: muda de lugar (a posição fica salva). **Botão direito**: menu rápido e "Esconder por 1 hora".
- **Bolinha vermelha**: alerta automático (disco com menos de 10% livre, disco com defeito, memória esgotada nas últimas 24h). Checa a cada 15 min.
- **Pode sair da tela** (padrão: ligado; liga/desliga no botão direito): dá para empurrar o botão até 90% para fora em qualquer borda. Até 50% fora, continua a bola com o % (cortada na borda). Mais de 50% fora, a bola vira uma faixa colada na beirada (cor do anel; vermelha se a CPU passar de 85%). Clique ou arraste a faixa para trazer de volta. O limite é a união de todas as telas, então ele pode ficar na emenda entre o monitor de cima e o de baixo, metade em cada. Desligado, ele fica inteiro dentro da área útil de uma tela.
- **Posição salva** (inclusive cortada na borda). Se um monitor for desligado e o botão sumir de todas as telas, ele volta inteiro para a borda mais próxima (ao abrir e a cada 2 s). O painel abre na tela onde o botão está.
- **Anel vermelho fino por fora**: CPU acima de 85%.
- **Limpeza automática**: se a última limpeza foi há mais de 7 dias, faz uma Limpeza rápida sozinha ao abrir.

## Painel
- **Limpeza rápida**: temporários, caches (navegadores só se estiverem fechados), pip/npm, miniaturas, lixeira, DNS. Só apaga arquivos com mais de 1 hora.
- **Limpeza profunda (admin)**: tudo acima + Windows\Temp, cache do Windows Update, relatórios de erro, Limpeza de Disco do Windows, DISM, e roda CCleaner (/AUTO) e BleachBit (preset) se estiverem instalados.
- **Liberar RAM**: compacta a memória dos programas (sem mexer no Ableton e no áudio). Com o RAMMap instalado também esvazia a memória em espera.
- **Relatório de saúde + upgrades**: HTML com nota 0-100, hardware, discos, RAM, áudio, erros do Windows, lixo e a lista do que fazer/comprar, em ordem de urgência.
- **Diagnóstico do Windows** (perfmon /report), **Histórico de travamentos** (Monitor de Confiabilidade), **Reparar Windows** (DISM + SFC), **Varredura Defender**, **Testar RAM**.
- **Ajustes**: plano Alto desempenho, paginação automática, apps na inicialização, Sensor de Armazenamento.
- **Programas integrados**: CCleaner, BleachBit, WizTree, CrystalDiskInfo, Autoruns, Process Explorer, RAMMap, LatencyMon, HWiNFO, Malwarebytes, O&O ShutUp10++, Revo. Mostra "Abrir" se já estiver instalado e "Instalar" (via winget) se não.

## Instalar
Clique com o botão direito em `install.ps1` > Executar com o PowerShell. Cria atalho na Inicialização e na Área de Trabalho.

## Dados
`%LOCALAPPDATA%\PCSaude\` — config.json, historico.log, relatórios HTML.

## Para remover
Botão direito > Sair. Apague o atalho "PC Saúde" de `shell:startup` e da Área de Trabalho, e a pasta.
