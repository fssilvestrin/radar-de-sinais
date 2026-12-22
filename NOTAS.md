Versão 1.84.0 — Over 0.5 HT · aberta

- Estratégia nova, para ter mais entradas de Over HT: filtros da v2 um pouco mais largos (chance de 0x1 até 5,6%, mandante sofre até 1,1 gol em casa, fica sem marcar em até 11% dos jogos em casa). É secundária e vale em todas as ligas ligadas.
- Sem trava de odd: ela não filtra por odd nem tira do resultado o sinal que não chegou a uma odd mínima. A conferência da odd é sua.
- "i" ao lado do nome da estratégia, no computador e no celular, com a odd mínima por momento, só com 0x0: antes do jogo 1,36 · 10' 1,51 · 20' 1,78 · 25' 2,02 · 30' 2,41.
- Quando a v2 ou a Over 0.5 HT original já passou no jogo, a aberta não aparece (é a mesma aposta).

Versão 1.83.0 — Exportação do histórico com as odds

- O CSV do histórico ganhou: situação de cada sinal (conta, não chegou na odd, sombra, fora do limite do dia...), odd de entrada, odd inicial, odd antes do jogo, odd e minuto em que chegou à entrada, melhor odd vista, odds da exchange, a sua odd, resultado da saída, minutos dos gols e versão do filtro. Vale também para os sinais antigos que já tinham esses dados guardados.
- Correção: jogo anulado saía como "Red" no CSV; agora sai como "Anulado".

Versão 1.82.0 — Página do celular nova

- Seções Ao vivo, Próximos e Encerrados, com filtro por estratégia e resumo do dia no topo (green, red, resultado em % da banca e abertos).
- "Saia agora" em destaque quando a saída do método acontece (com o que fazer, por exemplo sair na odd do 0x2), e o plano de saída de cada sinal.
- Odds Justa, Entrada, Agora, Exchange (com setinha, "tem valor" e a razão 0x3 ÷ 0x2 no trading) e Inicial; stake sugerida; botão "Abrir no Ticklay".
- Toque no card para ver os detalhes: posição, aproveitamento e forma dos times, chance de seguir o placar até a saída, pressão a cada 5 min e o motivo do sinal.
- Abas novas: Quase sinais (hoje e amanhã), Amanhã (prévia), 7 dias (resultado por estratégia) e Calculadora (Back/Lay, Lay/Back e Lay 0x3, funciona sem o PC).
- Avisa quando os dados estão velhos (PC desligado, dormindo ou fora do Wi-Fi). Com a página aberta, vibra em sinal novo e mais forte em "Saia agora".
- Tema claro ou escuro conforme o celular, cores de cada estratégia iguais às do PC, fonte Inter e contagem regressiva para os próximos jogos.
- Para de consultar o PC com a tela apagada ou em outra aba (economia de bateria).
- Ajustes › Celular mostra um QR code com o link. "Adicionar à tela inicial" abre a página como app, em tela cheia.

Versão 1.81.0 — Mais da exchange (Ticklay)

- "Tem valor" na célula Exchange: aparece quando a odd da exchange, já com a comissão dos Ajustes, passa da odd justa (no lay, quando arrisca menos do que a justa permite).
- Setinha na célula Exchange: mostra se a odd subiu ou caiu entre a primeira e a última leitura antes do jogo.
- A odd justa mistura o modelo com a exchange (média de back e lay, sem margem) quando há leitura recente; sem leitura, continua com a casa.
- Base de odds reais: cada sinal, inclusive secundárias e sombras, guarda a primeira e a última odd da exchange do seu mercado e do 0x2/0x3 do jogo. Vai para o histórico quando o jogo é conferido. As sombras entram depois dos sinais de verdade e são lidas só duas vezes.
- Análises → Contra a exchange: resultado de cada estratégia se a entrada fosse no preço da exchange (com 30 sinais ou mais, diz se ela ganha do mercado ou só da casa).
- O botão do Ticklay ficou pequeno, ao lado do ícone do Sofascore.

Versão 1.80.0 — Odds da exchange (Ticklay)

- Botão "Ticklay" no card de cada jogo com sinal: abre o jogo direto no Ticklay. Se o jogo não for encontrado, abre o site e copia o nome (Ctrl+K e colar).
- Célula "Exchange" ao lado da odd da casa: preço de lay nos lays e de back nos backs, lido no Ticklay (passe o mouse para ver back, lay e quando foi lido).
- Lay 0x3 · trading: mostra a razão real da exchange (lay do 0x3 ÷ back do 0x2) com a cor da faixa, e a conferência do resultado passa a usar essas odds.
- Cuidados para não arriscar a conta: só leitura e sem login (sessão própria, sem cookies); só jogos que viraram sinal e só antes do início; uma leitura por minuto no máximo, 6 s entre chamadas, até 200 por dia; jogo não encontrado não é procurado de novo por 6 h; se o site recusar, para até o dia seguinte. Liga e desliga em Ajustes → Odds da exchange (Ticklay).
- Se o Ticklay mudar ou sair do ar, o app segue como antes, com as odds da casa e do modelo.

Versão 1.79.0 — Lay 0x3 · trading mais seletiva

- A Lay 0x3 · trading passava em cerca de 1 de cada 3 jogos. Agora usa os mesmos filtros do bot: razão 0x3 ÷ 0x2 até 2,2; mandante com 1,8 ou mais gols marcados e 1,2 ou mais sofridos nos últimos 10 em casa; visitante com 1,2 ou mais gols marcados e 1,5 ou mais sofridos nos últimos 10 fora. No backtest, passa cerca de 1% dos jogos.
- Ela passou de principal para secundária: só entra quando nenhuma estratégia principal pega o jogo.

Versão 1.78.0 — Calculadora de trading

- Aba nova em Operar → Calculadora (atalho 8), logo abaixo de Minha banca, no formato das calculadoras de trading: um card com os campos um embaixo do outro e o resultado em linhas.
- Back/Lay: quanto apostar no lay para sair de um back (com botão de copiar) e a perda ou o lucro travado.
- Lay/Back: quanto apostar no back para sair de um lay, a partir da responsabilidade.
- Lay 0x3: razão entre a odd do 0x3 e a do 0x2, com o semáforo (até 2,2 entra, acima de 2,7 não entra), quanto o red vale em greens, a odd mínima do 0x2 e os três cenários do método.
- Usa a unidade que você digitar (não lê nem mostra a banca). A comissão vem dos Ajustes e dá para mudar só na calculadora. Os últimos valores ficam guardados.

Versão 1.77.0 — Lay 0x3 · trading

- Estratégia nova nas principais, logo depois do Lay 0x3 v2: Lay 0x3 · trading. Entra antes do jogo e confere pelo método de trading: gol do mandante no 1º tempo = green cheio; 0x0 no intervalo = sai com metade do green; gol da zebra no 1º tempo = sai na odd do 0x2 de antes do jogo, com red = (odd do 0x3 ÷ odd do 0x2 − 1) stake.
- Filtro novo "0x3 ÷ 0x2" (razão entre as odds do 0x3 e do 0x2 pelo modelo). A estratégia entra com razão até 2,4, a faixa que ficou positiva no backtest de 2022–26.
- Na conferência, o red usa a sua odd de entrada e a odd do 0x2 da casa antes do jogo; sem a odd da casa, usa as odds do modelo.
- Avisos de saída (computador e Telegram) quando a zebra marca no 1º tempo (com a odd do 0x2 para sair) e no 0x0 do intervalo.
- O Lay 0x3 e o Lay 0x3 v2 continuam como estavam.

Versão 1.76.0 — gráfico de pressão mais simples e ajustes do ao vivo

- Gráfico de pressão (card, mesa e lista): traços finos a cada 5 min, mandante para cima e visitante para baixo, sem legenda e sem fundo; ponto amarelo no minuto atual, pontinhos no eixo para os gols e a régua 0' · INT · 90'.
- "Chance de seguir 0x0 até a saída" saiu do bloco da estratégia e foi para baixo do gráfico, na mesma linha da chance de gol nos próximos 10'.
- Saiu a faixa amarela "Odd da casa X% abaixo da justa". A odd ao vivo fica verde quando está dentro da entrada, sem o "· casa". Nos lays, a regra continua por trás: odd da casa muito abaixo da justa ao vivo não marca "chegou" nem "Dentro da entrada" (o motivo aparece ao passar o mouse na odd).
- Lista: "chegou · 1'" vira só "✓ 1'" e a estrela tem espaço reservado, sem nada encostar nela.

Versão 1.75.0 — ajustes da auditoria (telas, cores, tipografia e dados)

