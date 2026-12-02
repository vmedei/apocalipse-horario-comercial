// @ts-check
// Todos os números de balanceamento do jogo. São valores de partida:
// ajuste aqui depois dos testes, nunca espalhados pelo código.

export const BALANCO = Object.freeze({
  // Relógio
  duracaoDiaSegundos: 300, // 8:00 → 18:00 em tempo real
  horaInicio: 8,
  horaFim: 18,

  // Volume de chamadas
  chamadasPorDia: [8, 12, 16, 20, 24],
  fracaoClimaticaPorDia: [0, 0.4, 0.6, 0.75, 0.9],

  // Frota
  tempoMissaoSegundos: 35,

  // Orçamento (em milhares de reais)
  orcamentoPorDia: 200,

  // Medidor de Colapso (0 a 100)
  colapso: Object.freeze({
    maximo: 100,
    esperaEstouradaPorGravidade: 4, // a cada 10 s depois do tempo limite
    intervaloEsperaSegundos: 10,
    despachoErradoPorGravidade: 10,
    viaturaEmTrote: 5,
    realComoTrotePorGravidade: 15,
    acerto: -5,
    fimDoDia: -30,
    ligacaoCaiuPorGravidade: 5 // a pessoa desligou por passar do tempo máximo em linha
  }),

  // Atendimento
  tempoMaximoLinhaSegundos: 45, // depois disso a pessoa desliga (o tempo em espera não conta)

  // Triagem (perguntas e endereço)
  triagem: Object.freeze({
    pontosEncaminhamento: 50,
    pontosEndereco: Object.freeze({ confirmado: 20, aproximado: 10, nenhum: 0 }),
    pontosEssenciais: 30,
    penalidadeIrrelevante: 10,
    segundosResposta: 2, // tempo que a pessoa leva para responder cada pergunta
    // Sem endereço confirmado, o veículo demora mais e a ocorrência piora.
    fatorMissao: Object.freeze({ confirmado: 1, aproximado: 1.3, nenhum: 1.6 }),
    colapsoPorGravidade: Object.freeze({ confirmado: 0, aproximado: 2, nenhum: 4 })
  }),

  // Estrelas no fim do Modo Expediente
  estrelas: Object.freeze({
    duasAcertoMinimo: 0.7,
    tresAcertoMinimo: 0.8,
    tresAdaptacaoMinima: 0.3
  }),

  // Relatório do dia: metas de cada indicador (abaixo da meta, a Dona Socorro comenta)
  relatorio: Object.freeze({
    metaAcertoPct: 85,
    metaTriagem: 80,
    metaTempoRespostaSegundos: 25, // da chegada na fila até o despacho, em segundos reais
    metaAtendidasPct: 100,
    metaAdaptacaoPct: 30,
    // Jornal da noite
    jornalAcertoAltoPct: 85,
    jornalColapsoBaixo: 40, // "dia elogiado" só se o Colapso máximo ficou abaixo disso
    jornalAcertoBaixoPct: 60,
    jornalColapsoAlto: 70
  }),

  // Dificuldade adaptativa
  dificuldade: Object.freeze({
    janelaChamadas: 6,
    acertoAlto: 0.85,
    reducaoIntervaloAcertoAlto: 0.15,
    acertoBaixo: 0.5,
    aumentoIntervaloAcertoBaixo: 0.25,
    filaTranquila: 1 // só acelera se houver no máximo 1 ligação esperando
  }),

  // Modo Hora Extra
  horaExtra: Object.freeze({
    aumentoChamadasPorDia: 0.15,
    diasPorAumentoGravidade: 3,
    tetoReducaoAdaptacao: 0.6
  }),

  // Sala 3D reagindo ao expediente (série V)
  sala: Object.freeze({
    postitsMaximo: 8, // um post-it por ligação na fila
    colapsoPorPilhaDePapel: 15, // cada 15% de Colapso põe mais uma pilha de papel na mesa
    pilhasDePapelMaximo: 6,
    colapsoAlerta: 70, // a placa ALERTA acende
    diasSemColapsoLimite: 70, // um dia "com colapso" passou disto no Medidor
    segundosTelefoneTocando: 1.5
  })
});
