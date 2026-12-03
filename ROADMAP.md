# Apocalipse em Horário Comercial · Roadmap

Roadmap para construir o jogo web **sem rodar nada no seu computador**. O código fica num repositório no GitHub, o Claude faz as mudanças e as envia para lá, e o GitHub publica o jogo sozinho num endereço público. Você testa direto no navegador, no PC ou no celular.

- **Jogo publicado:** `https://vmedei.github.io/apocalipse-horario-comercial/`
- **Repositório:** `https://github.com/vmedei/apocalipse-horario-comercial`
- **Design do jogo:** o GDD (documento "GDD · Apocalipse em Horário Comercial" no Claude). Para o Claude consultar o design direto do repositório, exporte o GDD em Markdown e salve como `docs/GDD.md`.

> **Como usar:** este arquivo fica na raiz do repositório. Peça ao Claude um marco de cada vez, por exemplo: *"Implemente o Marco 2 seguindo o ROADMAP.md e publique"*. Cerca de 1 a 2 minutos depois do envio, a nova versão está no link. Siga o "Como testar" do marco e só avance quando o "Pronto quando" estiver cumprido.

---

## 1. Resumo do jogo

Você é atendente da central de emergência de **Porto Ameno**, uma cidade brasileira fictícia. O expediente vai das 8h às 18h. As chamadas começam banais (gato na árvore, briga de vizinhos) e, dia após dia, viram ondas de calor, enchentes, deslizamentos e queimadas. Entre os dias, o jogador decide se gasta o orçamento em **resposta** (mais viaturas) ou em **adaptação** (drenagem, arborização, alertas, abrigos).

**Retórica procedimental:** o volume de chamadas e a proporção de chamadas climáticas crescem, os recursos não acompanham, e só quem investe em adaptação sobrevive à semana.

| Item | Decisão |
|---|---|
| Tecnologia | HTML + CSS + JavaScript (módulos ES), sem framework; Vite só para empacotar |
| Onde roda | Navegador (Chrome, Firefox, Edge), no PC e no celular |
| Publicação | GitHub Actions monta o site e publica no GitHub Pages a cada envio para a branch `main` |
| Desenvolvimento | O Claude edita, confere e envia o código; você só abre o link |
| Público | Ensino médio (15 a 18 anos), em sala de aula, partida de ~30 min |
| Modos | **Expediente** (5 dias, com vitória) e **Hora Extra** (infinito, termina sempre em colapso) |
| Conteúdo | Todo em JSON (`src/dados/`), separado do código |
| Vozes | Murmúrios sem palavras + transcrição na tela |

### Por que web puro, sem engine
- O jogo é quase todo **interface**: listas, botões, texto, um mapa e gráficos. HTML e CSS fazem isso nativamente, e com acessibilidade (zoom, teclado, leitor de tela) quase de graça.
- Um site estático pode ser publicado de graça pelo GitHub Pages, sem servidor.
- O jogo roda em qualquer computador de escola, ou no celular, só com o link.
- Não usamos React nem outra biblioteca de interface, para manter o código pequeno e fácil de entender.

---

## 2. Escopo

### Protótipo mínimo jogável (para apresentar)
Marcos **0 a 6**: os 5 dias do Modo Expediente com fila de chamadas, despacho, trotes, Medidor de Colapso, relatório do dia, jornal, investimentos, debriefing e telemetria. A arte é provisória (formas e texto), seguindo os wireframes de `referencias/`.

### Versão completa
Marcos **7 a 10**: Modo Hora Extra, acessibilidade completa, arte e áudio finais e testes com usuários.

### Fora do escopo do protótipo
Ranking online (com servidor), aplicativo nativo de celular, vozes gravadas e mapa com rotas reais.

---

## 3. Repositório, publicação e fluxo de trabalho

### 3.1 Configuração inicial (uma vez só, tudo no navegador)
- [ ] No GitHub, criar o repositório **`apocalipse-horario-comercial`**, **público** (o GitHub Pages gratuito exige repositório público) e vazio.
- [ ] Em **Settings → Pages**, em *Build and deployment → Source*, escolher **GitHub Actions**.
- [ ] Dar ao Claude acesso ao repositório (por exemplo, numa sessão do Claude conectada ao GitHub) e pedir: *"Faça o Marco 0 do ROADMAP.md"*.
- [ ] Depois do primeiro envio, abrir a aba **Actions** do repositório e conferir se o fluxo "Publicar no GitHub Pages" terminou com ✓ verde.
- [ ] Abrir o link do jogo e conferir a versão no rodapé.

### 3.2 Ciclo de trabalho
1. **Peça uma coisa de cada vez:** um marco, ou só algumas caixinhas de um marco grande.
2. **O Claude faz a mudança e confere** na nuvem (`npm run build`, e `npm test` quando houver testes) antes de enviar. Uma mudança que quebra o build não é enviada.
3. **O Claude faz o commit e o push** para a `main`. O GitHub Actions publica em 1 a 2 minutos.
4. **Abra o link** e confira no rodapé se o código da versão é o do último envio. Se ainda for o antigo, espere um pouco e recarregue com **Ctrl+Shift+R** (ou use uma aba anônima).
5. **Teste** seguindo o "Como testar" do marco. Use o painel de depuração (seção 10) para pular etapas.
6. **Se algo der errado**, o jogo mostra um painel vermelho com o erro e um botão **"Copiar erro"**. Cole o texto para o Claude, junto com o que você fez antes. No PC, o console (F12 → *Console*) mostra os mesmos erros.
7. **Se uma versão estragar tudo**, peça: *"Reverta o último commit e publique"*. O site volta à versão anterior em 1 a 2 minutos.

**Mudanças grandes, com mais segurança:** peça ao Claude para trabalhar numa branch e abrir um *pull request*. O site só muda quando você aprovar e fizer o *merge* pelo GitHub.

### 3.3 Fluxo de publicação (`.github/workflows/deploy.yml`, criado no Marco 0)
```yaml
name: Publicar no GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  publicar:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test --if-present
      - name: Build
        run: npm run build
        env:
          VITE_VERSAO: ${{ github.sha }}
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
      - id: deploy
        uses: actions/deploy-pages@v4
```

- O código do commit (`VITE_VERSAO`) entra no build, e o rodapé do jogo mostra os 7 primeiros caracteres e a data do build.
- O Vite dá nomes únicos aos arquivos a cada build, então o navegador não fica preso numa versão antiga do código.
- Se um teste falhar, o site **não** é atualizado e a versão anterior continua no ar.

### 3.4 Arquivo `CLAUDE.md` (criar na raiz no Marco 0)
O Claude Code lê este arquivo automaticamente ao trabalhar no repositório. Ele garante que as regras do projeto sejam seguidas sem que você precise repeti-las.

```markdown
# Apocalipse em Horário Comercial

Jogo sério web sobre mudanças climáticas: o jogador é atendente de uma central de
emergência em Porto Ameno (cidade fictícia) e as chamadas ficam cada vez mais climáticas.
O ROADMAP.md é a fonte da verdade para o que construir; docs/GDD.md (se existir) para o design.
Siga o marco pedido e não adiante marcos futuros.

## Stack
- HTML + CSS + JavaScript (módulos ES) com Vite. Sem frameworks.
- Não instale dependências novas sem perguntar.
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
```

---

## 4. Convenções de código

- **JavaScript moderno com módulos ES** (`import`/`export`). Use `// @ts-check` no topo dos arquivos e comentários JSDoc nas funções, para pegar erros de tipo sem precisar de TypeScript.
- **Três camadas separadas:**
  - `sistemas/`: regras puras. Recebem dados e devolvem resultados (por exemplo, `resolverDespacho(chamada, escolha)` → `{ acertou, motivo, deltaColapso }`). São fáceis de testar.
  - `telas/` e `ui/`: só desenham e capturam cliques.
  - `dados/`: o conteúdo do jogo.
- **Estado único** em `estado.js`. As telas escutam mudanças pelo `eventos.js` (um "emitir/ouvir" simples).
- **CSS com variáveis**: o tema de cada dia, o tamanho do texto e o modo daltonismo mudam só variáveis (`--cor-fundo`, `--tamanho-texto` etc.), aplicadas por classes no `<body>`.
- **Commits pequenos e frequentes**, com mensagem `marco-N: descrição`; cada um vira uma versão publicada.

---

## 5. Estrutura do repositório