- Tema claro: números negativos (Banca, Histórico, Análises, Backtest) e outros textos que usavam cores do tema escuro agora usam as cores do tema; nenhum texto das telas principais fica abaixo de 3:1 de contraste, nos dois temas (teste automático novo).
- Backtest: a temporada do ano atual entra na lista (marcada como "atual").
- Cores das estratégias: cada uma tem cor própria, sem pares parecidos, e uma versão mais escura no tema claro.
- Tela Estratégias: na mesma ordem de prioridade do Hoje, com os grupos Principais / Secundárias / Reserva; "versão N" das regras virou "regras rev. N" (para não confundir com o "v2" do nome).
- "Lay 0x3 v2" passa a se chamar "Lay 0x3 · favorito forte v2" (só se o nome ainda era o original). "1x0" não vira mais "1×0" em algumas telas.
- Zero (ou o que aparece como 0,0%) fica neutro, sem verde nem vermelho.
- Análises: a legenda de "Estratégia × liga" não fala mais de uma tabela "acima".
- Desempenho: o acerto mostra a margem de erro inteira (forma curta: 133G · 37R · margem 71–84%).
- Banca: os gráficos por estratégia mostram 5 estratégias (as com mais entradas) e dá para trocar clicando nos nomes; o winrate só aparece a partir de 5 entradas. Na tabela de Entradas, a etiqueta back/lay fica sempre no mesmo lugar, o nome numa linha só e o cabeçalho sem quebra.
- Lista do Hoje: nome de estratégia comprido termina em reticências; sem a linha "— · — · —" quando faltam odds 1X2; as odds não encostam mais na estrela.
- Tipografia: letra mínima de 11 px; escala de tamanhos com números inteiros (11, 12, 13, 14, 15, 18, 24, 32), mais nítida no Windows; pesos 400/500/600/700; um único espaçamento nos títulos em caixa alta.
- Por dentro: o arquivo de estilos foi limpo (660 regras repetidas ou sobrescritas removidas, sem mudar a aparência, conferido tela a tela).

Versão 1.74.0 — pressão ao vivo, odd da casa nos lays, reação do mandante

- Faixa "Pressão a cada 5 min" logo abaixo do placar, no card e na mesa (na lista, uma versão compacta): barras do mandante para cima e do visitante para baixo, com os gols marcados. Barra mais forte = o time produziu 1,5x ou mais do que se esperava dele antes do jogo. Sai das fotos que o app já grava a cada leitura ao vivo.
- Lays: quando a odd ao vivo (de casa de apostas, não da exchange) fica mais de 25% abaixo da justa ao vivo, ela não conta como "chegou" nem como melhor odd. A coluna Ao vivo fica amarela com "casa" e aparece o aviso "Odd da casa X% abaixo da justa ao vivo · não conta como chegou".
- Lays de placar com o mandante sem gol (Lay 0x1, Lay 0x3): "Reação do mandante depois do gol", comparando a pressão dele depois do gol sofrido com os 10 minutos antes (reagiu, reação moderada ou sem reação).
- Lays de placar: "Chance de seguir 0x1 até a saída (70')" (ou até o intervalo / até o fim, conforme a regra de saída da estratégia).

Versão 1.73.0 — aba Quase sinais

- Nova aba "Quase sinais" no menu Operar, entre Hoje e Minha banca: os jogos barrados por um único filtro de uma estratégia ligada, com Ontem, Hoje e Amanhã (Amanhã usa a prévia).
- Cada jogo mostra a estratégia, o filtro que barrou e quanto faltou (ex.: "185 · precisa ≥ 200 · faltou 15"), com uma barrinha de proximidade do corte, a odd do mercado e o resultado: Green/Red com placar, ao vivo com minuto, ou "A jogar".
- Resumo do dia: quantos quase sinais, quantos teriam dado Green e Red, o acerto deles nos últimos 30 dias contra o dos sinais e o lucro hipotético em % da banca. Nada disso entra no Hoje, no Desempenho nem na Minha banca.
- Filtros por estratégia e por situação (Green, Red, Ao vivo, A jogar).
- A tabela "Filtros que mais barram" (últimos 30 dias) e a lista "Todos os jogos analisados hoje" saíram de Análises e ficam só nesta aba.
- O app passa a guardar o nome do jogo e o valor de cada filtro que barrou. Nos jogos analisados antes desta versão, o valor vem dos números guardados do jogo, quando existem.

Versão 1.72.0 — ajustes do card e da tabela

- "Chegou" agora fica embaixo da Entrada ("✓ chegou · 25'" ou "antes do jogo"), no card, na mesa e na lista, no lugar da linha solta.
- Quando a odd ainda não chegou, embaixo da Entrada aparece a melhor odd vista: "máx." no back e "mín." no lay, com o minuto ("até agora" enquanto o jogo corre). Vale para sinais a partir desta versão.
- Lista: as bolinhas de resultado não sobem mais na estrela; com muitas estratégias, quebram em linhas de até 4.
- A setinha do título "Oportunidades secundárias" (e de cada estratégia secundária) volta a abrir e fechar: o efeito de "aperto" dos botões tirava a ponta direita de baixo do mouse.
- Etiquetas de tabela: em ligas divididas em fases (Áustria, Escócia e similares), o "grupo de rebaixamento" deixou de ser tratado como zona de rebaixamento — o 2º colocado não aparece mais como "ameaçado de rebaixamento". Nessas ligas o card não mostra etiqueta de disputa. Repescagem (play-off) aparece como "playoff contra o rebaixamento".

Versão 1.71.0 — odd de agora, "chegou a", secundárias recolhidas e resultado por estratégia

- Nova coluna entre Entrada e Inicial, no card, na mesa e na lista: "Agora" (odd do mercado antes do jogo) ou "Ao vivo · 23'" (odd ao vivo da última atualização). Fica verde quando está dentro da entrada. Jogo começado sem odd ao vivo do mercado mostra "—" e o selo "Sem odd ao vivo", em vez de repetir a odd de antes do jogo.
- Quando a odd já tocou a entrada, aparece "✓ Chegou a 1,38 aos 23'" (ou "antes do jogo") — o sinal já conta no resultado.
- A seção "Oportunidades secundárias" fica recolhida, só com o título e a contagem (e o resumo green/red depois do jogo); um clique abre. Abre sozinha se você anotou entrada numa delas.
- Na lista, a bolinha do jogo virou uma bolinha por estratégia, na ordem das linhas (verde, vermelha ou cinza quando não conta). Passe o mouse para ver o lucro de cada uma.

Versão 1.71.0 — odd de agora e ao vivo no card

- Card, mesa e lista ganharam a coluna "Agora" (antes do jogo, a odd do mercado naquele momento) que vira "Ao vivo · minuto" durante o jogo. Fica verde quando está dentro da entrada. Jogo começado sem odd ao vivo do mercado mostra "—" e o selo "Sem odd ao vivo", em vez de repetir a odd de antes do jogo.
- Quando a odd já tocou a entrada, aparece "Chegou a 1,38 aos 23'" (ou "antes do jogo") e que o sinal já conta no resultado. Fica também depois do jogo.

Versão 1.70.0 — avisos de entrada e de saída, chegada da odd

