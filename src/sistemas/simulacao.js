// @ts-check
// "A Porto Ameno que poderia ter sido": joga a semana de novo, rapidamente e sem tela,
// com a mesma semente, no ritmo e com o acerto do jogador, trocando só a estratégia
// de investimento. Usado pelo jornal especial do final.

import { criarExpediente, avancar, atender, perguntar, respondendo, despachar, porEmEspera, livres, resumoDoDia } from './expediente.js';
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
 * `atraso` segundos e erra o órgão na proporção do acerto do jogador. Sem veículo livre,
 * põe a chamada em espera e volta a ela quando o veículo daquele órgão estiver livre.
 * @param {any[]} chamadas
 * @param {any[]} orgaos
 * @param {Record<string, number>} frota
 * @param {PerfilDia} perfil
 * @param {number} semente
 */
export function jogarDiaSimulado(chamadas, orgaos, frota, perfil, semente) {
  let exp = criarExpediente({ chamadas, orgaos, semente, adaptativo: true, frotaExtra: frota });
  const taxaErro = Math.max(0, Math.min(1, 1 - perfil.acertoPct / 100));
  /** @type {Map<string, string>} */
  const escolhas = new Map();
  let decidirEm = null;
  let n = 0;
  const limite = exp.duracao / PASSO + 10;
  for (let i = 0; i < limite && !exp.fim; i++) {
    ({ exp } = avancar(exp, PASSO));
    if (exp.fim) break;
    if (exp.ativa) {
      const ativa = exp.ativa;
      const c = ativa.chamada;
      if (!escolhas.has(c.id)) {
        // Erra de forma espalhada: na n-ésima chamada, se o total de erros "devido" aumentou.
        const erra = Math.floor((n + 1) * taxaErro) > Math.floor(n * taxaErro);
        n++;
        let escolha = c.trote ? 'trote' : c.orgao_correto;
        if (erra) escolha = c.trote ? '190' : ERRADO[c.orgao_correto] ?? 'trote';
        escolhas.set(c.id, escolha);
      }
      // Retomada de uma espera: decide logo (as perguntas já foram feitas).
      if (decidirEm === null) decidirEm = exp.tempo + (ativa.perguntas.length ? 2 : perfil.atraso);
      const faltam = ['onde', ...(c.endereco_vago ? ['confirmar'] : []), ...(c.essenciais ?? [])].filter((id) => !ativa.perguntas.includes(id));
      if (faltam.length) {
        const r = perguntar(exp, faltam[0]);
        if (!r.erro) exp = r.exp;
        continue;
      }
      if (exp.tempo < decidirEm || respondendo(exp)) continue;
      const r = despachar(exp, /** @type {string} */ (escolhas.get(c.id)));
      decidirEm = null;
      if (r.erro === 'sem_veiculo') {
        ({ exp } = porEmEspera(r.exp));
        continue;
      }
      exp = r.exp;
    } else if (exp.fila.length) {
      // Primeiro, uma chamada em espera cujo veículo já voltou; senão, a mais antiga que não espera veículo.
      const pronta = exp.fila.find((it) => it.emEspera && it.orgaoDesejado && livres(exp, it.orgaoDesejado) > 0);
      const nova = exp.fila.find((it) => !it.orgaoDesejado);
      const item = pronta ?? nova;
      if (item) {
        ({ exp } = atender(exp, item.chamada.id));
        decidirEm = null;
      }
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
