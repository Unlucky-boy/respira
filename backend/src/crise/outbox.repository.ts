import { Injectable } from '@nestjs/common';
import { Executor } from '../compartilhado/banco/banco-de-dados';

export interface MensagemDaOutbox {
  id: string;
  tipo: string;
  payload: Record<string, string>;
  tentativas: number;
}

/** OutboxWriter do C4 nível 3 + leitura usada pelo worker. */
@Injectable()
export class OutboxRepository {
  async enfileirar(
    executor: Executor,
    tipo: string,
    payload: Record<string, string>,
  ): Promise<void> {
    await executor.query(`INSERT INTO outbox (tipo, payload) VALUES ($1, $2)`, [
      tipo,
      JSON.stringify(payload),
    ]);
  }

  /** SKIP LOCKED: dois workers nunca pegam a mesma mensagem ao mesmo tempo. */
  async reservarPendentes(executor: Executor, limite: number): Promise<MensagemDaOutbox[]> {
    const { rows } = await executor.query<MensagemDaOutbox>(
      `SELECT id::text, tipo, payload, tentativas FROM outbox
        WHERE enviado_em IS NULL AND proxima_tentativa_em <= now()
        ORDER BY id LIMIT $1 FOR UPDATE SKIP LOCKED`,
      [limite],
    );
    return rows;
  }

  async marcarEnviada(executor: Executor, id: string): Promise<void> {
    await executor.query(
      `UPDATE outbox SET enviado_em = now(), tentativas = tentativas + 1, ultimo_erro = NULL
        WHERE id = $1`,
      [id],
    );
  }

  async agendarNovaTentativa(
    executor: Executor,
    id: string,
    esperaEmSegundos: number,
    erro: string,
  ): Promise<void> {
    await executor.query(
      `UPDATE outbox
          SET tentativas = tentativas + 1, ultimo_erro = $3,
              proxima_tentativa_em = now() + make_interval(secs => $2)
        WHERE id = $1`,
      [id, esperaEmSegundos, erro.slice(0, 500)],
    );
  }
}
