// @ts-check
// Modelos low poly da sala, feitos com formas simples do Three.js (sem arquivos para baixar).
// Pegada de brinquedo: cantos arredondados, proporções exageradas, cores chapadas.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Cores da sala. Vêm das variáveis --sala-* de tema.css (lidas em cena.js); estes são os padrões.
 * @typedef {Record<keyof typeof PALETA_PADRAO, string>} Paleta
 */
export const PALETA_PADRAO = Object.freeze({
  parede: '#f1dfc2',
  paredeLateral: '#9cc9b9',
  rodape: '#5d4a3a',
  piso: '#c98e5d',
  tapete: '#e8664a',
  mesa: '#e3a35f',
  pernas: '#5d4a3a',
  monitor: '#ece3cc',
  tela: '#f6efe2',
  teclado: '#ddd2bb',
  telefone: '#e23b3b',
  cadeira: '#3f6fd8',
  metal: '#7b8794',
  luminaria: '#27b3a3',
  vaso: '#d8553a',
  folhas: '#4cae4f',
  caneca: '#f2c14c',
  cortica: '#b98656',
  ceu: '#8fd0f0',
  predios: '#6f87a6',
  moldura: '#ffffff',
  cartaz: '#fffaf0',
  texto: '#2b2b2b',
  alerta: '#e23b3b'
});

/** Um material por cor, reaproveitado (menos memória e menos trocas na placa de vídeo). */
function criarMateriais() {
  /** @type {Map<string, THREE.Material>} */
  const cache = new Map();
  return (cor) => {
    if (!cache.has(cor)) cache.set(cor, new THREE.MeshLambertMaterial({ color: cor, flatShading: true }));
    return /** @type {THREE.Material} */ (cache.get(cor));
  };
}

/**
 * Peça posicionada.
 * @param {THREE.BufferGeometry} geo @param {THREE.Material} mat @param {[number, number, number]} pos
 * @param {[number, number, number]} [rot]
 */
function peca(geo, mat, pos, rot) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  return m;
}

const caixa = (l, a, p, raio = 0.02) => new RoundedBoxGeometry(l, a, p, 2, raio);

/**
 * Texto num quadro (cartaz, tela do monitor): desenhado num canvas 2D e usado como textura.
 * @param {number} w @param {number} h @param {(ctx: CanvasRenderingContext2D) => void} desenhar
 */
