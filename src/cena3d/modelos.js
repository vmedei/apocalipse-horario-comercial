// @ts-check
// Modelos low poly da central, feitos com formas simples do Three.js (sem arquivos para baixar).
// Pegada de brinquedo: cantos arredondados, cabeças grandes, cores chapadas.
//
// Planta da sala (metros; y para cima; o operador olha para -z):
//   parede de trás (z = 2,6) ─ cadeira do operador ─ mesa com 3 monitores (z ≈ 1,1 a 1,75)
//   colegas no meio da sala, de frente para o operador
//   parede do fundo (z = -4,2): relógio digital (hora e dia), telão do Jornal Ameno, ar-condicionado, cartaz
//   parede da direita (x = 3,6): janelas com o pôr do sol e coqueiros
//   parede da esquerda (x = -3,6): quadro de cortiça com o mapa, bebedouro
// As paredes são planos de um lado só: vistos de fora, somem (a câmera nunca fica presa atrás deles).

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MONITORES, ESCALA_MONITOR, TELAO, JORNAL, PRANCHETA } from './layout.js';
import { CENTROS, CENTRAL } from '../ui/mapa.js';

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
  monitor: '#3b3f4a',
  monitorClaro: '#ece3cc',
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
  ceu: '#ff9a5c',
  predios: '#6f4f7a',
  moldura: '#ffffff',
  cartaz: '#fffaf0',
  texto: '#2b2b2b',
  alerta: '#e23b3b',
  pele1: '#f1c27d',
  pele2: '#8d5a3b',
  pele3: '#c68642',
  camisa1: '#f28b30',
  camisa2: '#7c5cd6',
  camisa3: '#2fa36b',
  cabelo: '#3a2a20',
  livro1: '#3f6fd8',
  livro2: '#e8664a',
  livro3: '#2fa36b'
});

/**
 * Uma área HTML dentro da sala (monitor, painel ou telão).
 * @typedef {{ posicao: [number, number, number], rotacaoY: number, rotacao?: [number, number, number], largura: number, altura: number, escala: number }} Area
 *   rotacao (x, y, z em radianos), quando houver, vale no lugar de rotacaoY
 * @typedef {import('./camera.js').Retangulo} Retangulo
 */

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

const caixa = (l, a, p, raio = 0.02) => new RoundedBoxGeometry(l, a, p, 2, Math.min(raio, l / 2, a / 2, p / 2));

/**
 * Desenho num canvas 2D usado como textura (cartazes, janelas, telas apagadas).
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

/** Plano com textura desenhada. */
function quadro(w, h, textura, basico = false) {
  const material = basico ? new THREE.MeshBasicMaterial({ map: textura }) : new THREE.MeshLambertMaterial({ map: textura });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
}

/**
 * Tela "apagada" de monitor (aparece na vista geral, quando a interface não está nela).
 * @param {Paleta} cor @param {'lista' | 'chamada' | 'mapa'} tipo
 */
function texturaDeTela(cor, tipo) {
  const [w, h] = [256, 300];
  return texturaDesenhada(w, h, (ctx) => {
    ctx.fillStyle = cor.tela;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d9d2c3';
    ctx.fillRect(14, 12, w * 0.5, 12);
    if (tipo === 'mapa') {
      const cores = ['#c9dfb2', '#efe3c4', '#e4ddd2', '#d8e4e8'];
      [
        [14, 36, 110, 110],
        [132, 36, 110, 110],
        [14, 154, 110, 120],
        [132, 154, 110, 120]
      ].forEach(([x, y, a, b], i) => {
        ctx.fillStyle = cores[i];
        retanguloArredondado(ctx, x, y, a, b, 10);
        ctx.fill();
      });
      ctx.fillStyle = cor.alerta;
      ctx.beginPath();
      ctx.arc(80, 90, 9, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const linhas = tipo === 'lista' ? 5 : 3;
    for (let i = 0; i < linhas; i++) {
      ctx.fillStyle = '#ffffff';
      retanguloArredondado(ctx, 14, 36 + i * 50, w - 28, 40, 8);
      ctx.fill();
      ctx.fillStyle = i === 0 ? cor.alerta : '#d9d2c3';
      ctx.fillRect(24, 48 + i * 50, 18, 16);
    }
    if (tipo === 'chamada') {
      ctx.fillStyle = '#d9d2c3';
      for (let i = 0; i < 4; i++) ctx.fillRect(14 + (i % 2) * 120, 200 + Math.floor(i / 2) * 44, 110, 32);
    }
  });
}

/** Como cada céu pinta a janela: gradiente, sol, mar, prédios e chuva. */
const CEUS = {
  limpo: { topo: '#5a4c9c', meio: null, base: '#ffd36e', sol: '#fff1b8', raioSol: 42, ySol: 196, mar: '#3d7fb3', reflexo: '#ffd36e', predios: null, janelas: '#ffd36e', chuva: 0 },
  sol_forte: { topo: '#7fc4f0', meio: '#e8f4ff', base: '#fff6c8', sol: '#fffbe6', raioSol: 64, ySol: 70, mar: '#4aa3d8', reflexo: '#ffffff', predios: '#8a7f9c', janelas: '#d9d2e6', chuva: 0 },
  chuva: { topo: '#5d6878', meio: '#8a95a5', base: '#a9b2bf', sol: null, raioSol: 0, ySol: 0, mar: '#4c6075', reflexo: '#7d8ea3', predios: '#4b5160', janelas: '#ffd36e', chuva: 60 },
  fumaca: { topo: '#6b3a2a', meio: '#c26a35', base: '#e8a060', sol: '#ff5a2a', raioSol: 30, ySol: 120, mar: '#7a5a50', reflexo: '#d9773a', predios: '#5a3a3a', janelas: '#ffb347', chuva: 0 },
  tempestade: { topo: '#1d2233', meio: '#3a4258', base: '#56607a', sol: null, raioSol: 0, ySol: 0, mar: '#2a3446', reflexo: '#4d5c75', predios: '#262a36', janelas: '#ffd36e', chuva: 140 }
};

/**
 * Pinta a vista da janela: céu do dia, mar, prédios e coqueiros.
 * @param {CanvasRenderingContext2D} ctx @param {Paleta} cor @param {boolean} variante
 * @param {keyof typeof CEUS} [tipo]
 */
function desenharJanela(ctx, cor, variante, tipo = 'limpo') {
  const c = CEUS[tipo] ?? CEUS.limpo;
  ctx.clearRect(0, 0, 384, 300);
  const ceu = ctx.createLinearGradient(0, 0, 0, 210);
  ceu.addColorStop(0, c.topo);
  ceu.addColorStop(0.55, c.meio ?? cor.ceu);
  ceu.addColorStop(1, c.base);
  ctx.fillStyle = ceu;
  ctx.fillRect(0, 0, 384, 300);
  if (tipo === 'fumaca') {
    ctx.fillStyle = 'rgba(90, 60, 50, 0.45)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(30 + i * 55, 60 + (i % 3) * 30, 40 + (i % 2) * 15, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (c.sol) {
    ctx.fillStyle = c.sol;
    ctx.beginPath();
    ctx.arc(variante ? 90 : 300, c.ySol, c.raioSol, 0, Math.PI * 2);
    ctx.fill();
    if (tipo === 'sol_forte') {
      ctx.strokeStyle = 'rgba(255, 220, 120, 0.8)';
      ctx.lineWidth = 6;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const x = variante ? 90 : 300;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * 76, c.ySol + Math.sin(a) * 76);
        ctx.lineTo(x + Math.cos(a) * 100, c.ySol + Math.sin(a) * 100);
        ctx.stroke();
      }
    }
  }
  ctx.fillStyle = c.mar;
  ctx.fillRect(0, 205, 384, 95);
  ctx.fillStyle = c.reflexo;
  for (let i = 0; i < 5; i++) ctx.fillRect((variante ? 60 : 270) + (i % 2) * 20, 218 + i * 12, 60 - i * 8, 4);
  // Prédios lá longe
  ctx.fillStyle = c.predios ?? cor.predios;
  const predios = variante ? [[170, 70], [210, 110], [255, 60], [290, 130], [335, 85]] : [[0, 90], [40, 140], [85, 70], [125, 105]];
  for (const [x, a] of predios) ctx.fillRect(x, 205 - a, 38, a);
  ctx.fillStyle = c.janelas;
  for (const [x, a] of predios) for (let y = 205 - a + 12; y < 195; y += 22) ctx.fillRect(x + 8, y, 7, 8);
  // Coqueiros (na tempestade, tortos de vento)
  const vento = tipo === 'tempestade' ? 2.2 : tipo === 'chuva' ? 1.4 : 1;
  const coqueiro = (x, base, alt, lado) => {
    ctx.strokeStyle = '#3b2a3a';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + lado * 20 * vento, base - alt * 0.5, x + lado * 8 * vento * vento, base - alt);
    ctx.stroke();
    ctx.fillStyle = tipo === 'fumaca' ? '#5a4a2a' : '#2f5a3a';
    const tx = x + lado * 8 * vento * vento;
    const ty = base - alt;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + Math.cos(a) * 52 + (vento - 1) * 30, ty + Math.sin(a) * 26 + 10);
      ctx.lineTo(tx + Math.cos(a + 0.35) * 30, ty + Math.sin(a + 0.35) * 14);
      ctx.closePath();
      ctx.fill();
    }
  };
  if (variante) {
    coqueiro(40, 300, 170, 1);
    coqueiro(120, 300, 120, -1);
  } else {
    coqueiro(330, 300, 180, -1);
    coqueiro(220, 300, 110, 1);
  }
  if (tipo === 'tempestade') {
    ctx.fillStyle = '#fff6a8';
    ctx.beginPath();
    const x = variante ? 250 : 120;
    ctx.moveTo(x, 0);
    ctx.lineTo(x - 22, 70);
    ctx.lineTo(x - 4, 70);
    ctx.lineTo(x - 30, 150);
    ctx.lineTo(x + 18, 55);
    ctx.lineTo(x, 55);
    ctx.lineTo(x + 16, 0);
    ctx.closePath();
    ctx.fill();
  }
}

/** Gotas de chuva em listras, numa textura transparente que se repete (e desce, se puder mexer). */
function texturaDeChuva() {
  const t = texturaDesenhada(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(220, 235, 255, 0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const x = (i * 37) % 128;
      const y = (i * 53) % 128;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 22);
      ctx.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2.4);
  return t;
}

