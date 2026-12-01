/**
 * Erros específicos do domínio. Serviços lançam estes erros; só o FiltroDeErros
 * conhece HTTP. Cada erro carrega um código estável que o frontend pode tratar.
 */
export abstract class ErroDeDominio extends Error {
  abstract readonly codigo: string;
  abstract readonly statusHttp: number;
}

export class ConsentimentoAusenteError extends ErroDeDominio {
  readonly codigo = 'CONSENTIMENTO_AUSENTE';
  readonly statusHttp = 403;
  constructor() {
    super('É preciso aceitar o termo de consentimento antes de responder à triagem.');
  }
}

export class ConsentimentoJaAtivoError extends ErroDeDominio {
  readonly codigo = 'CONSENTIMENTO_JA_ATIVO';
  readonly statusHttp = 409;
  constructor() {
    super('Já existe um consentimento ativo para este estudante.');
  }
}

export class TermoDesatualizadoError extends ErroDeDominio {
  readonly codigo = 'TERMO_DESATUALIZADO';
  readonly statusHttp = 409;
  constructor(versaoVigente: string) {
    super(`O termo aceito não é o vigente. Leia e aceite a versão ${versaoVigente}.`);
  }
}

export class RespostaInvalidaError extends ErroDeDominio {
  readonly codigo = 'RESPOSTA_INVALIDA';
  readonly statusHttp = 422;
}

export class RecursoNaoEncontradoError extends ErroDeDominio {
  readonly codigo = 'NAO_ENCONTRADO';
  readonly statusHttp = 404;
}

export class TransicaoInvalidaError extends ErroDeDominio {
  readonly codigo = 'TRANSICAO_INVALIDA';
  readonly statusHttp = 409;
}

export class CredencialInvalidaError extends ErroDeDominio {
  readonly codigo = 'CREDENCIAL_INVALIDA';
  readonly statusHttp = 401;
  constructor() {
    super('Usuário institucional não encontrado.');
  }
}

export class LoginDemoDesabilitadoError extends ErroDeDominio {
  readonly codigo = 'LOGIN_DEMO_DESABILITADO';
  readonly statusHttp = 404;
  constructor() {
    super('O login de demonstração está desabilitado neste ambiente.');
  }
}
