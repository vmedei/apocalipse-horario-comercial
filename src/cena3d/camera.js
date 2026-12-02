// @ts-check
// Câmera da sala 3D: para onde olhar em cada tela e como ir de um ponto ao outro.
// Funções puras (sem Three.js), testadas no Vitest. Vetores são [x, y, z] em metros.

/**
 * @typedef {[number, number, number]} Vetor
 * @typedef {{ posicao: Vetor, alvo: Vetor }} Pose
 * @typedef {'sala' | 'monitor'} Enquadramento
 */

/** Telas que mostram a sala; as outras acontecem "dentro" do monitor. */
const TELAS_NA_SALA = new Set(['menu']);

/** Duração da ida e volta da câmera até o monitor, em segundos. */
export const DURACAO_TRANSICAO = 1.2;

/** Campo de visão vertical da câmera, em graus. */
export const FOV = 40;

/** @param {string} tela @returns {Enquadramento} */
export function enquadramentoDaTela(tela) {
  return TELAS_NA_SALA.has(tela) ? 'sala' : 'monitor';
}

/** Com movimento reduzido, a câmera corta em vez de deslizar. */
export function duracaoTransicao(reduzirMovimento) {
  return reduzirMovimento ? 0 : DURACAO_TRANSICAO;
}

/** Acelera e desacelera (ease-in-out cúbico), com t limitado a [0, 1]. */
export function suavizar(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Ponto do caminho entre duas poses (t de 0 a 1, já suavizado aqui).
 * @param {Pose} a @param {Pose} b @param {number} t @returns {Pose}
 */
export function interpolarPose(a, b, t) {
  const s = suavizar(t);
  const mix = (u, v) => /** @type {Vetor} */ (u.map((n, i) => n + (v[i] - n) * s));
  return { posicao: mix(a.posicao, b.posicao), alvo: mix(a.alvo, b.alvo) };
}

/**
 * Distância para a tela do monitor cobrir a janela inteira (sem bordas aparecendo).
 * @param {{ largura: number, altura: number, fovGraus: number, aspecto: number, folga?: number }} p
 */
export function distanciaParaCobrir({ largura, altura, fovGraus, aspecto, folga = 0.96 }) {
  const t = Math.tan((fovGraus * Math.PI) / 360);
  const pelaAltura = altura / 2 / t;
  const pelaLargura = largura / 2 / (t * aspecto);
  return Math.min(pelaAltura, pelaLargura) * folga;
}

/**
 * Pose de frente para a tela do monitor, perto o bastante para ela ocupar a janela.
 * @param {{ centro: Vetor, largura: number, altura: number }} tela
 * @param {number} aspecto  largura ÷ altura da janela do navegador
 * @returns {Pose}
 */
export function poseDoMonitor(tela, aspecto) {
  const d = distanciaParaCobrir({ largura: tela.largura, altura: tela.altura, fovGraus: FOV, aspecto });
  const [x, y, z] = tela.centro;
  return { posicao: [x, y, z + d], alvo: [x, y, z] };
}

/**
 * Vista geral da sala, girando devagar em volta do alvo. Em tela larga, o alvo vai para a
 * esquerda, para a sala aparecer à direita do menu.
 * @param {number} aspecto
 * @param {number} angulo  giro extra em radianos (balanço lento do menu)
 * @returns {Pose}
 */
export function poseDaSala(aspecto, angulo = 0) {
  const largo = aspecto > 1.2;
  /** @type {Vetor} */
  const alvo = largo ? [-0.75, 0.95, -0.55] : [0, 0.9, -0.5];
  const raio = largo ? 3.5 : 4.4;
  const base = Math.atan2(2.4, 2.6) + angulo; // de frente e um pouco à direita
  return {
    posicao: [alvo[0] + Math.sin(base) * raio, largo ? 1.95 : 2.2, alvo[2] + Math.cos(base) * raio],
    alvo
  };
}
