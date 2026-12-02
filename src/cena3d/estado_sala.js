// @ts-check
// Como a sala está agora: transforma o dia, o expediente e a partida no que os objetos mostram.
// Função pura (sem Three.js nem DOM), testada no Vitest. cena.js só aplica o resultado.

import { progressoTrajeto } from '../sistemas/frota.js';

/**
 * @typedef {'limpo' | 'sol_forte' | 'chuva' | 'fumaca' | 'tempestade'} Ceu
 * @typedef {'ligado' | 'maximo' | 'quebrado'} EstadoAr
 * @typedef {{ orgao: string, bairro: string, progresso: number, voltando: boolean }} VeiculoNaRua
 * @typedef {{ tempo: number, fila: number, colapso: number, frota?: Record<string, number>,
 *   missoes: { orgao: string, bairro: string, inicio: number, fim: number }[] }} QuadroDoJogo
 *   o que a tela de jogo manda a cada quadro (null fora do expediente)
 * @typedef {{
 *   ceu: Ceu, ar: EstadoAr, ventilador: boolean, goteira: boolean,
 *   postits: number, pilhasDePapel: number, alerta: boolean, agitacao: number,
 *   veiculos: VeiculoNaRua[], parados: Record<string, number>, diasSemColapso: number
 * }} EstadoSala
 */

const CEUS = new Set(['limpo', 'sol_forte', 'chuva', 'fumaca', 'tempestade']);
const ARES = new Set(['ligado', 'maximo', 'quebrado']);

/**
 * Dias seguidos, contando para trás a partir de ontem, em que o Medidor de Colapso não passou
 * do limite. Um dia sem registro (por exemplo, o primeiro) para a contagem.
 * @param {{ dias?: Record<string, { colapsoMax?: number }> } | null | undefined} partida
 * @param {number} dia  o dia de hoje
 * @param {number} limite
 */
export function diasSemColapso(partida, dia, limite) {
  let n = 0;
  for (let d = dia - 1; d >= 1; d--) {
    const registro = partida?.dias?.[d];
    if (!registro || (registro.colapsoMax ?? 0) >= limite) break;
    n++;
  }
  return n;
}

/**
 * @param {{
 *   dia: number,
 *   escritorio: { ceu?: string, ar_condicionado?: string, goteira?: boolean } | undefined,
 *   jogo: QuadroDoJogo | null,
 *   partida: any,
 *   frotaBase: Record<string, number>,  veículos de cada órgão fora do expediente
 *   regras: { postitsMaximo: number, colapsoPorPilhaDePapel: number, pilhasDePapelMaximo: number,
 *     colapsoAlerta: number, diasSemColapsoLimite: number }
 * }} p
 * @returns {EstadoSala}
 */
export function estadoDaSala({ dia, escritorio, jogo, partida, frotaBase, regras }) {
  const ceu = /** @type {Ceu} */ (CEUS.has(escritorio?.ceu ?? '') ? escritorio?.ceu : 'limpo');
  const ar = /** @type {EstadoAr} */ (ARES.has(escritorio?.ar_condicionado ?? '') ? escritorio?.ar_condicionado : 'ligado');
  const colapso = Math.max(0, Math.min(100, jogo?.colapso ?? 0));
  const fila = Math.max(0, jogo?.fila ?? 0);
  const veiculos = (jogo?.missoes ?? [])
    .filter((m) => m.fim > jogo.tempo)
    .map((m) => {
      const meio = (m.inicio + m.fim) / 2;
      return { orgao: m.orgao, bairro: m.bairro, progresso: progressoTrajeto(/** @type {any} */ (m), jogo.tempo), voltando: jogo.tempo > meio };
    });
  /** @type {Record<string, number>} */
  const parados = {};
  for (const [orgao, total] of Object.entries(jogo?.frota ?? frotaBase)) {
    parados[orgao] = Math.max(0, total - veiculos.filter((v) => v.orgao === orgao).length);
  }
  return {
    ceu,
    ar,
    ventilador: ar === 'quebrado',
    goteira: Boolean(escritorio?.goteira),
    postits: Math.min(regras.postitsMaximo, fila),
    pilhasDePapel: Math.min(regras.pilhasDePapelMaximo, Math.floor(colapso / regras.colapsoPorPilhaDePapel)),
    alerta: colapso >= regras.colapsoAlerta,
    // 0 = calma; 1 = central em apuros (Colapso pesa mais que a fila)
    agitacao: Math.min(1, colapso / 100 + fila / (regras.postitsMaximo * 4)),
    veiculos,
    parados,
    diasSemColapso: diasSemColapso(partida, dia, regras.diasSemColapsoLimite)
  };
}
