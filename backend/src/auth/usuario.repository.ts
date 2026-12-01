import { Injectable } from '@nestjs/common';
import { BancoDeDados } from '../compartilhado/banco/banco-de-dados';
import { Usuario } from './usuario';

const COLUNAS = `id, id_institucional AS "idInstitucional", nome, email, papel, curso, periodo`;

@Injectable()
export class UsuarioRepository {
  constructor(private readonly banco: BancoDeDados) {}

  async buscarPorIdInstitucional(idInstitucional: string): Promise<Usuario | null> {
    const { rows } = await this.banco.executor.query<Usuario>(
      `SELECT ${COLUNAS} FROM usuario WHERE id_institucional = $1`,
      [idInstitucional],
    );
    return rows[0] ?? null;
  }

  async buscarPorId(id: string): Promise<Usuario | null> {
    const { rows } = await this.banco.executor.query<Usuario>(
      `SELECT ${COLUNAS} FROM usuario WHERE id = $1`,
      [id],
    );
    return rows[0] ?? null;
  }

  async listarTodos(): Promise<Usuario[]> {
    const { rows } = await this.banco.executor.query<Usuario>(
      `SELECT ${COLUNAS} FROM usuario ORDER BY papel DESC, nome`,
    );
    return rows;
  }
}
