Versão 1.31.0 — pacote de estratégias validado e contador de requisições

Estratégias novas (regras escolhidas com 2022–2024 e testadas em 2025–2026, sem copas)
- Back mandante forte: mandante com aproveitamento ≥ 70%, 40+ pontos acima do visitante e sofrendo ≤ 0,9 gol em casa. Odd mínima 1,30.
- Lay 0x0 favorito: chance do 0x1 ≤ 4,8%, mandante com aproveitamento ≥ 70% e visitante que não marca fora em ≥ 14% dos jogos. Layar até 20.
- Over 1.5 favorito: chance do 0x1 ≤ 4,8%, mandante sem sofrer gol em casa em ≥ 50% e que deixa de marcar em casa em ≤ 25%. Odd mínima 1,20.
- Lay 1x0 visitante forte: visitante marca ≥ 2 gols fora, liga com ≥ 56% de Over 2.5 e aproveitamento do visitante ≥ 65%. Layar até 20.
- Over 0.5 HT favorito: chance do 0x1 ≤ 4,8%, mandante sofre ≤ 0,9 gol em casa e liga com média ≥ 2,7 gols. Odd mínima 1,25.
- Lay 0x1 favorito: mandante com aproveitamento ≥ 70%, 33+ pontos acima do visitante e jogo com gols acima da média da liga. Layar até 30.
- Os Lays 0x1 e 1x0 novos usam as mesmas saídas dos seus lays antigos. O Lay 0x0 novo vai até o fim.
- As estratégias antigas viraram sombra: continuam registradas e aparecem no Desempenho, mas não avisam. Dá para religar qualquer uma em Estratégias.
- Uma entrada por jogo: quando mais de uma passa, fica a de maior prioridade (na ordem acima). Liga e desliga em Estratégias.

Contador de requisições
- Agora segue o número da própria API (a cada resposta e pelo /status a cada 10 min, que não gasta cota) e aprende sozinho o horário em que ela zera. O horário aparece embaixo do contador.
