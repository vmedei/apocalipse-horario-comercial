import { describe, expect, it } from 'vitest';
import { obrasDaMaquete, OBRAS_NA_MAQUETE } from '../src/cena3d/maquete.js';
import investimentos from '../src/dados/investimentos.json';

const lista = Array.isArray(investimentos) ? investimentos : investimentos.investimentos;
const estadoDe = (obras, id) => obras.find((o) => o.id === id)?.estado;

describe('maquete de Porto Ameno', () => {
  it('todo investimento tem lugar na maquete, dentro do mapa', () => {
    for (const inv of lista) {
      const lugar = OBRAS_NA_MAQUETE[inv.id];
      expect(lugar, inv.id).toBeTruthy();
      for (const [x, y] of lugar.pontos) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(400);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(470);
      }
    }
  });

  it('sem compras, a maquete fica vazia', () => {
    expect(obrasDaMaquete({ compras: undefined, investimentos: lista, diaReferencia: 3 })).toEqual([]);
  });

  it('obra pronta a partir do dia em que vale; antes disso, em obras', () => {
    const comAtraso = lista.find((i) => i.tipo === 'adaptar' && (i.efeito.atraso_dias ?? 0) > 0);
    const semAtraso = lista.find((i) => i.tipo === 'adaptar' && !(i.efeito.atraso_dias ?? 0));
    const compras = { 2: [comAtraso.id, semAtraso.id] };
    const noDia2 = obrasDaMaquete({ compras, investimentos: lista, diaReferencia: 2 });
    expect(estadoDe(noDia2, semAtraso.id)).toBe('pronta');
    expect(estadoDe(noDia2, comAtraso.id)).toBe('em_obras');
    const depois = obrasDaMaquete({ compras, investimentos: lista, diaReferencia: 2 + comAtraso.efeito.atraso_dias });
    expect(estadoDe(depois, comAtraso.id)).toBe('pronta');
  });

  it('o que está sendo escolhido aparece planejado; reforço de veículo só aparece aí', () => {
    const obra = lista.find((i) => i.tipo === 'adaptar');
    const veiculo = lista.find((i) => i.tipo === 'responder');
    const obras = obrasDaMaquete({ compras: { 2: [veiculo.id] }, investimentos: lista, diaReferencia: 3, escolhidos: [obra.id] });
    expect(estadoDe(obras, obra.id)).toBe('planejada');
    expect(estadoDe(obras, veiculo.id)).toBeUndefined();
    const escolhendo = obrasDaMaquete({ compras: {}, investimentos: lista, diaReferencia: 3, escolhidos: [veiculo.id] });
    expect(escolhendo[0]).toMatchObject({ id: veiculo.id, forma: 'veiculo', estado: 'planejada' });
  });

  it('uma obra já feita não volta a ficar "planejada"', () => {
    const obra = lista.find((i) => i.tipo === 'adaptar' && !(i.efeito.atraso_dias ?? 0));
    const obras = obrasDaMaquete({ compras: { 2: [obra.id] }, investimentos: lista, diaReferencia: 4, escolhidos: [obra.id] });
    expect(estadoDe(obras, obra.id)).toBe('pronta');
  });
});
