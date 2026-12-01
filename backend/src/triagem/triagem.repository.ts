import { Injectable } from '@nestjs/common';
import { Executor } from '../compartilhado/banco/banco-de-dados';
import { ResultadoDaEscala } from './dominio/escala';
import { TipoDeProximoPasso } from './dominio/proximo-passo';

export interface TriagemAnterior {
  sessaoId: string;
  enviadaEm: string;
  proximoPasso: TipoDeProximoPasso;
  resultados: { escala: string; escore: number; faixa: string; rotulo: string }[];
}

const CONSULTA_DO_HISTORICO = `
  SELECT s.id AS "sessaoId", s.enviada_em AS "enviadaEm",
         CASE WHEN a.id IS NOT NULL THEN 'CRISE'
              WHEN e.id IS NOT NULL THEN 'FILA_DE_ATENDIMENTO'
              ELSE 'AUTOCUIDADO' END AS "proximoPasso",
         json_agg(json_build_object('escala', es.codigo, 'escore', r.escore,
                                    'faixa', r.faixa, 'rotulo', r.rotulo) ORDER BY es.codigo DESC)
           AS resultados
    FROM sessao_triagem s
    JOIN resposta rp ON rp.sessao_id = s.id
    JOIN escala es   ON es.id = rp.escala_id
    JOIN resultado r ON r.resposta_id = rp.id
    LEFT JOIN alerta_crise a   ON a.sessao_id = s.id
    LEFT JOIN encaminhamento e ON e.sessao_id = s.id
   WHERE s.usuario_id = $1
   GROUP BY s.id, a.id, e.id
   ORDER BY s.enviada_em DESC
   LIMIT 10`;

@Injectable()
export class TriagemRepository {
  async criarSessao(
    executor: Executor,
    usuarioId: string,
  ): Promise<{ id: string; enviadaEm: string }> {
    const { rows } = await executor.query<{ id: string; enviadaEm: string }>(
      `INSERT INTO sessao_triagem (usuario_id) VALUES ($1) RETURNING id, enviada_em AS "enviadaEm"`,
      [usuarioId],
    );
    return rows[0];
  }

  /** Resposta e Resultado nascem juntos: uma única instrução com CTE. */
  async gravarResultado(
    executor: Executor,
    sessaoId: string,
    resultado: ResultadoDaEscala,
  ): Promise<void> {
    await executor.query(
      `WITH nova_resposta AS (
         INSERT INTO resposta (sessao_id, escala_id, itens) VALUES ($1, $2, $3) RETURNING id)
       INSERT INTO resultado (resposta_id, escore, faixa, rotulo, nivel, versao_escala, mensagem_proximo_passo)
       SELECT id, $4, $5, $6, $7, $8, $9 FROM nova_resposta`,
      [
        sessaoId,
        resultado.escalaId,
        resultado.itens,
        resultado.escore,
        resultado.faixa,
        resultado.rotulo,
        resultado.nivel,
        resultado.versaoEscala,
        resultado.mensagem,
      ],
    );
  }

  async listarDoEstudante(executor: Executor, usuarioId: string): Promise<TriagemAnterior[]> {
    const { rows } = await executor.query<TriagemAnterior>(CONSULTA_DO_HISTORICO, [usuarioId]);
    return rows;
  }
}