```
apocalipse-horario-comercial/
├── .github/
│   └── workflows/
│       └── deploy.yml          # publica no GitHub Pages (seção 3.3)
├── index.html
├── package.json
├── package-lock.json           # gerado pelo Claude; necessário para o npm ci
├── vite.config.js              # base: './' (o site fica numa subpasta do domínio)
├── CLAUDE.md
├── ROADMAP.md
├── README.md                   # link do jogo + como jogar, em poucas linhas
├── docs/
│   └── GDD.md                  # opcional: GDD exportado em Markdown
├── referencias/                # wireframes e ilustrações de referência (não vão para o site)
├── public/
│   └── assets/
│       ├── img/                # mapa, retratos (webp/png)
│       ├── modelos/            # modelos 3D CC0 em GLB (série V), listados em CREDITOS.md
│       ├── audio/              # murmúrios, efeitos, trilhas
│       └── fontes/
├── src/
│   ├── main.js                 # ponto de entrada
│   ├── roteador.js             # mostra uma tela por vez
│   ├── estado.js               # estado da partida + salvar/carregar
│   ├── eventos.js              # emitir(nome, dados) / ouvir(nome, funcao)
│   ├── versao.js               # lê import.meta.env.VITE_VERSAO para o rodapé
│   ├── config/
│   │   └── balanco.js          # todos os números ajustáveis
│   ├── dados/
│   │   ├── orgaos.json
│   │   ├── bairros.json
│   │   ├── chamadas/           # dia_1.json … dia_5.json, modelos_hora_extra.json
│   │   ├── investimentos.json
│   │   ├── jornais.json
│   │   ├── dicas_socorro.json
│   │   └── eventos.json        # nome legível de cada tipo de evento
│   ├── sistemas/
│   │   ├── aleatorio.js        # sorteios com semente (partidas repetíveis)
│   │   ├── relogio.js
│   │   ├── fila.js
│   │   ├── frota.js
│   │   ├── colapso.js
│   │   ├── despacho.js
│   │   ├── dia.js              # monta as chamadas do dia e aplica a adaptação
│   │   ├── orcamento.js
│   │   ├── dificuldade.js
│   │   ├── gerador_hora_extra.js
│   │   └── telemetria.js
│   ├── telas/
│   │   ├── menu.js
│   │   ├── jogo.js
│   │   ├── jornal.js
│   │   ├── relatorio.js
│   │   ├── investimentos.js
│   │   ├── demitido.js
│   │   ├── sobre.js
│   │   ├── final.js            # jornal especial + debriefing
│   │   └── acessibilidade.js
│   ├── ui/                     # cartao_chamada.js, botao_orgao.js, balao_socorro.js, mapa.js, grafico.js
│   ├── cena3d/                 # sala 3D low poly (série V): cena.js, camera.js, modelos.js, estado_sala.js
│   ├── debug/
│   │   ├── painel.js           # painel ?debug
│   │   └── erros.js            # painel vermelho com "Copiar erro"
│   └── estilos/                # base.css, tema.css, telas.css, acessibilidade.css
└── tests/                      # testes dos sistemas com Vitest (rodam no GitHub Actions)
```

O Vite importa JSON diretamente: `import orgaos from './dados/orgaos.json'`.

---

## 6. Modelo de dados (JSON)

### 6.1 `orgaos.json`
```json
[
  { "id": "190", "nome": "Polícia",      "veiculo": "viatura",    "frota_inicial": 3 },
  { "id": "192", "nome": "SAMU",         "veiculo": "ambulância", "frota_inicial": 2 },
  { "id": "193", "nome": "Bombeiros",    "veiculo": "caminhão",   "frota_inicial": 2 },
  { "id": "199", "nome": "Defesa Civil", "veiculo": "equipe",     "frota_inicial": 1 }
]
```

### 6.2 `bairros.json`
```json
[
  { "id": "orla",        "nome": "Orla (Praia do Sossego)", "riscos": ["ressaca", "erosao", "insolacao"] },
  { "id": "morro",       "nome": "Morro da Vista",          "riscos": ["deslizamento"] },
  { "id": "centro",      "nome": "Centro e Beira-Rio",      "riscos": ["alagamento", "enchente", "ilha_calor"] },
  { "id": "serra_seca",  "nome": "Serra Seca",              "riscos": ["seca", "queimada"] },
  { "id": "parque",      "nome": "Parque Estadual",         "riscos": ["incendio_florestal", "fumaca"] }
]
```

### 6.3 Chamada (`chamadas/dia_N.json`)
```json
{
  "id": "d3_kelly_ressaca",
  "hora": "10:40",
  "personagem": "kelly",
  "bairro": "orla",
  "titulo_fila": "Água no quiosque",
  "icone": "agua",
  "emocao": "nervosa",
  "climatica": true,
  "evento": "ressaca",
  "trote": false,
  "orgao_correto": "193",
  "gravidade": 2,
  "tempo_limite": 60,
  "fala_inicial": "A maré tá subindo muito, a água já chegou no quiosque!",
  "endereco_vago": true,
  "respostas": {
    "onde": "Na praia, perto dos quiosques!",
    "confirmar": "Quiosque 12, em frente ao posto 2.",
    "presos": "Eu e o Tiago, presos no deque!",
    "agua": "O mar subiu tudo, tá batendo no deque!"
  },
  "essenciais": ["presos"],
  "feedback_acerto": "Bombeiros retiraram todos do quiosque a tempo.",
  "feedback_erro": "Ressaca com pessoas em risco é com os Bombeiros (193).",
  "mitigada_por": "barreira_orla"
}
```

Campos:
- `gravidade` (1 a 3) define o impacto no Medidor de Colapso.
- `tempo_limite` são segundos reais antes de a chamada "estourar".
- `trote: true` exige `orgao_correto: null`.
- `mitigada_por` é o id de um investimento que reduz ou elimina esta chamada.
- As perguntas não ficam na chamada: vêm do **catálogo** `perguntas.json` (seção 6.3.1), igual para toda ligação. A chamada só diz como responde (`respostas`, por id do catálogo) e quais perguntas são `essenciais` para ela (revelam o órgão, a gravidade ou o trote). `uteis` é opcional, para uma pergunta normalmente irrelevante que nesta chamada ajuda.
- Toda chamada responde `onde`. `endereco_vago: true` faz essa resposta ser aproximada e exige uma resposta para `confirmar`.
- Pergunta do catálogo sem resposta na chamada recebe a resposta do personagem (`respostas`, ou `respostas_trote` em trotes, em `personagens.json`) ou uma resposta padrão do catálogo. Por isso, a chamada precisa responder toda pergunta cujo padrão contradiria a cena (por exemplo, `agua` numa enchente).

### 6.3.1 Catálogo de perguntas (`perguntas.json`)
```json
{
  "grupos": [{ "id": "local", "nome": "Local" }, { "id": "situacao", "nome": "Situação" }, { "id": "riscos", "nome": "Riscos" }, { "id": "quem_liga", "nome": "Quem liga" }],
  "perguntas": [
    { "id": "onde",      "grupo": "local", "texto": "Onde é a ocorrência?", "curto": "Onde é?", "rotulo": "Local", "padrao": ["Aqui, moço! Manda alguém!"] },
    { "id": "confirmar", "grupo": "local", "requer": "onde", "texto": "Pode confirmar a rua e o número, ou um ponto de referência?", "curto": "Confirmar endereço", "rotulo": "Referência", "padrao": ["É isso mesmo que eu falei."] },
    { "id": "nome",      "grupo": "quem_liga", "irrelevante": true, "texto": "Qual o seu nome, para retorno?", "curto": "Nome?", "rotulo": "Nome", "padrao": ["Anota depois, moço. Manda alguém!"] }
  ]
}
```
- São 15 perguntas em 4 grupos: local (onde, confirmar endereço), situação (o que acontece, feridos, consciência, presos, quantas pessoas), riscos (fogo, água, estrutura, fios, agressor, animal) e quem liga (adulto, nome). Só fica no catálogo pergunta que é essencial em pelo menos uma chamada.
- "Nome?" é `irrelevante: true`: na maioria das ligações gasta tempo e tira pontos, mas entrega o trote do dia 5. As perguntas de cadastro que nunca eram essenciais (imóvel próprio, plano de saúde, celular ou fixo, profissão, já ligou antes) saíram depois dos testes de jogo.
- `curto` é o texto do botão; `texto` aparece na transcrição; `rotulo` é o campo na ficha; `requer` esconde a pergunta até outra ser feita.
- Tipo de cada pergunta numa chamada: `endereco` (onde), `endereco_confirmar` (confirmar, se o endereço é vago), `essencial`, `util` (a chamada responde, mas não decide), `neutra` (a chamada não responde: só gasta tempo) ou `irrelevante` (gasta tempo e tira pontos).

### 6.4 `investimentos.json`
```json
[
  { "id": "viatura_190", "tipo": "responder", "nome": "+1 viatura (190)", "icone": "🚓", "custo": 60, "libera_dia": 2,
    "descricao": "mais atendimentos de polícia", "efeito": { "frota": { "190": 1 } } },
  { "id": "drenagem_beira_rio", "tipo": "adaptar", "nome": "Drenagem na Beira-Rio", "icone": "🕳️", "custo": 150, "libera_dia": 3,
    "descricao": "menos alagamentos e enchentes", "efeito": { "reducao": 0.6, "atraso_dias": 1 } },
  { "id": "alerta_sms_morro", "tipo": "adaptar", "nome": "Alerta por SMS no Morro", "icone": "📱", "custo": 70, "libera_dia": 3,
    "descricao": "evacuação antecipada de deslizamentos", "efeito": { "reducao": 0.4, "reducao_gravidade": 1, "atraso_dias": 0 } }
]
```
- `libera_dia` é o primeiro dia que pode ser **planejado** com o item. O planejamento acontece depois de cada dia, para o dia seguinte; por isso o primeiro é o do dia 2.
- **Responder** é um reforço de veículo **só para o dia seguinte**: precisa ser comprado de novo a cada dia.
- **Adaptar** é uma obra permanente. Vale a partir do dia planejado + `atraso_dias` e não pode ser comprada de novo. Uma obra que só ficaria pronta depois do dia 5 aparece como "não fica pronta a tempo".
- Quem decide quais chamadas uma obra evita é o campo `mitigada_por` de cada chamada (seção 6.3), não o bairro.

