// @ts-check
// Decide se a sala 3D liga. Arquivo pequeno, sem Three.js: o resto de src/cena3d/
// só é baixado quando a resposta é sim.

/** O navegador consegue desenhar 3D (WebGL)? */
export function temWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * @param {{ sem3d: boolean }} parametros
 * @param {boolean} webgl
 */
export function deveUsar3D(parametros, webgl) {
  return webgl && !parametros.sem3d;
}

/** O sistema pede menos movimento? */
export function reduzirMovimento() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
