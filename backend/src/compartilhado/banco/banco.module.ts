import { Global, Module } from '@nestjs/common';
import { CONFIGURACAO, carregarConfiguracao } from '../../config/configuracao';
import { BancoDeDados } from './banco-de-dados';

@Global()
@Module({
  providers: [{ provide: CONFIGURACAO, useFactory: () => carregarConfiguracao() }, BancoDeDados],
  exports: [CONFIGURACAO, BancoDeDados],
})
export class BancoModule {}
