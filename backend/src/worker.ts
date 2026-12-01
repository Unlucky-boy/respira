import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { BancoModule } from './compartilhado/banco/banco.module';
import { CriseModule } from './crise/crise.module';
import { NotificacaoWorker } from './crise/notificacao.worker';

@Module({ imports: [BancoModule, CriseModule] })
class WorkerModule {}

/**
 * Worker como processo separado (C4 nível 2). No Render gratuito usamos o worker
 * embutido na API (ADR-005); com plano pago, rode `npm run worker` e WORKER_EMBUTIDO=false na API.
 */
async function iniciarWorker(): Promise<void> {
  const contexto = await NestFactory.createApplicationContext(WorkerModule);
  contexto.enableShutdownHooks();
  contexto.get(NotificacaoWorker).iniciar();
}

void iniciarWorker();
