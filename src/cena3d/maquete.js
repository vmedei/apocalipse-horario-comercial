// @ts-check
// Maquete de Porto Ameno: onde cada investimento aparece e em que estado (pronto, em obras ou
// só planejado). Funções puras, testadas no Vitest; modelos.js desenha e cena.js aplica.

import { diaDeEfeito } from '../sistemas/orcamento.js';

/**
 * @typedef {'arvores' | 'bebedouros' | 'abrigo' | 'drenagem' | 'antena' | 'bombeiros' | 'cisternas' | 'barreira' | 'veiculo'} Forma
 * @typedef {'pronta' | 'em_obras' | 'planejada'} EstadoObra
 * @typedef {{ id: string, forma: Forma, pontos: [number, number][], orgao?: string, estado: EstadoObra }} ObraNaMaquete
 */

/**
 * Onde cada investimento fica, em coordenadas do mapa do jogo (400 × 470, como em ui/mapa.js).
 * @type {Readonly<Record<string, { forma: Forma, pontos: [number, number][], orgao?: string }>>}
 */
export const OBRAS_NA_MAQUETE = Object.freeze({
  pontos_hidratacao_orla: { forma: 'bebedouros', pontos: [[80, 400], [200, 404], [320, 400]] },
  abrigos_climatizados: { forma: 'abrigo', pontos: [[340, 190]] },
  arborizacao_centro: { forma: 'arvores', pontos: [[200, 185], [250, 180], [300, 190], [205, 335], [290, 340], [345, 260]] },
  drenagem_beira_rio: { forma: 'drenagem', pontos: [[226, 160], [232, 230], [240, 290], [222, 340], [210, 370]] },
  alerta_sms_morro: { forma: 'antena', pontos: [[92, 225]] },
  brigada_incendio: { forma: 'bombeiros', pontos: [[150, 105]] },
  cisternas_serra: { forma: 'cisternas', pontos: [[245, 105], [290, 112], [335, 100]] },
  barreira_orla: { forma: 'barreira', pontos: [[30, 432], [370, 432]] },
  viatura_190: { forma: 'veiculo', orgao: '190', pontos: [[300, 345]] },
  ambulancia_192: { forma: 'veiculo', orgao: '192', pontos: [[320, 348]] },
  caminhao_193: { forma: 'veiculo', orgao: '193', pontos: [[340, 345]] },
  equipe_199: { forma: 'veiculo', orgao: '199', pontos: [[360, 348]] }
});

const PRIORIDADE = { pronta: 3, em_obras: 2, planejada: 1 };

/**
 * O que a maquete mostra.
 * - Obras compradas: prontas a partir do dia em que valem; antes disso, em obras.
 * - Reforços de veículos são só para um dia: aparecem apenas enquanto estão sendo escolhidos.
 * - Escolhidos (a tela de investimentos ainda aberta): planejados.
 * @param {{
 *   compras: Record<string | number, string[]> | undefined,
 *   investimentos: import('../sistemas/orcamento.js').Investimento[],
 *   diaReferencia: number,
 *   escolhidos?: string[]
 * }} p
 * @returns {ObraNaMaquete[]}
 */
export function obrasDaMaquete({ compras, investimentos, diaReferencia, escolhidos = [] }) {
  /** @type {Map<string, EstadoObra>} */
  const estados = new Map();
  const marcar = (id, estado) => {
    const atual = estados.get(id);
    if (!atual || PRIORIDADE[estado] > PRIORIDADE[atual]) estados.set(id, estado);
  };
  for (const [dia, ids] of Object.entries(compras ?? {})) {
    for (const id of ids) {
      const inv = investimentos.find((i) => i.id === id);
      if (inv?.tipo !== 'adaptar') continue;
      marcar(id, diaDeEfeito(inv, Number(dia)) <= diaReferencia ? 'pronta' : 'em_obras');
    }
  }
  for (const id of escolhidos) if (investimentos.some((i) => i.id === id)) marcar(id, 'planejada');
  return [...estados]
    .filter(([id]) => id in OBRAS_NA_MAQUETE)
    .map(([id, estado]) => ({ id, ...OBRAS_NA_MAQUETE[id], estado }));
}
