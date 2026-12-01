import { carregarConfiguracao, ConfiguracaoInvalidaError } from '../../src/config/configuracao';

describe('carregarConfiguracao', () => {
  const base = { DATABASE_URL: 'postgres://x', JWT_SECRET: 's' };

  it('falha cedo quando falta variável obrigatória', () => {
    expect(() => carregarConfiguracao({ JWT_SECRET: 's' })).toThrow(ConfiguracaoInvalidaError);
  });

  it('lê várias origens de CORS separadas por vírgula', () => {
    const configuracao = carregarConfiguracao({
      ...base,
      CORS_ORIGINS: 'https://a.app, https://b.app',
    });
    expect(configuracao.corsOrigins).toEqual(['https://a.app', 'https://b.app']);
  });

  it('login de demonstração fica desligado se não for explicitamente ligado', () => {
    expect(carregarConfiguracao(base).loginDemoHabilitado).toBe(false);
  });
});
