# Modelos 3D da central

Cada objeto da sala tem o seu arquivo `.glb` nesta pasta. O jogo lê `modelos.json`, carrega cada
arquivo e põe o modelo no lugar do objeto. Se um arquivo faltar ou estiver com defeito, aquele
objeto volta a ser a forma feita em código (`src/cena3d/modelos.js`), e o resto da sala não muda.

## Como editar um objeto

**No Blender (gratuito, blender.org):**

1. Baixe o arquivo do objeto. No GitHub, abra o arquivo e clique em "Download raw file".
2. No Blender, apague o cubo inicial e importe o arquivo em File › Import › glTF 2.0 (.glb/.gltf).
3. Edite à vontade.
4. Exporte em File › Export › glTF 2.0. Em "Format", escolha **glTF Binary (.glb)**. Deixe "+Y Up"
   marcado (é o padrão) e salve **com o mesmo nome** do arquivo original.

**No navegador, sem instalar nada:**

1. Abra https://threejs.org/editor/ e use File › Import para abrir o `.glb`.
2. Edite e use File › Export › GLB. Renomeie o arquivo baixado para o nome original.

**Para publicar:** no GitHub, entre nesta pasta (`public/modelos`). Clique em Add file › Upload
files, arraste o arquivo com o mesmo nome e clique em Commit changes. Em uns 2 minutos o site é
publicado de novo. Para ver o modelo novo sem esperar o cache, recarregue o jogo com Ctrl+F5.

## Regras para o modelo encaixar

- **1 unidade = 1 metro.** O chão fica em y = 0 e o operador olha para −Z.
- **Não tire o objeto do lugar dentro do arquivo.** A posição na sala vem do jogo. A origem do
  arquivo (0, 0, 0) é o ponto em que o objeto fica preso na sala. Para mudar o objeto de lugar,
  peça a mudança no código. Se o objeto inteiro vier deslocado mais de 1,5 m da origem (por
  exemplo, arrastado sem querer no editor), o jogo o põe de volta na origem.
- **Monitores:** a interface do jogo (fila, chamada, mapa) é desenhada por cima da tela, que tem
  tamanho fixo e fica centrada na origem, virada para +Z. Mude a carcaça e o pé à vontade, mas
  deixe o vão da tela do mesmo tamanho e no mesmo lugar.
- **Partes que o jogo controla não vêm do arquivo:** a luz, o visor, o vento e a placa
  "QUEBRADO" do ar-condicionado, e o visor com hora e dia do relógio. Elas continuam aparecendo
  por cima do modelo novo.
- **Peças que se mexem:** o jogo procura estas peças pelo nome. No Blender, o nome fica no
  painel Outliner; no editor do Three.js, no painel Object.
  - `helice`, dentro do ventilador, gira nos dias de ar quebrado.
  - O telefone inteiro pula quando chega uma ligação.
- **O que o jogo desenha por cima dos modelos:** o céu de cada dia nas janelas (com chuva e
  relâmpago), os post-its da fila na borda do monitor da esquerda, as pilhas de papel do Colapso
  na mesa, a faixa ALERTA e a sirene no telão, o número do cartaz "Dias sem colapso", a luz do
  telefone, o mapa com os veículos em miniatura no quadro de cortiça, as obras na maquete (com cone
  laranja quando estão em obras e bandeirinha amarela quando estão sendo escolhidas) e o jornal
  impresso apoiado no monitor do meio.
- **Maquete:** a base vai de x = −0,3 a 0,3 e de z = −0,35 a 0,35, com o tampo em y ≈ 0,05. As
  obras são postas nessas posições, então mantenha os bairros nos mesmos lugares (Parque e Serra
  Seca no fundo, Orla e mar na frente).
- **Cores:** o jogo deixa tudo com cor chapada e facetada, do jeito low poly da sala. Brilho e
  metal do material são ignorados; cor e textura (imagem) valem.
- **Peso:** tente ficar abaixo de 500 KB por arquivo. O limite é 2 MB.

## O que é cada arquivo

| Arquivo | Objeto |
|---|---|
| `estrutura.glb` | chão, paredes e rodapés |
| `tapete.glb` | tapete redondo embaixo da mesa do operador |
| `janela_1.glb`, `janela_2.glb` | janelas da parede da direita, com o pôr do sol |
| `telao.glb` | moldura e tela do telão do Jornal Ameno |
| `ar_condicionado.glb` | ar-condicionado (só a caixa) |
| `goteira.glb` | balde da goteira (aparece no dia 5) |
| `cartaz.glb` | cartaz "Dias sem colapso: 0" |
| `relogio.glb` | caixa do relógio digital |
| `quadro_cortica.glb` | quadro de cortiça na parede da direita (o mapa da frota vai por cima) |
| `bebedouro.glb` | bebedouro |
| `colega_em_pe.glb` | colega em pé, de caneca na mão |
| `colega_1.glb`, `colega_2.glb` | colegas nas mesas, com monitor e cadeira |
| `planta_1.glb`, `planta_2.glb` | plantas |
| `mesa_operador.glb` | mesa do operador |
| `monitor_fila.glb`, `monitor_chamada.glb`, `monitor_mapa.glb` | os três monitores, com o pé |
| `teclado.glb`, `mouse.glb`, `telefone.glb`, `caneca.glb`, `headset.glb` | coisas da mesa |
| `plaquinha.glb` | plaquinha "OPERADOR 04" |
| `luminaria.glb` | luminária de mesa |
| `ventilador.glb` | ventilador em cima dos livros |
| `papeis.glb` | pilha de papéis |
| `cadeira_operador.glb` | cadeira do operador |
| `lixeira.glb` | lixeira |
| `mesa_socorro.glb` | mesa da Dona Socorro, com monitor, plaquinha "SUPERVISORA" e cadeira |
| `socorro.glb` | Dona Socorro (o mesmo modelo aparece nos balões de fala, saindo do retrato) |
| `mesa_maquete.glb` | mesa comprida da maquete |
| `maquete.glb` | maquete de Porto Ameno; as obras compradas aparecem por cima, desenhadas pelo jogo |
| `cavalete.glb` | cavalete com a prancheta dos investimentos e do final (a página vai por cima) |

## `modelos.json`

```json
{
  "objetos": { "caneca": "caneca.glb" },
  "extras": [
    { "arquivo": "sofa.glb", "posicao": [2.8, 0, 1.5], "rotacaoGraus": -90, "escala": 1 }
  ]
}
```

- **`objetos`:** qual arquivo usar para cada objeto. Para voltar à forma feita em código, apague
  a linha do objeto.
- **`extras`:** objetos novos, que não existem no código. Informe o arquivo, a posição em metros
  (x, y, z), o giro em graus e a escala. Na sala, x vai de −3,6 a 3,6 e z vai de −4,2 (parede do
  fundo, a do telão) a 2,6 (parede atrás do operador).

## Modelos prontos e gratuitos

Há modelos low poly com licença livre (CC0) em kenney.nl, quaternius.com e poly.pizza. Confira a
licença de cada modelo antes de usar.
