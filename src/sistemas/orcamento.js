// @ts-check
// Orçamento e investimentos: o que pode ser comprado antes de cada dia, o saldo,
// a frota extra do dia (Responder) e as adaptações em vigor (Adaptar).
//
// Regras:
// - O orçamento é de BALANCO.orcamentoPorDia por dia e não acumula.
// - Responder: reforço de um veículo só para o dia seguinte (precisa ser recomprado).
// - Adaptar: obra permanente; vale a partir do dia planejado + `atraso_dias` e não pode ser comprada de novo.

import { BALANCO } from '../config/balanco.js';

/**
 * @typedef {Object} Investimento
 * @property {string} id
 * @property {'responder' | 'adaptar'} tipo
 * @property {string} nome
 * @property {string} icone
 * @property {number} custo
 * @property {number} libera_dia  primeiro dia que pode ser planejado com ele
 * @property {string} descricao
 * @property {{ frota?: Record<string, number>, reducao?: number, reducao_gravidade?: number, atraso_dias?: number }} efeito
 *
 * @typedef {{ compras?: Record<number, string[]>, adaptacaoPct?: Record<number, number> }} PartidaComCompras
 * @typedef {'disponivel' | 'bloqueado' | 'em_vigor' | 'em_obras' | 'tarde'} EstadoOpcao
 */

/** Dia em que uma adaptação comprada para `diaPlanejado` passa a valer. */
export function diaDeEfeito(inv, diaPlanejado) {
  return diaPlanejado + (inv.efeito.atraso_dias ?? 0);
}

/**
 * Adaptações compradas antes de `diaPlanejado` (ainda que não estejam valendo), com o dia de efeito.
 * @param {PartidaComCompras} partida
 * @param {Investimento[]} investimentos
 * @param {number} diaPlanejado
 * @returns {{ inv: Investimento, valeEm: number }[]}
 */
export function adaptacoesCompradas(partida, investimentos, diaPlanejado) {
  const lista = [];
  for (const [d, ids] of Object.entries(partida.compras ?? {})) {
    if (Number(d) >= diaPlanejado) continue;
    for (const id of ids) {
      const inv = investimentos.find((i) => i.id === id);
      if (inv?.tipo === 'adaptar') lista.push({ inv, valeEm: diaDeEfeito(inv, Number(d)) });
    }
  }
  return lista;
}

/**
 * Adaptações valendo em um dia (inclusive as compradas para ele, se não têm atraso).
 * @param {PartidaComCompras} partida
 * @param {Investimento[]} investimentos
 * @param {number} dia
 */
export function adaptacoesAtivas(partida, investimentos, dia) {
  return adaptacoesCompradas(partida, investimentos, dia + 1)
    .filter((a) => a.valeEm <= dia)
    .map((a) => a.inv);
}

/**
 * Veículos extras do dia (reforços comprados para ele).
 * @param {PartidaComCompras} partida
 * @param {Investimento[]} investimentos
 * @param {number} dia
 * @returns {Record<string, number>}
 */
export function frotaExtra(partida, investimentos, dia) {
  /** @type {Record<string, number>} */
  const extra = {};
  for (const id of partida.compras?.[dia] ?? []) {
    const inv = investimentos.find((i) => i.id === id);
    if (inv?.tipo !== 'responder') continue;
    for (const [orgao, n] of Object.entries(inv.efeito.frota ?? {})) extra[orgao] = (extra[orgao] ?? 0) + n;
  }
  return extra;
}

/**
 * Cada investimento como opção na tela de planejamento do dia.
 * @param {Investimento[]} investimentos
 * @param {PartidaComCompras} partida
 * @param {number} diaPlanejado
 * @param {number} [ultimoDia]  último dia da partida: obra que só ficaria pronta depois dele é 'tarde'
 * @returns {{ inv: Investimento, estado: EstadoOpcao, valeEm: number }[]}
 */
