// @ts-check
// "A Porto Ameno que poderia ter sido": joga a semana de novo, rapidamente e sem tela,
// com a mesma semente, no ritmo e com o acerto do jogador, trocando só a estratégia
// de investimento. Usado pelo jornal especial do final.

import { criarExpediente, avancar, atender, perguntar, respondendo, despachar, resumoDoDia } from './expediente.js';
import { opcoesDoDia, alternar, registrarCompras, adaptacoesAtivas, frotaExtra } from './orcamento.js';
import { montarDia } from './dia.js';
import { horaDoJogo } from './relogio.js';
import { novaPartida, registrarDia } from './partida.js';

const PASSO = 0.25;
const ERRADO = { 190: '192', 192: '190', 193: '190', 199: '193' };

/**
 * @typedef {{ atraso: number, acertoPct: number }} PerfilDia  ritmo (segundos em linha) e acerto do jogador
 * @typedef {'responder' | 'adaptar'} Estrategia
 * @typedef {{ dia: number, chamadas: number, evitadas: number, colapsoMax: number, demitidoAs: string | null }} DiaSimulado
 */

/**
 * Compras de uma estratégia "pura" para o planejamento de um dia.
 * - responder: todos os reforços de veículo que couberem;
 * - adaptar: as obras com mais ocorrências evitáveis por real gasto, depois veículos com o que sobrar.
 * @param {Estrategia} estrategia
 * @param {import('./orcamento.js').Investimento[]} investimentos
 * @param {any} partida
 * @param {number} dia
 * @param {{ mitigada_por?: string | null }[][]} dias  chamadas de todos os dias
 */
export function comprasDaEstrategia(estrategia, investimentos, partida, dia, dias) {
  const ops = opcoesDoDia(investimentos, partida, dia, dias.length).filter((o) => o.estado === 'disponivel');
  const valor = (o) =>
    dias
      .slice(o.valeEm - 1)
      .flat()
      .filter((c) => c.mitigada_por === o.inv.id).length * (o.inv.efeito.reducao ?? 0);
  const veiculos = ops.filter((o) => o.inv.tipo === 'responder');
  const obras = ops
    .filter((o) => o.inv.tipo === 'adaptar' && valor(o) > 0)
    .sort((a, b) => valor(b) / b.inv.custo - valor(a) / a.inv.custo);
  const ordem = estrategia === 'responder' ? veiculos : [...obras, ...veiculos];
  let escolhidos = [];
  for (const o of ordem) ({ escolhidos } = alternar(investimentos, partida, dia, escolhidos, o.inv.id, dias.length));
  return escolhidos;
}

/**
 * Joga um dia com um atendente simulado: pergunta endereço e essenciais, decide depois de
 * `atraso` segundos e erra o órgão na proporção do acerto do jogador.
 * @param {any[]} chamadas
 * @param {any[]} orgaos
 * @param {Record<string, number>} frota
 * @param {PerfilDia} perfil
 * @param {number} semente
 */
export function jogarDiaSimulado(chamadas, orgaos, frota, perfil, semente) {
  let exp = criarExpediente({ chamadas, orgaos, semente, adaptativo: true, frotaExtra: frota });
  const taxaErro = Math.max(0, Math.min(1, 1 - perfil.acertoPct / 100));
  let decidirEm = null;
  /** @type {string[]} */
  let aPerguntar = [];
  let n = 0;
  const limite = exp.duracao / PASSO + 10;
  for (let i = 0; i < limite && !exp.fim; i++) {
    ({ exp } = avancar(exp, PASSO));
    if (exp.fim) break;
    if (exp.ativa) {
      const c = exp.ativa.chamada;
      if (decidirEm === null) {
        decidirEm = exp.tempo + perfil.atraso;
        aPerguntar = ['onde', ...(c.endereco_vago ? ['confirmar'] : []), ...(c.essenciais ?? [])];
      }
      if (aPerguntar.length) {
        const r = perguntar(exp, aPerguntar[0]);
        if (!r.erro) {
          exp = r.exp;
          aPerguntar.shift();
        }
        continue;
      }
      if (exp.tempo < decidirEm || respondendo(exp)) continue;
      // Erra de forma espalhada: na n-ésima chamada, se o total de erros "devido" aumentou.
      const erra = Math.floor((n + 1) * taxaErro) > Math.floor(n * taxaErro);
      let escolha = c.trote ? 'trote' : c.orgao_correto;
      if (erra) escolha = c.trote ? '190' : ERRADO[c.orgao_correto] ?? 'trote';
      const r = despachar(exp, escolha);
      if (r.erro) continue; // sem veículo: espera e tenta de novo
      exp = r.exp;
      decidirEm = null;
      n++;
    } else if (exp.fila.length) {
      ({ exp } = atender(exp, exp.fila[0].chamada.id));
    }
  }
  return exp;
}

