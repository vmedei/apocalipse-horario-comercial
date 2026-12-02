import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { lerManifesto, arquivoValido, OBJETOS_DA_SALA } from '../src/cena3d/manifesto.js';

const PASTA = path.resolve(__dirname, '..', 'public', 'modelos');

describe('manifesto dos modelos 3D', () => {
  it('aceita só nomes de arquivo .glb, sem pastas', () => {
    expect(arquivoValido('cadeira_operador.glb')).toBe(true);
    expect(arquivoValido('Planta-Nova.GLB')).toBe(true);
    expect(arquivoValido('../segredo.glb')).toBe(false);
    expect(arquivoValido('pasta/cadeira.glb')).toBe(false);
    expect(arquivoValido('cadeira.gltf')).toBe(false);
    expect(arquivoValido(42)).toBe(false);
  });

  it('ignora com aviso o que estiver errado, sem derrubar o resto', () => {
    const m = lerManifesto({
      objetos: { caneca: 'caneca.glb', sofa: 'sofa.glb', telefone: '../x.glb' },
      extras: [{ arquivo: 'vaso.glb', posicao: [1, 0, 'x'], rotacaoGraus: 90, escala: 2 }, { arquivo: 'http://x/y.glb' }]
    });
    expect(m.objetos).toEqual([{ nome: 'caneca', arquivo: 'caneca.glb' }]);
    expect(m.extras).toHaveLength(1);
    expect(m.extras[0].posicao).toEqual([1, 0, 0]);
    expect(m.extras[0].rotacaoY).toBeCloseTo(Math.PI / 2);
    expect(m.extras[0].escala).toBe(2);
    expect(m.avisos).toHaveLength(3);
    expect(lerManifesto(null).avisos).toHaveLength(1);
  });

  it('o manifesto publicado aponta para arquivos que existem, um por objeto da sala', () => {
    const bruto = JSON.parse(fs.readFileSync(path.join(PASTA, 'modelos.json'), 'utf8'));
    const m = lerManifesto(bruto);
    expect(m.avisos).toEqual([]);
    expect(m.objetos.map((o) => o.nome).sort()).toEqual(Object.keys(OBJETOS_DA_SALA).sort());
    for (const { arquivo } of [...m.objetos, ...m.extras]) {
      expect(fs.existsSync(path.join(PASTA, arquivo)), arquivo).toBe(true);
    }
  });

  it('cada arquivo é um .glb de verdade e não pesa demais', () => {
    for (const arquivo of fs.readdirSync(PASTA).filter((a) => a.endsWith('.glb'))) {
      const dados = fs.readFileSync(path.join(PASTA, arquivo));
      expect(dados.subarray(0, 4).toString('latin1'), arquivo).toBe('glTF');
      expect(dados.length, arquivo).toBeLessThan(2 * 1024 * 1024);
    }
  });
});
