# Radar de Sinais

Programa pessoal de sinais pré-live de futebol (Windows).

- **Baixar:** a versão mais recente fica em [Releases](../../releases/latest).
- **Atualizar:** o programa instalado se atualiza sozinho a partir de Releases.
- **Código:** o script do app fica dividido em módulos em `src/` (01-base, 02-api, … 14-app). Edite lá e rode `node tools/build.js`, que monta o `app/index.html`. Os testes no GitHub conferem se o `index.html` está em dia com `src/`.
- **Visual:** todo o estilo fica em `app/app.css`, com os tokens do sistema de design no topo. Os ícones são gerados por `python tools/icones.py`.
- **Publicar uma versão:** mude `version` em `app/package.json` e escreva as novidades em `NOTAS.md`. O fluxo em `.github/workflows/publicar.yml` monta o instalador no Windows e publica a versão.

Nenhum dado pessoal fica aqui: a chave da API, o histórico e a banca ficam só no computador de quem usa.
