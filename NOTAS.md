Versão 1.22.0

Menos sinais, mais criteriosos
- Força mínima sugerida: em Estratégias, ao lado da "Força mín." aparece a sugestão calculada pelo backtest (ou pelos seus jogos conferidos). O app só sugere cortar uma faixa de força que deu prejuízo claro (pior que −3% por sinal). Passe o mouse para ver os números e clique para usar.
- Copas mais exigentes: nova "Força mínima nas copas" (padrão 40) e caixa "Copas" em cada estratégia para ela não gerar sinal em copa.
- Uma entrada por tipo de aposta em cada jogo: Over 0.5 HT, Over 1.5, Over 2.5, Ambas Marcam, Gol no 2º tempo e Lay 0x0 apostam no mesmo cenário (sair gol); Under e BTTS Não também. No mesmo jogo, só a mais forte vira sinal; as outras aparecem no cartão como "Também passou". Dá para desligar em Estratégias.
- Nova ordem "Melhores": nota = força do sinal × confiança da estratégia no seu histórico. Os cartões ganham a posição (#1, #2…) e dá para ver só os 10 melhores.

Telegram
- Uma mensagem por jogo, com a decisão primeiro ("layar até", "entrar acima de"), a odd da exchange, se tem valor, força e a saída combinada. Ela vai sendo atualizada: quem entrou, quem não entrou e o Green/Red com o % da banca.
- Botões "Entrei" / "Não entrei". Em "Entrei" o bot pergunta a odd; a resposta vira uma entrada na Minha banca, que fecha sozinha com o resultado (o app precisa estar aberto).
- Alerta de saída dos lays: no intervalo (Lay 0x3) e alguns minutos antes do minuto de saída (Lay 0x1), quando o placar é o da saída.
- Aviso quando a odd perde o valor antes do jogo.
- Opções novas: avisar só sinais com valor (desligada, porque você entra no ao vivo) e mandar cada Green/Red como mensagem nova (desligada, para não lotar no fim de semana).
- Resumo do dia agora traz o resultado em % da banca, no total e por estratégia.

Correção
- Uma entrada de lay da Minha banca ligada a um sinal que saiu num cenário (ex.: 0x0 aos 70' = −10%) era fechada como Red total (−100% da responsabilidade). Agora usa o resultado do cenário.
