// @ts-check
// Tela da central (wireframe: referencias/wireframes/tela2_jogo_hud.png).
// Um expediente (dia 1 a 5): relógio, fila viva, veículos, Colapso, demissão e tutorial.

import { el } from '../ui/dom.js';
import { irPara } from '../roteador.js';
import { estado, parametros, lerSalvo, salvar, atualizarEstado } from '../estado.js';
import { ouvir, emitir } from '../eventos.js';
import { iconeOcorrencia, iconeOrgao } from '../ui/icones.js';
import { criarMapa } from '../ui/mapa.js';
import { criarTutorial } from '../ui/tutorial.js';
import { horaDoJogo, textoDuracao } from '../sistemas/relogio.js';
import {
  criarExpediente,
  avancar,
  atender,
  perguntar,
  respondendo,
  despachar,
  porEmEspera,
  tempoRestanteEmLinha,
  emEsperaPorOrgao,
  livres,
  resumoDoDia,
  definirColapso,
  dispararChamada,
  terminarAgora
} from '../sistemas/expediente.js';
import orgaos from '../dados/orgaos.json';
import bairros from '../dados/bairros.json';
import personagens from '../dados/personagens.json';
import rotulos from '../dados/rotulos.json';
import dicas from '../dados/dicas_socorro.json';
import tutorialPassos from '../dados/tutorial.json';
import escritorio from '../dados/escritorio.json';
import { chamadasDoDia } from '../dados/chamadas.js';
import { BALANCO } from '../config/balanco.js';
import { registrarDia, novaPartida } from '../sistemas/partida.js';
import { adaptacoesAtivas, frotaExtra } from '../sistemas/orcamento.js';
import { montarDia } from '../sistemas/dia.js';
import { eventoChamada, eventoColapso, eventoFimDoDia, eventoLigacaoCaiu } from '../sistemas/telemetria.js';
import { registrar } from '../telemetria.js';
import { salvarPonto } from '../salvamento.js';
import investimentos from '../dados/investimentos.json';
import { GRUPOS, perguntasDisponiveis, perguntaDoCatalogo, respostaPara, tipoDaPergunta, estadoEndereco } from '../sistemas/triagem.js';

/** Maior passo de tempo por quadro (evita saltos se o navegador travar). */
const PASSO_MAXIMO = 0.25;

