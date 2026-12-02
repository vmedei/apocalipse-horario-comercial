# Apocalipse em Horário Comercial

Jogo sério web sobre mudanças climáticas: o jogador é atendente de uma central de
emergência em Porto Ameno (cidade fictícia) e as chamadas ficam cada vez mais climáticas.
O ROADMAP.md é a fonte da verdade para o que construir; docs/GDD.md (se existir) para o design.
Siga o marco pedido e não adiante marcos futuros.

## Stack
- HTML + CSS + JavaScript (módulos ES) com Vite. Sem frameworks.
- Não instale dependências novas sem perguntar. Exceção já autorizada: `three` (Three.js) para a sala 3D da série V.
- O 3D fica em src/cena3d/, carregado sob demanda. A interface continua sendo HTML montado por src/telas/:
  a sala só leva os blocos marcados com data-bloco para dentro dos monitores (CSS3DRenderer). Sem WebGL,
  com ?sem3d ou em tela estreita, tudo fica em 2D.
- Objetos 3D: um .glb por objeto em public/modelos/ (manifesto modelos.json; guia em LEIA-ME.md).
  O dono do projeto edita esses arquivos. A forma em código (src/cena3d/modelos.js) é a reserva.
  Ao mudar a forma em código, gere de novo só aquele objeto com
  `node ferramentas/exportar-modelos.cjs <nome> --sobrescrever`, e nunca sobrescreva um modelo que o dono editou.
- O site é publicado pelo GitHub Actions no GitHub Pages a cada push na main.
  O dono do projeto não roda nada localmente: ele testa só pelo link publicado.

## Regras de código
- Regras do jogo ficam em src/sistemas/ como funções puras, sem tocar no DOM.
- Telas ficam em src/telas/; componentes reutilizáveis em src/ui/.
- Todo conteúdo (chamadas, custos, manchetes, dicas) vem de src/dados/*.json.
- Todo número de balanceamento fica em src/config/balanco.js.
- Use textContent para inserir texto; evite innerHTML com dados.
- Cores e tamanhos via variáveis CSS (src/estilos/tema.css).
- Nenhuma informação pode depender só de cor: sempre ícone ou texto junto.
- localStorage sempre dentro de try/catch; o jogo funciona sem ele.
- Caminhos relativos (o site fica em /apocalipse-horario-comercial/, não na raiz).
- Textos da interface em português do Brasil; identificadores em português sem acento.

## Antes de enviar
- Rode npm run build (e npm test, se houver). Só faça push se passar.
- Commit em português, no formato "marco-N: o que mudou".

## Ao terminar uma tarefa
- Diga o que mudou e como testar no link publicado, passo a passo,
  incluindo os parâmetros de URL úteis (?debug, ?dia=N, ?seed=N, ?vel=N).
- Não quebre o que os marcos anteriores já fazem.
