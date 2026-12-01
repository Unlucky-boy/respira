import { Injectable } from '@nestjs/common';
import { Executor } from '../compartilhado/banco/banco-de-dados';
import { Escala } from './dominio/escala';

@Injectable()
export class EscalaRepository {
  async buscarVigentes(executor: Executor): Promise<Escala[]> {
    const { rows } = await executor.query<Escala>(
      `SELECT id, codigo, versao, nome, instrucao, itens, opcoes, faixas,
              item_risco AS "itemRisco", limiar_risco AS "limiarRisco"
         FROM escala WHERE vigente ORDER BY codigo DESC`,
    );
    return rows;
  }
}
