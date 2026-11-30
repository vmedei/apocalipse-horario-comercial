// @ts-check
// Debriefing: as quatro perguntas para conversar depois da semana, cada uma com um dado
// da própria partida. "Modo projetor" mostra uma pergunta por vez, com letra grande.

import { el } from '../ui/dom.js';
import { irPara } from '../roteador.js';
import { estado } from '../estado.js';
import { resultadoDaSemana } from '../sistemas/relatorio.js';
import { DIAS } from '../dados/chamadas.js';
import textos from '../dados/debriefing.json';
import eventos from '../dados/eventos.json';
import bairros from '../dados/bairros.json';

const preencher = (modelo, valores) => modelo.replace(/\{(\w+)\}/g, (_, k) => String(valores[k] ?? '—'));

/** Valores da partida usados nos dados de cada pergunta. */
function valoresDaPartida() {
  const p = estado.partida;
  const dias = p?.dias ?? {};
  const r = p ? resultadoDaSemana(p, DIAS.length) : null;
  // Eventos que apareceram nas chamadas dos dias jogados.
  const jogados = Object.keys(dias).map(Number);
  const vistos = new Set(jogados.flatMap((d) => DIAS[d - 1].map((c) => c.evento).filter(Boolean)));
  const nomes = [...vistos].map((e) => eventos[e] ?? e);
  return {
    climaticas_dia1: dias[1]?.climaticasPct ?? '—',
    climaticas_dia5: dias[5]?.climaticasPct ?? '—',
    adaptacao: r?.adaptacaoPct ?? 0,
    evitadas: r?.evitadas ?? 0,
    eventos: nomes.length ? nomes.join(', ') : 'nenhuma ocorrência climática',
    riscos: bairros.map((b) => `${(b.riscos ?? []).map((x) => eventos[x] ?? x).join(' e ')} ${b.em}`).join('; ')
  };
}

/** @param {HTMLElement} container */
export function telaDebriefing(container) {
  const valores = valoresDaPartida();
  const perguntas = textos.perguntas.map((q) => ({ ...q, dado: preencher(q.dado, valores) }));
  let atual = 0;
  let projetor = false;

  const lista = el(
    'ol',
    { class: 'lista-debriefing' },
    perguntas.map((q) => el('li', {}, [el('p', { class: 'pergunta-debriefing', texto: q.texto }), el('p', { class: 'dado-debriefing', texto: q.dado })]))
  );

  const palco = el('div', { class: 'palco-projetor', hidden: true, 'aria-live': 'polite' });
  const contador = el('p', { class: 'contador-projetor' });
  const anterior = el('button', { type: 'button', class: 'botao-secundario', texto: '← Anterior', aoClicar: () => mostrar(atual - 1) });
  const proxima = el('button', { type: 'button', class: 'botao-principal', texto: 'Próxima →', aoClicar: () => mostrar(atual + 1) });
  const botaoProjetor = el('button', { type: 'button', class: 'botao-secundario', texto: `📽 ${textos.projetor}`, 'aria-pressed': 'false', aoClicar: () => alternarProjetor() });
  const controles = el('div', { class: 'controles-projetor', hidden: true }, [anterior, contador, proxima]);

  function mostrar(i) {
    atual = Math.max(0, Math.min(perguntas.length - 1, i));
    const q = perguntas[atual];
    palco.replaceChildren(el('p', { class: 'numero-pergunta', texto: `${atual + 1}` }), el('h2', { class: 'pergunta-grande', texto: q.texto }), el('p', { class: 'dado-grande', texto: q.dado }));
    contador.textContent = `${atual + 1} de ${perguntas.length}`;
    anterior.toggleAttribute('disabled', atual === 0);
    proxima.toggleAttribute('disabled', atual === perguntas.length - 1);
  }

  function alternarProjetor() {
    projetor = !projetor;
    tela.classList.toggle('projetor', projetor);
    document.body.classList.toggle('modo-projetor', projetor);
    palco.hidden = !projetor;
    controles.hidden = !projetor;
    lista.hidden = projetor;
    botaoProjetor.setAttribute('aria-pressed', String(projetor));
    botaoProjetor.textContent = projetor ? `✕ ${textos.sair_projetor}` : `📽 ${textos.projetor}`;
    if (projetor) {
      mostrar(atual);
      try {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } catch {
        /* tela cheia é opcional */
      }
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  /** @param {KeyboardEvent} e */
  const teclas = (e) => {
    if (!projetor) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
      e.preventDefault();
      mostrar(atual + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      mostrar(atual - 1);
    } else if (e.key === 'Escape') alternarProjetor();
  };
  document.addEventListener('keydown', teclas);

  const tela = el('div', { class: 'tela tela-debriefing' }, [
    el('header', { class: 'topo-debriefing' }, [
      el('div', {}, [el('h1', { texto: textos.titulo }), el('p', { class: 'suave', texto: textos.intro })]),
      botaoProjetor
    ]),
    lista,
    palco,
    controles,
    el('div', { class: 'acoes-resultado' }, [
      el('button', { type: 'button', class: 'botao-secundario', texto: '← Voltar ao balanço', aoClicar: () => irPara('final') }),
      el('button', { type: 'button', class: 'botao-secundario', texto: '☰ Menu', aoClicar: () => irPara('menu') })
    ])
  ]);
  container.append(tela);

  return () => {
    document.removeEventListener('keydown', teclas);
    document.body.classList.remove('modo-projetor');
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  };
}
