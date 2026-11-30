// @ts-check
// Salvamento automático da semana: um "ponto" no começo de cada dia, ao fim do expediente
// e no fim da semana. "Continuar" volta para o último ponto (um dia interrompido recomeça
// do jornal da manhã). Sem localStorage, nada é salvo e o jogo segue normal.

import { atualizarEstado, estado, lerSalvo, salvar } from './estado.js';

const CHAVE = 'partida_salva';
const VERSAO = 1;

/**
 * @typedef {'manha' | 'relatorio' | 'final'} Etapa
 * @typedef {{ versao: number, etapa: Etapa, dia: number, semente: number, partida: any, salvoEm: string }} Ponto
 */

/** @param {Etapa} etapa */
export function salvarPonto(etapa) {
  if (!estado.partida) return false;
  /** @type {Ponto} */
  const ponto = { versao: VERSAO, etapa, dia: estado.dia, semente: estado.semente, partida: estado.partida, salvoEm: new Date().toISOString() };
  return salvar(CHAVE, ponto);
}

/** @returns {Ponto | null} */
export function lerPonto() {
  const p = lerSalvo(CHAVE, null);
  if (!p || p.versao !== VERSAO || !p.partida || typeof p.dia !== 'number') return null;
  return p;
}

export function apagarPonto() {
  return salvar(CHAVE, null);
}

/**
 * Restaura o estado do ponto salvo e devolve para onde ir.
 * @returns {Ponto | null}
 */
export function restaurarPonto() {
  const p = lerPonto();
  if (!p) return null;
  atualizarEstado({ partida: p.partida, semente: p.semente, dia: p.dia });
  return p;
}

/** Texto curto para o botão "Continuar". */
export function descricaoPonto(p) {
  if (p.etapa === 'final') return 'fim da semana';
  if (p.etapa === 'relatorio') return `fim do dia ${p.dia}`;
  return `início do dia ${p.dia}`;
}
