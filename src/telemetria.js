// @ts-check
// Guarda os eventos de telemetria no navegador (chave aehc_telemetria) e baixa o CSV.
// Tudo protegido: sem localStorage o jogo segue funcionando, só não guarda.

import { estado, lerSalvo, salvar } from './estado.js';
import { paraCSV } from './sistemas/telemetria.js';

const CHAVE = 'telemetria';
const LIMITE = 5000; // eventos guardados no navegador (os mais antigos saem primeiro)

/** @returns {Record<string, any>[]} */
export function lerEventos() {
  const lista = lerSalvo(CHAVE, []);
  return Array.isArray(lista) ? lista : [];
}

/**
 * Registra um evento da sessão atual.
 * @param {Record<string, any>} evento
 */
export function registrar(evento) {
  const completo = { codigo: estado.partida?.codigo ?? '', momento: new Date().toISOString(), ...evento };
  const lista = [...lerEventos(), completo].slice(-LIMITE);
  salvar(CHAVE, lista);
  return completo;
}

/** Eventos de uma sessão (pelo código). */
export function eventosDaSessao(codigo) {
  return lerEventos().filter((e) => e.codigo === codigo);
}

/**
 * Baixa o CSV de uma sessão (ou de todas, se `codigo` for vazio).
 * @param {string} [codigo]
 */
export function baixarCSV(codigo) {
  const eventos = codigo ? eventosDaSessao(codigo) : lerEventos();
  // BOM no começo: o Excel reconhece os acentos.
  const blob = new Blob(['﻿', paraCSV(eventos)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `apocalipse-${codigo || 'todas-as-sessoes'}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return eventos.length;
}
