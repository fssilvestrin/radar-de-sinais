Versão 1.29.0 — correções da auditoria

Seus dados
- Histórico, banca, fila de sinais e base agora ficam em arquivos do programa, sem o limite de ~5 MB que enchia em cerca de 3 meses. A mudança é automática na primeira abertura.
- Chaves de um dia só (odds, tabelas, mensagens do Telegram) são apagadas depois de 7 a 14 dias.
- Sinais de dias atrás (PC desligado) são conferidos ao ligar, em vez de serem apagados.
- Jogo suspenso continua na fila; adiado ou cancelado fecha a entrada da banca como "Anulada".
- Restaurar backup confere tudo e, se algo não couber, desfaz e mantém seus dados.
- O backup completo roda no máximo a cada minuto (antes rodava a cada placar ao vivo).
- A chave da API e o token do Telegram saíram do backup e ficam num cofre do Windows.
- A atualização automática confere o código de verificação (hash) do instalador antes de instalar.

Números que batem
- Corrigir um resultado no Histórico agora corrige a entrada ligada na banca e o resultado do dia. Se você mudar o resultado na própria banca, vale o da banca.
- O gráfico do Desempenho deixa de contar as entradas cortadas e da sombra, como a tabela.
- A curva da banca soma as entradas, a mesma regra do resultado do dia.
- Over HT: se a API ainda não preencheu o placar do intervalo, vale o placar do jogo (antes dava Red falso).
- Jogos que passam da meia-noite continuam com acompanhamento ao vivo, alerta de saída e Green/Red no Telegram.
- O alerta de saída do lay manda o aviso de atenção e também o "saia agora".
- O contador de requisições segue o horário da API (zera às 21h).

Backtest e valor
- Lays: jogos sem o minuto dos gols em que a saída pode ter acontecido ficam de fora, em vez de estimados (isso inflava o acerto).
- Lances que não fecham com o placar (gol contra) não são usados; jogos sem resposta são buscados de novo.
- Odd justa corrigida pelo backtest (com 150+ jogos), com a etiqueta "justa calibrada".
- Lays não marcam mais "tem valor" pela odd da casa de apostas, e a odd mostra o nome de onde veio.
- O "Necessário" usa a mediana das suas odds reais quando há 10 ou mais.
- Etiqueta "aproximado" nas estratégias em que o backtest não reproduz exatamente o filtro ao vivo.
- Ligas com grupos ou conferências passam a ter a posição na tabela.
- As previsões da aba Amanhã são reaproveitadas no dia seguinte.

Mais rápido e mais fácil de cuidar
- Redesenho da tela cerca de 6 vezes mais rápido com histórico grande.
- Ajustes › Diagnóstico mostra o espaço usado e os últimos erros, com botão para copiar.
- Testes automáticos rodam antes de cada publicação.

Visual
- Indicadores e faixas de números no mesmo padrão em todas as telas, também no tema claro.
- Filtros alinhados numa linha; em janelas médias, indicadores em 2 colunas, estratégias sem cortes e barra lateral sem sobreposição.
