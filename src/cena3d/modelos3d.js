// @ts-check
// Troca os objetos feitos em código pelos modelos em arquivo (public/modelos/*.glb), quando houver.
// A sala aparece na hora com as formas do código; cada modelo entra quando termina de baixar.
// Se um arquivo faltar ou vier quebrado, aquele objeto continua como estava.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { lerManifesto } from './manifesto.js';

const PASTA = './modelos/';

/**
 * Deixa o modelo com a cara da sala: cores chapadas e facetadas, como as formas do código.
 * Materiais "unlit" (telas, visores) continuam sem luz.
 * @param {THREE.Object3D} raiz
 */
function prepararMateriais(raiz) {
  raiz.traverse((o) => {
    const mesh = /** @type {THREE.Mesh} */ (o);
    if (!mesh.isMesh) return;
    const trocar = (/** @type {any} */ m) => {
      if (!m?.isMeshStandardMaterial) return m;
      const novo = new THREE.MeshLambertMaterial({
        color: m.color,
        map: m.map,
        transparent: m.transparent,
        opacity: m.opacity,
        alphaTest: m.alphaTest,
        side: m.side,
        vertexColors: m.vertexColors,
        flatShading: true
      });
      novo.name = m.name;
      m.dispose();
      return novo;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(trocar) : trocar(mesh.material);
  });
}

/** A partir desta distância (metros), um deslocamento na raiz do arquivo é tratado como engano. */
const DESLOCAMENTO_MAXIMO = 1.5;

/**
 * Editores às vezes salvam o objeto inteiro deslocado (por exemplo, arrastado para cima sem
 * querer). Como a posição na sala vem do jogo, a raiz do arquivo volta para a origem.
 * @param {THREE.Object3D} cena @param {string} arquivo
 */
function recentralizar(cena, arquivo) {
  for (const raiz of cena.children) {
    if (raiz.position.length() > DESLOCAMENTO_MAXIMO) {
      console.warn(`Modelos 3D: ${arquivo} veio deslocado (${raiz.position.toArray().map((n) => n.toFixed(2)).join(', ')} m); voltou para a origem.`);
      raiz.position.set(0, 0, 0);
    }
  }
}

/**
 * Põe o modelo no lugar do conteúdo do objeto, mantendo posição, giro, escala e as partes
 * do jogo (marcadas com userData.dinamico).
 * @param {THREE.Object3D} alvo @param {THREE.Object3D} modelo
 */
export function trocarConteudo(alvo, modelo) {
  for (const filho of [...alvo.children]) if (!filho.userData.dinamico) alvo.remove(filho);
  modelo.name = 'modelo';
  alvo.add(modelo);
}

/**
 * Lê public/modelos/modelos.json e carrega os modelos.
 * @param {{ objetos: Record<string, THREE.Object3D>, grupo: THREE.Object3D }} sala
 * @param {() => void} aoMudar  chamada a cada modelo que entra (para redesenhar)
 */
export async function carregarModelos(sala, aoMudar) {
  let manifesto;
  try {
    const resposta = await fetch(`${PASTA}modelos.json`, { cache: 'no-cache' });
    if (!resposta.ok) return;
    manifesto = lerManifesto(await resposta.json());
  } catch {
    return; // sem manifesto: a sala fica com as formas do código
  }
  for (const aviso of manifesto.avisos) console.warn(`Modelos 3D: ${aviso}`);
  const carregador = new GLTFLoader();
  /** @param {string} arquivo */
  const carregar = (arquivo) =>
    carregador.loadAsync(PASTA + arquivo).then((gltf) => {
      prepararMateriais(gltf.scene);
      recentralizar(gltf.scene, arquivo);
      return gltf.scene;
    });

  const tarefas = manifesto.objetos.map(({ nome, arquivo }) =>
    carregar(arquivo)
      .then((modelo) => {
        const alvo = sala.objetos[nome];
        if (!alvo) return;
        trocarConteudo(alvo, modelo);
        aoMudar();
      })
      .catch((erro) => console.warn(`Modelos 3D: não deu para usar ${arquivo}; fica a forma do código.`, erro))
  );
  for (const extra of manifesto.extras) {
    tarefas.push(
      carregar(extra.arquivo)
        .then((modelo) => {
          modelo.position.set(...extra.posicao);
          modelo.rotation.y = extra.rotacaoY;
          modelo.scale.setScalar(extra.escala);
          modelo.name = `extra_${extra.arquivo}`;
          sala.grupo.add(modelo);
          aoMudar();
        })
        .catch((erro) => console.warn(`Modelos 3D: não deu para usar ${extra.arquivo}.`, erro))
    );
  }
  await Promise.all(tarefas);
}