Lista completa (custos em R$ mil; orçamento de 300 por dia, que não acumula):
- **Responder (desde o dia 2):** viatura 190 (60), ambulância 192 (80), caminhão 193 (90), equipe 199 (70).
- **Dia 2:** pontos de hidratação na Orla (60), abrigos climatizados (90), arborização no Centro (100, obra de 1 dia).
- **Dia 3:** drenagem na Beira-Rio (150, obra de 1 dia) e alerta por SMS no Morro (70).
- **Dia 4:** brigada de incêndio (120) e cisternas na Serra Seca (80).
- **Dia 5:** barreira e contenção na Orla (130).

### 6.5 `jornais.json`
```json
[
  { "dia": 1, "turno": "manha", "manchetes": ["Festa junina do Centro bate recorde de público", "Prefeitura promete tapar buraco da Av. Beira-Rio"], "nota": "Calor acima da média para a época." },
  { "dia": 3, "turno": "noite", "condicao": "colapso_alto", "manchetes": ["Central de emergência não dá conta das chamadas durante temporal"] },
  { "dia": 3, "turno": "noite", "condicao": "padrao",       "manchetes": ["Chuva de um mês cai em seis horas; Defesa Civil evacua parte do Morro da Vista"] }
]
```

Condições possíveis, em ordem de prioridade: `juninho_ignorado` (dia 5), `colapso_alto` (Colapso máximo ≥ 70), `investiu_adaptacao` (alguma ocorrência evitada no dia), `nao_investiu` (do dia 3 em diante, sem nenhuma obra comprada), `acerto_baixo` (acerto < 60%) e `acerto_alto` (acerto ≥ 85% com Colapso máximo < 40). O jornal usa a primeira condição que tenha edição própria e, se nenhuma tiver, a padrão (sem `condicao`). Os limites ficam em `BALANCO.relatorio`.

### 6.6 `dicas_socorro.json`
```json
{
  "erro_orgao_193": "Fogo, resgate e gente presa é com os Bombeiros. Anota aí, meu filho.",
  "erro_orgao_199": "Encosta encharcada ou risco de desabar é com a Defesa Civil, o 199.",
  "trote_despachado": "Jacaré no banheiro? Olha o histórico antes de mandar viatura.",
  "real_como_trote": "Escuta o fundo da ligação. Voz assustada e barulho de água não é brincadeira.",
  "fila_estourando": "Prioriza quem tem gente em risco. Gato pode esperar um pouco."
}
```

---

## 7. Regras e fórmulas iniciais

Todos os números ficam em `src/config/balanco.js` e são **valores de partida para ajustar nos testes**.

| Regra | Valor inicial |
|---|---|
| Duração de um dia | 300 s reais (relógio de 8:00 a 18:00 → 2 min de jogo por segundo) |
| Chamadas por dia (1 a 5) | 8 · 12 · 16 · 20 · 24 |
| % de chamadas climáticas (1 a 5) | 0 · 40 · 60 · 75 · 90 |
| Frota inicial | 1 veículo por órgão (190, 192, 193 e 199); reforços comprados valem só para o dia seguinte |
| Tempo de missão de um veículo | 35 s reais (depois volta a ficar disponível) |
| Tempo máximo em linha | 45 s (somando antes e depois de pôr em espera); depois, a pessoa desliga |
| Orçamento por dia | R$ 200 mil (não acumula) |

**Relógio:** usa `requestAnimationFrame` e conta o tempo real entre quadros. Ele **pausa sozinho** quando a aba fica escondida (evento `visibilitychange`), para o aluno não ser punido por trocar de janela.

**Medidor de Colapso (0 a 100):**

| Evento | Efeito |
|---|---|
| Chamada passou do `tempo_limite` sem socorro (na fila ou em espera; o relógio conta desde a chegada) | +4 × gravidade, a cada 10 s |
| A pessoa desligou (passou do tempo máximo em linha) | +5 × gravidade (trote: 0) |
| Despacho para órgão errado | +10 × gravidade |
| Viatura despachada para trote | +5 e o veículo fica ocupado |
| Chamada real encerrada como trote | +15 × gravidade |
| Atendimento correto | −5 |
| Fim do dia | −30 (a equipe descansa) |
| Medidor chega a 100 | colapso: o jogador é "demitido" e pode repetir o dia |

**Frota curta (1 veículo por órgão):** administrar a frota faz parte do desafio.
- **Sem veículo livre, nada sai.** Ao clicar no órgão sem veículo, a central avisa a pessoa ("No momento não há veículos disponíveis. Aguarde um instante na linha, por favor."), o botão do órgão aparece tracejado e a chamada guarda qual órgão o atendente quis acionar.
- **Pôr em espera / trocar de chamada:** o botão "Pôr em espera" (ou clicar em outra ligação da fila) devolve a chamada em linha para a fila, no lugar da sua chegada, guardando as perguntas feitas e o tempo já passado em linha. O cartão mostra "⏸ em espera · aguarda 🚒 193" e, quando aquele veículo volta, muda para "✔ 193 livre: retome e despache". A barra superior mostra quantas chamadas em espera aguardam cada órgão.
- **Retomar e despachar:** com o veículo livre, o atendente volta à chamada e despacha; a central diz "A assistência está indo até você. Fique em local seguro."
- **Tempo máximo em linha:** uma barra mostra quanto falta; com menos de 25% ela fica em alerta (ícone e texto). Ao zerar, a pessoa desliga e a ligação conta como não atendida. O tempo em espera não conta para esse limite, mas conta para o `tempo_limite` da fila.

**Efeito da adaptação:** ao montar as chamadas de um dia (`dia.js`), cada chamada com `mitigada_por` cujo investimento esteja ativo é removida com probabilidade `reducao`; se ficar, tem a gravidade reduzida em `reducao_gravidade`. Ligações de arco (a ligação real do Juninho) nunca são removidas. Cada remoção conta como **ocorrência evitada** e aparece no relatório e no jornal. Os sorteios usam `aleatorio.js` com semente (um sorteio por chamada, sempre), para que a mesma semente gere sempre a mesma partida.

### 7.1 Triagem (Marco 3.5)

| Parte da nota (0 a 100) | Pontos |
|---|---|
| Encaminhamento correto (órgão certo, ou trote identificado) | 50 |
| Endereço confirmado · aproximado · não perguntado | 20 · 10 · 0 |
| Perguntas essenciais feitas (proporcional) | até 30 |
| Cada pergunta irrelevante | −10 |

Em trotes, a parte do endereço vale para quem fez ao menos uma pergunta essencial antes de encerrar. Perguntas neutras não mudam a nota, mas cada resposta leva 2 s de jogo (`BALANCO.triagem.segundosResposta`), e só dá para fazer a próxima pergunta depois da resposta.

| Endereço ao despachar | Tempo do veículo | Colapso extra |
|---|---|---|
| Confirmado | normal | 0 |
| Aproximado | ×1,3 | +2 × gravidade |
| Não perguntado | ×1,6 | +4 × gravidade |

**Estrelas (fim do Modo Expediente):**
- ★: completou os 5 dias.
- ★★: acerto médio ≥ 70%.
- ★★★: acerto ≥ 80% **e** ≥ 30% do orçamento total em adaptação. Concede o título de "Funcionário do Mês".

As mesmas regras valem para as **estrelas do dia** no relatório: ★ por sobreviver ao dia, ★★ com acerto ≥ 70%, ★★★ com acerto ≥ 80% e (a partir do Marco 5) ≥ 30% do orçamento do dia em adaptação.

**Dificuldade adaptativa:** a média móvel considera as últimas 6 chamadas.
- Acerto > 85%: o intervalo entre chamadas cai 15%.
- Acerto < 50%: o intervalo aumenta 25% e a Dona Socorro dá uma dica.
- No Modo Hora Extra, a dificuldade não é reduzida.

**Modo Hora Extra:** a cada dia, +15% de chamadas e +1 de gravidade média a cada 3 dias. A redução por adaptação tem teto de 60%. Como o volume cresce sem limite e a adaptação não, o colapso é inevitável. Esse é o argumento do jogo: só adaptar não basta, também é preciso mitigar.

---

## 8. Telemetria (registro de dados)

