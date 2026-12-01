import { Injectable } from '@nestjs/common';
import { Executor } from '../compartilhado/banco/banco-de-dados';

@Injectable()
export class AlertaCriseRepository {
  async criar(executor: Executor, sessaoId: string): Promise<string> {
    const { rows } = await executor.query<{ id: string }>(
      `INSERT INTO alerta_crise (sessao_id) VALUES ($1) RETURNING id`,
      [sessaoId],
    );
    return rows[0].id;
  }

  /**
   * Registra o 1º envio confirmado, mesmo que o contato já tenha sido feito antes
   * (o horário é insumo do SLA). Reenvios não reescrevem o horário; o status só
   * avança de ABERTO para NOTIFICADO, nunca regride de CONTATO_REGISTRADO.
   */
  async marcarNotificado(executor: Executor, alertaId: string): Promise<void> {
    await executor.query(
      `UPDATE alerta_crise
          SET notificado_em = COALESCE(notificado_em, now()),
              status = CASE WHEN status = 'ABERTO' THEN 'NOTIFICADO' ELSE status END
        WHERE id = $1`,
      [alertaId],
    );
  }

  async registrarContato(
    executor: Executor,
    sessaoId: string,
    profissionalId: string,
  ): Promise<void> {
    await executor.query(
      `UPDATE alerta_crise
          SET status = 'CONTATO_REGISTRADO', contato_registrado_em = now(), contato_registrado_por = $2
        WHERE sessao_id = $1 AND status <> 'CONTATO_REGISTRADO'`,
      [sessaoId, profissionalId],
    );
  }
}
