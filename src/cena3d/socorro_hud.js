// @ts-check
// Busto 3D da Dona Socorro nos balões de fala (HUD). O modelo é o mesmo da mesa dela na sala
// (socorro.glb, se houver). Quando um balão aparece ou muda de texto, ela salta para fora do
// retrato e fala um pouquinho; com movimento reduzido, fica parada.
// As falas continuam sendo HTML do balão: o busto é só a figura no lugar das iniciais "DS".

import * as THREE from 'three';

const SELETOR = '.balao-socorro .retrato, .tutorial .retrato, .fala-socorro .retrato';
const TAMANHO = 192; // pixels do desenho (o CSS aumenta um pouco além do círculo do retrato)
const POP = 0.35; // segundos do salto
const FALA = 2.2; // segundos mexendo a cabeça

/** Sai de 0, passa um pouco de 1 e volta (efeito de mola). */
function mola(x) {
  const c = 1.9;
  const t = Math.min(1, Math.max(0, x)) - 1;
  return 1 + (c + 1) * t * t * t + c * t * t;
}

/**
 * @param {THREE.Object3D} modeloNaSala  o objeto "socorro" da sala
 * @param {{ reduzir: boolean }} opcoes
 */
export function instalarBustoDaSocorro(modeloNaSala, { reduzir }) {
  /** @type {THREE.WebGLRenderer} */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    return { renovar() {} };
  }
  renderer.setSize(TAMANHO, TAMANHO, false);
  renderer.setClearColor(0x000000, 0);
  const cena = new THREE.Scene();
  cena.add(new THREE.HemisphereLight('#fff4e6', '#8a6a52', 2.2));
  const luz = new THREE.DirectionalLight('#ffffff', 1.6);
  luz.position.set(0.6, 2, -1.5);
  cena.add(luz);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 10);
  camera.position.set(0.18, 1.3, -0.95);
  camera.lookAt(0, 1.15, 0);

  /** @type {THREE.Group} */
  let busto = new THREE.Group();
  /** @type {THREE.Object3D | null} */
  let cabeca = null;
  let baseCabeca = 0;
  function renovar() {
    cena.remove(busto);
    busto = new THREE.Group();
    // Só a pessoa, sem a posição dela na sala: ela olha para -z, para a câmera.
    for (const filho of modeloNaSala.children) if (!filho.userData.dinamico) busto.add(filho.clone());
    cena.add(busto);
    cabeca = busto.getObjectByName('cabeca') ?? null;
    baseCabeca = cabeca ? cabeca.rotation.x : 0;
    for (const r of retratos.values()) r.inicio = performance.now() / 1000;
    pedir();
  }

  /** @type {Map<Element, { canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, inicio: number, texto: string, visivel: boolean }>} */
  const retratos = new Map();

  const visivel = (/** @type {Element} */ el) => el.isConnected && el.getClientRects().length > 0 && !el.closest('[hidden]');
  const textoDoBalao = (/** @type {Element} */ el) => (el.closest('.balao-socorro, .tutorial, .fala-socorro')?.textContent ?? '').slice(0, 300);

  function varrer() {
    const agora = performance.now() / 1000;
    for (const [el, r] of retratos) if (!el.isConnected) retratos.delete(el);
    for (const el of document.querySelectorAll(SELETOR)) {
      let r = retratos.get(el);
      if (!r) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = TAMANHO;
        canvas.className = 'retrato-3d';
        canvas.setAttribute('aria-hidden', 'true');
        el.classList.add('com-busto');
        el.append(canvas);
        r = { canvas, ctx: /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d')), inicio: agora, texto: '', visivel: false };
        retratos.set(el, r);
      }
      const ver = visivel(el);
      const texto = textoDoBalao(el);
      // Apareceu agora, ou o balão trocou de fala: salta e fala de novo.
      if (ver && (!r.visivel || texto !== r.texto)) r.inicio = agora;
      r.visivel = ver;
      r.texto = texto;
    }
    pedir();
  }

  let rodando = false;
  function pedir() {
    if (rodando) return;
    rodando = true;
    requestAnimationFrame(quadro);
  }

  function quadro() {
    const agora = performance.now() / 1000;
    let animando = false;
    for (const r of retratos.values()) {
      if (!r.visivel) continue;
      const dt = agora - r.inicio;
      const escala = reduzir ? 1 : mola(dt / POP);
      busto.scale.setScalar(Math.max(0.01, escala));
      busto.rotation.y = reduzir ? 0 : Math.sin(dt * 1.3) * 0.12;
      if (cabeca) cabeca.rotation.x = baseCabeca + (!reduzir && dt < FALA ? Math.sin(dt * 14) * 0.07 : 0);
      renderer.render(cena, camera);
      r.ctx.clearRect(0, 0, TAMANHO, TAMANHO);
      r.ctx.drawImage(renderer.domElement, 0, 0);
      if (!reduzir && dt < FALA) animando = true;
    }
    rodando = false;
    if (animando) pedir();
  }

  renovar();
  window.setInterval(varrer, 250);
  return { renovar };
}
