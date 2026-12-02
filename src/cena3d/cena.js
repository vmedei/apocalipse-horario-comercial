// @ts-check
// Sala 3D da central (série V do ROADMAP). Carregada sob demanda por main.js quando há WebGL.
// É decorativa: no menu, a sala aparece atrás dos botões; nas outras telas, a câmera entra
// no monitor e a interface HTML ocupa o lugar da tela do computador.

import * as THREE from 'three';
import { montarSala, PALETA_PADRAO } from './modelos.js';
import { FOV, enquadramentoDaTela, duracaoTransicao, interpolarPose, poseDaSala, poseDoMonitor } from './camera.js';
import { reduzirMovimento } from './suporte.js';
import { estado } from '../estado.js';
import { ouvir } from '../eventos.js';

/** @typedef {import('./camera.js').Pose} Pose @typedef {import('./camera.js').Enquadramento} Enquadramento */

const QUADROS_POR_SEGUNDO = 30; // basta para o balanço lento do menu e poupa computador fraco

/** Lê uma variável CSS do <body> (as cores mudam com o dia). */
function corCSS(nome, padrao) {
  const v = getComputedStyle(document.body).getPropertyValue(nome).trim();
  return v || padrao;
}

/** Paleta da sala a partir das variáveis --sala-* de tema.css. */
function lerPaleta() {
  /** @type {any} */
  const paleta = {};
  for (const [chave, padrao] of Object.entries(PALETA_PADRAO)) {
    const nome = `--sala-${chave.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`)}`;
    paleta[chave] = corCSS(nome, padrao);
  }
  return /** @type {import('./modelos.js').Paleta} */ (paleta);
}

/**
 * Instala a sala. Devolve false se o navegador não conseguir desenhar (o jogo segue em 2D).
 */
export function instalarSala() {
  const canvas = document.createElement('canvas');
  canvas.className = 'sala-3d';
  canvas.setAttribute('aria-hidden', 'true');

  /** @type {THREE.WebGLRenderer} */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  } catch {
    return false;
  }
  document.body.prepend(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40);
  const sala = montarSala(lerPaleta());
  cena.add(sala.grupo);

  cena.add(new THREE.HemisphereLight('#fff8ec', '#a5835f', 2.1));
  const sol = new THREE.DirectionalLight('#fff0d4', 2.0);
  sol.position.set(-2.5, 4, 3.5);
  cena.add(sol);
  const contraluz = new THREE.DirectionalLight('#cfe8ff', 0.7);
  contraluz.position.set(3, 2.5, -1);
  cena.add(contraluz);

  const aplicarFundo = () => {
    cena.background = new THREE.Color(corCSS('--cor-fundo', '#f6ead6'));
  };
  aplicarFundo();

  let aspecto = 1;
  const reduzir = reduzirMovimento();
  const balanco = (t) => (reduzir ? 0 : Math.sin(t * 0.25) * 0.12);
  /** @param {Enquadramento} enq @param {number} t */
  const poseDe = (enq, t) => (enq === 'sala' ? poseDaSala(aspecto, balanco(t)) : poseDoMonitor(sala.tela, aspecto));

  /** @type {Pose} */
  let poseAtual = poseDe('sala', 0);
  /** @param {Pose} p */
  const aplicarPose = (p) => {
    poseAtual = p;
    camera.position.set(...p.posicao);
    camera.lookAt(...p.alvo);
  };

  /** @type {Enquadramento} */
  let enquadramento = enquadramentoDaTela(estado.tela);
  /** @type {{ de: Pose, para: Enquadramento, inicio: number, duracao: number } | null} */
  let transicao = null;
  let rodando = false;
  let ultimoQuadro = 0;
  let primeiroQuadro = true;

  const corpo = document.body.classList;
  corpo.add('com-3d');
  corpo.toggle('na-sala', enquadramento === 'sala');

  function redimensionar() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    aspecto = w / Math.max(1, h);
    camera.aspect = aspecto;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (!transicao) aplicarPose(poseDe(enquadramento, performance.now() / 1000));
    desenhar();
  }

  function desenhar() {
    renderer.render(cena, camera);
    if (primeiroQuadro) {
      primeiroQuadro = false;
      canvas.classList.add('pronta');
    }
  }

  /** @param {number} agoraMs */
  function quadro(agoraMs) {
    const t = agoraMs / 1000;
    if (transicao) {
      const p = transicao.duracao > 0 ? (t - transicao.inicio) / transicao.duracao : 1;
      const destino = poseDe(transicao.para, t);
      aplicarPose(interpolarPose(transicao.de, destino, p));
      if (p >= 1) terminarTransicao();
    } else if (enquadramento === 'sala') {
      if (t - ultimoQuadro < 1 / QUADROS_POR_SEGUNDO) return pedirQuadro();
      aplicarPose(poseDe('sala', t));
    }
    ultimoQuadro = t;
    desenhar();
    pedirQuadro();
  }

  /** Continua desenhando só enquanto há algo se mexendo na tela. */
  function pedirQuadro() {
    const precisa = Boolean(transicao) || (enquadramento === 'sala' && !reduzir);
    if (precisa) {
      rodando = true;
      requestAnimationFrame(quadro);
    } else {
      rodando = false;
    }
  }

  function terminarTransicao() {
    if (!transicao) return;
    const para = transicao.para;
    transicao = null;
    if (para === 'monitor') {
      // Chegou ao monitor: a interface aparece e a sala para de ser desenhada.
      corpo.remove('na-sala');
      corpo.remove('transicao-3d');
    }
  }

  /** @param {Enquadramento} novo */
  function mudarPara(novo) {
    if (novo === enquadramento && !transicao) return;
    const duracao = duracaoTransicao(reduzir);
    const agora = performance.now() / 1000;
    if (enquadramento === 'monitor' && !transicao) aplicarPose(poseDe('monitor', agora)); // volta de dentro do monitor
    enquadramento = novo;
    if (novo === 'monitor') {
      corpo.add('transicao-3d'); // esconde a interface enquanto a câmera chega
    } else {
      corpo.add('na-sala');
      corpo.remove('transicao-3d');
    }
    transicao = { de: poseAtual, para: novo, inicio: agora, duracao };
    if (duracao === 0) {
      aplicarPose(poseDe(novo, agora));
      terminarTransicao();
      desenhar();
    }
    if (!rodando) pedirQuadro();
  }

  let telaAnterior = estado.tela;
  let diaAnterior = estado.dia;
  ouvir('estado_mudou', () => {
    if (estado.dia !== diaAnterior) {
      diaAnterior = estado.dia;
      // A classe dia-N do <body> já mudou as variáveis CSS: espera um quadro e repinta o fundo.
      requestAnimationFrame(() => {
        aplicarFundo();
        if (enquadramento === 'sala' && !rodando) desenhar();
      });
    }
    if (estado.tela !== telaAnterior) {
      telaAnterior = estado.tela;
      mudarPara(enquadramentoDaTela(estado.tela));
    }
  });

  window.addEventListener('resize', redimensionar);
  redimensionar();
  pedirQuadro();
  return true;
}
