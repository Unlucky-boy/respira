import { Module } from '@nestjs/common';
import { CONFIGURACAO, Configuracao } from '../config/configuracao';
import { AlertaCriseRepository } from './alerta-crise.repository';
import { CriseService } from './crise.service';
import { NotificacaoWorker } from './notificacao.worker';
import { OutboxRepository } from './outbox.repository';
import {
  PROVEDOR_DE_NOTIFICACAO,
  ProvedorDeLog,
  ProvedorForaDoAr,
} from './provedor-de-notificacao';

@Module({
  providers: [
    CriseService,
    AlertaCriseRepository,
    OutboxRepository,
    NotificacaoWorker,
    {
      provide: PROVEDOR_DE_NOTIFICACAO,
      inject: [CONFIGURACAO],
      useFactory: (configuracao: Configuracao) =>
        configuracao.provedorNotificacao === 'falha' ? new ProvedorForaDoAr() : new ProvedorDeLog(),
    },
  ],
  exports: [CriseService, NotificacaoWorker],
})
export class CriseModule {}
