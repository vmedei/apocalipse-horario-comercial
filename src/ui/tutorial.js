// @ts-check
// Tutorial da Dona Socorro: destaca uma área da tela por vez, com um balão de explicação.

import { el } from './dom.js';

/**
 * @typedef {{ alvo: string, aba?: string, texto: string }} Passo
 */

/**
 * Mostra uma sequência de passos. Enquanto estiver aberto, `ativo()` é verdadeiro
 * (a tela de jogo pausa o relógio).
 * @param {HTMLElement} raiz  onde procurar os alvos
 * @param {{ aoMudarAba?: (aba: string) => void }} [opcoes]
 */
export function criarTutorial(raiz, opcoes = {}) {
  /** @type {Passo[]} */
  let passos = [];
  let indice = 0;
  /** @type {(() => void) | null} */
  let aoTerminar = null;
  /** @type {Element | null} */
  let destacado = null;

  const texto = el('p', { class: 'tutorial-texto' });
  const contador = el('span', { class: 'tutorial-contador suave' });
  const botaoProximo = el('button', { type: 'button', class: 'botao-principal', aoClicar: () => avancar() });
  const balao = el('aside', { class: 'tutorial', role: 'dialog', 'aria-label': 'Dica da Dona Socorro', hidden: true }, [
    el('div', { class: 'tutorial-cabecalho' }, [
      el('span', { class: 'retrato pequeno', 'aria-hidden': 'true', texto: 'DS' }),
      el('strong', { texto: 'Dona Socorro' }),
      contador
    ]),
    texto,
    el('div', { class: 'tutorial-acoes' }, [
      el('button', { type: 'button', class: 'botao-link', texto: 'Pular tutorial', aoClicar: () => fechar() }),
      botaoProximo
    ])
  ]);

  function mostrar() {
    const passo = passos[indice];
    if (passo.aba && opcoes.aoMudarAba) opcoes.aoMudarAba(passo.aba);
    destacado?.classList.remove('destaque-tutorial');
    // Na sala 3D, partes da tela vão para dentro dos monitores: procura também no documento.
    destacado = raiz.querySelector(passo.alvo) ?? document.querySelector(passo.alvo);
    destacado?.classList.add('destaque-tutorial');
    if (destacado) mostrarNaTela(destacado);
    texto.textContent = `“${passo.texto}”`;
    contador.textContent = `${indice + 1} de ${passos.length}`;
    botaoProximo.textContent = indice === passos.length - 1 ? 'Entendi' : 'Próximo →';
    balao.hidden = false;
    botaoProximo.focus({ preventScroll: true });
  }

  /**
   * Rola até o alvo. Dentro de um monitor da sala 3D, rola só o monitor: scrollIntoView
   * mexeria na camada 3D inteira.
   * @param {Element} alvo
   */
  function mostrarNaTela(alvo) {
    const monitor = alvo.closest('.slot-rolagem');
    if (!monitor) {
      alvo.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    let topo = 0;
    /** @type {Element | null} */
    let no = alvo;
    while (no instanceof HTMLElement && no !== monitor) {
      topo += no.offsetTop;
      no = no.offsetParent;
    }
    if (topo < monitor.scrollTop || topo > monitor.scrollTop + monitor.clientHeight - 40) monitor.scrollTop = Math.max(0, topo - 16);
  }

  function avancar() {
    indice += 1;
    if (indice >= passos.length) fechar();
    else mostrar();
  }

  function fechar() {
    destacado?.classList.remove('destaque-tutorial');
    destacado = null;
    balao.hidden = true;
    passos = [];
    const fim = aoTerminar;
    aoTerminar = null;
    fim?.();
  }

  return {
    elemento: balao,
    /** @param {Passo[]} novosPassos @param {() => void} [quandoTerminar] */
    iniciar(novosPassos, quandoTerminar) {
      if (!novosPassos.length) return;
      passos = novosPassos;
      indice = 0;
      aoTerminar = quandoTerminar ?? null;
      mostrar();
    },
    ativo: () => passos.length > 0,
    fechar
  };
}
