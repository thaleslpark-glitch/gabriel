---
name: conferir-pedido
description: Use em todo pedido da pessoa com várias partes (≥3 itens), comandos longos, após rajada de ajustes, ou quando ele disser "conferir", "auditoria", "fez tudo?", "faltou algo?", "execute tudo que pedi". Quebra o pedido em itens numerados, acompanha a execução de cada um e termina com uma tabela ✅/❌ item por item, sem esquecer nada.
---

# Conferir pedido item por item

## No início
1. Releia a mensagem inteira (inclusive parênteses e colchetes — costumam ter instruções importantes).
2. Liste TODOS os pedidos como itens numerados, inclusive os implícitos (ex.: "faça o sugerido" =
   cada item da proposta anterior). Se houver tarefa-ferramenta (TaskCreate), crie uma tarefa por item.
Se algum item fugir do objetivo final da frente , sinalize em 1 linha sem travar o restante.
3. Mostre a lista à pessoa em poucas linhas e já comece — não espere confirmação.

## Durante
- Marque cada item como em andamento/concluído assim que mudar (TaskUpdate).
- Uma linha de status ao concluir cada etapa (sem tela parada esperando o lote inteiro terminar).
- Se um item estiver bloqueado (sem acesso, sem permissão), registre o motivo e siga com os outros.

## No fim (obrigatório)
Releia a mensagem original mais uma vez e mostre:

| # | Pedido | Status | Onde / como verificar |
|---|--------|--------|------------------------|
| 1 | ... | ✅ feito / ⚠️ parcial / ❌ bloqueado | arquivo, link ou comando |

Para cada ⚠️/❌: o motivo e o próximo passo exato. Nunca diga "feito" sem ter verificado
(abrir o arquivo, rodar o comando, ver a saída).
Se for entrega de jogo/app, feche com o link jogável (ou caminho exato do HTML). Se precisar de decisão, faça no máximo 1 pergunta fechada (opção recomendada primeiro).
