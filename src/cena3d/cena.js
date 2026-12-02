// @ts-check
// Central 3D (série V do ROADMAP). Carregada sob demanda por main.js quando há WebGL.
//
// As telas continuam sendo montadas em HTML por src/telas/. Esta camada só muda onde elas aparecem:
// - menu: por cima da vista geral da sala;
// - jogo: os blocos marcados com data-bloco vão para dentro dos monitores (CSS3DRenderer), e
//   continuam sendo HTML de verdade: dá para clicar, ler com leitor de tela e navegar por teclado;
//   relógio, dia e estado do ar-condicionado aparecem nos objetos da sala;
// - outras telas: inteiras no telão da parede do fundo;
// - falas da Dona Socorro: sempre no HUD (2D, por cima), nunca no computador ou no telão;
// - janela estreita: tudo volta para o 2D de sempre (a sala só aparece no menu).

import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { montarSala, PALETA_PADRAO } from './modelos.js';
import { FOV, duracaoTransicao, interpolarPose, arcoDoVoo, poseDaSala, poseDeFrente, ajustarAoAspecto } from './camera.js';
import { planoDaTela, cabemMonitores, textoDoRelogio } from './layout.js';
import { reduzirMovimento } from './suporte.js';
import { estado } from '../estado.js';
import { ouvir, ultimoEmitido } from '../eventos.js';
import { DIAS } from '../dados/chamadas.js';
import escritorio from '../dados/escritorio.json';
import orgaos from '../dados/orgaos.json';
import { BALANCO } from '../config/balanco.js';
import { estadoDaSala } from './estado_sala.js';
import { obrasDaMaquete } from './maquete.js';
import { instalarBustoDaSocorro } from './socorro_hud.js';
import investimentos from '../dados/investimentos.json';

/** @typedef {import('./camera.js').Pose} Pose @typedef {import('./layout.js').Enquadramento} Enquadramento */

const QUADROS_POR_SEGUNDO = 30; // basta para o balanço lento do menu e poupa computador fraco
/**
 * A camada HTML trabalha em milímetros em vez de metros: com números muito pequenos, o navegador
 * desenha certo mas erra o clique (a perspectiva do CSS perde precisão).
 */
const MM = 1000;
const NOMES_DAS_AREAS = /** @type {const} */ (['fila', 'chamada', 'mapa', 'telao', 'jornal', 'prancheta']);
const MONITORES_DA_MESA = new Set(['fila', 'chamada', 'mapa']);

/** Lê uma variável CSS do <body> (as cores mudam com o dia). */
function corCSS(nome, padrao) {
  const v = getComputedStyle(document.body).getPropertyValue(nome).trim();
  return v || padrao;
}

