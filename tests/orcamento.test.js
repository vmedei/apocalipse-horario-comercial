import { describe, expect, it } from 'vitest';
import {
  opcoesDoDia,
  saldo,
  alternar,
  registrarCompras,
  adaptacoesAtivas,
  frotaExtra,
  ocorrenciasPrevistas
} from '../src/sistemas/orcamento.js';
import { montarDia } from '../src/sistemas/dia.js';
import { novaPartida, registrarDia, condicoesDaNoite } from '../src/sistemas/partida.js';
import { criarExpediente } from '../src/sistemas/expediente.js';
import { BALANCO } from '../src/config/balanco.js';
import { DIAS } from '../src/dados/chamadas.js';
import investimentos from '../src/dados/investimentos.json';
import orgaos from '../src/dados/orgaos.json';

const inv = (id) => investimentos.find((i) => i.id === id);
const comprar = (partida, dia, ids) => registrarCompras(partida, investimentos, dia, ids);

describe('orçamento', () => {
  it('o saldo começa no orçamento do dia e não aceita estourar', () => {
    const p = novaPartida(1);
    expect(saldo(investimentos, [])).toBe(BALANCO.orcamentoPorDia);
    let escolhidos = [];
    for (const id of ['viatura_190', 'ambulancia_192', 'caminhao_193', 'equipe_199']) {
      ({ escolhidos } = alternar(investimentos, p, 2, escolhidos, id));
    }
    expect(saldo(investimentos, escolhidos)).toBeGreaterThanOrEqual(0);
    const r = alternar(investimentos, p, 2, escolhidos, 'abrigos_climatizados');
    expect(r.erro).toBe('sem_saldo');
    expect(r.escolhidos).toBe(escolhidos);
    // desmarcar devolve o dinheiro
    expect(alternar(investimentos, p, 2, escolhidos, 'viatura_190').escolhidos).not.toContain('viatura_190');
  });

  it('obras liberam por dia, e uma adaptação comprada não aparece de novo', () => {
    const p = novaPartida(1);
    const estado = (partida, dia, id) => opcoesDoDia(investimentos, partida, dia).find((o) => o.inv.id === id).estado;
    expect(estado(p, 2, 'drenagem_beira_rio')).toBe('bloqueado');
    expect(estado(p, 3, 'drenagem_beira_rio')).toBe('disponivel');
    expect(alternar(investimentos, p, 2, [], 'drenagem_beira_rio').erro).toBe('indisponivel');
    const depois = comprar(p, 3, ['drenagem_beira_rio']);
    // Comprada para o dia 3 com 1 dia de obra: não vale no dia 3, vale a partir do dia 4.
    expect(adaptacoesAtivas(depois, investimentos, 3).map((i) => i.id)).not.toContain('drenagem_beira_rio');
    expect(adaptacoesAtivas(depois, investimentos, 4).map((i) => i.id)).toContain('drenagem_beira_rio');
    expect(estado(depois, 4, 'drenagem_beira_rio')).toBe('em_vigor');
    expect(alternar(investimentos, depois, 4, [], 'drenagem_beira_rio').erro).toBe('indisponivel');
  });

  it('obra que só ficaria pronta depois do último dia não pode ser comprada', () => {
    const p = novaPartida(1);
    const op = opcoesDoDia(investimentos, p, 5, 5).find((o) => o.inv.id === 'drenagem_beira_rio');
    expect(op.estado).toBe('tarde');
    expect(alternar(investimentos, p, 5, [], 'drenagem_beira_rio', 5).erro).toBe('indisponivel');
    expect(opcoesDoDia(investimentos, p, 5, 5).find((o) => o.inv.id === 'barreira_orla').estado).toBe('disponivel');
  });

  it('adaptação vale a partir do dia planejado + atraso; reforço vale só no dia comprado', () => {
    let p = comprar(novaPartida(1), 2, ['arborizacao_centro', 'pontos_hidratacao_orla', 'viatura_190']);
    const ativas = (dia) => adaptacoesAtivas(p, investimentos, dia).map((i) => i.id).sort();
    expect(ativas(2)).toEqual(['pontos_hidratacao_orla']);
    expect(ativas(3)).toEqual(['arborizacao_centro', 'pontos_hidratacao_orla']);
    expect(frotaExtra(p, investimentos, 2)).toEqual({ 190: 1 });
    expect(frotaExtra(p, investimentos, 3)).toEqual({});
    p = comprar(p, 3, ['viatura_190', 'caminhao_193']);
    expect(frotaExtra(p, investimentos, 3)).toEqual({ 190: 1, 193: 1 });
  });

  it('guarda a % do orçamento que foi para adaptação', () => {
    const p = comprar(novaPartida(1), 2, ['abrigos_climatizados', 'viatura_190']);
    expect(p.adaptacaoPct[2]).toBe(Math.round((inv('abrigos_climatizados').custo / BALANCO.orcamentoPorDia) * 100));
    expect(comprar(p, 3, ['viatura_190']).adaptacaoPct[3]).toBe(0);
  });

  it('reforço aumenta a frota do expediente', () => {
    const exp = criarExpediente({ chamadas: [], orgaos, frotaExtra: { 192: 1 } });
    expect(exp.frotaTotal['192']).toBe(orgaos.find((o) => o.id === '192').frota_inicial + 1);
  });
});

