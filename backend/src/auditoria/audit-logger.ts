import { Injectable } from '@nestjs/common';
import { Executor } from '../compartilhado/banco/banco-de-dados';

export interface EventoDeAuditoria {
  atorId: string | null;
  acao: string;
  entidade: string;
  entidadeId?: string;
  detalhes?: Record<string, unknown>;
}

/**
 * Registra operações na trilha append-only (US-10). Recebe o executor para gravar
 * DENTRO da transação da operação auditada: se a operação desfaz, o registro também.
 */
@Injectable()
export class AuditLogger {
  async registrar(executor: Executor, evento: EventoDeAuditoria): Promise<void> {
    await executor.query(
      `INSERT INTO audit_log (ator_id, acao, entidade, entidade_id, detalhes)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        evento.atorId,
        evento.acao,
        evento.entidade,
        evento.entidadeId ?? null,
        JSON.stringify(evento.detalhes ?? {}),
      ],
    );
  }
}