O módulo `telemetria.js` guarda os eventos da sessão no `localStorage` (chave `aehc_telemetria`). A tela final tem o botão **Baixar dados (CSV)**, que gera o arquivo no próprio navegador (com `Blob` e um link de download), para usar no plano de testes.

| Evento | Campos |
|---|---|
| `chamada_atendida` | dia, id, evento, climatica, segundos_na_fila, segundos_em_linha, perguntas_feitas, orgao_escolhido, orgao_correto, acertou, foi_trote, marcou_trote |
| `fim_do_dia` | dia, acerto_pct, tempo_medio, atendidas, evitadas, colapso_max, orcamento_adaptacao_pct |
| `investimento` | dia, id, tipo, custo |
| `colapso` | dia, hora_jogo |

Além dos campos da tabela, cada linha leva `codigo`, `momento` (data e hora) e `registro` (o nome do evento), e `chamada_atendida` leva também `nota_triagem`.
| `sessao` | modo, duracao_total, estrelas, dias_sobrevividos, semente |

Cada sessão recebe um código curto (por exemplo, `AEHC-4F2K`), mostrado na tela final, para o aluno anotar no questionário e você cruzar com o CSV sem pedir nomes.

---

## 9. Layout da tela principal

```html
<div id="tela-jogo" class="tela">
  <header class="barra-superior">
    <span class="relogio">08:00</span>
    <span class="rotulo-dia">Dia 1 de 5</span>
    <div class="medidor-colapso"><progress max="100" value="0"></progress> <span>0%</span></div>
    <ul class="frota"><!-- 190 2/3 · 192 1/2 · 193 2/2 · 199 1/1 --></ul>
    <button class="ajuda" aria-label="Ajuda">?</button>
  </header>

  <main class="corpo">            <!-- grid: fila | chamada ativa | mapa -->
    <section class="fila" aria-label="Fila de chamadas"><ol></ol></section>
    <section class="chamada-ativa" aria-live="polite">
      <div class="cabecalho"><!-- retrato, nome, bairro, emoção --></div>
      <div class="transcricao"></div>
      <div class="perguntas"></div>
      <div class="despacho"><!-- 190 192 193 199 + Encerrar como trote --></div>
      <dl class="ficha"></dl>
    </section>
    <section class="mapa" aria-label="Mapa de Porto Ameno">
      <svg viewBox="0 0 400 500"><!-- bairros, marcadores, veículos --></svg>
    </section>
  </main>

  <aside class="balao-socorro" role="status"></aside>
  <div class="feedback" role="alert"></div>
</div>
```

- O mapa é um **SVG**: cada bairro é uma forma com `id` (`orla`, `morro`…), o que permite pintar alagamento e fumaça e animar os veículos com a Web Animations API (`elemento.animate`).
- Em telas estreitas (celular), as três colunas viram **abas** (Fila · Chamada · Mapa).

**Eventos principais (`eventos.js`):**
`chamada_chegou` · `chamada_selecionada` · `pergunta_feita` · `chamada_resolvida` · `veiculo_partiu` · `veiculo_voltou` · `colapso_mudou` · `colapsou` · `dia_terminou` · `investimento_comprado`

---

## 10. Ferramentas de teste no navegador

Estas ferramentas são criadas aos poucos, a partir do Marco 0, e tornam os testes no link publicado muito mais rápidos.

**Parâmetros na URL** (acrescente ao final do link do jogo):

| Exemplo | Efeito |
|---|---|
| `…/apocalipse-horario-comercial/?debug` | Mostra o painel de depuração |
| `?dia=3` | Começa direto no dia 3 (com investimentos padrão) |
| `?seed=42` | Usa a semente 42; a mesma semente gera sempre a mesma partida |
| `?vel=4` | Relógio 4× mais rápido |
| `?debug&dia=5&seed=7` | Combinações são permitidas |

**Painel de depuração (`?debug`):**
- Velocidade do relógio (1× · 4× · 10×) e botão "Terminar o dia agora".
- Colapso em 0 ou 90.
- Mostrar gabarito: o órgão correto aparece em cada cartão da fila.
- Disparar uma chamada específica pelo `id`.
- Ganhar R$ 1 milhão na tela de investimentos.
- Apagar o progresso salvo e a telemetria.
- Em modo debug, `window.jogo` expõe o estado para inspecionar no console.

**Sempre visíveis:**
- **Rodapé de versão:** código do commit e data do build (por exemplo, `v a1b2c3d · 26/11 14:32`). Serve para conferir se você está testando a versão nova.
- **Painel de erro:** qualquer erro de JavaScript abre um painel vermelho com a mensagem, o arquivo, a linha, a versão e um botão **"Copiar erro"**. Funciona também no celular, onde não há console.

**Ferramentas do navegador no PC (F12):**
- **Console:** mostra os erros e avisos.
- **Modo dispositivo** (Ctrl+Shift+M): simula a tela de um celular. Melhor ainda: abra o link no seu próprio celular.
- **Application → Local Storage:** mostra o progresso salvo e a telemetria.
- **Lighthouse → Acessibilidade:** dá uma nota e aponta problemas de contraste, rótulos e foco.

**Testes automáticos:** a partir do Marco 2, o Claude escreve testes (Vitest) para `src/sistemas/`. Eles rodam no GitHub Actions a cada envio, e um teste quebrado impede a publicação, protegendo a versão no ar.

---

## 11. Marcos

Cada marco termina em algo **jogável no link publicado**. Marque as caixas conforme avança.

### Marco 0 · Repositório publicando sozinho
- [x] Configuração inicial no GitHub (seção 3.1), feita por você.
- [x] Projeto Vite sem framework, com `vite.config.js` usando `base: './'`.
- [x] Estrutura de pastas da seção 5, `CLAUDE.md` (seção 3.4), este `ROADMAP.md` e um `README.md` curto com o link do jogo.
- [x] Fluxo `.github/workflows/deploy.yml` (seção 3.3).
- [x] `roteador.js` com telas provisórias: menu → jogo → menu.
- [x] `tema.css` em tons de cinza, imitando os wireframes (fonte legível, botões com borda grossa).
- [x] Importar `orgaos.json` e mostrar a lista na tela de jogo provisória.
- [x] `balanco.js` com as constantes da seção 7 e `aleatorio.js` com sorteio por semente.
- [x] Rodapé de versão, painel de erro com "Copiar erro" e esqueleto do painel `?debug`.
- [x] Wireframes e ilustrações de referência em `referencias/`.

**Como testar:** abra o link do jogo, clique em "Começar Expediente" e veja a lista dos quatro órgãos. Abra o link com `?debug` e veja o painel. Confira no rodapé se a versão bate com o último commit no GitHub. Abra também no celular.

**Pronto quando:** o fluxo do GitHub Actions termina com ✓ verde, o jogo abre no link sem erros e troca de tela.

### Marco 1 · Uma chamada do começo ao fim
- [x] Layout da tela de jogo (seção 9): barra superior, fila, chamada ativa e mapa (ainda um retângulo).
- [x] Carregar **uma** chamada fixa (o gato do Seu Arlindo) e mostrá-la na chamada ativa: personagem, bairro, fala inicial e indicação de murmúrio com emoção.
- [x] Botões de pergunta: ao clicar, a resposta entra na transcrição e preenche a **ficha da ocorrência**.
- [x] Botões **190 · 192 · 193 · 199** e **Encerrar como trote**.
- [x] `despacho.js`: `resolverDespacho(chamada, escolha)` devolve `{ acertou, motivo, deltaColapso }`.
- [x] Mensagem de feedback (acerto ou erro, com motivo), sempre com **ícone + texto**, nunca só cor.

**Como testar:** atenda o gato, escolha 192 e leia a explicação do erro. Recarregue a página, escolha 193 e veja a mensagem de acerto. Teste as perguntas e confira a ficha sendo preenchida.

**Pronto quando:** dá para atender a chamada, errar, entender o motivo e acertar na tentativa seguinte.

### Marco 2 · Um dia completo (dia 1)
- [x] `relogio.js`: 8:00 → 18:00 em 300 s, com pausa automática quando a aba fica escondida.
- [x] `fila.js`: chamadas entram na fila no horário `hora`, com tempo de espera visível e alerta ⚠ ao passar do limite.
- [x] `frota.js`: veículos por órgão, contador `disponíveis/total` na barra. Sem veículo livre, o botão fica desabilitado com o texto "sem veículo".
- [x] Mapa em SVG com os 5 bairros (formas simples e nomes), marcador piscando no bairro da chamada e ícone do veículo indo e voltando.
- [x] `colapso.js` com as regras da seção 7 e a barra na interface. Ao chegar a 100, a tela **"Você foi demitido!"** oferece "Repetir o dia".
- [x] Conteúdo completo de `dia_1.json` (Apêndice A), com as chamadas banais dos personagens recorrentes e os trotes do Juninho.
- [x] **Tutorial da Dona Socorro** no dia 1: balões que apresentam uma área da tela por vez (fila → chamada → perguntas → despacho → trote → mapa), com botão "Pular tutorial".
- [x] Painel de depuração: velocidade do relógio, colapso em 90 e gabarito.
- [x] Primeiros testes automáticos: `despacho.js` e `colapso.js`.