describe('adaptação nas chamadas do dia', () => {
  const tudo = investimentos.filter((i) => i.tipo === 'adaptar');

  it('sem adaptação, o dia fica igual', () => {
    const r = montarDia(DIAS[4], [], 1);
    expect(r.chamadas).toEqual(DIAS[4]);
    expect(r.evitadas).toEqual([]);
  });

  it('com adaptação, ocorrências mitigáveis somem e nunca a ligação do Juninho', () => {
    let evitadasTotal = 0;
    for (let semente = 1; semente <= 30; semente++) {
      const r = montarDia(DIAS[4], tudo, semente);
      expect(r.chamadas.length + r.evitadas.length).toBe(DIAS[4].length);
      expect(r.chamadas.some((c) => c.arco === 'juninho_real')).toBe(true);
      for (const c of r.evitadas) expect(c.mitigada_por).toBeTruthy();
      evitadasTotal += r.evitadas.length;
    }
    // Na média, perto do esperado (redução × chamadas mitigáveis).
    const esperado = DIAS[4].length - ocorrenciasPrevistas(DIAS[4], tudo);
    expect(evitadasTotal / 30).toBeGreaterThan(esperado * 0.6);
    expect(evitadasTotal / 30).toBeLessThan(esperado * 1.4);
  });

  it('a mesma semente gera o mesmo dia', () => {
    expect(montarDia(DIAS[3], tudo, 42)).toEqual(montarDia(DIAS[3], tudo, 42));
  });

  it('o alerta por SMS ameniza a gravidade de quem fica', () => {
    const sms = [inv('alerta_sms_morro')];
    const r = montarDia(DIAS[2], sms, 3);
    for (const c of r.amenizadas) {
      const original = DIAS[2].find((x) => x.id === c.id);
      expect(c.gravidade).toBe(Math.max(1, original.gravidade - 1));
    }
  });

  it('ocorrências previstas caem com as adaptações', () => {
    expect(ocorrenciasPrevistas(DIAS[3], [])).toBe(DIAS[3].length);
    expect(ocorrenciasPrevistas(DIAS[3], tudo)).toBeLessThan(DIAS[3].length - 4);
  });

  it('o dia registra as ocorrências evitadas e o jornal comenta', () => {
    const exp = { ...criarExpediente({ chamadas: [], orgaos }), fim: 'expediente' };
    let p = comprar(novaPartida(1), 2, ['viatura_190']);
    p = registrarDia(p, 3, exp, { evitadas: [{ id: 'a' }, { id: 'b' }] });
    expect(p.dias[3].evitadas).toBe(2);
    expect(condicoesDaNoite(p, 3)).toContain('investiu_adaptacao');
    expect(condicoesDaNoite(p, 3)).toContain('nao_investiu');
    p = comprar(p, 3, ['alerta_sms_morro']);
    expect(condicoesDaNoite(p, 3)).not.toContain('nao_investiu');
  });
});
