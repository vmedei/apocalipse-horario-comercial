import { describe, expect, it } from 'vitest';
import {
  FOV,
  enquadramentoDaTela,
  duracaoTransicao,
  suavizar,
  interpolarPose,
  distanciaParaCobrir,
  poseDoMonitor,
  poseDaSala
} from '../src/cena3d/camera.js';
import { deveUsar3D } from '../src/cena3d/suporte.js';

describe('câmera da sala 3D', () => {
  it('o menu mostra a sala; as outras telas ficam dentro do monitor', () => {
    expect(enquadramentoDaTela('menu')).toBe('sala');
    for (const t of ['jogo', 'jornal', 'relatorio', 'investimentos', 'final', 'debriefing', 'sobre', 'demitido']) {
      expect(enquadramentoDaTela(t), t).toBe('monitor');
    }
  });

  it('com movimento reduzido, a câmera corta', () => {
    expect(duracaoTransicao(true)).toBe(0);
    expect(duracaoTransicao(false)).toBeGreaterThan(0.5);
  });

  it('a suavização começa e termina parada, e passa pelo meio', () => {
    expect(suavizar(0)).toBe(0);
    expect(suavizar(1)).toBe(1);
    expect(suavizar(0.5)).toBeCloseTo(0.5);
    expect(suavizar(-1)).toBe(0);
    expect(suavizar(2)).toBe(1);
    expect(suavizar(0.1)).toBeLessThan(0.1);
  });

  it('interpola posição e alvo entre duas poses', () => {
    const a = { posicao: [0, 0, 0], alvo: [0, 0, -1] };
    const b = { posicao: [2, 4, 6], alvo: [1, 1, 1] };
    expect(interpolarPose(a, b, 0)).toEqual(a);
    expect(interpolarPose(a, b, 1)).toEqual(b);
    expect(interpolarPose(a, b, 0.5).posicao).toEqual([1, 2, 3]);
  });

  it('a tela do monitor cobre a janela em qualquer formato', () => {
    const tela = { centro: [0, 1, 0], largura: 0.54, altura: 0.405 };
    for (const aspecto of [0.46, 1, 1.33, 16 / 9, 2.4]) {
      const pose = poseDoMonitor(tela, aspecto);
      const d = pose.posicao[2] - tela.centro[2];
      const meiaAltura = Math.tan((FOV * Math.PI) / 360) * d;
      // O que a câmera vê cabe dentro da tela (a tela transborda um pouco: nenhuma borda aparece).
      expect(meiaAltura * 2, `altura, aspecto ${aspecto}`).toBeLessThanOrEqual(tela.altura + 1e-9);
      expect(meiaAltura * 2 * aspecto, `largura, aspecto ${aspecto}`).toBeLessThanOrEqual(tela.largura + 1e-9);
      expect(pose.alvo).toEqual(tela.centro);
    }
    expect(distanciaParaCobrir({ largura: 1, altura: 1, fovGraus: 90, aspecto: 1, folga: 1 })).toBeCloseTo(0.5);
  });

  it('a vista da sala balança em volta do mesmo alvo e fica fora da sala', () => {
    const a = poseDaSala(16 / 9, -0.1);
    const b = poseDaSala(16 / 9, 0.1);
    expect(a.alvo).toEqual(b.alvo);
    expect(a.posicao).not.toEqual(b.posicao);
    expect(a.posicao[2]).toBeGreaterThan(1); // na frente da mesa
    expect(poseDaSala(0.5).posicao[2]).toBeGreaterThan(poseDaSala(16 / 9).posicao[2] - 1);
  });
});

describe('quando ligar o 3D', () => {
  it('só com WebGL e sem ?sem3d', () => {
    expect(deveUsar3D({ sem3d: false }, true)).toBe(true);
    expect(deveUsar3D({ sem3d: true }, true)).toBe(false);
    expect(deveUsar3D({ sem3d: false }, false)).toBe(false);
  });
});
