// Ferramenta de desenvolvimento: gera public/modelos/<objeto>.glb a partir das formas do código
// (src/cena3d/modelos.js) e atualiza public/modelos/modelos.json.
// Precisa do Playwright instalado na máquina (não é dependência do projeto).
// Uso: node ferramentas/exportar-modelos.cjs [nome1 nome2 ...]   (sem nomes: todos)
//      Arquivos que já existem só são trocados com --sobrescrever.

const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const raiz = path.resolve(__dirname, '..');
  const pasta = path.join(raiz, 'public', 'modelos');
  const args = process.argv.slice(2);
  const sobrescrever = args.includes('--sobrescrever');
  const escolhidos = args.filter((a) => !a.startsWith('--'));

  const { createServer } = await import('vite');
  const { chromium } = require('playwright');
  const servidor = await createServer({ root: raiz, server: { port: 5199, strictPort: true }, logLevel: 'error' });
  await servidor.listen();
  const navegador = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const pagina = await navegador.newPage();
    await pagina.goto('http://localhost:5199/ferramentas/exportar-modelos.html');
    await pagina.waitForFunction(() => typeof window.exportarModelos === 'function');
    const arquivos = await pagina.evaluate(() => window.exportarModelos());
    fs.mkdirSync(pasta, { recursive: true });
    const manifestoCaminho = path.join(pasta, 'modelos.json');
    const manifesto = fs.existsSync(manifestoCaminho) ? JSON.parse(fs.readFileSync(manifestoCaminho, 'utf8')) : { objetos: {}, extras: [] };
    for (const [nome, base64] of Object.entries(arquivos)) {
      if (escolhidos.length && !escolhidos.includes(nome)) continue;
      const destino = path.join(pasta, `${nome}.glb`);
      if (fs.existsSync(destino) && !sobrescrever) {
        console.log(`mantido  ${nome}.glb (já existe; use --sobrescrever)`);
      } else {
        fs.writeFileSync(destino, Buffer.from(base64, 'base64'));
        console.log(`gerado   ${nome}.glb  ${(fs.statSync(destino).size / 1024).toFixed(0)} KB`);
      }
      manifesto.objetos[nome] = `${nome}.glb`;
    }
    manifesto.extras ??= [];
    fs.writeFileSync(manifestoCaminho, JSON.stringify(manifesto, null, 2) + '\n');
  } finally {
    await navegador.close();
    await servidor.close();
  }
})().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
