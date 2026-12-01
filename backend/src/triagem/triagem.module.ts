import { Module } from '@nestjs/common';
import { ConsentimentoModule } from '../consentimento/consentimento.module';
import { CriseModule } from '../crise/crise.module';
import { EncaminhamentoModule } from '../encaminhamento/encaminhamento.module';
import { EscalaRepository } from './escala.repository';
import { TriagemController } from './triagem.controller';
import { TriagemRepository } from './triagem.repository';
import { TriagemService } from './triagem.service';

@Module({
  imports: [ConsentimentoModule, EncaminhamentoModule, CriseModule],
  controllers: [TriagemController],
  providers: [TriagemService, EscalaRepository, TriagemRepository],
})
export class TriagemModule {}
