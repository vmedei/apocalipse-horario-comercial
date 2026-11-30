import { describe, expect, it } from 'vitest';
import { codigoDeSessao, eventoChamada, eventoFimDoDia, eventoInvestimento, eventoSessao, paraCSV, COLUNAS } from '../src/sistemas/telemetria.js';
import { comprasDaEstrategia, simularSemana, perfilDoJogador } from '../src/sistemas/simulacao.js';
import { resultadoDaSemana } from '../src/sistemas/relatorio.js';
import { registrarCompras } from '../src/sistemas/orcamento.js';
import { novaPartida } from '../src/sistemas/partida.js';
import { criarAleatorio } from '../src/sistemas/aleatorio.js';
import { DIAS } from '../src/dados/chamadas.js';
import investimentos from '../src/dados/investimentos.json';
import orgaos from '../src/dados/orgaos.json';

const resumo = (x = {}) => ({ atendidas: 10, acertos: 9, acertoPct: 90, colapsoMax: 20, tempoResposta: 12.34, evitadas: 0, chegaram: 10, emLinhaMedia: 12, ...x });

describe('telemetria', () => {
  it('código curto, sem letras que confundem', () => {
    const s = criarAleatorio(7);
    for (let i = 0; i < 50; i++) expect(codigoDeSessao(s.proximo)).toMatch(/^AEHC-[A-HJ-NP-Z2-9]{4}$/);
  });

  it('cada evento traz os campos da seção 8', () => {
    const r = {
      chamada: { id: 'x', evento: 'enchente', climatica: true, orgao_correto: '193', trote: false },
      escolha: '193', resultado: { acertou: true }, esperou: 3.21, emLinha: 9.87, perguntas: ['onde', 'presos'], triagem: { total: 80 }
    };
    expect(eventoChamada(3, r)).toMatchObject({
      registro: 'chamada_atendida', dia: 3, id: 'x', evento: 'enchente', climatica: true, segundos_na_fila: 3.2, segundos_em_linha: 9.9,
      perguntas_feitas: 'onde presos', orgao_escolhido: '193', orgao_correto: '193', acertou: true, foi_trote: false, marcou_trote: false
    });
    expect(eventoFimDoDia(2, resumo({ evitadas: 3 }), 40)).toMatchObject({ registro: 'fim_do_dia', acerto_pct: 90, tempo_medio: 12.3, evitadas: 3, orcamento_adaptacao_pct: 40 });
    expect(eventoInvestimento(4, { id: 'brigada_incendio', tipo: 'adaptar', custo: 120 })).toEqual({ registro: 'investimento', dia: 4, id: 'brigada_incendio', tipo: 'adaptar', custo: 120 });
    expect(eventoSessao({ modo: 'expediente', duracaoSegundos: 1500.4, estrelas: 2, diasSobrevividos: 5, semente: 9 })).toMatchObject({ duracao_total: 1500 });
  });

  it('CSV com ponto e vírgula, vírgula decimal e aspas quando preciso', () => {
    const csv = paraCSV([{ codigo: 'AEHC-AAAA', registro: 'fim_do_dia', tempo_medio: 12.5, acertou: true, perguntas_feitas: 'a;b' }]);
    const [cab, linha] = csv.trim().split('\r\n');
    expect(cab.split(';')).toEqual([...COLUNAS]);
    const celulas = linha.split(';');
    expect(celulas[0]).toBe('AEHC-AAAA');
    expect(linha).toContain('12,5');
    expect(linha).toContain('sim');
    expect(linha).toContain('"a;b"');
  });
});

describe('resultado da semana', () => {
  const dias = (x) => Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, resumo(x)]));

  it('três estrelas pedem acerto e adaptação; Funcionário do Mês', () => {
    const p = { ...novaPartida(1), dias: dias({ acertos: 9 }), adaptacaoPct: { 2: 50, 3: 40, 4: 30, 5: 20 } };
    expect(resultadoDaSemana(p)).toMatchObject({ estrelas: 3, funcionarioDoMes: true, acertoMedio: 90, adaptacaoPct: 35 });
    expect(resultadoDaSemana({ ...p, adaptacaoPct: {} }).estrelas).toBe(2);
    expect(resultadoDaSemana({ ...p, dias: dias({ acertos: 6 }) }).estrelas).toBe(1);
  });

  it('semana incompleta não tem estrelas', () => {
    const p = { ...novaPartida(1), dias: { 1: resumo(), 2: resumo() } };
    expect(resultadoDaSemana(p)).toMatchObject({ estrelas: 0, completou: false, diasSobrevividos: 2 });
  });
});

describe('a Porto Ameno que poderia ter sido', () => {
  it('a estratégia de veículos só compra veículos; a de adaptação começa pelas obras', () => {
    const p = novaPartida(1);
    const v = comprasDaEstrategia('responder', investimentos, p, 2, DIAS);
    expect(v.every((id) => investimentos.find((i) => i.id === id).tipo === 'responder')).toBe(true);
    const a = comprasDaEstrategia('adaptar', investimentos, p, 2, DIAS);
    expect(investimentos.find((i) => i.id === a[0]).tipo).toBe('adaptar');
  });

  it('o perfil usa o ritmo e o acerto de cada dia, com média nos que faltam', () => {
    const perfil = perfilDoJogador({ 1: resumo({ emLinhaMedia: 10, acertoPct: 100 }), 2: resumo({ emLinhaMedia: 20, acertoPct: 60 }) });
    expect(perfil(2)).toEqual({ atraso: 20, acertoPct: 60 });
    expect(perfil(5)).toEqual({ atraso: 15, acertoPct: 80 });
  });

  it('com a mesma semente e o mesmo ritmo, adaptar evita ocorrências e alivia os dias 4 e 5', () => {
    const base = { perfil: () => ({ atraso: 20, acertoPct: 100 }), semente: 3, dias: DIAS, investimentos, orgaos };
    const veiculos = simularSemana({ ...base, compras: (p, d) => comprasDaEstrategia('responder', investimentos, p, d, DIAS) });
    const obras = simularSemana({ ...base, compras: (p, d) => comprasDaEstrategia('adaptar', investimentos, p, d, DIAS) });
    const evitadas = (s) => s.dias.reduce((t, d) => t + d.evitadas, 0);
    expect(evitadas(veiculos)).toBe(0);
    expect(evitadas(obras)).toBeGreaterThan(8);
    expect(obras.demitidoNoDia).toBeNull();
    expect(veiculos.demitidoNoDia).toBe(5);
    // compras fixas reproduzem a escolha de alguém
    const fixas = simularSemana({ ...base, compras: (p, d) => obras.compras[d] ?? [] });
    expect(fixas.dias.map((d) => d.chamadas)).toEqual(obras.dias.map((d) => d.chamadas));
  }, 30000);

  it('registrarCompras guarda o que a estratégia escolheu', () => {
    const p = registrarCompras(novaPartida(1), investimentos, 2, comprasDaEstrategia('adaptar', investimentos, novaPartida(1), 2, DIAS));
    expect(p.adaptacaoPct[2]).toBeGreaterThan(0);
  });
});
