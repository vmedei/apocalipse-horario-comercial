import { describe, expect, it } from 'vitest';
import { FOV, duracaoTransicao, suavizar, interpolarPose, arcoDoVoo, ajustarAoAspecto, distanciaParaCaber, poseDeFrente, poseDaSala } from '../src/cena3d/camera.js';
import { planoDaTela, cabemMonitores, textoDoRelogio, MONITORES, TELAO } from '../src/cena3d/layout.js';
import { deveUsar3D } from '../src/cena3d/suporte.js';

const TELAS_DE_TELAO = ['relatorio', 'debriefing', 'sobre', 'demitido'];
const OUTRAS_TELAS = ['jornal', 'investimentos', 'final', ...TELAS_DE_TELAO];

describe('o que vai em cada lugar da sala', () => {
  it('o menu fica por cima da vista geral', () => {
    expect(planoDaTela('menu', true)).toEqual({ enquadramento: 'sala', monitores: {}, telaInteira: null });
    expect(planoDaTela('menu', false).enquadramento).toBe('sala');
  });

  it('o jogo vai para os monitores: Colapso e fila à esquerda, chamada no meio, mapa e frota à direita', () => {
    const plano = planoDaTela('jogo', true);
    expect(plano.enquadramento).toBe('mesa');
    expect(plano.monitores).toEqual({ fila: ['colapso', 'fila'], chamada: ['chamada'], mapa: ['mapa', 'frota'] });
    expect(plano.telaInteira).toBe(null);
    for (const m of Object.keys(plano.monitores)) expect(MONITORES[m], m).toBeTruthy();
    // Relógio e dia ficam nos objetos da sala, não num monitor.
    expect(Object.values(plano.monitores).flat()).not.toContain('placar');
  });

  it('o plano devolvido é uma cópia (quem usa não estraga o próximo)', () => {
    planoDaTela('jogo', true).monitores.fila?.push('mapa');
    expect(planoDaTela('jogo', true).monitores.fila).toEqual(['colapso', 'fila']);
  });

  it('o relógio de parede mostra hora e dia', () => {
    expect(textoDoRelogio('9:05', 2, 5)).toEqual({ hora: '09:05', dia: 'DIA 2 DE 5' });
    expect(textoDoRelogio('18:00', 5, 5).hora).toBe('18:00');
    expect(textoDoRelogio('', 1, 5).hora).toBe('--:--');
  });

  it('as outras telas vão inteiras para o telão', () => {
    for (const t of TELAS_DE_TELAO) {
      expect(planoDaTela(t, true), t).toEqual({ enquadramento: 'telao', monitores: {}, telaInteira: 'telao' });
    }
  });

  it('o jornal da manhã vai impresso para a mesa; investimentos e final, para a prancheta da maquete', () => {
    expect(planoDaTela('jornal', true)).toEqual({ enquadramento: 'jornal', monitores: {}, telaInteira: 'jornal' });
    expect(planoDaTela('investimentos', true)).toEqual({ enquadramento: 'maquete', monitores: {}, telaInteira: 'prancheta' });
    expect(planoDaTela('final', true)).toEqual({ enquadramento: 'maquete', monitores: {}, telaInteira: 'prancheta' });
  });

  it('em tela estreita, tudo fora do menu fica em 2D', () => {
    for (const t of ['jogo', ...OUTRAS_TELAS]) {
      expect(planoDaTela(t, false), t).toEqual({ enquadramento: 'fora', monitores: {}, telaInteira: null });
    }
  });

  it('os monitores só entram em janelas largas', () => {
    expect(cabemMonitores(1366, 768)).toBe(true);
    expect(cabemMonitores(1920, 1080)).toBe(true);
    expect(cabemMonitores(1024, 768)).toBe(true);
    expect(cabemMonitores(390, 844)).toBe(false); // celular em pé
    expect(cabemMonitores(844, 390)).toBe(false); // celular deitado: estreito demais
    expect(cabemMonitores(1000, 1100)).toBe(false); // janela em pé
  });

  it('o telão tem formato de tela de TV', () => {
    expect(TELAO.largura / TELAO.altura).toBeGreaterThan(1.4);
    expect(TELAO.largura / TELAO.altura).toBeLessThan(1.9);
  });
});

