import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, PoolClient, QueryResultRow } from 'pg';
import { CONFIGURACAO, Configuracao } from '../../config/configuracao';

/** O que um repositório precisa para executar SQL: o pool ou um cliente dentro de transação. */
export interface Executor {
  query<T extends QueryResultRow>(sql: string, parametros?: unknown[]): Promise<{ rows: T[] }>;
}

/**
 * Única porta de entrada para o PostgreSQL. Serviços abrem transações por aqui;
 * SQL só existe nos repositórios (AGENTS.md, regra de camadas).
 */
@Injectable()
export class BancoDeDados implements OnModuleDestroy {
  private readonly pool: Pool;

  constructor(@Inject(CONFIGURACAO) configuracao: Configuracao) {
    this.pool = new Pool({ connectionString: configuracao.databaseUrl, max: 5 });
  }

  get executor(): Executor {
    return this.pool;
  }

  async emTransacao<T>(trabalho: (cliente: Executor) => Promise<T>): Promise<T> {
    const cliente: PoolClient = await this.pool.connect();
    try {
      await cliente.query('BEGIN');
      const resultado = await trabalho(cliente);
      await cliente.query('COMMIT');
      return resultado;
    } catch (erro) {
      await cliente.query('ROLLBACK');
      throw erro;
    } finally {
      cliente.release();
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
