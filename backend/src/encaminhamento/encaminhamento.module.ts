import { Module } from '@nestjs/common';
import { CriseModule } from '../crise/crise.module';
import { EncaminhamentoController } from './encaminhamento.controller';
import { EncaminhamentoRepository } from './encaminhamento.repository';
import { EncaminhamentoService } from './encaminhamento.service';

@Module({
  imports: [CriseModule],
  controllers: [EncaminhamentoController],
  providers: [EncaminhamentoService, EncaminhamentoRepository],
  exports: [EncaminhamentoService],
})
export class EncaminhamentoModule {}