function texturaDesenhada(w, h, desenhar) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  desenhar(ctx);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function retanguloArredondado(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Desenha a "interface" na tela do monitor: as três colunas do jogo, bem simplificadas.
 * @param {CanvasRenderingContext2D} ctx @param {number} w @param {number} h @param {Paleta} cor
 */
function desenharTela(ctx, w, h, cor) {
  ctx.fillStyle = cor.tela;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 6;
  retanguloArredondado(ctx, 24, 20, w - 48, 54, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = cor.alerta;
  ctx.fillRect(24, 20, w - 48, 8);
  const colunas = [
    [24, 0.27],
    [24 + (w - 48) * 0.3, 0.38],
    [24 + (w - 48) * 0.71, 0.29]
  ];
  for (const [x, f] of colunas) {
    const cw = (w - 48) * f;
    ctx.fillStyle = '#ffffff';
    retanguloArredondado(ctx, x, 92, cw, h - 116, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9d2c3';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 14, 112 + i * 44, cw - 28, 26);
  }
}

/**
 * Monta a sala inteira.
 * @param {Paleta} cor
 * @returns {{ grupo: THREE.Group, tela: { centro: [number, number, number], largura: number, altura: number },
 *   redesenharTela: (cor: Paleta) => void, objetos: Record<string, THREE.Object3D> }}
 */
export function montarSala(cor) {
  const mat = criarMateriais();
  const sala = new THREE.Group();
  /** @type {Record<string, THREE.Object3D>} */
  const objetos = {};

  // --- Chão e paredes (a sala é aberta para a câmera, como um diorama)
  sala.add(peca(new THREE.BoxGeometry(6.4, 0.1, 5), mat(cor.piso), [0, -0.05, 0.6]));
  sala.add(peca(new THREE.CylinderGeometry(1.25, 1.25, 0.02, 10), mat(cor.tapete), [0.15, 0.01, 0.15]));
  sala.add(peca(new THREE.BoxGeometry(6.4, 3, 0.12), mat(cor.parede), [0, 1.5, -1.9]));
  sala.add(peca(new THREE.BoxGeometry(0.12, 3, 5), mat(cor.paredeLateral), [-3.2, 1.5, 0.6]));
  sala.add(peca(new THREE.BoxGeometry(6.4, 0.14, 0.04), mat(cor.rodape), [0, 0.07, -1.83]));
  sala.add(peca(new THREE.BoxGeometry(0.04, 0.14, 5), mat(cor.rodape), [-3.13, 0.07, 0.6]));

  // --- Janela com a cidade lá fora
  const janela = new THREE.Group();
  janela.add(peca(new THREE.PlaneGeometry(1.3, 0.95), mat(cor.ceu), [0, 0, 0.001]));
  const predios = [
    [-0.48, 0.22, 0.3],
    [-0.24, 0.38, 0.22],
    [0.0, 0.18, 0.26],
    [0.24, 0.48, 0.2],
    [0.47, 0.28, 0.24]
  ];
  for (const [x, a, l] of predios) janela.add(peca(new THREE.BoxGeometry(l, a, 0.02), mat(cor.predios), [x, -0.475 + a / 2, 0.01]));
  const sol = peca(new THREE.CircleGeometry(0.1, 8), mat(cor.caneca), [0.42, 0.28, 0.012]);
  janela.add(sol);
  objetos.sol = sol;
  const borda = mat(cor.moldura);
  janela.add(peca(caixa(1.46, 0.09, 0.1), borda, [0, 0.52, 0.03]));
  janela.add(peca(caixa(1.46, 0.12, 0.18), borda, [0, -0.52, 0.06]));
  janela.add(peca(caixa(0.09, 1.1, 0.1), borda, [-0.69, 0, 0.03]));
  janela.add(peca(caixa(0.09, 1.1, 0.1), borda, [0.69, 0, 0.03]));
  janela.add(peca(new THREE.BoxGeometry(0.04, 0.95, 0.04), borda, [0, 0, 0.03]));
  janela.position.set(-1.55, 1.85, -1.83);
  sala.add(janela);
  objetos.janela = janela;

  // --- Quadro de cortiça com o mapa de Porto Ameno
  const quadro = new THREE.Group();
  quadro.add(peca(caixa(1.25, 0.85, 0.05, 0.015), mat(cor.cortica), [0, 0, 0]));
  const mapa = texturaDesenhada(512, 340, (ctx) => {
    const cores = ['#c9dfb2', '#efe3c4', '#e4ddd2', '#d8e4e8', '#f1e6c9'];
    ctx.fillStyle = '#fbf7ee';
    ctx.fillRect(0, 0, 512, 340);
    [
      [20, 20, 220, 130],
      [260, 20, 232, 130],
      [20, 165, 200, 110],
      [235, 165, 257, 110],
      [20, 290, 472, 40]
    ].forEach(([x, y, w, h], i) => {
      ctx.fillStyle = cores[i];
      retanguloArredondado(ctx, x, y, w, h, 14);
      ctx.fill();
    });
    ctx.strokeStyle = '#6aa7d8';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(230, 20);
    ctx.bezierCurveTo(250, 130, 210, 200, 240, 300);
    ctx.stroke();
  });
  quadro.add(peca(new THREE.PlaneGeometry(1.02, 0.68), new THREE.MeshLambertMaterial({ map: mapa }), [0, 0, 0.027]));
  [
    [-0.32, 0.18, cor.alerta],
    [0.25, 0.12, cor.cadeira],
    [0.1, -0.2, cor.luminaria]
  ].forEach(([x, y, c]) => quadro.add(peca(new THREE.SphereGeometry(0.03, 6, 4), mat(/** @type {string} */ (c)), [/** @type {number} */ (x), /** @type {number} */ (y), 0.05])));
  quadro.position.set(0.95, 1.85, -1.82);
  sala.add(quadro);
  objetos.quadro = quadro;

  // --- Cartaz "Dias sem colapso" na parede lateral
  const textoCartaz = texturaDesenhada(256, 320, (ctx) => {
    ctx.fillStyle = cor.cartaz;
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = cor.alerta;
    ctx.fillRect(0, 0, 256, 34);
    ctx.fillStyle = cor.texto;
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('DIAS SEM', 128, 82);
    ctx.fillText('COLAPSO', 128, 116);
    ctx.font = 'bold 150px system-ui, sans-serif';
    ctx.fillStyle = cor.alerta;
    ctx.fillText('0', 128, 270);
  });
  const cartaz = peca(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshLambertMaterial({ map: textoCartaz }), [-3.13, 1.75, -0.6], [0, Math.PI / 2, 0.04]);
  sala.add(cartaz);
  objetos.cartaz = cartaz;

  // --- Mesa
  const mesa = new THREE.Group();
  mesa.add(peca(caixa(2.1, 0.08, 0.95, 0.03), mat(cor.mesa), [0, 0.76, 0]));
  for (const [x, z] of [
    [-0.95, -0.38],
    [0.95, -0.38],
    [-0.95, 0.38],
    [0.95, 0.38]
  ])
    mesa.add(peca(new THREE.CylinderGeometry(0.045, 0.035, 0.74, 6), mat(cor.pernas), [x, 0.37, z]));
  mesa.add(peca(caixa(0.5, 0.42, 0.85, 0.03), mat(cor.mesa), [0.72, 0.37, 0]));
  mesa.position.set(0, 0, -0.75);
  sala.add(mesa);

  // --- Computador: monitor gordinho, de tubo
  const monitor = new THREE.Group();
  monitor.add(peca(caixa(0.66, 0.54, 0.46, 0.06), mat(cor.monitor), [0, 0, 0]));
  monitor.add(peca(caixa(0.44, 0.36, 0.2, 0.05), mat(cor.monitor), [0, 0, -0.3]));
  monitor.add(peca(new THREE.CylinderGeometry(0.06, 0.09, 0.08, 6), mat(cor.monitor), [0, -0.3, -0.05]));
  monitor.add(peca(caixa(0.32, 0.03, 0.24, 0.012), mat(cor.monitor), [0, -0.34, -0.05]));
  monitor.add(peca(new THREE.SphereGeometry(0.018, 6, 4), mat('#3ecf6a'), [0.27, -0.23, 0.232]));
  const LARGURA_TELA = 0.54;
  const ALTURA_TELA = 0.405;
  const texturaTela = texturaDesenhada(640, 480, (ctx) => desenharTela(ctx, 640, 480, cor));
  const telaMat = new THREE.MeshBasicMaterial({ map: texturaTela });
  monitor.add(peca(new THREE.PlaneGeometry(LARGURA_TELA, ALTURA_TELA), telaMat, [0, 0.02, 0.232]));
  monitor.position.set(-0.15, 1.15, -0.95);
  sala.add(monitor);
  objetos.monitor = monitor;
  const tela = {
    centro: /** @type {[number, number, number]} */ ([monitor.position.x, monitor.position.y + 0.02, monitor.position.z + 0.232]),
    largura: LARGURA_TELA,
    altura: ALTURA_TELA
  };

  // Teclado com teclinhas
  const teclado = new THREE.Group();
  teclado.add(peca(caixa(0.52, 0.04, 0.18, 0.015), mat(cor.teclado), [0, 0, 0]));
  const tecla = new THREE.BoxGeometry(0.035, 0.02, 0.035);
  for (let l = 0; l < 3; l++) for (let c = 0; c < 11; c++) teclado.add(peca(tecla, mat(cor.monitor), [-0.22 + c * 0.044, 0.025, -0.05 + l * 0.05]));
  teclado.position.set(-0.15, 0.82, -0.47);
  teclado.rotation.x = 0.06;
  sala.add(teclado);

  // Telefone vermelho grandão
  const telefone = new THREE.Group();
  telefone.add(peca(caixa(0.26, 0.1, 0.22, 0.04), mat(cor.telefone), [0, 0, 0]));
  const fone = new THREE.Group();
  fone.add(peca(new THREE.CapsuleGeometry(0.035, 0.2, 2, 6), mat(cor.telefone), [0, 0, 0], [0, 0, Math.PI / 2]));
  fone.add(peca(new THREE.SphereGeometry(0.055, 6, 4), mat(cor.telefone), [-0.13, -0.02, 0]));
  fone.add(peca(new THREE.SphereGeometry(0.055, 6, 4), mat(cor.telefone), [0.13, -0.02, 0]));
  fone.position.set(0, 0.09, 0);
  telefone.add(fone);
  telefone.add(peca(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 8), mat(cor.cartaz), [0, 0.052, 0.07]));
  telefone.position.set(0.55, 0.85, -0.7);
  telefone.rotation.y = -0.35;
  sala.add(telefone);
  objetos.telefone = telefone;

  // Headset pendurado no canto do monitor
  const headset = new THREE.Group();
  headset.add(peca(new THREE.TorusGeometry(0.1, 0.015, 4, 10, Math.PI), mat(cor.texto), [0, 0, 0]));
  headset.add(peca(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 8), mat(cor.texto), [-0.1, -0.01, 0], [0, 0, Math.PI / 2]));
  headset.add(peca(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 8), mat(cor.texto), [0.1, -0.01, 0], [0, 0, Math.PI / 2]));
  headset.position.set(0.2, 1.47, -0.95);
  headset.rotation.set(0, 0.3, 0.12);
  sala.add(headset);

  // Caneca
  const caneca = new THREE.Group();
  caneca.add(peca(new THREE.CylinderGeometry(0.06, 0.055, 0.13, 8), mat(cor.caneca), [0, 0, 0]));
  caneca.add(peca(new THREE.TorusGeometry(0.035, 0.012, 4, 8), mat(cor.caneca), [0.065, 0, 0], [0, 0, 0]));
  caneca.add(peca(new THREE.CylinderGeometry(0.05, 0.05, 0.005, 8), mat('#5b3a29'), [0, 0.055, 0]));
  caneca.position.set(-0.75, 0.87, -0.55);
  sala.add(caneca);
  objetos.caneca = caneca;

  // Luminária de braço
  const luminaria = new THREE.Group();
  luminaria.add(peca(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 8), mat(cor.luminaria), [0, 0, 0]));
  luminaria.add(peca(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), mat(cor.luminaria), [0.04, 0.21, 0], [0, 0, -0.25]));
  luminaria.add(peca(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 6), mat(cor.luminaria), [0.01, 0.5, 0.07], [0.9, 0, 0.3]));
  luminaria.add(peca(new THREE.ConeGeometry(0.11, 0.16, 8, 1, true), mat(cor.luminaria), [-0.05, 0.6, 0.2], [2.3, 0, 0.3]));
  luminaria.position.set(-0.8, 0.82, -1.05);
  sala.add(luminaria);

  // Pilha de papéis
  const papeis = new THREE.Group();
  for (let i = 0; i < 4; i++) papeis.add(peca(new THREE.BoxGeometry(0.21, 0.012, 0.29), mat(cor.cartaz), [0, i * 0.014, 0], [0, i * 0.13 - 0.2, 0]));
  papeis.position.set(0.75, 0.81, -0.35);
  sala.add(papeis);
  objetos.papeis = papeis;

  // --- Cadeira de rodinhas exagerada
  const cadeira = new THREE.Group();
  cadeira.add(peca(caixa(0.56, 0.11, 0.52, 0.05), mat(cor.cadeira), [0, 0.5, 0]));
  cadeira.add(peca(caixa(0.54, 0.62, 0.1, 0.05), mat(cor.cadeira), [0, 0.88, 0.26], [-0.12, 0, 0]));
  cadeira.add(peca(new THREE.CylinderGeometry(0.035, 0.035, 0.38, 6), mat(cor.metal), [0, 0.27, 0]));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    cadeira.add(peca(new THREE.BoxGeometry(0.32, 0.04, 0.05), mat(cor.metal), [Math.cos(a) * 0.15, 0.08, Math.sin(a) * 0.15], [0, -a, 0]));
    cadeira.add(peca(new THREE.SphereGeometry(0.045, 6, 4), mat(cor.texto), [Math.cos(a) * 0.3, 0.045, Math.sin(a) * 0.3]));
  }
  cadeira.position.set(-0.1, 0, 0.15);
  cadeira.rotation.y = 0.35;
  sala.add(cadeira);
  objetos.cadeira = cadeira;

  // --- Planta grande no canto
  const planta = new THREE.Group();
  planta.add(peca(new THREE.CylinderGeometry(0.24, 0.18, 0.4, 7), mat(cor.vaso), [0, 0.2, 0]));
  [
    [0, 0.68, 0, 0.3],
    [-0.17, 0.92, 0.06, 0.22],
    [0.16, 0.95, -0.04, 0.2],
    [0.02, 1.15, 0.02, 0.17]
  ].forEach(([x, y, z, r]) => planta.add(peca(new THREE.IcosahedronGeometry(r, 0), mat(cor.folhas), [x, y, z], [x * 3, y, z * 3])));
  planta.position.set(1.75, 0, -1.35);
  sala.add(planta);
  objetos.planta = planta;

  // Lixeira
  sala.add(peca(new THREE.CylinderGeometry(0.17, 0.13, 0.36, 7, 1, true), mat(cor.metal), [1.25, 0.18, -0.25]));

  return {
    grupo: sala,
    tela,
    objetos,
    redesenharTela: (c) => {
      texturaTela.image.getContext('2d') && desenharTela(texturaTela.image.getContext('2d'), 640, 480, c);
      texturaTela.needsUpdate = true;
    }
  };
}
