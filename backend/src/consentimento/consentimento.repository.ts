import { Injectable } from '@nestjs/common';
import { Executor } from '../compartilhado/banco/banco-de-dados';

export interface Consentimento {
  id: string;
  versaoTermo: string;
  aceitoEm: string;
  revogadoEm: string | null;
}

const COLUNAS = `id, versao_termo AS "versaoTermo", aceito_em AS "aceitoEm", revogado_em AS "revogadoEm"`;

@Injectable()
export class ConsentimentoRepository {
  async buscarAtivo(executor: Executor, usuarioId: string): Promise<Consentimento | null> {
    const { rows } = await executor.query<Consentimento>(
      `SELECT ${COLUNAS} FROM consentimento WHERE usuario_id = $1 AND revogado_em IS NULL`,
      [usuarioId],
    );
    return rows[0] ?? null;
  }

  /** Trava o consentimento ativo até o fim da transação: revogação e triagem não se cruzam. */
  async travarAtivo(executor: Executor, usuarioId: string): Promise<Consentimento | null> {
    const { rows } = await executor.query<Consentimento>(
      `SELECT ${COLUNAS} FROM consentimento
        WHERE usuario_id = $1 AND revogado_em IS NULL FOR UPDATE`,
      [usuarioId],
    );
    return rows[0] ?? null;
  }

  async registrarAceite(
    executor: Executor,
    usuarioId: string,
    versao: string,
  ): Promise<Consentimento> {
    const { rows } = await executor.query<Consentimento>(
      `INSERT INTO consentimento (usuario_id, versao_termo) VALUES ($1, $2) RETURNING ${COLUNAS}`,
      [usuarioId, versao],
    );
    return rows[0];
  }

  async revogar(executor: Executor, consentimentoId: string): Promise<Consentimento> {
    const { rows } = await executor.query<Consentimento>(
      `UPDATE consentimento SET revogado_em = now() WHERE id = $1 RETURNING ${COLUNAS}`,
      [consentimentoId],
    );
    return rows[0];
  }
}