**Como testar:** jogue o dia 1 inteiro em velocidade normal pelo menos uma vez. Depois use `?debug&vel=10` para repetir rápido. Coloque o colapso em 90 e deixe uma chamada estourar para ver a demissão. Troque de aba por 10 s e confira se o relógio parou.

**Pronto quando:** o dia 1 é jogável do início ao fim, com vitória (18:00) e derrota (colapso).

### Marco 3 · Os cinco dias e a escalada
- [x] `dia.js` e `roteador.js`: sequência jornal da manhã → expediente → relatório → investimentos → próximo dia. Por enquanto, o relatório e os investimentos podem ser telas provisórias com um botão "Continuar".
- [x] Escrever `dia_2.json` a `dia_5.json` seguindo a progressão do GDD:
  - Dia 2: calor extremo (insolação na orla, mal-estar no Centro, quedas de energia).
  - Dia 3: chuvas intensas (alagamentos no Centro e na Beira-Rio, risco no Morro, evacuação preventiva com o 199).
  - Dia 4: seca e queimadas (poço do Seu Zé, incêndio na Serra Seca e no Parque, Seu Arlindo passa mal).
  - Dia 5: tempestade perfeita (ressaca no quiosque da Kelly, enchente, **ligação verdadeira do Juninho**).
- [x] Arco do Juninho: o estado guarda quantos trotes ele já passou. No dia 5, a ligação real tem pistas na transcrição (voz assustada, barulho de água, endereço em área de risco). Se o jogador encerrar como trote, o jornal da noite conta que **vizinhos resgataram o menino horas depois**, sem cena trágica, e a Dona Socorro comenta o ocorrido.
- [x] Mudança visual por dia: classe `dia-1` … `dia-5` no `<body>` muda as variáveis CSS (azul → laranja → vermelho). O ícone do ar-condicionado vira ventilador no dia 3, e a luz pisca no dia 4 (com animação CSS que respeita a opção de desligar piscadas e o `prefers-reduced-motion`).
- [x] `dificuldade.js` (seção 7).
- [x] Parâmetros `?dia=N` e `?seed=N`.

**Como testar:** abra o link com `?debug&dia=5` e procure a ligação real do Juninho. Teste os dois caminhos: acreditar e encerrar como trote. Compare as cores de `?dia=1` e `?dia=4`. Jogue os cinco dias com `?vel=10` e observe a fila crescer.

**Pronto quando:** dá para jogar os cinco dias em sequência e sentir a fila crescer e as chamadas climáticas dominarem.

### Marco 3.5 · Triagem: perguntas, endereço e chamadas ambíguas
O jogador precisa **investigar** antes de despachar: as falas iniciais ficam menos óbvias a cada dia, e as pistas decisivas aparecem nas respostas.

- [x] Catálogo único de perguntas (`perguntas.json`, seção 6.3.1), agrupado em Local, Situação, Riscos e Quem liga; cada chamada só define as respostas e as perguntas essenciais. O tipo de cada pergunta (`endereco`, `endereco_confirmar`, `essencial`, `util`, `neutra` ou `irrelevante`) fica escondido até o feedback.
- [x] Cada resposta leva um tempo para chegar ("respondendo…"); perguntar tudo custa tempo de fila.
- [x] Perguntas que só aparecem depois de outra (campo `requer`): "Confirmar endereço" depois de "Onde é?".
- [x] Endereço com três estados na ficha: **não perguntado**, **aproximado** (resposta vaga, falta confirmar) e **confirmado**. Despachar sem endereço confirmado deixa o veículo mais lento e a ocorrência piora (mais Colapso).
- [x] Nota de triagem de 0 a 100 por chamada (encaminhamento + endereço + perguntas essenciais − perguntas desnecessárias), mostrada no feedback com o que faltou perguntar.
- [x] Nota média da triagem no resumo do dia (vira um indicador do relatório no Marco 4).
- [x] Reescrita do tom: dia 1 continua didático; a partir do dia 2, a fala inicial não entrega o órgão, e a pista decisiva fica numa resposta. Trotes ficam sutis (contradições, risadas ao fundo, endereço que não fecha) e só são identificáveis perguntando.
- [x] A partir do dia 2, moradores conhecidos aparecem como "Número não identificado" até se apresentarem na ligação (o Juninho nunca se apresenta).
- [x] Perguntas de cadastro plausíveis no catálogo ("O imóvel é próprio ou alugado?", "Tem plano de saúde?"), que custam tempo e pontos — exceto quando revelam um trote.
- [x] Testes: pontuação, efeitos do endereço, tempo de resposta e validação do conteúdo (toda chamada responde `onde`; endereço vago tem `confirmar`; essenciais respondidas e do catálogo).

**Como testar:** atenda uma chamada do dia 3 sem perguntar nada e despache. O feedback deve mostrar a nota baixa, "endereço não confirmado" e o veículo demorando mais no mapa. Depois, atenda outra perguntando o endereço, confirmando o número e fazendo as perguntas essenciais, e compare a nota. Use `?debug` com **Gabarito**: ele mostra também o tipo de cada pergunta.

**Pronto quando:** dá para errar o órgão de uma chamada do dia 4 por não ter perguntado, e o feedback explica qual pergunta teria revelado a resposta.

### Marco 4 · Relatório do dia e jornal
- [x] `relatorio.js`: os indicadores (acerto, nota média da triagem, tempo médio de resposta, atendidas, % do orçamento em adaptação), sempre comparados ao dia anterior com seta e texto ("▲ +14 pontos · melhor que no dia 2"). As metas de cada um ficam em `BALANCO.relatorio`; a adaptação só é avaliada quando os investimentos existirem (Marco 5).
- [x] `grafico.js`: gráfico de linha em SVG com o acerto por dia e a fatia de chamadas climáticas (linha cheia × tracejada, legenda, rótulo direto, dica ao passar o mouse e tabela "Ver os números").
- [x] Comentário da Dona Socorro escolhido pelo pior indicador do dia (o mais longe da meta), com falas em `relatorio.json`; quem bate todas as metas recebe elogio.
- [x] Estrelas do dia no topo do relatório (regras da seção 7.1).
- [x] `jornal.js`: manchetes da manhã e da noite escolhidas pela condição (seção 6.5), agora também pelo desempenho (`acerto_alto`, `acerto_baixo`). A edição da noite fica dentro do relatório, como no wireframe. A vinheta fica mais séria a cada dia (`vinhetas.json`: AO VIVO → URGENTE → PLANTÃO piscando, com o nome da cobertura).
- [x] A tela provisória de fim do dia saiu: o fluxo agora é jornal da manhã → expediente → relatório (com o jornal da noite) → investimentos.

**Como testar:** jogue um dia acertando tudo (use o gabarito) e outro errando de propósito. Confira se os números, o gráfico, o comentário e a manchete mudam de acordo.

**Pronto quando:** ao fim de cada dia aparecem o relatório com números reais da partida e um jornal coerente com o desempenho.

### Marco 5 · Investimentos e adaptação
- [x] `investimentos.js`: colunas **RESPONDER** e **ADAPTAR**, com custo, efeito em linguagem simples ("vale já amanhã", "obra de 1 dia", "atinge N ocorrências previstas amanhã"), itens bloqueados ("libera no dia N"), obras já feitas ("✔ Em vigor") e saldo do orçamento, com aviso quando não cabe.
- [x] Faixa **"Previsão para amanhã"** listando os eventos do próximo dia por bairro, para orientar a escolha.
- [x] Faixa **"Efeito esperado"** mostrando ocorrências previstas antes → depois das escolhas e os reforços de veículos.
- [x] `orcamento.js` aplica os efeitos: frota extra (só no dia seguinte) e adaptações (a partir de `atraso_dias`, permanentes).
- [x] `dia.js` aplica `mitigada_por` (seção 7) e contabiliza as ocorrências evitadas, com testes automáticos.
- [x] O relatório mostra a % do orçamento em adaptação e as ocorrências evitadas; o jornal da noite ganha as edições `investiu_adaptacao` (dias 2 a 5) e `nao_investiu` (dias 3 a 5).

**Como testar:** jogue duas partidas com a mesma semente (`?seed=1&vel=10`). Na primeira, compre só viaturas; na segunda, invista em adaptação. Compare as ocorrências evitadas e o colapso nos dias 4 e 5.

**Pronto quando:** as duas estratégias levam a resultados claramente diferentes nos dias 4 e 5.

