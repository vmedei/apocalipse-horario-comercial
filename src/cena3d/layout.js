// @ts-check
// O que aparece em cada monitor da sala 3D, em cada tela do jogo. Funções puras, testadas no Vitest.
// As telas HTML continuam sendo montadas por src/telas/; a sala só leva os blocos marcados com
// data-bloco para dentro dos monitores, ou a tela inteira para o telão, o jornal ou a prancheta.

/**
 * @typedef {'sala' | 'mesa' | 'telao' | 'jornal' | 'maquete' | 'fora'} Enquadramento
 *   sala    = vista geral (menu por cima);
 *   mesa    = câmera na cadeira, jogo dentro dos três monitores;
 *   telao   = câmera de frente para o telão da parede do fundo, com a tela inteira nele;
 *   jornal  = o jornal da manhã impresso, apoiado no teclado da mesa do operador;
 *   maquete = a prancheta (investimentos, final) ao lado da maquete de Porto Ameno;
 *   fora    = tela estreita: interface em 2D, sem a sala.
 * @typedef {'telao' | 'jornal' | 'prancheta'} AreaDeTela  onde uma tela inteira pode ir
 * @typedef {'colapso' | 'fila' | 'chamada' | 'mapa' | 'frota'} Bloco
 * @typedef {'fila' | 'chamada' | 'mapa'} Monitor
 * @typedef {{ largura: number, altura: number }} Tamanho
 */

/** Metros por pixel de CSS nos monitores da mesa (1 px = 1 mm). */
export const ESCALA_MONITOR = 0.001;

/**
 * Tamanho em pixels de CSS de cada monitor: esquerda = fila, meio = chamada, direita = mapa.
 * @type {Readonly<Record<Monitor, Tamanho>>}
 */
export const MONITORES = Object.freeze({
  fila: { largura: 400, altura: 600 },
  chamada: { largura: 560, altura: 640 },
  mapa: { largura: 440, altura: 600 }
});

/** Telão da parede do fundo: pixels de CSS e metros por pixel. */
export const TELAO = Object.freeze({ largura: 1000, altura: 590, escala: 0.0022 });

/** Jornal impresso na mesa e prancheta ao lado da maquete (1 px = 1 mm). */
export const JORNAL = Object.freeze({ largura: 560, altura: 500, escala: 0.001 });
export const PRANCHETA = Object.freeze({ largura: 600, altura: 680, escala: 0.001 });

/** Telas que vão inteiras para um lugar próprio da sala (as outras vão para o telão). */
const TELAS_COM_LUGAR = /** @type {Record<string, { enquadramento: Enquadramento, area: AreaDeTela }>} */ ({
  jornal: { enquadramento: 'jornal', area: 'jornal' },
  investimentos: { enquadramento: 'maquete', area: 'prancheta' },
  final: { enquadramento: 'maquete', area: 'prancheta' }
});

/** Abaixo disto (largura em px ou proporção da janela), a interface fica em 2D. */
export const LARGURA_MINIMA = 900;
export const ASPECTO_MINIMO = 1.05;

/**
 * Telas que acontecem na mesa: o que vai em cada monitor, de cima para baixo.
 * Relógio, dia e estado do escritório não vão para monitor nenhum: ficam nos objetos da sala.
 */
const TELAS_NA_MESA = /** @type {Record<string, Record<Monitor, Bloco[]>>} */ ({
  jogo: { fila: ['colapso', 'fila'], chamada: ['chamada'], mapa: ['mapa', 'frota'] }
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
 * @returns {{ enquadramento: Enquadramento, monitores: Partial<Record<Monitor, Bloco[]>>, telaInteira: AreaDeTela | null }}
 */
export function planoDaTela(tela, monitores) {
  if (TELAS_NA_SALA.has(tela)) return { enquadramento: 'sala', monitores: {}, telaInteira: null };
  if (!monitores) return { enquadramento: 'fora', monitores: {}, telaInteira: null };
  const mesa = TELAS_NA_MESA[tela];
  if (mesa) return { enquadramento: 'mesa', monitores: structuredClone(mesa), telaInteira: null };
  const lugar = TELAS_COM_LUGAR[tela];
  if (lugar) return { enquadramento: lugar.enquadramento, monitores: {}, telaInteira: lugar.area };
  return { enquadramento: 'telao', monitores: {}, telaInteira: 'telao' };
}

/**
 * Texto do relógio de parede: hora do expediente e dia.
 * @param {string} hora  "09:17"
 * @param {number} dia
 * @param {number} totalDias
 */
export function textoDoRelogio(hora, dia, totalDias) {
  return { hora: /^\d{1,2}:\d{2}$/.test(hora) ? hora.padStart(5, '0') : '--:--', dia: `DIA ${dia} DE ${totalDias}` };
}
