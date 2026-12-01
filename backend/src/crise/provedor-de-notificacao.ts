import { Logger } from '@nestjs/common';

/** Notificação sem dado sensível: só o ID do caso. Os detalhes ficam no Respira. */
export interface NotificacaoDeAlerta {
  alertaId: string;
  sessaoId: string;
}

export interface ProvedorDeNotificacao {
  enviar(notificacao: NotificacaoDeAlerta): Promise<void>;
}

export const PROVEDOR_DE_NOTIFICACAO = Symbol('PROVEDOR_DE_NOTIFICACAO');

export class ProvedorIndisponivelError extends Error {}

/**
 * Protótipo: registra a notificação no log do Render no lugar de e-mail/SMS.
 * Trocar por SMTP real = nova implementação desta interface, nada mais muda.
 */
export class ProvedorDeLog implements ProvedorDeNotificacao {
  private readonly logger = new Logger('Notificacao');

  async enviar(notificacao: NotificacaoDeAlerta): Promise<void> {
    this.logger.warn(
      `Novo alerta de crise no Respira. Caso ${notificacao.alertaId}. Acesse a fila.`,
    );
  }
}

/** Simula o cenário 1 do projeto: provedor de SMS/e-mail fora do ar. */
export class ProvedorForaDoAr implements ProvedorDeNotificacao {
  async enviar(): Promise<void> {
    throw new ProvedorIndisponivelError('Provedor de notificação indisponível (simulado).');
  }
}