describe('câmera da sala 3D', () => {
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

  it('num voo longo, a câmera passa por cima e chega no lugar certo', () => {
    const a = { posicao: [0, 1.8, -2], alvo: [0, 1.8, -4] };
    const b = { posicao: [0, 1.4, 2.5], alvo: [0, 1.2, 1.2] };
    const arco = arcoDoVoo(a, b);
    expect(arco).toBeGreaterThan(0.5);
    expect(interpolarPose(a, b, 0.5, arco).posicao[1]).toBeCloseTo(1.6 + arco);
    const fim = interpolarPose(a, b, 1, arco);
    [...fim.posicao, ...fim.alvo].forEach((v, i) => expect(v).toBeCloseTo([...b.posicao, ...b.alvo][i]));
    expect(interpolarPose(a, b, 0, arco)).toEqual(a);
    expect(arcoDoVoo(a, a)).toBe(0);
  });

  it('o retângulo enquadrado cabe inteiro na janela em qualquer formato', () => {
    const ret = { centro: [0, 1.2, 1], largura: 1.45, altura: 0.85 };
    for (const aspecto of [1.05, 1.33, 16 / 9, 2.4]) {
      const pose = poseDeFrente(ret, aspecto);
      const d = pose.posicao[2] - ret.centro[2];
      const meiaAltura = Math.tan((FOV * Math.PI) / 360) * d;
      expect(meiaAltura * 2, `altura, aspecto ${aspecto}`).toBeGreaterThanOrEqual(ret.altura);
      expect(meiaAltura * 2 * aspecto, `largura, aspecto ${aspecto}`).toBeGreaterThanOrEqual(ret.largura);
      expect(pose.alvo).toEqual(ret.centro);
    }
    expect(distanciaParaCaber({ largura: 1, altura: 1, fovGraus: 90, aspecto: 1 })).toBeCloseTo(0.5);
    expect(distanciaParaCaber({ largura: 2, altura: 1, fovGraus: 90, aspecto: 1 })).toBeCloseTo(1);
  });

  it('inclinada, a câmera sobe mas fica à mesma distância do alvo', () => {
    const ret = { centro: [0, 1, 0], largura: 1, altura: 1 };
    const reta = poseDeFrente(ret, 1.5);
    const inclinada = poseDeFrente(ret, 1.5, { inclinacao: 0.2 });
    const dist = (p) => Math.hypot(...p.posicao.map((v, i) => v - p.alvo[i]));
    expect(inclinada.posicao[1]).toBeGreaterThan(reta.posicao[1]);
    expect(dist(inclinada)).toBeCloseTo(dist(reta));
  });

  it('de frente para um retângulo inclinado, a câmera fica na direção da face', () => {
    const ret = { centro: [0, 1, 0], largura: 0.5, altura: 0.5, normal: [0, 3, 4] };
    const p = poseDeFrente(ret, 16 / 9, { folga: 1 });
    const v = p.posicao.map((c, i) => c - ret.centro[i]);
    expect(v[0]).toBeCloseTo(0);
    expect(v[1] / v[2]).toBeCloseTo(3 / 4);
    expect(p.alvo).toEqual(ret.centro);
  });

  it('em janela mais estreita que 16:9, a câmera recua; em mais larga, não muda', () => {
    const pose = { posicao: [0, 0, 2], alvo: [0, 0, 0] };
    expect(ajustarAoAspecto(pose, 16 / 9)).toEqual(pose);
    expect(ajustarAoAspecto(pose, 2.4)).toEqual(pose);
    expect(ajustarAoAspecto(pose, 4 / 3).posicao[2]).toBeCloseTo(2 * (16 / 9) / (4 / 3));
  });

  it('a vista da sala balança em volta do mesmo alvo, de trás da mesa do operador', () => {
    const a = poseDaSala(16 / 9, -0.1);
    const b = poseDaSala(16 / 9, 0.1);
    expect(a.alvo).toEqual(b.alvo);
    expect(a.posicao).not.toEqual(b.posicao);
    for (const p of [a, b, poseDaSala(0.5)]) {
      expect(p.posicao[2]).toBeGreaterThan(p.alvo[2]); // olha para o fundo da sala
      expect(p.posicao[1]).toBeGreaterThan(p.alvo[1]); // de cima
    }
  });
});

describe('quando ligar o 3D', () => {
  it('só com WebGL e sem ?sem3d', () => {
    expect(deveUsar3D({ sem3d: false }, true)).toBe(true);
    expect(deveUsar3D({ sem3d: true }, true)).toBe(false);
    expect(deveUsar3D({ sem3d: false }, false)).toBe(false);
  });
});
