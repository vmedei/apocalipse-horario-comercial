import { describe, expect, it } from 'vitest';
import { estadoDaSala, diasSemColapso } from '../src/cena3d/estado_sala.js';
import { BALANCO } from '../src/config/balanco.js';
import escritorio from '../src/dados/escritorio.json';

const regras = BALANCO.sala;
const frotaBase = { 190: 1, 192: 1, 193: 1, 199: 1 };
const base = (extra = {}) => ({ dia: 1, escritorio: escritorio['1'], jogo: null, partida: null, frotaBase, regras, ...extra });
const jogo = (extra = {}) => ({ tempo: 100, fila: 0, colapso: 0, missoes: [], ...extra });

describe('estado da sala', () => {
  it('cada dia tem um céu diferente, e o ar quebra a partir do dia 3', () => {
    const ceus = [1, 2, 3, 4, 5].map((d) => estadoDaSala(base({ dia: d, escritorio: escritorio[String(d)] })).ceu);
    expect(ceus).toEqual(['limpo', 'sol_forte', 'chuva', 'fumaca', 'tempestade']);
    const ares = [1, 2, 3, 4, 5].map((d) => estadoDaSala(base({ dia: d, escritorio: escritorio[String(d)] })).ar);
    expect(ares).toEqual(['ligado', 'maximo', 'quebrado', 'quebrado', 'quebrado']);
    expect(estadoDaSala(base({ escritorio: escritorio['3'] })).ventilador).toBe(true);
    expect(estadoDaSala(base()).ventilador).toBe(false);
    expect(estadoDaSala(base({ escritorio: escritorio['5'] })).goteira).toBe(true);
  });

  it('valores estranhos no escritório viram o padrão', () => {
    const e = estadoDaSala(base({ escritorio: { ceu: 'neve', ar_condicionado: 'turbo' } }));
    expect(e.ceu).toBe('limpo');
    expect(e.ar).toBe('ligado');
    expect(estadoDaSala(base({ escritorio: undefined })).goteira).toBe(false);
  });

  it('fora do expediente a mesa está arrumada e calma', () => {
    const e = estadoDaSala(base());
    expect(e).toMatchObject({ postits: 0, pilhasDePapel: 0, alerta: false, agitacao: 0, veiculos: [] });
    expect(e.parados).toEqual(frotaBase);
  });

  it('um post-it por ligação na fila, até o máximo', () => {
    expect(estadoDaSala(base({ jogo: jogo({ fila: 3 }) })).postits).toBe(3);
    expect(estadoDaSala(base({ jogo: jogo({ fila: 50 }) })).postits).toBe(regras.postitsMaximo);
  });

  it('o Colapso enche a mesa de papel, agita os colegas e acende o alerta', () => {
    const calmo = estadoDaSala(base({ jogo: jogo({ colapso: 5 }) }));
    const aperto = estadoDaSala(base({ jogo: jogo({ colapso: 90, fila: 6 }) }));
    expect(calmo.pilhasDePapel).toBe(0);
    expect(aperto.pilhasDePapel).toBe(Math.min(regras.pilhasDePapelMaximo, Math.floor(90 / regras.colapsoPorPilhaDePapel)));
    expect(calmo.alerta).toBe(false);
    expect(aperto.alerta).toBe(true);
    expect(aperto.agitacao).toBeGreaterThan(calmo.agitacao);
    expect(aperto.agitacao).toBeLessThanOrEqual(1);
    expect(estadoDaSala(base({ jogo: jogo({ colapso: regras.colapsoAlerta }) })).alerta).toBe(true);
  });

  it('veículos na rua vão e voltam; os que já voltaram somem', () => {
    const e = estadoDaSala(
      base({
        jogo: jogo({
          tempo: 100,
          missoes: [
            { orgao: '193', bairro: 'centro', inicio: 95, fim: 130 }, // indo
            { orgao: '192', bairro: 'orla', inicio: 70, fim: 105 }, // voltando
            { orgao: '190', bairro: 'morro', inicio: 50, fim: 90 } // já voltou
          ],
          frota: { 190: 1, 192: 1, 193: 2, 199: 1 }
        })
      })
    );
    expect(e.veiculos.map((v) => v.orgao)).toEqual(['193', '192']);
    expect(e.veiculos[0].bairro).toBe('centro');
    expect(e.parados).toEqual({ 190: 1, 192: 0, 193: 1, 199: 1 });
    expect(e.veiculos[0].voltando).toBe(false);
    expect(e.veiculos[1].voltando).toBe(true);
    for (const v of e.veiculos) {
      expect(v.progresso).toBeGreaterThanOrEqual(0);
      expect(v.progresso).toBeLessThanOrEqual(1);
    }
  });

  it('dias sem colapso contam para trás a partir de ontem', () => {
    const partida = { dias: { 1: { colapsoMax: 20 }, 2: { colapsoMax: 85 }, 3: { colapsoMax: 30 }, 4: { colapsoMax: 10 } } };
    expect(diasSemColapso(partida, 5, 70)).toBe(2);
    expect(diasSemColapso(partida, 3, 70)).toBe(0);
    expect(diasSemColapso(partida, 2, 70)).toBe(1);
    expect(diasSemColapso(null, 4, 70)).toBe(0);
    expect(estadoDaSala(base({ dia: 5, partida })).diasSemColapso).toBe(2);
  });
});
