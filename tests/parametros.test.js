import { describe, expect, it } from 'vitest';
import { lerParametros } from '../src/parametros.js';

describe('lerParametros', () => {
  it('usa valores padrão sem parâmetros', () => {
    expect(lerParametros('')).toEqual({ debug: false, dia: null, seed: null, vel: 1, sem3d: false });
  });

  it('lê combinações válidas', () => {
    expect(lerParametros('?debug&dia=5&seed=7&vel=10')).toEqual({ debug: true, dia: 5, seed: 7, vel: 10, sem3d: false });
  });

  it('ignora valores fora do intervalo ou inválidos', () => {
    expect(lerParametros('?dia=9&vel=abc&seed=-1')).toEqual({ debug: false, dia: null, seed: null, vel: 1, sem3d: false });
  });

  it('aceita ?debug=0 como desligado', () => {
    expect(lerParametros('?debug=0').debug).toBe(false);
  });

  it('?sem3d desliga a sala 3D', () => {
    expect(lerParametros('?sem3d').sem3d).toBe(true);
    expect(lerParametros('?sem3d=0').sem3d).toBe(false);
  });
});