/** Vista de fim de tarde (a do arquivo .glb da janela); o céu de cada dia vai por cima. */
function texturaDaJanela(cor, variante) {
  return texturaDesenhada(384, 300, (ctx) => desenharJanela(ctx, cor, variante, 'limpo'));
}

/**
 * Pessoa sentada, de cabeção. Olha para -z do grupo.
 * @param {(c: string) => THREE.Material} mat
 * @param {{ pele: string, camisa: string, cabelo: string, fone: string, coque?: boolean }} p
 */
function montarPessoa(mat, p) {
  const g = new THREE.Group();
  g.add(peca(caixa(0.4, 0.46, 0.26, 0.08), mat(p.camisa), [0, 0.86, 0.02]));
  // Nomes usados pela animação (V2): num modelo novo, use os mesmos nomes para os colegas se mexerem.
  const bracoEsq = peca(new THREE.CapsuleGeometry(0.06, 0.28, 2, 6), mat(p.camisa), [-0.24, 0.84, -0.1], [-1.1, 0, 0.15]);
  const bracoDir = peca(new THREE.CapsuleGeometry(0.06, 0.28, 2, 6), mat(p.camisa), [0.24, 0.84, -0.1], [-1.1, 0, -0.15]);
  bracoEsq.name = 'braco_esq';
  bracoDir.name = 'braco_dir';
  g.add(bracoEsq, bracoDir);
  g.add(peca(caixa(0.36, 0.14, 0.42, 0.06), mat('#4a5568'), [0, 0.6, -0.1]));
  const cabeca = new THREE.Group();
  cabeca.add(peca(new THREE.IcosahedronGeometry(0.17, 1), mat(p.pele), [0, 0, 0]));
  cabeca.add(peca(new THREE.SphereGeometry(0.175, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(p.cabelo), [0, 0.02, 0.02]));
  if (p.coque) cabeca.add(peca(new THREE.IcosahedronGeometry(0.08, 0), mat(p.cabelo), [0, 0.15, 0.1]));
  cabeca.add(peca(new THREE.SphereGeometry(0.022, 6, 4), mat('#1d1d1d'), [-0.06, 0.01, -0.16]));
  cabeca.add(peca(new THREE.SphereGeometry(0.022, 6, 4), mat('#1d1d1d'), [0.06, 0.01, -0.16]));
  cabeca.add(peca(new THREE.TorusGeometry(0.17, 0.018, 4, 12, Math.PI), mat(p.fone), [0, 0.02, 0], [0, Math.PI / 2, 0]));
  cabeca.add(peca(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 8), mat(p.fone), [-0.18, 0, 0], [0, 0, Math.PI / 2]));
  cabeca.add(peca(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 8), mat(p.fone), [0.18, 0, 0], [0, 0, Math.PI / 2]));
  cabeca.add(peca(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4), mat(p.fone), [-0.12, -0.08, -0.1], [1.0, 0.5, 0]));
  cabeca.position.set(0, 1.27, 0);
  cabeca.name = 'cabeca';
  g.add(cabeca);
  g.userData.cabeca = cabeca;
  return g;
}

/**
 * Cadeira de rodinhas exagerada; o encosto fica em +z.
 * @param {(c: string) => THREE.Material} mat @param {Paleta} cor @param {string} estofado
 */
function montarCadeira(mat, cor, estofado) {
  const cadeira = new THREE.Group();
  cadeira.add(peca(caixa(0.56, 0.11, 0.52, 0.05), mat(estofado), [0, 0.5, 0]));
  cadeira.add(peca(caixa(0.54, 0.62, 0.1, 0.05), mat(estofado), [0, 0.88, 0.26], [-0.12, 0, 0]));
  cadeira.add(peca(new THREE.CylinderGeometry(0.035, 0.035, 0.38, 6), mat(cor.metal), [0, 0.27, 0]));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    cadeira.add(peca(new THREE.BoxGeometry(0.32, 0.04, 0.05), mat(cor.metal), [Math.cos(a) * 0.15, 0.08, Math.sin(a) * 0.15], [0, -a, 0]));
    cadeira.add(peca(new THREE.SphereGeometry(0.045, 6, 4), mat(cor.texto), [Math.cos(a) * 0.3, 0.045, Math.sin(a) * 0.3]));
  }
  return cadeira;
}

/**
 * Mesa simples com tampo na altura 0,78.
 * @param {(c: string) => THREE.Material} mat @param {Paleta} cor @param {number} largura @param {number} prof
 */
function montarMesa(mat, cor, largura, prof) {
  const mesa = new THREE.Group();
  mesa.add(peca(caixa(largura, 0.06, prof, 0.025), mat(cor.mesa), [0, 0.75, 0]));
  const x = largura / 2 - 0.08;
  const z = prof / 2 - 0.08;
  for (const [a, b] of [
    [-x, -z],
    [x, -z],
    [-x, z],
    [x, z]
  ])
    mesa.add(peca(new THREE.CylinderGeometry(0.04, 0.03, 0.72, 6), mat(cor.pernas), [a, 0.36, b]));
  mesa.add(peca(new THREE.BoxGeometry(largura - 0.2, 0.4, 0.03), mat(cor.mesa), [0, 0.5, -z]));
  return mesa;
}

/**
 * Estação de um colega: mesa, monitor de tubo, cadeira e a pessoa. Olha para -z do grupo.
 * @param {(c: string) => THREE.Material} mat @param {Paleta} cor
 * @param {{ pele: string, camisa: string, cabelo: string, coque?: boolean }} pessoa
 */
function montarColega(mat, cor, pessoa) {
  const g = new THREE.Group();
  g.add(montarMesa(mat, cor, 1.5, 0.8));
  const monitor = new THREE.Group();
  monitor.add(peca(caixa(0.5, 0.42, 0.36, 0.05), mat(cor.monitorClaro), [0, 0, 0]));
  monitor.add(peca(caixa(0.34, 0.28, 0.16, 0.04), mat(cor.monitorClaro), [0, 0, -0.24]));
  monitor.add(peca(new THREE.PlaneGeometry(0.4, 0.3), mat('#bfe3f2'), [0, 0.01, 0.181]));
  monitor.position.set(0, 1.03, -0.15);
  g.add(monitor);
  g.add(peca(caixa(0.44, 0.03, 0.15, 0.012), mat(cor.teclado), [0, 0.795, 0.2]));
  const cadeira = montarCadeira(mat, cor, cor.cadeira);
  cadeira.position.set(0, 0, 0.62);
  g.add(cadeira);
  const p = montarPessoa(mat, { ...pessoa, fone: cor.texto });
  p.position.set(0, 0, 0.6);
  g.add(p);
  g.userData.pessoa = p;
  return g;
}

/**
 * Dona Socorro: trinta anos de central, coque grisalho, óculos e cardigã. Olha para -z do grupo.
 * @param {(c: string) => THREE.Material} mat @param {Paleta} cor
 */
function montarSocorro(mat, cor) {
  const g = montarPessoa(mat, { pele: '#e8b48f', camisa: '#8e5aa8', cabelo: '#cfcfd6', fone: cor.texto, coque: true });
  const cabeca = /** @type {THREE.Object3D} */ (g.getObjectByName('cabeca'));
  const aro = mat('#3a2a20');
  for (const x of [-0.065, 0.065]) cabeca.add(peca(new THREE.TorusGeometry(0.04, 0.008, 4, 10), aro, [x, 0.01, -0.165]));
  cabeca.add(peca(new THREE.BoxGeometry(0.05, 0.008, 0.008), aro, [0, 0.015, -0.168]));
  // Colar de contas e gola branca
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.15 + (i / 6) * 0.7);
    g.add(peca(new THREE.SphereGeometry(0.014, 6, 4), mat('#fff8e8'), [Math.cos(a) * 0.12, 1.06 - Math.sin(a) * 0.03, -0.11 - Math.sin(a) * 0.02]));
  }
  g.add(peca(caixa(0.22, 0.05, 0.1, 0.02), mat('#ffffff'), [0, 1.08, -0.06]));
  return g;
}

/**
 * Monta a central inteira.
 * @param {Paleta} cor
 * @returns {{ grupo: THREE.Group, areas: Record<'fila' | 'chamada' | 'mapa' | 'telao' | 'jornal' | 'prancheta', Area>,
 *   enquadramentos: { mesa: Retangulo, telao: Retangulo, jornal: Retangulo & { normal: [number, number, number] }, maquete: import('./camera.js').Pose }, objetos: Record<string, THREE.Object3D>,
 *   mostrar: { ar: (estado: 'ligado' | 'maximo' | 'quebrado') => void, relogio: (hora: string, dia: string) => void, goteira: (sim: boolean) => void } }}
 */
