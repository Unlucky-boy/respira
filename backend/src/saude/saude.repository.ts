import { Injectable } from '@nestjs/common';
import { BancoDeDados } from '../compartilhado/banco/banco-de-dados';

@Injectable()
export class SaudeRepository {
  constructor(private readonly banco: BancoDeDados) {}

  async bancoResponde(): Promise<boolean> {
    try {
      const { rows } = await this.banco.executor.query<{ ok: number }>('SELECT 1 AS ok');
      return rows[0]?.ok === 1;
    } catch {
      return false;
    }
  }
}
