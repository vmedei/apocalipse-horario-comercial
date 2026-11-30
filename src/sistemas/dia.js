// @ts-check
// Monta as chamadas de um dia aplicando as adaptações em vigor (seção 7 do ROADMAP):
// cada chamada com `mitigada_por` de uma adaptação ativa some com probabilidade `reducao`
// (ocorrência evitada) e, se ficar, tem a gravidade reduzida em `reducao_gravidade`.
// O sorteio usa semente: a mesma semente e as mesmas escolhas geram o mesmo dia.

import { criarAleatorio } from './aleatorio.js';

/**
 * @template {{ id: string, mitigada_por?: string | null, arco?: string, gravidade: number }} C
 * @param {C[]} chamadas
 * @param {import('./orcamento.js').Investimento[]} ativas  adaptações valendo neste dia
 * @param {number} semente
 * @returns {{ chamadas: C[], evitadas: C[], amenizadas: C[] }}
 */
export function montarDia(chamadas, ativas, semente) {
  const sorteio = criarAleatorio(semente);
  const ficam = [];
  const evitadas = [];
  const amenizadas = [];
  for (const c of chamadas) {
    // Um sorteio por chamada, sempre, para que comprar uma obra não mude o sorteio das outras.
    const tirada = sorteio.proximo();
    const adaptacao = c.arco ? undefined : ativas.find((a) => a.id === c.mitigada_por);
    if (!adaptacao) {
      ficam.push(c);
      continue;
    }
    if (tirada < (adaptacao.efeito.reducao ?? 0)) {
      evitadas.push(c);
      continue;
    }
    const menos = adaptacao.efeito.reducao_gravidade ?? 0;
    if (menos > 0 && c.gravidade > 1) {
      const amenizada = { ...c, gravidade: Math.max(1, c.gravidade - menos) };
      amenizadas.push(amenizada);
      ficam.push(amenizada);
    } else {
      ficam.push(c);
    }
  }
  return { chamadas: ficam, evitadas, amenizadas };
}
