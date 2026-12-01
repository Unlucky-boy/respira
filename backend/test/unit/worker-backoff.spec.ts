import { calcularEspera } from '../../src/crise/notificacao.worker';

describe('backoff do worker da outbox', () => {
  it('dobra a espera a cada tentativa', () => {
    expect([0, 1, 2, 3].map(calcularEspera)).toEqual([5, 10, 20, 40]);
  });

  it('limita a espera a 10 minutos, mas nunca desiste', () => {
    expect(calcularEspera(30)).toBe(600);
  });
});
