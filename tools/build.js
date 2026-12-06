/* Monta o script do app/index.html a partir dos módulos em src/ (em ordem de nome).
   Os módulos compartilham um único escopo: o resultado é o mesmo bloco { ... } de antes, só que editável por partes.
   Uso: node tools/build.js          → grava app/index.html
        node tools/build.js --check  → falha se app/index.html não estiver em dia com src/ */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), HTML = path.join(ROOT, 'app', 'index.html');
const files = fs.readdirSync(SRC).filter(f => /^\d\d-[\w-]+\.js$/.test(f)).sort();
if (!files.length) { console.error('Nenhum módulo em src/'); process.exit(1); }
const parts = files.map(f => fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, ''));
const script = '\n{\n' + parts.join('\n') + '\n}\n';
const html = fs.readFileSync(HTML, 'utf8');
const a = html.indexOf('<script>'), b = html.lastIndexOf('</script>');
if (a < 0 || b < a) { console.error('app/index.html sem o bloco <script>'); process.exit(1); }
const out = html.slice(0, a + 8) + script + html.slice(b);
if (process.argv.includes('--check')) {
  if (out !== html) { console.error('app/index.html não está em dia com src/. Rode: node tools/build.js'); process.exit(1); }
  console.log('app/index.html em dia com src/ (' + files.length + ' módulos)');
} else {
  if (out !== html) fs.writeFileSync(HTML, out);
  console.log((out !== html ? 'app/index.html montado' : 'nada mudou') + ' a partir de ' + files.length + ' módulos');
}
