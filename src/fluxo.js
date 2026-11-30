// @ts-check
// A sequência da semana: jornal da manhã → expediente → relatório do dia
// (com o jornal da noite) → investimentos → próximo dia. Depois do dia 5: final e debriefing.

import { atualizarEstado, estado } from './estado.js';
import { irPara } from './roteador.js';
import { novaPartida } from './sistemas/partida.js';
import { codigoDeSessao } from './sistemas/telemetria.js';
import { salvarPonto, restaurarPonto } from './salvamento.js';

/** Começa uma semana nova a partir de um dia (normalmente o 1), com um código de sessão novo. */
export function novaSemana(diaInicial = 1) {
  atualizarEstado({ partida: novaPartida(diaInicial, { codigo: codigoDeSessao(Math.random), inicio: Date.now() }) });
  iniciarDia(diaInicial);
}

/** Abre o jornal da manhã de um dia (e salva o ponto para "Continuar"). */
export function iniciarDia(dia) {
  if (!estado.partida) atualizarEstado({ partida: novaPartida(dia, { codigo: codigoDeSessao(Math.random), inicio: Date.now() }) });
  atualizarEstado({ dia });
  salvarPonto('manha');
  irPara('jornal', { dia, turno: 'manha' });
}

/** Volta para o último ponto salvo. Devolve false se não houver. */
export function continuarSalvo() {
  const ponto = restaurarPonto();
  if (!ponto) return false;
  if (ponto.etapa === 'final') irPara('final');
  else if (ponto.etapa === 'relatorio') irPara('relatorio', { dia: ponto.dia });
  else irPara('jornal', { dia: ponto.dia, turno: 'manha' });
  return true;
}