/**
 * Simula a semana inteira.
 * @param {{
 *   compras: (partida: any, dia: number) => string[],
 *   perfil: (dia: number) => PerfilDia,
 *   semente: number,
 *   dias: any[][],
 *   investimentos: import('./orcamento.js').Investimento[],
 *   orgaos: any[],
 *   diaInicial?: number
 * }} p
 * @returns {{ dias: DiaSimulado[], demitidoNoDia: number | null, compras: Record<number, string[]> }}
 */
export function simularSemana(p) {
  let partida = { compras: {}, adaptacaoPct: {} };
  /** @type {DiaSimulado[]} */
  const resultado = [];
  let demitidoNoDia = null;
  for (let dia = p.diaInicial ?? 1; dia <= p.dias.length; dia++) {
    if (dia > (p.diaInicial ?? 1)) partida = registrarCompras(partida, p.investimentos, dia, p.compras(partida, dia));
    // Mesmas sementes do jogo (telas/jogo.js): o mesmo dia sai igual.
    const montado = montarDia(p.dias[dia - 1], adaptacoesAtivas(partida, p.investimentos, dia), p.semente * 31 + dia);
    const exp = jogarDiaSimulado(montado.chamadas, p.orgaos, frotaExtra(partida, p.investimentos, dia), p.perfil(dia), p.semente + dia);
    const r = resumoDoDia(exp);
    resultado.push({
      dia,
      chamadas: montado.chamadas.length,
      evitadas: montado.evitadas.length,
      colapsoMax: Math.round(r.colapsoMax),
      demitidoAs: exp.fim === 'colapso' ? horaDoJogo(exp.tempo) : null
    });
    if (exp.fim === 'colapso') {
      demitidoNoDia = dia;
      break;
    }
  }
  return { dias: resultado, demitidoNoDia, compras: partida.compras };
}

/**
 * O perfil do jogador em cada dia, a partir dos resumos da partida (com um padrão para dias sem dado).
 * @param {Record<number, any>} resumos
 */
export function perfilDoJogador(resumos) {
  const jogados = Object.values(resumos);
  const media = (f, padrao) => (jogados.length ? jogados.reduce((s, r) => s + f(r), 0) / jogados.length : padrao);
  const atrasoMedio = media((r) => r.emLinhaMedia ?? 15, 15);
  const acertoMedio = media((r) => r.acertoPct, 85);
  /** @param {number} dia */
  return (dia) => {
    const r = resumos[dia];
    return {
      atraso: Math.max(4, r?.emLinhaMedia ?? atrasoMedio),
      acertoPct: r?.atendidas ? r.acertoPct : acertoMedio
    };
  };
}

/**
 * Uma partida inteira jogada pelo atendente simulado, no mesmo formato da partida real
 * (para o painel de depuração chegar ao final sem jogar a semana).
 * @param {{ estrategia: Estrategia, perfil: PerfilDia, semente: number, dias: any[][],
 *   investimentos: import('./orcamento.js').Investimento[], orgaos: any[], extra?: object }} p
 */
export function partidaSimulada(p) {
  let partida = novaPartida(1, p.extra ?? {});
  for (let dia = 1; dia <= p.dias.length; dia++) {
    if (dia > 1) partida = registrarCompras(partida, p.investimentos, dia, comprasDaEstrategia(p.estrategia, p.investimentos, partida, dia, p.dias));
    const montado = montarDia(p.dias[dia - 1], adaptacoesAtivas(partida, p.investimentos, dia), p.semente * 31 + dia);
    const exp = jogarDiaSimulado(montado.chamadas, p.orgaos, frotaExtra(partida, p.investimentos, dia), p.perfil, p.semente + dia);
    partida = registrarDia(partida, dia, exp, montado);
    if (exp.fim === 'colapso') break;
  }
  return partida;
}