### Marco 6 · Final, debriefing, telemetria, menu e salvamento
- [x] `final.js`: **jornal especial** comparando "sua Porto Ameno" com "a Porto Ameno que poderia ter sido". `simulacao.js` joga a semana de novo sem tela, com a mesma semente, no ritmo (tempo em linha) e com o acerto do jogador em cada dia, trocando só a estratégia: quem pôs ≥ 30% em adaptação é comparado com "só veículos", e os outros com "obras primeiro". Textos em `final.json`.
- [x] Relatório completo dos 5 dias (ocorrências, evitadas, acerto, triagem, tempo, Colapso, adaptação), gráfico, estrelas da semana e o título "Funcionário do Mês"; desfecho do Juninho.
- [x] Tela de debriefing com as quatro perguntas (em `debriefing.json`, cada uma com um dado da própria partida) e botão **"Modo projetor"** (uma pergunta por vez, letra grande, tela cheia, setas do teclado e Esc):
  1. Quando você percebeu que algo estava mudando?
  2. Por que você investiu (ou não) em prevenção?
  3. Quais ocorrências do jogo você reconhece de notícias reais do Brasil?
  4. Que risco climático existe no seu bairro, e o que você faria para preveni-lo?
- [x] `telemetria.js` completo (seção 8), código da sessão (`AEHC-XXXX`, sem letras ambíguas) e botão **Baixar dados (CSV)**. O CSV usa ponto e vírgula e vírgula decimal (abre direto no Excel em português) e traz só a sessão do código mostrado.
- [x] `menu.js`: Começar Expediente, Continuar, Hora Extra (bloqueado até concluir o dia 1; o modo chega no Marco 7), Acessibilidade (tela no Marco 8), Sobre o jogo, botão "?" e aviso de fotossensibilidade.
- [x] Salvamento automático no `localStorage` (`salvamento.js`) no começo de cada dia, ao fim do expediente e no fim da semana; **"Continuar"** volta ao último ponto (um dia interrompido recomeça do jornal da manhã). Sem `localStorage`, o jogo funciona e só não salva.
- [x] Painel de depuração: "Semana simulada → final" (com obras ou só veículos) para chegar ao final sem jogar a semana.

**Como testar:** jogue uma partida completa com `?vel=10`, baixe o CSV e abra numa planilha. No meio de outra partida, feche a aba, abra o link de novo e use "Continuar". Teste numa janela anônima (sem progresso salvo) para ver se nada quebra.

**Pronto quando:** um colega consegue jogar do menu até o debriefing sem ajuda, só com o link, e a sessão gera um CSV válido. **Aqui o protótipo mínimo está completo.**

### Incremento visual · sala 3D low poly (marcos V1 a V4)

Série acrescentada em 02/12/2026, depois do MVP. A central ganha uma **sala 3D low poly com pegada divertida**, com mesa, computador, telefone, janela e Dona Socorro. A interface continua em HTML: a câmera leva o jogador até o monitor, e a tela do jogo aparece ali. Pode ser feita antes do Marco 7.

