import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Client } from 'pg';

/**
 * Aplica, em ordem, as migrations de /migrations que ainda não rodaram.
 * Cada arquivo roda em transação própria e é registrado em schema_migracoes.
 * Uso: DATABASE_URL=... npm run migrar   (ou passe a URL como argumento)
 */
const PASTA = join(__dirname, '..', '..', 'migrations');
const PASTA_DEV = join(__dirname, '..', 'migrations');

async function localizarPasta(): Promise<string> {
  try {
    await readdir(PASTA);
    return PASTA;
  } catch {
    return PASTA_DEV;
  }
}

async function aplicadas(cliente: Client): Promise<Set<string>> {
  await cliente.query(`CREATE TABLE IF NOT EXISTS schema_migracoes (
    arquivo varchar(200) PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())`);
  const { rows } = await cliente.query<{ arquivo: string }>('SELECT arquivo FROM schema_migracoes');
  return new Set(rows.map((linha) => linha.arquivo));
}

async function aplicar(cliente: Client, pasta: string, arquivo: string): Promise<void> {
  const sql = await readFile(join(pasta, arquivo), 'utf8');
  await cliente.query('BEGIN');
  try {
    await cliente.query(sql);
    await cliente.query('INSERT INTO schema_migracoes (arquivo) VALUES ($1)', [arquivo]);
    await cliente.query('COMMIT');
  } catch (erro) {
    await cliente.query('ROLLBACK');
    throw new Error(`Falha em ${arquivo}: ${erro instanceof Error ? erro.message : erro}`);
  }
}

export async function migrar(
  databaseUrl: string,
  registrar = (_m: string): void => {},
): Promise<void> {
  const cliente = new Client({ connectionString: databaseUrl });
  await cliente.connect();
  try {
    const pasta = await localizarPasta();
    const jaAplicadas = await aplicadas(cliente);
    const arquivos = (await readdir(pasta)).filter((a) => a.endsWith('.sql')).sort();
    for (const arquivo of arquivos.filter((a) => !jaAplicadas.has(a))) {
      await aplicar(cliente, pasta, arquivo);
      registrar(`aplicada: ${arquivo}`);
    }
  } finally {
    await cliente.end();
  }
}

if (require.main === module) {
  const url = process.argv[2] ?? process.env.DATABASE_URL;
  if (!url) throw new Error('Informe DATABASE_URL.');
  // eslint-disable-next-line no-console -- script de linha de comando
  migrar(url, console.log).catch((erro) => {
    // eslint-disable-next-line no-console -- script de linha de comando
    console.error(erro.message);
    process.exit(1);
  });
}
