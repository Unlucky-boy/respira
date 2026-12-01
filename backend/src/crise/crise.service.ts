import { Injectable } from '@nestjs/common';
import { Executor } from '../compartilhado/banco/banco-de-dados';
import { AlertaCriseRepository } from './alerta-crise.repository';
import { OutboxRepository } from './outbox.repository';

export const TIPO_ALERTA_DE_CRISE = 'ALERTA_CRISE';

/**
 * ADR-002: o alerta e a mensagem da outbox são gravados na transação de quem chama
 * (a da triagem). Se a transação confirma, o alerta existe — mesmo que o envio falhe depois.
 */
@Injectable()
export class CriseService {
  constructor(
    private readonly alertas: AlertaCriseRepository,
    private readonly outbox: OutboxRepository,
  ) {}

  async abrirAlerta(tx: Executor, sessaoId: string): Promise<string> {
    const alertaId = await this.alertas.criar(tx, sessaoId);
    await this.outbox.enfileirar(tx, TIPO_ALERTA_DE_CRISE, { alertaId, sessaoId });
    return alertaId;
  }

  registrarContato(tx: Executor, sessaoId: string, profissionalId: string): Promise<void> {
    return this.alertas.registrarContato(tx, sessaoId, profissionalId);
  }
}
