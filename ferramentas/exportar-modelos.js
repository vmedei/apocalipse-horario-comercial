// Ferramenta de desenvolvimento (não vai para o site): monta a sala com as formas do código e
// exporta cada objeto como .glb, para servir de ponto de partida no Blender ou no editor do Three.js.
// Quem roda: ferramentas/exportar-modelos.cjs (abre esta página num navegador sem janela).

import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import '../src/estilos/tema.css';
import { montarSala } from '../src/cena3d/modelos.js';
import { lerPaleta } from '../src/cena3d/cena.js';

async function exportar() {
  const sala = montarSala(lerPaleta());
  const exportador = new GLTFExporter();
  /** @type {Record<string, string>} */
  const arquivos = {};
  for (const [nome, obj] of Object.entries(sala.objetos)) {
    // Só o conteúdo, sem a posição na sala (essa fica no código): a origem do arquivo é a do objeto.
    const raiz = new THREE.Group();
    raiz.name = nome;
    for (const filho of obj.children) if (!filho.userData.dinamico && filho.visible) raiz.add(filho.clone());
    const glb = await exportador.parseAsync(raiz, { binary: true, onlyVisible: true });
    const bytes = new Uint8Array(/** @type {ArrayBuffer} */ (glb));
    let binario = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    arquivos[nome] = btoa(binario);
  }
  return arquivos;
}

window.exportarModelos = exportar;
document.getElementById('estado').textContent = 'Pronto: chame window.exportarModelos().';
