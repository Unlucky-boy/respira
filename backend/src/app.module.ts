import { Module } from '@nestjs/common';
import { AuditoriaModule } from './auditoria/auditoria.module';
import { AuthModule } from './auth/auth.module';
import { BancoModule } from './compartilhado/banco/banco.module';
import { ConsentimentoModule } from './consentimento/consentimento.module';
import { CriseModule } from './crise/crise.module';
import { EncaminhamentoModule } from './encaminhamento/encaminhamento.module';
import { SaudeModule } from './saude/saude.module';
import { TriagemModule } from './triagem/triagem.module';

/** Monólito modular (ADR-001): um módulo por fronteira do domínio. */
@Module({
  imports: [
    BancoModule,
    AuditoriaModule,
    AuthModule,
    SaudeModule,
    ConsentimentoModule,
    TriagemModule,
    CriseModule,
    EncaminhamentoModule,
  ],
})
export class AppModule {}
