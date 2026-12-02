// @ts-check
// Investimentos antes de cada dia: RESPONDER (reforços para amanhã) × ADAPTAR (obras que
// reduzem as ocorrências dos próximos dias), com previsão do tempo e efeito esperado.

import { el } from '../ui/dom.js';
import { iniciarDia } from '../fluxo.js';
import { atualizarEstado, estado } from '../estado.js';
import { BALANCO } from '../config/balanco.js';
import { novaPartida } from '../sistemas/partida.js';
import {
  opcoesDoDia,
  saldo,
  alternar,
  registrarCompras,
  adaptacoesAtivas,
  ocorrenciasPrevistas
} from '../sistemas/orcamento.js';
import { chamadasDoDia, DIAS } from '../dados/chamadas.js';
import investimentos from '../dados/investimentos.json';
import bairros from '../dados/bairros.json';
import eventos from '../dados/eventos.json';
import previsao from '../dados/previsao.json';
import { eventoInvestimento } from '../sistemas/telemetria.js';
import { registrar } from '../telemetria.js';
import { emitir } from '../eventos.js';

/** @typedef {import('../sistemas/orcamento.js').Investimento} Investimento */

const reais = (mil) => `R$ ${mil} mil`;

/**
 * @param {HTMLElement} container
 * @param {{ dia: number }} dados  o dia que acabou de terminar
 */
