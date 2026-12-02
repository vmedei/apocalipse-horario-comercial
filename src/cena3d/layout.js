// @ts-check
// O que aparece em cada monitor da sala 3D, em cada tela do jogo. Funções puras, testadas no Vitest.
// As telas HTML continuam sendo montadas por src/telas/; a sala só leva os blocos marcados com
// data-bloco para dentro dos monitores (ou a tela inteira para o telão).

/**
 * @typedef {'sala' | 'mesa' | 'telao' | 'fora'} Enquadramento
 *   sala  = vista geral (menu por cima);
 *   mesa  = câmera na cadeira, jogo dentro dos três monitores e do painel;
 *   telao = câmera de frente para o telão da parede do fundo, com a tela inteira nele;
 *   fora  = tela estreita: interface em 2D, sem a sala.
 * @typedef {'placar' | 'fila' | 'chamada' | 'mapa'} Bloco
 * @typedef {{ largura: number, altura: number }} Tamanho
 */

/** Metros por pixel de CSS nos monitores da mesa (1 px = 1 mm). */
export const ESCALA_MONITOR = 0.001;

/**
 * Tamanho em pixels de CSS de cada área da mesa. Esquerda = fila, meio = chamada, direita = mapa;
 * o placar (relógio, dia, Colapso e frota) fica num painel acima dos três.
 * @type {Readonly<Record<Bloco, Tamanho>>}
 */
export const AREAS_DA_MESA = Object.freeze({
  placar: { largura: 1360, altura: 96 },
  fila: { largura: 400, altura: 560 },
  chamada: { largura: 560, altura: 600 },
  mapa: { largura: 440, altura: 560 }
});

/** Telão da parede do fundo: pixels de CSS e metros por pixel. */
export const TELAO = Object.freeze({ largura: 1280, altura: 760, escala: 0.0022 });

/** Abaixo disto (largura em px ou proporção da janela), a interface fica em 2D. */
export const LARGURA_MINIMA = 900;
export const ASPECTO_MINIMO = 1.05;

/** Telas que acontecem na mesa, com os blocos que vão para os monitores. */
const TELAS_NA_MESA = /** @type {Record<string, Bloco[]>} */ ({
  jogo: ['placar', 'fila', 'chamada', 'mapa']
});

/** Telas que ficam por cima da vista geral da sala. */
const TELAS_NA_SALA = new Set(['menu']);

/** A janela comporta a interface dentro dos monitores? */
export function cabemMonitores(largura, altura) {
  return largura >= LARGURA_MINIMA && largura / Math.max(1, altura) >= ASPECTO_MINIMO;
}

/**
 * Plano de uma tela: para onde a câmera olha e o que sai do HTML para dentro da sala.
 * @param {string} tela
 * @param {boolean} monitores  resultado de cabemMonitores()
 * @returns {{ enquadramento: Enquadramento, blocos: Bloco[], telaInteira: boolean }}
 */
export function planoDaTela(tela, monitores) {
  if (TELAS_NA_SALA.has(tela)) return { enquadramento: 'sala', blocos: [], telaInteira: false };
  if (!monitores) return { enquadramento: 'fora', blocos: [], telaInteira: false };
  const blocos = TELAS_NA_MESA[tela];
  if (blocos) return { enquadramento: 'mesa', blocos: [...blocos], telaInteira: false };
  return { enquadramento: 'telao', blocos: [], telaInteira: true };
}