/** Paleta da sala a partir das variáveis --sala-* de tema.css. */
export function lerPaleta() {
  /** @type {any} */
  const paleta = {};
  for (const [chave, padrao] of Object.entries(PALETA_PADRAO)) {
    const nome = `--sala-${chave.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`).replace(/(\d)/, '-$1')}`;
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const app = /** @type {HTMLElement} */ (document.getElementById('app'));

  // Camada das áreas HTML (monitores, painel e telão), por cima do canvas.
  const css3d = new CSS3DRenderer();
  css3d.domElement.className = 'camada-3d';
  document.body.prepend(canvas);
  // Depois de #app na ordem do documento: teclado e leitor de tela seguem a ordem da tela.
  app.after(css3d.domElement);
  // HUD das falas da Dona Socorro que vêm dentro das telas do telão.
  const textoHud = document.createElement('div');
  const fecharHud = document.createElement('button');
  fecharHud.type = 'button';
  fecharHud.className = 'botao-fechar';
  fecharHud.setAttribute('aria-label', 'Fechar a fala da Dona Socorro');
  fecharHud.textContent = '✕';
  const hud = document.createElement('div');
  hud.className = 'hud-sala';
  hud.hidden = true;
  hud.append(textoHud, fecharHud);
  fecharHud.addEventListener('click', () => (hud.hidden = true));
  css3d.domElement.after(hud);
  // Foco e rolagem automática do navegador não podem arrastar a camada 3D.
  const camadas = [css3d.domElement, css3d.domElement.firstElementChild, css3d.domElement.firstElementChild?.firstElementChild];
  for (const c of camadas) {
    if (!(c instanceof HTMLElement)) continue;
    c.addEventListener('scroll', () => {
      if (c.scrollTop || c.scrollLeft) c.scrollTop = c.scrollLeft = 0;
    });
  }

  const cena = new THREE.Scene();
  const cenaHtml = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40);
  const cameraHtml = new THREE.PerspectiveCamera(FOV, 1, 50, 40000);
  const sala = montarSala(lerPaleta());
  cena.add(sala.grupo);

  const ceuLuz = new THREE.HemisphereLight('#fff4e6', '#8a6a52', 2.0);
  cena.add(ceuLuz);
  const sol = new THREE.DirectionalLight('#ffd2a1', 2.2); // luz do dia entrando pelas janelas da direita
  sol.position.set(6, 3.2, -1.2);
  cena.add(sol);
  const frente = new THREE.DirectionalLight('#e6f0ff', 0.9);
  frente.position.set(-2, 4, 4);
  cena.add(frente);

  const aplicarFundo = () => {
    cena.background = new THREE.Color(corCSS('--cor-fundo', '#f6ead6'));
  };
  aplicarFundo();

  // --- Áreas HTML
  /** @type {Record<string, { objeto: CSS3DObject, elemento: HTMLElement, rolagem: HTMLElement }>} */
  const areas = {};
  for (const nome of NOMES_DAS_AREAS) {
    const a = sala.areas[nome];
    const elemento = document.createElement('div');
    elemento.className = `slot-3d slot-${nome}${MONITORES_DA_MESA.has(nome) ? ' slot-monitor' : ' slot-pagina'}`;
    elemento.dataset.area = nome;
    elemento.style.width = `${a.largura}px`;
    elemento.style.height = `${a.altura}px`;
    // Quem rola é um filho: um elemento 3D que rola erra o lugar do clique no Chrome.
    const rolagem = document.createElement('div');
    rolagem.className = 'slot-rolagem';
    elemento.append(rolagem);
    const objeto = new CSS3DObject(elemento);
    elemento.style.userSelect = '';
    objeto.position.set(...a.posicao).multiplyScalar(MM);
    if (a.rotacao) objeto.rotation.set(...a.rotacao);
    else objeto.rotation.y = a.rotacaoY;
    objeto.scale.setScalar(a.escala * MM);
    objeto.visible = false;
    cenaHtml.add(objeto);
    areas[nome] = { objeto, elemento, rolagem };
  }

  let aspecto = 1;
  let monitores = cabemMonitores(window.innerWidth, window.innerHeight);
  const reduzir = reduzirMovimento();
  const balanco = (t) => (reduzir ? 0 : Math.sin(t * 0.22) * 0.1);

  /** @param {Enquadramento} enq @param {number} t @returns {Pose} */
  function poseDe(enq, t) {
    if (enq === 'mesa') return poseDeFrente(sala.enquadramentos.mesa, aspecto, { folga: 1.0, inclinacao: 0.12 });
    if (enq === 'telao') return poseDeFrente(sala.enquadramentos.telao, aspecto, { folga: 1.18 }); // com parede em volta
    if (enq === 'jornal') return poseDeFrente(sala.enquadramentos.jornal, aspecto, { folga: 1.25 });
    if (enq === 'maquete') return ajustarAoAspecto(sala.enquadramentos.maquete, aspecto);
    return poseDaSala(aspecto, balanco(t));
  }

  /** @type {Pose} */
  let poseAtual = poseDe('sala', 0);
  /** @param {Pose} p */
  const aplicarPose = (p) => {
    poseAtual = p;
    camera.position.set(...p.posicao);
    camera.lookAt(...p.alvo);
    camera.updateMatrixWorld();
    cameraHtml.position.copy(camera.position).multiplyScalar(MM);
    cameraHtml.quaternion.copy(camera.quaternion);
    cameraHtml.updateMatrixWorld();
  };

  /** @type {Enquadramento} */
  let enquadramento = 'sala';
  /** @type {{ de: Pose, para: Enquadramento, inicio: number, duracao: number, arco: number } | null} */
  let transicao = null;
  let rodando = false;
  let ultimoQuadro = 0;
  let primeiroQuadro = true;
  /** Áreas com conteúdo agora. @type {Set<string>} */
  let areasAtivas = new Set();

  const corpo = document.body.classList;
  corpo.add('com-3d');

  // --- Desenho
  const ponto = new THREE.Vector3();
  /** Esconde as áreas que ficaram atrás da câmera (o CSS 3D desenharia errado). */
  function atualizarVisibilidade() {
    for (const nome of NOMES_DAS_AREAS) {
      const { objeto, elemento } = areas[nome];
      let ver = areasAtivas.has(nome);
      if (ver) {
        ponto.copy(objeto.position).applyMatrix4(cameraHtml.matrixWorldInverse);
        ver = ponto.z < -0.25 * MM;
      }
      objeto.visible = ver;
      elemento.style.visibility = ver ? '' : 'hidden';
    }
  }

  function desenhar() {
    renderer.render(cena, camera);
    atualizarVisibilidade();
    css3d.render(cenaHtml, cameraHtml);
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
      aplicarPose(interpolarPose(transicao.de, poseDe(transicao.para, t), p, transicao.arco));
      if (p >= 1) transicao = null;
    } else {
      if (t - ultimoQuadro < 1 / QUADROS_POR_SEGUNDO) return pedirQuadro();
      if (enquadramento === 'sala') aplicarPose(poseDe('sala', t));
    }
    ultimoQuadro = t;
    aplicarEstadoDaSala(t);
    desenhar();
    pedirQuadro();
  }

  /** Continua desenhando só enquanto há algo se mexendo na tela. */
  function pedirQuadro() {
    // A sala se mexe (balanço do menu, colegas, ventilador, chuva) na vista geral e na mesa.
    const precisa = Boolean(transicao) || (!reduzir && (enquadramento === 'sala' || enquadramento === 'mesa'));
    if (precisa) {
      rodando = true;
      requestAnimationFrame(quadro);
    } else {
      rodando = false;
    }
  }

  /** @param {Enquadramento} novo */
  function mudarPara(novo) {
    const anterior = enquadramento;
    corpo.toggle('na-sala', novo === 'sala');
    corpo.toggle('sala-oculta', novo === 'fora');
    corpo.toggle('interface-na-sala', novo !== 'sala' && novo !== 'fora');
    corpo.toggle('interface-no-telao', novo === 'telao' || novo === 'jornal' || novo === 'maquete');
    if (novo === anterior && !transicao) {
      desenhar();
      return;
    }
    enquadramento = novo;
    if (novo === 'fora') {
      transicao = null;
      return;
    }
    const agora = performance.now() / 1000;
    const destino = poseDe(novo, agora);
    const duracao = anterior === 'fora' ? 0 : duracaoTransicao(reduzir);
    if (duracao === 0) {
      transicao = null;
      aplicarPose(destino);
      desenhar();
    } else {
      transicao = { de: poseAtual, para: novo, inicio: agora, duracao, arco: arcoDoVoo(poseAtual, destino) };
    }
    if (!rodando) pedirQuadro();
  }

  // --- Levar a interface para dentro da sala e trazer de volta
  /** @type {{ no: Element, pai: Node, proximo: Node | null }[]} */
  let movidos = [];
  let montagem = '';
  /** Montagem e tela do último plano: uma tela pode mudar o estado enquanto ainda está sendo montada. */
  let chave = '';
  const chaveAgora = () => `${app.dataset.montagem ?? ''}|${estado.tela}`;

  /** A tela mudou: o que estava na sala era da tela anterior e sai junto com ela. */
  function descartar() {
    for (const m of movidos) m.no.remove();
    movidos = [];
  }

  /** A mesma tela volta para o HTML de sempre (por exemplo, a janela ficou estreita). */
  function devolver() {
    for (const m of [...movidos].reverse()) m.pai.insertBefore(m.no, m.proximo && m.proximo.parentNode === m.pai ? m.proximo : null);
    movidos = [];
  }

  /** @param {Element} no @param {HTMLElement} destino */
  function mover(no, destino) {
    if (!no.parentNode) return;
    movidos.push({ no, pai: no.parentNode, proximo: no.nextSibling });
    destino.append(no);
  }

  function aplicarPlano() {
    chave = chaveAgora();
    if (app.dataset.montagem !== montagem) {
      descartar();
      montagem = app.dataset.montagem ?? '';
    } else {
      devolver();
    }
    const plano = planoDaTela(estado.tela, monitores);
    if (plano.telaInteira) {
      const destino = areas[plano.telaInteira].rolagem;
      for (const no of [...app.children]) mover(no, destino);
      destino.scrollTop = 0;
      // A Dona Socorro fala no HUD, não no telão, no jornal nem na prancheta.
      for (const fala of [...destino.querySelectorAll('.fala-socorro')]) mover(fala, textoHud);
    }
    for (const [monitor, blocos] of Object.entries(plano.monitores)) {
      for (const bloco of blocos ?? []) {
        const no = app.querySelector(`[data-bloco="${bloco}"]`);
        if (no) mover(no, areas[monitor].rolagem);
      }
    }
    hud.hidden = textoHud.childElementCount === 0;
    areasAtivas = new Set(movidos.map((m) => /** @type {HTMLElement | null} */ (m.no.closest('.slot-3d'))?.dataset.area ?? ''));
    if (estado.tela === 'jornal' || estado.tela === 'menu') horaNaParede = '08:00';
    if (estado.tela !== 'jogo') quadroDoJogo = null; // fora do expediente a mesa fica arrumada
    atualizarParede();
    sala.reacoes.mostrarJornal(plano.enquadramento === 'jornal');
    atualizarMaquete();
    mudarPara(plano.enquadramento);
  }

  function redimensionar() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    aspecto = w / Math.max(1, h);
    camera.aspect = aspecto;
    camera.updateProjectionMatrix();
    cameraHtml.aspect = aspecto;
    cameraHtml.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    css3d.setSize(w, h);
    const cabem = cabemMonitores(w, h);
    if (cabem !== monitores) {
      monitores = cabem;
      aplicarPlano();
    }
    if (!transicao && enquadramento !== 'fora') aplicarPose(poseDe(enquadramento, performance.now() / 1000));
    desenhar();
  }

  // --- Objetos que mostram o estado do jogo: relógio de parede, ar-condicionado, goteira
  let horaNaParede = '08:00';
  function atualizarParede() {
    const r = textoDoRelogio(horaNaParede, estado.dia, DIAS.length);
    sala.mostrar.relogio(r.hora, r.dia);
    aplicarEstadoDaSala(performance.now() / 1000);
  }

  // --- A sala reage ao expediente (marco V2)
  /** @type {import('./estado_sala.js').QuadroDoJogo | null} */
  let quadroDoJogo = null;
  const frotaBase = Object.fromEntries(orgaos.map((o) => [o.id, o.frota_inicial]));
  /** Luz de cada céu: [cor do céu, intensidade, cor do sol, intensidade do sol]. */
  const LUZES = {
    limpo: ['#fff4e6', 2.0, '#ffd2a1', 2.2],
    sol_forte: ['#fffaf0', 2.4, '#fff3c8', 3.1],
    chuva: ['#dfe6f0', 1.6, '#b8c6d8', 1.0],
    fumaca: ['#ffd9b8', 1.8, '#ff9a4a', 2.2],
    tempestade: ['#c9d2e6', 1.35, '#8fa3c8', 0.8]
  };
  let proximoRaio = 0;
  /** @param {number} t */
  function aplicarEstadoDaSala(t) {
    const e = estadoDaSala({
      dia: estado.dia,
      escritorio: /** @type {Record<string, any>} */ (escritorio)[String(estado.dia)],
      jogo: quadroDoJogo,
      partida: estado.partida,
      frotaBase,
      regras: BALANCO.sala
    });
    const piscar = !reduzir && !document.body.classList.contains('sem-piscar');
    sala.reacoes.atualizar(e, t, { movimento: !reduzir, piscar });
    const [corCeu, forcaCeu, corSol, forcaSol] = LUZES[e.ceu];
    ceuLuz.color.set(corCeu);
    sol.color.set(corSol);
    // Na tempestade, um relâmpago de vez em quando (só se o jogador não pediu para não piscar)
    let raio = 0;
    if (e.ceu === 'tempestade' && piscar) {
      if (t > proximoRaio + 0.15) proximoRaio = t + 6 + Math.random() * 8;
      if (t >= proximoRaio) raio = 1.6;
    }
    ceuLuz.intensity = forcaCeu + raio;
    sol.intensity = forcaSol;
  }
  // --- Maquete de Porto Ameno (marco V3)
  const listaInvestimentos = /** @type {import('../sistemas/orcamento.js').Investimento[]} */ (/** @type {any} */ (investimentos));
  function atualizarMaquete() {
    const compras = estado.partida?.compras;
    if (estado.tela === 'investimentos') {
      const previa = ultimoEmitido('maquete_previa');
      sala.reacoes.mostrarMaquete({
        modo: 'investimentos',
        sua: obrasDaMaquete({ compras: previa?.compras ?? compras, investimentos: listaInvestimentos, diaReferencia: estado.dia, escolhidos: previa?.escolhidos ?? [] }),
        outra: null
      });
    } else if (estado.tela === 'final') {
      const final = ultimoEmitido('maquete_final');
      sala.reacoes.mostrarMaquete({
        modo: 'final',
        sua: obrasDaMaquete({ compras: final?.sua ?? compras, investimentos: listaInvestimentos, diaReferencia: Infinity }),
        outra: final ? obrasDaMaquete({ compras: final.outra, investimentos: listaInvestimentos, diaReferencia: Infinity }) : null
      });
    } else {
      sala.reacoes.mostrarMaquete({ modo: 'normal', sua: obrasDaMaquete({ compras, investimentos: listaInvestimentos, diaReferencia: estado.dia }), outra: null });
    }
  }
  const redesenharMaquete = () => {
    atualizarMaquete();
    if (!rodando && enquadramento !== 'fora') desenhar();
  };
  ouvir('maquete_previa', redesenharMaquete);
  ouvir('maquete_final', redesenharMaquete);

  ouvir('sala_jogo', (q) => {
    quadroDoJogo = q;
    // Sem animação contínua (movimento reduzido), redesenha no máximo duas vezes por segundo.
    const agora = performance.now() / 1000;
    if (reduzir && enquadramento !== 'fora' && agora - ultimoQuadro > 0.5) {
      ultimoQuadro = agora;
      aplicarEstadoDaSala(agora);
      desenhar();
    }
  });
  ouvir('sala_telefone', () => sala.reacoes.tocarTelefone(performance.now() / 1000, BALANCO.sala.segundosTelefoneTocando));
  ouvir('relogio_do_jogo', ({ hora }) => {
    horaNaParede = hora;
    atualizarParede();
    if (!rodando && enquadramento !== 'fora') desenhar();
  });

  let diaAnterior = estado.dia;
  ouvir('estado_mudou', () => {
    if (estado.dia !== diaAnterior) {
      diaAnterior = estado.dia;
      atualizarParede();
      // A classe dia-N do <body> já mudou as variáveis CSS: espera um quadro e repinta o fundo.
      requestAnimationFrame(() => {
        aplicarFundo();
        if (!rodando) desenhar();
      });
    }
    if (chaveAgora() !== chave) aplicarPlano();
  });

  window.addEventListener('resize', redimensionar);
  redimensionar();
  aplicarPlano();
  aplicarPose(poseDe(enquadramento, performance.now() / 1000));
  desenhar();
  pedirQuadro();
  // Modelos em arquivo (public/modelos/) entram por cima das formas do código, um a um.
  let redesenhoPedido = false;
  // Busto da Dona Socorro nos balões de fala (HUD)
  const busto = instalarBustoDaSocorro(sala.objetos.socorro, { reduzir });

  // Carregado à parte: a sala aparece antes, com as formas do código.
  import('./modelos3d.js')
    .then(({ carregarModelos }) =>
      carregarModelos(sala, () => {
        if (redesenhoPedido) return;
        redesenhoPedido = true;
        requestAnimationFrame(() => {
          redesenhoPedido = false;
          sala.reacoes.renovar();
          atualizarMaquete();
          busto.renovar();
          if (!rodando && enquadramento !== 'fora') desenhar();
        });
      })
    )
    .catch((erro) => console.warn('Modelos 3D em arquivo indisponíveis; fica a sala do código.', erro));
  return true;
}
