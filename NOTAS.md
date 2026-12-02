Versão 1.21.0

Correções
- Over 1.5 (e qualquer estratégia que saiu do modo sombra) volta a entrar no "Resultado do dia". Os sinais de hoje passam a seguir o modo sombra atual da estratégia, e o "Acerto hoje" e o resultado usam exatamente os mesmos sinais.
- O "necessário" dos lays passa a usar a perda média real dos seus Reds conferidos (inclusive quando o placar do lay acontece depois da saída), assim que houver 8 ou mais. Antes usava só a média dos cenários de saída.
- O simulador de filtros calculava o lucro dos lays com a "perda na saída" antiga, ignorando os cenários (0x0 aos 70', HT 0x1…). Agora usa os cenários.

Cartões
- O contexto dos times segue sempre o mesmo padrão: posição na tabela (verde na briga pelo topo, vermelho na luta contra o rebaixamento; passe o mouse para ver a zona), aproveitamento em % e os últimos 5 jogos. Copas sem tabela mostram só aproveitamento e forma.
- As estratégias de um jogo ficaram compactas, em duas linhas: estratégia, força e resultado em cima; odd justa, odd da exchange (verde quando tem valor), selo "Tem valor"/"Sem valor" e o movimento desde a abertura embaixo. O horário da consulta e a média das casas ficam no mouse sobre a odd da exchange.
- Nos dias passados, a linha de odds aparece com a odd registrada antes do jogo (e some quando não há nenhuma).

Filtros
- Hoje: dá para marcar várias estratégias ao mesmo tempo (ex.: Over 0.5 HT + Lay 0x3). Sinais, acerto e resultado do dia somam só as marcadas. "Todas" ou "limpar" desfaz.
- Desempenho, Análises e Histórico: o filtro de estratégia virou uma lista com caixas de marcar, com a mesma soma.

Revisão visual
- Eixos dos gráficos com números redondos passando pelo zero.
- Gráficos verdes e vermelhos legíveis no tema claro; "Pior dia" no vermelho do tema.
- Coluna de acerto do Histórico alinhada.
- Força mínima e Sombra alinhadas em coluna na tela de Estratégias.
- Títulos dos indicadores não quebram mais em duas linhas.
- "Lucro no período" da banca explica que é a soma das entradas (a "Banca" usa juros compostos, por isso os dois podem diferir um pouco).
