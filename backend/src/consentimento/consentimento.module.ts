import { Module } from '@nestjs/common';
import { ConsentimentoController } from './consentimento.controller';
import { ConsentimentoRepository } from './consentimento.repository';
import { ConsentimentoService } from './consentimento.service';

@Module({
  controllers: [ConsentimentoController],
  providers: [ConsentimentoService, ConsentimentoRepository],
  exports: [ConsentimentoService],
})
export class ConsentimentoModule {}
