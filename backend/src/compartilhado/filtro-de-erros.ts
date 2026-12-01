import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { Response } from 'express';
import { ErroDeDominio } from './erros-de-dominio';

interface CorpoDeErro {
  erro: string;
  mensagem: string;
  detalhes?: unknown;
}

const CODIGOS_HTTP: Record<number, string> = {
  401: 'NAO_AUTENTICADO',
  403: 'ACESSO_NEGADO',
  404: 'NAO_ENCONTRADO',
};

/** Traduz erros em respostas HTTP no formato único { erro, mensagem, detalhes? }. */
@Catch()
export class FiltroDeErros implements ExceptionFilter {
  private readonly logger = new Logger(FiltroDeErros.name);

  catch(excecao: unknown, host: ArgumentsHost): void {
    const resposta = host.switchToHttp().getResponse<Response>();
    const [status, corpo] = this.traduzir(excecao);
    resposta.status(status).json(corpo);
  }

  private traduzir(excecao: unknown): [number, CorpoDeErro] {
    if (excecao instanceof ErroDeDominio) {
      return [excecao.statusHttp, { erro: excecao.codigo, mensagem: excecao.message }];
    }
    if (excecao instanceof HttpException) {
      return [excecao.getStatus(), this.corpoDeHttpException(excecao)];
    }
    this.logger.error(excecao instanceof Error ? excecao.stack : String(excecao));
    return [500, { erro: 'ERRO_INTERNO', mensagem: 'Erro inesperado. Tente novamente.' }];
  }

  private corpoDeHttpException(excecao: HttpException): CorpoDeErro {
    const status = excecao.getStatus();
    if (status === 400) {
      const original = excecao.getResponse() as { message?: unknown };
      return {
        erro: 'ENTRADA_INVALIDA',
        mensagem: 'Dados de entrada inválidos.',
        detalhes: original.message,
      };
    }
    return { erro: CODIGOS_HTTP[status] ?? 'ERRO_HTTP', mensagem: excecao.message };
  }
}
