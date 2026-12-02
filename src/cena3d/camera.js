// @ts-check
// Câmera da sala 3D: para onde olhar em cada enquadramento e como ir de um ponto ao outro.
// Funções puras (sem Three.js), testadas no Vitest. Vetores são [x, y, z] em metros.

/**
 * @typedef {[number, number, number]} Vetor
 * @typedef {{ posicao: Vetor, alvo: Vetor }} Pose
 * @typedef {{ centro: Vetor, largura: number, altura: number }} Retangulo  área de frente para +z
 */

/** Duração do voo da câmera entre dois enquadramentos, em segundos. */
export const DURACAO_TRANSICAO = 1.4;

/** Campo de visão vertical da câmera, em graus. */
export const FOV = 40;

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
 * @param {Pose} a @param {Pose} b @param {number} t
 * @param {number} [arco]  quanto a câmera sobe no meio do caminho (passa por cima dos móveis)
 * @returns {Pose}
 */
export function interpolarPose(a, b, t, arco = 0) {
  const s = suavizar(t);
  const mix = (u, v) => /** @type {Vetor} */ (u.map((n, i) => n + (v[i] - n) * s));
  const posicao = mix(a.posicao, b.posicao);
  posicao[1] += 4 * s * (1 - s) * arco;
  return { posicao, alvo: mix(a.alvo, b.alvo) };
}

/** Subida no meio do voo: maior quando a câmera atravessa a sala. */
export function arcoDoVoo(/** @type {Pose} */ a, /** @type {Pose} */ b) {
  const distancia = Math.hypot(...a.posicao.map((n, i) => n - b.posicao[i]));
  return Math.min(0.9, distancia * 0.18);
}

/**
 * Distância para um retângulo caber inteiro na janela.
 * @param {{ largura: number, altura: number, fovGraus: number, aspecto: number, folga?: number }} p
 *   folga > 1 deixa uma margem em volta
 */
export function distanciaParaCaber({ largura, altura, fovGraus, aspecto, folga = 1 }) {
  const t = Math.tan((fovGraus * Math.PI) / 360);
  const pelaAltura = altura / 2 / t;
  const pelaLargura = largura / 2 / (t * aspecto);
  return Math.max(pelaAltura, pelaLargura) * folga;
}

/**
 * Pose de frente para um retângulo, com ele inteiro na janela.
 * @param {Retangulo & { normal?: Vetor }} ret  normal = para onde a face aponta (padrão: +z)
 * @param {number} aspecto  largura ÷ altura da janela do navegador
 * @param {{ folga?: number, inclinacao?: number }} [opcoes]
 *   inclinacao = quanto a câmera sobe, por metro de distância, para olhar um pouco de cima
 * @returns {Pose}
 */
export function poseDeFrente(ret, aspecto, { folga = 1.04, inclinacao = 0 } = {}) {
  const d = distanciaParaCaber({ largura: ret.largura, altura: ret.altura, fovGraus: FOV, aspecto, folga });
  const [nx, ny, nz] = normalizar(ret.normal ?? [0, 0, 1]);
  const [x, y, z] = ret.centro;
  const subida = d * inclinacao;
  // Subindo a câmera, afasta um pouco menos para a distância até o alvo continuar a mesma.
  const recuo = Math.sqrt(Math.max(0, d * d - subida * subida));
  return { posicao: [x + nx * recuo, y + ny * recuo + subida, z + nz * recuo], alvo: [x, y, z] };
}

/** @param {Vetor} v @returns {Vetor} */
function normalizar(v) {
  const n = Math.hypot(...v) || 1;
  return /** @type {Vetor} */ (v.map((c) => c / n));
}

/**
 * Afasta a câmera do alvo quando a janela é mais estreita que 16:9, para caber o mesmo tanto da cena.
 * @param {Pose} pose @param {number} aspecto
 * @returns {Pose}
 */
export function ajustarAoAspecto(pose, aspecto) {
  const fator = Math.max(1, 16 / 9 / Math.max(0.1, aspecto));
  const posicao = /** @type {Vetor} */ (pose.posicao.map((p, i) => pose.alvo[i] + (p - pose.alvo[i]) * fator));
  return { posicao, alvo: pose.alvo };
}

/**
 * Vista geral da sala, de fora do canto atrás da mesa do operador (as paredes de trás e da esquerda
 * somem vistas de fora, como numa maquete), balançando devagar. Em tela larga, o alvo vai para a
 * esquerda, para a sala aparecer à direita do menu.
 * @param {number} aspecto
 * @param {number} angulo  giro extra em radianos (balanço lento do menu)
 * @returns {Pose}
 */
export function poseDaSala(aspecto, angulo = 0) {
  const largo = aspecto > 1.2;
  /** @type {Vetor} */
  const alvo = largo ? [-1.3, 0.7, -0.9] : [0, 0.6, -0.8];
  const raio = largo ? 7.8 : 10.5;
  const base = Math.atan2(-0.8, 1) + angulo; // de trás da mesa, puxado para a esquerda
  return {
    posicao: [alvo[0] + Math.sin(base) * raio, largo ? 4.6 : 6.2, alvo[2] + Math.cos(base) * raio],
    alvo
  };
}