/** @param {HTMLElement} container */
export function telaJogo(container) {
  /** @type {import('../sistemas/expediente.js').Expediente} */
  const dia = estado.dia;
  // As adaptações em vigor tiram (ou amenizam) parte das ocorrências; os reforços aumentam a frota.
  const partidaHoje = estado.partida ?? novaPartida(dia);
  const montado = montarDia(chamadasDoDia(dia), adaptacoesAtivas(partidaHoje, investimentos, dia), estado.semente * 31 + dia);
  const chamadasHoje = montado.chamadas;
  let exp = criarExpediente({
    chamadas: chamadasHoje,
    orgaos,
    semente: estado.semente + dia,
    adaptativo: true,
    frotaExtra: frotaExtra(partidaHoje, investimentos, dia)
  });
  const salaDoDia = escritorio[String(dia)];
  /** @type {{ resolvida: any } | null} */
  let ultimo = null;
  let encerrado = false;
  let rafId = 0;
  let anterior = performance.now();
  let estourouAlguma = false;
  let avisouSemVeiculo = false;
  /** Falas da central sobre veículos, por chamada (aparecem na transcrição). */
  /** @type {Map<string, string[]>} */
  const avisos = new Map();
  let temporizadorDica = 0;

  const nomeBairro = (id) => bairros.find((b) => b.id === id)?.nome ?? id;
  const pessoaDe = (chamada) => personagens[chamada.personagem] ?? { nome: 'Pessoa', descricao: '' };
  /**
   * Quem está na linha, do ponto de vista da central: a partir do dia 2 os moradores
   * conhecidos só aparecem pelo nome depois de se apresentarem na ligação.
   */
  const pessoaNaLinha = (chamada, feitas) => {
    const p = pessoaDe(chamada);
    if (dia === 1 || !p.apelido) return { ...p, conhecida: true };
    const ouvido = [chamada.fala_inicial, ...feitas.map((id) => respostaPara(chamada, id))].join(' ');
    return ouvido.includes(p.apelido) ? { ...p, conhecida: true } : { nome: rotulos.pessoa_desconhecida, descricao: '', conhecida: false };
  };

  // ---------- Barra superior ----------
  const relogio = el('span', { class: 'relogio', role: 'timer', 'aria-live': 'off' }, ['08:00']);
  const indicadorPausa = el('span', { class: 'etiqueta pausa', hidden: true, texto: '⏸ pausado' });
  const barraColapso = el('progress', { max: '100', value: '0', 'aria-label': 'Medidor de Colapso' });
  const textoColapso = el('span', { class: 'valor-colapso', texto: '0%' });
  const listaFrota = el('ul', { class: 'frota', 'aria-label': 'Veículos livres por órgão' });

  // Na sala 3D, o Colapso vai para o monitor da esquerda e a frota para baixo do mapa (data-bloco);
  // relógio, dia e escritório aparecem nos objetos da sala e o resto da barra vira um canto do HUD.
  const medidorColapso = el('div', { class: 'medidor-colapso', 'data-bloco': 'colapso' }, [
    el('span', { class: 'rotulo-pequeno', texto: 'Colapso' }),
    barraColapso,
    textoColapso
  ]);
  const barra = el('header', { class: 'barra-superior' }, [
    el('span', { class: 'relogio-caixa no-cenario' }, [el('span', { 'aria-hidden': 'true', texto: '🕗' }), relogio]),
    el('span', { class: 'etiqueta no-cenario', texto: `Dia ${dia} de 5` }),
    salaDoDia
      ? el('span', { class: 'etiqueta escritorio no-cenario', title: 'Situação do escritório da central' }, [
          el('span', { 'aria-hidden': 'true', texto: `${salaDoDia.icone} ` }),
          salaDoDia.texto
        ])
      : null,
    indicadorPausa,
    medidorColapso,
    el('div', { class: 'bloco-frota', 'data-bloco': 'frota' }, [el('p', { class: 'rotulo-coluna rotulo-frota', texto: 'Veículos livres' }), listaFrota]),
    el('div', { class: 'acoes-barra' }, [
      el('button', {
        type: 'button',
        class: 'botao-redondo',
        'aria-label': 'Ver o tutorial da Dona Socorro de novo',
        texto: '?',
        aoClicar: () => tutorial.iniciar([...tutorialPassos.inicio, ...(exp.ativa ? tutorialPassos.primeira_chamada : [])])
      }),
      el('button', { type: 'button', class: 'botao-secundario', texto: '☰ Menu', aoClicar: () => irPara('menu') })
    ])
  ]);

  // ---------- Colunas ----------
  const tituloFila = el('h2', { class: 'rotulo-coluna', id: 'titulo-fila', texto: 'Fila de chamadas (0)' });
  const listaFila = el('ol', { class: 'lista-fila', 'aria-live': 'polite', 'aria-relevant': 'additions' });
  const filaVazia = el('p', { class: 'nota', texto: 'Nenhuma ligação esperando.' });
  const fila = el('section', { class: 'coluna fila', id: 'aba-fila', 'data-bloco': 'fila', 'aria-labelledby': 'titulo-fila' }, [tituloFila, listaFila, filaVazia]);

  const painelChamada = el('div', { class: 'conteudo-chamada' });
  const chamadaAtiva = el('section', { class: 'coluna chamada-ativa', id: 'aba-chamada', 'data-bloco': 'chamada', 'aria-labelledby': 'titulo-chamada' }, [
    el('h2', { class: 'rotulo-coluna', id: 'titulo-chamada', texto: 'Chamada ativa' }),
    painelChamada
  ]);

  const mapa = criarMapa(bairros);
  const colunaMapa = el('section', { class: 'coluna mapa', id: 'aba-mapa', 'data-bloco': 'mapa', 'aria-labelledby': 'titulo-mapa' }, [
    el('h2', { class: 'rotulo-coluna', id: 'titulo-mapa', texto: 'Mapa de Porto Ameno' }),
    el('div', { class: 'mapa-area' }, [mapa.elemento])
  ]);

  // ---------- Abas (celular) ----------
  const corpo = el('div', { class: 'corpo', 'data-aba': 'chamada' }, [fila, chamadaAtiva, colunaMapa]);
  const botoesAba = /** @type {Record<string, HTMLElement>} */ ({});
  const abas = el(
    'div',
    { class: 'abas', role: 'tablist', 'aria-label': 'Áreas da central' },
    [
      ['fila', 'Fila'],
      ['chamada', 'Chamada'],
      ['mapa', 'Mapa']
    ].map(([id, rotulo]) => {
      const b = el('button', {
        type: 'button',
        role: 'tab',
        'aria-controls': `aba-${id}`,
        'aria-selected': String(id === 'chamada'),
        texto: rotulo,
        aoClicar: () => mudarAba(id)
      });
      botoesAba[id] = b;
      return b;
    })
  );

  function mudarAba(id) {
    corpo.dataset.aba = id;
    for (const [chave, b] of Object.entries(botoesAba)) b.setAttribute('aria-selected', String(chave === id));
  }

  // ---------- Balão de dicas da Dona Socorro ----------
  const textoDica = el('p', {});
  const balaoDica = el('aside', { class: 'balao-socorro', role: 'status', hidden: true }, [
    el('span', { class: 'retrato pequeno', 'aria-hidden': 'true', texto: 'DS' }),
    textoDica,
    el('button', { type: 'button', class: 'botao-fechar', 'aria-label': 'Fechar dica', texto: '✕', aoClicar: () => (balaoDica.hidden = true) })
  ]);

  function dar(chaveDica) {
    const frase = dicas[chaveDica];
    if (!frase) return;
    textoDica.replaceChildren(el('strong', { texto: 'Dona Socorro: ' }), `“${frase}”`);
    balaoDica.hidden = false;
    clearTimeout(temporizadorDica);
    temporizadorDica = window.setTimeout(() => (balaoDica.hidden = true), 7000);
  }

  const raiz = el('div', { class: 'tela tela-jogo' }, [
    el('h1', { class: 'visualmente-oculto', texto: 'Central de Emergência de Porto Ameno' }),
    barra,
    abas,
    corpo,
    balaoDica
  ]);
  const tutorial = criarTutorial(raiz, { aoMudarAba: mudarAba });
  raiz.append(tutorial.elemento);
  container.append(raiz);

  // ---------- Desenho ----------

  /** @type {Map<string, HTMLElement>} */
  const textosEspera = new Map();

  function desenharFila() {
    textosEspera.clear();
    tituloFila.textContent = `Fila de chamadas (${exp.fila.length})`;
    botoesAba.fila.textContent = exp.fila.length ? `Fila (${exp.fila.length})` : 'Fila';
    filaVazia.hidden = exp.fila.length > 0;
    listaFila.replaceChildren(
      ...exp.fila.map((item) => {
        const c = item.chamada;
        const espera = el('span', { class: 'espera' });
        textosEspera.set(c.id, espera);
        const estourou = exp.tempo - item.chegouEm > c.tempo_limite;
        // Com uma chamada em linha, clicar em outra põe a atual em espera e troca.
        const acao = exp.ativa ? 'Pôr a atual em espera e atender' : item.emEspera ? 'Retomar' : 'Atender';
        // Chamada em espera por um veículo: avisa quando ele estiver livre.
        const desejado = item.orgaoDesejado;
        const veiculoVoltou = Boolean(desejado && livres(exp, desejado) > 0);
        const marca = item.emEspera
          ? desejado
            ? veiculoVoltou
              ? `✔ ${desejado} livre: retome e despache`
              : `⏸ em espera · aguarda ${iconeOrgao(desejado)} ${desejado}`
            : `⏸ em espera · ${item.perguntas?.length ?? 0} ${item.perguntas?.length === 1 ? 'pergunta feita' : 'perguntas feitas'}`
          : null;
        return el('li', {}, [
          el(
            'button',
            {
              type: 'button',
              class: ['cartao-chamada', estourou ? 'estourou' : '', item.emEspera ? 'em-espera' : '', veiculoVoltou ? 'pronta' : ''].filter(Boolean).join(' '),
              'aria-label': `${acao}: ${c.titulo_fila}, ${nomeBairro(c.bairro)}${marca ? `, ${marca}` : ''}${estourou ? ', esperando demais' : ''}`,
              aoClicar: () => atenderChamada(c.id)
            },
            [
              el('span', { class: 'icone-cartao', 'aria-hidden': 'true', texto: iconeOcorrencia(c.icone) }),
              el('span', { class: 'texto-cartao' }, [
                el('strong', { texto: c.titulo_fila }),
                el('span', { class: 'suave', texto: nomeBairro(c.bairro) }),
                marca ? el('span', { class: veiculoVoltou ? 'marca-espera pronta' : 'marca-espera', texto: marca }) : null,
                espera,
                estado.gabarito ? el('span', { class: 'gabarito', texto: `gabarito: ${c.trote ? 'trote' : c.orgao_correto}` }) : null
              ])
            ]
          )
        ]);
      })
    );
    atualizarEsperas();
  }

  function atualizarEsperas() {
    for (const item of exp.fila) {
      const span = textosEspera.get(item.chamada.id);
      if (!span) continue;
      const espera = exp.tempo - item.chegouEm;
      const estourou = espera > item.chamada.tempo_limite;
      const texto = `${estourou ? '⚠ ' : ''}esperando ${textoDuracao(espera)}`;
      if (span.textContent !== texto) span.textContent = texto;
      const cartao = span.closest('.cartao-chamada');
      if (cartao && estourou !== cartao.classList.contains('estourou')) cartao.classList.toggle('estourou', estourou);
    }
  }

  function desenharFrota() {
    listaFrota.replaceChildren(
      ...orgaos.map((o) => {
        const n = livres(exp, o.id);
        const total = exp.frotaTotal[o.id] ?? o.frota_inicial;
        const esperando = emEsperaPorOrgao(exp, o.id).length;
        return el('li', { class: n === 0 ? 'etiqueta esgotado' : 'etiqueta', title: `${o.nome}: ${n} de ${total} livres${esperando ? `, ${esperando} em espera por ele` : ''}` }, [
          `${o.id} `,
          el('span', { 'aria-hidden': 'true', texto: iconeOrgao(o.id) }),
          ` ${n}/${total}`,
          esperando ? el('span', { class: 'fila-orgao', texto: ` · ⏸${esperando}` }) : null
        ]);
      })
    );
  }

  function desenharColapso() {
    barraColapso.setAttribute('value', String(exp.colapso));
    textoColapso.textContent = `${Math.round(exp.colapso)}%`;
    barra.classList.toggle('colapso-alto', exp.colapso >= 70);
    medidorColapso.classList.toggle('colapso-alto', exp.colapso >= 70);
  }

  function desenharChamada() {
    const ativa = exp.ativa;
    if (!ativa) {
      const blocos = [];
      if (ultimo?.resolvida) blocos.push(feedbackDe(ultimo.resolvida));
      else if (ultimo?.caiu) blocos.push(avisoLigacaoCaiu(ultimo.caiu, ultimo.delta));
      if (exp.fila.length) {
        const maisAntiga = exp.fila[0];
        blocos.push(
          el('div', { class: 'sem-chamada' }, [
            el('p', { texto: `${exp.fila.length === 1 ? 'Há 1 ligação' : `Há ${exp.fila.length} ligações`} na fila. Escolha qual atender.` }),
            el('button', {
              type: 'button',
              class: 'botao-principal',
              texto: '📞 Atender a mais antiga',
              aoClicar: () => atenderChamada(maisAntiga.chamada.id)
            })
          ])
        );
      } else {
        blocos.push(el('p', { class: 'sem-chamada suave', texto: 'Aguardando ligações…' }));
      }
      painelChamada.replaceChildren(...blocos);
      return;
    }

    const c = ativa.chamada;
    const aguardando = respondendo(exp);
    // A última pergunta só conta como ouvida quando a resposta chega.
    const ouvidas = aguardando ? ativa.perguntas.slice(0, -1) : ativa.perguntas;
    const pessoa = pessoaNaLinha(c, ouvidas);
    const quem = pessoa.conhecida ? pessoa.nome : rotulos.quem_liga;
    const transcricao = el('ol', { class: 'transcricao', 'aria-live': 'polite', 'aria-label': 'Transcrição da ligação' }, [
      fala(quem, `“${c.fala_inicial}”`, 'pessoa'),
      ...ativa.perguntas.flatMap((id, i) => {
        const p = perguntaDoCatalogo(id);
        if (!p) return [];
        const esperando = aguardando && i === ativa.perguntas.length - 1;
        return [
          fala('Você', p.texto, 'atendente'),
          esperando ? fala(quem, rotulos.respondendo, 'pessoa digitando') : fala(quem, `“${respostaPara(c, id)}”`, 'pessoa')
        ];
      }),
      // O que a central disse sobre os veículos ("no momento não há veículos…").
      ...(avisos.get(c.id) ?? []).map((texto) => fala('Você', `“${texto}”`, 'atendente aviso'))
    ]);

    const disponiveis = perguntasDisponiveis(ativa.perguntas);
    const perguntas = el(
      'div',
      { class: 'perguntas' },
      GRUPOS.map((g) =>
        el('div', { class: 'grupo-perguntas', role: 'group', 'aria-label': g.nome }, [
          el('span', { class: 'rotulo-grupo', texto: g.nome }),
          ...disponiveis
            .filter((p) => p.grupo === g.id)
            .map((p) => {
              const feita = ativa.perguntas.includes(p.id);
              const texto = `${feita ? '✓ ' : ''}${p.curto}${estado.gabarito ? ` [${tipoDaPergunta(c, p.id)}]` : ''}`;
              return el('button', {
                type: 'button',
                class: feita ? 'chip feito' : 'chip',
                'data-pergunta': p.id,
                title: p.texto,
                'aria-label': `${p.texto}${feita ? ' (já perguntado)' : ''}`,
                disabled: feita || aguardando,
                texto,
                aoClicar: () => aplicar(perguntar(exp, p.id))
              });
            })
        ])
      )
    );

    const endereco = estadoEndereco(c, ouvidas);

    // Tempo máximo em linha: depois dele a pessoa desliga.
    textoLinha = el('span', { class: 'texto-linha' });
    barraLinha = el('progress', { max: String(BALANCO.tempoMaximoLinhaSegundos), value: '0', 'aria-hidden': 'true' });
    const linha = el('div', { class: 'tempo-linha' }, [
      textoLinha,
      barraLinha,
      el('button', {
        type: 'button',
        class: 'botao-secundario botao-espera',
        texto: '⏸ Pôr em espera',
        title: 'Devolve a ligação para a fila, com as perguntas já feitas, para você atender outra',
        aoClicar: () => aplicar(porEmEspera(exp))
      })
    ]);

    const ficha = el(
      'dl',
      { class: 'ficha' },
      [
        ['Bairro', nomeBairro(c.bairro), null],
        ['Endereço', rotulos.estado_endereco[endereco], `endereco-${endereco}`],
        ...ouvidas.map((id) => [perguntaDoCatalogo(id)?.rotulo ?? id, respostaPara(c, id), null])
      ].flatMap(([rotulo, valor, classe]) => [el('dt', { texto: rotulo }), el('dd', { class: classe, texto: valor })])
    );

    painelChamada.replaceChildren(
      el('div', { class: 'cabecalho-chamada' }, [
        el('span', { class: 'retrato', 'aria-hidden': 'true', texto: pessoa.conhecida ? iniciais(pessoa.nome) : '?' }),
        el('div', {}, [
          el('p', { class: 'nome-pessoa' }, [el('strong', { texto: pessoa.nome }), el('span', { class: 'suave', texto: ` · ${nomeBairro(c.bairro)}` })]),
          el('p', { class: 'murmurio suave' }, [
            el('span', { 'aria-hidden': 'true', texto: '〰 ' }),
            `murmúrio · ${rotulos.emocoes[c.emocao] ?? c.emocao}`,
            el('span', { 'aria-hidden': 'true', texto: ' 〰' })
          ])
        ])
      ]),
      linha,
      avisoVeiculo(ativa) ?? '', // replaceChildren escreveria "null"
      transcricao,
      el('h3', { class: 'rotulo-coluna', texto: 'Perguntar' }),
      perguntas,
      el('h3', { class: 'rotulo-coluna', texto: 'Despachar para' }),
      el('div', { class: 'despacho' }, [
        el(
          'div',
          { class: 'grade-despacho' },
          orgaos.map((o) => {
            const n = livres(exp, o.id);
            const situacao = n > 0 ? `${n} ${n === 1 ? 'livre' : 'livres'}` : 'sem veículo';
            return el(
              'button',
              {
                type: 'button',
                class: n === 0 ? 'botao-orgao sem-veiculo' : 'botao-orgao',
                'data-orgao': o.id,
                'aria-label': n === 0 ? `${o.nome}, ${o.id}: sem veículo livre agora` : `Despachar para ${o.nome}, ${o.id}`,
                aoClicar: () => despacharPara(o.id)
              },
              [
                el('span', { class: 'numero', texto: o.id }),
                el('span', { class: 'nome-orgao', texto: o.nome }),
                el('span', { class: 'livres-orgao', texto: situacao })
              ]
            );
          })
        ),
        el('button', { type: 'button', class: 'botao-trote', texto: '✕ Encerrar como trote', aoClicar: () => despacharPara('trote') }),
        estado.gabarito ? el('p', { class: 'gabarito', texto: `Gabarito: ${c.trote ? 'trote' : c.orgao_correto}` }) : null
      ]),
      el('h3', { class: 'rotulo-coluna', texto: 'Ficha da ocorrência' }),
      ficha
    );
    transcricao.scrollTop = transcricao.scrollHeight;
    atualizarLinha();
  }

  /** @type {HTMLElement | null} */
  let textoLinha = null;
  /** @type {HTMLElement | null} */
  let barraLinha = null;

  function atualizarLinha() {
    if (!exp.ativa || !textoLinha || !barraLinha) return;
    const resta = tempoRestanteEmLinha(exp);
    const acabando = resta <= BALANCO.tempoMaximoLinhaSegundos * 0.25;
    const texto = `${acabando ? '⚠ ' : '📞 '}tempo em linha: ${textoDuracao(resta)}${acabando ? ' · a pessoa vai desligar' : ''}`;
    if (textoLinha.textContent !== texto) textoLinha.textContent = texto;
    barraLinha.setAttribute('value', String(resta));
    const caixa = textoLinha.parentElement;
    if (caixa && acabando !== caixa.classList.contains('acabando')) caixa.classList.toggle('acabando', acabando);
  }

  /** Faixa sobre o veículo que o atendente tentou acionar: sem veículo agora, ou já voltou. */
  function avisoVeiculo(ativa) {
    const orgao = ativa.orgaoDesejado;
    if (!orgao) return null;
    const o = orgaos.find((x) => x.id === orgao);
    const voltou = livres(exp, orgao) > 0;
    return el('p', { class: voltou ? 'aviso-veiculo pronto' : 'aviso-veiculo', role: 'status' }, [
      el('span', { 'aria-hidden': 'true', texto: voltou ? '✔ ' : '🚫 ' }),
      voltou
        ? `O ${o?.veiculo ?? 'veículo'} do ${orgao} está livre. Pode despachar.`
        : `Sem ${o?.veiculo ?? 'veículo'} livre no ${orgao} agora. Ponha em espera e volte quando ele estiver livre (a barra lá em cima mostra).`
    ]);
  }

  function avisoLigacaoCaiu(chamada, delta) {
    return el('div', { class: 'feedback erro', role: 'alert' }, [
      el('p', { class: 'titulo-feedback' }, [el('span', { class: 'icone-feedback', 'aria-hidden': 'true', texto: '📵' }), 'A pessoa desligou']),
      el('p', { class: 'suave', texto: `${chamada.titulo_fila} · ${nomeBairro(chamada.bairro)}` }),
      el('p', { texto: `A ligação passou de ${textoDuracao(BALANCO.tempoMaximoLinhaSegundos)} em linha. Pergunte o essencial e despache, ou ponha em espera para atender outra.` }),
      delta ? el('p', { class: 'suave', texto: `Medidor de Colapso: +${delta}` }) : null
    ]);
  }

  function feedbackDe(r) {
    const delta = r.resultado.deltaColapso + (r.deltaEndereco ?? 0);
    const sinal = delta > 0 ? `+${delta}` : String(delta);
    const t = r.triagem;
    return el('div', { class: r.resultado.acertou ? 'feedback acerto' : 'feedback erro', role: 'alert' }, [
      el('p', { class: 'titulo-feedback' }, [
        el('span', { class: 'icone-feedback', 'aria-hidden': 'true', texto: r.resultado.acertou ? '✔' : '✖' }),
        r.resultado.acertou ? 'Acertou!' : tituloErro(r.resultado.tipo)
      ]),
      el('p', { class: 'suave', texto: `${r.chamada.titulo_fila} · ${pessoaDe(r.chamada).nome}` }),
      el('p', { class: 'fala-atendente' }, [
        el('strong', { texto: 'Você: ' }),
        `“${r.escolha === 'trote' ? rotulos.falas_atendente.trote : rotulos.falas_atendente.despachado}”`
      ]),
      el('p', { texto: r.resultado.motivo }),
      t
        ? el('p', { class: 'nota-triagem' }, [
            el('strong', { texto: `Triagem: ${t.total}/100` }),
            r.chamada.trote ? '' : ` · endereço ${rotulos.estado_endereco[t.estadoEndereco]}`
          ])
        : null,
      t?.faltaram.length ? el('p', { class: 'suave', texto: `Faltou perguntar: ${t.faltaram.join(' · ')}` }) : null,
      t?.desnecessarias.length
        ? el('p', { class: 'suave', texto: `Perguntas desnecessárias (−${t.penalidade}): ${t.desnecessarias.join(' · ')}` })
        : null,
      r.deltaEndereco > 0
        ? el('p', { class: 'suave', texto: `Sem endereço confirmado, o veículo vai procurar o local: chega mais tarde e a ocorrência piora (+${r.deltaEndereco} no Colapso).` })
        : null,
      el('p', { class: 'suave', texto: `Medidor de Colapso: ${sinal}` })
    ]);
  }

  // ---------- Ações do jogador ----------

  function atenderChamada(id) {
    // Trocar de chamada: a que está em linha vai para a espera.
    if (exp.ativa && exp.ativa.chamada.id !== id) aplicar(porEmEspera(exp));
    aplicar(atender(exp, id));
    mudarAba('chamada');
    if (!lerSalvo('tutorial_chamada_visto', false)) {
      salvar('tutorial_chamada_visto', true);
      // Espera o desenho da chamada para destacar as partes certas.
      requestAnimationFrame(() => tutorial.iniciar(tutorialPassos.primeira_chamada));
    }
  }

  function despacharPara(escolha) {
    aplicar(despachar(exp, escolha));
  }

  // ---------- Eventos do expediente ----------

  /** @param {{ exp: typeof exp, eventos: {tipo: string, [k: string]: any}[] }} r */
  function aplicar(r) {
    exp = r.exp;
    let fila = false;
    let chamada = false;
    let frota = false;
    let colapso = false;
    for (const e of r.eventos) {
      if (e.tipo === 'chamada_chegou') {
        fila = true;
        if (!exp.ativa) chamada = true;
        tocar();
        emitir('sala_telefone');
      } else if (e.tipo === 'chamada_estourou') {
        fila = true;
        if (!estourouAlguma) {
          estourouAlguma = true;
          dar('fila_estourando');
        }
      } else if (e.tipo === 'chamada_atendida' || e.tipo === 'pergunta_feita' || e.tipo === 'resposta_chegou') {
        fila = true;
        chamada = true;
      } else if (e.tipo === 'chamada_resolvida') {
        ultimo = { resolvida: e.resolvida };
        registrar(eventoChamada(dia, e.resolvida));
        fila = chamada = frota = colapso = true;
        const res = e.resolvida.resultado;
        if (!res.acertou) {
          if (res.tipo === 'orgao_errado') dar(`erro_orgao_${e.resolvida.chamada.orgao_correto}`);
          else dar(res.tipo);
        }
      } else if (e.tipo === 'veiculo_partiu' || e.tipo === 'veiculo_voltou') {
        frota = true;
        // A fila mostra quando o veículo de uma chamada em espera voltou.
        if (exp.fila.some((i) => i.orgaoDesejado === e.missao.orgao)) fila = true;
        if (exp.ativa) chamada = true;
      } else if (e.tipo === 'sem_veiculo') {
        // A central avisa a pessoa; o atendente decide pôr em espera.
        const lista = avisos.get(e.chamada.id) ?? [];
        if (lista.at(-1) !== rotulos.falas_atendente.sem_veiculo) avisos.set(e.chamada.id, [...lista, rotulos.falas_atendente.sem_veiculo]);
        chamada = true;
        if (!avisouSemVeiculo) {
          avisouSemVeiculo = true;
          dar('sem_veiculo');
        }
      } else if (e.tipo === 'chamada_em_espera') {
        fila = chamada = true;
      } else if (e.tipo === 'ligacao_caiu') {
        ultimo = { caiu: e.chamada, delta: e.delta };
        registrar(eventoLigacaoCaiu(dia, e.chamada));
        fila = chamada = colapso = true;
        dar('ligacao_caiu');
      } else if (e.tipo === 'colapso_mudou') {
        colapso = true;
      } else if (e.tipo === 'ritmo_mudou') {
        if (e.motivo === 'errando') dar('ritmo_lento');
        else if (e.motivo === 'acertando' && e.de >= 1) dar('ritmo_rapido');
      } else if (e.tipo === 'colapsou') {
        encerrar('colapso');
      } else if (e.tipo === 'dia_terminou') {
        encerrar('expediente');
      }
    }
    if (fila) desenharFila();
    if (chamada) desenharChamada();
    if (frota) desenharFrota();
    if (colapso) desenharColapso();
  }

  function encerrar(motivo) {
    if (encerrado) return;
    encerrado = true;
    cancelAnimationFrame(rafId);
    const dados = { resumo: resumoDoDia(exp), hora: horaDoJogo(exp.tempo), dia };
    raiz.classList.add(motivo === 'colapso' ? 'encerrando-colapso' : 'encerrando');
    if (motivo === 'expediente') {
      salvar('concluiu_dia_1', true);
      atualizarEstado({ partida: registrarDia(estado.partida ?? novaPartida(dia), dia, exp, montado) });
      registrar(eventoFimDoDia(dia, estado.partida?.dias[dia], estado.partida?.adaptacaoPct?.[dia]));
      salvarPonto('relatorio');
      window.setTimeout(() => irPara('relatorio', dados), 1200);
    } else {
      registrar(eventoColapso(dia, dados.hora));
      window.setTimeout(() => irPara('demitido', dados), 1200);
    }
  }

  function tocar() {
    relogio.closest('.relogio-caixa')?.classList.remove('tocando');
    // Força o navegador a reiniciar a animação.
    void relogio.offsetWidth;
    relogio.closest('.relogio-caixa')?.classList.add('tocando');
  }

  // ---------- Laço do jogo ----------

  const pausado = () => tutorial.ativo() || document.hidden;

  function quadro(agora) {
    const dt = Math.min(PASSO_MAXIMO, (agora - anterior) / 1000);
    anterior = agora;
    const parado = pausado();
    if (indicadorPausa.hidden !== !parado) indicadorPausa.hidden = !parado;
    if (!parado) aplicar(avancar(exp, dt * estado.velocidade));
    const hora = horaDoJogo(exp.tempo);
    if (relogio.textContent !== hora) {
      relogio.textContent = hora;
      emitir('relogio_do_jogo', { hora, dia });
    }
    atualizarEsperas();
    atualizarLinha();
    mapa.atualizar(exp);
    // A sala 3D (se estiver ligada) reage ao expediente: fila, Colapso e veículos na rua.
    emitir('sala_jogo', { tempo: exp.tempo, fila: exp.fila.length, colapso: exp.colapso, missoes: exp.missoes, frota: exp.frotaTotal });
    if (!encerrado) rafId = requestAnimationFrame(quadro);
  }

  // ---------- Depuração e estado ----------

  const pararDeOuvirEstado = ouvir('estado_mudou', () => {
    desenharFila();
    desenharChamada();
  });

  const pararDeOuvirDebug = ouvir('debug', (cmd) => {
    if (encerrado) return;
    if (cmd.comando === 'colapso') aplicar(definirColapso(exp, cmd.valor));
    else if (cmd.comando === 'terminar') aplicar(terminarAgora(exp));
    else if (cmd.comando === 'disparar') {
      // Também dá para disparar uma ocorrência que a adaptação evitou (para testar).
      const c = chamadasHoje.find((x) => x.id === cmd.chamadaId) ?? chamadasDoDia(dia).find((x) => x.id === cmd.chamadaId);
      if (c) aplicar(dispararChamada(exp, c));
    }
  });

  if (parametros.debug) Object.assign(window, { jogo: { ...(/** @type {any} */ (window).jogo ?? {}), expediente: () => exp } });

  // ---------- Início ----------

  desenharFila();
  desenharFrota();
  desenharColapso();
  desenharChamada();
  mapa.atualizar(exp);

  if (!lerSalvo('tutorial_inicio_visto', false)) {
    salvar('tutorial_inicio_visto', true);
    tutorial.iniciar(tutorialPassos.inicio);
  }

  rafId = requestAnimationFrame((t) => {
    anterior = t;
    quadro(t);
  });

  return () => {
    encerrado = true;
    cancelAnimationFrame(rafId);
    clearTimeout(temporizadorDica);
    pararDeOuvirEstado();
    pararDeOuvirDebug();
  };
}

function fala(quem, texto, lado) {
  return el('li', { class: `fala ${lado}` }, [el('span', { class: 'quem', texto: quem }), el('span', { class: 'texto-fala', texto })]);
}

function tituloErro(tipo) {
  if (tipo === 'trote_despachado') return 'Era trote!';
  if (tipo === 'real_como_trote') return 'Não era trote!';
  return 'Encaminhamento errado';
}

function iniciais(nome) {
  return nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}
