import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import TestAgent from 'supertest/lib/agent';
import { migrar } from '../../scripts/migrar';
import { AppModule } from '../../src/app.module';
import { configurarApp } from '../../src/configurar-app';
import {
  NotificacaoDeAlerta,
  PROVEDOR_DE_NOTIFICACAO,
  ProvedorDeNotificacao,
} from '../../src/crise/provedor-de-notificacao';

const URL_PADRAO = 'postgresql://respira:respira@localhost:5432/respira_test';

/** Provedor de notificação controlável: simula o SMS/e-mail fora do ar (cenário 1). */
export class ProvedorControlavel implements ProvedorDeNotificacao {
  foraDoAr = false;
  readonly enviados: NotificacaoDeAlerta[] = [];

  async enviar(notificacao: NotificacaoDeAlerta): Promise<void> {
    if (this.foraDoAr) throw new Error('SMS fora do ar');
    this.enviados.push(notificacao);
  }
}

export interface Ambiente {
  app: INestApplication;
  http: TestAgent;
  provedor: ProvedorControlavel;
  sql<T = Record<string, unknown>>(consulta: string, parametros?: unknown[]): Promise<T[]>;
  entrar(idInstitucional: string): Promise<string>;
  fechar(): Promise<void>;
}

async function recriarBanco(url: string): Promise<void> {
  const cliente = new Client({ connectionString: url });
  await cliente.connect();
  await cliente.query(
    'DROP SCHEMA IF EXISTS analitico CASCADE; DROP SCHEMA public CASCADE; CREATE SCHEMA public;',
  );
  await cliente.end();
  await migrar(url);
  const seed = await readFile(
    join(__dirname, '..', '..', 'seeds', '001_usuarios_ficticios.sql'),
    'utf8',
  );
  const semente = new Client({ connectionString: url });
  await semente.connect();
  await semente.query(seed);
  await semente.end();
}

/** Sobe a aplicação real (mesmos módulos e pipes do main.ts) sobre um banco zerado. */
export async function criarAmbiente(): Promise<Ambiente> {
  const url = process.env.DATABASE_URL_TEST ?? URL_PADRAO;
  await recriarBanco(url);
  Object.assign(process.env, {
    DATABASE_URL: url,
    JWT_SECRET: 'segredo-de-teste',
    LOGIN_DEMO_HABILITADO: 'true',
    WORKER_EMBUTIDO: 'false',
    CORS_ORIGINS: 'http://localhost:5173',
  });
  const provedor = new ProvedorControlavel();
  const modulo = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PROVEDOR_DE_NOTIFICACAO)
    .useValue(provedor)
    .compile();
  const app = modulo.createNestApplication({ logger: false });
  configurarApp(app);
  await app.init();
  const http = request(app.getHttpServer());
  const consultor = new Client({ connectionString: url });
  await consultor.connect();
  return {
    app,
    http,
    provedor,
    sql: async (consulta, parametros) => (await consultor.query(consulta, parametros)).rows,
    entrar: async (id) =>
      (await http.post('/auth/login-demo').send({ idInstitucional: id }).expect(200)).body.token,
    fechar: async () => {
      await consultor.end();
      await app.close();
    },
  };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export const SEM_RISCO = {
  respostas: [
    { escala: 'PHQ-9', itens: [1, 1, 1, 0, 0, 0, 0, 0, 0] },
    { escala: 'GAD-7', itens: [1, 0, 0, 0, 0, 0, 0] },
  ],
};

export const MODERADO = {
  respostas: [
    { escala: 'PHQ-9', itens: [2, 2, 2, 1, 1, 1, 1, 1, 0] },
    { escala: 'GAD-7', itens: [1, 1, 1, 1, 0, 0, 0] },
  ],
};

export const GRAVE_SEM_RISCO = {
  respostas: [
    { escala: 'PHQ-9', itens: [3, 3, 3, 3, 2, 2, 2, 2, 0] },
    { escala: 'GAD-7', itens: [3, 3, 3, 3, 2, 2, 2] },
  ],
};

export const COM_RISCO = {
  respostas: [
    { escala: 'PHQ-9', itens: [0, 1, 0, 0, 0, 0, 0, 0, 1] },
    { escala: 'GAD-7', itens: [0, 0, 0, 0, 0, 0, 0] },
  ],
};

export async function consentir(ambiente: Ambiente, token: string): Promise<void> {
  await ambiente.http
    .post('/consentimentos')
    .set(bearer(token))
    .send({ versaoTermo: '2026.1' })
    .expect(201);
}