export function telaInvestimentos(container, dados) {
  const proximo = (dados?.dia ?? estado.dia) + 1;
  const partida = estado.partida ?? novaPartida(proximo - 1);
  const lista = /** @type {Investimento[]} */ (investimentos);
  const chamadasAmanha = chamadasDoDia(proximo);
  /** @type {string[]} */
  let escolhidos = [];

  const restam = el('span', { class: 'restam', 'aria-live': 'polite' });
  const aviso = el('p', { class: 'aviso-orcamento', role: 'status' });
  const colunaResponder = el('div', { class: 'opcoes' });
  const colunaAdaptar = el('div', { class: 'opcoes' });
  const efeito = el('div', { class: 'efeito-esperado' });

  /** Quantas ocorrências de amanhã esta obra afetaria. */
  const afetaAmanha = (inv) => chamadasAmanha.filter((c) => c.mitigada_por === inv.id && !c.arco).length;

  function desenhar() {
    // A maquete da sala 3D (se estiver ligada) mostra as escolhas enquanto o jogador decide.
    emitir('maquete_previa', { escolhidos: [...escolhidos], dia: proximo, compras: partida.compras ?? {} });
    const opcoes = opcoesDoDia(lista, partida, proximo, DIAS.length);
    const sobra = saldo(lista, escolhidos);
    restam.textContent = ` · restam ${reais(sobra)}`;

    colunaResponder.replaceChildren(...opcoes.filter((o) => o.inv.tipo === 'responder').map(cartao));
    colunaAdaptar.replaceChildren(...opcoes.filter((o) => o.inv.tipo === 'adaptar').map(cartao));

    const antes = ocorrenciasPrevistas(chamadasAmanha, adaptacoesAtivas(partida, lista, proximo));
    const comEscolhas = registrarCompras(partida, lista, proximo, escolhidos);
    const depois = ocorrenciasPrevistas(chamadasAmanha, adaptacoesAtivas(comEscolhas, lista, proximo));
    const reforcos = escolhidos.map((id) => lista.find((i) => i.id === id)).filter((i) => i?.tipo === 'responder');
    efeito.replaceChildren(
      el('h2', { class: 'rotulo-indicador', texto: 'Efeito esperado das suas escolhas' }),
      el('p', { class: 'previstas' }, [
        'Ocorrências previstas: ',
        el('strong', { texto: String(chamadasAmanha.length) }),
        antes !== chamadasAmanha.length || depois !== chamadasAmanha.length ? ' → ' : '',
        antes !== chamadasAmanha.length || depois !== chamadasAmanha.length ? el('strong', { texto: String(depois) }) : ''
      ]),
      el('div', {
        class: 'barra-efeito',
        role: 'img',
        'aria-label': `${depois} de ${chamadasAmanha.length} ocorrências previstas`
      }, [el('span', { style: `width: ${Math.round((depois / Math.max(1, chamadasAmanha.length)) * 100)}%` })]),
      el('p', {
        class: 'suave',
        texto: reforcos.length
          ? `Reforços para amanhã: ${reforcos.map((r) => r?.nome.replace(/^\+1 /, '')).join(', ')}.`
          : 'Sem reforço de veículos para amanhã.'
      })
    );
  }

  /** @param {{ inv: Investimento, estado: string, valeEm: number }} o */
  function cartao(o) {
    const { inv } = o;
    const escolhido = escolhidos.includes(inv.id);
    const afeta = inv.tipo === 'adaptar' ? afetaAmanha(inv) : 0;
    const detalhes = [inv.descricao];
    if (o.estado === 'disponivel' && inv.tipo === 'adaptar') {
      detalhes.push(o.valeEm > proximo ? `obra de ${o.valeEm - proximo} dia: vale a partir do dia ${o.valeEm}` : 'vale já amanhã');
      if (afeta && o.valeEm <= proximo) detalhes.push(`atinge ${afeta} ${afeta === 1 ? 'ocorrência prevista' : 'ocorrências previstas'} amanhã`);
    }
    if (o.estado === 'disponivel' && inv.tipo === 'responder') detalhes.push('só para amanhã');

    if (o.estado === 'bloqueado' || o.estado === 'tarde') {
      const tarde = o.estado === 'tarde';
      return el('div', { class: 'opcao bloqueada' }, [
        el('span', { class: 'icone-opcao', 'aria-hidden': 'true', texto: tarde ? '🕒' : '🔒' }),
        el('div', { class: 'texto-opcao' }, [
          el('strong', { texto: inv.nome }),
          el('span', { texto: tarde ? `não fica pronta a tempo: a obra leva ${o.valeEm - proximo} dia` : `libera no dia ${inv.libera_dia}` })
        ])
      ]);
    }
    if (o.estado === 'em_vigor' || o.estado === 'em_obras') {
      return el('div', { class: 'opcao comprada' }, [
        el('span', { class: 'icone-opcao', 'aria-hidden': 'true', texto: inv.icone }),
        el('div', { class: 'texto-opcao' }, [
          el('strong', { texto: inv.nome }),
          el('span', { texto: o.estado === 'em_vigor' ? `${inv.descricao} · já construída` : `em obras: vale a partir do dia ${o.valeEm}` })
        ]),
        el('span', { class: 'preco', texto: o.estado === 'em_vigor' ? '✔ Em vigor' : '🚧 Em obras' })
      ]);
    }
    return el('button', {
      type: 'button',
      class: escolhido ? 'opcao escolhida' : 'opcao',
      'aria-pressed': String(escolhido),
      'data-investimento': inv.id,
      aoClicar: () => {
        const r = alternar(lista, partida, proximo, escolhidos, inv.id, DIAS.length);
        escolhidos = r.escolhidos;
        aviso.textContent = r.erro === 'sem_saldo' ? `Não cabe no orçamento: ${inv.nome} custa ${reais(inv.custo)} e restam ${reais(saldo(lista, escolhidos))}.` : '';
        desenhar();
        /** @type {HTMLElement | null} */ (document.querySelector(`[data-investimento="${inv.id}"]`))?.focus({ preventScroll: true });
      }
    }, [
      el('span', { class: 'icone-opcao', 'aria-hidden': 'true', texto: inv.icone }),
      el('span', { class: 'texto-opcao' }, [
        el('strong', { texto: `${inv.nome}${escolhido ? ' ✔' : ''}` }),
        el('span', { texto: detalhes.join(' · ') })
      ]),
      el('span', { class: 'preco', texto: reais(inv.custo) })
    ]);
  }

  const previsoes = previsaoDoDia(chamadasAmanha);
  desenhar();

  container.append(
    el('div', { class: 'tela tela-investimentos' }, [
      el('header', { class: 'relatorio-topo' }, [
        el('h1', { texto: `Investimentos para o Dia ${proximo}` }),
        el('p', { class: 'orcamento' }, ['Orçamento: ', el('strong', { texto: reais(BALANCO.orcamentoPorDia) }), restam])
      ]),
      aviso,
      el('div', { class: 'colunas-investimento' }, [
        el('section', { 'aria-labelledby': 'titulo-responder' }, [
          el('h2', { id: 'titulo-responder', class: 'titulo-coluna' }, ['RESPONDER', el('span', { texto: ' · reforço de veículos para amanhã' })]),
          colunaResponder
        ]),
        el('section', { 'aria-labelledby': 'titulo-adaptar' }, [
          el('h2', { id: 'titulo-adaptar', class: 'titulo-coluna' }, ['ADAPTAR', el('span', { texto: ' · obras que reduzem as ocorrências dos próximos dias' })]),
          colunaAdaptar
        ])
      ]),
      el('section', { class: 'faixa-previsao', 'aria-label': 'Previsão e efeito esperado' }, [
        el('div', {}, [
          el('h2', { class: 'rotulo-indicador', texto: 'Previsão para amanhã' }),
          previsoes.length
            ? el('ul', { class: 'lista-previsao' }, previsoes.map((p) => el('li', {}, [el('span', { 'aria-hidden': 'true', texto: `${p.icone} ` }), p.texto])))
            : el('p', { texto: previsao.sem_eventos })
        ]),
        efeito
      ]),
      el('div', { class: 'acoes-resultado' }, [
        el('button', {
          type: 'button',
          class: 'botao-principal botao-largo',
          texto: `Começar o Dia ${proximo} →`,
          aoClicar: () => {
            atualizarEstado({ partida: registrarCompras(partida, lista, proximo, escolhidos) });
            for (const id of escolhidos) {
              const inv = lista.find((i) => i.id === id);
              if (inv) registrar(eventoInvestimento(proximo, inv));
            }
            iniciarDia(proximo);
          }
        })
      ])
    ])
  );
}

/**
 * Eventos climáticos do dia, agrupados por evento com os bairros atingidos (os mais frequentes primeiro).
 * @param {{ evento?: string | null, bairro: string }[]} chamadas
 */
function previsaoDoDia(chamadas) {
  /** @type {Map<string, { n: number, bairros: Set<string> }>} */
  const grupos = new Map();
  for (const c of chamadas) {
    if (!c.evento) continue;
    const g = grupos.get(c.evento) ?? { n: 0, bairros: new Set() };
    g.n++;
    g.bairros.add(c.bairro);
    grupos.set(c.evento, g);
  }
  return [...grupos.entries()]
    .sort((a, b) => b[1].n - a[1].n)
    .slice(0, 4)
    .map(([ev, g]) => {
      const onde = [...g.bairros].map((b) => bairros.find((x) => x.id === b)?.em ?? b);
      const nome = eventos[ev] ?? ev;
      return {
        icone: previsao.icones[ev] ?? '•',
        texto: `${nome.charAt(0).toUpperCase()}${nome.slice(1)} ${onde.length > 1 ? `${onde.slice(0, -1).join(', ')} e ${onde.at(-1)}` : onde[0]}`
      };
    });
}
