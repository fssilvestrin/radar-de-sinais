Versão 1.24.0

Backtest por minuto
- Novo quadro "Gols por faixa de minuto" na estratégia selecionada do Backtest, com as faixas 1–15', 16–30', 31–45', 46–70' e 71–90' (acréscimos do 1º tempo contam em 31–45' e os do 2º em 71–90').
- Para cada faixa: % de jogos com gol, % em que o mandante marcou, % em que o visitante marcou, gols por jogo e em que faixa saiu o primeiro gol do jogo. Também mostra quantos terminaram 0x0.
- Coluna "Todos os jogos": a mesma conta para todos os jogos baixados, para comparar se os sinais da estratégia têm mais ou menos gol que a média em cada faixa.
- O botão "Buscar minutos de todos" busca o minuto dos gols de todos os sinais da estratégia (1 consulta a cada 20 jogos) e guarda no computador. Jogos com lances incompletos na API ficam fora da conta.

Da versão 1.23.0
- Linha "Gols" com o minuto de cada gol nos cartões e tabela "Jogos" no Backtest.