- Aviso no computador quando a odd de um sinal chega à entrada (antes do jogo ou ao vivo, com o minuto). Vários ao mesmo tempo viram um aviso só. Liga e desliga em Ajustes → Notificações.
- Aviso no computador na hora da saída combinada (intervalo do Lay 0x3, 70' do Lay 0x1 e outras). Se você anotou a entrada, o card mostra o campo "Anotar saída" para gravar a odd em que saiu; a Banca e o resultado passam a usar essa odd.
- Análises → Validação ganhou "Chegada da odd": por estratégia, em quantos sinais a odd chegou à entrada, em que minuto costuma chegar e o acerto só desses, comparado com o acerto geral.
- Por dentro: cada sinal passa a ter um status único (sinal, secundária, não chegou na odd, limite do dia, sombra…) e todas as contas usam esse status. Testes diretos das contas de lucro, comissão e saídas.

Versão 1.69.0 — só conta o sinal que chegou à odd

- A partir de amanhã (13/12), um sinal só conta no resultado se a odd do mercado chegou à odd de entrada: antes do jogo, pelas odds do dia, ou ao vivo, pelas odds ao vivo (o app grava a odd e o minuto em que chegou). Sinal que não chegou e sem entrada anotada aparece no card como "Não chegou na odd" (ou "Sem odd para conferir", quando o mercado não teve odd) e fica fora do resultado do dia, do resultado do jogo, do Desempenho e da Validação. Se você anotar a entrada em Minha odd, volta a contar. Os dias anteriores não mudam.
- O Telegram avisa "não chegou na odd (não conta)" no lugar de Green/Red nesses casos.
- Over 0.5 FT saiu das principais e virou secundária.
- Pares de segunda entrada revistos com a ordem nova: ficam Over 0.5 HT v2 + Back Mandante, Lay 0x1 v2 + Back Mandante e Over 0.5 HT + Over 1.5. Os outros não somavam lucro sem piorar a pior queda, ou tinham poucos jogos. Dá para religar em Ajustes.

Versão 1.68.1 — correção

- Oportunidade secundária que estava fora da conta (por exemplo, a versão original desconsiderada porque a v2 entrou no jogo) aparecia no card e somava no resultado do jogo e no total de Encerrados. Agora não aparece e não soma; o resultado do dia, o Desempenho e a Banca já estavam certos.

Versão 1.68.0 — foco em Over 0.5 HT, Lay 0x1 e Lay 0x3

- Três estratégias novas, mais exigentes, no topo das principais: Over 0.5 HT v2 (filtros da original + mandante falha em marcar em casa ≤ 11%), Lay 0x1 v2 e Lay 0x3 v2 (filtros da original + Elo do mandante ≥ 200 acima do visitante). Odd de entrada, mercado e saídas iguais às originais.
- Quando a v2 passa no jogo, a original é desconsiderada: não vira sinal nem oportunidade secundária e não conta. Quando só a original passa, ela conta normalmente.
- Nova ordem das principais: Over 0.5 HT v2, Lay 0x1 v2, Lay 0x3 v2, Over 0.5 HT, Lay 0x1, Back Mandante, Over 1.5, Lay 1x0, Over 0.5 FT. Lay 0x3 original continua na reserva.
- As originais não mudam de filtro: histórico, Desempenho e Validação delas continuam. Backup das estratégias de antes guardado.
- Pares de segunda entrada das originais copiados para as v2 (em Ajustes aparecem com o backtest da original). Um par agora vale nos dois sentidos, então a ordem de prioridade não desliga pares.

Versão 1.67.0 — lucro pela odd em que você entrou

- Em todo o app (Hoje, Desempenho, Histórico, Validação, resumo do Telegram e faixa de odd das estratégias), o lucro de um sinal com entrada anotada sai da sua odd de entrada, da sua stake e da odd de saída, se houver. Sinais sem entrada continuam pela odd do mercado antes do jogo.
- Correção: as entradas da Banca só fechavam quando você abria a aba Minha banca; até lá, o Hoje e o Desempenho usavam a odd antes do jogo. Agora fecham junto com a conferência dos resultados.
- "Você × sinal" continua comparando com a odd antes do jogo, de propósito.

Versão 1.66.0 — secundárias em todas as contagens

- Filtros do topo do Hoje ("Todas", cada estratégia, Tudo/Ligas/Copas) passam a contar as oportunidades secundárias, igual a "Sinais hoje".
- Filtrar por uma estratégia que só aparece como secundária mostra os jogos dela (antes a tela ficava vazia) e conta só ela nos números do dia.
- Página do celular mostra as oportunidades secundárias, marcadas e mais apagadas.
- Resumo do Telegram diz quantos dos sinais são oportunidades secundárias (o Telegram só envia alerta dos sinais principais).
- O resultado de cada jogo (bolinha na lista e na mesa) soma as oportunidades secundárias.
- Backtest › Seleção do dia: conta todas as estratégias que passaram nos jogos escolhidos, como o Desempenho faz agora.
- Minha banca: as linhas das entradas ficavam desalinhadas perto do Lucro. Corrigido.

Versão 1.65.0 — ao vivo logo abaixo do placar

- No card e na mesa, a linha do tempo, a chance de gol nos próximos 10', os avisos (artilheiro fora, time mexido, desfalques, pouco descanso), os gols com minuto e as expulsões ficam logo abaixo do placar, antes dos sinais.
- Correção: a setinha da oportunidade secundária não recolhia quando havia entrada anotada. Agora recolhe; recolhida, mostra o selo "Entrei a" com a odd.

Versão 1.64.0 — oportunidades secundárias entram na conta

- As oportunidades secundárias que aparecem nos cards passam a contar como os outros sinais, com ou sem entrada anotada: em "Sinais hoje", no acerto do dia, em Encerrados (Green/Red), no resultado do dia e no Desempenho de cada estratégia.
- Ficam de fora só as de jogos que não entraram nos cards (cortados pelo limite do dia) e as de estratégias em sombra. Essas continuam medindo a estratégia na Validação.
- As oportunidades secundárias já guardadas hoje passam a contar quando o jogo teve sinal.

Versão 1.63.0 — oportunidades secundárias

- "Também passou" virou "Oportunidades secundárias", com título em verde, em caixa alta e com ícone, no card, na mesa e na lista.
- No card e na mesa, cada oportunidade secundária aparece recolhida, só com o nome. Um clique abre as odds (Justa, Entrada, Inicial) e o campo Minha odd; outro clique recolhe. Depois de anotar uma entrada nela, fica sempre aberta.
- Correção do texto da 1.62: com segunda entrada, o jogo conta uma vaga só no limite do dia. As duas entradas somam na exposição do dia.
- Pares de segunda entrada revistos: os três com Ambas Marcam foram desligados (com Over 1.5, uma nunca protege a outra; com Over 0.5 FT, amostra pequena; com Lay 0x1, lucro pequeno) e Over 1.5 + Back Mandante foi ligado. Dá para mudar em Ajustes → Geral → Regras de entrada.

Versão 1.62.0 — estratégias que perdiam o jogo para outra

- Segunda entrada no mesmo jogo, só para pares medidos no backtest (2022–2026) que somaram lucro sem piorar a pior sequência de perdas. Ligados de fábrica: Over 0.5 HT e Lay 0x1 junto com Back Mandante, Over 1.5 ou Over 0.5 FT. No máximo 2 entradas por jogo; as duas ocupam vaga no limite do dia. Os pares ficam em Ajustes → Geral → Regras de entrada, onde dá para ligar ou desligar cada um (outros 5 pares aprovados vêm desligados).
- "Também passou": quando uma estratégia passa num jogo mas outra fica com a entrada, ela aparece no cartão, na mesa e na lista logo abaixo dos sinais, com odds, entrada e Minha odd. Não entra na conta do dia; se você anotar uma entrada nela, vai para a Banca normalmente.
- Essas alternativas têm o resultado conferido e contam na Validação da estratégia. No Desempenho, aparecem à parte ("+N alternativas · X%"), fora do acerto principal.
- O Backtest (seleção do dia) também considera a segunda entrada dos pares ligados.

Versão 1.61.1 — celular só na rede de casa

- A página do celular passa a recusar qualquer acesso que não venha da rede local (Wi-Fi de casa). Antes, ela respondia em todas as redes do computador.

Versão 1.61.0 — experiência de uso

- Análises organizada em três grupos: Estratégias e entradas, Modelo e mercado, Ao vivo e saídas.
- Regras de entrada (comissão, força mínima nas copas, cancelar com odd contra, uma entrada por jogo e por tipo) saíram do meio da tela de Estratégias e foram para Ajustes → Geral → Regras de entrada.
- Ajustes mais enxutos: Diagnóstico, Confiabilidade e Modelo aparecem só com "Mostrar ferramentas avançadas". O editor de filtros em JSON também.
- A introdução ganhou o passo "Como usar no dia a dia" (sinais, entrada pela odd limite, Minha odd, Desempenho e Glossário).
- O lembrete de revalidar as estratégias virou uma faixa no topo da tela Hoje, com botão para abrir o Backtest e para dispensar no dia (antes era um aviso que sumia em 7 segundos).

Versão 1.60.0 — padronização visual e telas menores

- Tema claro: verde da marca e dos resultados mais escuro, com contraste de leitura (antes 3,7:1, agora acima de 4,5:1).
- Pesos de fonte padronizados: de 11 variações para 5.
- Cards e mesa: a coluna Odd dos times some quando nenhum dos dois tem odd 1X2 (antes ficava "—" nos dois).
- Chip de estratégia na tela Hoje: o percentual é o acerto do dia só com resultados conferidos (antes mostrava 0% antes dos jogos).
- Desempenho: a tabela por estratégia cabe sem rolagem lateral até 900 px (colunas de apoio somem em telas menores).
- Validação: a coluna CLV some abaixo de 1.280 px; tabelas cruzadas de Análises com cabeçalho em duas linhas.

Versão 1.59.0 — estrutura e performance

- Desempenho, Histórico e Análises só são recalculados quando estão abertos. Nas outras telas, cada atualização ficou bem mais leve (Hoje: de cerca de 80 ms para cerca de 11 ms com 1.500 sinais; Banca: de 61 para 11 ms).
- Validação das estratégias, Você × sinal e Qualidade dos alertas agora estão no HTML de Análises (antes eram movidas do Desempenho quando a tela abria).
- A mesma falha menor repetida 20 vezes vira um erro visível em Ajustes → Diagnóstico.
- Removido um arquivo antigo que sobrava na raiz do projeto.

Versão 1.58.0 — correções da auditoria: regras e números

- Seleção: no mesmo jogo, o nível decide qual estratégia vira sinal (principal, depois secundária, depois reserva); a prioridade antiga e a força só desempatam dentro do nível. Antes, o Lay 0x3 podia vencer uma secundária.
- Um cálculo só de resultado por entrada para Backtest, coluna "Com odd real", Desempenho, Validação e simulações (antes eram quatro cópias que podiam divergir).
- Backtest: Lucro e Yield dizem que usam a odd fixa da estratégia; o "Melhor yield" passa a usar a odd real quando há 100+ jogos com ela.
- Alertas de estratégia dizem desde quando contam.
- Green/Red à mão só depois que o jogo começou.
- Ocultar um sinal não tira mais ele do resultado (mesma base do acerto).
- Desempenho: o cartão Resultado mostra de quantos sinais ele é feito (ex.: 40 de 52 sinais).
- Validação: o ajuste automático vira versão menor (1.1, 1.2…) e não zera mais a contagem.
- Simulação "Com a seleção do dia" conta um sinal por jogo, como no ao vivo.
- Base de odds: grava jogo a jogo (antes uma gravação podia apagar odds salvas ao mesmo tempo).
- Filtro de Elo sem backtest baixado não barra mais todos os jogos.
- Restaurar um backup de antes da 1.53 não refaz mais a troca de estratégias por cima dele.
- Busca de jogos no fuso do computador (antes fixo em São Paulo).
- Textos das regras de entrada atualizados (citavam estratégias apagadas).

Versão 1.57.0 — backup da base de odds

- A base de odds reais (que cresce todo dia e alimenta a coluna "Com odd real" do Backtest) passa a ter backup próprio: radar-odds.json, uma vez por dia, na pasta de backups e na nuvem (se ligada). Não leva chave da API nem token.
- Para recuperar num computador novo: Ajustes → Backup → "Restaurar de um arquivo" e escolha radar-odds.json. As odds são somadas às que já existem (nada é trocado).
- O painel de backup mostra quantos jogos a base tem e quando foi salva.

Versão 1.56.0 — Banca com odd de saída na linha

- Banca: o lápis edita a entrada na própria linha (odd de entrada, odd de saída, stake e resultado). Enter salva, Esc cancela.
- Preencher a odd de saída marca "Saí antes do fim": o lucro passa a sair das duas odds e a entrada deixa de seguir a regra do sinal. Apagar a odd de saída volta a seguir o resultado do sinal. O campo Odd de saída do formulário também fica sempre ativo e muda o resultado sozinho.
- Etiquetas da Banca: lay em rosa clarinho e back em azul clarinho.
- Corrigido o cabeçalho "Acompanhando" (jogos favoritados), que ficava desalinhado nos cards e na lista.

Versão 1.55.0 — validação com o backtest, base de odds reais e ajustes de tela

- Validação das estratégias (Desempenho): nova coluna Backtest com o acerto que a estratégia prometia; nova situação "Abaixo do backtest" (60+ entradas e acerto real, mesmo no topo da faixa, abaixo do backtest); com 10+ odds reais de entrada, o acerto necessário passa a ser calculado com as suas odds. Quando uma estratégia muda de situação (Aprovada, Reprovada, Abaixo do backtest), o app avisa e manda no Telegram.
- Base de odds reais: o app já guardava a odd pré-jogo de todos os jogos analisados (plano Pro); agora lê todos os dias guardados, sem o limite de 180 dias. O Backtest ganha a coluna "Com odd real" (yield só nos jogos com a odd do mercado guardada, contando as saídas) e mostra quantos jogos já têm odd real.
- Visualização na ordem Card, Mesa, Lista; a opção escolhida tem uma faixa só.
- Desempenho e Histórico sem "fase": os períodos (Hoje, 7, 30, mês, 90, Tudo) mostram todos os sinais das estratégias atuais. Os sinais das estratégias apagadas ficam guardados, fora da tela e do filtro.

Versão 1.54.0 — Minha odd no card

- Cada sinal ganha a coluna "Minha odd": digite a odd em que entrou e a stake (% da banca, já sugerida pelo app) e aperte Enter ou "Anotar". A entrada vai para a Banca ligada ao sinal, com o jogo, a estratégia, back ou lay e o momento.
- O resultado entra sozinho na Banca quando o jogo é conferido, inclusive as saídas dos lays e do Over 0.5 FT.
- Depois de anotada, a coluna mostra "Entrei a" com a odd e a stake; o lápis corrige ou remove. Odd pior que o seu limite gera um aviso, sem bloquear. Dá para desfazer pelo aviso.
- Na mesa, o campo fica no painel do jogo, um por estratégia. Em card estreito, desce para uma linha própria.
- A tela pode se atualizar enquanto você digita: o campo não perde o foco nem o valor.

Versão 1.53.0 — estratégias novas, níveis na seleção do dia e nova fase

Estratégias
- Saem as que perdem ou empatam mesmo na odd justa (Lay 0x0, Lay 1x1, Gol no 2º tempo, Over 2.5, Over 1.5 antiga) e as que repetiam outra sem ganho (Back mandante, Over 0.5 HT, Lay 0x1 e Lay 1x0 antigas, Under 3.5). O histórico delas fica guardado.
- Ficam 10, todas ligadas, com nomes novos: Back Mandante · favorito em boa fase, Over 1.5 · mandante que marca, Over 0.5 HT · mandante que marca, Over 0.5 FT, Lay 0x1 · mandante favorito, Lay 1x0 · visitante forte (principais); Under 2.5 · jogo de poucos gols, Ambas Marcam · dois ataques bons, Ambas Não · visitante que não marca (secundárias); Lay 0x3 · reserva.
- O Lay 0x0 virou back Over 0.5 FT: se estiver 0x0 aos 70 min, sai com −50% da entrada. Odd mínima 1,05.
- Filtros afrouxados onde o teste em 2025–26 mostrou que não custavam acerto: 4 jogos em casa e fora (era 5; o Over 0.5 FT fica em 5); saem "aproveitamento casa ≥ 70" (Back Mandante), "Over 2.5 da liga" (Lay 1x0), "gols da liga" (Over 0.5 HT) e "dif. de aproveitamento" (Lay 0x1).
- Antes da troca, o app guarda uma cópia das estratégias antigas.

Seleção do dia por nível
- Principais primeiro (até 20 com vantagem; até o teto só com vantagem alta), depois as secundárias e por último a reserva, sempre da maior para a menor vantagem e só até 20.
- O nível aparece na tela de Estratégias e pode ser trocado.

Saída em estratégia de back
- Conferência, acerto necessário, lucro no Backtest e na banca, aviso de saída no Agora e no Telegram passam a valer também para back com saída.

Backtest
- Jogo sem o minuto dos gols em que a saída pode ter acontecido não sai mais da conta (isso inflava o acerto dos lays). Entra com o resultado estimado pelos jogos com o mesmo placar no intervalo e no final.
- "Com a seleção do dia" mostra quantos jogos por dia vêm de cada nível.

Elo
- A diferença de Elo entra nas sugestões de filtro da Revisão (já era filtro disponível e já entra no modelo ML).

Nova fase
- A partir de hoje, o Desempenho, o acerto real usado na seleção, os alertas das estratégias e o ajuste automático contam só os sinais novos (as 4 semanas do ajuste automático recomeçam). O histórico antigo continua guardado: no período, escolha "Fase anterior" ou "Tudo, com a fase anterior".

Versão 1.52.1 — Backtest com a seleção do dia

- Novo bloco "Com a seleção do dia" no Backtest: roda a seleção automática nos últimos 30% das datas baixadas, só com as estratégias ligadas, e mostra jogos por dia (média, dia cheio e máximo), acerto, lucro e yield dos escolhidos, dos que ficariam de fora e de todos.
- Usa as mesmas faixas da seleção ao vivo (até 20 com vantagem clara, até o teto só com vantagem alta, mínimo de 10 com vantagem positiva).
- Sem olhar o resultado do próprio jogo: previsão do ML feita fora da amostra e acerto da estratégia só do período antigo. Aviso na tela: os filtros foram ajustados olhando os mesmos anos, então tende a ser um pouco otimista.

Versão 1.52.0 — seleção automática do dia e ajuste automático das estratégias

Seleção automática do dia
- Todo dia o app escolhe sozinho os melhores jogos entre o que as estratégias ativas apontam (as em sombra ficam de fora). Um jogo com várias estratégias conta 1.
- Vantagem de cada jogo: chance de Green (modelo ML onde ele foi aprovado; senão o acerto da estratégia) menos o acerto que a odd daquele jogo exige, na odd em que você entraria.
- Até 20 jogos com vantagem clara (3+ pontos). Do 21º ao teto (25–30, em Ajustes), só jogos de vantagem alta (8+ pontos). Num dia fraco, completa até 10 com quem ainda tem vantagem. Jogo sem vantagem nunca entra.
- Os de fora viram sombra no dia: sem aviso, com o resultado conferido. Um sinal que já apareceu nunca sai; jogo que já começou não entra depois.
- "Por que é sinal" mostra a vantagem estimada de cada jogo.

Ajuste automático das estratégias
- Liga sozinho 4 semanas depois desta versão, se já houver dados (modelo ML treinado e 40+ sinais reais conferidos). Se ainda faltar, avisa o motivo e confere de novo na semana seguinte.
- Travas: só mexe nos limites dos filtros (nunca tira nem põe filtro, nunca o do mercado nem o "Mandante pelo mercado"), até ±10% por vez; o acerto não pode cair, a folga fica em 5+ pontos e o volume em ±20%; no máximo um ajuste por estratégia por mês.
- Desfaz sozinho se os 30 sinais reais seguintes acertarem menos. Cada ajuste é avisado no app e no Telegram e aparece em Ajustes.

Mais simples
- Revisão com dados, Importância dos filtros e Modelo ML foram para "Avançado" (Ajustes › Mostrar ferramentas avançadas). A seleção do dia e o ajuste automático já usam tudo por trás.

Correções
- Odd do favorito nos cards e na lista em branco (sem verde).
- Situação das estratégias em uma linha só nas tabelas.
- Painel do ML: lay não é mais comparado com o "modelo atual" (o resultado do lay inclui as saídas; a comparação exagerava o ganho).
- Revisão: com o dia dentro da meta, não sugere cortar jogos que ainda são bons sozinhos.

Versão 1.51.0 — qualidade antes de quantidade: limite diário, revisão mais exigente, odd de cada jogo e modelo ML

Limite de jogos com sinal por dia
- Teto rígido em Ajustes (padrão 30). Conta jogos diferentes: um jogo com duas estratégias conta 1.
- Acima do teto, os jogos de sinal mais fraco viram sombra no dia: não aparecem, não avisam (Telegram, celular, Windows) e o resultado é conferido. Ordem: folga da estratégia sobre o acerto necessário (no pior caso da margem) + força do sinal.
- Um jogo que já virou sinal nunca sai. Jogo que já começou não entra depois. Subir o teto devolve os jogos de fora como sinal.
- O Hoje avisa quantos jogos ficaram de fora.

Revisão com dados mais exigente
- Só sugere o que deixa folga de 5 pontos ou mais sobre o acerto necessário no período recente, mesmo no pior caso da margem.
- Afrouxar um filtro só aparece se os jogos a mais forem bons sozinhos (folga de 5+), sem baixar a folga e sem passar de +50% de sinais. Apertar só aparece se a folga subir 3+ pontos e os jogos que saem forem piores.
- O filtro que define a estratégia (o do mercado dela) nunca é tirado.
- Meta de dia cheio: 15–20 jogos. O topo mostra o dia cheio no backtest e o real dos últimos 30 dias. Nenhuma sugestão leva o dia cheio acima de 20; acima da meta, sugere cortar a estratégia de menor folga.
- Estratégia ligada com folga curta e sem ajuste que resolva: sugestão de ir para sombra. Tirar da sombra só com folga e cabendo na meta.
- Cada card mostra a folga antes e depois, quanto acertam os jogos a mais ou os que saem e o efeito no dia cheio.

Odd de cada jogo
- O acerto necessário usa a odd real de cada jogo quando o app tem (back e lay, com a perda de saída do lay); nos outros, a odd da estratégia. O card mostra em quantos jogos havia odd real. O teste ao salvar uma estratégia usa o mesmo cálculo.

Modelo ML (Análises › Modelo ML)
- Um modelo por estratégia (inclusive as em sombra), aprendido com as estatísticas dos jogos do backtest, no próprio app e sem custo.
- Testado só em jogos que ele não viu. Fica ligado onde erra ao menos 1% menos que o modelo atual e que a taxa média. O painel compara com o modelo atual, com a taxa média e com o mercado.
- Filtros novos: "Prob. do modelo ML" e "Valor do modelo ML". Com o modelo desligado, o filtro não barra e o sinal avisa.
- A Revisão sugere o filtro do ML onde ele ajuda. Retreina sozinho toda semana (ou pelo botão) e avisa no app e no Telegram se piorar.

Consistência
- Desempenho, relatório do mês, avisos de situação e Validação contam do mesmo jeito: estratégia ligada conta só o que virou sinal; em sombra, os registros dela.
- Simulador, teste ao salvar, backtest e Revisão usam os mesmos valores (mandante pelo mercado e previsão do ML fora da amostra).
- Glossário: Folga, Dia cheio, Limite do dia e Prob. do modelo ML.

Versão 1.50.3 — padronização das telas

- Odd do favorito (cards e mesa): alinhada com as outras colunas e sem efeito de botão ao passar o mouse.
- Lista: "Inicial" não invade mais o valor quando a odd tem 3 dígitos e seta (as caixas crescem conforme o conteúdo).
- Mesa com a janela estreita: a seta de movimento da odd inicial não é mais cortada; sem espaço, o "Inicial" desce para a linha de baixo.
- Desempenho e Análises: com a janela cheia, as tabelas cabem no painel. A coluna Situação aparece inteira e quebra em duas linhas quando é longa. Em janela menor, a primeira coluna fica fixa ao rolar para o lado e uma sombra na borda avisa que há mais colunas.
- Barra lateral recolhida no tema claro: o texto "Tema escuro" não vaza mais do botão.
- Teste automático novo: toda versão confere as telas principais nos temas escuro e claro e falha se aparecer texto sobreposto, valor vazando, odd com estilo de botão ou tabela cortada.

Versão 1.50.2

- Cards e painel da mesa: tirada a odd do empate do cabeçalho da coluna "Odd" (ficava confusa). A coluna mostra só a odd de vitória de cada time. O empate continua na linha de odds da visão em lista.

Versão 1.50.1 — odds 1X2 ao lado dos times

- Cards e painel da mesa: coluna "Odd" com a odd de vitória de cada time antes do jogo (a última vista antes de começar). O favorito fica em verde, e a odd do empate aparece no cabeçalho da coluna (ex.: "X 3,60").
- Lista: linha "mandante · empate · visitante" embaixo da liga, com o favorito em destaque.
- Sem odd aparece "—". Jogos com odds baixadas antes da 1.50 podem ter só a do mandante até a próxima coleta.

Versão 1.50.0 — filtro "Mandante pelo mercado" (contra a zebra)

- Filtro novo "Mandante pelo mercado": chance de vitória do mandante pela odd 1X2 antes do jogo, já sem a margem da casa. Acima de ~50% o mandante é o favorito; abaixo de ~35% o favorito é o visitante.
- Sem odd 1X2, o filtro usa a chance do modelo e o sinal fica em "atenção" com o aviso "sem odd 1X2: favorito conferido só pelo modelo", para você decidir.
- Quando a odd 1X2 chega antes do jogo e o mercado não confirma o favorito, o sinal é cancelado.
- Revisão com dados: sugere o filtro para Back mandante, Back mandante forte, Lay 0x1, Lay 0x1 favorito e Lay 0x3 (mandante favorito) e para Lay 1x0 e Lay 1x0 visitante forte (visitante favorito). O limite é tirado do backtest. Cada sugestão mostra quantos jogos o filtro tira, o acerto antes e depois e em quantos jogos havia odd 1X2 de verdade. Só muda com Aplicar.
- O app passa a guardar também as odds de empate e visitante (antes só a do mandante).

Versão 1.49.3 — revisão mais simples e backtest em dia

- Revisão com dados: dá para recolher e expandir (clique no título); o app lembra como você deixou.
- Uma sugestão por estratégia, a melhor. Depois de aplicar, a próxima aparece já calculada em cima da mudança, então nunca são somadas mudanças que não foram testadas juntas.
- Backtest: a temporada em andamento de cada liga é baixada de novo uma vez por semana (1 requisição por liga), para os jogos novos entrarem no backtest, na revisão, na importância dos filtros e no teste cronológico. Temporada encerrada não é baixada de novo.

Versão 1.49.2 — logo atual em todo lugar

- Ícone do programa (barra de tarefas, atalho, instalador e página do celular) trocado pelo logo atual: quadrado verde com o radar escuro.
- Bandeja: mostra sempre o logo, sem a bolinha de ao vivo ou de alerta. Os avisos continuam na notificação e no Telegram.
- Se a barra de tarefas continuar com o ícone antigo, é o cache de ícones do Windows: desafixe e fixe de novo.

Versão 1.49.1 — aviso de limite da API corrigido

- O limite por minuto da API não dispara mais o aviso "Limite diário da API atingido". Agora o app espera 1 minuto e tenta de novo aquela chamada (antes ela só falhava e ficava para a rodada seguinte).
- O aviso de limite do dia só sai quando a API diz que é o limite do dia ou quando o contador está mesmo no fim. Fora isso, fica só registrado em Ajustes › Diagnóstico.

Versão 1.49.0 — revisão das estratégias com dados

Revisão com dados (Estratégias, no topo)
- Sugestões por estratégia tiradas do backtest: tirar um filtro que barra jogos que dariam Green, mudar o limite de um filtro ou acrescentar um filtro novo (xG, forma, casa/fora). Cada sugestão mostra acerto e sinais de hoje e com a mudança, no período mais recente, e o acerto necessário.
- A mudança é escolhida no período mais antigo (70%) e só aparece se também melhorar no mais recente (30%) e passar nele (acerto ≥ necessário com 30+ sinais). Mudança que corta sinais só aparece se o acerto subir 3 pontos ou mais, e nenhuma corta mais de 40% dos jogos.
- Limite de filtro: curva de acerto × número de sinais para cada valor, com o valor de hoje e o proposto.
- Menos estratégias e mais fortes: aponta duas estratégias do mesmo mercado que dão quase os mesmos sinais (passa a mais fraca para sombra) e as que dão menos de 4 sinais por mês (levariam mais de um ano para ter amostra).
- Sombra: sugere tirar da sombra quem passou e desligar quem reprovou com segurança. O Lay 0x3 sempre aparece com a decisão.
- Nada muda sem o botão Aplicar; dá para desfazer e para ignorar uma sugestão.

Avisos
- Toast e Telegram quando uma estratégia passa a "Acima do necessário" ou "Acima, mas perde no fechamento", e quando um filtro passa a cortar jogos bons no backtest. Um aviso por mudança.

Diagnóstico (Ajustes)
- Requisições por função (jogos do dia, estatísticas, xG, odds, fechamento, escalações, ao vivo, resultados, backtest): hoje e média dos últimos dias.
- xG disponível por liga, nos últimos jogos de cada liga.

Celular
- Mostra Hot, chance de gol em 10' e se a odd está dentro ou fora da entrada.

Correções e limpeza
- Corrigido o aviso "Cannot access 'noRealOdd' before initialization" ao abrir com resultados do dia já conferidos. Teste novo abre o app como num dia real (resultados com e sem odd, da véspera, liga sem xG, estratégia apagada).
- Telegram: removidos os botões "Entrei / Não entrei" (já estavam desligados e escondidos), igual ao celular.
- CSS: 48 "!important" desnecessários removidos (381 → 333), conferidos em 64 combinações de tela, largura e tema sem nenhuma mudança visual. Os outros disputam com outra regra e ficaram.

Versão 1.48.0 — filtros mais exigentes

Métricas novas (para usar nos filtros das estratégias; calculadas igual no ao vivo e no backtest)
- xG: gols esperados criados e cedidos nos últimos 6 jogos em casa (mandante) e fora (visitante), xG do jogo e a cobertura de xG. Onde a liga não tem xG, usa os gols. O xG só é buscado para jogos que já passam nos outros filtros (20 jogos por requisição). No Backtest, um botão baixa o xG do histórico.
- Forma ponderada (0 a 100) dos dois times e a diferença: jogos recentes pesam mais e pontos contra times fortes valem mais.
- Casa e fora separados nos últimos 10 jogos (gols pró e contra).
- Mercado: probabilidade implícita, vantagem do modelo sobre o mercado e movimento da odd. Nunca barram um jogo por falta de odd; quando a odd chega, são conferidos de novo antes do jogo e cancelam o sinal se saírem do filtro.

Validação
- Importância dos filtros (Análises): para cada filtro de cada estratégia, o acerto dos jogos que só ele barrou no período mais recente do backtest, em barras, com a leitura "Ajuda", "Pouca diferença" ou "Corta jogos bons". Roda sozinho.
- Teste cronológico ao salvar uma estratégia: ajusta nos 70% mais antigos do backtest e testa nos 30% mais recentes. Se reprovar, o app pergunta se salva em sombra ou ativa mesmo assim.
- "Acima do necessário" ficou mais exigente: 50+ sinais, margem corrigida pelo número de estratégias testadas ao mesmo tempo e, com 30+ odds de fechamento, não perder para o fechamento em média ("Acima, mas perde no fechamento").
- Estratégias: cada estratégia aberta mostra a Qualidade: teste cronológico, faixa de odd que lucra (com o lucro por faixa) e quantos filtros ajudam.

Versão 1.47.0 — visual padronizado

- Uma tabela de cores só para o tema escuro e uma para o claro (antes eram 8 tabelas sobrepostas).
- Tamanhos de fonte e arredondamentos seguem uma escala única; alguns números grandes ficaram um pouco menores.
- Minuto do ao vivo em amarelo-claro, separado do dourado do Hot (no tema claro, verde-oliva).
- 276 regras de estilo sem uso removidas: o CSS caiu de 2.538 para 2.230 linhas.
- Minha banca: a curva "Evolução da banca" fica vermelha quando o resultado é negativo, e os números negativos usam o mesmo sinal de menos do resto do app.

Versão 1.46.0 — conferência única e tela mais leve

- Conferência de resultados num módulo só (src/16-conferencia.js): odd do sinal, resultado em % da banca, sinais sem odd real, fechamento e o total por jogo. Hoje, Mesa, Lista, Desempenho, banca e Telegram usam as mesmas funções.
- A tela passa a trocar só o que mudou a cada atualização: a rolagem da Mesa, o card aberto e a borda do Hot não reiniciam mais a cada minuto.
- Leituras de odds e do histórico feitas uma vez por redesenho. Com 3.600 resultados no histórico: Hoje de 210 para 145 ms; Desempenho de 153 para 111 ms.

Versão 1.45.0 — margem no Acerto do dia e limpeza do card

- Acerto do dia com a margem de erro: ex.: 85% · margem 58–96% · 11 Green · 2 Red (a margem aparece a partir de 5 resultados).
- Removido o desenho antigo do card, que não era mais alcançado (a Lista usa o desenho atual), e 10 funções que só ele usava.

Versão 1.44.0 — correções da auditoria

Números
- Resultado do dia mostra quantos sinais ficaram sem odd real (e por isso fora do resultado). No Desempenho, o mesmo aviso fica no Resultado.
- Mesa: encerrado sem odd real aparece como "sem odd", não mais como "+0,00%".
- O total dos Encerrados explica (ao passar o mouse) que soma só jogos encerrados.
- Bolinha de resultado: jogo com Green e Red usa a cor do saldo; sem odd real para somar, fica cinza.
- Fechamento compara só odds da mesma casa de apostas; a casa passa a ser gravada junto com a odd.
- Jogos perto da meia-noite: a odd do sinal é procurada também no dia vizinho.
- Ver "Ontem" respeita os sinais ocultados naquele dia.

Ao vivo
- Sem chance de gol em 10' no intervalo, em suspensão ou nos pênaltis.
- Textos próprios para Suspenso, Interrompido, Pênaltis e intervalo da prorrogação (antes apareciam como "prorrogação").

Segurança e confiabilidade
- Removido o endereço da página do celular que ainda anotava entradas na banca (sobra do "Entrei"). A chave do link do celular é conferida em tempo constante.
- Página do celular com os mesmos nomes do app: Justa, Entrada e Inicial.
- Chamadas à API com tempo-limite de 20 s: uma conexão presa não trava mais a análise.
- Falhas antes ignoradas em silêncio agora são contadas no Diagnóstico (Ajustes); erros não tratados vão para o registro.
- O cofre nunca apaga a chave da API ou o token do Telegram por falta de leitura.

Estratégias
- O editor recusa filtros contraditórios (mínimo acima do máximo), "entre" invertido e filtro sem valor.

Desempenho
- Estratégias em sombra e desligadas ficam recolhidas na tabela, com um botão para mostrar.

Uso
- Glossário com todos os termos e atalhos: botão na barra lateral ou tecla ?.
- Com a janela minimizada ou na bandeja, a tela redesenha no máximo 1 vez por minuto; bandeja, janela flutuante e celular continuam atualizados.
- Removidas 20 funções antigas que não eram mais usadas.

Versão 1.43.0 — ligas novas e números mais honestos

Ligas
- Romênia (Superliga), Bulgária (Parva Liga) e Sérvia (Super Liga) entram no catálogo e já vêm ligadas. As 2ªs divisões desses países ficam disponíveis em Ajustes → Ligas, desligadas.

Vantagem e resultado
- Sinal sem odd real do mercado não entra mais no resultado (antes usava a odd justa do próprio modelo, o que deixava a conta otimista). O Desempenho mostra quantos ficaram de fora.
- Nova coluna "Fechamento" no Desempenho: a primeira odd vista para o sinal contra a odd de fechamento. Positivo em média = a estratégia pega preço melhor que o mercado.
- Nova coluna "Seq. Red": a maior sequência de Reds seguidos no período.
- A Base passou para dentro da coluna Vantagem, para a tabela caber inteira.
- Períodos "Hoje" e "Este mês" no filtro do Desempenho.

Hoje
- Card e jogo aberto da Mesa com a estratégia logo abaixo do placar; linha do tempo e informações do ao vivo embaixo, sem caixa dentro de caixa.
- Estado neutro em cada sinal: "Dentro da entrada" ou "Fora da entrada", pela odd de agora (mercado ou ao vivo). O valor aparece ao passar o mouse.
- "Justa ao vivo" quando a odd justa é recalculada durante o jogo.
- Seta na Inicial mostrando se o mercado subiu ou caiu desde a primeira odd vista.
- Abaixo do nome do time, o que ele ainda disputa (ex.: líder, briga pelo título; luta contra o rebaixamento).
- Na linha do tempo, "dados de X min" quando as estatísticas ao vivo estão atrasadas.
- "Todos os jogos analisados" saiu do Hoje e foi para Análises → Jogos analisados hoje.
- Atalhos no Hoje: 1 = Mesa, 2 = Lista, 3 = Cards; ↑/↓ troca de jogo na Mesa; F favorita o jogo aberto.

Versão 1.42.0 — três odds, bolinha de resultado e curva do Desempenho

Hoje
- Odds: sai o Mercado. Ficam Justa, Entrada e Inicial na mesma linha, em card, lista, mesa e Telegram.
- Gols no formato do placar: 21' 0-1 · 38' 1-1 · 49' 1-2.
- "Ao vivo / em andamento" em verde. O amarelo fica só no selo do minuto.
- Chance de gol com ícone próprio (relógio); o raio fica só para o Hot.
- Ao lado da chance de gol aparece um aviso quando há algo a olhar (artilheiro fora, time mexido, desfalques, pouco descanso). Clicar abre o jogo na Mesa com "Escalação e calendário" aberto.
- Chips de estratégia quebram linha dentro da largura do conteúdo.
- Lista: o selo "Red · −1,00%" virou uma bolinha verde ou vermelha ao lado da estrela (o % aparece ao passar o mouse); o Hot fica na mesma linha do placar.
- Mesa: linhas sem odds; nos jogos ao vivo e próximos, o resultado é a bolinha ao lado da estrela; o % com Green/Red escrito fica só nos encerrados.

Desempenho
- Sem os textos explicativos embaixo de "Resultado em % da banca".
- A curva do resultado acumulado aparece desde o primeiro dia, com o valor de cada dia ao passar o mouse. "Pior dia" só aparece quando houve dia negativo.

Correção
- A tabela "Todos os jogos analisados" podia dar erro com jogos sem a lista de estratégias aprovadas.

Versão 1.41.1 — atualização numa pasta fixa

- As atualizações agora são baixadas sempre em %LOCALAPPDATA%\Radar de Sinais\atualizacoes, e não mais na pasta temporária do Windows. Assim dá para pôr uma exceção só nessa pasta no antivírus (no Avast: Configurações › Geral › Exceções) e ele para de analisar cada versão nova. O caminho aparece em Ajustes › Atualizações.

Versão 1.41.0 — preto e verde neon, padrão único do ao vivo e revisão geral

Visual
- Sai todo o magenta: o app fica preto com verde neon (marca, ações, seleção, Entrada e Green), dourado só para o Hot, vermelho para Red e amarelo para o minuto do ao vivo. Sem laranja e sem azul.
- Ícone novo em verde neon no preto: instalador, barra de tarefas, área de trabalho, bandeja, janela flutuante e página do celular.
- Números do topo em caixas separadas com ícone (Hoje, Desempenho, Minha banca e Backtest). No Hoje, "Exposição agora" deu lugar a "Acerto do dia" (ex.: 89% · 8 Green · 1 Red). A exposição continua calculada por trás.
- Bolinha da estratégia sem o brilho neon, ainda colorida. Chips de estratégia menores, alinhados à largura do conteúdo.

Ao vivo, um padrão só (card, lista, mesa e janela flutuante)
- Placar em branco e o minuto num selo amarelo ("68' · 2º tempo", "Intervalo"). O grupo "Ao vivo" também em amarelo.
- Linha do tempo minimalista de 0' a 90', com o intervalo, o minuto atual e os gols.
- Faixa de informações: chance de gol nos próximos 10' numa linha só, gols com minuto e time, expulsão com minuto e time.
- Hot: a tag "⚡ Hot" saiu do cabeçalho (sobrepunha Pos./Aprov.) e foi para a linha do tempo; na lista, ao lado do minuto. A borda dourada pisca sempre, mesmo com as animações do Windows desligadas.

Odds
- Quatro odds lado a lado, separadas por linhas finas: Justa, Entrada (≥ 1,30 no back, ≤ 20,00 no lay), Mercado (verde com fundo quando está dentro da entrada, vermelho quando está fora) e Inicial. Mesmos nomes em todo o app, nas Estratégias e no Telegram.

Hoje
- Cards: Pos. / Aprov. / Forma com linhas finas entre colunas e entre os times.
- Lista mais compacta: linhas mais baixas, "Gol em 10' X%" em texto pequeno, odds menores numa linha e sem "atualizado às" em cada jogo (fica no grupo).
- Mesa: o jogo aberto virou um card maior (times com a tabela, placar, linha do tempo, faixa de informações, estratégia com as 4 odds e detalhes recolhidos), com a borda do Hot. Detalhes só com o título; o texto fica dentro: "Por que é sinal" explica a Força, "Casa × fora" marca em verde o lado melhor, "Estratégia · 90 dias" traz o acerto e o necessário.

Janela flutuante
- Só placar ou horário, minuto, times, estratégia com a bolinha e "Gol em 10'" no ao vivo. Hot com raio e borda dourada piscando; jogos ao vivo normais com borda discreta. Saíram "layar <", "entrar >" e "no placar".

Revisão geral
- Corrigido: odds sobrepostas na lista, nomes cortados e odds encavaladas no jogo aberto em telas estreitas, barras do "Casa × fora" altas demais (conflito de estilo com o Backtest), borda do Hot que não aparecia no jogo aberto da Mesa, textos "Jogo quente", "Entrar até" e "a partir de" fora do padrão, cores laranja, azul e magenta que sobravam (tema claro incluído).

Versão 1.40.0 — preto, verde neon e magenta; Hoje focado em estratégia e odds

Visual
- Nova paleta: preto com verde neon (marca, ações, seleção e Green) e magenta nos detalhes (odd para entrar, chance de gol, abas e filtros ativos). Cantos mais arredondados, bordas finas e brilho sutil nos elementos ativos.
- Jogo quente: borda dourada que pisca e brilha enquanto o jogo estiver quente, e a tag "⚡ Jogo quente" na Lista, nos Cards e na Mesa.

Hoje
- Sem o painel "Agora", sem as mensagens de "Mudou o cenário" (Cancelado, Atenção), sem "Entrar / Esperar / Não entrar" e sem a coluna de pendentes na Mesa.
- Cada sinal mostra a estratégia em destaque e quatro odds: justa, para entrar (até ou a partir de), mercado (com seta de subiu ou caiu) e inicial (a primeira odd vista para o sinal). A odd do mercado fica verde quando está dentro do limite de entrada e vermelha quando não está.
- Ao vivo: só a chance de gol nos próximos 10' em destaque, a tag de jogo quente e a expulsão quando houver. Últimos 10', chutes e barra do tempo continuam calculados por trás.
- Mesa: jogo aberto refeito — estratégia e odds, chance de gol em 10' grande, os dois times lado a lado com posição, aproveitamento e últimos 5 jogos, e os detalhes recolhidos. "Escalação e calendário" sem o "tem algo a olhar".

Telegram
- Não manda mais "Mudou o cenário" (Cancelado e Atenção).

Navegação
- Backtest e Histórico com página própria; o menu marca o item certo e saíram as abas repetidas no topo das páginas.
- Sem o modo Foco.
- Ajustes › Geral começa por "Atualizações"; quando há versão nova, aparece um ponto verde em "Ajustes" no menu.
- Página do celular sem o botão "Entrei".

Estratégias
- Uma linha por estratégia com entrada, acerto em 90 dias e resultado por entrada; clicar abre filtros, entrada e saída (uma por vez). O texto explicativo do topo virou "Como funciona?".

Versão 1.39.0 — volta o visual da 1.34, em preto e laranja

- O visual volta a ser o da 1.34: barra lateral em 4 grupos (Operar, Resultados, Laboratório, Configurar), cards com o contexto dos times, veredito e Força, lista compacta, Estratégias em fichas com os filtros à vista e Ajustes em 4 grupos. As cores continuam preto e laranja.
- Tudo o que não é visual continua: jogo quente (raio, borda e aviso no Telegram), últimos 10', chance de gol em 10', Domínio, favoritos, contagem de sinais, API com barrinha, sem botão Entrei, sem gráfico de momento, escudos, linha do tempo e ordenação.
- Hoje: quatro números grandes no topo (sinais, resultado do dia, mês e exposição) e três formas de ver na barra de ferramentas: Mesa, Lista e Cards, todas no desenho da 1.34. A estrela de favorito aparece no card e na lista; os favoritos sobem para "Acompanhando".
- Desempenho: cinco números (sinais no período, acerto, resultado, dias positivos e média por dia).
- Análises e Minha banca mantêm as linhas recolhidas, agora em painéis no estilo da 1.34. O Backtest continua dentro de Análises (o atalho na barra lateral abre a linha dele).

Versão 1.38.1

- A tela Hoje redesenha mais rápido com histórico grande: os números de cada estratégia são calculados uma vez por atualização, não uma vez por cartão.

Versão 1.38.0 — três formas de ver o Hoje e revisão geral

Hoje
- Quatro números grandes no topo: sinais do dia (com quantos ao vivo, próximos e encerrados), resultado do dia, mês e exposição.
- Três formas de ver, num seletor discreto ao lado de "Filtrar": Mesa, Lista e Cards. O app lembra a escolha.
  - Lista: uma linha por jogo; clicar abre o veredito, os 4 números, o ao vivo e os detalhes na própria linha.
  - Cards: grade de cartões com o veredito, os 4 números, a linha do ao vivo e os detalhes recolhidos.
- Corrigido: o contador "começa em…" invadia o nome da estratégia na lista; agora é "em 3 min" e a coluna é mais larga.

Resultados
- Uma faixa com 5 números: sinais no período, acerto, resultado, dias positivos e média por dia.
- "Evolução da banca" com melhor e pior dia numa linha e o gráfico; a nota de cálculo ficou menor.

Estratégias
- Filtros, entrada e saída já aparecem abertos ao escolher a estratégia.

Revisão geral
- Rótulos de número sem quebrar linha nos cartões, frase da regra que não corta em telas menores, linhas dos filtros mais espaçadas, cabeçalho da lista de estratégias numa linha, barra de filtros alinhada às margens, seletores do Ajustes no mesmo tamanho dos campos, títulos dos números da Banca no mesmo estilo das outras telas, "1 resultado no mês" no singular e o painel "Agora" vazio escondido.

Versão 1.37.0 — minimalista

Geral
- Menu lateral no lugar da barra de cima: Hoje, Resultados, Laboratório, Estratégias, Banca e Ajustes. No rodapé, a API com número e barrinha de progresso (laranja perto do teto, vermelha no teto), Telegram e notificações. Em tela estreita o menu fica só com ícones.
- Tudo continua sendo calculado por trás; o que não decide nada na hora ficou recolhido em linhas que abrem com um clique.

Hoje
- Três números no topo: resultado do dia, mês e exposição.
- Uma visão só: a mesa (os cartões aparecem sozinhos em tela estreita). Saíram a linha do tempo, a troca de visão e a ordenação; a lista fica por horário.
- Busca, competição e estratégias ficam atrás do botão "Filtrar".
- Favoritos: a estrela na linha ou no jogo aberto leva o jogo para "Acompanhando", no topo da lista.
- Encerrados ficam recolhidos numa linha com o resultado somado.
- No jogo aberto: um veredito (Entrar, Esperar, Sem valor, Não entrar ou o resultado) e quatro números (odd agora, justa, mínima ou máxima, stake). "Por que é sinal", "Casa × fora", estratégia e escalação ficam recolhidos; a escalação abre sozinha quando tem algo a olhar.
- Casa × fora: em cada linha, o lado melhor em laranja (em "Sofre" e "Não marcou", menor é melhor).
- Ao vivo em uma linha: jogo quente, últimos 10' e chance de gol em 10'. Chutes, escanteios e domínio ficam em "Jogo todo".
- Coluna da direita só com o que está pendente (sair, entrar, mudou o cenário, próximos 30 min). Sem nada pendente, ela some.
- Saíram o botão "Entrei", o gráfico de momento, os escudos e bandeiras e o "gol ajuda / prejudica". O raio do jogo quente é sempre laranja.
- Corrigido: rótulos sobrepostos ("Justa ao vivo" em cima de "Mínima") e o mini gráfico batendo no texto do veredito.

Telegram
- Sem os botões "Entrei / Não entrei". As entradas são anotadas por você na Banca.
- O aviso de jogo quente não diz mais se o gol ajuda ou prejudica.

Resultados, Laboratório, Estratégias, Banca e Ajustes
- Resultados: acerto, resultado em % da banca e a tabela por estratégia.
- Laboratório: todas as seções em linhas recolhidas. Validação das estratégias, Você × sinal, qualidade dos alertas e o Backtest vieram para cá.
- Estratégias: a regra numa frase e três números; filtros, entrada e saída ficam em "Filtros, entrada e saída". Regras gerais e simulador recolhidos.
- Banca: três números, as entradas, "Anotar entrada" e "Configurar banca" recolhidos.
- Ajustes: "Essencial" (chave da API, ligas, Telegram) e "Avançado" (o resto).
- Ao vivo volta a atualizar a cada 2 minutos.

Versão 1.36.0 — ao vivo para decidir rápido

Ao vivo
- Gráfico de momento no card e na mesa: perigo criado por minuto (chute no gol, chute para fora e escanteio), mandante em cima em laranja e visitante embaixo em azul, com os gols, o intervalo e o minuto atual. Na lista da mesa, um mini gráfico dos últimos 30 minutos.
- Novo "Últimos 10'": xG, chutes, chutes no gol e escanteios de cada time só nos últimos 10 minutos, e há quanto tempo saiu o último chute no gol.
- Chance de gol nos próximos 10 minutos, pelo modelo ao vivo, ajustada (com peso limitado) pelos últimos 10'.
- O que um gol faz com o seu sinal: "Gol ajuda", "Gol prejudica" ou "Gol do mandante ajuda · do visitante prejudica".
- "Pressão" passou a se chamar "Domínio": é a parte do xG do jogo inteiro de cada time, não o que está acontecendo agora.
- Idade do dado ("dados de 3 min atrás"), em amarelo quando passa de 4 minutos.
- O gráfico e os últimos 10' saem das atualizações que o app faz; só existem para os minutos em que o app acompanhou o jogo. O trecho não acompanhado aparece hachurado.
- Atualização ao vivo a cada 1 minuto (antes 2), para o gráfico ter mais detalhe. O teto de requisições por dia continua valendo.

Jogo quente
- Raio e borda pulsando devagar em todo jogo com sinal em aberto quando os últimos 10' passam do limite (padrão: xG somado de 0,45 ou 3 chutes no gol). Verde se um gol ajuda o seu sinal, vermelho se prejudica, laranja se depende de quem marcar. Com "reduzir animações" do Windows, a borda fica fixa.
- Limites editáveis em Ajustes › Ao vivo.
- Aviso no Telegram "⚡ Jogo quente", uma vez por jogo, com os últimos 10', o que o gol faz com o sinal e a chance de gol em 10'. Respeita o horário silencioso.
- Laboratório › "Ao vivo: jogo quente e gol em 10'": confere se sai mais gol depois do raio do que no resto do tempo e se a chance de gol em 10' bate com o que aconteceu.

Escudos e bandeiras
- Escudo dos times no card, na lista e na mesa, e bandeira do país da liga (logo da competição nas copas internacionais). Cada imagem é baixada uma vez e fica guardada no computador; sem imagem, aparecem as iniciais do time.

Versão 1.35.0 — mesa de operação (preto e laranja)

Hoje
- Nova visão "Mesa", que vira o padrão: lista dos sinais do dia à esquerda, o sinal selecionado no centro e alertas à direita.
- Na lista, os sinais ficam separados em Ao vivo, Próximos e Encerrados. Cada linha mostra hora ou minuto e placar, jogo, estratégia, odd e a decisão (Entrar, Sem valor, Odd abaixo da mínima…) ou o resultado em % da banca.
- Clique numa linha, ou use as setas ↑ ↓, para abrir o jogo no centro. O centro mostra:
  - a faixa de decisão com Força, Justa, Mínima ou Máxima, Mercado e o botão "Entrei";
  - a barra do tempo de jogo com o minuto, a pressão e os gols;
  - por que é sinal (valor do jogo × corte de cada filtro);
  - a comparação dos dois times;
  - os números da estratégia nos últimos 90 dias e o teste congelado;
  - escalação e calendário.
- A coluna de alertas junta o painel "Agora" (sair, entrar, mudou o cenário, próximos 30 min) com o que aconteceu no dia (Green, Red, odd boa ao vivo). Ela recolhe e abre pelo botão e recolhe sozinha em telas de até 1360 px.
- A faixa de números ganhou "Mês" e "Exposição agora". O resultado do dia e o do mês têm destaque.
- Cartões, lista e linha do tempo continuam disponíveis nos botões de visualização.
- Corrigido: a barra do tempo de jogo às vezes ficava vazia ao vivo; agora preenche e mostra o minuto.

Visual
- Preto e laranja. Laranja só em ação e seleção; verde só em Green e lucro, vermelho em Red e perda, amarelo frio em atenção, azul para o que está ao vivo.
- Barra superior com 5 áreas (Hoje, Resultados, Laboratório, Estratégias, Banca) e Ajustes, no lugar da barra lateral. Histórico e Backtest ficam nas abas de Resultados e Laboratório.
- Letra base de 14 px, painéis planos com divisórias finas e números das faixas maiores.
- Ícones novos do app e da bandeja em laranja. Janela flutuante e página do celular com a mesma paleta.

Estratégias
- Lista à esquerda (ligadas em cima, sombra embaixo) com acerto e resultado por entrada dos últimos 90 dias.
- A estratégia escolhida abre ao lado, com acerto, necessário, por entrada, CLV e teste congelado, e os filtros e saídas editáveis.

Versão 1.34.0 — visual profissional

Sistema de design
- Um arquivo de estilo só, com tokens: 9 tamanhos de letra (antes 30), 5 raios de borda (antes 17), espaçamento de 4 em 4.
- Cor por função: azul é ação e item selecionado, verde é só resultado positivo, vermelho só negativo, âmbar ao vivo e atenção.

Hoje
- Cabeçalho e números do dia compactos: os cards sobem quase 200 px e aparecem sem rolar.
- Cada sinal abre com o veredito: Entrar com a stake sugerida, Entrar com atenção, Sem valor, Odd fora do limite, Aguardando odd ou Não entrar. Passe o mouse para ver o motivo.
- Rótulos claros: Justa, Mínima ou Máxima, Mercado e Força (antes um número solto).
- Chips de estratégia numa linha só; as que não têm sinal no dia somem.
- Janela estreita (até 560 px) vira um painel lateral só com os cards, para usar ao lado da Betfair.

Navegação
- Barra lateral em 4 áreas: Operar (Hoje, Minha banca), Resultados (Desempenho, Histórico), Laboratório (Análises, Backtest) e Configurar (Estratégias, Ajustes).
- Subnavegação no topo de Resultados e Laboratório, e índice clicável das seções em Análises.
- Ajustes em 4 grupos (Geral, Dados e modelo, Avisos, Segurança) no lugar de 11 abas.
- A barra de período e filtros não aparece mais em Estratégias.

Estratégias
- Uma ficha por estratégia: filtros em português ("Aprov. mandante · mín 70%"), janela de entrada e lado de que depende, e as saídas escritas por extenso ("Se 0x0 aos 70', sair com −50%").
- Ligadas em cima; em sombra ou desligadas, recolhidas embaixo.
- Termos unificados: Odd mínima (back) e Odd máxima do lay.

Detalhes
- Ícones de traço no lugar de emojis dentro do app (o Telegram continua com emojis).
- Avisos rápidos no canto inferior direito, sem cobrir os cards.
- Números do topo sem valor aparecem como traço discreto.
- Ajuda (tecla ?) com glossário: Justa, Mínima/Máxima, Mercado, Força, Necessário, Margem, CLV, Sombra, Responsabilidade, Stake sugerida.
- Logo e ícones novos (app e bandeja): radar azul com o ponto de sinal verde; na bandeja o ponto fica âmbar ao vivo e vermelho em alerta.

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
