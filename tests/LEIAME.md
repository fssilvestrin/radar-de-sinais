# Testes do Radar de Sinais

`python tests/testes.py` abre o app num Chrome sem tela, com a API-Football, o Telegram e os arquivos do programa simulados (`mock_api.js`, `desk_mock.js`, `kv_mock.js`), e confere:

- conferência de resultados (intervalo, prorrogação, suspenso, adiado, sinais atrasados);
- banca (correções, anulados, curva = soma);
- Telegram (alertas de saída e resultados, inclusive depois da meia-noite);
- armazenamento, limpeza e restauração de backup;
- backtest (lays incertos, gols contra, calibragem da odd justa);
- desempenho com 60 dias de histórico;
- todas as telas sem erro no console, e a tela Hoje em 1024 e 820 px.

Antes, `node tools/build.js --check` confere se o `app/index.html` está em dia com os módulos de `src/`. Os testes rodam no GitHub a cada mudança (`testes.yml`), e a publicação de uma versão só acontece se eles passarem (`publicar.yml`).

Preparação: `pip install playwright && python -m playwright install chromium`.