export function opcoesDoDia(investimentos, partida, diaPlanejado, ultimoDia = Infinity) {
  const compradas = adaptacoesCompradas(partida, investimentos, diaPlanejado);
  return investimentos.map((inv) => {
    const ja = compradas.find((c) => c.inv.id === inv.id);
    if (ja) return { inv, estado: ja.valeEm <= diaPlanejado ? 'em_vigor' : 'em_obras', valeEm: ja.valeEm };
    if (inv.libera_dia > diaPlanejado) return { inv, estado: 'bloqueado', valeEm: diaDeEfeito(inv, inv.libera_dia) };
    const valeEm = diaDeEfeito(inv, diaPlanejado);
    if (valeEm > ultimoDia) return { inv, estado: 'tarde', valeEm };
    return { inv, estado: 'disponivel', valeEm };
  });
}

/**
 * Quanto sobra do orçamento com estas escolhas.
 * @param {Investimento[]} investimentos
 * @param {string[]} escolhidos
 */
export function saldo(investimentos, escolhidos) {
  const gasto = escolhidos.reduce((s, id) => s + (investimentos.find((i) => i.id === id)?.custo ?? 0), 0);
  return BALANCO.orcamentoPorDia - gasto;
}

/**
 * Marca ou desmarca uma opção, se couber no orçamento e estiver disponível.
 * @param {Investimento[]} investimentos
 * @param {PartidaComCompras} partida
 * @param {number} diaPlanejado
 * @param {string[]} escolhidos
 * @param {string} id
 * @param {number} [ultimoDia]
 * @returns {{ escolhidos: string[], erro?: 'sem_saldo' | 'indisponivel' }}
 */
export function alternar(investimentos, partida, diaPlanejado, escolhidos, id, ultimoDia = Infinity) {
  if (escolhidos.includes(id)) return { escolhidos: escolhidos.filter((x) => x !== id) };
  const opcao = opcoesDoDia(investimentos, partida, diaPlanejado, ultimoDia).find((o) => o.inv.id === id);
  if (!opcao || opcao.estado !== 'disponivel') return { escolhidos, erro: 'indisponivel' };
  if (saldo(investimentos, [...escolhidos, id]) < 0) return { escolhidos, erro: 'sem_saldo' };
  return { escolhidos: [...escolhidos, id] };
}

/**
 * Guarda as compras do planejamento de um dia e a % do orçamento que foi para adaptação.
 * @template {PartidaComCompras} P
 * @param {P} partida
 * @param {Investimento[]} investimentos
 * @param {number} diaPlanejado
 * @param {string[]} escolhidos
 * @returns {P}
 */
export function registrarCompras(partida, investimentos, diaPlanejado, escolhidos) {
  const emAdaptacao = escolhidos
    .map((id) => investimentos.find((i) => i.id === id))
    .filter((i) => i?.tipo === 'adaptar')
    .reduce((s, i) => s + (i?.custo ?? 0), 0);
  return {
    ...partida,
    compras: { ...(partida.compras ?? {}), [diaPlanejado]: [...escolhidos] },
    adaptacaoPct: { ...(partida.adaptacaoPct ?? {}), [diaPlanejado]: Math.round((emAdaptacao / BALANCO.orcamentoPorDia) * 100) }
  };
}

/**
 * Ocorrências esperadas num dia com estas adaptações (média, sem sorteio): cada chamada
 * mitigada conta 1 − redução. Ligações de arco (o Juninho) nunca somem.
 * @param {{ mitigada_por?: string | null, arco?: string }[]} chamadas
 * @param {Investimento[]} ativas
 */
export function ocorrenciasPrevistas(chamadas, ativas) {
  let total = 0;
  for (const c of chamadas) {
    const a = c.arco ? undefined : ativas.find((i) => i.id === c.mitigada_por);
    total += 1 - (a?.efeito.reducao ?? 0);
  }
  return Math.round(total);
}
