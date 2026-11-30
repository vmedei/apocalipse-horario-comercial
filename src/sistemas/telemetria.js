// @ts-check
// Telemetria (seção 8 do ROADMAP): o que registrar de cada sessão e como virar CSV.
// Funções puras; quem guarda no navegador é src/telemetria.js.

/** Colunas do CSV, na ordem. `registro` é o nome do evento. */
export const COLUNAS = Object.freeze([
  'codigo',
  'momento',
  'registro',
  'dia',
  'id',
  'evento',
  'climatica',
  'segundos_na_fila',
  'segundos_em_linha',
  'perguntas_feitas',
  'nota_triagem',
  'orgao_escolhido',
  'orgao_correto',
  'acertou',
  'foi_trote',
  'marcou_trote',
  'aguardou_veiculo',
  'acerto_pct',
  'tempo_medio',
  'atendidas',
  'evitadas',
  'colapso_max',
  'orcamento_adaptacao_pct',
  'tipo',
  'custo',
  'hora_jogo',
  'modo',
  'duracao_total',
  'estrelas',
  'dias_sobrevividos',
  'semente'
]);

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O e 1/I, que se confundem ao anotar

/**
 * Código curto da sessão, para o aluno anotar no questionário (ex.: AEHC-4F2K).
 * @param {() => number} aleatorio  número em [0, 1)
 */
export function codigoDeSessao(aleatorio) {
  let s = '';
  for (let i = 0; i < 4; i++) s += LETRAS[Math.floor(aleatorio() * LETRAS.length)];
  return `AEHC-${s}`;
}

const umaCasa = (n) => Math.round(n * 10) / 10;

/**
 * @param {number} dia
 * @param {any} r  chamada resolvida (expediente.js)
 */
export function eventoChamada(dia, r) {
  return {
    registro: 'chamada_atendida',
    dia,
    id: r.chamada.id,
    evento: r.chamada.evento ?? '',
    climatica: Boolean(r.chamada.climatica),
    segundos_na_fila: umaCasa(r.esperou),
    segundos_em_linha: umaCasa(r.emLinha),
    perguntas_feitas: r.perguntas.join(' '),
    nota_triagem: r.triagem?.total ?? '',
    orgao_escolhido: r.escolha,
    orgao_correto: r.chamada.orgao_correto ?? 'trote',
    acertou: Boolean(r.resultado.acertou),
    foi_trote: Boolean(r.chamada.trote),
    marcou_trote: r.escolha === 'trote',
    aguardou_veiculo: Boolean(r.aguardouVeiculo)
  };
}

/** A pessoa desligou por passar do tempo máximo em linha. */
export function eventoLigacaoCaiu(dia, chamada) {
  return { registro: 'ligacao_caiu', dia, id: chamada.id, evento: chamada.evento ?? '', foi_trote: Boolean(chamada.trote) };
}

/**
 * @param {number} dia
 * @param {any} resumo  resumo registrado na partida
 * @param {number | null | undefined} adaptacaoPct
 */
export function eventoFimDoDia(dia, resumo, adaptacaoPct) {
  return {
    registro: 'fim_do_dia',
    dia,
    acerto_pct: resumo.acertoPct,
    tempo_medio: umaCasa(resumo.tempoResposta ?? 0),
    atendidas: resumo.atendidas,
    evitadas: resumo.evitadas ?? 0,
    colapso_max: Math.round(resumo.colapsoMax),
    orcamento_adaptacao_pct: adaptacaoPct ?? ''
  };
}

/**
 * @param {number} dia  o dia para o qual o investimento foi comprado
 * @param {{ id: string, tipo: string, custo: number }} inv
 */
export function eventoInvestimento(dia, inv) {
  return { registro: 'investimento', dia, id: inv.id, tipo: inv.tipo, custo: inv.custo };
}

/** @param {number} dia @param {string} hora */
export function eventoColapso(dia, hora) {
  return { registro: 'colapso', dia, hora_jogo: hora };
}

/**
 * @param {{ modo: string, duracaoSegundos: number, estrelas: number, diasSobrevividos: number, semente: number }} s
 */
export function eventoSessao(s) {
  return {
    registro: 'sessao',
    modo: s.modo,
    duracao_total: Math.round(s.duracaoSegundos),
    estrelas: s.estrelas,
    dias_sobrevividos: s.diasSobrevividos,
    semente: s.semente
  };
}

/** Um valor para o CSV: números com vírgula decimal, booleanos como sim/não, aspas quando preciso. */
function celula(v) {
  if (v === undefined || v === null) return '';
  let t;
  if (typeof v === 'boolean') t = v ? 'sim' : 'não';
  else if (typeof v === 'number') t = String(v).replace('.', ',');
  else t = String(v);
  return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

/**
 * CSV separado por ponto e vírgula (abre direto no Excel e no LibreOffice em português).
 * @param {Record<string, any>[]} eventos
 */
export function paraCSV(eventos) {
  const linhas = [COLUNAS.join(';')];
  for (const e of eventos) linhas.push(COLUNAS.map((c) => celula(e[c])).join(';'));
  return linhas.join('\r\n') + '\r\n';
}
