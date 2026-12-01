import 'reflect-metadata';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { BancoDeDados } from '../src/compartilhado/banco/banco-de-dados';
import { ConsentimentoService } from '../src/consentimento/consentimento.service';
import { TERMO_VIGENTE } from '../src/consentimento/termo-de-consentimento';
import { TriagemService } from '../src/triagem/triagem.service';
import { TRIAGENS_FICTICIAS } from './triagens-ficticias';

/**
 * Seeds: usuários fictícios via SQL e triagens criadas PELOS SERVIÇOS reais,
 * para que resultados, fila, alertas e outbox fiquem coerentes com as regras.
 * Idempotente: só cria triagens para quem ainda não tem consentimento.
 */
async function popular(): Promise<void> {
  process.env.WORKER_EMBUTIDO = 'false';
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  const banco = app.get(BancoDeDados);
  const pastaSeeds = join(__dirname, '..', '..', 'seeds');
  const caminho = join(pastaSeeds, '001_usuarios_ficticios.sql');
  const sql = await readFile(caminho, 'utf8').catch(() =>
    readFile(join(__dirname, '..', 'seeds', '001_usuarios_ficticios.sql'), 'utf8'),
  );
  await banco.executor.query(sql);
  await criarTriagens(app.get(ConsentimentoService), app.get(TriagemService), banco);
  await app.close();
}

async function criarTriagens(
  consentimentos: ConsentimentoService,
  triagens: TriagemService,
  banco: BancoDeDados,
): Promise<void> {
  for (const { idInstitucional, phq9, gad7 } of TRIAGENS_FICTICIAS) {
    const { rows } = await banco.executor.query<{ id: string }>(
      `SELECT u.id FROM usuario u WHERE u.id_institucional = $1
          AND NOT EXISTS (SELECT 1 FROM consentimento c WHERE c.usuario_id = u.id)`,
      [idInstitucional],
    );
    if (!rows[0]) continue;
    await consentimentos.aceitar(rows[0].id, TERMO_VIGENTE.versao);
    await triagens.registrar(rows[0].id, [
      { escala: 'PHQ-9', itens: phq9 },
      { escala: 'GAD-7', itens: gad7 },
    ]);
  }
}

// eslint-disable-next-line no-console -- script de linha de comando
popular().then(() => console.log('Seeds aplicados.'));