**Regras da série**
- **Tecnologia:** [Three.js](https://threejs.org/) (`three`, versão fixa `~0.187.0`), autorizada pelo dono do projeto em 02/12/2026. Continua sendo Vite + JavaScript, publicado no GitHub Pages; nada de motor instalado.
- **Onde fica:** tudo do 3D em `src/cena3d/`, carregado por `import()` dinâmico. O jogo 2D abre primeiro e a sala chega depois, sem atrasar o início.
- **O 3D é decorativo:** nenhuma informação fica só na sala. Tudo o que o jogador precisa (fila, Colapso, frota, falas) continua no HTML, que é legível e acessível. O canvas leva `aria-hidden="true"`.
- **Estilo:** low poly, sombreamento chapado, proporções de brinquedo (monitor gordinho, telefone grande, cadeira de rodinhas exagerada), paleta saturada ligada às cores do dia (`--cor-dia`), cantos arredondados e humor nos objetos (o cartaz "Dias sem colapso", a planta que murcha, a caneca que esvazia).
- **Modelos:** feitos em código com formas simples (`src/cena3d/modelos.js`), o que combina com o low poly e não depende de download. Modelos prontos com licença CC0 ([Kenney](https://kenney.nl), [Quaternius](https://quaternius.com)) podem entrar em `public/assets/modelos/` (formato GLB), com autor e licença listados em `CREDITOS.md`. Como o ambiente do Claude não acessa esses sites, os pacotes chegam anexados na conversa.
- **Desempenho:** até 50 mil triângulos na cena, `devicePixelRatio` limitado a 1,5, desenho só quando algo muda e pausa com a aba escondida. Precisa rodar liso num computador modesto de escola.
- **Sem 3D:** sem WebGL, com `?sem3d` ou (no Marco 8) pela tela de Acessibilidade, o jogo fica no visual 2D atual. Com `prefers-reduced-motion`, a câmera corta em vez de deslizar; com "sem piscar", nada pisca na sala.
- **Testes:** a parte que decide o que a sala mostra (ângulo da câmera por tela, estado da sala a partir do expediente) fica em funções puras com testes no Vitest; o desenho é conferido no navegador.

### Marco V1 · A central 3D com o jogo dentro dos monitores
Primeira versão (02/12/2026): sala com a mesa de frente para a parede e a câmera entrando no monitor, trocando para a interface 2D. Refeita no mesmo dia, a pedido do dono do projeto, para o jogo rodar **dentro** da sala, como na imagem do GDD.

- [x] Adicionar `three` ao `package.json` e carregar `src/cena3d/` só quando o navegador tiver WebGL.
- [x] Central reorganizada: a mesa do operador fica **de costas para a parede**, e a câmera, na cadeira, vê a mesa e o resto da sala por trás dos monitores (colegas nas mesas, janelas com a cidade, ar-condicionado, ventilador, relógio de parede, telão do Jornal Ameno na parede do fundo, plaquinha "OPERADOR 04").
- [x] **Três monitores** com a interface HTML de verdade dentro (Three.js `CSS3DRenderer`; dá para clicar, rolar e usar o teclado como antes): esquerda = Colapso e fila de chamadas, meio = chamada ativa, direita = mapa e veículos livres. Os das pontas ficam virados para dentro.
- [x] **Telão:** jornal da manhã, relatório, investimentos, final e as outras telas aparecem no telão da parede do fundo, e a câmera vai até ele.
- [x] Menu por cima da sala, com a câmera mostrando a central de longe; "Começar" leva a câmera até o telão (jornal) e depois até a mesa.
- [x] Os balões da Dona Socorro e o tutorial continuam por cima de tudo, em 2D.
- [x] Em tela estreita (celular, ou janela com menos de 900 px de largura), a interface fica em 2D como antes e a sala aparece no menu.
- [x] `?sem3d` desliga a sala; sem WebGL, o jogo cai no 2D sem erro.
- [x] `cena3d/camera.js` e `cena3d/layout.js` (o que vai em cada monitor, em cada tela), com testes.

**Ajustes pedidos depois da primeira jogada (02/12/2026):**
- [x] Sai o painel flutuante em cima dos monitores.
- [x] Hora e dia ficam num relógio digital na parede do fundo; o estado do ar-condicionado aparece no próprio aparelho (ligado 22 °C, no máximo, ou "ERRO" com a placa "QUEBRADO"); no dia 5, um balde com goteira. `escritorio.json` ganhou `ar_condicionado` e `goteira`.
- [x] Medidor de Colapso no alto do monitor da esquerda; veículos livres embaixo do mapa, no monitor da direita.
- [x] Pausa, ajuda (?) e Menu num canto do HUD.
- [x] Telão menor, com parede em volta.
- [x] Falas da Dona Socorro sempre no HUD, nunca no computador ou no telão.

**Modelos em arquivo, editáveis (02/12/2026):**
- [x] Cada objeto da sala tem o seu `.glb` em `public/modelos/` (31 arquivos), listado em `public/modelos/modelos.json`. O jogo carrega os arquivos por cima das formas do código; se um arquivo faltar ou estiver com defeito, aquele objeto volta à forma do código.
- [x] `public/modelos/LEIA-ME.md`: como editar no Blender ou no editor do Three.js e publicar pelo site do GitHub; regras para o modelo encaixar; `extras` para objetos novos.
- [x] `ferramentas/exportar-modelos.cjs` gera os `.glb` a partir do código (só desenvolvimento; não sobrescreve modelos editados sem `--sobrescrever`).
- [x] `cena3d/manifesto.js` (leitura do manifesto) e teste dos arquivos publicados.

**Como testar:** abra o link no PC, comece o expediente e jogue um dia inteiro dentro dos monitores. Compare com `?sem3d` e com o celular.

**Pronto quando:** dá para jogar a semana inteira dentro da central 3D, sem troca para o 2D, com o texto legível num notebook comum; no celular e sem WebGL, nada quebra.

### Marco V2 · A sala reage ao jogo
- [x] O telefone (agora entre os monitores, à vista da cadeira) acende e pula a cada ligação que chega. A fila vira post-its colados na borda do monitor da esquerda, um por ligação; na mesa eles ficariam fora da vista de quem joga.
- [x] O quadro de cortiça, agora na parede da direita ao lado da mesa, mostra o mapa da cidade e os veículos em miniatura (com o número do órgão) saindo da central e voltando, ligados às missões.
- [x] ~~Os colegas das outras mesas se mexem~~: retirado a pedido do dono do projeto (02/12/2026); os colegas ficam parados.
- [x] O Colapso aparece na sala: pilhas de papel se acumulando na mesa, e a faixa "⚠ ALERTA · CENTRAL EM COLAPSO" com uma sirene no telão a partir de 70%. A sirene pulsa devagar, e fica acesa sem pulsar com movimento reduzido ou com o efeito de piscar desligado.
- [x] O cartaz "Dias sem colapso" conta os dias seguidos que terminaram com o Medidor abaixo de 70%, e subiu para a faixa de parede que se vê da mesa.
- [x] A janela e a luz da sala mudam com o dia (`escritorio.json` ganhou `ceu`, `ar_condicionado` e `goteira`): fim de tarde (dia 1); sol forte (dia 2); chuva, ar quebrado com o ventilador girando e goteira no balde (dia 3); céu laranja de fumaça (dia 4); tempestade com relâmpago e goteira (dia 5). O relâmpago respeita o aviso de fotossensibilidade. A luz piscando dos dias 4 e 5 continua a do HTML.
- [x] `cena3d/estado_sala.js`: função pura que transforma o expediente, o dia e a partida no estado da sala, com testes. Os números ficam em `BALANCO.sala`.

**Como testar:** `?debug&dia=N` para cada dia, e os botões de Colapso 0% e 90% do painel de depuração.

**Pronto quando:** sem ler nada, dá para dizer em que dia a semana está e se a central está em apuros.

### Marco V3 · Personagens e telas na sala
- [x] Dona Socorro low poly na mesa ao lado do operador (com a plaquinha "SUPERVISORA"). As falas continuam no HUD, e ela sai do retrato de cada balão com um saltinho e mexe a cabeça enquanto fala (busto 3D com o mesmo modelo da mesa; parada com movimento reduzido).
- [x] ~~Jornal da manhã impresso na mesa~~: voltou para o telão, a pedido do dono do projeto (02/12/2026).
- [x] Investimentos numa prancheta, no cavalete ao lado de uma **maquete de Porto Ameno**. As obras escolhidas aparecem na hora (transparentes, com bandeirinha); as compradas ficam nos dias seguintes (com cone laranja enquanto estão em obras). Árvores, bebedouros, abrigo, drenagem, antena, bombeiros, cisternas, barreira e reforços de veículos.
- [x] Final da semana na mesma prancheta, com a maquete da sua cidade ao lado da "que poderia ter sido" (as obras da estratégia oposta, da simulação do final).
- [x] Jornal da manhã, relatório do dia, demissão, debriefing e "Sobre" continuam no telão.
- [x] `cena3d/maquete.js` (onde cada obra fica e em que estado), com testes; modelos novos em arquivo: `socorro`, `mesa_socorro`, `maquete`, `mesa_maquete`, `cavalete`.

**Como testar:** jogue a semana com `?vel=10` comprando obras diferentes a cada dia e veja a maquete crescer.

**Pronto quando:** cada tela tem seu lugar na sala e as obras compradas aparecem na maquete.

### Marco V4 · Acabamento visual
- [ ] Contorno de cartum nos objetos e luz de cada dia (manhã clara, fim de tarde alaranjado).
- [ ] Sombras falsas baratas embaixo dos objetos, no lugar de sombras em tempo real.
- [ ] Micro-animações divertidas: a cadeira gira ao começar, o monitor "liga" com efeito de tubo, um papel amassado cai na lixeira a cada despacho errado.
- [ ] Tela de carregamento curta enquanto a sala chega.
- [ ] Revisão de desempenho no PC modesto e no celular; capturas da sala para o vídeo e para o itch.io.

**Como testar:** jogue um dia inteiro no PC modesto e no celular, com e sem `?sem3d`.

**Pronto quando:** a sala está bonita, divertida e leve, e o jogo continua jogável do mesmo jeito sem ela.

### Marco 7 · Modo Hora Extra
- [ ] `modelos_hora_extra.json`: modelos de chamada por evento e bairro, com variações de fala.
- [ ] `gerador_hora_extra.js`: gera cada dia a partir dos modelos, com escalada (+15% chamadas/dia) e teto de 60% para a adaptação.
- [ ] Pontuação = dias sobrevividos. Ranking local no `localStorage` (top 10, com apelido).
- [ ] Tela final do modo: "A central colapsou no dia N", com a pergunta "Por que era impossível vencer?".
- [ ] Teste automático: com estratégia ótima simulada, o colapso acontece em algum dia.

**Como testar:** com `?debug&vel=10`, use o gabarito, acerte tudo e invista só em adaptação. Mesmo assim, a central deve colapsar em algum momento.

**Pronto quando:** o modo roda indefinidamente e sempre termina em colapso, mesmo com estratégia ótima.

### Marco 8 · Acessibilidade
- [ ] Tela de Acessibilidade com as opções salvas no `localStorage`.
- [ ] Texto em três tamanhos (variável `--tamanho-texto`).
- [ ] Modo daltonismo: paleta alternativa, mantendo ícones e formas distintos para urgência, acerto e erro.
- [ ] **Modo sem pressão:** o relógio e os tempos de espera param enquanto a chamada está aberta.
- [ ] Narração das transcrições com a fala do navegador (`speechSynthesis`, voz em português). Se o navegador não tiver voz em português, a opção fica desabilitada com uma explicação.
- [ ] Atalhos: 1 a 4 para os órgãos, T para trote, Q/W/E para perguntas, Tab para navegar e foco sempre visível.
- [ ] Desligar efeitos piscantes, respeitando também o `prefers-reduced-motion` do sistema.
- [ ] Avisos para leitor de tela: nova chamada e feedback anunciados por `aria-live`.

**Como testar:** jogue um dia inteiro **só com o teclado**, com texto grande e sem piscadas. Rode o Lighthouse (F12 → Lighthouse → Acessibilidade) no link publicado e mande o relatório ao Claude.

**Pronto quando:** dá para jogar um dia inteiro só com teclado, e o Lighthouse dá nota de acessibilidade de 90 ou mais.

### Marco 9 · Arte, áudio e acabamento
- [ ] Substituir os placeholders pela arte 2D cartum (referência: ilustrações em `referencias/`), salva em `public/assets/img/` em WebP: mapa ilustrado e retratos dos personagens. O escritório fica com a sala 3D da série V. Para enviar imagens novas, suba-as pelo próprio GitHub (*Add file → Upload files*) ou anexe na conversa com o Claude.
- [ ] Murmúrios: 3 ou 4 amostras curtas por emoção (calmo, irritado, nervoso, desesperado), sorteadas, com velocidade (`playbackRate`) diferente por personagem.
- [ ] Trilha em camadas com a Web Audio API (calma → percussão → tensão, ligadas por dia), efeitos (telefone, sirene, chuva, trovão) e o zumbido do ar-condicionado, que some quando ele quebra.
- [ ] O áudio só começa depois do primeiro clique (os navegadores bloqueiam som automático), com controle de volume e botão de mudo.
- [ ] Animações leves em CSS: cartões entrando na fila, veículo no mapa e carimbo de "DEMITIDO".
- [ ] Revisão de textos (ortografia, tom, humor sem estereótipos).

**Como testar:** jogue com o som ligado e depois no mudo, no PC e no celular. Confira se o jogo carrega rápido numa conexão lenta (F12 → *Network* → *Slow 4G*) e continua funcionando caso um arquivo falte.

**Pronto quando:** o jogo transmite a escalada só pelo visual e pelo som, mesmo sem ler as manchetes.

### Marco 10 · Versão final e testes com usuários
- [ ] Testar o link no Chrome, Firefox e Edge, num computador modesto (como o do laboratório da escola) e em celulares Android e iPhone.
- [ ] (Opcional) Publicar também no **itch.io**: baixar o pacote do site na aba *Actions* (ou pedir ao Claude um .zip de `dist/`) e enviar como projeto HTML.
- [ ] (Opcional) Domínio próprio: em *Settings → Pages → Custom domain*, com o DNS configurado no registrador.
- [ ] Rodada 1 com colegas (usabilidade): questionário **SUS**, tempo para concluir o tutorial e erros observados.
- [ ] Rodada 2 com 5 a 8 estudantes do ensino médio: **pré-teste**, partida jogada em voz alta, **pós-teste**, entrevista e análise dos CSVs da telemetria.
- [ ] Ajustar `balanco.js` com base nos dados (por exemplo, se ninguém investe em adaptação até o dia 3, deixar a previsão mais visível).

**Pronto quando:** o link abre e roda numa máquina da escola e num celular, e há dados dos testes para analisar.

---

## Apêndice A · Conteúdo do Dia 1 (`src/dados/chamadas/dia_1.json`)

O dia 1 não tem eventos climáticos e serve de tutorial. A única pista climática fica no jornal da manhã ("calor acima da média").

```json
[
  {
    "id": "d1_arlindo_gato", "hora": "08:20", "personagem": "seu_arlindo", "bairro": "centro",
    "titulo_fila": "Gato na árvore", "icone": "gato", "emocao": "calmo",
    "climatica": false, "evento": null, "trote": false, "orgao_correto": "193", "gravidade": 1, "tempo_limite": 90,
    "fala_inicial": "Bom dia, minha filha... o Bolinha subiu na mangueira e não desce de jeito nenhum.",
    "perguntas": [
      { "id": "onde", "texto": "Onde é?", "resposta": "Rua das Acácias, 40, no Centro." },
      { "id": "risco", "texto": "Alguém tentou subir?", "resposta": "Eu ia pegar a escada, mas a minha filha não deixou." }
    ],
    "feedback_acerto": "Gato resgatado! Seu Arlindo agradece com um bolo de fubá.",
    "feedback_erro": "Resgate de animal em altura é com os Bombeiros (193).",
    "mitigada_por": null
  },
  {
    "id": "d1_juninho_jacare", "hora": "08:45", "personagem": "juninho", "bairro": "centro",
    "titulo_fila": "Animal em casa", "icone": "telefone", "emocao": "risonho",
    "climatica": false, "evento": null, "trote": true, "orgao_correto": null, "gravidade": 1, "tempo_limite": 60,
    "fala_inicial": "Socorro! Tem um JACARÉ no meu banheiro! (risadas ao fundo)",
    "perguntas": [
      { "id": "onde", "texto": "Onde é?", "resposta": "Na minha casa, ué! (mais risadas)" },
      { "id": "adulto", "texto": "Tem um adulto aí?", "resposta": "...tchau!" }
    ],
    "feedback_acerto": "Trote identificado. A linha ficou livre para quem precisa.",
    "feedback_erro": "Risadas, endereço vago e criança fugindo da pergunta: sinais de trote.",
    "mitigada_por": null
  },
  {
    "id": "d1_ze_vaca", "hora": "09:30", "personagem": "seu_ze", "bairro": "serra_seca",
    "titulo_fila": "Animal na pista", "icone": "vaca", "emocao": "calmo",
    "climatica": false, "evento": null, "trote": false, "orgao_correto": "190", "gravidade": 1, "tempo_limite": 90,
    "fala_inicial": "A Mimosa fugiu da cerca e tá parada no meio da estrada da Serra. Já quase bateram nela.",
    "perguntas": [
      { "id": "onde", "texto": "Onde é?", "resposta": "No quilômetro 8 da estrada da Serra Seca." },
      { "id": "acidente", "texto": "Houve acidente?", "resposta": "Ainda não, graças a Deus." }
    ],
    "feedback_acerto": "A Polícia sinalizou a pista e Seu Zé levou a Mimosa de volta.",
    "feedback_erro": "Animal na pista é risco de trânsito: Polícia (190).",
    "mitigada_por": null
  },
  {
    "id": "d1_morro_som", "hora": "10:15", "personagem": "vizinha_morro", "bairro": "morro",
    "titulo_fila": "Som alto", "icone": "som", "emocao": "irritada",
    "climatica": false, "evento": null, "trote": false, "orgao_correto": "190", "gravidade": 1, "tempo_limite": 120,
    "fala_inicial": "O vizinho tá com o som no último desde as seis da manhã. Já pedi, ele me xingou.",
    "perguntas": [
      { "id": "onde", "texto": "Onde é?", "resposta": "Beco 3 do Morro da Vista, casa azul." },
      { "id": "violencia", "texto": "Houve agressão?", "resposta": "Só xingamento, mas o clima tá feio." }
    ],
    "feedback_acerto": "A Polícia conversou com o vizinho. O som baixou.",
    "feedback_erro": "Perturbação e ameaça entre vizinhos é com a Polícia (190).",
    "mitigada_por": null
  },
  {
    "id": "d1_kelly_furto", "hora": "11:40", "personagem": "kelly", "bairro": "orla",
    "titulo_fila": "Furto no quiosque", "icone": "bolsa", "emocao": "irritada",
    "climatica": false, "evento": null, "trote": false, "orgao_correto": "190", "gravidade": 1, "tempo_limite": 90,
    "fala_inicial": "Levaram a caixinha do troco do meu quiosque! O cara correu pela areia.",
    "perguntas": [
      { "id": "onde", "texto": "Onde é?", "resposta": "Quiosque 12, Praia do Sossego." },
      { "id": "feridos", "texto": "Alguém se machucou?", "resposta": "Não, só o meu prejuízo." }
    ],
    "feedback_acerto": "A Polícia registrou a ocorrência e fez uma ronda na orla.",
    "feedback_erro": "Furto é com a Polícia (190).",
    "mitigada_por": null
  },
  {
    "id": "d1_parque_trilheiro", "hora": "13:10", "personagem": "turista", "bairro": "parque",
    "titulo_fila": "Pessoa perdida", "icone": "mapa", "emocao": "nervoso",
    "climatica": false, "evento": null, "trote": false, "orgao_correto": "193", "gravidade": 2, "tempo_limite": 75,
    "fala_inicial": "Me perdi na trilha do Parque Estadual e a bateria do celular tá acabando.",
    "perguntas": [
      { "id": "onde", "texto": "O que você vê ao redor?", "resposta": "Uma cachoeira pequena e uma placa quebrada." },
      { "id": "feridos", "texto": "Está ferido?", "resposta": "Torci o pé, mas consigo andar devagar." }
    ],
    "feedback_acerto": "Os Bombeiros encontraram o trilheiro perto da cachoeira.",
    "feedback_erro": "Busca e resgate em mata é com os Bombeiros (193).",
    "mitigada_por": null
  },
  {
    "id": "d1_centro_queda", "hora": "15:00", "personagem": "transeunte", "bairro": "centro",
    "titulo_fila": "Pessoa caída", "icone": "saude", "emocao": "nervoso",
    "climatica": false, "evento": null, "trote": false, "orgao_correto": "192", "gravidade": 2, "tempo_limite": 60,
    "fala_inicial": "Um senhor escorregou na calçada e bateu a cabeça. Tá consciente, mas sangrando.",
    "perguntas": [
      { "id": "onde", "texto": "Onde é?", "resposta": "Em frente à farmácia da Praça Central." },
      { "id": "consciente", "texto": "Ele está consciente?", "resposta": "Tá, mas meio confuso." }
    ],
    "feedback_acerto": "O SAMU atendeu o senhor na praça e o levou para avaliação.",
    "feedback_erro": "Pessoa ferida precisa de atendimento médico: SAMU (192).",
    "mitigada_por": null
  },
  {
    "id": "d1_juninho_disco", "hora": "16:30", "personagem": "juninho", "bairro": "centro",
    "titulo_fila": "Objeto no céu", "icone": "telefone", "emocao": "risonho",
    "climatica": false, "evento": null, "trote": true, "orgao_correto": null, "gravidade": 1, "tempo_limite": 60,
    "fala_inicial": "Moço, tem um disco voador pousando na escola! Manda o exército! (risada abafada)",
    "perguntas": [
      { "id": "onde", "texto": "Qual escola?", "resposta": "A... a escola do... ah, esquece." }
    ],
    "feedback_acerto": "Trote identificado de novo. A Dona Socorro anota o número do Juninho.",
    "feedback_erro": "Mesmo número, mesma risada: é o Juninho de novo.",
    "mitigada_por": null
  }
]
```

---

## Apêndice B · Referências de tela

Os wireframes ficam em `referencias/`. Vale citá-los ao pedir cada tela ao Claude.

| Módulo | Wireframe | Elementos obrigatórios |
|---|---|---|
| `telas/menu.js` | `tela1_menu_inicial.png` | Logo, Começar Expediente, Continuar, Hora Extra (bloqueado), Acessibilidade, Sobre o jogo, "?", aviso de fotossensibilidade |
| `telas/jogo.js` | `tela2_jogo_hud.png` | Barra superior (relógio, dia, colapso, frota), fila, chamada ativa com perguntas, despacho, trote, ficha, mapa, balão da Dona Socorro |
| `telas/relatorio.js` | `tela3_fim_do_dia.png` | 4 indicadores com comparação, gráfico de evolução, jornal da noite, comentário da Dona Socorro, botão para investimentos |
| `telas/investimentos.js` | `tela4_investimentos.png` | Colunas Responder × Adaptar, custos, bloqueios, previsão para amanhã, efeito esperado, saldo |

---

## Apêndice C · Checklist antes de apresentar

- [ ] Os 4 objetivos de aprendizagem têm uma mecânica que os exercita (identificar, relacionar, comparar, aplicar).
- [x] Os 4 indicadores de avaliação aparecem no relatório do dia.
- [ ] A telemetria registra cada chamada, cada investimento e o resumo de cada dia, e o CSV abre numa planilha.
- [ ] O Modo Hora Extra sempre termina em colapso.
- [ ] O arco do Juninho e as ligações recorrentes (Arlindo, Kelly, Seu Zé) existem do dia 1 ao 5.
- [ ] Nenhuma informação depende só de cor, e há modo sem pressão.
- [ ] O debriefing final traz as 4 perguntas, incluindo a do risco no bairro.
- [ ] O link abre e roda num computador da escola e num celular, sem instalar nada.
