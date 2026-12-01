/** Leitura centralizada das variáveis de ambiente. Nenhum outro arquivo lê process.env. */
export interface Configuracao {
  databaseUrl: string;
  jwtSecret: string;
  corsOrigins: string[];
  porta: number;
  loginDemoHabilitado: boolean;
  workerEmbutido: boolean;
  provedorNotificacao: 'console' | 'falha';
}

export class ConfiguracaoInvalidaError extends Error {}

function exigir(nome: string, valor: string | undefined): string {
  if (!valor)
    throw new ConfiguracaoInvalidaError(`Variável de ambiente obrigatória ausente: ${nome}`);
  return valor;
}

function lerProvedor(valor: string | undefined): Configuracao['provedorNotificacao'] {
  return valor === 'falha' ? 'falha' : 'console';
}

export function carregarConfiguracao(env: NodeJS.ProcessEnv = process.env): Configuracao {
  return {
    databaseUrl: exigir('DATABASE_URL', env.DATABASE_URL),
    jwtSecret: exigir('JWT_SECRET', env.JWT_SECRET),
    corsOrigins: (env.CORS_ORIGINS ?? '')
      .split(',')
      .map((origem) => origem.trim())
      .filter(Boolean),
    porta: Number(env.PORT ?? 3000),
    loginDemoHabilitado: env.LOGIN_DEMO_HABILITADO === 'true',
    workerEmbutido: env.WORKER_EMBUTIDO !== 'false',
    provedorNotificacao: lerProvedor(env.NOTIFICACAO_PROVEDOR),
  };
}

export const CONFIGURACAO = Symbol('CONFIGURACAO');
