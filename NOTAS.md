Versão 1.33.1

- Lay 0x0 favorito: se o jogo estiver 0x0 aos 70 minutos, a saída é com −50% da responsabilidade. A regra vale no app, no Telegram (aviso de saída), na conferência de resultados e no backtest. Como a regra mudou, o teste de validação dessa estratégia recomeça (versão 2).

Versão 1.33.0 — validação, modelo × mercado e confiabilidade

Validação
- Desempenho › Validação das estratégias: o teste que decide se uma estratégia vale dinheiro. Conta só os sinais da versão atual das regras. Mudar um filtro, a odd mínima, a força mínima ou a saída abre uma versão nova e zera a contagem.
- Para cada estratégia mostra entradas (meta de 150), acerto com margem, resultado por entrada e CLV, os dois com a faixa de 95%.
- Situações: Em teste, Aprovada (amostra, lucro e CLV com a faixa toda acima de zero) ou Reprovada.
- Critérios da versão final, com ✓ ou ✗:
  - modelo não pior que o mercado;
  - odd mínima disponível em 90% dos sinais;
  - aviso ao vivo ainda valendo na atualização seguinte;
  - nenhuma queda sem aviso.
- Backtest › Validação fora da amostra: 1 em cada 5 jogos baixados fica fora do simulador de filtros, para conferir se um ajuste funciona em jogos que ele não viu. Os jogos de temporadas baixadas a partir de agora entram numa coluna própria.
- Correlação entre estratégias no Backtest e em Análises: vermelho = ganham e perdem nos mesmos dias.

Previsão
- Análises › Modelo × mercado: compara o erro do modelo com o da odd do mercado sem a margem, nos seus sinais.
- A odd justa do card passa a misturar o modelo com o mercado, com o peso que errou menos. O peso fica perto de 35% enquanto há poucos sinais. Se o modelo não acrescenta nada, a justa fica igual ao mercado e o "tem valor" some. Pode ser desligado em Ajustes › Modelo.
- Stake pelo Kelly calculada sobre essa chance combinada com a própria odd de entrada. Fica menor e mais realista.
- Análises › Ao vivo: calibragem com o ao vivo gravado.
  - Até 60 jogos conferidos, a justa ao vivo e os avisos de odd boa saem marcados como "em teste, informativo".
  - Depois disso, a correção medida passa a valer.

Alertas
- Desempenho › Qualidade dos alertas:
  - se a odd mínima existia no sinal e no apito;
  - quanto você seguiu;
  - quanto deram os sinais que você pulou;
  - se o aviso ao vivo ainda valia na atualização seguinte;
  - a idade do dado no aviso;
  - o tempo até você entrar.

Confiabilidade
- O computador não dorme quando há jogo com sinal nas próximas 3 horas ou rolando. A tela pode apagar.
- Aviso de queda gratuito: cole em Ajustes › Confiabilidade o endereço de ping do healthchecks.io. Se o Radar parar de avisar (PC desligado, sem internet, programa travado), o serviço manda mensagem no seu Telegram.
- Ao voltar de uma parada de mais de 10 minutos, o Radar avisa no Telegram quanto tempo ficou parado e quantos sinais caíram nesse período.
- 3 falhas da API em 15 minutos, cota acima de 90%, chave recusada e limite atingido agora também avisam no Telegram.
- Ajustes › Diagnóstico › Conferência da banca: procura entradas em aberto que já têm resultado, resultados diferentes do histórico, entradas repetidas e entradas sem odd.

Uso
- Modo foco (botão Foco ou tecla Z): a tela Hoje fica só com o painel Agora e os cards, e as abas de análise somem.

Código
- O script do app agora fica dividido em 14 módulos em src/, montados no index.html por tools/build.js. Os testes conferem se os dois estão em dia.
