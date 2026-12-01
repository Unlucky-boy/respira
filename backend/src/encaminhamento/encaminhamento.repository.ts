import { Injectable } from '@nestjs/common';
import { Executor } from '../compartilhado/banco/banco-de-dados';

export interface ResultadoResumido {
  escala: string;
  escore: number;
  faixa: string;
  rotulo: string;
}

export interface CasoNaFila {
  id: string;
  prioridade: number;
  criadoEm: string;
  estudante: { nome: string; email: string; curso: string; periodo: number | null };
  resultados: ResultadoResumido[];
  alerta: { id: string; status: string; criadoEm: string; notificadoEm: string | null } | null;
}

export interface EncaminhamentoTravado {
  id: string;
  sessaoId: string;
  status: string;
}

const CONSULTA_DA_FILA = `
  SELECT e.id, e.prioridade, e.criado_em AS "criadoEm",
         json_build_object('nome', u.nome, 'email', u.email, 'curso', u.curso, 'periodo', u.periodo)
           AS estudante,
         (SELECT json_agg(json_build_object('escala', es.codigo, 'escore', r.escore,
                                            'faixa', r.faixa, 'rotulo', r.rotulo) ORDER BY es.codigo DESC)
            FROM resposta rp
            JOIN escala es   ON es.id = rp.escala_id
            JOIN resultado r ON r.resposta_id = rp.id
           WHERE rp.sessao_id = s.id) AS resultados,
         CASE WHEN a.id IS NULL THEN NULL ELSE
           json_build_object('id', a.id, 'status', a.status,
                             'criadoEm', a.criado_em, 'notificadoEm', a.notificado_em) END AS alerta
    FROM encaminhamento e
    JOIN sessao_triagem s ON s.id = e.sessao_id
    JOIN usuario u        ON u.id = s.usuario_id
    LEFT JOIN alerta_crise a ON a.sessao_id = s.id
   WHERE e.status = 'NA_FILA'
   ORDER BY e.prioridade DESC, e.criado_em ASC`;

@Injectable()
export class EncaminhamentoRepository {
  async criar(executor: Executor, sessaoId: string, prioridade: number): Promise<string> {
    const { rows } = await executor.query<{ id: string }>(
      `INSERT INTO encaminhamento (sessao_id, prioridade) VALUES ($1, $2) RETURNING id`,
      [sessaoId, prioridade],
    );
    return rows[0].id;
  }

  async listarFila(executor: Executor): Promise<CasoNaFila[]> {
    const { rows } = await executor.query<CasoNaFila>(CONSULTA_DA_FILA);
    return rows;
  }

  async travar(executor: Executor, id: string): Promise<EncaminhamentoTravado | null> {
    const { rows } = await executor.query<EncaminhamentoTravado>(
      `SELECT id, sessao_id AS "sessaoId", status FROM encaminhamento WHERE id = $1 FOR UPDATE`,
      [id],
    );
    return rows[0] ?? null;
  }

  async registrarContato(
    executor: Executor,
    id: string,
    profissionalId: string,
    observacao: string,
  ): Promise<void> {
    await executor.query(
      `UPDATE encaminhamento
          SET status = 'CONTATO_REALIZADO', contato_em = now(),
              profissional_id = $2, observacao_contato = $3
        WHERE id = $1`,
      [id, profissionalId, observacao],
    );
  }
}
