// @ts-check
// Fim da semana: jornal especial ("sua Porto Ameno" × "a Porto Ameno que poderia ter sido"),
// relatório dos 5 dias com estrelas, código da sessão e download do CSV.

import { el } from '../ui/dom.js';
import { irPara } from '../roteador.js';
import { atualizarEstado, estado } from '../estado.js';
import { novaSemana } from '../fluxo.js';
import { BALANCO } from '../config/balanco.js';
import { resultadoDaSemana, serieEvolucao } from '../sistemas/relatorio.js';
import { comprasDaEstrategia, simularSemana, perfilDoJogador } from '../sistemas/simulacao.js';
import { textoDuracao } from '../sistemas/relogio.js';
import { eventoSessao } from '../sistemas/telemetria.js';
import { registrar, baixarCSV, eventosDaSessao } from '../telemetria.js';
import { salvarPonto } from '../salvamento.js';
import { emitir } from '../eventos.js';
import { graficoEvolucao } from '../ui/grafico.js';
import { DIAS } from '../dados/chamadas.js';
import investimentos from '../dados/investimentos.json';
import orgaos from '../dados/orgaos.json';
import textos from '../dados/final.json';

/** Troca {chave} pelos valores. */
const preencher = (modelo, valores) => modelo.replace(/\{(\w+)\}/g, (_, k) => String(valores[k] ?? ''));

/** @param {HTMLElement} container */
export function telaFinal(container) {
  const partida = estado.partida;
  if (!partida || !Object.keys(partida.dias).length) {
    container.append(
      el('div', { class: 'tela tela-resultado' }, [
        el('h1', { texto: 'Nenhuma semana registrada' }),
        el('div', { class: 'acoes-resultado' }, [el('button', { type: 'button', class: 'botao-principal', texto: '☰ Menu', aoClicar: () => irPara('menu') })])
      ])
    );
    return;
  }
  const r = resultadoDaSemana(partida, DIAS.length);
  const ultimo = partida.dias[DIAS.length];

  // Telemetria da sessão: uma vez por semana.
  if (!partida.sessaoRegistrada) {
    registrar(
      eventoSessao({
        modo: 'expediente',
        duracaoSegundos: partida.inicio ? (Date.now() - partida.inicio) / 1000 : 0,
        estrelas: r.estrelas,
        diasSobrevividos: r.diasSobrevividos,
        semente: estado.semente
      })
    );
    atualizarEstado({ partida: { ...partida, sessaoRegistrada: true } });
  }
  salvarPonto('final');
  const registros = eventosDaSessao(partida.codigo ?? '').length;

  const comparacao = el('div', { class: 'comparacao-cidades', 'aria-live': 'polite' }, [el('p', { class: 'suave', texto: 'Calculando a Porto Ameno que poderia ter sido…' })]);
  const manchete = el('h1', { class: 'manchete', texto: 'Balanço da semana' });
  const textoManchete = el('p', { class: 'lide' });

  container.append(
    el('div', { class: 'tela tela-final' }, [
      el('article', { class: `jornal tom-5 jornal-especial` }, [
        el('header', { class: 'vinheta' }, [
          el('span', { class: 'vinheta-marca', 'aria-hidden': 'true', texto: '📰' }),
          el('div', {}, [el('p', { class: 'vinheta-nome', texto: 'JORNAL AMENO' }), el('p', { class: 'vinheta-edicao', texto: textos.titulo_jornal })]),
          el('span', { class: 'ao-vivo', texto: '● ESPECIAL' })
        ]),
        el('div', { class: 'jornal-corpo' }, [manchete, textoManchete, comparacao])
      ]),
      el('section', { class: 'cartao-semana', 'aria-labelledby': 'titulo-semana' }, [
        el('header', { class: 'topo-semana' }, [
          el('div', {}, [
            el('h2', { id: 'titulo-semana', texto: 'Sua semana na central' }),
            r.funcionarioDoMes ? el('p', { class: 'titulo-funcionario', texto: textos.titulo_funcionario }) : null
          ]),
          el('p', { class: 'estrelas', 'aria-label': `${r.estrelas} de 3 estrelas na semana`, title: textos.estrelas_regras }, [
            el('span', { 'aria-hidden': 'true', texto: '★'.repeat(r.estrelas) + '☆'.repeat(3 - r.estrelas) })
          ])
        ]),
        el('p', { class: 'suave regras-estrelas', texto: textos.estrelas_regras }),
        el('div', { class: 'numeros-semana' }, [
          numero('Acerto médio', `${r.acertoMedio}%`),
          numero('Orçamento em adaptação', `${r.adaptacaoPct}%`),
          numero('Chamadas atendidas', String(r.atendidas)),
          numero('Ocorrências evitadas', String(r.evitadas))
        ]),
        tabelaDias(partida),
        graficoEvolucao(serieEvolucao(partida, DIAS.length), DIAS.length),
        partida.juninhoReal ? el('p', { class: 'destaque-texto', texto: textos.juninho[partida.juninhoReal] }) : null
      ]),
      el('section', { class: 'cartao-codigo', 'aria-labelledby': 'titulo-codigo' }, [
        el('h2', { id: 'titulo-codigo', class: 'rotulo-indicador', texto: 'Código da sessão' }),
        el('p', { class: 'codigo-sessao', texto: partida.codigo ?? '—' }),
        el('p', { class: 'suave', texto: textos.codigo_ajuda }),
        el('button', {
          type: 'button',
          class: 'botao-secundario',
          texto: '⬇ Baixar dados (CSV)',
          aoClicar: () => baixarCSV(partida.codigo ?? '')
        }),
        el('span', { class: 'suave', texto: ` ${registros} ${registros === 1 ? 'registro' : 'registros'} nesta sessão` })
      ]),
      el('div', { class: 'acoes-resultado' }, [
        el('button', { type: 'button', class: 'botao-principal botao-largo', texto: 'Conversar sobre a semana →', aoClicar: () => irPara('debriefing') }),
        el('button', { type: 'button', class: 'botao-secundario', texto: '↻ Jogar de novo', aoClicar: () => novaSemana(1) }),
        el('button', { type: 'button', class: 'botao-secundario', texto: '☰ Menu', aoClicar: () => irPara('menu') })
      ])
    ])
  );

  // A simulação leva um instante: roda depois de a tela aparecer.
  window.setTimeout(() => {
    const ladoA = { chegaram: r.chegaram, evitadas: r.evitadas, colapso5: ultimo ? Math.round(ultimo.colapsoMax) : null };
    const adaptou = r.adaptacaoPct / 100 >= BALANCO.estrelas.tresAdaptacaoMinima;
    const oposta = adaptou ? 'responder' : 'adaptar';
    const sim = simularSemana({
      compras: (p, d) => comprasDaEstrategia(oposta, investimentos, p, d, DIAS),
      perfil: perfilDoJogador(partida.dias),
      semente: estado.semente,
      dias: DIAS,
      investimentos,
      orgaos,
      diaInicial: partida.diaInicial ?? 1
    });
    // As duas maquetes da sala 3D: a sua cidade e a que poderia ter sido.
    emitir('maquete_final', { sua: partida.compras ?? {}, outra: sim.compras ?? {} });
    const simChegaram = sim.dias.reduce((s, d) => s + d.chamadas, 0);
    const simEvitadas = sim.dias.reduce((s, d) => s + d.evitadas, 0);
    const simDia5 = sim.dias.find((d) => d.dia === DIAS.length);
    const demitido = sim.dias.find((d) => d.demitidoAs);
    const diferenca = Math.abs(simChegaram - ladoA.chegaram);

    const caso = diferenca <= 1 && !demitido ? textos.empate : adaptou ? textos.adaptou : textos.nao_adaptou;
    const colapso = caso === textos.empate
      ? ''
      : demitido
        ? preencher(caso.colapso_sim, { dia: demitido.dia, hora: demitido.demitidoAs })
        : preencher(caso.colapso_nao, { max: simDia5?.colapsoMax ?? 0 });
    manchete.textContent = caso.manchete;
    textoManchete.textContent = preencher(caso.texto, { diferenca, colapso });

    const estrategiaSua = `${r.adaptacaoPct}% do orçamento em adaptação`;
    comparacao.replaceChildren(
      el('div', { class: 'lado-cidade' }, [
        el('h2', { texto: 'Sua Porto Ameno' }),
        linha('Estratégia', estrategiaSua),
        linha('Ocorrências na semana', String(ladoA.chegaram)),
        linha('Ocorrências evitadas', String(ladoA.evitadas)),
        linha('Colapso máximo no dia 5', ladoA.colapso5 === null ? '—' : `${ladoA.colapso5}%`)
      ]),
      el('div', { class: 'lado-cidade poderia' }, [
        el('h2', { texto: 'A Porto Ameno que poderia ter sido' }),
        linha('Estratégia', (adaptou ? textos.adaptou : textos.nao_adaptou).estrategia_oposta),
        linha('Ocorrências na semana', String(simChegaram)),
        linha('Ocorrências evitadas', String(simEvitadas)),
        linha('Colapso máximo no dia 5', demitido ? `demitido no dia ${demitido.dia}, às ${demitido.demitidoAs}` : `${simDia5?.colapsoMax ?? 0}%`)
      ]),
      el('p', { class: 'nota-simulacao', texto: textos.nota_simulacao })
    );
  }, 60);
}

