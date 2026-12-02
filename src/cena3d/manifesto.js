// @ts-check
// Lista de modelos 3D em arquivo (public/modelos/modelos.json). Funções puras, testadas no Vitest.
//
// Cada objeto da sala tem um nome (o mesmo do arquivo .glb). Se o manifesto apontar um arquivo
// para o nome, o modelo do arquivo substitui a forma feita em código (modelos.js). Os "extras"
// são objetos novos, que não existem no código: arquivo + posição na sala.

/**
 * Objetos da sala que podem vir de arquivo, com uma descrição para quem for editar.
 * O nome é também o nome do arquivo: `nome.glb`.
 */
export const OBJETOS_DA_SALA = Object.freeze({
  estrutura: 'chão, paredes e rodapés',
  tapete: 'tapete redondo embaixo da mesa do operador',
  janela_1: 'janela do fundo, na parede da direita',
  janela_2: 'janela da frente, na parede da direita',
  telao: 'moldura e tela do telão do Jornal Ameno',
  ar_condicionado: 'ar-condicionado (a luz, o visor, o vento e a placa QUEBRADO são do jogo)',
  goteira: 'balde da goteira (só aparece no dia 5)',
  cartaz: 'cartaz "Dias sem colapso: 0"',
  relogio: 'caixa do relógio digital (o visor com hora e dia é do jogo)',
  quadro_cortica: 'quadro de cortiça com o mapa',
  bebedouro: 'bebedouro',
  colega_em_pe: 'colega em pé, de caneca na mão',
  colega_1: 'mesa da colega de coque, com monitor, cadeira e ela',
  colega_2: 'mesa do colega de camisa laranja, com monitor, cadeira e ele',
  planta_1: 'planta perto das janelas',
  planta_2: 'planta no canto de trás',
  mesa_operador: 'mesa do operador',
  monitor_fila: 'monitor da esquerda (fila), com o pé',
  monitor_chamada: 'monitor do meio (chamada), com o pé',
  monitor_mapa: 'monitor da direita (mapa), com o pé',
  teclado: 'teclado',
  mouse: 'mouse',
  telefone: 'telefone vermelho',
  caneca: 'caneca',
  headset: 'headset em cima da mesa',
  plaquinha: 'plaquinha "OPERADOR 04"',
  luminaria: 'luminária de mesa',
  ventilador: 'ventilador em cima dos livros (a hélice se chama "helice")',
  papeis: 'pilha de papéis',
  cadeira_operador: 'cadeira do operador (o lugar do jogador)',
  lixeira: 'lixeira',
  mesa_socorro: 'mesa da Dona Socorro, com monitor, plaquinha e cadeira',
  socorro: 'Dona Socorro (também aparece nos balões de fala)',
  mesa_maquete: 'mesa comprida da maquete, perto da parede da esquerda',
  maquete: 'maquete de Porto Ameno (as obras compradas são do jogo e vão por cima)',
  cavalete: 'cavalete da prancheta dos investimentos e do final'
});

/**
 * @typedef {{ nome: string, arquivo: string }} ModeloDeObjeto
 * @typedef {{ arquivo: string, posicao: [number, number, number], rotacaoY: number, escala: number }} Extra
 * @typedef {{ objetos: ModeloDeObjeto[], extras: Extra[], avisos: string[] }} Manifesto
 */

/** Só um nome de arquivo .glb, sem pastas (nada de "../"). */
export function arquivoValido(arquivo) {
  return typeof arquivo === 'string' && /^[a-z0-9_-]+\.glb$/i.test(arquivo);
}

const numero = (v, padrao) => (typeof v === 'number' && Number.isFinite(v) ? v : padrao);

/**
 * Lê o manifesto, ignorando (com aviso) o que estiver errado, para um erro de digitação não
 * derrubar a sala.
 * @param {any} bruto
 * @returns {Manifesto}
 */
export function lerManifesto(bruto) {
  /** @type {Manifesto} */
  const m = { objetos: [], extras: [], avisos: [] };
  if (!bruto || typeof bruto !== 'object') {
    m.avisos.push('manifesto vazio ou inválido');
    return m;
  }
  for (const [nome, arquivo] of Object.entries(bruto.objetos ?? {})) {
    if (!(nome in OBJETOS_DA_SALA)) m.avisos.push(`objeto desconhecido: ${nome}`);
    else if (!arquivoValido(arquivo)) m.avisos.push(`arquivo inválido para ${nome}: ${arquivo}`);
    else m.objetos.push({ nome, arquivo });
  }
  for (const extra of Array.isArray(bruto.extras) ? bruto.extras : []) {
    if (!arquivoValido(extra?.arquivo)) {
      m.avisos.push(`extra com arquivo inválido: ${extra?.arquivo}`);
      continue;
    }
    const p = Array.isArray(extra.posicao) ? extra.posicao : [];
    m.extras.push({
      arquivo: extra.arquivo,
      posicao: [numero(p[0], 0), numero(p[1], 0), numero(p[2], 0)],
      rotacaoY: (numero(extra.rotacaoGraus, 0) * Math.PI) / 180,
      escala: Math.max(0.01, numero(extra.escala, 1))
    });
  }
  return m;
}
