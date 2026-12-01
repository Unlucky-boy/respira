import { CrisePolicy } from '../../src/triagem/dominio/crise-policy';
import { GAD7, itensComEscore, PHQ9 } from './escalas-de-teste';

describe('CrisePolicy', () => {
  const policy = new CrisePolicy();

  it('item 9 do PHQ-9 = 0 não indica risco', () => {
    expect(policy.indicaRisco(PHQ9, itensComEscore(9, 20, 0))).toBe(false);
  });

  it.each([1, 2, 3])('item 9 do PHQ-9 = %i indica risco, mesmo com escore baixo', (valor) => {
    expect(policy.indicaRisco(PHQ9, itensComEscore(9, 0, valor))).toBe(true);
  });

  it('escala sem item de risco (GAD-7) nunca indica risco', () => {
    expect(policy.indicaRisco(GAD7, new Array(7).fill(3))).toBe(false);
  });

  it('respeita limiar configurado na escala (regra como dado, US-09)', () => {
    const limiarDois = { ...PHQ9, limiarRisco: 2 };
    expect(policy.indicaRisco(limiarDois, itensComEscore(9, 0, 1))).toBe(false);
    expect(policy.indicaRisco(limiarDois, itensComEscore(9, 0, 2))).toBe(true);
  });
});