function numero(rotulo, valor) {
  return el('div', { class: 'numero-semana' }, [el('p', { class: 'rotulo-indicador', texto: rotulo }), el('p', { class: 'valor-indicador', texto: valor })]);
}

function linha(rotulo, valor) {
  return el('p', { class: 'linha-cidade' }, [el('span', { texto: rotulo }), el('strong', { texto: valor })]);
}

function tabelaDias(partida) {
  const dias = Object.entries(partida.dias).sort(([a], [b]) => Number(a) - Number(b));
  const colunas = ['Dia', 'Ocorrências', 'Evitadas', 'Acerto', 'Triagem', 'Tempo médio', 'Colapso máx.', 'Adaptação'];
  return el('div', { class: 'tabela-rolavel' }, [
    el('table', { class: 'tabela-semana' }, [
      el('caption', { class: 'rotulo-indicador', texto: 'Relatório dos 5 dias' }),
      el('thead', {}, [el('tr', {}, colunas.map((t) => el('th', { scope: 'col', texto: t })))]),
      el(
        'tbody',
        {},
        dias.map(([dia, r]) =>
          el('tr', {}, [
            el('th', { scope: 'row', texto: dia }),
            el('td', { texto: String(r.chegaram ?? r.atendidas) }),
            el('td', { texto: String(r.evitadas ?? 0) }),
            el('td', { texto: `${r.acertoPct}%` }),
            el('td', { texto: r.triagemMedia !== undefined ? `${r.triagemMedia}/100` : '—' }),
            el('td', { texto: textoDuracao(r.tempoResposta ?? 0) }),
            el('td', { texto: `${Math.round(r.colapsoMax)}%` }),
            el('td', { texto: partida.adaptacaoPct?.[dia] !== undefined ? `${partida.adaptacaoPct[dia]}%` : '—' })
          ])
        )
      )
    ])
  ]);
}