export function montarSala(cor) {
  const mat = criarMateriais();
  const sala = new THREE.Group();
  /** @type {Record<string, THREE.Object3D>} */
  const objetos = {};
  const X_ESQ = -3.6;
  const X_DIR = 3.6;
  const Z_FUNDO = -4.2;
  const Z_TRAS = 2.6;
  const ALTURA = 3.2;
  const largura = X_DIR - X_ESQ;
  const profundidade = Z_TRAS - Z_FUNDO;
  const zMeio = (Z_TRAS + Z_FUNDO) / 2;

  /**
   * Põe um objeto na sala com um nome. O nome é o do arquivo em public/modelos/ (nome.glb):
   * se o arquivo existir, ele substitui a forma feita aqui (veja modelos3d.js).
   * Uma peça solta vira um grupo na mesma posição, para o modelo poder trocar o conteúdo.
   * @param {string} nome @param {THREE.Object3D} peca @returns {THREE.Object3D}
   */
  const registrar = (nome, peca) => {
    let obj = peca;
    if (/** @type {any} */ (peca).isMesh) {
      obj = new THREE.Group();
      obj.position.copy(peca.position);
      obj.rotation.copy(peca.rotation);
      obj.scale.copy(peca.scale);
      peca.position.set(0, 0, 0);
      peca.rotation.set(0, 0, 0);
      peca.scale.set(1, 1, 1);
      obj.add(peca);
    }
    obj.name = nome;
    obj.userData.modelo = nome;
    sala.add(obj);
    objetos[nome] = obj;
    return obj;
  };
  /**
   * Parte que mostra informação do jogo (visor, placa, vento): fica mesmo quando o modelo
   * do arquivo substitui o resto do objeto.
   * @template {THREE.Object3D} T @param {T} obj @returns {T}
   */
  const dinamico = (obj) => {
    obj.userData.dinamico = true;
    return obj;
  };

  // --- Chão e paredes (planos de um lado só, virados para dentro)
  const estrutura = new THREE.Group();
  estrutura.add(peca(new THREE.BoxGeometry(largura, 0.1, profundidade), mat(cor.piso), [0, -0.05, zMeio]));
  for (let i = 0; i < 6; i++)
    estrutura.add(peca(new THREE.BoxGeometry(largura, 0.004, 0.02), mat(cor.rodape), [0, 0.002, Z_FUNDO + 0.6 + i * 1.1]));
  const parede = (l, pos, rotY, c) => estrutura.add(peca(new THREE.PlaneGeometry(l, ALTURA), mat(c), pos, [0, rotY, 0]));
  parede(largura, [0, ALTURA / 2, Z_FUNDO], 0, cor.parede);
  parede(largura, [0, ALTURA / 2, Z_TRAS], Math.PI, cor.parede);
  parede(profundidade, [X_ESQ, ALTURA / 2, zMeio], Math.PI / 2, cor.paredeLateral);
  parede(profundidade, [X_DIR, ALTURA / 2, zMeio], -Math.PI / 2, cor.paredeLateral);
  estrutura.add(peca(new THREE.BoxGeometry(largura, 0.14, 0.03), mat(cor.rodape), [0, 0.07, Z_FUNDO + 0.015]));
  estrutura.add(peca(new THREE.BoxGeometry(0.03, 0.14, profundidade), mat(cor.rodape), [X_ESQ + 0.015, 0.07, zMeio]));
  estrutura.add(peca(new THREE.BoxGeometry(0.03, 0.14, profundidade), mat(cor.rodape), [X_DIR - 0.015, 0.07, zMeio]));
  registrar('estrutura', estrutura);
  registrar('tapete', peca(new THREE.CylinderGeometry(1.4, 1.4, 0.02, 10), mat(cor.tapete), [0, 0.01, 1.7]));

  // --- Janelas na parede da direita: pôr do sol, mar e coqueiros
  [
    [-2.55, true],
    [-0.35, false]
  ].forEach(([z, variante], i) => {
    const janela = new THREE.Group();
    janela.add(peca(new THREE.PlaneGeometry(1.5, 1.15), new THREE.MeshBasicMaterial({ map: texturaDaJanela(cor, variante) }), [0, 0, 0.005]));
    const borda = mat(cor.moldura);
    janela.add(peca(caixa(1.66, 0.09, 0.1), borda, [0, 0.62, 0.03]));
    janela.add(peca(caixa(1.72, 0.1, 0.22), borda, [0, -0.62, 0.08]));
    janela.add(peca(caixa(0.09, 1.3, 0.1), borda, [-0.79, 0, 0.03]));
    janela.add(peca(caixa(0.09, 1.3, 0.1), borda, [0.79, 0, 0.03]));
    janela.add(peca(new THREE.BoxGeometry(0.04, 1.15, 0.04), borda, [0, 0, 0.03]));
    janela.position.set(X_DIR - 0.01, 1.75, /** @type {number} */ (z));
    janela.rotation.y = -Math.PI / 2;
    registrar(`janela_${i + 1}`, janela);
  });

  // --- Telão do Jornal Ameno na parede do fundo
  const telaoLargura = TELAO.largura * TELAO.escala;
  const telaoAltura = TELAO.altura * TELAO.escala;
  const telaoCentro = /** @type {[number, number, number]} */ ([0.3, 1.85, Z_FUNDO + 0.08]);
  const telao = new THREE.Group();
  telao.add(peca(caixa(telaoLargura + 0.16, telaoAltura + 0.16, 0.1, 0.04), mat(cor.monitor), [0, 0, -0.04]));
  telao.add(
    peca(
      new THREE.PlaneGeometry(telaoLargura, telaoAltura),
      new THREE.MeshBasicMaterial({
        map: texturaDesenhada(512, 304, (ctx) => {
          ctx.fillStyle = '#1f2a44';
          ctx.fillRect(0, 0, 512, 304);
          ctx.fillStyle = cor.alerta;
          ctx.fillRect(0, 236, 512, 40);
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.font = 'bold 54px system-ui, sans-serif';
          ctx.fillText('JORNAL AMENO', 256, 132);
          ctx.font = 'bold 20px system-ui, sans-serif';
          ctx.fillText('O TEMPO EM PORTO AMENO  •  AO VIVO', 256, 264);
          ctx.fillStyle = '#ffd36e';
          ctx.beginPath();
          ctx.arc(256, 52, 22, 0, Math.PI * 2);
          ctx.fill();
        })
      }),
      [0, 0, 0.012]
    )
  );
  telao.position.set(...telaoCentro);
  registrar('telao', telao);

  // --- Ar-condicionado: o estado do dia aparece nele (ligado, no máximo ou quebrado, com placa)
  const ar = new THREE.Group();
  ar.add(peca(caixa(0.9, 0.3, 0.26, 0.05), mat(cor.monitorClaro), [0, 0, 0]));
  for (let i = 0; i < 4; i++) ar.add(peca(new THREE.BoxGeometry(0.78, 0.015, 0.02), mat(cor.metal), [0, -0.1 + i * 0.03, 0.13]));
  const luzAr = new THREE.MeshBasicMaterial({ color: '#3ecf6a' });
  ar.add(dinamico(peca(new THREE.SphereGeometry(0.022, 6, 4), luzAr, [0.39, 0.09, 0.13])));
  const visorAr = texturaDesenhada(160, 64, () => {});
  ar.add(dinamico(peca(new THREE.PlaneGeometry(0.2, 0.08), new THREE.MeshBasicMaterial({ map: visorAr }), [0.24, 0.07, 0.131])));
  const ventoAr = dinamico(new THREE.Group());
  const materialVento = new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.7 });
  for (let i = 0; i < 5; i++) ventoAr.add(peca(caixa(0.025, 0.34, 0.012, 0.006), materialVento, [-0.32 + i * 0.16, -0.33, 0.22], [0.55, 0, 0]));
  ar.add(ventoAr);
  const quebrado = dinamico(new THREE.Group());
  const placaAr = quadro(
    0.5,
    0.2,
    texturaDesenhada(256, 100, (ctx) => {
      ctx.fillStyle = '#fff7c2';
      ctx.fillRect(0, 0, 256, 100);
      ctx.strokeStyle = cor.alerta;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 248, 92);
      ctx.fillStyle = cor.alerta;
      ctx.textAlign = 'center';
      ctx.font = 'bold 46px system-ui, sans-serif';
      ctx.fillText('QUEBRADO', 128, 66);
    })
  );
  placaAr.position.set(-0.08, -0.26, 0.14);
  placaAr.rotation.z = 0.1;
  quebrado.add(placaAr);
  quebrado.add(peca(new THREE.BoxGeometry(0.008, 0.12, 0.008), mat(cor.texto), [-0.22, -0.13, 0.14], [0, 0, 0.5]));
  quebrado.add(peca(new THREE.BoxGeometry(0.008, 0.12, 0.008), mat(cor.texto), [0.08, -0.13, 0.14], [0, 0, -0.4]));
  ar.add(quebrado);
  ar.position.set(2.25, 2.55, Z_FUNDO + 0.14);
  registrar('ar_condicionado', ar);

  let arAtual = '';
  /** @param {'ligado' | 'maximo' | 'quebrado'} estadoAr */
  const mostrarAr = (estadoAr) => {
    if (estadoAr === arAtual) return;
    arAtual = estadoAr;
    const ligado = estadoAr !== 'quebrado';
    quebrado.visible = !ligado;
    ventoAr.visible = ligado;
    ventoAr.scale.y = estadoAr === 'maximo' ? 1.5 : 1;
    luzAr.color.set(ligado ? (estadoAr === 'maximo' ? '#ffb020' : '#3ecf6a') : cor.alerta);
    const ctx = /** @type {CanvasRenderingContext2D} */ (visorAr.image.getContext('2d'));
    ctx.fillStyle = '#1d2b22';
    ctx.fillRect(0, 0, 160, 64);
    ctx.fillStyle = ligado ? '#9dffb0' : '#ff8a7a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px ui-monospace, monospace';
    ctx.fillText({ ligado: '22°C', maximo: '16 MÁX', quebrado: 'ERRO' }[estadoAr] ?? '', 80, 45);
    visorAr.needsUpdate = true;
  };

  // --- Goteira com balde (dia 5)
  const goteira = new THREE.Group();
  goteira.add(peca(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 8, 1, true), mat(cor.luminaria), [0, 0.15, 0]));
  goteira.add(peca(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 8), mat('#6aa7d8'), [0, 0.22, 0]));
  goteira.add(peca(new THREE.TorusGeometry(0.15, 0.01, 4, 10, Math.PI), mat(cor.metal), [0, 0.34, 0]));
  goteira.add(peca(new THREE.CylinderGeometry(0.45, 0.45, 0.005, 10), new THREE.MeshBasicMaterial({ color: '#8fc3e6', transparent: true, opacity: 0.6 }), [0.15, 0.004, 0.1]));
  for (const y of [1.2, 2.1]) goteira.add(peca(new THREE.SphereGeometry(0.03, 6, 4), mat('#6aa7d8'), [0, y, 0]));
  goteira.position.set(1.75, 0, 2.05);
  goteira.visible = false;
  registrar('goteira', goteira);

  // --- Cartaz "Dias sem colapso: 0"
  const cartaz = quadro(
    0.55,
    0.68,
    texturaDesenhada(256, 320, (ctx) => {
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
    })
  );
  cartaz.position.set(-3.1, 2.4, Z_FUNDO + 0.01);
  cartaz.rotation.z = -0.04;
  const cartazObj = registrar('cartaz', cartaz);

  // --- Relógio digital da central, na parede do fundo: hora do expediente e dia
  const relogio = new THREE.Group();
  relogio.add(peca(caixa(1.16, 0.6, 0.08, 0.03), mat(cor.monitor), [0, 0, 0]));
  const visorRelogio = texturaDesenhada(512, 256, () => {});
  relogio.add(dinamico(peca(new THREE.PlaneGeometry(1.06, 0.5), new THREE.MeshBasicMaterial({ map: visorRelogio }), [0, 0, 0.041])));
  relogio.position.set(-2.0, 2.3, Z_FUNDO + 0.05);
  registrar('relogio', relogio);

  /** @param {string} hora @param {string} textoDia */
  const mostrarRelogio = (hora, textoDia) => {
    const ctx = /** @type {CanvasRenderingContext2D} */ (visorRelogio.image.getContext('2d'));
    ctx.fillStyle = '#16121c';
    ctx.fillRect(0, 0, 512, 256);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 150px ui-monospace, "Courier New", monospace';
    ctx.fillText(hora, 256, 160);
    ctx.fillStyle = '#ffd9a0';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(textoDia, 256, 228);
    visorRelogio.needsUpdate = true;
  };

  // --- Quadro de cortiça com o mapa, na parede da esquerda
  const cortica = new THREE.Group();
  cortica.add(peca(caixa(1.3, 0.9, 0.05, 0.015), mat(cor.cortica), [0, 0, 0]));
  cortica.add(
    peca(
      new THREE.PlaneGeometry(1.06, 0.7),
      new THREE.MeshLambertMaterial({
        map: texturaDesenhada(512, 340, (ctx) => {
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
        })
      }),
      [0, 0, 0.027]
    )
  );
  [
    [-0.32, 0.18, cor.alerta],
    [0.25, 0.12, cor.cadeira],
    [0.1, -0.2, cor.luminaria]
  ].forEach(([x, y, c]) => cortica.add(peca(new THREE.SphereGeometry(0.03, 6, 4), mat(/** @type {string} */ (c)), [/** @type {number} */ (x), /** @type {number} */ (y), 0.05])));
  cortica.position.set(X_DIR - 0.03, 1.65, 1.35); // parede da direita, ao lado da mesa do operador
  cortica.rotation.y = -Math.PI / 2;
  registrar('quadro_cortica', cortica);

  // --- Bebedouro e um colega em pé, de caneca na mão
  const bebedouro = new THREE.Group();
  bebedouro.add(peca(caixa(0.36, 0.9, 0.36, 0.04), mat(cor.monitorClaro), [0, 0.45, 0]));
  bebedouro.add(peca(new THREE.CylinderGeometry(0.15, 0.15, 0.42, 8), new THREE.MeshLambertMaterial({ color: '#8fd0f0', transparent: true, opacity: 0.75, flatShading: true }), [0, 1.12, 0]));
  bebedouro.position.set(X_ESQ + 0.35, 0, -3.5);
  registrar('bebedouro', bebedouro);
  const emPe = new THREE.Group();
  emPe.add(peca(new THREE.CapsuleGeometry(0.07, 0.8, 2, 6), mat('#4a5568'), [-0.09, 0.55, 0]));
  emPe.add(peca(new THREE.CapsuleGeometry(0.07, 0.8, 2, 6), mat('#4a5568'), [0.09, 0.55, 0]));
  const sentado = montarPessoa(mat, { pele: cor.pele2, camisa: cor.camisa3, cabelo: cor.cabelo, fone: cor.texto });
  sentado.children.forEach((c) => c !== sentado.userData.cabeca && c.position.y > 0.55 && c.position.y < 0.65 && (c.visible = false));
  sentado.position.y = 0.42;
  emPe.add(sentado);
  emPe.add(peca(new THREE.CylinderGeometry(0.05, 0.045, 0.1, 8), mat(cor.caneca), [0.22, 1.18, -0.2]));
  emPe.position.set(X_ESQ + 0.95, 0, -3.1);
  emPe.rotation.y = Math.PI * 0.8;
  registrar('colega_em_pe', emPe);

  // --- Colegas trabalhando, de frente para o operador
  const colega1 = montarColega(mat, cor, { pele: cor.pele1, camisa: cor.camisa2, cabelo: '#c25e2a', coque: true });
  colega1.position.set(-1.5, 0, -1.75);
  colega1.rotation.y = Math.PI + 0.25;
  registrar('colega_1', colega1);
  const colega2 = montarColega(mat, cor, { pele: cor.pele3, camisa: cor.camisa1, cabelo: cor.cabelo });
  colega2.position.set(1.95, 0, -2.0);
  colega2.rotation.y = Math.PI - 0.3;
  registrar('colega_2', colega2);

  // --- Plantas
  const planta = (nome, x, z, escala) => {
    const g = new THREE.Group();
    g.add(peca(new THREE.CylinderGeometry(0.24, 0.18, 0.4, 7), mat(cor.vaso), [0, 0.2, 0]));
    [
      [0, 0.68, 0, 0.3],
      [-0.17, 0.92, 0.06, 0.22],
      [0.16, 0.95, -0.04, 0.2],
      [0.02, 1.15, 0.02, 0.17]
    ].forEach(([a, b, c, r]) => g.add(peca(new THREE.IcosahedronGeometry(r, 0), mat(cor.folhas), [a, b, c], [a * 3, b, c * 3])));
    g.position.set(x, 0, z);
    g.scale.setScalar(escala);
    return registrar(nome, g);
  };
  planta('planta_1', X_DIR - 0.45, -1.45, 1.1);
  planta('planta_2', X_ESQ + 0.4, 0.85, 0.9);

  // =============== Mesa do operador ===============
  const Z_MESA = 1.3;
  const mesa = montarMesa(mat, cor, 2.3, 0.9);
  mesa.position.set(0, 0, Z_MESA);
  registrar('mesa_operador', mesa);
  const TOPO = 0.78;

  // Monitores com a interface: esquerda = Colapso e fila, meio = chamada, direita = mapa e frota.
  const BORDA = 0.026;
  const FOLGA = 0.014;
  const ANGULO = (32 * Math.PI) / 180;
  const Z_TELA = 1.08; // face da tela do meio
  const metros = (/** @type {keyof typeof MONITORES} */ b) => ({
    w: MONITORES[b].largura * ESCALA_MONITOR,
    h: MONITORES[b].altura * ESCALA_MONITOR
  });
  const meio = metros('chamada');
  const esq = metros('fila');
  const dir = metros('mapa');
  const yTelas = 0.9 + meio.h / 2; // as três telas centradas na mesma altura
  /** @type {Record<string, Area>} */
  const areas = {};

  /**
   * Monitor fininho com a tela na frente (z local 0 = face da tela).
   * @param {'fila' | 'chamada' | 'mapa'} bloco @param {[number, number, number]} centro @param {number} rotY
   * @param {'lista' | 'chamada' | 'mapa'} tipo
   */
  const monitor = (bloco, centro, rotY, tipo) => {
    const { w, h } = metros(bloco);
    const g = new THREE.Group();
    g.add(peca(caixa(w + BORDA * 2, h + BORDA * 2, 0.045, 0.018), mat(cor.monitor), [0, 0, -0.024]));
    g.add(peca(caixa(w * 0.55, h * 0.5, 0.08, 0.03), mat(cor.monitor), [0, 0, -0.08]));
    g.add(peca(new THREE.SphereGeometry(0.008, 6, 4), mat('#3ecf6a'), [w / 2 - 0.01, -h / 2 - BORDA / 2, 0.001]));
    g.add(peca(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texturaDeTela(cor, tipo) }), [0, 0, 0.001]));
    // Pé do monitor até a mesa (no mesmo objeto: a origem é o centro da tela)
    const altura = centro[1] - h / 2 - TOPO;
    g.add(peca(new THREE.CylinderGeometry(0.025, 0.03, altura, 6), mat(cor.monitor), [0, TOPO - centro[1] + altura / 2, -0.1]));
    g.add(peca(caixa(0.22, 0.02, 0.16, 0.01), mat(cor.monitor), [0, TOPO - centro[1] + 0.01, -0.1]));
    g.position.set(...centro);
    g.rotation.y = rotY;
    registrar(`monitor_${bloco}`, g);
    areas[bloco] = {
      posicao: [centro[0] + Math.sin(rotY) * 0.002, centro[1], centro[2] + Math.cos(rotY) * 0.002],
      rotacaoY: rotY,
      largura: MONITORES[bloco].largura,
      altura: MONITORES[bloco].altura,
      escala: ESCALA_MONITOR
    };
  };

  const dobra = meio.w / 2 + BORDA + FOLGA; // onde os monitores das pontas encostam no do meio
  monitor('chamada', [0, yTelas, Z_TELA], 0, 'chamada');
  const meiaEsq = esq.w / 2 + BORDA;
  monitor('fila', [-dobra - meiaEsq * Math.cos(ANGULO), yTelas, Z_TELA + meiaEsq * Math.sin(ANGULO)], ANGULO, 'lista');
  const meiaDir = dir.w / 2 + BORDA;
  monitor('mapa', [dobra + meiaDir * Math.cos(ANGULO), yTelas, Z_TELA + meiaDir * Math.sin(ANGULO)], -ANGULO, 'mapa');

  areas.telao = {
    posicao: [telaoCentro[0], telaoCentro[1], telaoCentro[2] + 0.014],
    rotacaoY: 0,
    largura: TELAO.largura,
    altura: TELAO.altura,
    escala: TELAO.escala
  };

  // Teclado, mouse, telefone, caneca, headset, luminária, plaquinha, ventilador nos livros
  const zFrente = Z_MESA + 0.25;
  const teclado = new THREE.Group();
  teclado.add(peca(caixa(0.5, 0.035, 0.17, 0.014), mat(cor.teclado), [0, 0, 0]));
  const tecla = new THREE.BoxGeometry(0.034, 0.018, 0.034);
  for (let l = 0; l < 3; l++) for (let c = 0; c < 11; c++) teclado.add(peca(tecla, mat(cor.monitorClaro), [-0.21 + c * 0.042, 0.022, -0.048 + l * 0.048]));
  teclado.position.set(0, TOPO + 0.02, zFrente);
  teclado.rotation.x = 0.06;
  registrar('teclado', teclado);
  registrar('mouse', peca(caixa(0.07, 0.035, 0.11, 0.03), mat(cor.teclado), [0.62, TOPO + 0.018, zFrente + 0.04]));

  const telefone = new THREE.Group();
  telefone.add(peca(caixa(0.26, 0.1, 0.22, 0.04), mat(cor.telefone), [0, 0, 0]));
  const fone = new THREE.Group();
  fone.add(peca(new THREE.CapsuleGeometry(0.035, 0.2, 2, 6), mat(cor.telefone), [0, 0, 0], [0, 0, Math.PI / 2]));
  fone.add(peca(new THREE.SphereGeometry(0.055, 6, 4), mat(cor.telefone), [-0.13, -0.02, 0]));
  fone.add(peca(new THREE.SphereGeometry(0.055, 6, 4), mat(cor.telefone), [0.13, -0.02, 0]));
  fone.position.set(0, 0.09, 0);
  telefone.add(fone);
  telefone.add(peca(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 8), mat(cor.cartaz), [0, 0.052, 0.07]));
  telefone.position.set(0.44, TOPO + 0.04, Z_MESA + 0.02); // embaixo dos monitores, à vista de quem está na cadeira
  telefone.rotation.y = -0.3;
  telefone.scale.setScalar(0.7);
  registrar('telefone', telefone);

  const caneca = new THREE.Group();
  caneca.add(peca(new THREE.CylinderGeometry(0.055, 0.05, 0.12, 8), mat(cor.caneca), [0, 0, 0]));
  caneca.add(peca(new THREE.TorusGeometry(0.032, 0.011, 4, 8), mat(cor.caneca), [0.06, 0, 0]));
  caneca.add(peca(new THREE.CylinderGeometry(0.047, 0.047, 0.005, 8), mat('#5b3a29'), [0, 0.05, 0]));
  caneca.position.set(-0.5, TOPO + 0.06, zFrente + 0.05);
  registrar('caneca', caneca);

  const headset = new THREE.Group();
  headset.add(peca(new THREE.TorusGeometry(0.09, 0.014, 4, 10, Math.PI), mat(cor.texto), [0, 0, 0]));
  headset.add(peca(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 8), mat(cor.texto), [-0.09, -0.01, 0], [0, 0, Math.PI / 2]));
  headset.add(peca(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 8), mat(cor.texto), [0.09, -0.01, 0], [0, 0, Math.PI / 2]));
  headset.position.set(0.86, TOPO + 0.03, zFrente + 0.04);
  headset.rotation.set(-Math.PI / 2, 0, 0.4);
  registrar('headset', headset);

  const plaquinha = new THREE.Group();
  plaquinha.add(peca(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 3), mat(cor.pernas), [0, 0, 0], [0, 0, Math.PI / 2]));
  const textoPlaca = quadro(
    0.28,
    0.06,
    texturaDesenhada(280, 60, (ctx) => {
      ctx.fillStyle = '#f7e7b4';
      ctx.fillRect(0, 0, 280, 60);
      ctx.fillStyle = cor.texto;
      ctx.textAlign = 'center';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillText('OPERADOR 04', 140, 41);
    })
  );
  textoPlaca.position.set(0, 0.012, 0.022);
  textoPlaca.rotation.x = -0.52;
  plaquinha.add(textoPlaca);
  plaquinha.position.set(-0.82, TOPO + 0.025, zFrente + 0.12);
  plaquinha.rotation.y = 0.25;
  registrar('plaquinha', plaquinha);

  const luminaria = new THREE.Group();
  luminaria.add(peca(new THREE.CylinderGeometry(0.09, 0.11, 0.04, 8), mat(cor.luminaria), [0, 0, 0]));
  luminaria.add(peca(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6), mat(cor.luminaria), [0.04, 0.2, 0], [0, 0, -0.25]));
  luminaria.add(peca(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 6), mat(cor.luminaria), [0.03, 0.47, 0.07], [0.9, 0, 0.3]));
  luminaria.add(peca(new THREE.ConeGeometry(0.1, 0.15, 8, 1, true), mat(cor.luminaria), [-0.02, 0.56, 0.2], [2.3, 0, 0.3]));
  luminaria.position.set(-1.0, TOPO + 0.02, Z_MESA - 0.05);
  luminaria.rotation.y = Math.PI * 0.85;
  registrar('luminaria', luminaria);

  const livros = new THREE.Group();
  [cor.livro1, cor.livro2, cor.livro3].forEach((c, i) => livros.add(peca(caixa(0.3 - i * 0.03, 0.05, 0.22, 0.01), mat(c), [0, 0.025 + i * 0.05, 0], [0, i * 0.15, 0])));
  const ventilador = new THREE.Group();
  ventilador.add(peca(new THREE.CylinderGeometry(0.08, 0.1, 0.03, 8), mat(cor.monitorClaro), [0, 0.015, 0]));
  ventilador.add(peca(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6), mat(cor.monitorClaro), [0, 0.12, 0]));
  const cabecaVentilador = new THREE.Group();
  cabecaVentilador.add(peca(new THREE.TorusGeometry(0.13, 0.008, 4, 14), mat(cor.metal), [0, 0, 0]));
  cabecaVentilador.add(peca(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 8), mat(cor.monitorClaro), [0, 0, -0.03], [Math.PI / 2, 0, 0]));
  const helice = new THREE.Group();
  helice.name = 'helice'; // o marco V2 gira este nó (num modelo novo, use o mesmo nome)
  for (let i = 0; i < 3; i++) helice.add(peca(caixa(0.05, 0.11, 0.01, 0.01), mat(cor.luminaria), [Math.sin((i / 3) * Math.PI * 2) * 0.06, Math.cos((i / 3) * Math.PI * 2) * 0.06, 0], [0, 0.3, -(i / 3) * Math.PI * 2]));
  cabecaVentilador.add(helice);
  cabecaVentilador.position.set(0, 0.32, 0);
  ventilador.add(cabecaVentilador);
  ventilador.position.set(0, 0.15, 0);
  livros.add(ventilador);
  livros.position.set(0.98, TOPO, Z_MESA - 0.05);
  livros.rotation.y = -0.6;
  registrar('ventilador', livros);

  const papeis = new THREE.Group();
  for (let i = 0; i < 4; i++) papeis.add(peca(new THREE.BoxGeometry(0.21, 0.012, 0.29), mat(cor.cartaz), [0, i * 0.014, 0], [0, i * 0.13 - 0.2, 0]));
  papeis.position.set(-0.92, TOPO + 0.006, zFrente + 0.02);
  registrar('papeis', papeis);

  // Cadeira vazia do operador (é o lugar do jogador)
  const cadeira = montarCadeira(mat, cor, cor.cadeira);
  cadeira.position.set(0.1, 0, 2.1);
  cadeira.rotation.y = 0.2;
  registrar('cadeira_operador', cadeira);

  registrar('lixeira', peca(new THREE.CylinderGeometry(0.17, 0.13, 0.36, 7, 1, true), mat(cor.metal), [-1.35, 0.18, 1.9]));



  // =============== Dona Socorro, o jornal impresso e o canto da maquete (marco V3) ===============
  // Mesa da Dona Socorro, à esquerda do operador, virada para ele
  const mesaSocorro = new THREE.Group();
  mesaSocorro.add(montarMesa(mat, cor, 1.4, 0.75));
  const monitorSocorro = new THREE.Group();
  monitorSocorro.add(peca(caixa(0.46, 0.38, 0.34, 0.05), mat(cor.monitorClaro), [0, 0, 0]));
  monitorSocorro.add(peca(caixa(0.3, 0.26, 0.15, 0.04), mat(cor.monitorClaro), [0, 0, -0.22]));
  monitorSocorro.add(peca(new THREE.PlaneGeometry(0.36, 0.27), mat('#bfe3f2'), [0, 0.01, 0.171]));
  monitorSocorro.position.set(0.25, 1.0, -0.12);
  mesaSocorro.add(monitorSocorro);
  mesaSocorro.add(peca(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 8), mat('#e8664a'), [-0.4, 0.835, 0.12]));
  mesaSocorro.add(peca(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 7), mat(cor.vaso), [-0.55, 0.83, -0.2]));
  mesaSocorro.add(peca(new THREE.IcosahedronGeometry(0.09, 0), mat(cor.folhas), [-0.55, 0.95, -0.2]));
  const placaSupervisora = quadro(
    0.3,
    0.06,
    texturaDesenhada(300, 60, (ctx) => {
      ctx.fillStyle = '#f7e7b4';
      ctx.fillRect(0, 0, 300, 60);
      ctx.fillStyle = cor.texto;
      ctx.textAlign = 'center';
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.fillText('SUPERVISORA', 150, 40);
    })
  );
  placaSupervisora.position.set(-0.1, 0.83, 0.33);
  placaSupervisora.rotation.x = -0.5;
  mesaSocorro.add(placaSupervisora);
  const cadeiraSocorro = montarCadeira(mat, cor, '#8e5aa8');
  cadeiraSocorro.position.set(0, 0, 0.62);
  mesaSocorro.add(cadeiraSocorro);
  mesaSocorro.position.set(-2.35, 0, 1.75);
  mesaSocorro.rotation.y = -Math.PI / 2;
  registrar('mesa_socorro', mesaSocorro);
  const socorro = montarSocorro(mat, cor);
  socorro.position.set(-2.95, 0, 1.75);
  socorro.rotation.y = -Math.PI / 2;
  registrar('socorro', socorro);

  // Jornal da manhã impresso, apoiado no monitor do meio (só aparece na tela do jornal)
  const centroJornal = new THREE.Vector3(0, 1.0, 1.4);
  const olhoNaMesa = new THREE.Vector3(0, 1.62, 2.2);
  const jornalImpresso = new THREE.Group();
  jornalImpresso.add(peca(new THREE.BoxGeometry(JORNAL.largura * JORNAL.escala + 0.03, JORNAL.altura * JORNAL.escala + 0.03, 0.006), mat(cor.cartaz), [0, 0, -0.004]));
  jornalImpresso.position.copy(centroJornal);
  jornalImpresso.lookAt(olhoNaMesa);
  jornalImpresso.visible = false;
  jornalImpresso.name = 'jornal_impresso';
  sala.add(jornalImpresso);
  const normalJornal = olhoNaMesa.clone().sub(centroJornal).normalize();
  areas.jornal = {
    posicao: /** @type {[number, number, number]} */ (centroJornal.clone().addScaledVector(normalJornal, 0.002).toArray()),
    rotacaoY: 0,
    rotacao: /** @type {[number, number, number]} */ ([jornalImpresso.rotation.x, jornalImpresso.rotation.y, jornalImpresso.rotation.z]),
    largura: JORNAL.largura,
    altura: JORNAL.altura,
    escala: JORNAL.escala
  };

  // Canto da maquete: mesa comprida perto da parede da esquerda e um cavalete com a prancheta.
  // A câmera olha para -x; a prancheta fica à esquerda da tela e a maquete à direita.
  const cameraMaquete = { posicao: /** @type {[number, number, number]} */ ([-1.0, 1.55, 0.2]), alvo: /** @type {[number, number, number]} */ ([-2.9, 0.95, 0.2]) };
  const mesaMaquete = montarMesa(mat, cor, 1.5, 0.8);
  mesaMaquete.position.set(-2.85, 0, -0.35);
  mesaMaquete.rotation.y = Math.PI / 2;
  registrar('mesa_maquete', mesaMaquete);

  const frente = new THREE.Vector3(...cameraMaquete.alvo).sub(new THREE.Vector3(...cameraMaquete.posicao)).normalize();
  const direita = new THREE.Vector3().crossVectors(frente, new THREE.Vector3(0, 1, 0)).normalize();
  const olhoMaquete = new THREE.Vector3(...cameraMaquete.posicao);
  const centroPrancheta = olhoMaquete.clone().addScaledVector(frente, 1.08).addScaledVector(direita, -0.34).add(new THREE.Vector3(0, 0.02, 0));
  const wP = PRANCHETA.largura * PRANCHETA.escala;
  const hP = PRANCHETA.altura * PRANCHETA.escala;
  const cavalete = new THREE.Group();
  cavalete.add(peca(caixa(wP + 0.06, hP + 0.06, 0.03, 0.01), mat(cor.cortica), [0, 0, -0.02]));
  cavalete.add(peca(new THREE.BoxGeometry(wP + 0.12, 0.03, 0.06), mat(cor.pernas), [0, -hP / 2 - 0.03, 0.0]));
  cavalete.position.copy(centroPrancheta);
  // Paralela à tela (de frente para quem olha, sem ficar torta na perspectiva)
  cavalete.lookAt(centroPrancheta.clone().sub(frente));
  // Pernas até o chão, no próprio objeto (a origem é o centro da prancheta)
  const alturaPernas = centroPrancheta.y;
  for (const [x, z, inc] of [
    [-wP / 2, -0.02, 0.12],
    [wP / 2, -0.02, -0.12],
    [0, -0.25, 0]
  ])
    cavalete.add(peca(new THREE.CylinderGeometry(0.015, 0.02, alturaPernas + 0.2, 5), mat(cor.pernas), [x * 0.9, -alturaPernas / 2 + 0.02, z], [z < -0.1 ? -0.35 : 0, 0, inc]));
  registrar('cavalete', cavalete);
  areas.prancheta = {
    posicao: /** @type {[number, number, number]} */ (centroPrancheta.clone().addScaledVector(frente, -0.002).toArray()),
    rotacaoY: 0,
    rotacao: /** @type {[number, number, number]} */ ([cavalete.rotation.x, cavalete.rotation.y, cavalete.rotation.z]),
    largura: PRANCHETA.largura,
    altura: PRANCHETA.altura,
    escala: PRANCHETA.escala
  };

  // A maquete de Porto Ameno (base). As obras são do jogo e entram por cima (maquete.js).
  const MAQ_L = 0.6;
  const MAQ_P = (MAQ_L * 470) / 400;
  /** Ponto do mapa do jogo (400 × 470) na maquete; +x = direita de quem olha, -z = fundo. */
  const naMaquete = (/** @type {number} */ mx, /** @type {number} */ my) => [(mx / 400 - 0.5) * MAQ_L, (my / 470 - 0.5) * MAQ_P];
  const maquete = new THREE.Group();
  maquete.add(peca(caixa(MAQ_L + 0.08, 0.04, MAQ_P + 0.08, 0.01), mat(cor.pernas), [0, 0.02, 0]));
  const lote = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ c, alto = 0.012) => {
    const [cx, cz] = naMaquete(x + w / 2, y + h / 2);
    maquete.add(peca(new THREE.BoxGeometry((w / 400) * MAQ_L, alto, (h / 470) * MAQ_P), mat(c), [cx, 0.04 + alto / 2, cz]));
  };
  lote(0, 432, 400, 38, '#6aa7d8', 0.006);
  lote(16, 16, 178, 132, '#9fcf7f');
  lote(206, 16, 178, 132, '#e8d49a');
  lote(180, 160, 204, 200, '#d6d3cf');
  lote(16, 372, 368, 60, '#f1e1b0');
  // Morro da Vista em degraus
  [0.02, 0.04, 0.06].forEach((alto, i) => lote(16 + i * 22, 176 + i * 30, 152 - i * 44, 184 - i * 60, ['#c9b79b', '#bba987', '#a99673'][i], alto));
  // Rio da Beira-Rio
  [[226, 148, 236, 230], [236, 230, 236, 300], [236, 300, 210, 372]].forEach(([x1, y1, x2, y2]) => {
    const [a, b] = naMaquete(x1, y1);
    const [c, d] = naMaquete(x2, y2);
    const seg = peca(new THREE.BoxGeometry(0.014, 0.004, Math.hypot(c - a, d - b) + 0.01), mat('#6aa7d8'), [(a + c) / 2, 0.054, (b + d) / 2]);
    seg.rotation.y = Math.atan2(c - a, d - b);
    maquete.add(seg);
  });
  // Prédios do Centro, árvores do Parque, cactos da Serra, coqueiros da Orla e a central
  [[200, 180, 0.05], [235, 200, 0.08], [270, 175, 0.06], [310, 215, 0.1], [350, 180, 0.05], [205, 280, 0.07], [280, 270, 0.05], [330, 300, 0.04]].forEach(([x, y, alto]) => {
    const [cx, cz] = naMaquete(x, y);
    maquete.add(peca(new THREE.BoxGeometry(0.025, alto, 0.025), mat(['#f1dfc2', '#b9c7d6', '#e8b48f'][Math.round(x) % 3]), [cx, 0.052 + alto / 2, cz]));
  });
  [[50, 50], [90, 100], [130, 45], [170, 120], [40, 125]].forEach(([x, y]) => {
    const [cx, cz] = naMaquete(x, y);
    maquete.add(peca(new THREE.IcosahedronGeometry(0.017, 0), mat('#2f8a3e'), [cx, 0.07, cz]));
  });
  [[230, 60], [330, 60], [370, 130]].forEach(([x, y]) => {
    const [cx, cz] = naMaquete(x, y);
    maquete.add(peca(new THREE.CylinderGeometry(0.004, 0.005, 0.03, 5), mat('#5a8a3a'), [cx, 0.068, cz]));
  });
  [[40, 395], [365, 395]].forEach(([x, y]) => {
    const [cx, cz] = naMaquete(x, y);
    maquete.add(peca(new THREE.CylinderGeometry(0.003, 0.004, 0.04, 4), mat('#6b4a2a'), [cx, 0.072, cz]));
    maquete.add(peca(new THREE.ConeGeometry(0.014, 0.01, 5), mat('#2f5a3a'), [cx, 0.095, cz]));
  });
  {
    const [cx, cz] = naMaquete(CENTRAL.x, CENTRAL.y);
    maquete.add(peca(caixa(0.04, 0.03, 0.03, 0.005), mat(cor.alerta), [cx, 0.067, cz]));
  }
  maquete.position.set(-2.85, 0.81, -0.3);
  maquete.rotation.y = Math.PI / 2; // o fundo da maquete (-z) aponta para a parede (-x)
  registrar('maquete', maquete);

  // =============== Reações ao jogo (marco V2) ===============
  // Tudo aqui é "dinâmico": continua valendo quando um modelo .glb substitui o objeto.
  const reacoes = montarReacoes();

  /** Partes da sala que mudam com o expediente, presas aos objetos registrados. */
  function montarReacoes() {
    // Céu de cada dia, por cima da vista da janela, e chuva descendo
    const chuva = texturaDeChuva();
    const materialChuva = new THREE.MeshBasicMaterial({ map: chuva, transparent: true, depthWrite: false });
    const ceus = [objetos.janela_1, objetos.janela_2].map((janela, i) => {
      const textura = texturaDesenhada(384, 300, () => {});
      const ceu = dinamico(peca(new THREE.PlaneGeometry(1.5, 1.15), new THREE.MeshBasicMaterial({ map: textura }), [0, 0, 0.007]));
      const gotas = dinamico(peca(new THREE.PlaneGeometry(1.5, 1.15), materialChuva, [0, 0, 0.009]));
      gotas.visible = false;
      janela.add(ceu, gotas);
      return { textura, gotas, variante: i === 0 };
    });

    // Post-its: um por ligação na fila, colados na borda de fora do monitor da fila (à vista de quem joga)
    const coresPostit = ['#ffe14d', '#ff8fb1', '#9be37a', '#7fd3ff'];
    const monitorFila = objetos.monitor_fila;
    const alturaFila = MONITORES.fila.altura * ESCALA_MONITOR;
    const bordaFila = -(MONITORES.fila.largura * ESCALA_MONITOR) / 2 - BORDA;
    const postits = [];
    for (let i = 0; i < 8; i++) {
      const y = alturaFila / 2 - 0.04 - i * ((alturaFila - 0.08) / 7);
      const p = dinamico(peca(new THREE.BoxGeometry(0.065, 0.065, 0.004), mat(coresPostit[i % 4]), [bordaFila - 0.018 - (i % 2) * 0.008, y, 0.004], [0, 0, Math.sin(i * 1.9) * 0.18]));
      p.visible = false;
      monitorFila.add(p);
      postits.push(p);
    }

    // Papéis se acumulando com o Colapso
    // (primeiro na frente dos monitores, onde quem joga vê; depois pelo resto da mesa)
    const pilhas = [
      [-0.22, -0.12],
      [0.2, -0.1],
      [-0.6, -0.05],
      [0.84, -0.06],
      [-0.98, 0.18],
      [1.0, 0.3]
    ].map(([x, z], i) => {
      const pilha = dinamico(new THREE.Group());
      const folhas = 3 + (i % 2) * 2;
      const [l, p] = i < 4 ? [0.15, 0.2] : [0.21, 0.29]; // na frente dos monitores, folhas menores
      for (let f = 0; f < folhas; f++) pilha.add(peca(new THREE.BoxGeometry(l, 0.012, p), mat(f % 4 === 3 ? '#fff0b3' : cor.cartaz), [Math.sin(f * 3.1) * 0.015, f * 0.013, 0], [0, Math.sin(f * 2.7 + i) * 0.35, 0]));
      pilha.position.set(x, TOPO + 0.006, z);
      pilha.visible = false;
      mesa.add(pilha);
      return pilha;
    });

    // Placa ALERTA no alto do telão e uma sirene em cima dele
    const telaoObj = objetos.telao;
    const faixa = dinamico(
      quadro(
        telaoLargura,
        0.3,
        texturaDesenhada(512, 70, (ctx) => {
          ctx.fillStyle = cor.alerta;
          ctx.fillRect(0, 0, 512, 70);
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.font = 'bold 40px system-ui, sans-serif';
          ctx.fillText('⚠ ALERTA · CENTRAL EM COLAPSO', 256, 49);
        }),
        true
      )
    );
    faixa.position.set(0, telaoAltura / 2 - 0.15, 0.016);
    faixa.visible = false;
    const luzSirene = new THREE.MeshBasicMaterial({ color: '#6b5f5f' });
    const sirene = dinamico(new THREE.Group());
    sirene.add(peca(new THREE.CylinderGeometry(0.09, 0.1, 0.05, 10), mat(cor.monitor), [0, 0, 0]));
    sirene.add(peca(new THREE.SphereGeometry(0.08, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), luzSirene, [0, 0.025, 0]));
    sirene.position.set(0, telaoAltura / 2 + 0.1, 0);
    telaoObj.add(faixa, sirene);

    // Número do cartaz "Dias sem colapso"
    const numeroCartaz = texturaDesenhada(256, 200, () => {});
    cartazObj.add(dinamico(peca(new THREE.PlaneGeometry(0.5, 0.39), new THREE.MeshLambertMaterial({ map: numeroCartaz }), [0, -0.12, 0.003])));

    // Luz do telefone
    const luzTelefone = new THREE.MeshBasicMaterial({ color: '#6b5f5f' });
    objetos.telefone.add(dinamico(peca(new THREE.SphereGeometry(0.022, 8, 6), luzTelefone, [0.1, 0.06, -0.07])));

    // Quadro de cortiça: mapa da cidade e os veículos em miniatura
    const quadroObj = objetos.quadro_cortica;
    const W = 1.06;
    const H = 0.7;
    const escalaMapa = 300 / 470;
    const noQuadro = (/** @type {{x: number, y: number}} */ p) => {
      const cx = 24 + p.x * escalaMapa;
      const cy = 20 + p.y * escalaMapa;
      return [(cx / 512 - 0.5) * W, (0.5 - cy / 340) * H];
    };
    const ORGAOS = [
      ['190', '#3f6fd8', '#ffffff', 'Polícia'],
      ['192', '#f4f4f4', '#d33', 'SAMU'],
      ['193', '#e23b3b', '#ffffff', 'Bombeiros'],
      ['199', '#f28b30', '#1d1d1d', 'Defesa Civil']
    ];
    quadroObj.add(
      dinamico(
        peca(
          new THREE.PlaneGeometry(W, H),
          new THREE.MeshLambertMaterial({
            map: texturaDesenhada(512, 340, (ctx) => {
              ctx.fillStyle = '#fbf7ee';
              ctx.fillRect(0, 0, 512, 340);
              const k = escalaMapa;
              const r = (x, y, w, h, c) => {
                ctx.fillStyle = c;
                retanguloArredondado(ctx, 24 + x * k, 20 + y * k, w * k, h * k, 10);
                ctx.fill();
              };
              r(16, 16, 178, 132, '#c9dfb2');
              r(206, 16, 178, 132, '#efe3c4');
              r(16, 176, 152, 184, '#e4ddd2');
              r(180, 160, 204, 200, '#e0e0e0');
              r(16, 372, 368, 60, '#f1e6c9');
              ctx.fillStyle = '#d8e4e8';
              ctx.fillRect(24, 20 + 432 * k, 400 * k, 38 * k);
              ctx.fillStyle = '#2b2b2b';
              ctx.font = 'bold 22px system-ui, sans-serif';
              ctx.fillText('FROTA NA RUA', 300, 46);
              ctx.font = 'bold 18px system-ui, sans-serif';
              ORGAOS.forEach(([id, fundo, , nome], i) => {
                ctx.fillStyle = fundo;
                ctx.fillRect(300, 70 + i * 34, 22, 22);
                ctx.strokeStyle = '#2b2b2b';
                ctx.strokeRect(300, 70 + i * 34, 22, 22);
                ctx.fillStyle = '#2b2b2b';
                ctx.fillText(`${id} ${nome}`, 330, 88 + i * 34);
              });
              const [cx, cy] = [24 + CENTRAL.x * k, 20 + CENTRAL.y * k];
              ctx.fillStyle = '#2b2b2b';
              ctx.fillRect(cx - 18, cy - 10, 36, 20);
              ctx.fillStyle = '#ffffff';
              ctx.font = 'bold 11px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('CENTRAL', cx, cy + 4);
            })
          }),
          [0, 0, 0.03]
        )
      )
    );
    /** @type {Record<string, THREE.Object3D[]>} */
    const miniaturas = {};
    for (const [id, fundo, letra] of ORGAOS) {
      miniaturas[id] = [0, 1, 2].map(() => {
        const m = dinamico(new THREE.Group());
        m.add(peca(caixa(0.07, 0.04, 0.03, 0.01), mat(fundo), [0, 0, 0]));
        m.add(
          peca(
            new THREE.PlaneGeometry(0.06, 0.03),
            new THREE.MeshBasicMaterial({
              map: texturaDesenhada(64, 32, (ctx) => {
                ctx.fillStyle = fundo;
                ctx.fillRect(0, 0, 64, 32);
                ctx.fillStyle = letra;
                ctx.font = 'bold 24px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(id, 32, 25);
              })
            }),
            [0, 0, 0.016]
          )
        );
        m.visible = false;
        quadroObj.add(m);
        return m;
      });
    }
    const [xCentral, yCentral] = noQuadro(CENTRAL);

    // --- Maquete: obras (do jogo), a segunda maquete do final e as placas
    /** @type {Map<string, THREE.Material>} */
    const fantasmas = new Map();
    const matFantasma = (/** @type {string} */ c) => {
      if (!fantasmas.has(c)) fantasmas.set(c, new THREE.MeshLambertMaterial({ color: c, flatShading: true, transparent: true, opacity: 0.45, depthWrite: false }));
      return /** @type {THREE.Material} */ (fantasmas.get(c));
    };
    const CHAO = 0.052;
    const CORES_ORGAO = { 190: '#3f6fd8', 192: '#f4f4f4', 193: '#e23b3b', 199: '#f28b30' };
    /** @param {import('./maquete.js').ObraNaMaquete} o */
    function criarObra(o) {
      const g = dinamico(new THREE.Group());
      const m = o.estado === 'pronta' ? mat : matFantasma;
      const pts = o.pontos.map(([x, y]) => naMaquete(x, y));
      const em = (/** @type {THREE.Object3D} */ obj, /** @type {number[]} */ [x, z], y = 0) => {
        obj.position.set(x, CHAO + y, z);
        g.add(obj);
      };
      switch (o.forma) {
        case 'arvores':
          for (const p of pts) {
            em(new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.02, 5), m('#6b4a2a')), p, 0.01);
            em(new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.04, 6), m('#3fa34d')), p, 0.038);
          }
          break;
        case 'bebedouros':
          for (const p of pts) {
            em(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.025, 6), m('#3f8fd8')), p, 0.0125);
            em(new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.012, 6), m('#ffffff')), p, 0.035);
          }
          break;
        case 'abrigo':
          em(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.035, 0.045), m('#9fd8f0')), pts[0], 0.0175);
          em(new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.02, 4), m('#ffffff')), pts[0], 0.045);
          break;
        case 'drenagem':
          for (let i = 0; i < pts.length - 1; i++) {
            const [a, b] = pts[i];
            const [c, d] = pts[i + 1];
            const canal = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.006, Math.hypot(c - a, d - b) + 0.01), m('#6f7782'));
            canal.rotation.y = Math.atan2(c - a, d - b);
            em(canal, [(a + c) / 2, (b + d) / 2], 0.004);
          }
          for (const p of pts) em(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.004, 0.018), m('#2b2b2b')), p, 0.009);
          break;
        case 'antena':
          em(new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.006, 0.11, 5), m('#7b8794')), pts[0], 0.115);
          em(new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), m('#e23b3b')), pts[0], 0.175);
          break;
        case 'bombeiros':
          em(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.04), m('#e23b3b')), pts[0], 0.0175);
          em(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.014), m('#ffffff')), [pts[0][0], pts[0][1] + 0.035], 0.006);
          break;
        case 'cisternas':
          for (const p of pts) em(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.03, 8), m('#2fa3a3')), p, 0.015);
          break;
        case 'barreira': {
          const [[a, b], [c, d]] = pts;
          const muro = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(c - a, d - b), 0.02, 0.01), m('#8a8f98'));
          em(muro, [(a + c) / 2, (b + d) / 2], 0.0);
          break;
        }
        case 'veiculo':
          em(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 0.016), m(CORES_ORGAO[/** @type {keyof typeof CORES_ORGAO} */ (o.orgao)] ?? '#ffffff')), pts[0], 0.007);
          break;
      }
      // Em obras: cone de obra ao lado. Planejada: bandeirinha. (Além da transparência.)
      const [px, pz] = pts[0];
      if (o.estado === 'em_obras') {
        em(new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.022, 6), mat('#ff8a1e')), [px + 0.03, pz], 0.011);
      } else if (o.estado === 'planejada') {
        em(new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.06, 4), mat(cor.texto)), [px + 0.03, pz], 0.03);
        em(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.002), mat('#ffe14d')), [px + 0.041, pz], 0.052);
      }
      return g;
    }

    /** Placa em pé na frente da maquete. */
    function criarPlaca() {
      const textura = texturaDesenhada(320, 64, () => {});
      const placa = dinamico(new THREE.Group());
      placa.add(peca(new THREE.PlaneGeometry(0.32, 0.064), new THREE.MeshLambertMaterial({ map: textura }), [0, 0.06, 0]));
      placa.add(peca(new THREE.CylinderGeometry(0.003, 0.003, 0.06, 4), mat(cor.texto), [0, 0.03, -0.002]));
      placa.position.set(0, 0.04, MAQ_P / 2 + 0.03);
      placa.rotation.x = -0.25;
      placa.visible = false;
      return {
        placa,
        /** @param {string} texto */
        escrever(texto) {
          const ctx = /** @type {CanvasRenderingContext2D} */ (textura.image.getContext('2d'));
          ctx.fillStyle = '#fffaf0';
          ctx.fillRect(0, 0, 320, 64);
          ctx.strokeStyle = cor.texto;
          ctx.lineWidth = 4;
          ctx.strokeRect(2, 2, 316, 60);
          ctx.fillStyle = cor.texto;
          ctx.textAlign = 'center';
          ctx.font = 'bold 26px system-ui, sans-serif';
          ctx.fillText(texto, 160, 42);
          textura.needsUpdate = true;
        }
      };
    }

    const POSICAO_MAQUETE = objetos.maquete.position.clone();
    /** @type {{ grupo: THREE.Object3D, obras: THREE.Object3D | null, chave: string, placa: ReturnType<typeof criarPlaca> }[]} */
    const maquetes = [];
    function prepararMaquetes() {
      for (const m of maquetes) m.grupo.remove(m.placa.placa);
      if (maquetes[1]) sala.remove(maquetes[1].grupo);
      maquetes.length = 0;
      const sua = objetos.maquete;
      const outra = new THREE.Group();
      for (const filho of sua.children) if (!filho.userData.dinamico) outra.add(filho.clone());
      outra.name = 'maquete_poderia';
      outra.rotation.copy(sua.rotation);
      outra.visible = false;
      sala.add(outra);
      for (const grupo of [sua, outra]) {
        const placa = criarPlaca();
        grupo.add(placa.placa);
        maquetes.push({ grupo, obras: null, chave: '', placa });
      }
    }
    prepararMaquetes();

    /** @param {number} i @param {import('./maquete.js').ObraNaMaquete[]} lista */
    function mostrarObras(i, lista) {
      const m = maquetes[i];
      const chave = JSON.stringify(lista.map((o) => [o.id, o.estado]));
      if (chave === m.chave) return;
      m.chave = chave;
      if (m.obras) m.grupo.remove(m.obras);
      m.obras = dinamico(new THREE.Group());
      for (const o of lista) m.obras.add(criarObra(o));
      m.grupo.add(m.obras);
    }

    /**
     * @param {{ modo: 'normal' | 'investimentos' | 'final', sua: import('./maquete.js').ObraNaMaquete[],
     *   outra: import('./maquete.js').ObraNaMaquete[] | null }} p
     */
    function mostrarMaquete({ modo, sua, outra }) {
      const [a, b] = maquetes;
      mostrarObras(0, sua);
      a.grupo.position.copy(POSICAO_MAQUETE);
      a.grupo.scale.setScalar(1);
      b.grupo.visible = false;
      a.placa.placa.visible = false;
      b.placa.placa.visible = false;
      if (modo === 'investimentos') {
        a.grupo.scale.setScalar(1.15);
      } else if (modo === 'final') {
        a.grupo.position.set(POSICAO_MAQUETE.x, POSICAO_MAQUETE.y, -0.06);
        a.grupo.scale.setScalar(0.7);
        b.grupo.position.set(POSICAO_MAQUETE.x, POSICAO_MAQUETE.y, -0.62);
        b.grupo.scale.setScalar(0.7);
        b.grupo.visible = true;
        mostrarObras(1, outra ?? []);
        a.placa.escrever('SUA PORTO AMENO');
        b.placa.escrever(outra ? 'A QUE PODERIA TER SIDO' : 'CALCULANDO…');
        a.placa.placa.visible = true;
        b.placa.placa.visible = true;
      }
    }

    // Partes com nome dentro dos modelos (procuradas de novo quando um .glb entra)
    /** @type {{ helice: THREE.Object3D | null, baseTelefone: number }} */
    const partes = { helice: null, baseTelefone: objetos.telefone.position.y };
    function renovar() {
      partes.helice = objetos.ventilador.getObjectByName('helice') ?? null;
      prepararMaquetes(); // a segunda maquete é cópia da primeira: copia de novo se o modelo mudou
    }
    renovar();

    let ceuAtual = '';
    let numeroAtual = -1;
    let ultimoT = 0;
    let tocandoAte = -1;
    /**
     * Aplica o estado da sala. t = segundos (relógio do navegador).
     * @param {import('./estado_sala.js').EstadoSala} e @param {number} t
     * @param {{ movimento: boolean, piscar: boolean }} o
     */
    function atualizar(e, t, o) {
      const dt = Math.min(0.1, Math.max(0, t - ultimoT));
      ultimoT = t;
      if (e.ceu !== ceuAtual) {
        ceuAtual = e.ceu;
        for (const c of ceus) {
          desenharJanela(/** @type {CanvasRenderingContext2D} */ (c.textura.image.getContext('2d')), cor, c.variante, /** @type {any} */ (e.ceu));
          c.textura.needsUpdate = true;
        }
      }
      const chovendo = e.ceu === 'chuva' || e.ceu === 'tempestade';
      for (const c of ceus) c.gotas.visible = chovendo;
      if (chovendo && o.movimento) chuva.offset.set(t * (e.ceu === 'tempestade' ? 0.45 : 0.2), t * (e.ceu === 'tempestade' ? -2.6 : -1.6));
      mostrarAr(e.ar);
      goteira.visible = e.goteira;
      if (partes.helice && e.ventilador && o.movimento) partes.helice.rotation.z -= dt * 18;
      postits.forEach((p, i) => (p.visible = i < e.postits));
      pilhas.forEach((p, i) => (p.visible = i < e.pilhasDePapel));
      faixa.visible = e.alerta;
      const brilho = e.alerta ? (o.piscar && o.movimento ? 0.6 + 0.4 * Math.sin(t * 6) : 1) : 0;
      luzSirene.color.set(e.alerta ? '#ff2a1a' : '#6b5f5f').multiplyScalar(e.alerta ? 0.6 + 0.4 * brilho : 1);
      if (e.diasSemColapso !== numeroAtual) {
        numeroAtual = e.diasSemColapso;
        const ctx = /** @type {CanvasRenderingContext2D} */ (numeroCartaz.image.getContext('2d'));
        ctx.fillStyle = cor.cartaz;
        ctx.fillRect(0, 0, 256, 200);
        ctx.fillStyle = cor.alerta;
        ctx.textAlign = 'center';
        ctx.font = 'bold 150px system-ui, sans-serif';
        ctx.fillText(String(numeroAtual), 128, 160);
        numeroCartaz.needsUpdate = true;
      }
      // Telefone: acende e pula quando chega ligação
      const tocando = t < tocandoAte;
      luzTelefone.color.set(tocando ? '#ffd23a' : '#6b5f5f');
      objetos.telefone.position.y = partes.baseTelefone + (tocando && o.movimento ? Math.abs(Math.sin(t * 28)) * 0.035 : 0);
      // Miniaturas dos veículos no quadro
      for (const lista of Object.values(miniaturas)) for (const m of lista) m.visible = false;
      /** @type {Record<string, number>} */
      const usados = {};
      for (const v of e.veiculos) {
        const lista = miniaturas[v.orgao];
        const n = usados[v.orgao] ?? 0;
        if (!lista || n >= lista.length) continue;
        usados[v.orgao] = n + 1;
        const destino = CENTROS[/** @type {keyof typeof CENTROS} */ (v.bairro)] ?? CENTRAL;
        const [xd, yd] = noQuadro(destino);
        const m = lista[n];
        m.visible = true;
        m.position.set(xCentral + (xd - xCentral) * v.progresso + n * 0.02, yCentral + (yd - yCentral) * v.progresso + n * 0.02, 0.05);
        m.rotation.z = v.voltando ? Math.PI : 0;
      }
      // Os que estão na central ficam enfileirados ao lado dela
      Object.entries(e.parados).forEach(([orgao, qtd], i) => {
        const lista = miniaturas[orgao];
        if (!lista) return;
        for (let k = 0; k < qtd; k++) {
          const n = (usados[orgao] ?? 0) + k;
          if (n >= lista.length) break;
          const m = lista[n];
          m.visible = true;
          m.rotation.z = 0;
          m.position.set(xCentral - 0.05 + k * 0.025, yCentral - 0.06 - i * 0.045, 0.05);
        }
      });
    }

    return {
      atualizar,
      renovar,
      /** @param {number} t @param {number} duracao */
      tocarTelefone: (t, duracao) => (tocandoAte = t + duracao),
      mostrarMaquete,
      /** @param {boolean} sim */
      mostrarJornal: (sim) => (jornalImpresso.visible = sim)
    };
  }

  // --- Enquadramentos: o que a câmera precisa mostrar inteiro
  const xEsq = -dobra - 2 * meiaEsq * Math.cos(ANGULO);
  const xDir = dobra + 2 * meiaDir * Math.cos(ANGULO);
  const zPontas = Z_TELA + 2 * Math.max(meiaEsq, meiaDir) * Math.sin(ANGULO);
  // Uma faixa acima dos monitores mostra a parede do fundo: relógio, telão e ar-condicionado.
  const topo = yTelas + meio.h / 2 + BORDA + 0.17;
  const base = 0.8;
  return {
    grupo: sala,
    areas: /** @type {Record<'fila' | 'chamada' | 'mapa' | 'telao' | 'jornal' | 'prancheta', Area>} */ (areas),
    enquadramentos: {
      mesa: { centro: [(xEsq + xDir) / 2, (topo + base) / 2, zPontas], largura: xDir - xEsq + 0.02, altura: topo - base },
      telao: { centro: areas.telao.posicao, largura: telaoLargura + 0.2, altura: telaoAltura + 0.2 },
      jornal: { centro: areas.jornal.posicao, largura: JORNAL.largura * JORNAL.escala + 0.04, altura: JORNAL.altura * JORNAL.escala + 0.04, normal: /** @type {[number, number, number]} */ (normalJornal.toArray()) },
      maquete: cameraMaquete
    },
    objetos,
    mostrar: { ar: mostrarAr, relogio: mostrarRelogio, goteira: (sim) => (goteira.visible = sim) },
    reacoes
  };
}
